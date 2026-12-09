import type { PaymentChannel, PaymentCharge } from '@/features/payments/types/types';
import type { ClearingRoom, RoomLeg } from '@/features/rooms/types/types';

export function buildLegConcept(room: ClearingRoom, leg: RoomLeg, maxLength: number): string {
  const base = `${leg.debtor} a ${leg.creditor} · ${room.title}`;
  return base.slice(0, maxLength);
}

export function buildLegNumRef(roomId: string, legIndex: number): string {
  const numericTail = roomId.replace(/[^0-9]/g, '').slice(-4) || '2026';
  return `${numericTail}${legIndex + 1}`.slice(0, 7);
}

export function buildRoomSharePath(roomId: string): string {
  return `/pay/${encodeURIComponent(roomId)}`;
}

export function buildRoomShareUrl(roomId: string): string {
  const path = buildRoomSharePath(roomId);
  if (typeof window === 'undefined') return path;
  return `${window.location.origin}${path}`;
}

export function resolveLegCharge(
  room: ClearingRoom,
  leg: RoomLeg,
  knownCharges: readonly PaymentCharge[]
): PaymentCharge | null {
  if (!leg.charge_id || !leg.channel || !leg.external_id) return null;

  const matched = knownCharges.find((charge) => charge.id === leg.charge_id);
  if (matched) {
    if (leg.status === 'PAID' && matched.status !== 'PAID') {
      return { ...matched, status: 'PAID', paid_at: leg.paid_at ?? matched.paid_at };
    }
    return matched;
  }

  const channel: PaymentChannel = leg.channel;

  return {
    id: leg.charge_id,
    channel,
    mode: 'live',
    status: leg.status === 'PAID' ? 'PAID' : 'PENDING',
    amount_mxn: (leg.amount_cents / 100).toFixed(2),
    concept: buildLegConcept(room, leg, 60),
    created_at: room.created_at,
    external_id: leg.external_id,
    num_ref: null,
    phone_number_masked: leg.phone_masked,
    qr_string: leg.qr_string,
    qr_image_base64: null,
    codi_id: null,
    payment_url: leg.payment_url,
    paid_at: leg.paid_at,
    metadata: { room_id: room.room_id, leg_id: leg.leg_id }
  };
}
