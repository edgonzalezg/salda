import { ArrowLeftRight, QrCode, Users, type LucideIcon } from 'lucide-react';
import { HERO_TABS, type HeroTabKey } from '@/features/showcase/heroTabs/heroTabs';

interface HeroDockProps {
  active: HeroTabKey;
  onSelect: (tab: HeroTabKey) => void;
  mode: 'mobile-pills' | 'desktop-dock';
}

const TAB_ICONS: Record<HeroTabKey, LucideIcon> = {
  rooms: Users,
  qr: QrCode,
  netting: ArrowLeftRight
};

export function HeroDock({ active, onSelect, mode }: HeroDockProps) {
  if (mode === 'mobile-pills') {
    return (
      <div className="hero-mobile-pills" role="tablist" aria-label="Flujos de cobro Salda">
        {HERO_TABS.map((tab) => {
          const isActive = tab.id === active;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`hero-pill-btn${isActive ? ' is-active' : ''}`}
              onClick={() => onSelect(tab.id)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="hero-dock" role="tablist" aria-label="Flujos de cobro Salda">
      {HERO_TABS.map((tab) => {
        const Icon = TAB_ICONS[tab.id];
        const isActive = tab.id === active;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`hero-dock-tab${isActive ? ' is-active' : ''}`}
            onClick={() => onSelect(tab.id)}
          >
            <Icon size={15} strokeWidth={1.85} aria-hidden="true" />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
