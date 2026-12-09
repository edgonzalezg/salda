const mxnFormatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
});

const mxnExactFormatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const percentFormatter = new Intl.NumberFormat('es-MX', {
  style: 'percent',
  maximumFractionDigits: 1
});

export function formatMxnCents(cents: number): string {
  return mxnFormatter.format(cents / 100);
}

export function formatMxnAmount(amount: string | number): string {
  const value = typeof amount === 'string' ? Number.parseFloat(amount) : amount;
  return Number.isFinite(value) ? mxnExactFormatter.format(value) : '$0.00';
}

export function formatPercent(ratio: number): string {
  return percentFormatter.format(ratio);
}
