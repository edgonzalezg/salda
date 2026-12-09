import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Radio,
  RefreshCw
} from 'lucide-react';

import { RoomLegRow } from '@/components/molecules/RoomLegRow/RoomLegRow';
import type { PaymentGatewayClient } from '@/features/payments/client/client';
import { mapPaymentError } from '@/features/payments/errors/errors';
import type { PaymentChannel, PaymentCharge } from '@/features/payments/types/types';
import type { RoomClient, RoomConnectionState } from '@/features/rooms/client/client';
import { buildRoomSharePath, buildRoomShareUrl } from '@/features/rooms/helpers/helpers';
import { issueLegCharge } from '@/features/rooms/issueLegCharge/issueLegCharge';
import {
  buildCreateRoomInput,
  ROOM_SCENARIOS,
  type RoomScenario
} from '@/features/rooms/scenarios/scenarios';
import type { ClearingRoom, RoomLeg } from '@/features/rooms/types/types';
import { formatMxnCents, formatPercent } from '@/features/settlements/format/format';

export interface ClearingRoomPanelProps {
  roomClient: RoomClient;
  paymentClient: PaymentGatewayClient;
  activeRoom: ClearingRoom | null;
  selectedLegId: string | null;
  activeScenarioId: string | null;
  launchScenarioId?: string | null;
  launchVersion?: number;
  onRoomChange: (room: ClearingRoom, scenarioId: string | null) => void;
  onSelectLeg: (legId: string | null) => void;
  onChargeIssued: (room: ClearingRoom, charge: PaymentCharge, legId: string) => void;
  onOpenCustomBuilder: () => void;
  onLaunchHandled?: () => void;
}

interface PanelError {
  message: string;
}

export function ClearingRoomPanel({
  roomClient,
  paymentClient,
  activeRoom,
  selectedLegId,
  activeScenarioId,
  launchScenarioId,
  launchVersion = 0,
  onRoomChange,
  onSelectLeg,
  onChargeIssued,
  onOpenCustomBuilder,
  onLaunchHandled
}: ClearingRoomPanelProps) {
  const [creatingScenarioId, setCreatingScenarioId] = useState<string | null>(null);
  const [issuingLegId, setIssuingLegId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [wsState, setWsState] = useState<RoomConnectionState>('offline');
  const [error, setError] = useState<PanelError | null>(null);
  const didAutoOpenRef = useRef(false);

  const reportError = (caught: unknown) => {
    setError(mapPaymentError(caught));
  };

  const launchScenario = useCallback(
    async (scenario: RoomScenario) => {
      setError(null);
      setCreatingScenarioId(scenario.id);
      try {
        const created = await roomClient.createRoom(buildCreateRoomInput(scenario));
        onRoomChange(created, scenario.id);
        onSelectLeg(null);
      } catch (caught) {
        reportError(caught);
      } finally {
        setCreatingScenarioId(null);
      }
    },
    [onRoomChange, onSelectLeg, roomClient]
  );

  useEffect(() => {
    if (activeRoom || didAutoOpenRef.current) return;
    const defaultScenario = ROOM_SCENARIOS[0];
    if (!defaultScenario) return;
    didAutoOpenRef.current = true;
    void launchScenario(defaultScenario);
  }, [activeRoom, launchScenario]);

  useEffect(() => {
    if (!launchScenarioId || launchVersion === 0) return;
    const matched = ROOM_SCENARIOS.find((item) => item.id === launchScenarioId);
    if (matched) {
      didAutoOpenRef.current = true;
      void launchScenario(matched);
    }
    onLaunchHandled?.();
  }, [launchScenarioId, launchVersion, launchScenario, onLaunchHandled]);

  useEffect(() => {
    setCopiedLink(false);
  }, [activeRoom?.room_id]);

  useEffect(() => {
    if (!activeRoom || activeRoom.status === 'SETTLED' || !roomClient.subscribeRoom) {
      setWsState('offline');
      return;
    }
    return roomClient.subscribeRoom(activeRoom.room_id, {
      onRoom: (updated) => {
        onRoomChange(updated, activeScenarioId);
      },
      onStateChange: setWsState
    });
  }, [activeRoom?.room_id, activeRoom?.status, activeScenarioId, onRoomChange, roomClient]);

  async function handleCopyShareLink() {
    if (!activeRoom) return;
    try {
      await navigator.clipboard.writeText(buildRoomShareUrl(activeRoom.room_id));
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      setCopiedLink(false);
    }
  }

  async function handleRefreshRoom() {
    if (!activeRoom) return;
    setError(null);
    setIsRefreshing(true);
    try {
      const updated = await roomClient.getRoom(activeRoom.room_id);
      onRoomChange(updated, activeScenarioId);
    } catch (caught) {
      reportError(caught);
    } finally {
      setIsRefreshing(false);
    }
  }

  async function handleIssueLeg(
    leg: RoomLeg,
    index: number,
    channel: PaymentChannel,
    phoneNumber?: string
  ) {
    if (!activeRoom) return;
    setError(null);
    setIssuingLegId(leg.leg_id);
    try {
      try {
        const { room: updatedRoom, charge } = await issueLegCharge({
          paymentClient,
          roomClient,
          room: activeRoom,
          leg,
          legIndex: index,
          channel,
          phoneNumber
        });
        onChargeIssued(updatedRoom, charge, leg.leg_id);
      } catch (caught) {
        reportError(caught);
      }
    } catch (caught) {
      reportError(caught);
    } finally {
      setIssuingLegId(null);
    }
  }

  const progressPercent = activeRoom ? Math.round(activeRoom.progress_ratio * 100) : 0;
  const isSettled = activeRoom?.status === 'SETTLED';
  const sharePath = activeRoom ? buildRoomSharePath(activeRoom.room_id) : '';

  return (
    <div className="wb-room-flow">
      <div className="wb-scenario-strip" role="group" aria-label="Ejemplos de sala">
        {ROOM_SCENARIOS.map((scenario) => {
          const isCurrent = activeScenarioId === scenario.id && activeRoom !== null;
          const isBusy = creatingScenarioId === scenario.id;
          return (
            <button
              key={scenario.id}
              type="button"
              className={isCurrent ? 'x-chip is-active' : 'x-chip'}
              disabled={creatingScenarioId !== null}
              onClick={() => void launchScenario(scenario)}
            >
              {isBusy ? 'Abriendo…' : scenario.title}
            </button>
          );
        })}

        <button type="button" className="wb-text-btn" onClick={onOpenCustomBuilder}>
          <ArrowLeftRight size={12} aria-hidden="true" />
          <span>Personalizar</span>
        </button>
      </div>

      {error && (
        <div className="wb-alert wb-alert--error" role="alert">
          <span>{error.message}</span>
        </div>
      )}

      {!activeRoom ? (
        <div className="wb-room-loading">
          <span>Preparando sala de cobro CoDi…</span>
        </div>
      ) : (
        <div className="wb-row-list" style={{ gap: '0.85rem' }}>
          <div className="wb-room-header">
            <div className="wb-room-title-col">
              <div className="wb-room-title-row">
                <h3 className="wb-room-title">{activeRoom.title}</h3>
                <span className="wb-room-code">{activeRoom.room_id}</span>
                {!isSettled && wsState === 'live' && (
                  <span className="wb-live-inline" title="Sincronización en vivo">
                    <Radio size={12} aria-hidden="true" />
                    <span>En vivo</span>
                  </span>
                )}
              </div>
              {activeRoom.saved_cents > 0 && (
                <p className="wb-room-savings">
                  Compensado: {formatMxnCents(activeRoom.original_cents)} a{' '}
                  {formatMxnCents(activeRoom.residual_cents)} ({formatPercent(activeRoom.reduction_ratio)}{' '}
                  menos flujo)
                </p>
              )}
            </div>

            <div className="wb-room-actions">
              <button
                type="button"
                className="wb-text-btn"
                onClick={() => void handleCopyShareLink()}
              >
                {copiedLink ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                <span>{copiedLink ? 'Copiado' : 'Copiar enlace'}</span>
              </button>

              <a
                href={sharePath}
                target="_blank"
                rel="noopener noreferrer"
                className="wb-text-btn"
                aria-label={`Abrir vista pública ${sharePath} en nueva pestaña`}
              >
                <ExternalLink size={13} aria-hidden="true" />
                <span>Abrir sala</span>
              </a>

              <button
                type="button"
                className="wb-text-btn"
                disabled={isRefreshing}
                onClick={() => void handleRefreshRoom()}
                aria-label="Actualizar estado de la sala"
              >
                <RefreshCw size={13} aria-hidden="true" />
                <span>{isRefreshing ? '…' : 'Actualizar'}</span>
              </button>
            </div>
          </div>

          <div className={isSettled ? 'wb-progress-card is-settled' : 'wb-progress-card'}>
            <div className="wb-progress-head">
              <div className="wb-progress-meta">
                <strong className="t-num">
                  {formatMxnCents(activeRoom.paid_cents)} / {formatMxnCents(activeRoom.residual_cents)} MXN
                  liquidados
                </strong>
                <span>
                  {activeRoom.paid_count} de {activeRoom.total_count} pagos confirmados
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
              aria-label="Avance de cobros de la sala"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
            >
              <div
                className={isSettled ? 'wb-progress-fill wb-progress-fill--settled' : 'wb-progress-fill'}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="wb-leg-feed">
            {activeRoom.legs.map((leg, index) => (
              <RoomLegRow
                key={leg.leg_id}
                leg={leg}
                index={index}
                isSelected={selectedLegId === leg.leg_id}
                isIssuing={issuingLegId === leg.leg_id}
                onSelect={onSelectLeg}
                onIssueCharge={handleIssueLeg}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
