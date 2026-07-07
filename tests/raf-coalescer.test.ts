import { describe, expect, it } from "vitest";
import { createRafCoalescer, type RafScheduler } from "../src/ui/raf-coalescer";

const fakeScheduler = () => {
  const callbacks = new Map<number, FrameRequestCallback>();
  let nextId = 1;
  const scheduler: RafScheduler = {
    request: (callback) => {
      const id = nextId;
      nextId += 1;
      callbacks.set(id, callback);
      return id;
    },
    cancel: (id) => {
      callbacks.delete(id);
    },
  };
  const runNext = (): void => {
    const [id, callback] = callbacks.entries().next().value ?? [];
    if (!id || !callback) return;
    callbacks.delete(id);
    callback(16);
  };
  return { scheduler, runNext, queued: () => callbacks.size };
};

describe("createRafCoalescer", () => {
  it("coalesces many scheduled values into one write per animation frame", () => {
    const raf = fakeScheduler();
    const writes: number[] = [];
    const coalescer = createRafCoalescer<number>((value) => writes.push(value), raf.scheduler);

    coalescer.schedule(1);
    coalescer.schedule(2);
    coalescer.schedule(3);

    expect(writes).toEqual([]);
    expect(raf.queued()).toBe(1);

    raf.runNext();
    expect(writes).toEqual([3]);

    coalescer.schedule(4);
    coalescer.schedule(5);
    raf.runNext();
    expect(writes).toEqual([3, 5]);
  });

  it("flushes the latest pending value without waiting for another frame", () => {
    const raf = fakeScheduler();
    const writes: string[] = [];
    const coalescer = createRafCoalescer<string>((value) => writes.push(value), raf.scheduler);

    coalescer.schedule("first");
    coalescer.schedule("latest");
    coalescer.flush();

    expect(writes).toEqual(["latest"]);
    expect(raf.queued()).toBe(0);
  });
});
