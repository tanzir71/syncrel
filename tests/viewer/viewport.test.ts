import { describe, expect, it } from "vitest";
import {
  FIT_INSETS,
  IDENTITY,
  ZOOM_MAX,
  ZOOM_MIN,
  fitView,
  gridFor,
  panBy,
  stepZoom,
  wheelPixels,
  wheelZoomFactor,
  zoomAt,
  zoomLabel,
} from "../../src/viewer/map/viewport";

describe("map viewport", () => {
  it("zooms around a point, keeping that point still, within 25% and 200%", () => {
    const view = zoomAt(IDENTITY, 2, { x: 100, y: 50 });
    expect(view).toEqual({ zoom: 2, x: -100, y: -50 });
    // The map point under the anchor (100, 50) is still under it.
    expect((100 - view.x) / view.zoom).toBe(100);
    expect(zoomAt(IDENTITY, 9, { x: 0, y: 0 }).zoom).toBe(ZOOM_MAX);
    expect(zoomAt(IDENTITY, 0.01, { x: 0, y: 0 }).zoom).toBe(ZOOM_MIN);
  });

  it("steps between the zoom stops", () => {
    expect(stepZoom(1, 1)).toBe(1.1);
    expect(stepZoom(1, -1)).toBe(0.9);
    expect(stepZoom(0.93, -1)).toBe(0.9);
    expect(stepZoom(0.93, 1)).toBe(1);
    expect(stepZoom(2, 1)).toBe(ZOOM_MAX);
    expect(stepZoom(0.25, -1)).toBe(ZOOM_MIN);
    expect(zoomLabel(0.9)).toBe("90%");
    expect(zoomLabel(1.104)).toBe("110%");
  });

  it("pans, and reads wheel deltas in pixels, lines or pages", () => {
    expect(panBy({ x: 10, y: 20, zoom: 0.5 }, -5, 5)).toEqual({ x: 5, y: 25, zoom: 0.5 });
    expect(wheelPixels(3, 1)).toBe(48);
    expect(wheelPixels(1, 2)).toBe(800);
    expect(wheelZoomFactor(-100, 0)).toBeGreaterThan(1);
    expect(wheelZoomFactor(100, 0)).toBeLessThan(1);
    expect(wheelZoomFactor(10_000, 0)).toBe(wheelZoomFactor(100, 0));
  });

  it("fits the plan in the room above the dock, never past 100%", () => {
    const frame = { width: 880, height: 808 };
    const small = fitView({ width: 400, height: 200 }, frame);
    expect(small.zoom).toBe(1);
    expect(small.x).toBe((880 - 400) / 2);
    expect(small.y).toBe(FIT_INSETS.top + (808 - FIT_INSETS.top - FIT_INSETS.bottom - 200) / 2);

    const wide = fitView({ width: 1664, height: 600 }, frame);
    expect(wide.zoom).toBe(0.5);
    expect(wide.x).toBe(FIT_INSETS.left);
    expect(fitView({ width: 0, height: 0 }, frame).zoom).toBe(1);
  });

  it("moves the dot grid with the map and spreads it out when zoomed far out", () => {
    expect(gridFor(IDENTITY)).toEqual({ size: 24, x: 12, y: 12 });
    expect(gridFor({ x: 30, y: -6, zoom: 1 })).toEqual({ size: 24, x: 18, y: 6 });
    expect(gridFor({ x: 0, y: 0, zoom: 0.25 }).size).toBe(12);
    expect(gridFor({ x: 0, y: 0, zoom: 0.4 }).size).toBeCloseTo(19.2);
  });
});
