import { SaldaApiError } from '@/features/payments/types/types';

const COPY_BY_CODE: Record<string, string> = {
  pey_codi_not_enabled:
    'La clave autenticó en pey, pero CoDi aún no está activo en el portal. Activa CoDi y vincula una cuenta bancaria para continuar.',
  pey_no_payment_methods:
    'La clave autenticó en pey, pero no tiene métodos de pago habilitados. Actívalos en portal.pey.mx para continuar.',
  pey_not_configured:
    'Falta configurar la clave de pey en el servidor. Revisa el entorno e intenta de nuevo.',
  pey_auth_error: 'La clave PEY_API_KEY fue rechazada por api.pey.mx. Revisa tus credenciales.',
  pey_unreachable: 'No fue posible conectar con api.pey.mx. Revisa la conexión e intenta de nuevo.',
  pey_rate_limited: 'Se alcanzó el límite de solicitudes de pey. Espera unos segundos.',
  rate_limited: 'Demasiadas solicitudes seguidas. Espera un momento antes de reintentar.',
  invalid_phone: 'Ingresa un número de celular mexicano de exactamente 10 dígitos.',
  invalid_amount: 'El monto debe estar entre $0.01 y $1,000,000 MXN.',
  invalid_expiration: 'La expiración debe ser 0 (sin vencimiento) o al menos 360 segundos.',
  webhook_secret_not_configured:
    'PEY_WEBHOOK_SECRET no está configurado; los webhooks en vivo están bloqueados por seguridad.',
  room_not_found: 'No se encontró esa sala de cobro o ya expiró en esta sesión.',
  invalid_room_id: 'El código de sala no es válido.',
  leg_not_found: 'No se encontró ese pago dentro de la sala.',
  leg_already_paid: 'Este pago ya fue liquidado y no puede modificarse.',
  charge_already_attached: 'Ese cobro ya está vinculado a otro pago de la sala.'
};

export function mapPaymentError(error: unknown): { message: string } {
  if (error instanceof SaldaApiError) {
    return { message: COPY_BY_CODE[error.code] ?? error.message };
  }
  return {
    message: 'No se pudo completar la operación. Verifica la API y la conexión con pey.'
  };
}
