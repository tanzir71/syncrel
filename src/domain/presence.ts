export interface PresenceUser {
  id: string;
  name: string;
  color: string;
  selectedEntityId: string | null;
  updatedAt: number;
  local?: boolean;
}
