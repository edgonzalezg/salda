from salda.modules.settlements.domain.obligation import Obligation
from salda.modules.settlements.domain.optimizer import optimize_obligations
from salda.modules.settlements.domain.splitter import obligations_from_expenses


def test_optimize_closed_cycle_reduces_volume() -> None:
    plan = optimize_obligations(
        (
            Obligation("Cafetería", "Panadería", 1_000_000),
            Obligation("Panadería", "Imprenta", 700_000),
            Obligation("Imprenta", "Cafetería", 700_000),
        )
    )
    assert plan.original_cents == 2_400_000
    assert plan.residual_cents == 300_000
    assert plan.residual_payments == (Obligation("Cafetería", "Panadería", 300_000),)


def test_split_group_expenses_balances_to_zero() -> None:
    edges = obligations_from_expenses(
        ("Ana", "Bruno", "Carla", "Diego"),
        (
            ("Ana", 640_000, "Hotel"),
            ("Bruno", 280_000, "Casetas"),
            ("Carla", 200_000, "Cenas"),
            ("Diego", 80_000, "Tours"),
        ),
    )
    plan = optimize_obligations(edges)
    assert sum(b.net_cents for b in plan.balances) == 0
    assert plan.residual_cents == 340_000
    assert len(plan.residual_payments) == 3
