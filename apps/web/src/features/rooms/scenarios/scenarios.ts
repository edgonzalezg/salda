import type { CreateRoomInput, CreateRoomLegInput } from '@/features/rooms/types/types';

export interface RoomScenario {
  id: string;
  title: string;
  category: string;
  badge: string;
  subtitle: string;
  original_cents: number;
  residual_cents: number;
  saved_cents: number;
  reduction_ratio: number;
  legs: readonly CreateRoomLegInput[];
}

export const ROOM_SCENARIOS: readonly RoomScenario[] = [
  {
    id: 'roma-norte-dinner',
    title: 'Cena en Roma Norte',
    category: 'Restaurante',
    badge: '3 pagos · $600 c/u',
    subtitle: '4 amigos dividen $2,400 MXN sin que nadie cargue la tarjeta solo.',
    original_cents: 240_000,
    residual_cents: 180_000,
    saved_cents: 60_000,
    reduction_ratio: 0.25,
    legs: [
      { debtor: 'Ana', creditor: 'Luis', amount_cents: 60_000 },
      { debtor: 'Sofía', creditor: 'Luis', amount_cents: 60_000 },
      { debtor: 'Mateo', creditor: 'Luis', amount_cents: 60_000 }
    ]
  },
  {
    id: 'neighborhood-suppliers',
    title: 'Proveedores del barrio',
    category: 'PyMEs',
    badge: '-90.9% flujo',
    subtitle: '3 negocios compensan $33,000 MXN en deudas cruzadas a 1 solo pago neto.',
    original_cents: 3_300_000,
    residual_cents: 300_000,
    saved_cents: 3_000_000,
    reduction_ratio: 0.9091,
    legs: [{ debtor: 'Cafetería', creditor: 'Molino', amount_cents: 300_000 }]
  },
  {
    id: 'oaxaca-trip',
    title: 'Viaje a Oaxaca',
    category: 'Grupo',
    badge: '2 pagos · -53.3%',
    subtitle: 'Vuelos, hospedaje y auto entre 4 amigos liquidados en 2 pagos residuales.',
    original_cents: 900_000,
    residual_cents: 420_000,
    saved_cents: 480_000,
    reduction_ratio: 0.5333,
    legs: [
      { debtor: 'Diego', creditor: 'Ana', amount_cents: 240_000 },
      { debtor: 'Carla', creditor: 'Ana', amount_cents: 180_000 }
    ]
  }
];

export function buildCreateRoomInput(scenario: RoomScenario): CreateRoomInput {
  return {
    title: scenario.title,
    category: scenario.category,
    mode: 'live',
    original_cents: scenario.original_cents,
    residual_cents: scenario.residual_cents,
    saved_cents: scenario.saved_cents,
    reduction_ratio: scenario.reduction_ratio,
    legs: scenario.legs.map((leg) => ({ ...leg }))
  };
}
