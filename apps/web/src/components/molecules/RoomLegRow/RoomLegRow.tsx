import { useState } from 'react';
import { ArrowRight, CheckCircle2, Eye } from 'lucide-react';

import type { PaymentChannel } from '@/features/payments/types/types';
import type { RoomLeg } from '@/features/rooms/types/types';
import { formatMxnCents } from '@/features/settlements/format/format';

export interface RoomLegRowProps {
  leg: RoomLeg;
  index: number;
  isSelected: boolean;
  isIssuing: boolean;
  onSelect: (legId: string) => void;
  onIssueCharge: (
    leg: RoomLeg,
    index: number,
    channel: PaymentChannel,
    phoneNumber?: string
  ) => void | Promise<void>;
}

const CHANNEL_CHOICES: ReadonlyArray<{ id: PaymentChannel; label: string }> = [
  { id: 'codi_qr', label: 'QR CoDi' },
  { id: 'codi_push', label: 'Push al celular' },
  { id: 'payment_link', label: 'Link de pago' }
];

const CHANNEL_NAME: Record<PaymentChannel, string> = {
  codi_qr: 'QR CoDi',
  codi_push: 'Push CoDi',
  payment_link: 'Link HTTPS'
};

const TEN_DIGITS = /^[0-9]{10}$/;

function getInitial(name: string): string {
  const cleaned = name.trim();
  return cleaned ? cleaned[0].toUpperCase() : 'P';
}

export function RoomLegRow({
  leg,
  index,
  isSelected,
  isIssuing,
  onSelect,
  onIssueCharge
}: RoomLegRowProps) {
  const [channel, setChannel] = useState<PaymentChannel>(leg.channel ?? 'codi_qr');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const isPaid = leg.status === 'PAID';
  const isIssued = leg.status === 'ISSUED';
  const phoneInputId = `room-leg-phone-${leg.leg_id}`;
  const channelSelectId = `room-leg-channel-${leg.leg_id}`;

  function handleIssueClick() {
    setValidationError(null);
    if (channel === 'codi_push') {
      const cleanPhone = phoneNumber.trim();
      if (!TEN_DIGITS.test(cleanPhone)) {
        setValidationError('Ingresa un celular mexicano de 10 dígitos para enviar Push CoDi.');
        return;
      }
      void onIssueCharge(leg, index, channel, cleanPhone);
      return;
    }
    void onIssueCharge(leg, index, channel);
  }

  const rowClass = ['wb-leg-card', isSelected ? 'is-selected' : '', isPaid ? 'is-paid' : '']
    .filter(Boolean)
    .join(' ');

  return (
    <div className={rowClass}>
      <div className="wb-leg-top">
        <div className="wb-leg-route">
          <span className="x-avatar x-avatar--sm" aria-hidden="true">
            {getInitial(leg.debtor)}
          </span>
          <span className="wb-leg-participant">{leg.debtor}</span>
          <ArrowRight size={13} strokeWidth={2} className="wb-leg-arrow" aria-hidden="true" />
          <span className="wb-leg-participant">{leg.creditor}</span>
          {isPaid && <CheckCircle2 size={14} className="x-verified" aria-hidden="true" />}
          <span className="wb-leg-status-inline">
            {isPaid
              ? 'Liquidado'
              : isIssued
                ? `Emitido · ${leg.channel ? CHANNEL_NAME[leg.channel] : 'CoDi'}`
                : 'Pendiente'}
          </span>
        </div>

        <strong className="wb-leg-amount t-num">{formatMxnCents(leg.amount_cents)} MXN</strong>
      </div>

      {!isPaid && (
        <div className="wb-leg-controls">
          <label className="wb-sr-only" htmlFor={channelSelectId}>
            Canal de cobro para {leg.debtor}
          </label>
          <select
            id={channelSelectId}
            className="wb-input wb-channel-select"
            value={channel}
            disabled={isIssuing}
            onChange={(event) => {
              setChannel(event.target.value as PaymentChannel);
              setValidationError(null);
            }}
          >
            {CHANNEL_CHOICES.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="x-btn-white wb-btn-compact"
            disabled={isIssuing}
            onClick={handleIssueClick}
          >
            <span>{isIssuing ? 'Generando…' : isIssued ? 'Regenerar' : 'CoDi'}</span>
          </button>

          {isIssued && (
            <button
              type="button"
              className="wb-text-btn"
              onClick={() => onSelect(leg.leg_id)}
            >
              <Eye size={13} aria-hidden="true" />
              <span>{isSelected ? 'Abierto' : 'Ver'}</span>
            </button>
          )}
        </div>
      )}

      {!isPaid && channel === 'codi_push' && (
        <div className="wb-leg-phone-row">
          <label className="wb-label" htmlFor={phoneInputId}>
            Celular de {leg.debtor} (10 dígitos)
          </label>
          <input
            id={phoneInputId}
            className="wb-input wb-input--compact t-num"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={phoneNumber}
            onChange={(event) => {
              setPhoneNumber(event.target.value.replace(/[^0-9]/g, '').slice(0, 10));
              setValidationError(null);
            }}
            placeholder="5512345678"
          />
        </div>
      )}

      {validationError && (
        <div className="wb-alert wb-alert--error" role="alert">
          {validationError}
        </div>
      )}

      {isPaid && (
        <div className="wb-leg-paid-foot">
          <span className="wb-feed-sub">
            {leg.channel ? CHANNEL_NAME[leg.channel] : 'CoDi'} · liquidado
          </span>
          <button type="button" className="wb-text-btn" onClick={() => onSelect(leg.leg_id)}>
            <Eye size={13} aria-hidden="true" />
            <span>Recibo</span>
          </button>
        </div>
      )}
    </div>
  );
}
