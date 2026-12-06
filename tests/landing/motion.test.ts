import { afterEach, describe, expect, it, vi } from "vitest";
import { fadeIn, fadeOut, halfInView, reveal, startMotion, swap, timeline, toKeyframes, type ClipDefinition } from "../../src/landing/motion";

// A stand-in for Element.animate: records the keyframes and options, and tracks play state.
class FakeAnimation {
  currentTime: number | null = null;
  playState = "idle";
  constructor(
    readonly keyframes: Keyframe[],
    readonly options: KeyframeAnimationOptions,
  ) {}
  play(): void {
    this.playState = "running";
  }
  pause(): void {
    this.playState = "paused";
  }
  cancel(): void {
    this.playState = "idle";
  }
}

const fakeElement = (children: Record<string, FakeElement[]> = {}): FakeElement => new FakeElement(children);
class FakeElement {
  readonly animations: FakeAnimation[] = [];
  dataset: Record<string, string> = {};
  constructor(readonly children: Record<string, FakeElement[]>) {}
  animate(keyframes: Keyframe[], options: KeyframeAnimationOptions): FakeAnimation {
    const animation = new FakeAnimation(keyframes, options);
    this.animations.push(animation);
    return animation;
  }
  querySelectorAll(selector: string): FakeElement[] {
    return this.children[selector] ?? [];
  }
}

describe("toKeyframes", () => {
  it("maps times to offsets over the clip duration", () => {
    const keyframes = toKeyframes(
      [
        { at: 0, opacity: 0 },
        { at: 500, opacity: 1 },
        { at: 1000, opacity: 0 },
      ],
      1000,
    );
    expect(keyframes.map((k) => k.offset)).toEqual([0, 0.5, 1]);
    expect(keyframes.map((k) => k.opacity)).toEqual([0, 1, 0]);
  });

  it("holds the first state from 0 and the last state to the end", () => {
    const keyframes = toKeyframes(
      [
        { at: 2000, opacity: 0, transform: "translateY(8px)", easing: "ease-out" },
        { at: 2350, opacity: 1, transform: "translateY(0)" },
      ],
      10000,
    );
    expect(keyframes).toEqual([
      { offset: 0, opacity: 0, transform: "translateY(8px)" },
      { offset: 0.2, opacity: 0, transform: "translateY(8px)", easing: "ease-out" },
      { offset: 0.235, opacity: 1, transform: "translateY(0)" },
      { offset: 1, opacity: 1, transform: "translateY(0)" },
    ]);
  });

  it("sorts frames, clamps them to the clip and drops undefined values", () => {
    const keyframes = toKeyframes(
      [
        { at: 1200, opacity: 1, color: undefined },
        { at: -50, opacity: 0 },
      ],
      1000,
    );
    expect(keyframes).toEqual([
      { offset: 0, opacity: 0 },
      { offset: 1, opacity: 1 },
    ]);
  });

  it("returns nothing for an empty track", () => {
    expect(toKeyframes([], 1000)).toEqual([]);
  });
});

describe("frame builders", () => {
  it("fadeIn rises 8px over 0.35s with ease-out by default", () => {
    const [from, to] = fadeIn(1.2);
    expect(from).toMatchObject({ at: 1200, opacity: 0, transform: "translateY(8px)" });
    expect(from.easing).toMatch(/cubic-bezier/);
    expect(to).toEqual({ at: 1550, opacity: 1, transform: "translateY(0)" });
    expect(fadeIn(0, 4)[0].transform).toBe("translateY(4px)");
  });

  it("fadeOut ends the loop at opacity 0", () => {
    expect(fadeOut(9.5).map((f) => [f.at, f.opacity])).toEqual([
      [9500, 1],
      [9950, 0],
    ]);
  });

  it("swap puts two frames 1ms apart", () => {
    expect(swap(2, { opacity: 0 }, { opacity: 1 })).toEqual([
      { at: 1999, opacity: 0 },
      { at: 2000, opacity: 1 },
    ]);
  });

  it("reveal clips from the side the arrow starts on", () => {
    expect(reveal(1, "down")[0].clipPath).toBe("inset(0 0 100% 0)");
    expect(reveal(1, "up")[0].clipPath).toBe("inset(100% 0 0 0)");
    expect(reveal(1, "right")[0].clipPath).toBe("inset(0 100% 0 0)");
    expect(reveal(1, "left")[0].clipPath).toBe("inset(0 0 0 100%)");
    expect(reveal(1, "down")[1]).toEqual({ at: 1400, clipPath: "inset(0 0 0 0)" });
  });
});

describe("timeline", () => {
  it("animates every matching element, looping, paused at 0 until restarted", () => {
    const a = fakeElement();
    const b = fakeElement();
    const root = fakeElement({ ".card": [a, b] });
    const clip = timeline(root as unknown as Element, [{ target: ".card", frames: fadeIn(1) }], 10000);

    expect(clip.animations).toHaveLength(2);
    const [animation] = a.animations;
    expect(animation.options).toEqual({ duration: 10000, iterations: Infinity, fill: "both" });
    expect(animation.playState).toBe("paused");
    expect(animation.currentTime).toBe(0);

    animation.currentTime = 4200;
    clip.restart();
    expect(animation.currentTime).toBe(0);
    expect(animation.playState).toBe("running");
    clip.pause();
    expect(b.animations[0].playState).toBe("paused");
    clip.cancel();
    expect(clip.animations).toHaveLength(0);
    expect(a.animations[0].playState).toBe("idle");
  });

  it("animates the clip element itself for :scope and skips empty tracks", () => {
    const root = fakeElement();
    const clip = timeline(root as unknown as Element, [{ target: ":scope", frames: fadeOut(1) }, { target: ":scope", frames: [] }], 2000);
    expect(clip.animations).toHaveLength(1);
    expect(root.animations[0].keyframes.at(-1)).toMatchObject({ offset: 1, opacity: 0 });
  });
});

describe("halfInView", () => {
  const rect = (height: number) => ({ height }) as DOMRectReadOnly;
  it("needs the section at least half visible", () => {
    expect(halfInView({ isIntersecting: true, intersectionRatio: 0.5, intersectionRect: rect(400), rootBounds: rect(900) })).toBe(true);
    expect(halfInView({ isIntersecting: true, intersectionRatio: 0.3, intersectionRect: rect(250), rootBounds: rect(900) })).toBe(false);
    expect(halfInView({ isIntersecting: false, intersectionRatio: 0, intersectionRect: rect(0), rootBounds: rect(900) })).toBe(false);
  });

  it("counts a very tall section once it fills half the viewport", () => {
    expect(halfInView({ isIntersecting: true, intersectionRatio: 0.3, intersectionRect: rect(500), rootBounds: rect(800) })).toBe(true);
  });
});

describe("startMotion", () => {
  type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;
  let observed: { callback: Callback; targets: unknown[]; disconnected: boolean }[] = [];

  const setup = (reduced: boolean) => {
    observed = [];
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        targets: unknown[] = [];
        disconnected = false;
        constructor(readonly callback: Callback) {
          observed.push(this as unknown as (typeof observed)[number]);
        }
        observe(target: unknown) {
          this.targets.push(target);
        }
        disconnect() {
          this.disconnected = true;
        }
      },
    );
    vi.stubGlobal("Element", class { animate() {} });
    vi.stubGlobal("window", { matchMedia: () => ({ matches: reduced, addEventListener() {}, removeEventListener() {} }) });
  };

  afterEach(() => vi.unstubAllGlobals());

  const sectionWithCard = (clipName: string) => {
    const card = fakeElement();
    const section = fakeElement({ ".card": [card] });
    section.dataset.clip = clipName;
    return { section, card };
  };
  const rootWith = (...sections: FakeElement[]) => ({ querySelectorAll: () => sections }) as unknown as ParentNode;
  const CLIPS: Record<string, ClipDefinition> = { M1: { duration: 10000, tracks: () => [{ target: ".card", frames: fadeIn(1) }] } };
  const entry = (target: unknown, ratio: number): Partial<IntersectionObserverEntry> => ({
    target: target as Element,
    isIntersecting: ratio > 0,
    intersectionRatio: ratio,
    intersectionRect: { height: ratio * 800 } as DOMRectReadOnly,
    rootBounds: { height: 900 } as DOMRectReadOnly,
  });

  it("plays a clip from 0 when its section is half in view and pauses it when it leaves", () => {
    setup(false);
    const { section, card } = sectionWithCard("M1");
    const stop = startMotion(rootWith(section), CLIPS);
    expect(observed).toHaveLength(1);
    expect(observed[0].targets).toEqual([section]);
    expect(card.animations).toHaveLength(0);

    observed[0].callback([entry(section, 0.25)]);
    expect(card.animations).toHaveLength(0);

    observed[0].callback([entry(section, 0.6)]);
    const [animation] = card.animations;
    expect(animation.playState).toBe("running");
    animation.currentTime = 5000;
    observed[0].callback([entry(section, 0.9)]);
    expect(animation.currentTime).toBe(5000);

    observed[0].callback([entry(section, 0.2)]);
    expect(animation.playState).toBe("paused");
    observed[0].callback([entry(section, 0.7)]);
    expect(animation.currentTime).toBe(0);
    expect(animation.playState).toBe("running");
    expect(card.animations).toHaveLength(1);

    stop();
    expect(observed[0].disconnected).toBe(true);
    expect(animation.playState).toBe("idle");
  });

  it("builds nothing under reduced motion", () => {
    setup(true);
    const { section, card } = sectionWithCard("M1");
    startMotion(rootWith(section), CLIPS);
    expect(observed).toHaveLength(0);
    expect(card.animations).toHaveLength(0);
  });

  it("ignores sections that have no clip yet", () => {
    setup(false);
    const { section } = sectionWithCard("M9");
    startMotion(rootWith(section), CLIPS);
    expect(observed).toHaveLength(0);
  });
});
