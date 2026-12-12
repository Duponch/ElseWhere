/** Transient GPU-composited cinema letterbox bars & discreet skip affordance for the intro.
 * Mounted ONLY while the intro is running; dispose() removes every DOM node and event listener
 * so zero residual cost remains once gameplay starts. */
export class IntroCinemaOverlay {
  private readonly root: HTMLDivElement;
  private readonly topBar: HTMLDivElement;
  private readonly bottomBar: HTMLDivElement;
  private readonly skipButton: HTMLButtonElement;
  private readonly fadeLayer: HTMLDivElement;
  private readonly controller = new AbortController();
  private lastAmount = -1;
  private lastFade = -1;
  private skipShown = false;
  private disposed = false;

  constructor(host: HTMLElement, onSkip: () => void) {
    const doc = host.ownerDocument;
    const root = doc.createElement('div');
    root.className = 'intro-cinema-overlay';
    root.setAttribute('aria-label', 'Cinématique d’introduction');
    root.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:10020', 'pointer-events:none',
      'overflow:hidden', 'user-select:none',
    ].join(';');

    // Classic 2.39:1 anamorphic cinema framing (~11.5% bar height on 16:9, capped cleanly on ultrawide).
    const barCss = (edge: 'top' | 'bottom') => [
      'position:absolute', 'left:0', 'right:0', `${edge}:0`,
      'height:clamp(42px, 11.5vh, 136px)',
      'background:#0b0a0c',
      `transform-origin:${edge} center`,
      'transform:scaleY(1)',
      'will-change:transform',
      edge === 'top'
        ? 'border-bottom:1px solid rgba(255,244,226,0.06)'
        : 'border-top:1px solid rgba(255,244,226,0.06)',
    ].join(';');

    // Full-screen black for the opening fade and the dip between the two acts
    // (compositor opacity only; starts opaque so the first frame never flashes).
    const fadeLayer = doc.createElement('div');
    fadeLayer.className = 'intro-cinema-fade';
    fadeLayer.style.cssText = ['position:absolute', 'inset:0', 'background:#050406', 'opacity:1', 'will-change:opacity'].join(';');

    const topBar = doc.createElement('div');
    topBar.className = 'intro-cinema-bar intro-cinema-bar-top';
    topBar.style.cssText = barCss('top');

    const bottomBar = doc.createElement('div');
    bottomBar.className = 'intro-cinema-bar intro-cinema-bar-bottom';
    bottomBar.style.cssText = barCss('bottom');

    const skip = doc.createElement('button');
    skip.type = 'button';
    skip.className = 'intro-cinema-skip';
    skip.textContent = 'Passer · Échap';
    skip.style.cssText = [
      'position:absolute', 'right:26px', 'bottom:clamp(10px, 3.6vh, 42px)',
      'pointer-events:auto', 'cursor:pointer',
      'padding:6px 14px', 'border-radius:999px',
      'border:1px solid rgba(242,232,213,0.22)',
      'background:rgba(24,21,25,0.58)',
      'color:rgba(242,232,213,0.78)',
      'font-family:inherit', 'font-size:12px', 'letter-spacing:0.06em',
      'opacity:0', 'transition:opacity 420ms ease, background 180ms ease, color 180ms ease',
    ].join(';');

    skip.addEventListener('click', (event) => {
      event.stopPropagation();
      if (!this.disposed) onSkip();
    }, { signal: this.controller.signal });
    skip.addEventListener('pointerenter', () => {
      skip.style.background = 'rgba(42,36,40,0.85)';
      skip.style.color = 'rgba(255,248,236,0.96)';
    }, { signal: this.controller.signal });
    skip.addEventListener('pointerleave', () => {
      skip.style.background = 'rgba(24,21,25,0.58)';
      skip.style.color = 'rgba(242,232,213,0.78)';
    }, { signal: this.controller.signal });

    // Allow Escape / Space to skip smoothly while swallowing gameplay hotkeys during the intro.
    doc.defaultView?.addEventListener('keydown', (event) => {
      if (this.disposed) return;
      if (event.code === 'Escape' || event.code === 'Space') {
        event.preventDefault();
        event.stopImmediatePropagation();
        onSkip();
      }
    }, { capture: true, signal: this.controller.signal });

    root.append(fadeLayer, topBar, bottomBar, skip);
    host.append(root);
    this.root = root;
    this.topBar = topBar;
    this.bottomBar = bottomBar;
    this.skipButton = skip;
    this.fadeLayer = fadeLayer;
  }

  /** Update cinema letterbox bar openness (1 = full bars, 0 = fully retracted) and skip hint visibility. */
  update(barAmount: number, elapsedSeconds: number, fade = 0): void {
    if (this.disposed) return;
    const black = Math.max(0, Math.min(1, fade));
    if (Math.abs(black - this.lastFade) > 0.002 || (black === 0 && this.lastFade !== 0)) {
      this.lastFade = black;
      this.fadeLayer.style.opacity = black.toFixed(3);
      this.fadeLayer.style.visibility = black > 0 ? 'visible' : 'hidden';
    }
    const clamped = Math.max(0, Math.min(1, barAmount));
    if (Math.abs(clamped - this.lastAmount) > 0.0005) {
      this.lastAmount = clamped;
      const transform = `scaleY(${clamped.toFixed(4)})`;
      this.topBar.style.transform = transform;
      this.bottomBar.style.transform = transform;
    }
    const wantSkip = elapsedSeconds >= 1.1 && clamped > 0.65;
    if (wantSkip !== this.skipShown) {
      this.skipShown = wantSkip;
      this.skipButton.style.opacity = wantSkip ? '1' : '0';
      this.skipButton.style.pointerEvents = wantSkip ? 'auto' : 'none';
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.controller.abort();
    this.root.remove();
  }
}
