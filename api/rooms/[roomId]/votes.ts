import { handleVercelRoomRequest } from "../../../server/vercel-room-handler";

export const config = {
  runtime: "edge",
};

export default handleVercelRoomRequest;
