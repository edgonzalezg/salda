import { driver, type DriveStep } from 'driver.js';
import 'driver.js/dist/driver.css';

type TourSurface = 'landing' | 'console' | 'speech' | 'privacy';
type ConsoleModule = 'rooms' | 'settlements' | 'direct' | 'webhooks';
type LandingModule =
  | 'hero'
  | 'protocol'
  | 'usecases'
  | 'codi'
  | 'hardware'
  | 'legacy'
  | 'breakdown'
  | 'closing'
  | 'nav';

const STORAGE_PREFIX = 'salda.site.tour.v3';
const ONCE_PREFIX = `${STORAGE_PREFIX}.once`;

const LANDING_SECTION_MAP: ReadonlyArray<{ id: LandingModule; selector: string; hash?: string }> = [
  { id: 'hero', selector: '[data-tour="site-hero"]', hash: '' },
  { id: 'protocol', selector: '[data-tour="site-protocol"]' },
  { id: 'usecases', selector: '[data-tour="site-usecases"]', hash: '#channels' },
  { id: 'codi', selector: '[data-tour="site-codi"]', hash: '#trust' },
  { id: 'hardware', selector: '[data-tour="site-hardware"]', hash: '#hardware' },
  { id: 'legacy', selector: '[data-tour="site-legacy"]' },
  { id: 'breakdown', selector: '[data-tour="site-breakdown"]', hash: '#breakdown' },
  { id: 'closing', selector: '[data-tour="site-closing"]' }
];

const LANDING_MODULE_STEPS: Record<LandingModule, DriveStep[]> = {
  nav: [
    {
      element: '[data-tour="site-nav"]',
      popover: {
        title: 'Navegación',
        description: 'Cobros, Consola, Speech, Mostrador, Seguridad y Privacidad.',
        side: 'bottom',
        align: 'start'
      }
    }
  ],
  hero: [
    {
      element: '[data-tour="site-hero"]',
      popover: {
        title: 'Hero Salda',
        description: 'Divide, compensa y cobra por CoDi. El CTA abre la consola live.',
        side: 'bottom',
        align: 'center'
      }
    }
  ],
  protocol: [
    {
      element: '[data-tour="site-protocol"]',
      popover: {
        title: 'Red de pagos',
        description: 'CoDi, Banxico, SPEI y pey: la riel sin custodia.',
        side: 'bottom',
        align: 'center'
      }
    }
  ],
  usecases: [
    {
      element: '[data-tour="site-usecases"]',
      popover: {
        title: 'Amigos, viajes y roomies',
        description: 'Casos reales. Cada tarjeta lanza el módulo correcto en /app.',
        side: 'top',
        align: 'center'
      }
    }
  ],
  codi: [
    {
      element: '[data-tour="site-codi"]',
      popover: {
        title: 'Cobrar por CoDi',
        description: '0% comisión, liquidación 24/7 y cero custodia.',
        side: 'left',
        align: 'start'
      }
    }
  ],
  hardware: [
    {
      element: '[data-tour="site-hardware"]',
      popover: {
        title: 'Mostrador CoDi',
        description: 'Escena 3D: terminal de caja y pantalla QR en contexto.',
        side: 'top',
        align: 'center'
      }
    }
  ],
  legacy: [
    {
      element: '[data-tour="site-legacy"]',
      popover: {
        title: 'Antes vs ahora',
        description: 'Del 3.5% y WhatsApp al cobro directo CoDi.',
        side: 'top',
        align: 'center'
      }
    }
  ],
  breakdown: [
    {
      element: '[data-tour="site-breakdown"]',
      popover: {
        title: 'Desglose del producto',
        description: 'Recorrido sticky de módulos y liquidación.',
        side: 'top',
        align: 'center'
      }
    }
  ],
  closing: [
    {
      element: '[data-tour="site-closing"]',
      popover: {
        title: 'Cierre',
        description: 'CTA a la consola para operar salas y canales CoDi.',
        side: 'top',
        align: 'center'
      }
    }
  ]
};

const CONSOLE_ONCE_INICIO: DriveStep = {
  element: '[data-tour="dash-back"]',
  popover: {
    title: 'Inicio',
    description: 'Abajo en el nav: vuelve al sitio principal.',
    side: 'top',
    align: 'start'
  }
};

const CONSOLE_ONCE_MODULES: DriveStep = {
  element: '[data-tour="dash-modules"]',
  popover: {
    title: 'Módulos',
    description: 'Cobros, Dividir, Canales y Resultados.',
    side: 'right',
    align: 'start'
  }
};

const CONSOLE_MODULE_STEPS: Record<ConsoleModule, DriveStep[]> = {
  rooms: [
    {
      element: '[data-tour="dash-overview"]',
      popover: {
        title: 'Cobros',
        description: 'Progreso de la sala activa y acceso a la vista pública.',
        side: 'bottom',
        align: 'start'
      }
    },
    {
      element: '[data-tour="dash-workspace"]',
      popover: {
        title: 'Sala',
        description: 'Escenarios, legs y emisión CoDi en el panel de trabajo.',
        side: 'top',
        align: 'center'
      }
    },
    {
      element: '[data-tour="dash-rail"]',
      popover: {
        title: 'Resultado',
        description: 'QR, Push o Link del leg seleccionado. Solo cobro live pey.',
        side: 'left',
        align: 'start'
      }
    }
  ],
  settlements: [
    {
      element: '[data-tour="dash-overview"]',
      popover: {
        title: 'Dividir',
        description: 'Residual neto tras compensación y acción para abrir sala.',
        side: 'bottom',
        align: 'start'
      }
    },
    {
      element: '[data-tour="dash-workspace"]',
      popover: {
        title: 'Netting',
        description: 'Obligaciones o split grupal. El motor deja solo saldos CoDi.',
        side: 'top',
        align: 'center'
      }
    },
    {
      element: '[data-tour="dash-rail"]',
      popover: {
        title: 'Impacto',
        description: 'Ahorro de liquidez y residual listo para cobrar.',
        side: 'left',
        align: 'start'
      }
    }
  ],
  direct: [
    {
      element: '[data-tour="dash-overview"]',
      popover: {
        title: 'Canales',
        description: 'Último cobro o cero si aún no emitiste.',
        side: 'bottom',
        align: 'start'
      }
    },
    {
      element: '[data-tour="dash-workspace"]',
      popover: {
        title: 'Emitir',
        description: 'QR, Push o Link. Una emisión primaria por formulario.',
        side: 'top',
        align: 'center'
      }
    },
    {
      element: '[data-tour="dash-rail"]',
      popover: {
        title: 'Payload',
        description: 'El artefacto CoDi activo para compartir o escanear.',
        side: 'left',
        align: 'start'
      }
    }
  ],
  webhooks: [
    {
      element: '[data-tour="dash-overview"]',
      popover: {
        title: 'Resultados',
        description: 'Confirmaciones pey y cobros pendientes.',
        side: 'bottom',
        align: 'start'
      }
    },
    {
      element: '[data-tour="dash-workspace"]',
      popover: {
        title: 'Timeline',
        description: 'Actividad en vivo. Sin simulación: solo webhooks firmados.',
        side: 'top',
        align: 'center'
      }
    }
  ]
};

const SPEECH_STEPS: DriveStep[] = [
  {
    element: '[data-tour="speech-head"]',
    popover: {
      title: 'Speech',
      description: 'Guion ≤ 3 min. Úsalo junto a la consola.',
      side: 'bottom',
      align: 'start'
    }
  },
  {
    element: '[data-tour="speech-beats"]',
    popover: {
      title: 'Bloques',
      description: 'Apertura, problema, solución, demo y cierre.',
      side: 'top',
      align: 'center'
    }
  }
];

const PRIVACY_STEPS: DriveStep[] = [
  {
    element: '[data-tour="privacy-head"]',
    popover: {
      title: 'Privacidad',
      description: 'LFPDPPP, minimización y cero custodia.',
      side: 'bottom',
      align: 'start'
    }
  },
  {
    element: '[data-tour="privacy-grid"]',
    popover: {
      title: 'Operación',
      description: 'Qué no se guarda y cómo liquida pey.',
      side: 'top',
      align: 'center'
    }
  }
];

function resolveSurface(pathname = window.location.pathname): TourSurface {
  if (pathname.startsWith('/app')) return 'console';
  if (pathname.startsWith('/speech')) return 'speech';
  if (pathname.startsWith('/privacy')) return 'privacy';
  return 'landing';
}

function storageKey(surface: TourSurface): string {
  return `${STORAGE_PREFIX}.${surface}`;
}

function onceKey(id: string): string {
  return `${ONCE_PREFIX}.${id}`;
}

function hasSeenOnce(id: string): boolean {
  try {
    return window.localStorage.getItem(onceKey(id)) === '1';
  } catch {
    return false;
  }
}

function markSeenOnce(id: string): void {
  try {
    window.localStorage.setItem(onceKey(id), '1');
  } catch {
    // ignore
  }
}

export function hasCompletedSiteTour(surface?: TourSurface): boolean {
  try {
    return window.localStorage.getItem(storageKey(surface ?? resolveSurface())) === 'done';
  } catch {
    return false;
  }
}

export function markSiteTourDone(surface?: TourSurface): void {
  try {
    window.localStorage.setItem(storageKey(surface ?? resolveSurface()), 'done');
  } catch {
    // ignore
  }
}

function detectConsoleModule(): ConsoleModule {
  const selected = document.querySelector<HTMLElement>(
    '[data-tour="dash-modules"] [role="tab"][aria-selected="true"]'
  );
  const label = selected?.textContent?.trim().toLowerCase() ?? '';
  if (label.includes('divid')) return 'settlements';
  if (label.includes('canal')) return 'direct';
  if (label.includes('result')) return 'webhooks';
  return 'rooms';
}

function detectLandingModule(): LandingModule {
  const hash = window.location.hash;
  const byHash = LANDING_SECTION_MAP.find((item) => item.hash && item.hash === hash);
  if (byHash) return byHash.id;

  let best: LandingModule = 'hero';
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const item of LANDING_SECTION_MAP) {
    const el = document.querySelector<HTMLElement>(item.selector);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    const visible = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
    if (visible > bestScore) {
      bestScore = visible;
      best = item.id;
    }
  }
  return best;
}

function availableSteps(steps: DriveStep[]): DriveStep[] {
  return steps.filter((step) => {
    if (!step.element || typeof step.element !== 'string') return true;
    return Boolean(document.querySelector(step.element));
  });
}

function buildLandingSteps(): { steps: DriveStep[]; onceIds: string[] } {
  const module = detectLandingModule();
  const onceIds: string[] = [];
  const steps: DriveStep[] = [];

  if (!hasSeenOnce('landing-nav')) {
    steps.push(...LANDING_MODULE_STEPS.nav);
    onceIds.push('landing-nav');
  }

  steps.push(...LANDING_MODULE_STEPS[module]);
  return { steps: availableSteps(steps), onceIds };
}

function buildConsoleSteps(): { steps: DriveStep[]; onceIds: string[] } {
  const module = detectConsoleModule();
  const onceIds: string[] = [];
  const steps: DriveStep[] = [];

  if (!hasSeenOnce('console-inicio')) {
    steps.push(CONSOLE_ONCE_INICIO);
    onceIds.push('console-inicio');
  }
  if (!hasSeenOnce('console-modules')) {
    steps.push(CONSOLE_ONCE_MODULES);
    onceIds.push('console-modules');
  }

  steps.push(...CONSOLE_MODULE_STEPS[module]);
  return { steps: availableSteps(steps), onceIds };
}

function buildSteps(surface: TourSurface): { steps: DriveStep[]; onceIds: string[] } {
  if (surface === 'landing') return buildLandingSteps();
  if (surface === 'console') return buildConsoleSteps();
  if (surface === 'speech') return { steps: availableSteps(SPEECH_STEPS), onceIds: [] };
  return { steps: availableSteps(PRIVACY_STEPS), onceIds: [] };
}

export function startSiteTour(options?: { force?: boolean; surface?: TourSurface }): void {
  if (typeof window === 'undefined') return;

  const surface = options?.surface ?? resolveSurface();
  if (!options?.force && hasCompletedSiteTour(surface)) return;

  const { steps, onceIds } = buildSteps(surface);
  if (steps.length === 0) return;

  const tour = driver({
    showProgress: true,
    animate: true,
    allowClose: true,
    overlayColor: '#090706',
    overlayOpacity: 0.7,
    stagePadding: 12,
    stageRadius: 12,
    popoverOffset: 12,
    popoverClass: 'salda-tour-popover',
    nextBtnText: 'Siguiente',
    prevBtnText: 'Atrás',
    doneBtnText: 'Listo',
    progressText: '{{current}} / {{total}}',
    steps,
    onDestroyed: () => {
      onceIds.forEach(markSeenOnce);
      markSiteTourDone(surface);
    }
  });

  tour.drive();
}

export function startConsoleTour(options?: { force?: boolean }): void {
  startSiteTour({ ...options, surface: 'console' });
}

export function hasCompletedConsoleTour(): boolean {
  return hasCompletedSiteTour('console');
}

export function markConsoleTourDone(): void {
  markSiteTourDone('console');
}
