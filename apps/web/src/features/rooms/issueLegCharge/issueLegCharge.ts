import type { PaymentGatewayClient } from '@/features/payments/client/client';
import type { PaymentChannel, PaymentCharge } from '@/features/payments/types/types';
import type { RoomClient } from '@/features/rooms/client/client';
import { buildLegConcept, buildLegNumRef } from '@/features/rooms/helpers/helpers';
import type { ClearingRoom, RoomLeg } from '@/features/rooms/types/types';

export interface IssueLegChargeParams {
  paymentClient: PaymentGatewayClient;
  roomClient: RoomClient;
  room: ClearingRoom;
  leg: RoomLeg;
  legIndex: number;
  channel: PaymentChannel;
  phoneNumber?: string;
}

export interface IssueLegChargeResult {
  room: ClearingRoom;
  charge: PaymentCharge;
}

export async function issueLegCharge({
  paymentClient,
  roomClient,
  room,
  leg,
  legIndex,
  channel,
  phoneNumber
}: IssueLegChargeParams): Promise<IssueLegChargeResult> {
  const amountMxn = Math.round(leg.amount_cents) / 100;
  const numRef = buildLegNumRef(room.room_id, legIndex);
  const metadata = {
    room_id: room.room_id,
    leg_id: leg.leg_id
  };

  let charge: PaymentCharge;
  if (channel === 'codi_qr') {
    charge = await paymentClient.createCodiQr({
      amount_mxn: amountMxn,
      concept: buildLegConcept(room, leg, 40),
      expiration: 600,
      num_ref: numRef,
      metadata
    });
  } else if (channel === 'codi_push') {
    charge = await paymentClient.sendCodiPush({
      amount_mxn: amountMxn,
      phone_number: (phoneNumber ?? '').trim(),
      concept: buildLegConcept(room, leg, 40),
      expiration: 600,
      num_ref: numRef,
      metadata
    });
  } else {
    charge = await paymentClient.createPaymentLink({
      amount_mxn: amountMxn,
      concept: buildLegConcept(room, leg, 60),
      has_tip: false,
      is_multiple_payments: false,
      client_reference_id: `${room.room_id}-${leg.leg_id}`,
      metadata
    });
  }

  const updatedRoom = await roomClient.attachLegCharge(room.room_id, leg.leg_id, {
    charge_id: charge.id,
    channel: charge.channel,
    external_id: charge.external_id,
    qr_string: charge.qr_string,
    payment_url: charge.payment_url,
    phone_masked: charge.phone_number_masked
  });

  return { room: updatedRoom, charge };
}
