import { handleRoomRequest, type RoomRecordStore } from "./room-api";
import {
  createUpstashRoomRecordStore,
  persistenceNotConfiguredResponse,
} from "./upstash-room-store";

type RoomRecordStoreFactory = () => RoomRecordStore | null;

export const createVercelRoomRequestHandler = (
  storeFactory: RoomRecordStoreFactory = createUpstashRoomRecordStore,
): (request: Request) => Promise<Response> => async (request) => {
  const store = storeFactory();
  if (!store) return persistenceNotConfiguredResponse();
  return handleRoomRequest(request, store);
};

export const handleVercelRoomRequest = createVercelRoomRequestHandler();
