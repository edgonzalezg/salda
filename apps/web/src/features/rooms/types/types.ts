import type { PaymentChannel, PaymentMode } from '@/features/payments/types/types';

export type RoomStatus = 'OPEN' | 'PARTIAL' | 'SETTLED';
export type RoomLegStatus = 'PENDING' | 'ISSUED' | 'PAID';

export interface CreateRoomLegInput {
  debtor: string;
  creditor: string;
  amount_cents: number;
}

export interface RoomLeg {
  leg_id: string;
  debtor: string;
  creditor: string;
  amount_cents: number;
  status: RoomLegStatus;
  charge_id: string | null;
  channel: PaymentChannel | null;
  external_id: string | null;
  qr_string: string | null;
  payment_url: string | null;
  phone_masked: string | null;
  paid_at: string | null;
}

export interface ClearingRoom {
  room_id: string;
  title: string;
  category: string;
  mode: PaymentMode;
  status: RoomStatus;
  original_cents: number;
  residual_cents: number;
  saved_cents: number;
  paid_cents: number;
  reduction_ratio: number;
  progress_ratio: number;
  paid_count: number;
  total_count: number;
  created_at: string;
  legs: RoomLeg[];
}

export interface CreateRoomInput {
  title: string;
  category: string;
  mode: PaymentMode;
  original_cents: number;
  residual_cents: number;
  saved_cents: number;
  reduction_ratio: number;
  legs: CreateRoomLegInput[];
}

export interface AttachLegChargeInput {
  charge_id: string;
  channel: PaymentChannel;
  external_id: string;
  qr_string?: string | null;
  payment_url?: string | null;
  phone_masked?: string | null;
}
