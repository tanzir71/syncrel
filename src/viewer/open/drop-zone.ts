// Drop a .syncrel folder, a PLAN.md or a Mermaid file anywhere on the page. While files are
// dragged over the window, a quiet overlay says what will happen.

const hasFiles = (event: DragEvent): boolean => Boolean(event.dataTransfer?.types.includes("Files"));

const OVERLAY_HTML = `<div class="drop-overlay-box">
    <p class="drop-overlay-title">Drop to open the plan</p>
    <p class="drop-overlay-text">A .syncrel folder, a PLAN.md or a Mermaid file. Dropped files open read-only.</p>
  </div>`;

/** What the overlay says, when a drop will do something else than open a plan. */
export type DropWords = () => { title: string; text: string } | null;

/** Shows the overlay while files are dragged over the page and hands the drop to `onDrop`. */
export const installDropZone = (onDrop: (data: DataTransfer) => void, words?: DropWords): (() => void) => {
  const overlay = document.createElement("div");
  overlay.className = "drop-overlay";
  overlay.hidden = true;
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = OVERLAY_HTML;
  document.body.append(overlay);
  // dragenter and dragleave fire for every child; count them to know when the drag leaves the page.
  let depth = 0;
  const hide = () => {
    depth = 0;
    overlay.hidden = true;
  };

  const enter = (event: DragEvent) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    if (depth === 0) {
      const said = words?.();
      (overlay.querySelector(".drop-overlay-title") as HTMLElement).textContent = said?.title ?? "Drop to open the plan";
      (overlay.querySelector(".drop-overlay-text") as HTMLElement).textContent = said?.text ?? "A .syncrel folder, a PLAN.md or a Mermaid file. Dropped files open read-only.";
    }
    depth += 1;
    overlay.hidden = false;
  };
  const over = (event: DragEvent) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
  };
  const leave = (event: DragEvent) => {
    if (!hasFiles(event)) return;
    depth = Math.max(0, depth - 1);
    if (depth === 0) overlay.hidden = true;
  };
  const drop = (event: DragEvent) => {
    if (!hasFiles(event) || !event.dataTransfer) return;
    event.preventDefault();
    hide();
    onDrop(event.dataTransfer);
  };

  window.addEventListener("dragenter", enter);
  window.addEventListener("dragover", over);
  window.addEventListener("dragleave", leave);
  window.addEventListener("drop", drop);
  return () => {
    window.removeEventListener("dragenter", enter);
    window.removeEventListener("dragover", over);
    window.removeEventListener("dragleave", leave);
    window.removeEventListener("drop", drop);
    overlay.remove();
  };
};
