import { describe, expect, it } from "vitest";
import { deriveSyncStatus } from "../src/domain/sync-status";

describe("sync status derivation", () => {
  it("renders local-only status when live transports are disabled", () => {
    expect(deriveSyncStatus({
      transportEnabled: false,
      online: true,
      connected: false,
      connecting: false,
      activeUserCount: 1,
    })).toMatchObject({
      kind: "local",
      label: "Local only",
    });
  });

  it("renders connecting status when a transport is enabled but not connected", () => {
    expect(deriveSyncStatus({
      transportEnabled: true,
      online: true,
      connected: false,
      connecting: true,
      activeUserCount: 1,
    })).toMatchObject({
      kind: "connecting",
      label: "Connecting…",
    });
  });

  it("renders live status with the rounded online count", () => {
    expect(deriveSyncStatus({
      transportEnabled: true,
      online: true,
      connected: true,
      connecting: false,
      activeUserCount: 2.4,
    })).toMatchObject({
      kind: "live",
      label: "Live · 2 online",
      activeUserCount: 2,
    });
  });

  it("renders offline copy status ahead of transport state", () => {
    expect(deriveSyncStatus({
      transportEnabled: true,
      online: false,
      connected: true,
      connecting: false,
      activeUserCount: 3,
    })).toMatchObject({
      kind: "offline",
      label: "Offline copy",
    });
  });
});
