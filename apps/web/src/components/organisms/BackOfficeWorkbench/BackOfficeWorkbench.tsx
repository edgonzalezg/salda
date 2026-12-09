import { useCallback, useEffect, useMemo, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  ArrowLeft,
  ChevronRight,
  HelpCircle,
  Landmark,
  Radio,
  Split
} from 'lucide-react';

import { ClearingRoomPanel } from '@/components/molecules/ClearingRoomPanel/ClearingRoomPanel';
import { DirectChargePanel } from '@/components/molecules/DirectChargePanel/DirectChargePanel';
import { SettlementPanel } from '@/components/molecules/SettlementPanel/SettlementPanel';
import { WebhookFeedPanel } from '@/components/molecules/WebhookFeedPanel/WebhookFeedPanel';
import {
  WorkbenchResultRail,
  type WorkbenchTab
} from '@/components/molecules/WorkbenchResultRail/WorkbenchResultRail';
import { httpPaymentClient, type PaymentGatewayClient } from '@/features/payments/client/client';
import { mapPaymentError } from '@/features/payments/errors/errors';
import type {
  GatewayStatus,
  PaymentChannel,
  PaymentCharge,
  WebhookRecord
} from '@/features/payments/types/types';
import { httpRoomClient, type RoomClient } from '@/features/rooms/client/client';
import { buildRoomSharePath, resolveLegCharge } from '@/features/rooms/helpers/helpers';
import type { ClearingRoom } from '@/features/rooms/types/types';
import { httpSettlementClient, type SettlementClient } from '@/features/settlements/client/client';
import { formatMxnAmount, formatMxnCents, formatPercent } from '@/features/settlements/format/format';
import type { SettlementPlan, SettlementPreset } from '@/features/settlements/types/types';
import { parseAppLaunchSearch } from '@/features/showcase/appLaunch/appLaunch';
import { startConsoleTour } from '@/features/showcase/consoleTour/consoleTour';
import {
  subscribeWorkbenchLaunch,
  type WorkbenchLaunchDetail
} from '@/features/showcase/workbenchEvents/workbenchEvents';

export interface BackOfficeWorkbenchProps {
  initialStatus: GatewayStatus | null;
  initialPresets: SettlementPreset[];
  paymentClient?: PaymentGatewayClient;
  settlementClient?: SettlementClient;
  roomClient?: RoomClient;
}

interface ChargePrefill {
  amount?: string;
  concept?: string;
  version: number;
}

const TOP_TABS: ReadonlyArray<{
  id: WorkbenchTab;
  label: string;
  hint: string;
  Icon: LucideIcon;
}> = [
  { id: 'rooms', label: 'Cobros', hint: 'Salas en vivo', Icon: Landmark },
  { id: 'settlements', label: 'Dividir', hint: 'Split y netting', Icon: Split },
  { id: 'direct', label: 'Canales', hint: 'QR · Push · Link', Icon: Radio },
  { id: 'webhooks', label: 'Resultados', hint: 'Timeline CoDi', Icon: Activity }
];

function upsertCharge(list: PaymentCharge[], next: PaymentCharge): PaymentCharge[] {
  const exists = list.some((item) => item.id === next.id);
  if (exists) {
    return list.map((item) => (item.id === next.id ? next : item));
  }
  return [next, ...list];
}

export function BackOfficeWorkbench({
  initialStatus,
  initialPresets,
  paymentClient = httpPaymentClient,
  settlementClient = httpSettlementClient,
  roomClient = httpRoomClient
}: BackOfficeWorkbenchProps) {
  const [status, setStatus] = useState<GatewayStatus | null>(initialStatus);
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('rooms');
  const [directChannel, setDirectChannel] = useState<PaymentChannel>('codi_qr');
  const [prefill, setPrefill] = useState<ChargePrefill>({ version: 0 });

  const [activePresetIndex, setActivePresetIndex] = useState<number | null>(null);
  const [presetVersion, setPresetVersion] = useState(0);

  const [activeRoom, setActiveRoom] = useState<ClearingRoom | null>(null);
  const [selectedLegId, setSelectedLegId] = useState<string | null>(null);
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [launchScenarioId, setLaunchScenarioId] = useState<string | null>(null);
  const [launchScenarioVersion, setLaunchScenarioVersion] = useState(0);
  const [isOpeningRoom, setIsOpeningRoom] = useState(false);

  const [activeCharge, setActiveCharge] = useState<PaymentCharge | null>(null);
  const [activePlan, setActivePlan] = useState<SettlementPlan | null>(
    initialPresets[0]?.plan ?? null
  );
  const [charges, setCharges] = useState<PaymentCharge[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookRecord[]>([]);
  const [isLoadingFeed, setIsLoadingFeed] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);

  const refreshFeed = useCallback(
    async (silent = false) => {
      if (!silent) setFeedError(null);
      setIsLoadingFeed(true);
      try {
        const [loadedCharges, loadedWebhooks] = await Promise.all([
          paymentClient.fetchCharges(),
          paymentClient.fetchWebhooks()
        ]);
        setCharges(loadedCharges);
        setWebhooks(loadedWebhooks);
        setActiveCharge((current) => {
          if (!current) return current;
          return loadedCharges.find((item) => item.id === current.id) ?? current;
        });
      } catch (caught) {
        if (!silent) {
          setFeedError(mapPaymentError(caught).message);
        }
      } finally {
        setIsLoadingFeed(false);
      }
    },
    [paymentClient]
  );

  useEffect(() => {
    void refreshFeed(true);
    if (status) return;
    let active = true;
    paymentClient
      .fetchStatus()
      .then((loaded) => {
        if (active) setStatus(loaded);
      })
      .catch(() => {
        // Keep null when API is offline; charges still attempt live.
      });
    return () => {
      active = false;
    };
  }, [paymentClient, refreshFeed, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => startConsoleTour(), 700);
    return () => window.clearTimeout(timer);
  }, []);

  const applyLaunch = useCallback(
    (detail: WorkbenchLaunchDetail) => {
      setActiveTab(detail.tab);
      if (detail.channel) {
        setDirectChannel(detail.channel);
      }
      if (detail.amountMxn !== undefined || detail.concept !== undefined) {
        setPrefill((current) => ({
          amount: detail.amountMxn ?? current.amount,
          concept: detail.concept ?? current.concept,
          version: current.version + 1
        }));
      }
      if (detail.presetIndex !== undefined) {
        setActivePresetIndex(detail.presetIndex);
        setPresetVersion((value) => value + 1);
      }
      if (detail.scenarioId) {
        setLaunchScenarioId(detail.scenarioId);
        setLaunchScenarioVersion((value) => value + 1);
      }
      if (detail.tab === 'webhooks') {
        void refreshFeed(false);
      }
    },
    [refreshFeed]
  );

  useEffect(() => {
    const fromUrl = parseAppLaunchSearch(window.location.search);
    if (fromUrl) applyLaunch(fromUrl);
  }, [applyLaunch]);

  useEffect(() => {
    return subscribeWorkbenchLaunch(applyLaunch);
  }, [applyLaunch]);

  const handleRoomChange = useCallback((room: ClearingRoom, scenarioId: string | null) => {
    setActiveRoom(room);
    setActiveScenarioId(scenarioId);
    setFeedError(null);
  }, []);

  const handleRoomChargeIssued = useCallback(
    (updatedRoom: ClearingRoom, charge: PaymentCharge, legId: string) => {
      setActiveRoom(updatedRoom);
      setSelectedLegId(legId);
      setCharges((current) => upsertCharge(current, charge));
      setFeedError(null);
    },
    []
  );

  const handleOpenRoomFromPlan = useCallback(
    async (plan: SettlementPlan, title: string, category: string) => {
      if (plan.residual_payments.length === 0) return;
      setFeedError(null);
      setIsOpeningRoom(true);
      try {
        const created = await roomClient.createRoom({
          title: title.slice(0, 100),
          category: category.slice(0, 40),
          mode: 'live',
          original_cents: plan.original_cents,
          residual_cents: plan.residual_cents,
          saved_cents: plan.saved_cents,
          reduction_ratio: plan.reduction_ratio,
          legs: plan.residual_payments.map((payment) => ({
            debtor: payment.debtor,
            creditor: payment.creditor,
            amount_cents: payment.amount_cents
          }))
        });
        setActiveRoom(created);
        setActiveScenarioId(null);
        setSelectedLegId(null);
        setActiveTab('rooms');
      } catch (caught) {
        setFeedError(mapPaymentError(caught).message);
      } finally {
        setIsOpeningRoom(false);
      }
    },
    [roomClient]
  );

  const handleChargeCreated = useCallback((charge: PaymentCharge) => {
    setActiveCharge(charge);
    setCharges((current) => upsertCharge(current, charge));
  }, []);

  const handleChargeUpdated = useCallback((charge: PaymentCharge) => {
    setActiveCharge((current) => (current?.id === charge.id ? charge : current));
    setCharges((current) => upsertCharge(current, charge));
  }, []);

  const handleChargeResidual = useCallback((amountMxn: string, concept: string) => {
    setActiveCharge(null);
    setFeedError(null);
    setPrefill((current) => ({
      amount: amountMxn,
      concept,
      version: current.version + 1
    }));
    setActiveTab('direct');
  }, []);

  const handlePresetApplied = useCallback(() => {
    setActivePresetIndex(null);
  }, []);

  const handleLaunchHandled = useCallback(() => {
    setLaunchScenarioId(null);
  }, []);

  const handleSelectChargeFromFeed = useCallback((charge: PaymentCharge) => {
    setActiveCharge(charge);
    setDirectChannel(charge.channel);
    setActiveTab('direct');
  }, []);

  const activeRoomLeg = useMemo(() => {
    if (!activeRoom || !selectedLegId) return null;
    return activeRoom.legs.find((leg) => leg.leg_id === selectedLegId) ?? null;
  }, [activeRoom, selectedLegId]);

  const activeRoomCharge = useMemo(() => {
    if (!activeRoom || !activeRoomLeg) return null;
    return resolveLegCharge(activeRoom, activeRoomLeg, charges);
  }, [activeRoom, activeRoomLeg, charges]);

  const activeMeta = TOP_TABS.find((tab) => tab.id === activeTab) ?? TOP_TABS[0];

  const overview = useMemo(() => {
    if (activeTab === 'rooms') {
      if (!activeRoom) {
        return {
          eyebrow: 'Cobros',
          metric: '—',
          support: 'Elige un escenario para abrir una sala y cobrar por CoDi.',
          actionLabel: null as string | null,
          actionHref: null as string | null,
          onAction: null as (() => void) | null
        };
      }
      const pct = Math.round(activeRoom.progress_ratio * 100);
      return {
        eyebrow: activeRoom.title,
        metric: `${pct}%`,
        support: `${activeRoom.paid_count}/${activeRoom.total_count} liquidados · ${formatMxnCents(activeRoom.paid_cents)} de ${formatMxnCents(activeRoom.residual_cents)}`,
        actionLabel: 'Abrir sala pública',
        actionHref: buildRoomSharePath(activeRoom.room_id),
        onAction: null
      };
    }

    if (activeTab === 'settlements') {
      if (!activePlan) {
        return {
          eyebrow: 'Dividir cuentas',
          metric: '—',
          support: 'Optimiza deudas cruzadas y deja solo residuales CoDi.',
          actionLabel: null,
          actionHref: null,
          onAction: null
        };
      }
      return {
        eyebrow: 'Residual a cobrar',
        metric: formatMxnCents(activePlan.residual_cents),
        support: `${activePlan.residual_payments.length} transferencias · ahorro ${formatPercent(activePlan.reduction_ratio)}`,
        actionLabel: isOpeningRoom ? 'Abriendo sala…' : 'Cobrar residual en sala',
        actionHref: null,
        onAction:
          activePlan.residual_payments.length > 0 && !isOpeningRoom
            ? () => {
                void handleOpenRoomFromPlan(activePlan, 'Compensación Salda', 'netting');
              }
            : null
      };
    }

    if (activeTab === 'direct') {
      if (activeCharge) {
        return {
          eyebrow: 'Último cobro',
          metric: formatMxnAmount(activeCharge.amount_mxn),
          support: `${activeCharge.concept} · ${activeCharge.status}`,
          actionLabel: null,
          actionHref: null,
          onAction: null
        };
      }
      return {
        eyebrow: 'Canales CoDi',
        metric: '$0.00',
        support: 'Genera QR, Push o Link. Una sola emisión primaria por formulario.',
        actionLabel: null,
        actionHref: null,
        onAction: null
      };
    }

    const pending = charges.filter((item) => item.status === 'PENDING').length;
    return {
      eyebrow: 'Resultados',
      metric: String(webhooks.length),
      support:
        pending > 0
          ? `${pending} cobros pendientes · ${webhooks.length} confirmaciones`
          : `${charges.length} cobros · confirmación solo por webhook pey`,
      actionLabel: isLoadingFeed ? 'Actualizando…' : 'Actualizar',
      actionHref: null,
      onAction: isLoadingFeed ? null : () => void refreshFeed(false)
    };
  }, [
    activeCharge,
    activePlan,
    activeRoom,
    activeTab,
    charges,
    handleOpenRoomFromPlan,
    isLoadingFeed,
    isOpeningRoom,
    refreshFeed,
    webhooks.length
  ]);

  return (
    <div className="console-layout">
      <aside className="console-sidebar" aria-label="Módulos de consola">
        <div className="console-sidebar-brand">
          <img src="/salda.svg" alt="" width={28} height={28} className="console-brand-mark" />
          <div className="console-brand-copy">
            <strong>Salda</strong>
            <span>Consola CoDi</span>
          </div>
        </div>

        <nav
          className="console-nav"
          role="tablist"
          aria-label="Módulos de la consola Salda"
          data-tour="dash-modules"
        >
          {TOP_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.Icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={isActive ? 'console-nav-item is-active' : 'console-nav-item'}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id === 'webhooks') {
                    void refreshFeed(false);
                  }
                }}
              >
                <Icon size={16} strokeWidth={2} aria-hidden="true" />
                <span className="console-nav-label">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="console-sidebar-foot">
          <a className="console-back" href="/" data-tour="dash-back">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Inicio</span>
          </a>
        </div>
      </aside>

      <div className="console-main">
        <header className="console-topbar" data-tour="dash-head">
          <nav className="console-crumbs" aria-label="Ruta de consola">
            <span>Consola</span>
            <ChevronRight size={14} aria-hidden="true" />
            <strong>{activeMeta?.label}</strong>
          </nav>

          <div className="console-topbar-right">
            <button
              type="button"
              className="console-tour-btn"
              onClick={() => startConsoleTour({ force: true })}
            >
              <HelpCircle size={15} aria-hidden="true" />
              <span>Tour</span>
            </button>
          </div>
        </header>

        <div className="console-split" data-tour="dash-workspace">
          <section className="console-pane console-pane--work" aria-label={activeMeta?.label}>
            <div className="console-pagehead" data-tour="dash-overview">
              <div className="console-pagehead-copy">
                <p className="console-pagehead-eyebrow">{overview.eyebrow}</p>
                <p className="console-pagehead-metric t-num">{overview.metric}</p>
                <p className="console-pagehead-support">{overview.support}</p>
              </div>

              {(overview.actionHref || overview.onAction) && overview.actionLabel ? (
                overview.actionHref ? (
                  <a
                    className="console-primary-action"
                    href={overview.actionHref}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {overview.actionLabel}
                  </a>
                ) : (
                  <button
                    type="button"
                    className="console-primary-action"
                    onClick={() => overview.onAction?.()}
                  >
                    {overview.actionLabel}
                  </button>
                )
              ) : null}
            </div>

            <div className="console-pane-body">
              {activeTab === 'rooms' && (
                <ClearingRoomPanel
                  roomClient={roomClient}
                  paymentClient={paymentClient}
                  activeRoom={activeRoom}
                  selectedLegId={selectedLegId}
                  activeScenarioId={activeScenarioId}
                  launchScenarioId={launchScenarioId}
                  launchVersion={launchScenarioVersion}
                  onRoomChange={handleRoomChange}
                  onSelectLeg={setSelectedLegId}
                  onChargeIssued={handleRoomChargeIssued}
                  onOpenCustomBuilder={() => setActiveTab('settlements')}
                  onLaunchHandled={handleLaunchHandled}
                />
              )}

              {activeTab === 'settlements' && (
                <SettlementPanel
                  client={settlementClient}
                  presets={initialPresets}
                  activePresetIndex={activePresetIndex}
                  presetVersion={presetVersion}
                  activePlan={activePlan}
                  isOpeningRoom={isOpeningRoom}
                  onPlanChange={setActivePlan}
                  onPresetApplied={handlePresetApplied}
                  onChargeResidual={handleChargeResidual}
                  onOpenClearingRoom={handleOpenRoomFromPlan}
                />
              )}

              {activeTab === 'direct' && (
                <DirectChargePanel
                  client={paymentClient}
                  channel={directChannel}
                  onChannelChange={setDirectChannel}
                  initialAmount={prefill.amount}
                  initialConcept={prefill.concept}
                  prefillVersion={prefill.version}
                  activeCharge={activeCharge}
                  onChargeCreated={handleChargeCreated}
                  onChargeUpdated={handleChargeUpdated}
                  onRefreshCharges={() => refreshFeed(true)}
                />
              )}

              {activeTab === 'webhooks' && (
                <WebhookFeedPanel
                  charges={charges}
                  webhooks={webhooks}
                  isLoading={isLoadingFeed}
                  errorMessage={feedError}
                  onRefresh={() => refreshFeed(false)}
                  onSelectCharge={handleSelectChargeFromFeed}
                />
              )}
            </div>
          </section>

          <aside className="console-pane console-pane--result" data-tour="dash-rail">
            <div className="console-result-head" data-tour="dash-live">
              <div>
                <p className="console-result-kicker">Resultado</p>
                <p className="console-result-title">Cobro activo</p>
              </div>
            </div>

            <div className="console-pane-body">
              <WorkbenchResultRail
                activeTab={activeTab}
                activeCharge={activeCharge}
                activePlan={activePlan}
                activeRoom={activeRoom}
                activeRoomLeg={activeRoomLeg}
                activeRoomCharge={activeRoomCharge}
                gatewayStatus={status}
                actionError={feedError}
              />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
