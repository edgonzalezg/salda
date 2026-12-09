from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class Obligation:
    debtor: str
    creditor: str
    amount_cents: int


@dataclass(frozen=True, slots=True)
class ParticipantBalance:
    participant: str
    payable_cents: int
    receivable_cents: int
    net_cents: int


@dataclass(frozen=True, slots=True)
class SettlementPlan:
    obligations: tuple[Obligation, ...]
    residual_payments: tuple[Obligation, ...]
    balances: tuple[ParticipantBalance, ...]
    original_cents: int
    residual_cents: int
    saved_cents: int
    reduction_ratio: float
