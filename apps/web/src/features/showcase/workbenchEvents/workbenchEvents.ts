import type { PaymentChannel } from '@/features/payments/types/types';

export type WorkbenchTab = 'rooms' | 'settlements' | 'direct' | 'webhooks';

export interface WorkbenchLaunchDetail {
  tab: WorkbenchTab;
  channel?: PaymentChannel;
  presetIndex?: number;
  scenarioId?: string;
  amountMxn?: string;
  concept?: string;
}

const EVENT_NAME = 'salda:workbench-launch';

export function emitWorkbenchLaunch(detail: WorkbenchLaunchDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<WorkbenchLaunchDetail>(EVENT_NAME, { detail }));
}

export function subscribeWorkbenchLaunch(
  listener: (detail: WorkbenchLaunchDetail) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (event: Event) => {
    const custom = event as CustomEvent<WorkbenchLaunchDetail>;
    if (custom.detail) listener(custom.detail);
  };
  window.addEventListener(EVENT_NAME, handler);
  return () => window.removeEventListener(EVENT_NAME, handler);
}
