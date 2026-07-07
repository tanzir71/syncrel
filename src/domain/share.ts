import { cloneState, type SpecPoll, type SyncrelEntity, type SyncrelState } from "./types";

export type ShareAccess = "edit" | "view";

export interface WorkspaceShareKeys {
  editKey: string;
  viewKey: string;
}

export interface PollVotePacketOption {
  id: string;
  label: string;
}

export interface PollVotePacket {
  version: 1;
  room: string;
  entityId: string;
  pollId: string;
  title: string;
  excerpt: string;
  question: string;
  options: PollVotePacketOption[];
  backHref: string;
}

export interface PollVoteReturn {
  entityId: string;
  pollId: string;
  optionId: string;
}

const TOKEN_ALPHABET = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const POLL_VOTE_PARAM = "vote";
const POLL_CHOICE_PARAM = "choice";
const POLL_RETURN_ENTITY_PARAM = "voteEntity";
const POLL_RETURN_POLL_PARAM = "votePoll";
const POLL_RETURN_OPTION_PARAM = "voteOption";
const FALLBACK_HREF = "https://syncrel.local/";

export const createShareToken = (length = 24): string => {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (byte) => TOKEN_ALPHABET[byte % TOKEN_ALPHABET.length]).join("");
};

export const createWorkspaceRoomId = (token = createShareToken(22)): string => `syncrel-${token}`;

export const createWorkspaceShareKeys = (): WorkspaceShareKeys => ({
  editKey: `edit_${createShareToken()}`,
  viewKey: `view_${createShareToken()}`,
});

export const workspaceShareKeysFromUrl = (
  href = window.location.href,
  fallback = createWorkspaceShareKeys(),
): WorkspaceShareKeys => {
  const url = new URL(href);
  const access = url.searchParams.get("access");
  const share = url.searchParams.get("share");
  return {
    editKey: access === "edit" && share ? share : fallback.editKey,
    viewKey: access === "view" && share ? share : fallback.viewKey,
  };
};

export const ensureWorkspaceShareKeys = (
  state: SyncrelState,
  keys = createWorkspaceShareKeys(),
): SyncrelState => {
  if (state.workspace.share?.editKey && state.workspace.share.viewKey) return state;
  const next = cloneState(state);
  next.workspace.share = {
    editKey: state.workspace.share?.editKey || keys.editKey,
    viewKey: state.workspace.share?.viewKey || keys.viewKey,
  };
  return next;
};

export const workspaceShareLink = (
  room: string,
  access: ShareAccess,
  href = window.location.href,
  keys?: WorkspaceShareKeys,
): string => {
  const url = new URL(href);
  url.searchParams.set("room", room);
  url.searchParams.set("access", access);
  const shareKey = access === "view" ? keys?.viewKey : keys?.editKey;
  if (shareKey) url.searchParams.set("share", shareKey);
  return url.toString();
};

export const createPollVotePacket = (
  state: SyncrelState,
  entityId: string,
  pollId: string,
  href = currentHref(),
): PollVotePacket | null => {
  const entity = state.entities.find((item) => item.id === entityId) ?? null;
  const poll = entity?.polls?.find((item) => item.id === pollId) ?? null;
  if (!entity || !poll || poll.options.length === 0) return null;
  return pollVotePacketFromEntity(state, entity, poll, href);
};

export const pollVoteLink = (
  state: SyncrelState,
  entityId: string,
  pollId: string,
  href = currentHref(),
): string => {
  const packet = createPollVotePacket(state, entityId, pollId, href);
  if (!packet) return "";
  const url = new URL(href, FALLBACK_HREF);
  url.search = "";
  url.hash = "";
  url.searchParams.set(POLL_VOTE_PARAM, encodePollVotePacket(packet));
  return url.toString();
};

export const encodePollVotePacket = (packet: PollVotePacket): string => (
  textToBase64Url(JSON.stringify(packet))
);

export const decodePollVotePacket = (encoded: string | null | undefined): PollVotePacket | null => {
  if (!encoded) return null;
  try {
    const parsed = JSON.parse(base64UrlToText(encoded)) as Partial<PollVotePacket>;
    if (isPollVotePacket(parsed)) return parsed;
  } catch {
    return null;
  }
  return null;
};

export const pollVotePacketFromUrl = (href = currentHref()): PollVotePacket | null => {
  try {
    return decodePollVotePacket(new URL(href, FALLBACK_HREF).searchParams.get(POLL_VOTE_PARAM));
  } catch {
    return null;
  }
};

export const pollVoteChoiceFromUrl = (href = currentHref()): string | null => {
  try {
    return new URL(href, FALLBACK_HREF).searchParams.get(POLL_CHOICE_PARAM);
  } catch {
    return null;
  }
};

export const pollVoteChoiceLink = (
  packet: PollVotePacket,
  optionId: string,
  href = currentHref(),
): string => {
  const url = new URL(href, FALLBACK_HREF);
  url.searchParams.set(POLL_VOTE_PARAM, encodePollVotePacket(packet));
  url.searchParams.set(POLL_CHOICE_PARAM, optionId);
  return url.toString();
};

export const pollVoteReturnLink = (packet: PollVotePacket, optionId: string): string => {
  const url = new URL(packet.backHref, FALLBACK_HREF);
  url.searchParams.set(POLL_RETURN_ENTITY_PARAM, packet.entityId);
  url.searchParams.set(POLL_RETURN_POLL_PARAM, packet.pollId);
  url.searchParams.set(POLL_RETURN_OPTION_PARAM, optionId);
  return url.toString();
};

export const pollVoteReturnFromUrl = (href = currentHref()): PollVoteReturn | null => {
  try {
    const params = new URL(href, FALLBACK_HREF).searchParams;
    const entityId = params.get(POLL_RETURN_ENTITY_PARAM);
    const pollId = params.get(POLL_RETURN_POLL_PARAM);
    const optionId = params.get(POLL_RETURN_OPTION_PARAM);
    if (!entityId || !pollId || !optionId) return null;
    return { entityId, pollId, optionId };
  } catch {
    return null;
  }
};

export const clearPollVoteReturnParams = (href = currentHref()): string => {
  const url = new URL(href, FALLBACK_HREF);
  url.searchParams.delete(POLL_RETURN_ENTITY_PARAM);
  url.searchParams.delete(POLL_RETURN_POLL_PARAM);
  url.searchParams.delete(POLL_RETURN_OPTION_PARAM);
  return url.toString();
};

export const accessModeFromUrl = (
  href = window.location.href,
  state?: SyncrelState,
): ShareAccess => {
  const url = new URL(href);
  const requested = url.searchParams.get("access");
  if (requested === "view") return "view";
  if (requested !== "edit") return "edit";
  const editKey = state?.workspace.share?.editKey;
  if (!editKey) return "view";
  return url.searchParams.get("share") === editKey ? "edit" : "view";
};

export const shouldStartReadOnlyFromUrl = (href = window.location.href): boolean => (
  new URL(href).searchParams.has("access")
);

const pollVotePacketFromEntity = (
  state: SyncrelState,
  entity: SyncrelEntity,
  poll: SpecPoll,
  href: string,
): PollVotePacket => ({
  version: 1,
  room: state.workspace.room,
  entityId: entity.id,
  pollId: poll.id,
  title: entity.name,
  excerpt: specExcerpt(entity.doc, entity.name),
  question: poll.question,
  options: poll.options.map((option) => ({ id: option.id, label: option.label })),
  backHref: workspaceShareLink(state.workspace.room, "view", href, state.workspace.share),
});

const specExcerpt = (doc: string, fallback: string): string => {
  const text = doc
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^[-*]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim() || fallback;
  return text.length > 260 ? `${text.slice(0, 257).trimEnd()}...` : text;
};

const isPollVotePacket = (value: Partial<PollVotePacket>): value is PollVotePacket => (
  value.version === 1 &&
  typeof value.room === "string" &&
  typeof value.entityId === "string" &&
  typeof value.pollId === "string" &&
  typeof value.title === "string" &&
  typeof value.excerpt === "string" &&
  typeof value.question === "string" &&
  typeof value.backHref === "string" &&
  Array.isArray(value.options) &&
  value.options.length > 0 &&
  value.options.every((option) => {
    const candidate = option as Partial<PollVotePacketOption> | null;
    return Boolean(candidate && typeof candidate.id === "string" && typeof candidate.label === "string");
  })
);

const currentHref = (): string => (
  typeof window === "undefined" ? FALLBACK_HREF : window.location.href
);

const textToBase64Url = (text: string): string => {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
};

const base64UrlToText = (encoded: string): string => {
  const base64 = encoded.replaceAll("-", "+").replaceAll("_", "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
};
