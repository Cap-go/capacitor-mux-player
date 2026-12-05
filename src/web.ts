import { WebPlugin } from '@capacitor/core';
import type { PluginListenerHandle } from '@capacitor/core';
import '@mux/mux-player';

import type { MuxPlayOptions, MuxPlayerEvents, MuxPlayerPlugin } from './definitions';

type MuxPlayerElement = HTMLElement & {
  playbackId?: string;
  playbackToken?: string;
  drmToken?: string;
  currentTime?: number;
  muted?: boolean;
  loop?: boolean;
  pause?: () => void;
  play?: () => Promise<void>;
};

// Strong ease-out: fast start, gentle settle. Used for both enter and exit (never ease-in on UI).
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
const STYLE_ID = 'capgo-mux-player-styles';

const OVERLAY_CSS = `
.capgo-mux-overlay {
  position: fixed;
  inset: 0;
  height: 100vh;
  height: 100dvh;
  z-index: 2147483647;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  padding: calc(env(safe-area-inset-top, 0px) + 68px) max(16px, env(safe-area-inset-right, 0px))
    max(16px, env(safe-area-inset-bottom, 0px)) max(16px, env(safe-area-inset-left, 0px));
  background: rgba(0, 0, 0, 0.85);
  overscroll-behavior: contain;
  -webkit-tap-highlight-color: transparent;
}
.capgo-mux-overlay .capgo-mux-player {
  display: block;
  width: 100%;
  height: 100%;
  max-width: 1280px;
  max-height: 720px;
}
.capgo-mux-overlay .capgo-mux-close {
  all: unset;
  position: absolute;
  top: calc(env(safe-area-inset-top, 0px) + 12px);
  right: max(12px, env(safe-area-inset-right, 0px));
  z-index: 1;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  color: #fff;
  background: rgba(255, 255, 255, 0.14);
  cursor: pointer;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
  transition:
    transform 140ms ${EASE_OUT},
    background-color 140ms ${EASE_OUT};
}
@media (hover: hover) and (pointer: fine) {
  .capgo-mux-overlay .capgo-mux-close:hover {
    background: rgba(255, 255, 255, 0.24);
  }
}
.capgo-mux-overlay .capgo-mux-close:active {
  transform: scale(0.94);
  background: rgba(255, 255, 255, 0.3);
}
.capgo-mux-overlay .capgo-mux-close:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .capgo-mux-overlay .capgo-mux-close {
    transition: background-color 100ms ease-out;
  }
  .capgo-mux-overlay .capgo-mux-close:active {
    transform: none;
  }
}
`;

function injectOverlayStyles(): void {
  if (document.getElementById(STYLE_ID)) {
    return;
  }
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = OVERLAY_CSS;
  document.head.appendChild(style);
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface SavedInlineStyle {
  property: string;
  value: string;
  priority: string;
}

/** Snapshot inline longhands (value + priority) so they can be restored exactly, even if only one was set. */
function saveInlineStyles(element: HTMLElement, properties: string[]): SavedInlineStyle[] {
  return properties.map((property) => ({
    property,
    value: element.style.getPropertyValue(property),
    priority: element.style.getPropertyPriority(property),
  }));
}

function restoreInlineStyles(element: HTMLElement, saved: SavedInlineStyle[]): void {
  for (const { property, value, priority } of saved) {
    if (value) {
      element.style.setProperty(property, value, priority);
    } else {
      element.style.removeProperty(property);
    }
  }
}

const FOCUSABLE_SELECTOR =
  'a[href], button, input, select, textarea, [tabindex], [contenteditable=""], [contenteditable="true"]';

function isFocusable(element: HTMLElement): boolean {
  if (!element.matches(FOCUSABLE_SELECTOR) || element.tabIndex < 0) {
    return false;
  }
  if ((element as HTMLButtonElement).disabled || element.closest('[inert]')) {
    return false;
  }
  if (typeof element.checkVisibility === 'function') {
    return element.checkVisibility({ visibilityProperty: true });
  }
  return element.getClientRects().length > 0;
}

/** Focusable elements in document order, descending into open shadow roots (mux-player's controls). */
function getFocusableElements(root: Element | ShadowRoot): HTMLElement[] {
  const result: HTMLElement[] = [];
  for (const child of Array.from(root.children)) {
    if (child instanceof HTMLElement && isFocusable(child)) {
      result.push(child);
    }
    if (child.shadowRoot) {
      result.push(...getFocusableElements(child.shadowRoot));
    }
    result.push(...getFocusableElements(child));
  }
  return result;
}

function getDeepActiveElement(): Element | null {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active;
}

export class MuxPlayerWeb extends WebPlugin implements MuxPlayerPlugin {
  private container?: HTMLDivElement;
  private player?: MuxPlayerElement;
  private closeButton?: HTMLButtonElement;
  private lastPlayerName?: string;
  private previousFocus?: HTMLElement;
  private previousRootOverflow?: SavedInlineStyle[];
  private overlayCloseHandler = () => this.dismiss();

  constructor() {
    super();
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleFocusIn = this.handleFocusIn.bind(this);
  }

  addListener<E extends keyof MuxPlayerEvents>(
    eventName: E,
    listenerFunc: (event: MuxPlayerEvents[E]) => void,
  ): Promise<PluginListenerHandle> & PluginListenerHandle {
    return super.addListener(eventName, listenerFunc) as unknown as Promise<PluginListenerHandle> &
      PluginListenerHandle;
  }

  async play(options: MuxPlayOptions): Promise<void> {
    const resolved = { autoPlay: true, muted: false, ...options };

    this.ensureOverlay(resolved.title);

    const player = this.player!;

    player.setAttribute('playback-id', resolved.playbackId);

    if (resolved.playbackToken) {
      player.setAttribute('playback-token', resolved.playbackToken);
    } else {
      player.removeAttribute('playback-token');
    }

    if (resolved.drmToken) {
      player.setAttribute('drm-token', resolved.drmToken);
    } else {
      player.removeAttribute('drm-token');
    }

    if (resolved.customDomain) {
      player.setAttribute('custom-domain', resolved.customDomain);
    } else {
      player.removeAttribute('custom-domain');
    }

    if (resolved.playerName) {
      player.setAttribute('player-name', resolved.playerName);
    } else {
      player.removeAttribute('player-name');
    }

    this.lastPlayerName = resolved.playerName;

    if (resolved.poster) {
      player.setAttribute('poster', resolved.poster);
    } else {
      player.removeAttribute('poster');
    }

    if (resolved.title) {
      player.setAttribute('metadata-video-title', resolved.title);
    } else {
      player.removeAttribute('metadata-video-title');
    }

    if (resolved.subtitle) {
      player.setAttribute('metadata-viewer-user-id', resolved.subtitle);
    } else {
      player.removeAttribute('metadata-viewer-user-id');
    }

    player.muted = !!resolved.muted;
    player.loop = false;

    if (typeof resolved.startTime === 'number' && resolved.startTime >= 0) {
      player.currentTime = resolved.startTime;
    }

    if (resolved.autoPlay) {
      try {
        await player.play?.();
      } catch (error) {
        this.notifyListeners('error', {
          message: error instanceof Error ? error.message : 'Failed to autoplay',
        });
      }
    }
  }

  async dismiss(): Promise<void> {
    const container = this.container;
    if (!container) {
      return;
    }

    const player = this.player;
    if (player?.pause) {
      player.pause();
    }

    window.removeEventListener('keydown', this.handleKeyDown);
    document.removeEventListener('focusin', this.handleFocusIn);
    this.closeButton?.removeEventListener('click', this.overlayCloseHandler);

    if (this.previousRootOverflow) {
      restoreInlineStyles(document.documentElement, this.previousRootOverflow);
      this.previousRootOverflow = undefined;
    }

    this.container = undefined;
    this.player = undefined;
    this.closeButton = undefined;

    this.animateOut(container, player);

    const previousFocus = this.previousFocus;
    this.previousFocus = undefined;
    if (previousFocus?.isConnected) {
      previousFocus.focus({ preventScroll: true });
    }

    this.notifyListeners('playerDismissed', undefined);
  }

  async isActive(): Promise<{ active: boolean }> {
    return { active: !!this.container };
  }

  async removeAllListeners(): Promise<void> {
    await super.removeAllListeners();
  }

  private ensureOverlay(title?: string): void {
    if (this.container && this.player) {
      this.container.setAttribute('aria-label', title || 'Video player');
      return;
    }

    injectOverlayStyles();

    // Deep active element so a trigger inside an open shadow root gets focus back on dismiss.
    const activeElement = getDeepActiveElement();
    this.previousFocus =
      activeElement instanceof HTMLElement && activeElement !== document.body ? activeElement : undefined;

    const container = document.createElement('div');
    container.className = 'capgo-mux-overlay';
    container.setAttribute('role', 'dialog');
    container.setAttribute('aria-modal', 'true');
    container.setAttribute('aria-label', title || 'Video player');

    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'capgo-mux-close';
    closeButton.setAttribute('aria-label', 'Close video');
    closeButton.innerHTML =
      '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" fill="none"/>' +
      '</svg>';
    closeButton.addEventListener('click', this.overlayCloseHandler);

    const player = document.createElement('mux-player') as MuxPlayerElement;
    player.className = 'capgo-mux-player';

    this.attachPlayerEvents(player);

    // Close button first so Tab order is: close -> player controls -> (trapped back to close).
    container.appendChild(closeButton);
    container.appendChild(player);

    document.body.appendChild(container);

    this.previousRootOverflow = saveInlineStyles(document.documentElement, ['overflow-x', 'overflow-y']);
    document.documentElement.style.setProperty('overflow-x', 'hidden', 'important');
    document.documentElement.style.setProperty('overflow-y', 'hidden', 'important');

    this.container = container;
    this.player = player;
    this.closeButton = closeButton;

    window.addEventListener('keydown', this.handleKeyDown);
    document.addEventListener('focusin', this.handleFocusIn);

    closeButton.focus({ preventScroll: true });
    this.animateIn(container, player);
  }

  private animateIn(container: HTMLElement, player: HTMLElement): void {
    if (typeof container.animate !== 'function') {
      return;
    }
    if (prefersReducedMotion()) {
      container.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' });
      return;
    }
    container.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: EASE_OUT });
    player.animate([{ transform: 'translateY(12px) scale(0.96)' }, { transform: 'none' }], {
      duration: 320,
      easing: EASE_OUT,
    });
  }

  private animateOut(container: HTMLElement, player?: HTMLElement): void {
    // Make the leaving overlay inert immediately so it never blocks the page underneath.
    // `inert` also removes its controls from the tab order and the accessibility tree during the fade.
    container.inert = true;
    container.style.pointerEvents = 'none';

    if (typeof container.animate !== 'function') {
      container.remove();
      return;
    }
    const reduced = prefersReducedMotion();
    const fade = container.animate([{ opacity: getComputedStyle(container).opacity }, { opacity: 0 }], {
      duration: reduced ? 100 : 160,
      easing: EASE_OUT,
      fill: 'forwards',
    });
    if (!reduced && player && typeof player.animate === 'function') {
      player.animate([{ transform: 'none' }, { transform: 'scale(0.98)' }], {
        duration: 160,
        easing: EASE_OUT,
        fill: 'forwards',
      });
    }
    const remove = () => container.remove();
    fade.finished.then(remove, remove);
  }

  private handleKeyDown(event: KeyboardEvent) {
    if (event.defaultPrevented) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      this.dismiss();
      return;
    }
    if (event.key === 'Tab' && this.container) {
      this.wrapTabFocus(event, this.container);
    }
  }

  /** Keep Tab / Shift+Tab cycling inside the dialog, including the player's shadow-DOM controls. */
  private wrapTabFocus(event: KeyboardEvent, container: HTMLElement) {
    const focusables = getFocusableElements(container);
    if (focusables.length === 0) {
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = getDeepActiveElement();
    const inside = !!active && focusables.includes(active as HTMLElement);

    if (event.shiftKey && (active === first || !inside)) {
      event.preventDefault();
      last.focus({ preventScroll: true });
    } else if (!event.shiftKey && (active === last || !inside)) {
      event.preventDefault();
      first.focus({ preventScroll: true });
    }
  }

  private handleFocusIn(event: FocusEvent) {
    const container = this.container;
    if (!container || !this.closeButton) {
      return;
    }
    const target = event.target as Node | null;
    if (target && !container.contains(target)) {
      this.closeButton.focus({ preventScroll: true });
    }
  }

  private attachPlayerEvents(player: HTMLElement) {
    player.addEventListener('loadedmetadata', () => {
      this.notifyListeners('ready', { playerName: this.lastPlayerName });
    });

    player.addEventListener('play', () => {
      this.notifyListeners('play', undefined);
    });

    player.addEventListener('pause', () => {
      this.notifyListeners('pause', undefined);
    });

    player.addEventListener('ended', () => {
      this.notifyListeners('ended', undefined);
    });

    player.addEventListener('error', (event) => {
      const mediaError = (event as ErrorEvent).error as MediaError | undefined;
      const message = mediaError?.message ?? 'Mux player encountered an error.';
      this.notifyListeners('error', { message });
    });
  }

  async getPluginVersion(): Promise<{ version: string }> {
    return { version: 'web' };
  }
}
