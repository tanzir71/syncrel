// Pan and zoom for the map, as plain numbers. A point on the map (world) shows on screen at
// `world × zoom + (x, y)`, measured from the canvas's top-left corner.

export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

export interface Size {
  width: number;
  height: number;
}

/** A box on the map: where the cards are. x and y default to 0. */
export interface Bounds extends Size {
  x?: number;
  y?: number;
}

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export const ZOOM_MIN = 0.25;
export const ZOOM_MAX = 2;

/** The stops the zoom buttons and keys move between. */
export const ZOOM_STOPS: readonly number[] = [0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];

/** Room kept around the plan when it is fitted: the creation dock sits along the bottom. */
export const FIT_INSETS: Insets = { top: 40, right: 24, bottom: 96, left: 24 };

/** How far one arrow key press moves the map, in screen pixels (Shift moves four times as far). */
export const PAN_STEP = 48;

export const IDENTITY: Viewport = { x: 0, y: 0, zoom: 1 };

export const clampZoom = (zoom: number): number => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom));

/** Zooms to `zoom`, keeping the map point under `anchor` (a screen point) where it is. */
export const zoomAt = (view: Viewport, zoom: number, anchor: { x: number; y: number }): Viewport => {
  const next = clampZoom(zoom);
  const ratio = next / view.zoom;
  return { zoom: next, x: anchor.x - (anchor.x - view.x) * ratio, y: anchor.y - (anchor.y - view.y) * ratio };
};

/** The next stop up (1) or down (-1) from the current zoom. */
export const stepZoom = (zoom: number, direction: 1 | -1): number => {
  const epsilon = 0.001;
  if (direction > 0) return ZOOM_STOPS.find((stop) => stop > zoom + epsilon) ?? ZOOM_MAX;
  return [...ZOOM_STOPS].reverse().find((stop) => stop < zoom - epsilon) ?? ZOOM_MIN;
};

export const panBy = (view: Viewport, dx: number, dy: number): Viewport => ({ ...view, x: view.x + dx, y: view.y + dy });

/** Pixels a wheel event scrolled, whatever unit the browser reported it in. */
export const wheelPixels = (delta: number, deltaMode: number): number => (deltaMode === 1 ? delta * 16 : deltaMode === 2 ? delta * 800 : delta);

/** The zoom factor for a Ctrl+wheel or pinch: smooth for trackpads, a fair step for mouse wheels. */
export const wheelZoomFactor = (deltaY: number, deltaMode: number): number => Math.exp(-Math.max(-100, Math.min(100, wheelPixels(deltaY, deltaMode))) * 0.0025);

const roomIn = (frame: Size, insets: Insets): Size => ({
  width: Math.max(1, frame.width - insets.left - insets.right),
  height: Math.max(1, frame.height - insets.top - insets.bottom),
});

const fitZoom = (content: Bounds, room: Size): number =>
  content.width > 0 && content.height > 0 ? clampZoom(Math.min(1, room.width / content.width, room.height / content.height)) : 1;

/** Shows the whole plan, centred in the room left by `insets`, never larger than 100%. */
export const fitView = (content: Bounds, frame: Size, insets: Insets = FIT_INSETS): Viewport => {
  const room = roomIn(frame, insets);
  const zoom = fitZoom(content, room);
  return {
    zoom,
    x: insets.left + (room.width - content.width * zoom) / 2 - (content.x ?? 0) * zoom,
    y: insets.top + Math.max(0, (room.height - content.height * zoom) / 2) - (content.y ?? 0) * zoom,
  };
};

/** A plan opens no smaller than this, so its cards stay readable; Fit shows the whole of it. */
export const START_ZOOM_MIN = 0.9;

/**
 * Where a plan opens: the whole plan when it fits at a readable size; otherwise its top, centred
 * on `focus` (the selected card, or the plan's first card) and kept in view.
 */
export const startView = (content: Bounds, frame: Size, focus: Bounds | null, insets: Insets = FIT_INSETS): Viewport => {
  const room = roomIn(frame, insets);
  const fitted = fitZoom(content, room);
  if (fitted >= START_ZOOM_MIN) return fitView(content, frame, insets);
  const zoom = START_ZOOM_MIN;
  const left = content.x ?? 0;
  const top = content.y ?? 0;
  const keep = (value: number, low: number, high: number) => (low > high ? (low + high) / 2 : Math.min(high, Math.max(low, value)));
  const focusX = focus ? (focus.x ?? 0) + focus.width / 2 : left + content.width / 2;
  // Keep the plan's edges from pulling in past the insets.
  const x = keep(frame.width / 2 - focusX * zoom, frame.width - insets.right - (left + content.width) * zoom, insets.left - left * zoom);
  let y = insets.top - top * zoom;
  if (focus) {
    const focusBottom = ((focus.y ?? 0) + focus.height) * zoom + y;
    if (focusBottom > frame.height - insets.bottom) {
      const centred = frame.height / 2 - ((focus.y ?? 0) + focus.height / 2) * zoom;
      y = keep(centred, frame.height - insets.bottom - (top + content.height) * zoom, insets.top - top * zoom);
    }
  }
  return { zoom, x, y };
};

/** The zoom as people read it: "90%". */
export const zoomLabel = (zoom: number): string => `${Math.round(zoom * 100)}%`;

/** The dot grid follows the map: 24px apart at 100%, doubled when the dots would crowd. */
export const gridFor = (view: Viewport, spacing = 24): { size: number; x: number; y: number } => {
  let size = spacing * view.zoom;
  while (size < 12) size *= 2;
  const offset = (value: number) => ((((value + size / 2) % size) + size) % size);
  return { size, x: offset(view.x), y: offset(view.y) };
};
