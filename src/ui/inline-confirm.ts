interface InlineConfirmSnapshot {
  html: string;
  ariaLabel: string | null;
  title: string | null;
}

const confirmSnapshots = new WeakMap<HTMLElement, InlineConfirmSnapshot>();
const confirmTimers = new WeakMap<HTMLElement, number>();
const DEFAULT_CONFIRM_TEXT = "Confirm";
const CONFIRM_TIMEOUT_MS = 3200;

export const requireInlineConfirm = (
  root: ParentNode,
  button: HTMLElement,
): boolean => {
  if (button.dataset.confirmPending === "true") {
    clearInlineConfirm(button);
    return true;
  }

  clearInlineConfirms(root, button);
  confirmSnapshots.set(button, {
    html: button.innerHTML,
    ariaLabel: button.getAttribute("aria-label"),
    title: button.getAttribute("title"),
  });
  button.dataset.confirmPending = "true";
  const confirmText = button.dataset.confirmText || DEFAULT_CONFIRM_TEXT;
  button.textContent = confirmText;
  button.setAttribute("aria-label", confirmText);
  button.setAttribute("title", "Click again to confirm");
  if (typeof button.focus === "function") button.focus();

  if (typeof window !== "undefined" && typeof window.setTimeout === "function") {
    const timer = window.setTimeout(() => clearInlineConfirm(button), CONFIRM_TIMEOUT_MS);
    confirmTimers.set(button, timer);
  }

  return false;
};

export const clearInlineConfirms = (root: ParentNode, except?: HTMLElement): void => {
  for (const button of root.querySelectorAll<HTMLElement>("[data-confirm-pending='true']")) {
    if (button !== except) clearInlineConfirm(button);
  }
};

export const clearInlineConfirm = (button: HTMLElement): void => {
  const timer = confirmTimers.get(button);
  if (timer && typeof window !== "undefined" && typeof window.clearTimeout === "function") {
    window.clearTimeout(timer);
  }
  confirmTimers.delete(button);

  const snapshot = confirmSnapshots.get(button);
  if (snapshot) {
    button.innerHTML = snapshot.html;
    restoreAttribute(button, "aria-label", snapshot.ariaLabel);
    restoreAttribute(button, "title", snapshot.title);
  }
  confirmSnapshots.delete(button);
  delete button.dataset.confirmPending;
};

const restoreAttribute = (button: HTMLElement, name: string, value: string | null): void => {
  if (value === null) {
    button.removeAttribute(name);
  } else {
    button.setAttribute(name, value);
  }
};
