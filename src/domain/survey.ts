import LZString from "lz-string";
import { cloneState, numberField, type SyncrelState, type SurveyVote } from "./types";

export interface SurveyFeature {
  id: string;
  name: string;
  summary: string;
  score?: number;
}

export interface SurveyPayload {
  version: 1;
  workspaceId: string;
  workspaceName: string;
  audience: string;
  expiresAt: number | null;
  features: SurveyFeature[];
}

export interface SurveyResponseInput {
  respondent: string;
  receivedAt: number;
  votes: Array<{
    entityId: string;
    score: number;
    note: string;
  }>;
}

export const createSurveyToken = (
  state: SyncrelState,
  entityIds: string[],
  options: { audience: string; expiresAt?: number | null },
): string => {
  const selected = state.entities.filter((entity) => entityIds.includes(entity.id));
  const payload: SurveyPayload = {
    version: 1,
    workspaceId: state.workspace.id,
    workspaceName: state.workspace.name,
    audience: options.audience,
    expiresAt: options.expiresAt ?? null,
    features: selected.map((entity) => ({
      id: entity.id,
      name: entity.name,
      summary: firstParagraph(entity.doc) || String(entity.fields.summary ?? ""),
      score: typeof entity.fields.riceScore === "number" ? entity.fields.riceScore : undefined,
    })),
  };
  return LZString.compressToEncodedURIComponent(JSON.stringify(payload));
};

export const decodeSurveyToken = (token: string): SurveyPayload => {
  const raw = LZString.decompressFromEncodedURIComponent(token);
  if (!raw) throw new Error("Survey token is empty or invalid.");
  const parsed = JSON.parse(raw) as SurveyPayload;
  if (parsed.version !== 1 || !Array.isArray(parsed.features)) {
    throw new Error("Unsupported survey payload.");
  }
  return parsed;
};

export const mergeSurveyResponse = (state: SyncrelState, response: SurveyResponseInput): SyncrelState => {
  const next = cloneState(state);
  const votes: SurveyVote[] = response.votes.map((vote, index) => ({
    id: `${response.respondent.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${vote.entityId}-${response.receivedAt}-${index}`,
    entityId: vote.entityId,
    respondent: response.respondent,
    score: clampVote(vote.score),
    note: vote.note,
    receivedAt: response.receivedAt,
  }));
  next.votes = [...next.votes, ...votes];
  next.entities = next.entities.map((entity) => {
    const total = next.votes
      .filter((vote) => vote.entityId === entity.id)
      .reduce((sum, vote) => sum + vote.score, 0);
    return {
      ...entity,
      fields: {
        ...entity.fields,
        priorityVotes: total || numberField(entity.fields, "priorityVotes"),
      },
    };
  });
  next.workspace.updatedAt = Date.now();
  return next;
};

const firstParagraph = (doc: string): string => doc
  .split(/\n{2,}/)
  .map((line) => line.replace(/^#+\s*/, "").trim())
  .find(Boolean) ?? "";

const clampVote = (score: number): number => Math.max(0, Math.min(5, Math.round(score)));
