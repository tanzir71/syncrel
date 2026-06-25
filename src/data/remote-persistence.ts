import type { ShareAccess } from "../domain/share";
import type { RemoteRoomVoteInput } from "../domain/remote-room-record";
import type { SyncrelState } from "../domain/types";

type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;

export interface RemoteAccessOptions {
  access?: ShareAccess;
  share?: string | null;
  fetcher?: Fetcher;
}

export const loadRemoteRoomSnapshot = async (
  room: string,
  options: RemoteAccessOptions = {},
): Promise<SyncrelState | null> => {
  const share = options.share?.trim();
  if (!share) return null;

  try {
    const response = await fetcherFromOptions(options)(remoteRoomUrl(room, options.access ?? "view", share), {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    const payload = await response.json() as { snapshot?: SyncrelState };
    return payload.snapshot ?? null;
  } catch {
    return null;
  }
};

export const saveRemoteRoomSnapshot = async (
  state: SyncrelState,
  options: RemoteAccessOptions = {},
): Promise<void> => {
  const share = options.share?.trim() || state.workspace.share?.editKey;
  if (!share) return;

  try {
    const response = await fetcherFromOptions(options)(`/api/rooms/${encodeURIComponent(state.workspace.room)}`, {
      method: "PUT",
      headers: jsonHeaders(),
      body: JSON.stringify({
        access: "edit",
        share,
        state,
      }),
    });
    await drainResponse(response);
  } catch {
    // Remote persistence is a durable sharing enhancement; local/Yjs state stays authoritative in-browser.
  }
};

export const saveRemotePollVote = async (
  room: string,
  vote: RemoteRoomVoteInput,
  options: RemoteAccessOptions = {},
): Promise<void> => {
  const share = options.share?.trim();
  if (!share) return;

  try {
    const response = await fetcherFromOptions(options)(`/api/rooms/${encodeURIComponent(room)}/votes`, {
      method: "POST",
      headers: jsonHeaders(),
      body: JSON.stringify({
        access: options.access ?? "view",
        share,
        vote,
      }),
    });
    await drainResponse(response);
  } catch {
    // Poll votes still apply locally; the API write is best-effort when serverless storage is unavailable.
  }
};

export const remoteAccessFromUrl = (href?: string): RemoteAccessOptions => {
  const url = new URL(href ?? currentHref());
  const requested = url.searchParams.get("access");
  return {
    access: requested === "edit" ? "edit" : "view",
    share: url.searchParams.get("share"),
  };
};

const remoteRoomUrl = (room: string, access: ShareAccess, share: string): string => (
  `/api/rooms/${encodeURIComponent(room)}?${new URLSearchParams({ access, share }).toString()}`
);

const jsonHeaders = (): HeadersInit => ({
  Accept: "application/json",
  "Content-Type": "application/json",
});

const fetcherFromOptions = (options: RemoteAccessOptions): Fetcher => (
  options.fetcher ?? fetch
);

const currentHref = (): string => {
  if (typeof window !== "undefined" && window.location?.href) return window.location.href;
  return "http://localhost/";
};

const drainResponse = async (response: Response): Promise<void> => {
  if (!response.ok) {
    await response.text().catch(() => "");
  }
};
