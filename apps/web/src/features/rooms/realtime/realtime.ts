import type { ClearingRoom } from '@/features/rooms/types/types';

export type RoomUpdateReason = 'charge_attached' | 'leg_paid';

export type RoomConnectionState = 'connecting' | 'live' | 'reconnecting' | 'offline';

export type RoomSocketFrame =
  | { type: 'room_snapshot'; room: ClearingRoom }
  | { type: 'room_updated'; reason?: RoomUpdateReason; room: ClearingRoom }
  | { type: 'pong' };

export interface RoomRealtimeHandlers {
  onRoom: (room: ClearingRoom, reason?: RoomUpdateReason) => void;
  onStateChange?: (state: RoomConnectionState) => void;
}

const HEARTBEAT_MS = 25_000;
const BASE_RECONNECT_MS = 1_000;
const MAX_RECONNECT_MS = 8_000;
const POLICY_CLOSE_CODE = 1008;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isClearingRoom(value: unknown): value is ClearingRoom {
  return (
    isRecord(value) &&
    typeof value.room_id === 'string' &&
    Array.isArray(value.legs) &&
    typeof value.status === 'string'
  );
}

function parseReason(value: unknown): RoomUpdateReason | undefined {
  if (value === 'charge_attached' || value === 'leg_paid') {
    return value;
  }
  return undefined;
}

export function parseRoomSocketFrame(raw: string): RoomSocketFrame | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(parsed) || typeof parsed.type !== 'string') {
    return null;
  }

  switch (parsed.type) {
    case 'room_snapshot':
      return isClearingRoom(parsed.room) ? { type: 'room_snapshot', room: parsed.room } : null;
    case 'room_updated':
      return isClearingRoom(parsed.room)
        ? {
            type: 'room_updated',
            reason: parseReason(parsed.reason),
            room: parsed.room
          }
        : null;
    case 'pong':
      return { type: 'pong' };
    default:
      return null;
  }
}

export function connectRoomRealtime(
  roomId: string,
  handlers: RoomRealtimeHandlers
): () => void {
  if (typeof window === 'undefined' || typeof WebSocket === 'undefined') {
    handlers.onStateChange?.('offline');
    return () => {};
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const url = `${protocol}//${window.location.host}/api/rooms/${encodeURIComponent(roomId)}/ws`;

  let socket: WebSocket | null = null;
  let pingTimer: number | null = null;
  let reconnectTimer: number | null = null;
  let attempt = 0;
  let closedByClient = false;

  function clearTimers() {
    if (pingTimer !== null) {
      window.clearInterval(pingTimer);
      pingTimer = null;
    }
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  }

  function scheduleReconnect() {
    if (closedByClient) return;
    attempt += 1;
    const delay = Math.min(BASE_RECONNECT_MS * 2 ** (attempt - 1), MAX_RECONNECT_MS);
    handlers.onStateChange?.('reconnecting');
    reconnectTimer = window.setTimeout(openSocket, delay);
  }

  function openSocket() {
    if (closedByClient) return;
    handlers.onStateChange?.(attempt === 0 ? 'connecting' : 'reconnecting');

    try {
      socket = new WebSocket(url);
    } catch {
      scheduleReconnect();
      return;
    }

    socket.addEventListener('open', () => {
      attempt = 0;
      handlers.onStateChange?.('live');
      pingTimer = window.setInterval(() => {
        if (socket && socket.readyState === WebSocket.OPEN) {
          socket.send('ping');
        }
      }, HEARTBEAT_MS);
    });

    socket.addEventListener('message', (event) => {
      const frame = parseRoomSocketFrame(String(event.data));
      if (!frame) return;
      switch (frame.type) {
        case 'room_snapshot':
          handlers.onRoom(frame.room);
          break;
        case 'room_updated':
          handlers.onRoom(frame.room, frame.reason);
          break;
        case 'pong':
          break;
      }
    });

    socket.addEventListener('close', (event) => {
      if (pingTimer !== null) {
        window.clearInterval(pingTimer);
        pingTimer = null;
      }
      if (closedByClient || event.code === POLICY_CLOSE_CODE) {
        handlers.onStateChange?.('offline');
        return;
      }
      scheduleReconnect();
    });

    socket.addEventListener('error', () => {
      // Close event handles reconnect backoff cleanly.
    });
  }

  openSocket();

  return () => {
    closedByClient = true;
    clearTimers();
    if (socket && socket.readyState <= WebSocket.OPEN) {
      socket.close();
    }
  };
}
