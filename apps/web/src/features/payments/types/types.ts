export type PaymentChannel = 'codi_qr' | 'codi_push' | 'payment_link';
/** Web app only issues live CoDi charges via pey. */
export type PaymentMode = 'live';
export type PaymentStatus = 'PENDING' | 'PAID' | 'EXPIRED' | 'CANCELLED';

export interface GatewayStatus {
  api_configured: boolean;
  webhook_secret_configured: boolean;
  api_base_url: string;
  default_mode: PaymentMode;
}

export interface PaymentCharge {
  id: string;
  channel: PaymentChannel;
  mode: PaymentMode;
  status: PaymentStatus;
  amount_mxn: string;
  concept: string;
  created_at: string;
  external_id: string;
  num_ref: string | null;
  phone_number_masked: string | null;
  qr_string: string | null;
  qr_image_base64: string | null;
  codi_id: string | null;
  payment_url: string | null;
  paid_at: string | null;
  metadata: Record<string, string> | null;
}

export interface WebhookRecord {
  id: string;
  event_type: string;
  verified: boolean;
  mode: PaymentMode;
  received_at: string;
  charge_external_id: string | null;
  amount_mxn: string | null;
  payload: Record<string, unknown>;
}

export interface ApiErrorEnvelope {
  error?: {
    code?: string;
    message?: string;
    details?: Array<{ field?: string; code?: string; message?: string }>;
  };
}

export class SaldaApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export interface CreateQrInput {
  amount_mxn: number;
  concept: string;
  expiration: number;
  num_ref: string;
  bank_account_id?: string;
  metadata?: Record<string, string>;
}

export interface CreatePushInput {
  amount_mxn: number;
  phone_number: string;
  concept: string;
  expiration: number;
  num_ref: string;
  bank_account_id?: string;
  metadata?: Record<string, string>;
}

export interface CreateLinkInput {
  amount_mxn: number;
  concept: string;
  has_tip: boolean;
  is_multiple_payments: boolean;
  client_reference_id?: string;
  metadata?: Record<string, string>;
}
