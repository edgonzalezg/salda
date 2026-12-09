export interface Obligation {
  debtor: string;
  creditor: string;
  amount_cents: number;
}

export interface ParticipantBalance {
  participant: string;
  payable_cents: number;
  receivable_cents: number;
  net_cents: number;
}

export interface SettlementPlan {
  obligations: Obligation[];
  residual_payments: Obligation[];
  balances: ParticipantBalance[];
  original_cents: number;
  residual_cents: number;
  saved_cents: number;
  reduction_ratio: number;
}

export interface SettlementPreset {
  id: string;
  title: string;
  category: string;
  summary: string;
  plan: SettlementPlan;
}

export interface SharedExpenseInput {
  payer: string;
  amount_cents: number;
  label: string;
}
