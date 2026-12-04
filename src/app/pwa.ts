/* Application installable : plein écran, les deux orientations, hors ligne (service worker). */

export const isStandalone = (): boolean =>
  matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

export const isTouch = (): boolean => matchMedia('(pointer: coarse)').matches;

/** Boutons de jeu à l'écran : affichés par défaut, masquables pour jouer au clavier ou à la manette. */
export type PadMode = 'on' | 'off';
const PAD_KEY = 'boum-friends:pad';

export function padMode(): PadMode {
  try {
    return localStorage.getItem(PAD_KEY) === 'off' ? 'off' : 'on';
  } catch {
    return 'on';
  }
}

export function setPadMode(m: PadMode): void {
  try {
    localStorage.setItem(PAD_KEY, m);
  } catch {
    /* stockage indisponible : le choix vaut pour cette session */
  }
}

type FsElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };
type FsDocument = Document & {
  webkitFullscreenElement?: Element;
  webkitExitFullscreen?: () => Promise<void>;
};

export const isFullscreen = (): boolean =>
  !!(document.fullscreenElement ?? (document as FsDocument).webkitFullscreenElement);

export async function enterFullscreen(): Promise<void> {
  const el = document.documentElement as FsElement;
  try {
    if (!isFullscreen() && !isStandalone()) {
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
      else await el.webkitRequestFullscreen?.();
    }
  } catch {
    /* refusé (iPhone, iframe) : le jeu reste jouable */
  }
}

export async function toggleFullscreen(): Promise<void> {
  if (isFullscreen()) {
    const d = document as FsDocument;
    await (d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen?.())?.catch(() => {});
  } else await enterFullscreen();
}

export function setupPwa(): void {
  if ('serviceWorker' in navigator && import.meta.env.PROD)
    addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => {}));
  const vh = () => document.documentElement.style.setProperty('--vh', `${innerHeight}px`);
  vh();
  addEventListener('resize', vh);
}

/** Marge du haut (encoche) lue depuis le CSS. */
export function safeTop(): number {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--safe-top');
  return parseFloat(v) || 0;
}
