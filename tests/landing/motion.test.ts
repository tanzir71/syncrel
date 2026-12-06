import { afterEach, describe, expect, it, vi } from "vitest";
import { byProperty, fadeIn, fadeOut, halfInView, moves, press, reveal, startMotion, steps, swap, timeline, toKeyframes, type ClipDefinition } from "../../src/landing/motion";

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
    expect(from).toEqual({ at: 1200, opacity: 0, translate: "0 8px", easing: "ease-out" });
    expect(to).toEqual({ at: 1550, opacity: 1, translate: "0 0" });
    expect(fadeIn(0, 4)[0].translate).toBe("0 4px");
    expect(fadeIn(0, 0)[0].translate).toBeUndefined();
  });

  it("fadeOut ends the loop at opacity 0, ease-in", () => {
    expect(fadeOut(9.5).map((f) => [f.at, f.opacity, f.easing])).toEqual([
      [9500, 1, "ease-in"],
      [9950, 0, undefined],
    ]);
  });

  it("steps holds each value until the next change", () => {
    expect(steps("opacity", 1, [[2.9, 0], [9.7, 1]])).toEqual([
      { at: 0, opacity: 1 },
      { at: 2899, opacity: 1 },
      { at: 2900, opacity: 0 },
      { at: 9699, opacity: 0 },
      { at: 9700, opacity: 1 },
    ]);
  });

  it("press scales down and back, ease-out", () => {
    expect(press(5.42, 0.88, 0.1, 0.16)).toEqual([
      { at: 5420, scale: 1, easing: "ease-out" },
      { at: 5520, scale: 0.88, easing: "ease-out" },
      { at: 5680, scale: 1 },
    ]);
  });

  it("moves turns points into translate frames with their easings", () => {
    expect(moves([[0, 200, 130], [3.7, 200, 130, "ease-in-out"], [4.45, 87.25, 36.2]])).toEqual([
      { at: 0, translate: "200px 130px", easing: undefined },
      { at: 3700, translate: "200px 130px", easing: "ease-in-out" },
      { at: 4450, translate: "87.25px 36.2px", easing: undefined },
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
    expect(reveal(1, "down")[0].easing).toBe("ease-in-out");
    expect(reveal(1, "down")[1]).toEqual({ at: 1350, clipPath: "inset(0 0 0 0)" });
    expect(reveal(1, "left", 0.4)[1].at).toBe(1400);
  });
});

describe("byProperty", () => {
  it("splits frames into one track per property, each keeping its easing", () => {
    const tracks = byProperty([...fadeIn(1), ...fadeOut(5)]);
    expect([...tracks.keys()]).toEqual(["opacity", "translate"]);
    expect(tracks.get("opacity")).toEqual([
      { at: 1000, opacity: 0, easing: "ease-out" },
      { at: 1350, opacity: 1 },
      { at: 5000, opacity: 1, easing: "ease-in" },
      { at: 5450, opacity: 0 },
    ]);
    expect(tracks.get("translate")).toEqual([
      { at: 1000, translate: "0 8px", easing: "ease-out" },
      { at: 1350, translate: "0 0" },
    ]);
  });
});

describe("timeline", () => {
  it("animates every matching element, one animation per property, looping, paused at 0", () => {
    const a = fakeElement();
    const b = fakeElement();
    const root = fakeElement({ ".card": [a, b] });
    const clip = timeline(root as unknown as Element, [{ target: ".card", frames: fadeIn(1) }], 10000);

    expect(clip.animations).toHaveLength(4);
    expect(a.animations.map((x) => Object.keys(x.keyframes[0]).filter((k) => k !== "offset"))).toEqual([["opacity"], ["translate"]]);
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
  const CLIPS: Record<string, ClipDefinition> = { M1: { duration: 10000, tracks: () => [{ target: ".card", frames: fadeIn(1, 0) }] } };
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
