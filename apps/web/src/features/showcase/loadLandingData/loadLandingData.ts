import { fetchServerJson } from '@/features/api/serverFetch/serverFetch';
import type { GatewayStatus } from '@/features/payments/types/types';
import type { SettlementPreset } from '@/features/settlements/types/types';

export interface LandingInitialData {
  readonly gatewayStatus: GatewayStatus | null;
  readonly presets: SettlementPreset[];
}

function isGatewayStatus(value: unknown): value is GatewayStatus {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.api_configured === 'boolean' &&
    typeof candidate.webhook_secret_configured === 'boolean'
  );
}

function isSettlementPresetList(value: unknown): value is SettlementPreset[] {
  return Array.isArray(value);
}

export async function loadLandingData(): Promise<LandingInitialData> {
  const [statusRes, presetsRes] = await Promise.all([
    fetchServerJson<GatewayStatus>('/api/payments/status', { isValid: isGatewayStatus }),
    fetchServerJson<SettlementPreset[]>('/api/settlements/presets', {
      isValid: isSettlementPresetList
    })
  ]);

  return {
    gatewayStatus: statusRes.ok ? statusRes.data : null,
    presets: presetsRes.ok ? presetsRes.data : []
  };
}
