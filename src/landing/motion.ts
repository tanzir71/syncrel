// The landing's motion helper (MOTION.md "Rules"). Clips are Web Animations on the real DOM:
// `timeline(el, tracks, durationMs)` turns tracks of timed frames into looping animations with
// `offset = t / duration`. A clip plays while its section is at least half in view, restarts from
// 0 on each entry and pauses when it leaves. With reduced motion nothing animates: the page shows
// its resting frame, which is the static markup. No dependencies.

/** One frame of a track: `at` is milliseconds from the start of the clip. */
export type Frame = { at: number; easing?: string } & Record<string, string | number | undefined>;

/** A track animates every element that `target` names inside the clip (or `el` itself for ":scope"). */
export type Track = { target: string | Element; frames: Frame[] };

export type Clip = {
  /** Starts again from 0. */
  restart(): void;
  pause(): void;
  cancel(): void;
  readonly animations: Animation[];
};

// The easings the Figma clips use.
export const EASE_OUT = "ease-out";
export const EASE_IN = "ease-in";
export const EASE_IN_OUT = "ease-in-out";

/**
 * Frames to Web Animations keyframes. Frames are sorted by time, clamped to the clip and given
 * `offset = at / duration`. The first and last values are held to 0 and 1, so an element keeps
 * its first state until its first frame and its last state after its last one.
 */
export const toKeyframes = (frames: Frame[], durationMs: number): Keyframe[] => {
  if (frames.length === 0) return [];
  const sorted = [...frames].sort((a, b) => a.at - b.at);
  const keyframes = sorted.map(({ at, ...props }) => {
    const keyframe: Keyframe = { offset: Math.min(1, Math.max(0, at / durationMs)) };
    for (const [key, value] of Object.entries(props)) if (value !== undefined) keyframe[key] = value;
    return keyframe;
  });
  const values = (keyframe: Keyframe): Keyframe => {
    const { offset: _offset, easing: _easing, ...rest } = keyframe;
    return rest;
  };
  if (keyframes[0].offset !== 0) keyframes.unshift({ ...values(keyframes[0]), offset: 0 });
  const last = keyframes[keyframes.length - 1];
  if (last.offset !== 1) keyframes.push({ ...values(last), offset: 1 });
  return keyframes;
};

/**
 * One list of frames per property, as Figma keeps one track per property: each property holds
 * and eases on its own schedule (a cursor can move, press and fade at different times).
 */
export const byProperty = (frames: Frame[]): Map<string, Frame[]> => {
  const tracks = new Map<string, Frame[]>();
  for (const { at, easing, ...props } of frames) {
    for (const [property, value] of Object.entries(props)) {
      if (value === undefined) continue;
      const list = tracks.get(property) ?? [];
      list.push(easing ? { at, easing, [property]: value } : { at, [property]: value });
      tracks.set(property, list);
    }
  }
  return tracks;
};

const targets = (el: Element, target: Track["target"]): Element[] => {
  if (typeof target !== "string") return [target];
  if (target === ":scope") return [el];
  return [...el.querySelectorAll(target)];
};

/** Builds the clip's animations, paused at 0. Call `restart()` to play. */
export const timeline = (el: Element, tracks: Track[], durationMs: number): Clip => {
  const animations: Animation[] = [];
  for (const track of tracks) {
    const elements = targets(el, track.target);
    for (const frames of byProperty(track.frames).values()) {
      const keyframes = toKeyframes(frames, durationMs);
      for (const target of elements) {
        const animation = target.animate(keyframes, { duration: durationMs, iterations: Infinity, fill: "both" });
        animation.pause();
        animation.currentTime = 0;
        animations.push(animation);
      }
    }
  }
  return {
    animations,
    restart() {
      for (const animation of animations) {
        animation.currentTime = 0;
        animation.play();
      }
    },
    pause() {
      for (const animation of animations) animation.pause();
    },
    cancel() {
      for (const animation of animations) animation.cancel();
      animations.length = 0;
    },
  };
};

// ---------- Frame builders for the notation in MOTION.md (times in seconds) ----------

export const ms = (s: number): number => Math.round(s * 1000);

/** `in`: opacity 0 to 1 with a rise (8px for cards, 4px for tags) over 0.35s, ease-out. */
export const fadeIn = (t: number, rise = 8, duration = 0.35): Frame[] => [
  { at: ms(t), opacity: 0, translate: rise ? `0 ${rise}px` : undefined, easing: EASE_OUT },
  { at: ms(t + duration), opacity: 1, translate: rise ? "0 0" : undefined },
];

/** Fades out, ease-in: the loop seam (0.4 to 0.5s) or a part that leaves. */
export const fadeOut = (t: number, duration = 0.45): Frame[] => [
  { at: ms(t), opacity: 1, easing: EASE_IN },
  { at: ms(t + duration), opacity: 0 },
];

/** A hold step (a text swap): two frames 1ms apart. */
export const swap = (t: number, before: Record<string, string | number>, after: Record<string, string | number>): Frame[] => [
  { at: ms(t) - 1, ...before },
  { at: ms(t), ...after },
];

/** A run of hold steps on one property: `initial` until the first change, then each value in turn. */
export const steps = (property: string, initial: string | number, changes: readonly (readonly [number, string | number])[]): Frame[] => {
  const frames: Frame[] = [{ at: 0, [property]: initial }];
  let previous = initial;
  for (const [t, value] of changes) {
    frames.push(...swap(t, { [property]: previous }, { [property]: value }));
    previous = value;
  }
  return frames;
};

/** A press: scale down over `down` seconds, then back over `up`, both ease-out. */
export const press = (t: number, scale: number, down: number, up: number): Frame[] => [
  { at: ms(t), scale: 1, easing: EASE_OUT },
  { at: ms(t + down), scale, easing: EASE_OUT },
  { at: ms(t + down + up), scale: 1 },
];

/** A path for `translate`: each point is [t, x, y] and eases into the next with its own easing. */
export const moves = (points: readonly (readonly [number, number, number, string?])[]): Frame[] =>
  points.map(([t, x, y, easing]) => ({ at: ms(t), translate: `${x}px ${y}px`, easing }));

export type Direction = "down" | "up" | "right" | "left";

const HIDDEN: Record<Direction, string> = {
  down: "inset(0 0 100% 0)",
  up: "inset(100% 0 0 0)",
  right: "inset(0 100% 0 0)",
  left: "inset(0 0 0 100%)",
};

/** "Reveal": an edge draws in by clipping its container, so dashed lines stay dashed. */
export const reveal = (t: number, direction: Direction, duration = 0.35): Frame[] => [
  { at: ms(t), clipPath: HIDDEN[direction], easing: EASE_IN_OUT },
  { at: ms(t + duration), clipPath: "inset(0 0 0 0)" },
];

// ---------- Playing clips as their sections come into view ----------

export type ClipDefinition = { duration: number; tracks: (section: HTMLElement) => Track[] };

/**
 * "At least half in view" (threshold 0.5). A section taller than twice the viewport can never be
 * half visible, so it also counts once it fills half the viewport.
 */
export const halfInView = (entry: Pick<IntersectionObserverEntry, "isIntersecting" | "intersectionRatio" | "intersectionRect" | "rootBounds">): boolean => {
  if (!entry.isIntersecting) return false;
  if (entry.intersectionRatio >= 0.5) return true;
  const viewport = entry.rootBounds?.height ?? 0;
  return viewport > 0 && entry.intersectionRect.height >= viewport * 0.5;
};

export const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

/**
 * Binds every `[data-clip]` section under `root` to its clip. Returns a function that stops
 * everything. Under reduced motion nothing is built; if the setting changes while the page is
 * open, clips are torn down or built again to match.
 */
export const startMotion = (root: ParentNode, clips: Record<string, ClipDefinition>): (() => void) => {
  if (typeof IntersectionObserver === "undefined" || typeof Element === "undefined" || !("animate" in Element.prototype)) return () => {};
  const sections = [...root.querySelectorAll<HTMLElement>("[data-clip]")].filter((section) => clips[section.dataset.clip ?? ""]);
  const live = new Map<HTMLElement, Clip>();
  const showing = new Set<HTMLElement>();
  let observer: IntersectionObserver | undefined;

  const stop = (): void => {
    observer?.disconnect();
    observer = undefined;
    for (const clip of live.values()) clip.cancel();
    live.clear();
    showing.clear();
  };

  const start = (): void => {
    if (prefersReducedMotion() || sections.length === 0) return;
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const section = entry.target as HTMLElement;
          const inView = halfInView(entry);
          if (inView === showing.has(section)) continue;
          let clip = live.get(section);
          if (inView) {
            showing.add(section);
            if (!clip) {
              const definition = clips[section.dataset.clip ?? ""];
              clip = timeline(section, definition.tracks(section), definition.duration);
              live.set(section, clip);
            }
            clip.restart();
          } else {
            showing.delete(section);
            clip?.pause();
          }
        }
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    for (const section of sections) observer.observe(section);
  };

  const query = typeof window !== "undefined" ? window.matchMedia?.("(prefers-reduced-motion: reduce)") : undefined;
  const onChange = (): void => {
    stop();
    start();
  };
  query?.addEventListener?.("change", onChange);
  start();
  return () => {
    query?.removeEventListener?.("change", onChange);
    stop();
  };
};
