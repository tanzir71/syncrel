export type SyncStatusKind = "local" | "connecting" | "live" | "offline";

export interface SyncStatusInput {
  transportEnabled: boolean;
  online: boolean;
  connected: boolean;
  connecting: boolean;
  activeUserCount: number;
}

export interface SyncStatusView {
  kind: SyncStatusKind;
  label: string;
  title: string;
  description: string;
  activeUserCount: number;
}

const onlineCount = (count: number): number => Math.max(1, Math.round(count));

export const deriveSyncStatus = (input: SyncStatusInput): SyncStatusView => {
  const activeUserCount = onlineCount(input.activeUserCount);
  if (!input.online) {
    return {
      kind: "offline",
      label: "Offline copy",
      title: "Offline copy",
      description: "This workspace is saved in your browser. Live sync will retry when the network is back.",
      activeUserCount,
    };
  }

  if (!input.transportEnabled) {
    return {
      kind: "local",
      label: "Local only",
      title: "Local-first workspace",
      description: "This workspace is saved in this browser. Live peer sync is off for this room.",
      activeUserCount,
    };
  }

  if (input.connected) {
    return {
      kind: "live",
      label: `Live · ${activeUserCount} online`,
      title: "Live sync active",
      description: "Changes are saved locally first, then shared with connected peers for this room.",
      activeUserCount,
    };
  }

  return {
    kind: "connecting",
    label: "Connecting…",
    title: input.connecting ? "Connecting to live sync" : "Live sync waiting",
    description: "Syncrel is looking for a live sync transport. Your local copy keeps working while it connects.",
    activeUserCount,
  };
};
