import { describe, expect, it } from "vitest";
import { crc32, zipTexts } from "../../src/format/zip";

const text = (value: string) => new TextEncoder().encode(value);

/** Reads a zip back through its central directory, as an unzip tool does. */
const readZip = (zip: Uint8Array): Record<string, string> => {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  const end = zip.length - 22;
  expect(view.getUint32(end, true)).toBe(0x06054b50);
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const files: Record<string, string> = {};
  for (let index = 0; index < count; index += 1) {
    expect(view.getUint32(at, true)).toBe(0x02014b50);
    const crc = view.getUint32(at + 16, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const offset = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(zip.subarray(at + 46, at + 46 + nameLength));
    expect(view.getUint32(offset, true)).toBe(0x04034b50);
    const start = offset + 30 + view.getUint16(offset + 26, true);
    const data = zip.subarray(start, start + size);
    expect(crc32(data)).toBe(crc);
    files[name] = new TextDecoder().decode(data);
    at += 46 + nameLength;
  }
  return files;
};

describe("zip files", () => {
  it("computes the zip checksum", () => {
    expect(crc32(text("hello"))).toBe(0x3610a686);
    expect(crc32(text("The quick brown fox jumps over the lazy dog"))).toBe(0x414fa339);
    expect(crc32(new Uint8Array())).toBe(0);
  });

  it("stores each file under its path, readable back", () => {
    const files = { ".syncrel/plan.md": "# Plan\n", ".syncrel/specs/SR-14 usage.md": "Ünïcode · ok\n", ".syncrel/empty.md": "" };
    const zip = zipTexts(files, new Date(2026, 11, 6, 9, 5, 30));
    expect(readZip(zip)).toEqual(files);
    // The date is stored as 2026-12-06 09:05:30.
    const view = new DataView(zip.buffer);
    expect(view.getUint16(10, true)).toBe((9 << 11) | (5 << 5) | 15);
    expect(view.getUint16(12, true)).toBe(((2026 - 1980) << 9) | (12 << 5) | 6);
  });
});
