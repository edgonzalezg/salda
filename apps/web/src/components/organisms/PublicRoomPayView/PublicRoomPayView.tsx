import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Radio,
  RefreshCw
} from 'lucide-react';

import { StatusTag } from '@/components/atoms/StatusTag/StatusTag';
import { RoomLegRow } from '@/components/molecules/RoomLegRow/RoomLegRow';
import { WorkbenchResultRail } from '@/components/molecules/WorkbenchResultRail/WorkbenchResultRail';
import { httpPaymentClient, type PaymentGatewayClient } from '@/features/payments/client/client';
import { mapPaymentError } from '@/features/payments/errors/errors';
import {
  SaldaApiError,
  type GatewayStatus,
  type PaymentChannel,
  type PaymentCharge
} from '@/features/payments/types/types';
import { httpRoomClient, type RoomClient, type RoomConnectionState } from '@/features/rooms/client/client';
import { buildRoomShareUrl, resolveLegCharge } from '@/features/rooms/helpers/helpers';
import { issueLegCharge } from '@/features/rooms/issueLegCharge/issueLegCharge';
import type { ClearingRoom, RoomLeg } from '@/features/rooms/types/types';
import { formatMxnCents, formatPercent } from '@/features/settlements/format/format';

export interface PublicRoomPayViewProps {
  roomId: string;
  initialRoom: ClearingRoom | null;
  initialStatus: GatewayStatus | null;
  roomClient?: RoomClient;
  paymentClient?: PaymentGatewayClient;
}

interface ErrorState {
  message: string;
}

function upsertCharge(list: PaymentCharge[], next: PaymentCharge): PaymentCharge[] {
  const exists = list.some((item) => item.id === next.id);
  if (exists) {
    return list.map((item) => (item.id === next.id ? next : item));
  }
  return [next, ...list];
}

export function PublicRoomPayView({
  roomId,
  initialRoom,
  initialStatus,
  roomClient = httpRoomClient,
  paymentClient = httpPaymentClient
}: PublicRoomPayViewProps) {
  const [room, setRoom] = useState<ClearingRoom | null>(initialRoom);
  const [status, setStatus] = useState<GatewayStatus | null>(initialStatus);
  const [notFound, setNotFound] = useState(false);
  const [isLoadingInitial, setIsLoadingInitial] = useState(initialRoom === null);

  const [selectedLegId, setSelectedLegId] = useState<string | null>(() => {
    const firstActive = initialRoom?.legs.find((leg) => leg.status === 'ISSUED');
    return firstActive?.leg_id ?? null;
  });
  const [charges, setCharges] = useState<PaymentCharge[]>([]);
  const [issuingLegId, setIssuingLegId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [wsState, setWsState] = useState<RoomConnectionState>('connecting');
  const [error, setError] = useState<ErrorState | null>(null);

  const fetchLatestRoom = useCallback(
    async (silent = false) => {
      if (!silent) setIsRefreshing(true);
      try {
        const latest = await roomClient.getRoom(roomId);
        setRoom(latest);
        setNotFound(false);
      } catch (caught) {
        if (
          caught instanceof SaldaApiError &&
          (caught.status === 404 || caught.status === 400 || caught.status === 422)
        ) {
          setNotFound(true);
          setRoom(null);
        } else if (!silent) {
          setError(mapPaymentError(caught));
        }
      } finally {
        if (!silent) setIsRefreshing(false);
        setIsLoadingInitial(false);
      }
    },
    [roomClient, roomId]
  );

  useEffect(() => {
    if (initialRoom === null) {
      void fetchLatestRoom(true);
    }
    if (!status) {
      paymentClient
        .fetchStatus()
        .then((loaded) => setStatus(loaded))
        .catch(() => {
          // Keep null telemetry gracefully if status endpoint is unreachable.
        });
    }
  }, [fetchLatestRoom, initialRoom, paymentClient, status]);

  useEffect(() => {
    if (!room || room.status === 'SETTLED') {
      setWsState('offline');
      return;
    }
    if (!roomClient.subscribeRoom) {
      setWsState('offline');
      return;
    }
    return roomClient.subscribeRoom(room.room_id, {
      onRoom: (updated) => {
        setRoom(updated);
      },
      onStateChange: setWsState
    });
  }, [room?.room_id, room?.status, roomClient]);

  useEffect(() => {
    if (!room || room.status === 'SETTLED' || wsState === 'live') return;
    const timer = window.setInterval(() => {
      void fetchLatestRoom(true);
    }, 4000);
    return () => {
      window.clearInterval(timer);
    };
  }, [fetchLatestRoom, room?.room_id, room?.status, wsState]);

  async function handleCopyShareUrl() {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(buildRoomShareUrl(room.room_id));
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      setCopiedUrl(false);
    }
  }

  async function handleIssueLeg(
    leg: RoomLeg,
    index: number,
    channel: PaymentChannel,
    phoneNumber?: string
  ) {
    if (!room) return;
    setError(null);
    setIssuingLegId(leg.leg_id);
    try {
      const { room: updatedRoom, charge } = await issueLegCharge({
        paymentClient,
        roomClient,
        room,
        leg,
        legIndex: index,
        channel,
        phoneNumber
      });
      setRoom(updatedRoom);
      setCharges((current) => upsertCharge(current, charge));
      setSelectedLegId(leg.leg_id);
    } catch (caught) {
      setError(mapPaymentError(caught));
    } finally {
      setIssuingLegId(null);
    }
  }

  const selectedLeg = useMemo(() => {
    if (!room || !selectedLegId) return null;
    return room.legs.find((leg) => leg.leg_id === selectedLegId) ?? null;
  }, [room, selectedLegId]);

  const selectedCharge = useMemo(() => {
    if (!room || !selectedLeg) return null;
    return resolveLegCharge(room, selectedLeg, charges);
  }, [charges, room, selectedLeg]);

  if (isLoadingInitial) {
    return (
      <div className="public-room-not-found">
        <span className="wb-rail-sub">Cargando sala {roomId}…</span>
      </div>
    );
  }

  if (notFound || !room) {
    return (
      <div className="public-room-not-found">
        <div className="public-room-404-icon" aria-hidden="true">
          <AlertCircle size={24} strokeWidth={1.9} />
        </div>
        <h1 className="t-h4">Sala no encontrada</h1>
        <p className="public-room-404-copy">
          La sala <span className="t-mono">{roomId}</span> no existe o expiró en esta sesión.
          Puedes abrir una nueva sala de cobro CoDi en segundos.
        </p>
        <a href="/app" className="wb-primary-btn">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Volver a crear sala</span>
        </a>
      </div>
    );
  }

  const progressPercent = Math.round(room.progress_ratio * 100);
  const isSettled = room.status === 'SETTLED';

  return (
    <div className="public-room-shell">
      <div className="public-room-topbar">
        <a href="/app" className="public-room-back">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Volver a Salda</span>
        </a>

        <div className="public-room-topbar-meta">
          <span className="public-room-sync">
            {isSettled ? (
              <CheckCircle2 size={14} className="public-room-sync-ok" aria-hidden="true" />
            ) : (
              <Radio size={14} className="public-room-sync-live" aria-hidden="true" />
            )}
            <span>
              {isSettled
                ? 'Sala liquidada'
                : wsState === 'live'
                  ? 'En vivo · WebSocket'
                  : wsState === 'reconnecting'
                    ? 'Reconectando…'
                    : 'Sincronizando…'}
            </span>
          </span>

          <button
            type="button"
            className="public-room-copy-btn"
            onClick={() => void handleCopyShareUrl()}
          >
            {copiedUrl ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            <span className="t-mono">{copiedUrl ? 'Enlace copiado' : room.room_id}</span>
          </button>
        </div>
      </div>

      <div className="x-workbench-shell">
        <div className="wb-grid">
        <div className="wb-tablet-shell">
          <div className="wb-app-frame">
            <header className="wb-app-bar">
              <div className="wb-app-brand">
                <strong>{room.title}</strong>
                <span>·</span>
                <span>{room.category}</span>
              </div>

            </header>

            <div className="wb-app-content">
              <div className={isSettled ? 'wb-progress-card is-settled' : 'wb-progress-card'}>
                <div className="wb-progress-head">
                  <div className="wb-progress-meta">
                    <strong className="t-num">
                      {formatMxnCents(room.paid_cents)} / {formatMxnCents(room.residual_cents)} MXN
                      liquidados
                    </strong>
                    <span>
                      {room.paid_count} de {room.total_count} pagos confirmados
                      {room.saved_cents > 0
                        ? ` · ${formatPercent(room.reduction_ratio)} menos flujo`
                        : ''}
                    </span>
                  </div>

                  {isSettled ? (
                    <span className="wb-settled-badge">
                      <CheckCircle2 size={14} strokeWidth={2.2} aria-hidden="true" />
                      <span>Cuenta saldada al 100%</span>
                    </span>
                  ) : (
                    <span className="wb-progress-pct t-mono">{progressPercent}%</span>
                  )}
                </div>

                <div
                  className="wb-progress-bar"
                  role="progressbar"
                  aria-label="Progreso de liquidación de la sala"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progressPercent}
                >
                  <div
                    className={
                      isSettled ? 'wb-progress-fill wb-progress-fill--settled' : 'wb-progress-fill'
                    }
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              <div className="wb-room-launcher-head">
                <span className="wb-label">
                  Selecciona tu pago pendiente para generar QR CoDi, Push o Link
                </span>
                <button
                  type="button"
                  className="wb-secondary-btn wb-btn-compact"
                  disabled={isRefreshing}
                  onClick={() => void fetchLatestRoom(false)}
                >
                  <RefreshCw size={13} aria-hidden="true" />
                  <span>{isRefreshing ? 'Actualizando…' : 'Actualizar'}</span>
                </button>
              </div>

              {error && (
                <div className="wb-alert wb-alert--error" role="alert">
                  <span>{error.message}</span>
                </div>
              )}

              <div className="wb-leg-feed">
                {room.legs.map((leg, index) => (
                  <RoomLegRow
                    key={leg.leg_id}
                    leg={leg}
                    index={index}
                    isSelected={selectedLegId === leg.leg_id}
                    isIssuing={issuingLegId === leg.leg_id}
                    onSelect={setSelectedLegId}
                    onIssueCharge={handleIssueLeg}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <WorkbenchResultRail
          activeTab="rooms"
          activeCharge={null}
          activePlan={null}
          activeRoom={room}
          activeRoomLeg={selectedLeg}
          activeRoomCharge={selectedCharge}
          gatewayStatus={status}
          actionError={error?.message ?? null}
          hideOpenRoomLink
        />
        </div>
      </div>

      <div className="public-room-footer-note">
        <StatusTag label="Banxico CoDi · 0% comisión" tone="dark" />
        <span>Los fondos se depositan directo a la cuenta destino sin custodia de Salda.</span>
      </div>
    </div>
  );
}
