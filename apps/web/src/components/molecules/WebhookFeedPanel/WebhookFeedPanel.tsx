import { RefreshCw } from 'lucide-react';

import { StatusTag } from '@/components/atoms/StatusTag/StatusTag';
import type {
  PaymentChannel,
  PaymentCharge,
  PaymentStatus,
  WebhookRecord
} from '@/features/payments/types/types';
import { formatMxnAmount } from '@/features/settlements/format/format';

export interface WebhookFeedPanelProps {
  charges: PaymentCharge[];
  webhooks: WebhookRecord[];
  isLoading: boolean;
  errorMessage?: string | null;
  onRefresh: () => void | Promise<void>;
  onSelectCharge?: (charge: PaymentCharge) => void;
}

const CHANNEL_LABELS: Record<PaymentChannel, string> = {
  codi_qr: 'QR CoDi',
  codi_push: 'Push CoDi',
  payment_link: 'Link de pago'
};

const STATUS_BADGE: Record<
  PaymentStatus,
  { label: string; tone: 'paid' | 'pending' | 'error' | 'neutral' }
> = {
  PAID: { label: 'Pagado', tone: 'paid' },
  PENDING: { label: 'Pendiente', tone: 'pending' },
  EXPIRED: { label: 'Expirado', tone: 'neutral' },
  CANCELLED: { label: 'Cancelado', tone: 'error' }
};

type ActivityItem =
  | {
      kind: 'charge';
      id: string;
      at: number;
      charge: PaymentCharge;
    }
  | {
      kind: 'webhook';
      id: string;
      at: number;
      hook: WebhookRecord;
    };

function formatTime(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat('es-MX', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

function toTimestamp(isoDate: string): number {
  const value = Date.parse(isoDate);
  return Number.isNaN(value) ? 0 : value;
}

function buildActivity(charges: PaymentCharge[], webhooks: WebhookRecord[]): ActivityItem[] {
  const items: ActivityItem[] = [
    ...charges.map((charge) => ({
      kind: 'charge' as const,
      id: `charge-${charge.id}`,
      at: toTimestamp(charge.created_at),
      charge
    })),
    ...webhooks.map((hook) => ({
      kind: 'webhook' as const,
      id: `hook-${hook.id}`,
      at: toTimestamp(hook.received_at),
      hook
    }))
  ];

  return items.sort((a, b) => b.at - a.at).slice(0, 10);
}

export function WebhookFeedPanel({
  charges,
  webhooks,
  isLoading,
  errorMessage,
  onRefresh,
  onSelectCharge
}: WebhookFeedPanelProps) {
  const activity = buildActivity(charges, webhooks);

  return (
    <div className="wb-activity">
      <div className="wb-activity-head">
        <div className="wb-feed-meta">
          <span className="wb-feed-title">Resultados en vivo</span>
          <span className="wb-feed-sub">
            {charges.length} cobros · {webhooks.length} confirmaciones · {activity.length} recientes
          </span>
        </div>
        <button
          type="button"
          className="wb-secondary-btn"
          disabled={isLoading}
          onClick={onRefresh}
        >
          <RefreshCw size={14} aria-hidden="true" />
          <span>{isLoading ? 'Actualizando…' : 'Actualizar'}</span>
        </button>
      </div>

      {errorMessage && (
        <div className="wb-alert wb-alert--error" role="alert">
          {errorMessage}
        </div>
      )}

      {activity.length === 0 ? (
        <div className="wb-feed-item">
          <span className="wb-feed-sub">
            Aún no hay actividad. Genera un cobro o confirma un pago para ver el timeline en vivo.
          </span>
        </div>
      ) : (
        <div className="wb-activity-list wb-scroll" role="list" aria-label="Timeline de actividad">
          {activity.map((item) => {
            if (item.kind === 'charge') {
              const { charge } = item;
              const statusMeta = STATUS_BADGE[charge.status];

              return (
                <article key={item.id} className="wb-activity-card" role="listitem">
                  <div className="wb-activity-card-main">
                    <div className="wb-feed-meta">
                      <span className="wb-feed-title">
                        Cobro · {CHANNEL_LABELS[charge.channel]} ·{' '}
                        {formatMxnAmount(charge.amount_mxn)}
                      </span>
                      <span className="wb-feed-sub">
                        {charge.concept} · {formatTime(charge.created_at)}
                      </span>
                    </div>
                    <div className="wb-activity-tags">
                      <StatusTag label={statusMeta.label} tone={statusMeta.tone} />
                    </div>
                  </div>

                  <div className="wb-activity-actions">
                    {onSelectCharge && (
                      <button
                        type="button"
                        className="wb-secondary-btn wb-btn-compact"
                        onClick={() => onSelectCharge(charge)}
                      >
                        Ver cobro
                      </button>
                    )}
                  </div>
                </article>
              );
            }

            const { hook } = item;
            return (
              <article key={item.id} className="wb-activity-card" role="listitem">
                <div className="wb-activity-card-main">
                  <div className="wb-feed-meta">
                    <span className="wb-feed-title">
                      Confirmación bancaria
                      {hook.amount_mxn ? ` · ${formatMxnAmount(hook.amount_mxn)}` : ''}
                    </span>
                    <span className="wb-feed-sub">{formatTime(hook.received_at)}</span>
                  </div>
                  <div className="wb-activity-tags">
                    {hook.verified ? (
                      <StatusTag label="Confirmado" tone="paid" />
                    ) : (
                      <StatusTag label="Recibido" tone="neutral" />
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
