import { driver, type DriveStep } from 'driver.js';
import 'driver.js/dist/driver.css';

type TourSurface = 'landing' | 'console' | 'speech' | 'privacy';

const STORAGE_PREFIX = 'salda.site.tour.v2';

const LANDING_STEPS: DriveStep[] = [
  {
    element: '[data-tour="site-nav"]',
    popover: {
      title: 'Navegación',
      description:
        'Desde aquí saltas a Cobros, Consola, Speech, Mostrador, Seguridad y Privacidad.',
      side: 'bottom',
      align: 'start'
    }
  },
  {
    element: '[data-tour="site-hero"]',
    popover: {
      title: 'Hero Salda',
      description:
        'La promesa del producto: dividir, compensar y cobrar por CoDi. El preview abre la consola en vivo.',
      side: 'bottom',
      align: 'center'
    }
  },
  {
    element: '[data-tour="site-protocol"]',
    popover: {
      title: 'Red de pagos',
      description: 'CoDi, Banxico, SPEI y pey: la riel sobre la que Salda liquida sin custodia.',
      side: 'bottom',
      align: 'center'
    }
  },
  {
    element: '[data-tour="site-usecases"]',
    popover: {
      title: 'Amigos, viajes y roomies',
      description:
        'Casos reales: salas compartidas, cobro en mostrador y compensación entre negocios. Cada tarjeta lanza la demo.',
      side: 'top',
      align: 'center'
    }
  },
  {
    element: '[data-tour="site-codi"]',
    popover: {
      title: 'Cobrar por CoDi',
      description:
        '0% comisión, liquidación 24/7 y cero custodia. Los nodos muestran QR, Push y Link listos.',
      side: 'left',
      align: 'start'
    }
  },
  {
    element: '[data-tour="site-hardware"]',
    popover: {
      title: 'Mostrador CoDi',
      description:
        'Escena 3D del mostrador: terminal de caja y pantalla QR para visualizar el cobro en contexto.',
      side: 'top',
      align: 'center'
    }
  },
  {
    element: '[data-tour="site-legacy"]',
    popover: {
      title: 'Antes vs ahora',
      description:
        'El contraste editorial: comisiones del 3.5% y capturas de WhatsApp frente a cobro directo.',
      side: 'top',
      align: 'center'
    }
  },
  {
    element: '[data-tour="site-breakdown"]',
    popover: {
      title: 'Desglose del producto',
      description:
        'El recorrido sticky explica módulos, flujo de liquidación y cómo se organiza cada cobro.',
      side: 'top',
      align: 'center'
    }
  },
  {
    element: '[data-tour="site-closing"]',
    popover: {
      title: 'Cierre',
      description:
        'CTA final a la consola. Desde ahí operas salas, splits, canales CoDi y resultados en vivo.',
      side: 'top',
      align: 'center'
    }
  },
  {
    element: '[data-tour="site-tour"]',
    popover: {
      title: 'Sigue el tour',
      description:
        'Repite este recorrido cuando quieras. En Consola (/app) y Speech (/speech) hay tours propios.',
      side: 'bottom',
      align: 'end'
    }
  }
];

const CONSOLE_STEPS: DriveStep[] = [
  {
    element: '[data-tour="dash-back"]',
    popover: {
      title: 'Inicio',
      description: 'Abajo en el nav, a la izquierda: vuelve al sitio principal sin salir del shell.',
      side: 'top',
      align: 'start'
    }
  },
  {
    element: '[data-tour="dash-modules"]',
    popover: {
      title: 'Módulos',
      description:
        'Cobros, Dividir, Canales y Resultados. Un nav limpio, sin acentos laterales ni badges de status.',
      side: 'right',
      align: 'start'
    }
  },
  {
    element: '[data-tour="dash-head"]',
    popover: {
      title: 'Header',
      description:
        'Breadcrumbs de la vista activa y el Tour. Sin indicadores de status genéricos.',
      side: 'bottom',
      align: 'start'
    }
  },
  {
    element: '[data-tour="dash-overview"]',
    popover: {
      title: 'Métrica de la vista',
      description:
        'Número clave de la vista actual y, si aplica, una sola acción primaria.',
      side: 'bottom',
      align: 'start'
    }
  },
  {
    element: '[data-tour="dash-workspace"]',
    popover: {
      title: 'Doble panel',
      description:
        'Dos superficies lado a lado sobre el humo sutil: trabajo a la izquierda, resultado a la derecha. Sin marcos anidados.',
      side: 'top',
      align: 'center'
    }
  },
  {
    element: '[data-tour="dash-rail"]',
    popover: {
      title: 'Resultado',
      description:
        'QR, Push o Link del cobro activo. Confirmación solo por webhook pey: no hay simulación local.',
      side: 'left',
      align: 'start'
    }
  },
  {
    element: '[data-tour="dash-live"]',
    popover: {
      title: 'Cobro real',
      description:
        'Este panel muestra el cobro en vivo. Si pey falla, verás el error aquí: no hay modo demo falso.',
      side: 'left',
      align: 'start'
    }
  }
];

const SPEECH_STEPS: DriveStep[] = [
  {
    element: '[data-tour="speech-head"]',
    popover: {
      title: 'Speech',
      description:
        'Guion ≤ 3 min para el jurado. Úsalo junto a la consola abierta en otra pestaña.',
      side: 'bottom',
      align: 'start'
    }
  },
  {
    element: '[data-tour="speech-actions"]',
    popover: {
      title: 'Atajos',
      description: 'Abre la consola o vuelve al inicio sin perder el hilo del pitch.',
      side: 'bottom',
      align: 'start'
    }
  },
  {
    element: '[data-tour="speech-beats"]',
    popover: {
      title: 'Bloques del pitch',
      description:
        'Apertura, problema, solución, demo en vivo y cierre. Cada bloque es un tramo oral.',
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
      description:
        'Aviso LFPDPPP: minimización de datos, sin custodia y verificación criptográfica de webhooks.',
      side: 'bottom',
      align: 'start'
    }
  },
  {
    element: '[data-tour="privacy-grid"]',
    popover: {
      title: 'Operación sin custodia',
      description:
        'Qué no se almacena, qué sí se retiene y cómo se liquida directo a cuenta vía pey.',
      side: 'top',
      align: 'center'
    }
  }
];

const STEPS_BY_SURFACE: Record<TourSurface, DriveStep[]> = {
  landing: LANDING_STEPS,
  console: CONSOLE_STEPS,
  speech: SPEECH_STEPS,
  privacy: PRIVACY_STEPS
};

function resolveSurface(pathname = window.location.pathname): TourSurface {
  if (pathname.startsWith('/app')) return 'console';
  if (pathname.startsWith('/speech')) return 'speech';
  if (pathname.startsWith('/privacy')) return 'privacy';
  return 'landing';
}

function storageKey(surface: TourSurface): string {
  return `${STORAGE_PREFIX}.${surface}`;
}

export function hasCompletedSiteTour(surface?: TourSurface): boolean {
  const key = storageKey(surface ?? resolveSurface());
  try {
    return window.localStorage.getItem(key) === 'done';
  } catch {
    return false;
  }
}

export function markSiteTourDone(surface?: TourSurface): void {
  const key = storageKey(surface ?? resolveSurface());
  try {
    window.localStorage.setItem(key, 'done');
  } catch {
    // ignore quota / private mode
  }
}

function availableSteps(steps: DriveStep[]): DriveStep[] {
  return steps.filter((step) => {
    if (!step.element || typeof step.element !== 'string') return true;
    return Boolean(document.querySelector(step.element));
  });
}

export function startSiteTour(options?: { force?: boolean; surface?: TourSurface }): void {
  if (typeof window === 'undefined') return;

  const surface = options?.surface ?? resolveSurface();
  if (!options?.force && hasCompletedSiteTour(surface)) return;

  const steps = availableSteps(STEPS_BY_SURFACE[surface]);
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
      markSiteTourDone(surface);
    }
  });

  tour.drive();
}

/** Console alias used by BackOfficeWorkbench. */
export function startConsoleTour(options?: { force?: boolean }): void {
  startSiteTour({ ...options, surface: 'console' });
}

export function hasCompletedConsoleTour(): boolean {
  return hasCompletedSiteTour('console');
}

export function markConsoleTourDone(): void {
  markSiteTourDone('console');
}
