// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { CLIPS } from "../../src/landing/clips";
import { free, howItWorks } from "../../src/landing/flows";
import { hero } from "../../src/landing/hero";
import { agents, mermaid, whyNotMarkdown } from "../../src/landing/sections";

const SECTIONS: Record<string, () => string> = { M1: hero, M2: howItWorks, M3: whyNotMarkdown, M4: mermaid, M5: agents, M6: free };

const render = (html: string): HTMLElement => {
  const holder = document.createElement("div");
  holder.innerHTML = html;
  return holder.querySelector<HTMLElement>("[data-clip]") as HTMLElement;
};

describe("landing clips", () => {
  it("has one clip per animated section, named by the section's data-clip", () => {
    expect(Object.keys(CLIPS).sort()).toEqual(Object.keys(SECTIONS));
    for (const [name, section] of Object.entries(SECTIONS)) expect(render(section()).dataset.clip).toBe(name);
  });

  for (const [name, section] of Object.entries(SECTIONS)) {
    it(`${name} animates parts that exist, inside its own clip length`, () => {
      const el = render(section());
      const { duration, tracks } = CLIPS[name];
      const list = tracks(el);
      expect(list.length).toBeGreaterThan(0);
      for (const track of list) {
        if (typeof track.target === "string") expect(el.querySelectorAll(track.target).length, `${name} ${track.target}`).toBeGreaterThan(0);
        else expect(el.contains(track.target)).toBe(true);
        expect(track.frames.length).toBeGreaterThan(0);
        for (const frame of track.frames) {
          expect(frame.at).toBeGreaterThanOrEqual(0);
          expect(frame.at).toBeLessThanOrEqual(duration);
        }
      }
    });

    it(`${name} hides its moving-only parts from screen readers`, () => {
      const el = render(section());
      for (const part of el.querySelectorAll(".lp-only-moving")) expect(part.closest('[aria-hidden="true"]'), part.outerHTML.slice(0, 80)).not.toBeNull();
    });
  }
});
