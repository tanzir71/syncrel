// Small helpers for components that render HTML strings.

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Escape text for use inside an element or a quoted attribute. */
export const esc = (value: unknown): string => String(value ?? "").replace(/[&<>"']/g, (char) => ESCAPES[char]);

/** Join class names, skipping empty ones. */
export const cx = (...names: Array<string | false | null | undefined>): string => names.filter(Boolean).join(" ");

/** Render attributes. `true` writes a bare attribute; `false`, null and undefined are skipped. */
export const attrs = (values: Record<string, string | number | boolean | null | undefined>): string =>
  Object.entries(values)
    .filter(([, value]) => value !== false && value !== null && value !== undefined)
    .map(([name, value]) => (value === true ? ` ${name}` : ` ${name}="${esc(value)}"`))
    .join("");
