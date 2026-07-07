import { describe, expect, it } from "vitest";
import { clearInlineConfirm, requireInlineConfirm } from "../src/ui/inline-confirm";

class FakeButton {
  dataset: Record<string, string> = {};
  focusCalls = 0;
  private attrs = new Map<string, string>();
  private html = "";
  private text = "";

  constructor(html: string, attrs: Record<string, string> = {}) {
    this.innerHTML = html;
    for (const [key, value] of Object.entries(attrs)) this.attrs.set(key, value);
  }

  get innerHTML(): string {
    return this.html;
  }

  set innerHTML(value: string) {
    this.html = value;
    this.text = value;
  }

  get textContent(): string {
    return this.text;
  }

  set textContent(value: string | null) {
    this.text = value ?? "";
    this.html = this.text;
  }

  getAttribute(name: string): string | null {
    return this.attrs.get(name) ?? null;
  }

  setAttribute(name: string, value: string): void {
    this.attrs.set(name, value);
  }

  hasAttribute(name: string): boolean {
    return this.attrs.has(name);
  }

  removeAttribute(name: string): void {
    this.attrs.delete(name);
  }

  focus(): void {
    this.focusCalls += 1;
  }
}

class FakeRoot {
  constructor(private buttons: FakeButton[]) {}

  querySelectorAll(): FakeButton[] {
    return this.buttons.filter((button) => button.dataset.confirmPending === "true");
  }
}

describe("inline confirm", () => {
  it("turns the first click into a pending confirmation and restores on the second", () => {
    const button = new FakeButton("Delete", { "aria-label": "Delete card", title: "Delete card" });
    button.dataset.confirmText = "Confirm delete";
    const root = new FakeRoot([button]);

    expect(requireInlineConfirm(root as unknown as ParentNode, button as unknown as HTMLElement)).toBe(false);
    expect(button.dataset.confirmPending).toBe("true");
    expect(button.textContent).toBe("Confirm delete");
    expect(button.getAttribute("aria-label")).toBe("Confirm delete");
    expect(button.getAttribute("title")).toBe("Click again to confirm");
    expect(button.focusCalls).toBe(1);

    expect(requireInlineConfirm(root as unknown as ParentNode, button as unknown as HTMLElement)).toBe(true);
    expect(button.dataset.confirmPending).toBeUndefined();
    expect(button.innerHTML).toBe("Delete");
    expect(button.getAttribute("aria-label")).toBe("Delete card");
    expect(button.getAttribute("title")).toBe("Delete card");
  });

  it("clears another pending inline confirmation before arming a new button", () => {
    const first = new FakeButton("Delete A");
    const second = new FakeButton("Delete B");
    const root = new FakeRoot([first, second]);

    expect(requireInlineConfirm(root as unknown as ParentNode, first as unknown as HTMLElement)).toBe(false);
    expect(first.dataset.confirmPending).toBe("true");

    expect(requireInlineConfirm(root as unknown as ParentNode, second as unknown as HTMLElement)).toBe(false);
    expect(first.dataset.confirmPending).toBeUndefined();
    expect(first.innerHTML).toBe("Delete A");
    expect(second.dataset.confirmPending).toBe("true");

    clearInlineConfirm(second as unknown as HTMLElement);
    expect(second.dataset.confirmPending).toBeUndefined();
    expect(second.innerHTML).toBe("Delete B");
  });
});
