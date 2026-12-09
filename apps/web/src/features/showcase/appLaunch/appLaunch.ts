import type { PaymentChannel } from '@/features/payments/types/types';
import type { WorkbenchLaunchDetail, WorkbenchTab } from '@/features/showcase/workbenchEvents/workbenchEvents';

const VALID_TABS = new Set<WorkbenchTab>(['rooms', 'settlements', 'direct', 'webhooks']);
const VALID_CHANNELS = new Set<PaymentChannel>(['codi_qr', 'codi_push', 'payment_link']);

export function buildAppPath(detail: WorkbenchLaunchDetail = { tab: 'rooms' }): string {
  const params = new URLSearchParams();
  params.set('tab', detail.tab);
  if (detail.channel) params.set('channel', detail.channel);
  if (detail.presetIndex !== undefined) params.set('preset', String(detail.presetIndex));
  if (detail.scenarioId) params.set('scenario', detail.scenarioId);
  if (detail.amountMxn) params.set('amount', detail.amountMxn);
  if (detail.concept) params.set('concept', detail.concept);
  const query = params.toString();
  return query ? `/app?${query}` : '/app';
}

export function parseAppLaunchSearch(search: string): WorkbenchLaunchDetail | null {
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  const rawTab = params.get('tab');
  if (!rawTab || !VALID_TABS.has(rawTab as WorkbenchTab)) {
    if (![...params.keys()].length) return null;
    return { tab: 'rooms' };
  }

  const detail: WorkbenchLaunchDetail = { tab: rawTab as WorkbenchTab };
  const channel = params.get('channel');
  if (channel && VALID_CHANNELS.has(channel as PaymentChannel)) {
    detail.channel = channel as PaymentChannel;
  }

  const preset = params.get('preset');
  if (preset !== null) {
    const parsed = Number.parseInt(preset, 10);
    if (!Number.isNaN(parsed)) detail.presetIndex = parsed;
  }

  const scenario = params.get('scenario');
  if (scenario) detail.scenarioId = scenario;

  const amount = params.get('amount');
  if (amount) detail.amountMxn = amount;

  const concept = params.get('concept');
  if (concept) detail.concept = concept;

  return detail;
}
