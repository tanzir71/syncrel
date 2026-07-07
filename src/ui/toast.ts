export type ToastTone = "info" | "success" | "warning" | "danger";

let toastTimer: number | null = null;

export const showToast = (
  root: ParentNode,
  message: string,
  tone: ToastTone = "info",
  duration = 1800,
): void => {
  const toast = root.querySelector<HTMLElement>("[data-share-toast]");
  if (!toast) return;
  toast.textContent = message;
  toast.dataset.toastTone = tone;
  toast.hidden = false;

  if (typeof window === "undefined" || typeof window.setTimeout !== "function") return;
  if (toastTimer && typeof window.clearTimeout === "function") window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.hidden = true;
  }, duration);
};
