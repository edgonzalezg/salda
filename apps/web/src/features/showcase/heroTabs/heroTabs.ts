export type HeroTabKey = 'rooms' | 'qr' | 'netting';

export interface HeroTabSpec {
  id: HeroTabKey;
  label: string;
  title: string;
  endpoint: string;
  detailTitle: string;
  detailMetricLabel: string;
  detailMetricValue: string;
  detailMetaLabel: string;
  detailMetaValue: string;
  ctaLabel: string;
  rows: Array<{
    name: string;
    ref: string;
    status: 'paid' | 'pending' | 'ready';
    statusText: string;
    amount: string;
  }>;
}

export const HERO_TABS: readonly HeroTabSpec[] = [
  {
    id: 'rooms',
    label: 'Salas',
    title: 'Salas de cobro',
    endpoint: 'En vivo · 0%',
    detailTitle: 'Cena en Roma Norte',
    detailMetricLabel: 'Avance',
    detailMetricValue: '3 de 3',
    detailMetaLabel: 'Comisión CoDi',
    detailMetaValue: '$0.00',
    ctaLabel: 'Abrir sala demo',
    rows: [
      {
        name: 'Cena en Roma Norte',
        ref: 'SAL-4821',
        status: 'paid',
        statusText: 'Saldada',
        amount: '$1,800.00'
      },
      {
        name: 'Proveedores del barrio',
        ref: 'SAL-4822',
        status: 'paid',
        statusText: 'Saldada',
        amount: '$3,000.00'
      },
      {
        name: 'Viaje a Oaxaca',
        ref: 'SAL-4823',
        status: 'pending',
        statusText: 'En curso',
        amount: '$4,200.00'
      }
    ]
  },
  {
    id: 'qr',
    label: 'Cobro CoDi',
    title: 'QR, Push y links',
    endpoint: 'CoDi · Banxico',
    detailTitle: 'Mesa 04 · Barra Norte',
    detailMetricLabel: 'Comisión',
    detailMetricValue: '$0.00',
    detailMetaLabel: 'Canal',
    detailMetaValue: 'QR CoDi',
    ctaLabel: 'Generar cobro',
    rows: [
      {
        name: 'Mesa 04 · Barra Norte',
        ref: 'QR',
        status: 'paid',
        statusText: 'Pagado',
        amount: '$1,240.00'
      },
      {
        name: 'Push · ••••••4812',
        ref: 'Push',
        status: 'pending',
        statusText: 'Pendiente',
        amount: '$890.00'
      },
      {
        name: 'Link editable',
        ref: 'Link',
        status: 'ready',
        statusText: 'Listo',
        amount: '$520.00'
      }
    ]
  },
  {
    id: 'netting',
    label: 'Compensar',
    title: 'Cuentas cruzadas',
    endpoint: 'Neto · -90.9%',
    detailTitle: 'Proveedores del barrio',
    detailMetricLabel: 'Flujo evitado',
    detailMetricValue: '90.9%',
    detailMetaLabel: 'Pago residual',
    detailMetaValue: '$3,000.00',
    ctaLabel: 'Compensar y cobrar',
    rows: [
      {
        name: 'Cafetería → Panadería',
        ref: 'Bruto',
        status: 'pending',
        statusText: 'Compensado',
        amount: '$12,000.00'
      },
      {
        name: 'Panadería → Molino',
        ref: 'Bruto',
        status: 'pending',
        statusText: 'Compensado',
        amount: '$12,000.00'
      },
      {
        name: 'Cafetería → Molino',
        ref: 'Neto',
        status: 'paid',
        statusText: 'CoDi',
        amount: '$3,000.00'
      }
    ]
  }
];
