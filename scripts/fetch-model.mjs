// Puts the optional mood model and the ONNX runtime under public/, so the browser loads them
// from the app's own origin. Runs before dev and build. The model comes from a pinned
// Hugging Face revision and every file is checked against its SHA-256; the runtime is copied
// from node_modules. Files that are already present and valid are skipped.
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(await readFile(join(root, 'src/lib/mood/manifest.json'), 'utf8'));
const modelDir = join(root, 'public/models', manifest.model);
const runtimeDir = join(root, 'public/ort');
const runtimeSource = join(root, 'node_modules/onnxruntime-web/dist');

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const read = (path) => readFile(path).catch(() => null);

for (const file of manifest.files) {
  const target = join(modelDir, file.path);
  const existing = await read(target);
  if (existing && sha256(existing) === file.sha256) continue;

  const url = `https://huggingface.co/${manifest.model}/resolve/${manifest.revision}/${file.path}`;
  console.log(`mood model: downloading ${file.path} (${(file.size / 1e6).toFixed(1)} MB)`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Download failed (${response.status}): ${url}`);
  const data = Buffer.from(await response.arrayBuffer());
  if (sha256(data) !== file.sha256) throw new Error(`Checksum mismatch for ${file.path}`);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, data);
}

await mkdir(runtimeDir, { recursive: true });
for (const file of manifest.runtime) {
  const source = join(runtimeSource, file.path);
  const { size } = await stat(source);
  // The download size shown to users comes from the manifest, so it must stay accurate.
  if (size !== file.size) {
    throw new Error(
      `${file.path} is ${size} bytes but the manifest says ${file.size}. ` +
        'onnxruntime-web was updated: update src/lib/mood/manifest.json.',
    );
  }
  await copyFile(source, join(runtimeDir, file.path));
}
