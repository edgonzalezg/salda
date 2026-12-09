import { useEffect, useState, type SyntheticEvent } from 'react';
import { RefreshCw, Search } from 'lucide-react';

import { StatusTag } from '@/components/atoms/StatusTag/StatusTag';
import type { PaymentGatewayClient } from '@/features/payments/client/client';
import { mapPaymentError } from '@/features/payments/errors/errors';
import type { PaymentChannel, PaymentCharge } from '@/features/payments/types/types';
import { formatMxnAmount } from '@/features/settlements/format/format';

export interface DirectChargePanelProps {
  client: PaymentGatewayClient;
  channel: PaymentChannel;
  onChannelChange: (channel: PaymentChannel) => void;
  initialAmount?: string;
  initialConcept?: string;
  prefillVersion?: number;
  activeCharge: PaymentCharge | null;
  onChargeCreated: (charge: PaymentCharge) => void;
  onChargeUpdated: (charge: PaymentCharge) => void;
  onRefreshCharges?: () => Promise<void> | void;
}

interface ErrorState {
  message: string;
}

function reportChargeError(caught: unknown, setError: (error: ErrorState) => void) {
  setError(mapPaymentError(caught));
}

const CHANNEL_OPTIONS: ReadonlyArray<{ id: PaymentChannel; label: string }> = [
  { id: 'codi_qr', label: 'QR CoDi' },
  { id: 'codi_push', label: 'Push al celular' },
  { id: 'payment_link', label: 'Link de pago' }
];

const TEN_DIGITS = /^[0-9]{10}$/;
const NUM_REF_PATTERN = /^[0-9]{1,7}$/;

function parseMxnAmount(raw: string): number | null {
  const value = Number(raw.trim());
  if (!Number.isFinite(value) || value < 0.01 || value > 1_000_000) return null;
  return Math.round(value * 100) / 100;
}

function parseExpiration(raw: string, allowZero: boolean): number | null {
  const trimmed = raw.trim();
  if (!/^[0-9]+$/.test(trimmed)) return null;
  const seconds = Number.parseInt(trimmed, 10);
  if (seconds === 0 && allowZero) return 0;
  if (seconds >= 360 && seconds <= 86_400) return seconds;
  return null;
}

export function DirectChargePanel({
  client,
  channel,
  onChannelChange,
  initialAmount,
  initialConcept,
  prefillVersion = 0,
  activeCharge,
  onChargeCreated,
  onChargeUpdated,
  onRefreshCharges
}: DirectChargePanelProps) {
  const [amount, setAmount] = useState(initialAmount ?? '350.00');
  const [concept, setConcept] = useState(initialConcept ?? 'Pedido mostrador');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [numRef, setNumRef] = useState('1001');
  const [expiration, setExpiration] = useState('600');
  const [hasTip, setHasTip] = useState(false);
  const [isMultiplePayments, setIsMultiplePayments] = useState(false);
  const [clientReferenceId, setClientReferenceId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<ErrorState | null>(null);

  const [editAmount, setEditAmount] = useState('');
  const [isUpdatingLink, setIsUpdatingLink] = useState(false);
  const [isInspectingLink, setIsInspectingLink] = useState(false);
  const [linkFeedback, setLinkFeedback] = useState<string | null>(null);
  const [remoteSnapshot, setRemoteSnapshot] = useState<Record<string, unknown> | null>(null);

  const activeLinkCharge = activeCharge?.channel === 'payment_link' ? activeCharge : null;

  useEffect(() => {
    if (prefillVersion === 0) return;
    if (initialAmount !== undefined) setAmount(initialAmount);
    if (initialConcept !== undefined) setConcept(initialConcept);
    setError(null);
  }, [initialAmount, initialConcept, prefillVersion]);

  useEffect(() => {
    setEditAmount(activeLinkCharge ? activeLinkCharge.amount_mxn : '');
    setRemoteSnapshot(null);
    setLinkFeedback(null);
  }, [activeLinkCharge?.id, activeLinkCharge?.amount_mxn]);

  function handleSelectChannel(nextChannel: PaymentChannel) {
    onChannelChange(nextChannel);
    setError(null);
    if (nextChannel === 'codi_push' && expiration.trim() === '0') {
      setExpiration('360');
    }
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLinkFeedback(null);

    const parsedAmount = parseMxnAmount(amount);
    if (parsedAmount === null) {
      setError({
        message: 'El monto debe estar entre $0.01 y $1,000,000 MXN.'
      });
      return;
    }

    const cleanConcept = concept.trim();
    if (!cleanConcept) {
      setError({
        message: 'Ingresa un concepto breve para identificar el cobro.'
      });
      return;
    }

    if (channel === 'codi_qr' || channel === 'codi_push') {
      const cleanRef = numRef.trim();
      if (!NUM_REF_PATTERN.test(cleanRef)) {
        setError({
          message: 'La referencia numérica debe tener entre 1 y 7 dígitos.'
        });
        return;
      }

      const parsedExpiration = parseExpiration(expiration, channel === 'codi_qr');
      if (parsedExpiration === null) {
        setError({
          message:
            channel === 'codi_qr'
              ? 'La expiración debe ser 0 (sin vencimiento) o al menos 360 segundos.'
              : 'En Push CoDi la expiración debe ser al menos 360 segundos.'
        });
        return;
      }

      if (channel === 'codi_push') {
        const cleanPhone = phoneNumber.trim();
        if (!TEN_DIGITS.test(cleanPhone)) {
          setError({
            message: 'Ingresa un número de celular mexicano de exactamente 10 dígitos.'
          });
          return;
        }
      }

      setIsSubmitting(true);
      try {
        const created =
          channel === 'codi_qr'
            ? await client.createCodiQr({
                amount_mxn: parsedAmount,
                concept: cleanConcept.slice(0, 40),
                expiration: parsedExpiration,
                num_ref: cleanRef
              })
            : await client.sendCodiPush({
                amount_mxn: parsedAmount,
                phone_number: phoneNumber.trim(),
                concept: cleanConcept.slice(0, 40),
                expiration: parsedExpiration,
                num_ref: cleanRef
              });
        onChargeCreated(created);
      } catch (caught) {
        reportChargeError(caught, setError);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await client.createPaymentLink({
        amount_mxn: parsedAmount,
        concept: cleanConcept.slice(0, 60),
        has_tip: hasTip,
        is_multiple_payments: isMultiplePayments,
        client_reference_id: clientReferenceId.trim() || undefined
      });
      onChargeCreated(created);
    } catch (caught) {
      reportChargeError(caught, setError);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleUpdateLinkAmount() {
    if (!activeLinkCharge || activeLinkCharge.status !== 'PENDING') return;
    setError(null);
    setLinkFeedback(null);

    const parsedEdit = parseMxnAmount(editAmount);
    if (parsedEdit === null) {
      setError({
        message: 'El nuevo monto debe estar entre $0.01 y $1,000,000 MXN.'
      });
      return;
    }

    setIsUpdatingLink(true);
    try {
      const updated = await client.updatePaymentLinkAmount(
        activeLinkCharge.external_id,
        parsedEdit
      );
      onChargeUpdated(updated);
      setLinkFeedback(`Monto actualizado a ${formatMxnAmount(updated.amount_mxn)}.`);
    } catch (caught) {
      reportChargeError(caught, setError);
    } finally {
      setIsUpdatingLink(false);
    }
  }

  async function handleInspectLink() {
    if (!activeLinkCharge) return;
    setError(null);
    setLinkFeedback(null);
    setIsInspectingLink(true);
    try {
      const data = await client.inspectPaymentLink(activeLinkCharge.external_id);
      setRemoteSnapshot(data);
      const remoteStatus = String(data.status ?? '').toUpperCase();
      if (remoteStatus === 'PAID' || remoteStatus === 'COMPLETED') {
        await onRefreshCharges?.();
      }
    } catch (caught) {
      reportChargeError(caught, setError);
    } finally {
      setIsInspectingLink(false);
    }
  }

  const submitLabel =
    channel === 'codi_qr'
      ? 'Generar QR CoDi'
      : channel === 'codi_push'
        ? 'Enviar Push CoDi'
        : 'Crear link de pago';

  return (
    <div className="wb-row-list" style={{ gap: '0.95rem' }}>
      <div className="wb-subtabs" role="tablist" aria-label="Canal de cobro pey">
        {CHANNEL_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={channel === option.id}
            className={channel === option.id ? 'wb-subtab is-active' : 'wb-subtab'}
            onClick={() => handleSelectChannel(option.id)}
          >
            <span>{option.label}</span>
          </button>
        ))}
      </div>

      {error && (
        <div className="wb-alert wb-alert--error" role="alert">
          <span>{error.message}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="wb-row-list" style={{ gap: '0.9rem' }} noValidate>
        <div className="wb-form-grid">
          <div className="wb-field">
            <label className="wb-label" htmlFor="wb-charge-amount">
              Monto (MXN)
            </label>
            <input
              id="wb-charge-amount"
              className="wb-input t-num"
              type="number"
              inputMode="decimal"
              min="0.01"
              max="1000000"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="350.00"
              required
            />
          </div>

          {channel === 'codi_push' ? (
            <div className="wb-field">
              <label className="wb-label" htmlFor="wb-charge-phone">
                Celular del pagador (10 dígitos)
              </label>
              <input
                id="wb-charge-phone"
                className="wb-input t-mono"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))}
                placeholder="5512345678"
                required
              />
            </div>
          ) : channel === 'codi_qr' ? (
            <div className="wb-field">
              <label className="wb-label" htmlFor="wb-charge-ref">
                Referencia numérica (1–7 dígitos)
              </label>
              <input
                id="wb-charge-ref"
                className="wb-input t-mono"
                type="text"
                inputMode="numeric"
                maxLength={7}
                value={numRef}
                onChange={(e) => setNumRef(e.target.value.replace(/[^0-9]/g, '').slice(0, 7))}
                placeholder="1001"
                required
              />
            </div>
          ) : (
            <div className="wb-field">
              <label className="wb-label" htmlFor="wb-charge-client-ref">
                Referencia interna (opcional)
              </label>
              <input
                id="wb-charge-client-ref"
                className="wb-input t-mono"
                type="text"
                maxLength={255}
                value={clientReferenceId}
                onChange={(e) => setClientReferenceId(e.target.value)}
                placeholder="ORD-2026-01"
              />
            </div>
          )}

          <div className="wb-field wb-field--full">
            <label className="wb-label" htmlFor="wb-charge-concept">
              Concepto ({channel === 'payment_link' ? 'máx. 60' : 'máx. 40'} caracteres)
            </label>
            <input
              id="wb-charge-concept"
              className="wb-input"
              type="text"
              maxLength={channel === 'payment_link' ? 60 : 40}
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              placeholder="Pedido mesa 04"
              required
            />
          </div>

          {(channel === 'codi_qr' || channel === 'codi_push') && (
            <>
              <div className="wb-field">
                <label className="wb-label" htmlFor="wb-charge-exp">
                  Expiración en segundos ({channel === 'codi_qr' ? '0 o ≥ 360' : '≥ 360'})
                </label>
                <input
                  id="wb-charge-exp"
                  className="wb-input t-mono"
                  type="number"
                  inputMode="numeric"
                  min={channel === 'codi_qr' ? 0 : 360}
                  max={86400}
                  value={expiration}
                  onChange={(e) => setExpiration(e.target.value)}
                  placeholder="600"
                  required
                />
              </div>

              {channel === 'codi_push' && (
                <div className="wb-field">
                  <label className="wb-label" htmlFor="wb-push-ref">
                    Referencia numérica (1–7 dígitos)
                  </label>
                  <input
                    id="wb-push-ref"
                    className="wb-input t-mono"
                    type="text"
                    inputMode="numeric"
                    maxLength={7}
                    value={numRef}
                    onChange={(e) => setNumRef(e.target.value.replace(/[^0-9]/g, '').slice(0, 7))}
                    placeholder="1001"
                    required
                  />
                </div>
              )}
            </>
          )}
        </div>

        {channel === 'payment_link' && (
          <div className="wb-check-row">
            <label>
              <input
                type="checkbox"
                checked={hasTip}
                onChange={(e) => setHasTip(e.target.checked)}
              />
              <span>Permitir propina</span>
            </label>
            <label>
              <input
                type="checkbox"
                checked={isMultiplePayments}
                onChange={(e) => setIsMultiplePayments(e.target.checked)}
              />
              <span>Aceptar múltiples pagos</span>
            </label>
          </div>
        )}

        <div className="wb-submit-row">
          <button type="submit" className="wb-primary-btn" disabled={isSubmitting}>
            <span>{isSubmitting ? 'Procesando…' : submitLabel}</span>
          </button>
        </div>
      </form>

      {channel === 'payment_link' && activeLinkCharge && (
        <div
          className="wb-row-list"
          style={{
            borderTop: '1px solid var(--app-border-soft)',
            paddingTop: '0.85rem',
            gap: '0.65rem'
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem'
            }}
          >
            <span className="wb-label">
              Link de pago activo
            </span>
            <StatusTag
              label={activeLinkCharge.status === 'PENDING' ? 'Editable' : activeLinkCharge.status}
              tone={activeLinkCharge.status === 'PAID' ? 'paid' : 'pending'}
            />
          </div>

          <div className="wb-submit-row" style={{ marginTop: 0 }}>
            {activeLinkCharge.status === 'PENDING' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flex: 1 }}>
                <label className="sr-only" htmlFor="wb-link-edit-amount">
                  Nuevo monto del link en MXN
                </label>
                <input
                  id="wb-link-edit-amount"
                  className="wb-input t-num"
                  style={{ maxWidth: '140px' }}
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  max="1000000"
                  step="0.01"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                />
                <button
                  type="button"
                  className="wb-secondary-btn"
                  disabled={isUpdatingLink}
                  onClick={handleUpdateLinkAmount}
                >
                  <RefreshCw size={13} aria-hidden="true" />
                  <span>{isUpdatingLink ? 'Guardando…' : 'Actualizar monto'}</span>
                </button>
              </div>
            )}

            <button
              type="button"
              className="wb-secondary-btn"
              disabled={isInspectingLink}
              onClick={handleInspectLink}
            >
              <Search size={13} aria-hidden="true" />
              <span>{isInspectingLink ? 'Consultando…' : 'Consultar estado'}</span>
            </button>
          </div>

          {linkFeedback && <div className="wb-alert wb-alert--info">{linkFeedback}</div>}

          {remoteSnapshot && (
            <div className="wb-alert wb-alert--info">
              <span>
                Estado remoto en pey:{' '}
                <strong className="t-mono">{String(remoteSnapshot.status ?? 'DESCONOCIDO')}</strong>
                {remoteSnapshot.amount !== undefined && (
                  <> · Monto: {formatMxnAmount(String(remoteSnapshot.amount))}</>
                )}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
