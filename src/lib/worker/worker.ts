import { UnknownFormatError } from '../parser';
import { analyze } from './analyze';
import type { AnalyzeResult } from './index';

const scope = self as unknown as DedicatedWorkerGlobalScope;

scope.onmessage = async (event: MessageEvent<File>) => {
  let result: AnalyzeResult;
  try {
    const bytes = new Uint8Array(await event.data.arrayBuffer());
    result = { ok: true, analysis: analyze(bytes, event.data.name) };
  } catch (error) {
    result = {
      ok: false,
      reason: error instanceof UnknownFormatError ? error.reason : 'unexpected',
    };
  }
  scope.postMessage(result);
};
