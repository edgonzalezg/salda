export interface ProductPillar {
  id: 'clearing' | 'netting' | 'trust';
  title: string;
  body: string;
  docSource: string;
  docRef: string;
  alertText: string;
  rows: Array<{
    item: string;
    detail: string;
    primary: string;
    secondary: string;
    highlight?: string;
    status: 'paid' | 'pending' | 'neutral';
  }>;
}

export const PRODUCT_PILLARS: readonly ProductPillar[] = [
  {
    id: 'clearing',
    title: 'Salas compartibles que se liquidan en vivo',
    body: 'Comparte un enlace por WhatsApp para dividir una cena, una renta o una factura. Cada persona elige QR CoDi, Push al celular o Link y todos ven el avance al instante.',
    docSource: 'Sala activa · Cena Roma Norte',
    docRef: 'En vivo',
    alertText: 'Sin perseguir capturas de pantalla: cada pago confirmado actualiza la sala para todos en tiempo real.',
    rows: [
      {
        item: 'Sofía a Mateo',
        detail: 'QR CoDi · Mesa compartida',
        primary: '$600.00',
        secondary: 'Liquidado',
        highlight: '0% tasa',
        status: 'paid'
      },
      {
        item: 'Diego a Mateo',
        detail: 'Push CoDi · ••••••4812',
        primary: '$600.00',
        secondary: 'En espera',
        highlight: 'En vivo',
        status: 'pending'
      },
      {
        item: 'Valeria a Mateo',
        detail: 'Link de pago · Móvil',
        primary: '$600.00',
        secondary: 'Liquidado',
        status: 'paid'
      },
      {
        item: 'Total confirmado en sala',
        detail: 'Avance instantáneo 2 de 3 pagos',
        primary: '$1,200.00',
        secondary: '67% listo',
        status: 'neutral'
      }
    ]
  },
  {
    id: 'netting',
    title: 'Compensación automática de cuentas cruzadas',
    body: 'Cuando varios amigos o negocios se deben dinero entre sí, Salda calcula el balance neto y reduce la cadena al mínimo número de transferencias antes de cobrar.',
    docSource: 'Plan neto · Proveedores del barrio',
    docRef: '-90.9% flujo',
    alertText: 'Evita que el dinero dé vueltas innecesarias entre varias cuentas y liquida únicamente la diferencia real.',
    rows: [
      {
        item: 'Cafetería a Tostadora',
        detail: 'Deuda original compensada',
        primary: '$12,000.00',
        secondary: 'Compensado',
        highlight: 'Eliminado',
        status: 'paid'
      },
      {
        item: 'Tostadora a Molino',
        detail: 'Deuda original compensada',
        primary: '$10,000.00',
        secondary: 'Compensado',
        status: 'paid'
      },
      {
        item: 'Molino a Cafetería',
        detail: 'Deuda original compensada',
        primary: '$11,000.00',
        secondary: 'Compensado',
        status: 'paid'
      },
      {
        item: 'Pago final · Cafetería a Molino',
        detail: 'Única transferencia CoDi requerida',
        primary: '$3,000.00',
        secondary: '1 pago neto',
        highlight: '0% comisión',
        status: 'paid'
      }
    ]
  },
  {
    id: 'trust',
    title: 'Tu dinero siempre va directo a tu banco',
    body: 'Salda nunca retiene fondos de terceros ni guarda cuentas CLABE o teléfonos completos. Solo conserva referencias mínimas para conciliar tus cobros conforme a la LFPDPPP.',
    docSource: 'Garantías de privacidad · Salda',
    docRef: 'LFPDPPP',
    alertText: 'Dispersión directa a la cuenta destino mediante la red CoDi de Banxico, sin custodia ni retenciones.',
    rows: [
      {
        item: 'Teléfono en cobros Push',
        detail: 'Solo visibles los últimos 4 dígitos',
        primary: '••••••4812',
        secondary: 'Enmascarado',
        highlight: 'Sin PII',
        status: 'paid'
      },
      {
        item: 'Cuenta bancaria beneficiaria',
        detail: 'El dinero nunca pasa por Salda',
        primary: 'Depósito directo',
        secondary: 'Sin custodia',
        status: 'paid'
      },
      {
        item: 'Confirmación bancaria',
        detail: 'Validación automática al acreditarse',
        primary: 'En segundos',
        secondary: 'Verificada',
        status: 'paid'
      },
      {
        item: 'Aviso de privacidad',
        detail: 'Transparencia pública y retención 30 días',
        primary: 'Público',
        secondary: 'Vigente',
        status: 'neutral'
      }
    ]
  }
];
