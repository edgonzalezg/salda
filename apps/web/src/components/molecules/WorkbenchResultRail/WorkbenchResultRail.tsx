import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Smartphone
} from 'lucide-react';

import { QrCanvas } from '@/components/atoms/QrCanvas/QrCanvas';
import { StatusTag } from '@/components/atoms/StatusTag/StatusTag';
import type {
  GatewayStatus,
  PaymentChannel,
  PaymentCharge,
  PaymentStatus
} from '@/features/payments/types/types';
import { buildRoomSharePath, buildRoomShareUrl } from '@/features/rooms/helpers/helpers';
import type { ClearingRoom, RoomLeg } from '@/features/rooms/types/types';
import { formatMxnAmount, formatMxnCents, formatPercent } from '@/features/settlements/format/format';
import type { SettlementPlan } from '@/features/settlements/types/types';
import type { WorkbenchTab } from '@/features/showcase/workbenchEvents/workbenchEvents';

export type { WorkbenchTab };

export interface WorkbenchResultRailProps {
  activeTab: WorkbenchTab;
  activeCharge: PaymentCharge | null;
  activePlan: SettlementPlan | null;
  activeRoom?: ClearingRoom | null;
  activeRoomLeg?: RoomLeg | null;
  activeRoomCharge?: PaymentCharge | null;
  gatewayStatus: GatewayStatus | null;
  actionError?: string | null;
  hideOpenRoomLink?: boolean;
}

const CHANNEL_TITLES: Record<PaymentChannel, string> = {
  codi_qr: 'QR CoDi generado',
  codi_push: 'Notificación Push CoDi',
  payment_link: 'Link de pago alojado'
};

const CHARGE_STATUS_META: Record<
  PaymentStatus,
  { label: string; tone: 'paid' | 'pending' | 'error' | 'neutral' }
> = {
  PAID: { label: 'Pagado', tone: 'paid' },
  PENDING: { label: 'Pendiente', tone: 'pending' },
  EXPIRED: { label: 'Expirado', tone: 'neutral' },
  CANCELLED: { label: 'Cancelado', tone: 'error' }
};

export function WorkbenchResultRail({
  activeTab,
  activeCharge,
  activePlan,
  activeRoom = null,
  activeRoomLeg = null,
  activeRoomCharge = null,
  gatewayStatus,
  actionError,
  hideOpenRoomLink = false,
}: WorkbenchResultRailProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setCopiedKey(null);
  }, [activeCharge?.id, activeRoomCharge?.id, activeRoom?.room_id]);

  async function handleCopyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  }

  function renderChargeRail(
    charge: PaymentCharge,
    roomContext?: { room: ClearingRoom; leg: RoomLeg }
  ) {
    const isLegPaid = roomContext?.leg.status === 'PAID';
    const effectiveStatus: PaymentStatus = isLegPaid ? 'PAID' : charge.status;
    const statusMeta = CHARGE_STATUS_META[effectiveStatus];
    const roomProgress = roomContext ? Math.round(roomContext.room.progress_ratio * 100) : 0;
    const sharePath = roomContext ? buildRoomSharePath(roomContext.room.room_id) : '';

    return (
      <aside className="wb-rail" aria-label="Resultado del cobro activo">
        <div className="wb-rail-head">
          <span className="wb-rail-kicker">
            {roomContext
              ? `${CHANNEL_TITLES[charge.channel]} · ${roomContext.room.room_id}`
              : CHANNEL_TITLES[charge.channel]}
          </span>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <StatusTag label={statusMeta.label} tone={statusMeta.tone} />
          </div>
        </div>

        {roomContext && (
          <div className="wb-rail-leg-strip">
            <span className="wb-rail-leg-route">
              <strong>{roomContext.leg.debtor}</strong>
              <ArrowRight size={13} strokeWidth={2.2} aria-hidden="true" />
              <strong>{roomContext.leg.creditor}</strong>
            </span>
            <span className="t-mono wb-rail-leg-progress">
              Sala {roomProgress}% ({roomContext.room.paid_count}/{roomContext.room.total_count})
            </span>
          </div>
        )}

        <div className="wb-rail-center">
          {charge.qr_string ? (
            <QrCanvas
              payload={charge.qr_string}
              size={184}
              label={`Código QR CoDi por ${formatMxnAmount(charge.amount_mxn)}`}
            />
          ) : charge.payment_url ? (
            <div className="wb-row-list" style={{ width: '100%', gap: '0.65rem' }}>
              <div className="wb-rail-stat">
                <span className="wb-rail-big t-num">{formatMxnAmount(charge.amount_mxn)}</span>
                <span className="wb-rail-sub">{charge.concept}</span>
              </div>
              <a
                href={charge.payment_url}
                target="_blank"
                rel="noopener noreferrer"
                className="wb-dark-btn"
              >
                <ExternalLink size={15} aria-hidden="true" />
                <span>Abrir link de pago</span>
              </a>
              <button
                type="button"
                className="wb-dark-btn wb-dark-btn--ghost"
                onClick={() => void handleCopyText('pay-url', charge.payment_url ?? '')}
              >
                {copiedKey === 'pay-url' ? (
                  <Check size={15} aria-hidden="true" />
                ) : (
                  <Copy size={15} aria-hidden="true" />
                )}
                <span>{copiedKey === 'pay-url' ? 'Enlace copiado' : 'Copiar enlace'}</span>
              </button>
            </div>
          ) : (
            <div className="wb-rail-stat" style={{ alignItems: 'center' }}>
              <div className="wb-rail-push-badge" aria-hidden="true">
                <Smartphone size={22} />
              </div>
              <span className="wb-rail-big t-num">{formatMxnAmount(charge.amount_mxn)}</span>
              <span className="wb-rail-sub">
                Push enviado a{' '}
                <span className="t-mono">{charge.phone_number_masked ?? '••••••••••'}</span>
              </span>
            </div>
          )}

          {charge.qr_string && (
            <div className="wb-rail-stat">
              <span className="wb-rail-big t-num" style={{ fontSize: '1.95rem' }}>
                {formatMxnAmount(charge.amount_mxn)}
              </span>
              <span className="wb-rail-sub">{charge.concept}</span>
            </div>
          )}
        </div>

        <div className="wb-row-list" style={{ gap: '0.75rem' }}>
          <div className="wb-rail-meta">
            {charge.num_ref && (
              <div className="wb-rail-meta-row">
                <span>Referencia</span>
                <strong>{charge.num_ref}</strong>
              </div>
            )}
            {charge.phone_number_masked && (
              <div className="wb-rail-meta-row">
                <span>Celular</span>
                <strong>{charge.phone_number_masked}</strong>
              </div>
            )}
            <div className="wb-rail-meta-row">
              <span>Canal</span>
              <strong>{CHANNEL_TITLES[charge.channel]}</strong>
            </div>
          </div>

          {actionError && (
            <div className="wb-alert wb-alert--error" role="alert">
              {actionError}
            </div>
          )}

          {effectiveStatus === 'PAID' && (
            <div className="wb-rail-paid-pill">
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>
                {roomContext?.room.status === 'SETTLED'
                  ? 'Cuenta saldada al 100% en vivo'
                  : 'Pago confirmado por CoDi'}
              </span>
            </div>
          )}

          {charge.mode === 'live' && effectiveStatus === 'PENDING' && (
            <p className="wb-rail-sub" style={{ fontSize: 'var(--text-12)', textAlign: 'center' }}>
              La confirmación llega cuando el banco acredita el cobro CoDi.
            </p>
          )}

          {roomContext && !hideOpenRoomLink && (
            <a
              href={sharePath}
              target="_blank"
              rel="noopener noreferrer"
              className="wb-dark-btn wb-dark-btn--ghost"
            >
              <ExternalLink size={14} aria-hidden="true" />
              <span>Abrir sala pública</span>
            </a>
          )}
        </div>
      </aside>
    );
  }

  if (activeTab === 'rooms' && activeRoom) {
    if (activeRoomLeg && activeRoomCharge) {
      return renderChargeRail(activeRoomCharge, { room: activeRoom, leg: activeRoomLeg });
    }

    const progressPercent = Math.round(activeRoom.progress_ratio * 100);
    const remainingCents = Math.max(0, activeRoom.residual_cents - activeRoom.paid_cents);
    const isSettled = activeRoom.status === 'SETTLED';
    const sharePath = buildRoomSharePath(activeRoom.room_id);

    return (
      <aside className="wb-rail" aria-label="Avance en vivo de la sala de cobro">
        <div className="wb-rail-head">
          <span className="wb-rail-kicker">Sala {activeRoom.room_id}</span>
          <StatusTag
            label={
              isSettled
                ? 'Cuenta saldada al 100%'
                : activeRoom.status === 'PARTIAL'
                  ? 'Cobro en curso'
                  : 'Sala abierta'
            }
            tone={isSettled ? 'paid' : 'dark'}
          />
        </div>

        <div className="wb-rail-center">
          <div className="wb-rail-stat">
            <span className={isSettled ? 'wb-rail-big wb-rail-big--settled t-num' : 'wb-rail-big t-num'}>
              {progressPercent}%
            </span>
            <span className="wb-rail-sub">
              {isSettled
                ? 'Todos los pagos de esta sala fueron confirmados por CoDi'
                : 'Elige un pago a la izquierda para generar QR, Push o Link'}
            </span>
          </div>

          <div
            className="wb-rail-progress-bar"
            role="progressbar"
            aria-label="Porcentaje liquidado de la sala"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPercent}
          >
            <div
              className={
                isSettled
                  ? 'wb-rail-progress-fill wb-rail-progress-fill--settled'
                  : 'wb-rail-progress-fill'
              }
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <div className="wb-row-list" style={{ gap: '0.75rem' }}>
          <div className="wb-rail-meta">
            <div className="wb-rail-meta-row">
              <span>Liquidado</span>
              <strong>{formatMxnCents(activeRoom.paid_cents)}</strong>
            </div>
            <div className="wb-rail-meta-row">
              <span>Restante</span>
              <strong>{formatMxnCents(remainingCents)}</strong>
            </div>
            <div className="wb-rail-meta-row">
              <span>Pagos confirmados</span>
              <strong>
                {activeRoom.paid_count} de {activeRoom.total_count}
              </strong>
            </div>
            {activeRoom.saved_cents > 0 && (
              <div className="wb-rail-meta-row">
                <span>Flujo ahorrado</span>
                <strong>
                  {formatMxnCents(activeRoom.saved_cents)} ({formatPercent(activeRoom.reduction_ratio)})
                </strong>
              </div>
            )}
          </div>

          <div className="wb-rail-cta-row">
            {!hideOpenRoomLink && (
              <a
                href={sharePath}
                target="_blank"
                rel="noopener noreferrer"
                className="wb-dark-btn"
              >
                <ExternalLink size={14} aria-hidden="true" />
                <span>Abrir sala pública</span>
              </a>
            )}
            <button
              type="button"
              className="wb-text-btn"
              onClick={() => void handleCopyText('room-url', buildRoomShareUrl(activeRoom.room_id))}
            >
              {copiedKey === 'room-url' ? (
                <Check size={14} aria-hidden="true" />
              ) : (
                <Copy size={14} aria-hidden="true" />
              )}
              <span>{copiedKey === 'room-url' ? 'Copiado' : 'Copiar enlace'}</span>
            </button>
          </div>
        </div>
      </aside>
    );
  }

  if (activeTab === 'direct' && activeCharge) {
    return renderChargeRail(activeCharge);
  }

  if (activeTab === 'settlements' && activePlan) {
    const eliminatedCount = Math.max(
      0,
      activePlan.obligations.length - activePlan.residual_payments.length
    );

    return (
      <aside className="wb-rail" aria-label="Impacto de compensación de saldos">
        <div className="wb-rail-head">
          <span className="wb-rail-kicker">Impacto de compensación</span>
          <StatusTag label="0% comisión CoDi" tone="dark" />
        </div>

        <div className="wb-rail-center">
          <div className="wb-rail-stat">
            <span className="wb-rail-big t-num">
              {formatPercent(activePlan.reduction_ratio)}
            </span>
            <span className="wb-rail-sub">menos liquidez movilizada</span>
          </div>
        </div>

        <div className="wb-rail-meta">
          <div className="wb-rail-meta-row">
            <span>Flujo original</span>
            <strong>{formatMxnCents(activePlan.original_cents)}</strong>
          </div>
          <div className="wb-rail-meta-row">
            <span>Saldo residual</span>
            <strong>{formatMxnCents(activePlan.residual_cents)}</strong>
          </div>
          <div className="wb-rail-meta-row">
            <span>Liquidez ahorrada</span>
            <strong>{formatMxnCents(activePlan.saved_cents)}</strong>
          </div>
          <div className="wb-rail-meta-row">
            <span>Transferencias eliminadas</span>
            <strong>
              {eliminatedCount} de {activePlan.obligations.length}
            </strong>
          </div>
          <div className="wb-rail-meta-row">
            <span>Liquidación</span>
            <strong>0% comisión CoDi</strong>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside className="wb-rail" aria-label="Resumen de cobro directo CoDi">
      <div className="wb-rail-head">
        <span className="wb-rail-kicker">Red CoDi · Banxico vía pey</span>
        <StatusTag label="Sin custodia" tone="dark" />
      </div>

      <div className="wb-rail-center">
        <div className="wb-rail-stat">
          <span className="wb-rail-big">0%</span>
          <span className="wb-rail-sub">comisión en cobros CoDi directos a cuenta</span>
        </div>
      </div>

      <div className="wb-rail-meta">
        <div className="wb-rail-meta-row">
          <span>Conexión pey</span>
          <strong>
            {gatewayStatus?.api_configured ? 'Activa' : 'Modo demo listo'}
          </strong>
        </div>
        <div className="wb-rail-meta-row">
          <span>Confirmación automática</span>
          <strong>
            {gatewayStatus?.webhook_secret_configured ? 'Verificada' : 'Lista'}
          </strong>
        </div>
        <div className="wb-rail-meta-row">
          <span>Custodia de fondos</span>
          <strong>Directo a tu cuenta bancaria</strong>
        </div>
      </div>
    </aside>
  );
}
