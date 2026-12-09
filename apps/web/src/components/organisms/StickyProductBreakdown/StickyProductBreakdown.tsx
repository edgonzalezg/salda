import { useState } from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import { PRODUCT_PILLARS, type ProductPillar } from '@/features/showcase/pillars/pillars';

type PillarId = ProductPillar['id'];

interface PillarMetaItem {
  label: string;
  value: string;
}

const PILLAR_META: Record<PillarId, readonly [PillarMetaItem, PillarMetaItem, PillarMetaItem]> = {
  clearing: [
    { label: 'Canales', value: 'QR · Push · Link' },
    { label: 'Actualización', value: 'Tiempo real' },
    { label: 'Comisión', value: '$0.00 MXN' }
  ],
  netting: [
    { label: 'Flujo original', value: '$33,000' },
    { label: 'Saldo neto', value: '$3,000' },
    { label: 'Ahorro', value: '90.9%' }
  ],
  trust: [
    { label: 'Custodia', value: '$0 retenido' },
    { label: 'Datos sensibles', value: 'No guardados' },
    { label: 'Liquidación', value: 'Directo a banco' }
  ]
};

function getInitial(text: string): string {
  const cleaned = text.trim();
  return cleaned ? cleaned[0].toUpperCase() : 'S';
}

export function StickyProductBreakdown() {
  const [activeId, setActiveId] = useState<PillarId>('clearing');
  const activePillar = PRODUCT_PILLARS.find((pillar) => pillar.id === activeId) ?? PRODUCT_PILLARS[0];

  if (!activePillar) return null;

  const metaItems = PILLAR_META[activePillar.id];

  return (
    <div className="breakdown-grid">
      <div>
        <h2 className="t-h5">Todo lo que necesitas para cobrar y cerrar cuentas sin fricción.</h2>
        <div className="x-pillar-list" role="tablist" aria-label="Pilares de producto Salda">
          {PRODUCT_PILLARS.map((pillar) => {
            const isActive = pillar.id === activePillar.id;
            return (
              <button
                key={pillar.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={isActive ? 'x-pillar-item is-active' : 'x-pillar-item'}
                onClick={() => setActiveId(pillar.id)}
              >
                <span className="x-pillar-title">{pillar.title}</span>
                <span className="x-pillar-body">{pillar.body}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="x-window" role="tabpanel" aria-label={activePillar.title}>
        <div className="x-panel-head">
          <strong className="x-panel-title">{activePillar.docSource}</strong>
          <span className="x-inspector-ref">{activePillar.docRef}</span>
        </div>

        <div className="x-stats-row">
          {metaItems.map((item) => (
            <div key={item.label} className="x-stat-cell">
              <span className="x-stat-label">{item.label}</span>
              <strong className="x-stat-value t-num">{item.value}</strong>
            </div>
          ))}
        </div>

        <div className="x-feed">
          {activePillar.rows.map((row) => (
            <div key={row.item} className="x-feed-row x-feed-row--static">
              <span className="x-avatar" aria-hidden="true">
                {getInitial(row.item)}
              </span>
              <div className="x-feed-body">
                <div className="x-feed-line1">
                  <span className="x-feed-name">{row.item}</span>
                  {row.status === 'paid' ? (
                    <CheckCircle2 size={14} className="x-verified" aria-hidden="true" />
                  ) : (
                    <Clock size={13} className="x-muted-icon" aria-hidden="true" />
                  )}
                </div>
                <div className="x-feed-line2">
                  <span>{row.detail}</span>
                </div>
              </div>
              <div className="x-feed-right">
                <strong className="x-feed-amount t-num">{row.primary}</strong>
                <span className={row.status === 'paid' ? 'x-inline-status is-paid' : 'x-inline-status'}>
                  {row.secondary}
                </span>
              </div>
            </div>
          ))}
        </div>

        <p className="x-panel-foot">{activePillar.alertText}</p>
      </div>
    </div>
  );
}
