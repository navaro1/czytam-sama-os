// ---------------------------------------------------------------------------
// Web Worker for FSRS parameter optimization using fsrs-browser WASM
// ---------------------------------------------------------------------------

export interface OptimizeMessage {
  readonly type: 'optimize';
  readonly ratings: Uint32Array;
  readonly deltaDays: Uint32Array;
  readonly lengths: Uint32Array;
}

export interface ProgressMessage {
  readonly type: 'progress';
  readonly buffer: ArrayBuffer;
  readonly pointer: number;
}

export interface ResultMessage {
  readonly type: 'result';
  readonly parameters: number[];
}

export interface ErrorMessage {
  readonly type: 'error';
  readonly message: string;
}

export type WorkerOutMessage = ProgressMessage | ResultMessage | ErrorMessage;

self.onmessage = async (event: MessageEvent<OptimizeMessage>) => {
  if (event.data.type !== 'optimize') return;

  const { ratings, deltaDays, lengths } = event.data;

  try {
    const mod = await import('fsrs-browser');
    await mod.default();

    try {
      await mod.initThreadPool(navigator.hardwareConcurrency || 2);
    } catch {
      // Thread pool may fail in some environments — optimizer still works single-threaded
    }

    const optimizer = new mod.Fsrs();
    const progress = mod.Progress.new();
    const pointer = progress.pointer();

    // Send progress info so main thread can poll
    const buffer = (mod as unknown as { memory: WebAssembly.Memory }).memory?.buffer;
    if (buffer) {
      self.postMessage({
        type: 'progress',
        buffer,
        pointer,
      } satisfies ProgressMessage);
    }

    const result = optimizer.computeParameters(
      ratings,
      deltaDays,
      lengths,
      progress,
      true, // enable_short_term
    );

    const parameters = Array.from(result);
    self.postMessage({ type: 'result', parameters } satisfies ResultMessage);

    progress.free();
    optimizer.free();
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown optimization error';
    self.postMessage({ type: 'error', message } satisfies ErrorMessage);
  }
};
