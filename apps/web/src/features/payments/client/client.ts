import {
  SaldaApiError,
  type ApiErrorEnvelope,
  type CreateLinkInput,
  type CreatePushInput,
  type CreateQrInput,
  type GatewayStatus,
  type PaymentCharge,
  type WebhookRecord
} from '../types/types';

const LIVE = 'live' as const;

export interface PaymentGatewayClient {
  fetchStatus(): Promise<GatewayStatus>;
  fetchCharges(): Promise<PaymentCharge[]>;
  fetchWebhooks(): Promise<WebhookRecord[]>;
  createCodiQr(input: CreateQrInput): Promise<PaymentCharge>;
  sendCodiPush(input: CreatePushInput): Promise<PaymentCharge>;
  createPaymentLink(input: CreateLinkInput): Promise<PaymentCharge>;
  updatePaymentLinkAmount(linkId: string, amountMxn: number): Promise<PaymentCharge>;
  inspectPaymentLink(linkId: string): Promise<Record<string, unknown>>;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {})
    }
  });
  if (!response.ok) {
    let code = 'unknown_error';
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

export const httpPaymentClient: PaymentGatewayClient = {
  fetchStatus: () => requestJson<GatewayStatus>('/api/payments/status'),
  fetchCharges: () => requestJson<PaymentCharge[]>('/api/payments/charges'),
  fetchWebhooks: () => requestJson<WebhookRecord[]>('/api/webhooks/pey'),
  createCodiQr: (input) =>
    requestJson<PaymentCharge>('/api/payments/codi/qr', {
      method: 'POST',
      body: JSON.stringify({
        ...input,
        mode: LIVE,
        generate_image: false,
        bank_account_id: input.bank_account_id || undefined
      })
    }),
  sendCodiPush: (input) =>
    requestJson<PaymentCharge>('/api/payments/codi/push', {
      method: 'POST',
      body: JSON.stringify({
        ...input,
        mode: LIVE,
        bank_account_id: input.bank_account_id || undefined
      })
    }),
  createPaymentLink: (input) =>
    requestJson<PaymentCharge>('/api/payments/links', {
      method: 'POST',
      body: JSON.stringify({
        ...input,
        mode: LIVE,
        client_reference_id: input.client_reference_id || undefined
      })
    }),
  updatePaymentLinkAmount: (linkId, amount_mxn) =>
    requestJson<PaymentCharge>(`/api/payments/links/${encodeURIComponent(linkId)}/amount`, {
      method: 'POST',
      body: JSON.stringify({ amount_mxn, mode: LIVE })
    }),
  inspectPaymentLink: (linkId) =>
    requestJson<Record<string, unknown>>(
      `/api/payments/links/${encodeURIComponent(linkId)}?mode=${LIVE}`
    )
};
