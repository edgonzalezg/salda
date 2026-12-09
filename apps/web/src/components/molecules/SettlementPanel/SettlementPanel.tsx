import { useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import gsap from 'gsap';
import { ArrowRight, Plus, Trash2 } from 'lucide-react';

import { StatusTag } from '@/components/atoms/StatusTag/StatusTag';
import { prefersReducedMotion } from '@/features/motion/lenisController/lenisController';
import type { SettlementClient } from '@/features/settlements/client/client';
import { formatMxnCents, formatPercent } from '@/features/settlements/format/format';
import type {
  Obligation,
  SettlementPlan,
  SettlementPreset,
  SharedExpenseInput
} from '@/features/settlements/types/types';

export interface SettlementPanelProps {
  client: SettlementClient;
  presets?: SettlementPreset[];
  activePresetIndex?: number | null;
  presetVersion?: number;
  activePlan: SettlementPlan | null;
  isOpeningRoom?: boolean;
  onPlanChange: (plan: SettlementPlan) => void;
  onPresetApplied?: () => void;
  onChargeResidual: (amountMxn: string, concept: string) => void;
  onOpenClearingRoom?: (
    plan: SettlementPlan,
    title: string,
    category: string
  ) => void | Promise<void>;
}

type EditorMode = 'obligations' | 'split';

interface ObligationRow {
  id: string;
  debtor: string;
  creditor: string;
  amountMxn: string;
}

interface ExpenseRow {
  id: string;
  payer: string;
  label: string;
  amountMxn: string;
}

function makeRowId(prefix: string, index: number): string {
  return `${prefix}-${index}-${Math.random().toString(36).slice(2, 7)}`;
}

function obligationsToRows(obligations: Obligation[]): ObligationRow[] {
  return obligations.map((item, idx) => ({
    id: makeRowId('obl', idx),
    debtor: item.debtor,
    creditor: item.creditor,
    amountMxn: (item.amount_cents / 100).toFixed(2)
  }));
}

function parseCents(raw: string): number | null {
  const value = Number(raw.trim());
  if (!Number.isFinite(value) || value < 0.01 || value > 1_000_000) return null;
  const cents = Math.round(value * 100);
  return cents > 0 && cents <= 100_000_000 ? cents : null;
}

export function SettlementPanel({
  client,
  presets: initialPresets,
  activePresetIndex,
  presetVersion = 0,
  activePlan,
  isOpeningRoom = false,
  onPlanChange,
  onPresetApplied,
  onChargeResidual,
  onOpenClearingRoom
}: SettlementPanelProps) {
  const [presets, setPresets] = useState<SettlementPreset[]>(initialPresets ?? []);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(() => {
    const list = initialPresets ?? [];
    if (activePlan) {
      const matched = list.find((item) => item.plan === activePlan);
      return matched?.id ?? null;
    }
    return list[0]?.id ?? null;
  });
  const [editorMode, setEditorMode] = useState<EditorMode>('obligations');
  const [rows, setRows] = useState<ObligationRow[]>(() => {
    if (activePlan && activePlan.obligations.length > 0) {
      return obligationsToRows(activePlan.obligations);
    }
    if (initialPresets?.[0]) {
      return obligationsToRows(initialPresets[0].plan.obligations);
    }
    return [
      { id: 'obl-init-1', debtor: 'Cafetería', creditor: 'Panadería', amountMxn: '12000.00' },
      { id: 'obl-init-2', debtor: 'Panadería', creditor: 'Molino', amountMxn: '12000.00' },
      { id: 'obl-init-3', debtor: 'Molino', creditor: 'Cafetería', amountMxn: '9000.00' }
    ];
  });

  const [participantsText, setParticipantsText] = useState('Ana, Luis, Sofía, Mateo');
  const [expenses, setExpenses] = useState<ExpenseRow[]>([
    { id: 'exp-init-1', payer: 'Ana', label: 'Hospedaje', amountMxn: '4800.00' },
    { id: 'exp-init-2', payer: 'Luis', label: 'Cena grupal', amountMxn: '1600.00' }
  ]);

  const [isComputing, setIsComputing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const splitFormRef = useRef<HTMLFormElement | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);
  const chipTrackRef = useRef<HTMLDivElement | null>(null);

  const parsedParticipants = useMemo(() => {
    const seen = new Set<string>();
    return participantsText
      .split(',')
      .map((name) => name.trim())
      .filter((name) => {
        if (!name || seen.has(name.toLowerCase())) return false;
        seen.add(name.toLowerCase());
        return true;
      });
  }, [participantsText]);

  useEffect(() => {
    if (editorMode !== 'split' || prefersReducedMotion()) return;
    const form = splitFormRef.current;
    if (!form) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        form.querySelectorAll('[data-split-block]'),
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.48, stagger: 0.07, ease: 'power3.out' }
      );
      gsap.fromTo(
        form.querySelectorAll('[data-split-row]'),
        { x: -12, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.42, stagger: 0.05, ease: 'power2.out', delay: 0.08 }
      );
    }, form);

    return () => ctx.revert();
  }, [editorMode]);

  useEffect(() => {
    if (editorMode !== 'split' || prefersReducedMotion()) return;
    const track = chipTrackRef.current;
    if (!track) return;
    const chips = track.querySelectorAll('[data-split-chip]');
    if (chips.length === 0) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        chips,
        { y: 8, scale: 0.92, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.32, stagger: 0.04, ease: 'back.out(1.6)' }
      );
    }, track);

    return () => ctx.revert();
  }, [editorMode, parsedParticipants.join('|')]);

  useEffect(() => {
    if (!activePlan || prefersReducedMotion()) return;
    const panel = resultRef.current;
    if (!panel) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        panel,
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }
      );
      gsap.fromTo(
        panel.querySelectorAll('[data-residual-row]'),
        { x: 14, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.4, stagger: 0.06, ease: 'power2.out', delay: 0.12 }
      );
    }, panel);

    return () => ctx.revert();
  }, [activePlan]);

  // Fetch presets from API only when none were hydrated from SSR.
  useEffect(() => {
    if (presets.length > 0) return;
    let active = true;
    client
      .fetchPresets()
      .then((loaded) => {
        if (!active || loaded.length === 0) return;
        setPresets(loaded);
        const first = loaded[0];
        setSelectedPresetId(first.id);
        setRows(obligationsToRows(first.plan.obligations));
        if (!activePlan) onPlanChange(first.plan);
      })
      .catch(() => {
        // Keep local editable rows when preset endpoint is unreachable.
      });
    return () => {
      active = false;
    };
  }, [client, presets.length]);

  useEffect(() => {
    if (activePresetIndex === null || activePresetIndex === undefined || presetVersion === 0) return;
    const preset = presets[activePresetIndex];
    if (!preset) return;
    setEditorMode('obligations');
    setSelectedPresetId(preset.id);
    setRows(obligationsToRows(preset.plan.obligations));
    setError(null);
    onPlanChange(preset.plan);
    onPresetApplied?.();
  }, [activePresetIndex, presetVersion, presets, onPlanChange, onPresetApplied]);

  function applyPreset(preset: SettlementPreset) {
    setEditorMode('obligations');
    setSelectedPresetId(preset.id);
    setRows(obligationsToRows(preset.plan.obligations));
    setError(null);
    onPlanChange(preset.plan);
  }

  function updateRow(id: string, field: keyof Omit<ObligationRow, 'id'>, value: string) {
    setSelectedPresetId(null);
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  }

  function addObligationRow() {
    if (rows.length >= 40) return;
    setSelectedPresetId(null);
    setRows((current) => [
      ...current,
      { id: makeRowId('obl', current.length), debtor: '', creditor: '', amountMxn: '' }
    ]);
  }

  function removeObligationRow(id: string) {
    if (rows.length <= 1) return;
    setSelectedPresetId(null);
    setRows((current) => current.filter((row) => row.id !== id));
  }

  function updateExpense(id: string, field: keyof Omit<ExpenseRow, 'id'>, value: string) {
    setExpenses((current) =>
      current.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  }

  function addExpenseRow() {
    if (expenses.length >= 40) return;
    setExpenses((current) => [
      ...current,
      {
        id: makeRowId('exp', current.length),
        payer: parsedParticipants[0] ?? '',
        label: '',
        amountMxn: ''
      }
    ]);
  }

  function removeExpenseRow(id: string) {
    if (expenses.length <= 1) return;
    setExpenses((current) => current.filter((item) => item.id !== id));
  }

  async function handleOptimizeSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const payload: Obligation[] = [];
    for (const row of rows) {
      const debtor = row.debtor.trim();
      const creditor = row.creditor.trim();
      const cents = parseCents(row.amountMxn);
      if (!debtor || !creditor) {
        setError('Completa deudor y acreedor en todas las filas.');
        return;
      }
      if (debtor.toLowerCase() === creditor.toLowerCase()) {
        setError(`"${debtor}" no puede deberse a sí mismo.`);
        return;
      }
      if (cents === null) {
        setError('Cada monto debe estar entre $0.01 y $1,000,000 MXN.');
        return;
      }
      payload.push({
        debtor: debtor.slice(0, 60),
        creditor: creditor.slice(0, 60),
        amount_cents: cents
      });
    }

    setIsComputing(true);
    try {
      const plan = await client.optimize(payload);
      onPlanChange(plan);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'No fue posible calcular la compensación.'
      );
    } finally {
      setIsComputing(false);
    }
  }

  async function handleSplitSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (parsedParticipants.length < 2 || parsedParticipants.length > 20) {
      setError('Ingresa entre 2 y 20 participantes separados por coma.');
      return;
    }

    const payload: SharedExpenseInput[] = [];
    for (const item of expenses) {
      const payer = parsedParticipants.includes(item.payer)
        ? item.payer
        : (parsedParticipants[0] ?? '');
      const cents = parseCents(item.amountMxn);
      if (!payer) {
        setError('Selecciona quién pagó cada gasto.');
        return;
      }
      if (cents === null) {
        setError('Cada gasto debe estar entre $0.01 y $1,000,000 MXN.');
        return;
      }
      payload.push({
        payer,
        amount_cents: cents,
        label: item.label.trim().slice(0, 60) || 'Gasto compartido'
      });
    }

    setIsComputing(true);
    try {
      const plan = await client.splitExpenses(parsedParticipants, payload);
      setSelectedPresetId(null);
      onPlanChange(plan);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'No fue posible dividir los gastos del grupo.'
      );
    } finally {
      setIsComputing(false);
    }
  }

  return (
    <div className="wb-row-list" style={{ gap: '0.9rem' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem'
        }}
      >
        <div className="wb-subtabs" role="tablist" aria-label="Modo de compensación">
          <button
            type="button"
            role="tab"
            aria-selected={editorMode === 'obligations'}
            className={editorMode === 'obligations' ? 'wb-subtab is-active' : 'wb-subtab'}
            onClick={() => {
              setEditorMode('obligations');
              setError(null);
            }}
          >
            <span>Cuentas cruzadas</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={editorMode === 'split'}
            className={editorMode === 'split' ? 'wb-subtab is-active' : 'wb-subtab'}
            onClick={() => {
              setEditorMode('split');
              setError(null);
            }}
          >
            <span>Dividir gasto en grupo</span>
          </button>
        </div>

        <StatusTag label="Datos de ejemplo" tone="pending" />
      </div>

      {presets.length > 0 && editorMode === 'obligations' && (
        <div className="wb-subtabs" aria-label="Casos de ejemplo precargados">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={selectedPresetId === preset.id ? 'wb-subtab is-active' : 'wb-subtab'}
              onClick={() => applyPreset(preset)}
              title={preset.summary}
            >
              {preset.title}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="wb-alert wb-alert--error" role="alert">
          {error}
        </div>
      )}

      {editorMode === 'obligations' ? (
        <form onSubmit={handleOptimizeSubmit} className="wb-row-list" style={{ gap: '0.7rem' }}>
          <div className="wb-row-list">
            {rows.map((row, index) => (
              <div key={row.id} className="wb-edge-row">
                <input
                  className="wb-input"
                  type="text"
                  maxLength={60}
                  aria-label={`Deudor fila ${index + 1}`}
                  placeholder="Quién debe"
                  value={row.debtor}
                  onChange={(e) => updateRow(row.id, 'debtor', e.target.value)}
                />
                <input
                  className="wb-input"
                  type="text"
                  maxLength={60}
                  aria-label={`Acreedor fila ${index + 1}`}
                  placeholder="A quién le debe"
                  value={row.creditor}
                  onChange={(e) => updateRow(row.id, 'creditor', e.target.value)}
                />
                <input
                  className="wb-input t-num"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  max="1000000"
                  step="0.01"
                  aria-label={`Monto MXN fila ${index + 1}`}
                  placeholder="MXN"
                  value={row.amountMxn}
                  onChange={(e) => updateRow(row.id, 'amountMxn', e.target.value)}
                />
                <button
                  type="button"
                  className="wb-secondary-btn"
                  style={{ padding: '0.48rem', width: '32px', height: '36px' }}
                  aria-label={`Eliminar fila ${index + 1}`}
                  disabled={rows.length <= 1}
                  onClick={() => removeObligationRow(row.id)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <div className="wb-submit-row">
            <button
              type="button"
              className="wb-secondary-btn"
              disabled={rows.length >= 40}
              onClick={addObligationRow}
            >
              <Plus size={14} aria-hidden="true" />
              <span>Agregar deuda</span>
            </button>
            <button type="submit" className="wb-primary-btn" disabled={isComputing}>
              <span>{isComputing ? 'Calculando…' : 'Optimizar saldos'}</span>
            </button>
          </div>
        </form>
      ) : (
        <form
          ref={splitFormRef}
          onSubmit={handleSplitSubmit}
          className="wb-row-list"
          style={{ gap: '0.75rem' }}
        >
          <div className="wb-field" data-split-block>
            <label className="wb-label" htmlFor="wb-split-participants">
              Participantes separados por coma ({parsedParticipants.length})
            </label>
            <input
              id="wb-split-participants"
              className="wb-input"
              type="text"
              value={participantsText}
              onChange={(e) => setParticipantsText(e.target.value)}
              placeholder="Ana, Luis, Sofía, Mateo"
            />
            {parsedParticipants.length > 0 && (
              <div
                ref={chipTrackRef}
                className="wb-split-chips"
                aria-label="Participantes detectados"
              >
                {parsedParticipants.map((person) => (
                  <span key={person} className="wb-split-chip" data-split-chip>
                    {person}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="wb-row-list" data-split-block>
            {expenses.map((item, index) => (
              <div key={item.id} className="wb-edge-row" data-split-row>
                <select
                  className="wb-input"
                  aria-label={`Pagador del gasto ${index + 1}`}
                  value={
                    parsedParticipants.includes(item.payer)
                      ? item.payer
                      : (parsedParticipants[0] ?? '')
                  }
                  onChange={(e) => updateExpense(item.id, 'payer', e.target.value)}
                >
                  {parsedParticipants.map((person) => (
                    <option key={person} value={person}>
                      {person}
                    </option>
                  ))}
                </select>
                <input
                  className="wb-input"
                  type="text"
                  maxLength={60}
                  aria-label={`Concepto del gasto ${index + 1}`}
                  placeholder="Concepto"
                  value={item.label}
                  onChange={(e) => updateExpense(item.id, 'label', e.target.value)}
                />
                <input
                  className="wb-input t-num"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  max="1000000"
                  step="0.01"
                  aria-label={`Monto del gasto ${index + 1}`}
                  placeholder="MXN"
                  value={item.amountMxn}
                  onChange={(e) => updateExpense(item.id, 'amountMxn', e.target.value)}
                />
                <button
                  type="button"
                  className="wb-secondary-btn"
                  style={{ padding: '0.48rem', width: '32px', height: '36px' }}
                  aria-label={`Eliminar gasto ${index + 1}`}
                  disabled={expenses.length <= 1}
                  onClick={() => removeExpenseRow(item.id)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <div className="wb-submit-row" data-split-block>
            <button
              type="button"
              className="wb-secondary-btn"
              disabled={expenses.length >= 40}
              onClick={addExpenseRow}
            >
              <Plus size={14} aria-hidden="true" />
              <span>Agregar gasto</span>
            </button>
            <button type="submit" className="wb-primary-btn" disabled={isComputing}>
              <span>{isComputing ? 'Dividiendo…' : 'Dividir y optimizar'}</span>
            </button>
          </div>
        </form>
      )}

      {activePlan && (
        <div
          ref={resultRef}
          className="wb-row-list"
          style={{
            borderTop: '1px solid var(--app-border-soft)',
            paddingTop: '0.85rem',
            gap: '0.6rem'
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
              Ahorro de liquidez: {formatMxnCents(activePlan.saved_cents)} (
              {formatPercent(activePlan.reduction_ratio)})
            </span>
            <StatusTag
              label={`${formatMxnCents(activePlan.original_cents)} a ${formatMxnCents(activePlan.residual_cents)}`}
              tone="paid"
            />
          </div>

          {activePlan.residual_payments.length === 0 ? (
            <div className="wb-alert wb-alert--info">
              Las obligaciones se cancelaron por completo. No quedan pagos residuales por cobrar.
            </div>
          ) : (
            <div className="wb-row-list">
              {onOpenClearingRoom && (
                <div className="wb-room-launch-banner">
                  <div className="wb-feed-meta">
                    <span className="wb-feed-title">
                      {activePlan.residual_payments.length}{' '}
                      {activePlan.residual_payments.length === 1 ? 'pago neto' : 'pagos netos'}{' '}
                      listos
                    </span>
                    <span className="wb-feed-sub">
                      Abre la sala con el título del preset activo.
                    </span>
                  </div>
                  <button
                    type="button"
                    className="wb-secondary-btn"
                    disabled={isOpeningRoom}
                    onClick={() => {
                      const activePreset = presets.find((item) => item.id === selectedPresetId);
                      const roomTitle =
                        activePreset?.title ??
                        (editorMode === 'split'
                          ? `Gasto compartido (${parsedParticipants.length} personas)`
                          : 'Compensación personalizada');
                      const roomCategory =
                        activePreset?.category ?? (editorMode === 'split' ? 'Grupo' : 'PyMEs');
                      void onOpenClearingRoom(activePlan, roomTitle, roomCategory);
                    }}
                  >
                    <span>{isOpeningRoom ? 'Abriendo sala…' : 'Abrir con título del preset'}</span>
                  </button>
                </div>
              )}

              {activePlan.residual_payments.map((payment, index) => (
                <div
                  key={`${payment.debtor}-${payment.creditor}-${index}`}
                  className="wb-residual-card"
                  data-residual-row
                >
                  <div className="wb-feed-meta">
                    <span
                      className="wb-feed-title"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                    >
                      <span>{payment.debtor}</span>
                      <ArrowRight size={13} strokeWidth={2.2} aria-hidden="true" />
                      <span>{payment.creditor}</span>
                    </span>
                    <span className="wb-feed-sub">
                      Saldo neto: {formatMxnCents(payment.amount_cents)}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="wb-secondary-btn"
                    style={{ padding: '0.42rem 0.75rem', fontSize: 'var(--text-13)' }}
                    onClick={() =>
                      onChargeResidual(
                        (payment.amount_cents / 100).toFixed(2),
                        `Salda: ${payment.debtor} a ${payment.creditor}`
                      )
                    }
                  >
                    <span>Cobro individual</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
