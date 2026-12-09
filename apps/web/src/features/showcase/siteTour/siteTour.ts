import { driver, type DriveStep } from 'driver.js';
import 'driver.js/dist/driver.css';

type ConsoleModule = 'rooms' | 'settlements' | 'direct' | 'webhooks';

const STORAGE_KEY = 'salda.console.tour.v1';
const ONCE_PREFIX = 'salda.console.tour.once.v1';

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

export function hasCompletedConsoleTour(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'done';
  } catch {
    return false;
  }
}

export function markConsoleTourDone(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, 'done');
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

function availableSteps(steps: DriveStep[]): DriveStep[] {
  return steps.filter((step) => {
    if (!step.element || typeof step.element !== 'string') return true;
    return Boolean(document.querySelector(step.element));
  });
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

export function startConsoleTour(options?: { force?: boolean }): void {
  if (typeof window === 'undefined') return;
  if (!window.location.pathname.startsWith('/app')) return;
  if (!options?.force && hasCompletedConsoleTour()) return;

  const { steps, onceIds } = buildConsoleSteps();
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
      markConsoleTourDone();
    }
  });

  tour.drive();
}
