import { UnknownFormatError } from '../parser';
import { analyze, readChat } from './analyze';
import type { AnalyzeResult } from './index';

const scope = self as unknown as DedicatedWorkerGlobalScope;

scope.onmessage = async (event: MessageEvent<File>) => {
  let result: AnalyzeResult;
  try {
    result = { ok: true, analysis: analyze(await readChat(event.data), event.data.name) };
  } catch (error) {
    result = {
      ok: false,
      reason: error instanceof UnknownFormatError ? error.reason : 'unexpected',
    };
  }
  scope.postMessage(result);
};
