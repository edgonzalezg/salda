from collections import defaultdict

from salda.modules.settlements.domain.obligation import (
    Obligation,
    ParticipantBalance,
    SettlementPlan,
)


def optimize_obligations(obligations: tuple[Obligation, ...]) -> SettlementPlan:
    if not obligations:
        raise ValueError("At least one obligation is required")

    payable: dict[str, int] = defaultdict(int)
    receivable: dict[str, int] = defaultdict(int)
    order: list[str] = []

    for edge in obligations:
        debtor = edge.debtor.strip()
        creditor = edge.creditor.strip()
        if not debtor or not creditor or debtor == creditor:
            raise ValueError("Each obligation requires two distinct participants")
        if edge.amount_cents <= 0:
            raise ValueError("Obligation amounts must be positive")
        for name in (debtor, creditor):
            if name not in order:
                order.append(name)
        payable[debtor] += edge.amount_cents
        receivable[creditor] += edge.amount_cents

    balances = tuple(
        ParticipantBalance(
            participant=name,
            payable_cents=payable[name],
            receivable_cents=receivable[name],
            net_cents=receivable[name] - payable[name],
        )
        for name in order
    )

    debtors: list[tuple[str, int]] = [
        (b.participant, -b.net_cents) for b in balances if b.net_cents < 0
    ]
    creditors: list[tuple[str, int]] = [
        (b.participant, b.net_cents) for b in balances if b.net_cents > 0
    ]
    debtors.sort(key=lambda item: (-item[1], item[0]))
    creditors.sort(key=lambda item: (-item[1], item[0]))

    debtor_rem = [amt for _, amt in debtors]
    creditor_rem = [amt for _, amt in creditors]
    residual: list[Obligation] = []
    i = 0
    j = 0
    while i < len(debtors) and j < len(creditors):
        transfer = min(debtor_rem[i], creditor_rem[j])
        residual.append(
            Obligation(debtor=debtors[i][0], creditor=creditors[j][0], amount_cents=transfer)
        )
        debtor_rem[i] -= transfer
        creditor_rem[j] -= transfer
        if debtor_rem[i] == 0:
            i += 1
        if creditor_rem[j] == 0:
            j += 1

    original_cents = sum(edge.amount_cents for edge in obligations)
    residual_cents = sum(edge.amount_cents for edge in residual)
    saved_cents = max(0, original_cents - residual_cents)
    ratio = saved_cents / original_cents if original_cents else 0.0

    return SettlementPlan(
        obligations=obligations,
        residual_payments=tuple(residual),
        balances=balances,
        original_cents=original_cents,
        residual_cents=residual_cents,
        saved_cents=saved_cents,
        reduction_ratio=round(ratio, 4),
    )
