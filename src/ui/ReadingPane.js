import gsap from 'gsap';
import { CURRICULUM } from '../data/curriculum.js';

/**
 * ReadingPane — the 2D DOM layer that fades in the exact moment the 3D card
 * eclipses the viewport. Content is swapped per module; the tier accent
 * color is piped in through CSS custom properties.
 */

function hexToRgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export class ReadingPane {
  constructor() {
    this.root = document.getElementById('readingPane');
    this.inner = this.root.querySelector('.pane-inner');
    this.els = {
      module: document.getElementById('paneModule'),
      tier: document.getElementById('paneTier'),
      title: document.getElementById('paneTitle'),
      abstract: document.getElementById('paneAbstract'),
      deepDive: document.getElementById('paneDeepDive'),
      footerIdx: document.getElementById('paneFooterIdx'),
    };
    this.tween = null;
  }

  /** Populate and fade in. Called the millisecond the card fills the frustum. */
  show(item, tierMeta) {
    const pad = (n) => String(n).padStart(2, '0');
    this.els.module.textContent = `MODULE ${pad(item.id)} / TIER ${pad(tierMeta.index)}`;
    this.els.tier.textContent = `${tierMeta.name} · ${tierMeta.level}`;
    this.els.title.textContent = item.title;
    this.els.abstract.textContent = item.shortAbstract;
    this.els.deepDive.textContent = item.deepDiveText;
    this.els.footerIdx.textContent = `${pad(item.id)} / ${pad(CURRICULUM.length)}`;

    // Tier accent → CSS variables consumed by style.css
    this.root.style.setProperty('--pane-accent', tierMeta.accent);
    this.root.style.setProperty('--pane-accent-dim', hexToRgba(tierMeta.accent, 0.35));
    this.root.style.setProperty('--pane-glow', hexToRgba(tierMeta.accent, 0.1));

    this.root.classList.add('active');
    this.root.setAttribute('aria-hidden', 'false');

    this.tween?.kill();
    this.tween = gsap
      .timeline()
      .fromTo(this.root, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power2.out' })
      .fromTo(
        this.inner,
        { y: 26, scale: 0.985 },
        { y: 0, scale: 1, duration: 0.8, ease: 'power3.out' },
        0.05,
      );
  }

  /** Fade out ahead of the reverse camera flight. Returns the tween duration. */
  hide() {
    this.root.classList.remove('active');
    this.root.setAttribute('aria-hidden', 'true');
    this.tween?.kill();
    this.tween = gsap.to(this.root, { opacity: 0, duration: 0.4, ease: 'power2.in' });
    return 0.4;
  }

  dispose() {
    this.tween?.kill();
  }
}
