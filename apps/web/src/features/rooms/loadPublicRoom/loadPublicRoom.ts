import { fetchServerJson } from '@/features/api/serverFetch/serverFetch';
import type { GatewayStatus } from '@/features/payments/types/types';
import type { ClearingRoom } from '@/features/rooms/types/types';

const ROOM_ID_PATTERN = /^SAL-[A-Z0-9]{6}$/;
const NOT_FOUND_STATUSES = new Set([400, 404, 422]);

export type PublicRoomLoadResult =
  | { readonly kind: 'ready'; readonly room: ClearingRoom; readonly gatewayStatus: GatewayStatus | null }
  | { readonly kind: 'not_found' }
  | { readonly kind: 'client_fallback'; readonly gatewayStatus: GatewayStatus | null };

function isClearingRoom(value: unknown): value is ClearingRoom {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.room_id === 'string' && Array.isArray(candidate.legs);
}

function isGatewayStatus(value: unknown): value is GatewayStatus {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.api_configured === 'boolean';
}

export async function loadPublicRoom(rawRoomId: string): Promise<PublicRoomLoadResult> {
  const roomId = rawRoomId.trim();
  if (!ROOM_ID_PATTERN.test(roomId)) {
    return { kind: 'not_found' };
  }

  const [roomRes, statusRes] = await Promise.all([
    fetchServerJson<ClearingRoom>(`/api/rooms/${encodeURIComponent(roomId)}`, {
      isValid: isClearingRoom
    }),
    fetchServerJson<GatewayStatus>('/api/payments/status', {
      isValid: isGatewayStatus
    })
  ]);

  const gatewayStatus = statusRes.ok ? statusRes.data : null;

  if (roomRes.ok) {
    return { kind: 'ready', room: roomRes.data, gatewayStatus };
  }
  if (roomRes.reason === 'http_error' && NOT_FOUND_STATUSES.has(roomRes.status)) {
    return { kind: 'not_found' };
  }
  return { kind: 'client_fallback', gatewayStatus };
}
