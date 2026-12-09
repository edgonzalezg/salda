import { useState } from 'react';
import { HeroAppViewport } from '@/components/molecules/HeroAppViewport/HeroAppViewport';
import { buildAppPath } from '@/features/showcase/appLaunch/appLaunch';
import { HERO_TABS, type HeroTabKey } from '@/features/showcase/heroTabs/heroTabs';
import type { WorkbenchLaunchDetail } from '@/features/showcase/workbenchEvents/workbenchEvents';

const LAUNCH_TARGETS: Record<HeroTabKey, WorkbenchLaunchDetail> = {
  rooms: { tab: 'rooms', scenarioId: 'roma-norte-dinner' },
  qr: { tab: 'direct', channel: 'codi_qr' },
  netting: { tab: 'settlements', presetIndex: 0 }
};

export function HeroShowcase() {
  const [active, setActive] = useState<HeroTabKey>('rooms');
  const activeSpec = HERO_TABS.find((tab) => tab.id === active) ?? HERO_TABS[0];

  if (!activeSpec) return null;

  const handleLaunchWorkbench = () => {
    window.location.assign(buildAppPath(LAUNCH_TARGETS[active]));
  };

  return (
    <div className="hero-showcase">
      <HeroAppViewport
        activeTab={active}
        spec={activeSpec}
        onSelectTab={setActive}
        onLaunchWorkbench={handleLaunchWorkbench}
      />
    </div>
  );
}
