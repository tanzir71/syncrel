// Runs a check on a timer: often while the tab is visible, less often (or not at all) while it
// is hidden. A check never overlaps the one before it.

export interface PollOptions {
  /** Between checks while the tab is visible (ms). */
  visible: number;
  /** Between checks while hidden (ms); null pauses until the tab is visible again. */
  hidden: number | null;
}

export const isHidden = (): boolean => typeof document !== "undefined" && document.visibilityState === "hidden";

/** Starts polling. Returns a function that stops it, and `now()` to check straight away. */
export const poll = (check: () => Promise<void>, options: PollOptions): { stop(): void; now(): void } => {
  let timer: number | undefined;
  let running = false;
  let stopped = false;

  const schedule = () => {
    window.clearTimeout(timer);
    if (stopped) return;
    const delay = isHidden() ? options.hidden : options.visible;
    if (delay !== null) timer = window.setTimeout(run, delay);
  };
  const run = async () => {
    if (stopped) return;
    if (running) return schedule();
    running = true;
    try {
      await check();
    } finally {
      running = false;
      schedule();
    }
  };
  const onVisibility = () => (isHidden() ? schedule() : void run());

  document.addEventListener("visibilitychange", onVisibility);
  schedule();
  return {
    stop() {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    },
    now() {
      void run();
    },
  };
};
