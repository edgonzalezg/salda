from salda.modules.settlements.application.ports.presets import SettlementPreset
from salda.modules.settlements.domain.obligation import Obligation
from salda.modules.settlements.domain.optimizer import optimize_obligations
from salda.modules.settlements.domain.splitter import obligations_from_expenses


class StaticPresetCatalogAdapter:
    """Provides sample multi-party settlement scenarios without external I/O."""

    def list_presets(self) -> tuple[SettlementPreset, ...]:
        suppliers = optimize_obligations(
            (
                Obligation("Cafetería", "Panadería", 1_000_000),
                Obligation("Panadería", "Imprenta", 700_000),
                Obligation("Imprenta", "Cafetería", 700_000),
            )
        )
        trip = optimize_obligations(
            obligations_from_expenses(
                ("Ana", "Bruno", "Carla", "Diego"),
                (
                    ("Ana", 640_000, "Hotel en Oaxaca"),
                    ("Bruno", 280_000, "Casetas y gasolina"),
                    ("Carla", 200_000, "Cenas del grupo"),
                    ("Diego", 80_000, "Recorridos"),
                ),
            )
        )
        roomies = optimize_obligations(
            (
                Obligation("Sofía", "Mateo", 450_000),
                Obligation("Mateo", "Valeria", 320_000),
                Obligation("Valeria", "Sofía", 280_000),
                Obligation("Sofía", "Valeria", 120_000),
            )
        )
        return (
            SettlementPreset(
                id="proveedores",
                title="Proveedores del barrio",
                category="Negocios",
                summary=(
                    "Tres comercios se deben en cadena; se compensan $7,000 en cada obligación."
                ),
                plan=suppliers,
            ),
            SettlementPreset(
                id="viaje-oaxaca",
                title="Viaje a Oaxaca",
                category="Grupo",
                summary=(
                    "Cuatro amigos pagaron hotel, casetas, cenas y tours; "
                    "Salda reduce 12 pagos a 3."
                ),
                plan=trip,
            ),
            SettlementPreset(
                id="depa-compartido",
                title="Renta y servicios",
                category="Roomies",
                summary=(
                    "Cuatro cargos cruzados del mes se resuelven en dos transferencias exactas."
                ),
                plan=roomies,
            ),
        )
