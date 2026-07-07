import { describe, expect, it } from "vitest";
import { showToast } from "../src/ui/toast";

describe("showToast", () => {
  it("writes message, tone, and visibility to the shared toast surface", () => {
    const toast = {
      textContent: "",
      hidden: true,
      dataset: {} as Record<string, string>,
    } as HTMLElement;
    const root = {
      querySelector: (selector: string) => selector === "[data-share-toast]" ? toast : null,
    } as unknown as ParentNode;

    showToast(root, "Saved", "success");

    expect(toast.textContent).toBe("Saved");
    expect(toast.hidden).toBe(false);
    expect(toast.dataset.toastTone).toBe("success");
  });
});
