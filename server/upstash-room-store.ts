import { Redis } from "@upstash/redis";
import type { RemoteRoomRecord } from "../src/domain/remote-room-record";
import type { RoomRecordStore } from "./room-api";

export interface UpstashRoomStoreEnv {
  UPSTASH_REDIS_REST_URL?: string;
  UPSTASH_REDIS_REST_TOKEN?: string;
}

interface RedisClient {
  get<TData>(key: string): Promise<TData | null>;
  set(key: string, value: unknown): Promise<unknown>;
}

export interface UpstashRedisCredentials {
  url: string;
  token: string;
}

export type UpstashRedisFactory = (credentials: UpstashRedisCredentials) => RedisClient;

const ROOM_KEY_PREFIX = "syncrel:room:";

export const createUpstashRoomRecordStore = (
  env: UpstashRoomStoreEnv = roomStoreEnvFromRuntime(),
  redisFactory: UpstashRedisFactory = (credentials) => new Redis(credentials),
): RoomRecordStore | null => {
  const url = env.UPSTASH_REDIS_REST_URL?.trim();
  const token = env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;

  const redis = redisFactory({ url, token });
  return {
    async get(key) {
      return await redis.get<RemoteRoomRecord>(roomRecordRedisKey(key));
    },
    async set(key, record) {
      await redis.set(roomRecordRedisKey(key), record);
    },
  };
};

export const roomRecordRedisKey = (roomId: string): string => `${ROOM_KEY_PREFIX}${roomId}`;

export const persistenceNotConfiguredResponse = (): Response => new Response(JSON.stringify({
  ok: false,
  error: "persistence not configured",
}), {
  status: 503,
  headers: { "Content-Type": "application/json" },
});

export const roomStoreEnvFromRuntime = (): UpstashRoomStoreEnv => {
  const runtime = globalThis as typeof globalThis & {
    process?: { env?: Record<string, string | undefined> };
  };
  return runtime.process?.env ?? {};
};
