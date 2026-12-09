import type { Obligation, SettlementPlan, SettlementPreset, SharedExpenseInput } from '../types/types';

export interface SettlementClient {
  fetchPresets(): Promise<SettlementPreset[]>;
  optimize(obligations: Obligation[]): Promise<SettlementPlan>;
  splitExpenses(participants: string[], expenses: SharedExpenseInput[]): Promise<SettlementPlan>;
}

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data = (await response.json()) as { error?: { message?: string } };
    if (data.error?.message) return data.error.message;
  } catch {
    // Keep fallback copy when error body is not JSON.
  }
  return fallback;
}

export const httpSettlementClient: SettlementClient = {
  fetchPresets: async () => {
    const response = await fetch('/api/settlements/presets');
    if (!response.ok) throw new Error('No fue posible cargar los casos de ejemplo.');
    return (await response.json()) as SettlementPreset[];
  },
  optimize: async (obligations) => {
    const response = await fetch('/api/settlements/optimize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ obligations })
    });
    if (!response.ok) {
      throw new Error(
        await parseErrorMessage(response, 'Revisa los montos y participantes antes de calcular.')
      );
    }
    return (await response.json()) as SettlementPlan;
  },
  splitExpenses: async (participants, expenses) => {
    const response = await fetch('/api/settlements/split', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ participants, expenses })
    });
    if (!response.ok) {
      throw new Error(
        await parseErrorMessage(response, 'Revisa los gastos compartidos antes de dividir.')
      );
    }
    return (await response.json()) as SettlementPlan;
  }
};
