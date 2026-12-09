from salda.modules.settlements.domain.obligation import Obligation


def obligations_from_expenses(
    participants: tuple[str, ...],
    expenses: tuple[tuple[str, int, str], ...],
) -> tuple[Obligation, ...]:
    members = tuple(dict.fromkeys(p.strip() for p in participants if p.strip()))
    if len(members) < 2:
        raise ValueError("At least two participants are required")
    if not expenses:
        raise ValueError("At least one expense is required")

    raw: list[Obligation] = []
    count = len(members)
    for payer, amount_cents, _label in expenses:
        payer_clean = payer.strip()
        if payer_clean not in members or amount_cents <= 0:
            raise ValueError("Each expense must have a valid payer and positive amount")
        base_share, remainder = divmod(amount_cents, count)
        for index, member in enumerate(members):
            if member == payer_clean:
                continue
            share = base_share + (1 if index < remainder else 0)
            if share > 0:
                raw.append(Obligation(debtor=member, creditor=payer_clean, amount_cents=share))
    return tuple(raw)
