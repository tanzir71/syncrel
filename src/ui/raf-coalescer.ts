export interface RafScheduler {
  request: (callback: FrameRequestCallback) => number;
  cancel: (id: number) => void;
}

const defaultScheduler = (): RafScheduler => {
  if (
    typeof window !== "undefined" &&
    typeof window.requestAnimationFrame === "function" &&
    typeof window.cancelAnimationFrame === "function"
  ) {
    return {
      request: (callback) => window.requestAnimationFrame(callback),
      cancel: (id) => window.cancelAnimationFrame(id),
    };
  }
  return {
    request: (callback) => globalThis.setTimeout(
      () => callback(typeof performance === "undefined" ? Date.now() : performance.now()),
      16,
    ) as unknown as number,
    cancel: (id) => globalThis.clearTimeout(id),
  };
};

export const createRafCoalescer = <Value>(
  write: (value: Value) => void,
  scheduler = defaultScheduler(),
) => {
  let frame: number | null = null;
  let latest: Value | null = null;

  const writeLatest = (): void => {
    frame = null;
    if (latest === null) return;
    const value = latest;
    latest = null;
    write(value);
  };

  const flush = (): void => {
    if (frame !== null) scheduler.cancel(frame);
    writeLatest();
  };

  return {
    schedule: (value: Value): void => {
      latest = value;
      if (frame !== null) return;
      frame = scheduler.request(writeLatest);
    },
    flush,
    cancel: (): void => {
      if (frame !== null) scheduler.cancel(frame);
      frame = null;
      latest = null;
    },
  };
};
