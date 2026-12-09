import type { PaymentChannel } from '@/features/payments/types/types';
import type { WorkbenchTab } from '@/features/showcase/workbenchEvents/workbenchEvents';

export interface UseCaseCard {
  id: 'rooms' | 'counter' | 'network';
  role: string;
  title: string;
  metric: string;
  caption: string;
  workbenchTab: WorkbenchTab;
  channel?: PaymentChannel;
  presetIndex?: number;
  scenarioId?: string;
  gradient: string;
}

export const USE_CASES: readonly UseCaseCard[] = [
  {
    id: 'rooms',
    role: 'Amigos, viajes y roomies',
    title: 'Salas entre amigos y roomies',
    metric: 'Sala en vivo · 0%',
    caption:
      'Divide y cobra en vivo cenas, viajes o rentas compartidas con un enlace único y confirmación al instante.',
    workbenchTab: 'rooms',
    scenarioId: 'roma-norte-dinner',
    gradient:
      'radial-gradient(110% 85% at 80% 15%, rgba(245, 73, 0, 0.22), rgba(14, 12, 11, 0.78) 64%)'
  },
  {
    id: 'counter',
    role: 'Mostrador y cobro a distancia',
    title: 'QR CoDi, Push y Links sin 3.5%',
    metric: 'QR CoDi · Banxico',
    caption:
      'Cobra en caja con QR, envía Push a 10 dígitos o comparte un link editable con depósito directo a tu cuenta.',
    workbenchTab: 'direct',
    channel: 'codi_qr',
    gradient:
      'radial-gradient(110% 85% at 24% 20%, rgba(255, 132, 79, 0.18), rgba(14, 12, 11, 0.78) 64%)'
  },
  {
    id: 'network',
    role: 'PyMEs y proveedores locales',
    title: 'Compensación entre negocios',
    metric: 'Flujo mínimo · -90%',
    caption:
      'Cancela deudas cruzadas entre comercios y liquida únicamente el saldo neto con un cobro CoDi directo.',
    workbenchTab: 'settlements',
    presetIndex: 0,
    gradient:
      'radial-gradient(110% 85% at 50% 84%, rgba(245, 73, 0, 0.19), rgba(14, 12, 11, 0.78) 64%)'
  }
];
