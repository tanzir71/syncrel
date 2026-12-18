// "Your agent is writing…": several changes, each within 3 seconds of the one before, make a
// burst. The pill says the agent is writing until 3 seconds pass with no change.

export const WRITING_WINDOW = 3000;

export interface Activity {
  /** Notes a change at `now` (ms). */
  record(now: number): void;
  /** Whether a burst of writes is going on at `now`. */
  writing(now: number): boolean;
  /** When the current burst settles if nothing else changes, or null. */
  settlesAt(): number | null;
}

export const createActivity = (window: number = WRITING_WINDOW): Activity => {
  let last: number | null = null;
  let burst = 0;
  return {
    record(now) {
      burst = last !== null && now - last <= window ? burst + 1 : 1;
      last = now;
    },
    writing(now) {
      return last !== null && burst >= 2 && now - last <= window;
    },
    settlesAt() {
      return last === null ? null : last + window;
    },
  };
};
