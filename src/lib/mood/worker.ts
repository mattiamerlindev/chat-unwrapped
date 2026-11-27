import { env, pipeline, type TextClassificationOutput } from '@huggingface/transformers';
import { extractChatText, parseChat } from '../parser';
import { aggregateMood, sampleMessages, type Scores } from './compute';
import type { MoodEvent } from './index';
import manifest from './manifest.json';
import { MOOD_DOWNLOAD_BYTES } from './size';

const scope = self as unknown as DedicatedWorkerGlobalScope;
const post = (event: MoodEvent) => scope.postMessage(event);
const local = (path: string) =>
  new URL(`${import.meta.env.BASE_URL}${path}`, scope.location.href).href;

// Everything comes from this origin: no Hugging Face Hub, no CDN for the WebAssembly runtime.
env.allowRemoteModels = false;
env.allowLocalModels = true;
// A path, not a full URL: transformers.js only checks local files exist when given a path.
env.localModelPath = `${import.meta.env.BASE_URL}models/`;
// The runtime's factory would otherwise be loaded from a blob: URL, which the CSP forbids.
env.useWasmCache = false;
const onnx = env.backends.onnx;
if (onnx.wasm) {
  onnx.wasm.wasmPaths = {
    wasm: local('ort/ort-wasm-simd-threaded.wasm'),
    mjs: local('ort/ort-wasm-simd-threaded.mjs'),
  };
}

const BATCH = 16;
const isZip = (b: Uint8Array) => b[0] === 0x50 && b[1] === 0x4b;

scope.onmessage = async (event: MessageEvent<File>) => {
  try {
    const bytes = new Uint8Array(await event.data.arrayBuffer());
    const chat = parseChat(isZip(bytes) ? extractChatText(bytes) : new TextDecoder().decode(bytes));
    const samples = sampleMessages(chat.messages);

    // Bytes per file, so the progress bar covers the whole download, not one file at a time.
    const loaded = new Map<string, number>();
    const classify = await pipeline('text-classification', manifest.model, {
      dtype: 'q8',
      device: 'wasm',
      progress_callback: (info) => {
        if (info.status !== 'progress') return;
        loaded.set(info.file, info.loaded);
        const total = [...loaded.values()].reduce((a, b) => a + b, 0);
        post({ type: 'download', share: Math.min(1, total / MOOD_DOWNLOAD_BYTES) });
      },
    });

    const scored: { author: string; scores: Scores }[] = [];
    for (let i = 0; i < samples.length; i += BATCH) {
      const batch = samples.slice(i, i + BATCH);
      const outputs = (await classify(
        batch.map((s) => s.text),
        { top_k: null },
      )) as TextClassificationOutput[];
      outputs.forEach((labels, j) => {
        const scores: Scores = { positive: 0, neutral: 0, negative: 0 };
        for (const { label, score } of labels) {
          if (label in scores) scores[label as keyof Scores] = score;
        }
        scored.push({ author: batch[j]?.author ?? '', scores });
      });
      post({ type: 'classify', share: Math.min(1, (i + batch.length) / samples.length) });
    }

    post({ type: 'done', mood: aggregateMood(scored) });
  } catch (error) {
    console.error(error);
    post({ type: 'error' });
  }
};
