import { useEffect, useState } from 'react';
import { HERO_TABS, type HeroTabKey, type HeroTabSpec } from '@/features/showcase/heroTabs/heroTabs';

interface HeroAppViewportProps {
  activeTab: HeroTabKey;
  spec: HeroTabSpec;
  onSelectTab: (tab: HeroTabKey) => void;
  onLaunchWorkbench: () => void;
}

export function HeroAppViewport({
  activeTab,
  spec,
  onSelectTab,
  onLaunchWorkbench
}: HeroAppViewportProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    setSelectedIndex(0);
  }, [spec.id]);

  const rows = spec.rows;
  const activeRow = rows[selectedIndex] ?? rows[0];
  const isPaid = activeRow?.status === 'paid';

  return (
    <div className="demo-panel">
      <div className="demo-tabs" role="tablist" aria-label="Flujos de Salda">
        {HERO_TABS.map((tab) => {
          const tabActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tabActive}
              className={tabActive ? 'demo-tab is-active' : 'demo-tab'}
              onClick={() => onSelectTab(tab.id)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="demo-split" role="tabpanel" aria-label={spec.title}>
        <div className="demo-list" role="listbox" aria-label={spec.label}>
          <div className="demo-list-head">
            <strong className="demo-list-title">{spec.title}</strong>
            <span className="demo-list-ref t-mono">{spec.endpoint}</span>
          </div>

          {rows.map((row, index) => {
            const isSelected = index === selectedIndex;
            const rowPaid = row.status === 'paid';
            return (
              <button
                key={`${row.ref}-${row.name}`}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={isSelected ? 'demo-row is-selected' : 'demo-row'}
                onClick={() => setSelectedIndex(index)}
              >
                <div className="demo-row-body">
                  <span className="demo-row-name">
                    <strong>{row.name}</strong>
                  </span>
                  <span className={rowPaid ? 'demo-row-meta is-paid' : 'demo-row-meta'}>
                    {row.ref} · {row.statusText}
                  </span>
                </div>
                <strong className="demo-row-amount t-num">{row.amount}</strong>
              </button>
            );
          })}
        </div>

        <aside className="demo-detail">
          <div className="demo-detail-copy">
            <span className="demo-detail-kicker">{activeRow?.statusText ?? 'Listo'}</span>
            <h3 className="demo-detail-title">{activeRow?.name ?? spec.detailTitle}</h3>
            <p className="demo-detail-amount t-num">
              {activeRow?.amount ?? '$1,800.00'}
              <span> MXN</span>
            </p>
          </div>

          <dl className="demo-kv">
            <div className="demo-kv-row">
              <dt>{spec.detailMetricLabel}</dt>
              <dd className="t-num">{spec.detailMetricValue}</dd>
            </div>
            <div className="demo-kv-row">
              <dt>{spec.detailMetaLabel}</dt>
              <dd className="t-num">{spec.detailMetaValue}</dd>
            </div>
            <div className="demo-kv-row">
              <dt>Estado</dt>
              <dd className={isPaid ? 'is-paid' : undefined}>{isPaid ? 'Liquidado' : 'Pendiente'}</dd>
            </div>
          </dl>

          <button type="button" className="demo-cta" onClick={onLaunchWorkbench}>
            <span>{spec.ctaLabel}</span>
          </button>
        </aside>
      </div>
    </div>
  );
}
