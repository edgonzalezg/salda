import { SaldaApiError, type ApiErrorEnvelope } from '@/features/payments/types/types';
import {
  connectRoomRealtime,
  type RoomConnectionState,
  type RoomRealtimeHandlers
} from '@/features/rooms/realtime/realtime';
import type {
  AttachLegChargeInput,
  ClearingRoom,
  CreateRoomInput
} from '@/features/rooms/types/types';

export type { RoomConnectionState, RoomRealtimeHandlers };

export interface RoomClient {
  createRoom(input: CreateRoomInput): Promise<ClearingRoom>;
  listRooms(): Promise<ClearingRoom[]>;
  getRoom(roomId: string): Promise<ClearingRoom>;
  attachLegCharge(
    roomId: string,
    legId: string,
    input: AttachLegChargeInput
  ): Promise<ClearingRoom>;
  subscribeRoom?(roomId: string, handlers: RoomRealtimeHandlers): () => void;
}

async function requestRoomJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {})
    }
  });
  if (!response.ok) {
    let code = 'room_request_failed';
    let message = `HTTP ${response.status}`;
    try {
      const body = (await response.json()) as ApiErrorEnvelope;
      code = body.error?.code ?? code;
      message = body.error?.message ?? message;
    } catch {
      // Preserve HTTP status fallback when response is not JSON.
    }
    throw new SaldaApiError(code, message, response.status);
  }
  return (await response.json()) as T;
}

export const httpRoomClient: RoomClient = {
  createRoom: (input) =>
    requestRoomJson<ClearingRoom>('/api/rooms', {
      method: 'POST',
      body: JSON.stringify(input)
    }),
  listRooms: () => requestRoomJson<ClearingRoom[]>('/api/rooms'),
  getRoom: (roomId) => requestRoomJson<ClearingRoom>(`/api/rooms/${encodeURIComponent(roomId)}`),
  attachLegCharge: (roomId, legId, input) =>
    requestRoomJson<ClearingRoom>(
      `/api/rooms/${encodeURIComponent(roomId)}/legs/${encodeURIComponent(legId)}/charge`,
      {
        method: 'POST',
        body: JSON.stringify(input)
      }
    ),
  subscribeRoom: connectRoomRealtime
};
