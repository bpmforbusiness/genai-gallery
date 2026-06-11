import gsap from 'gsap';

/**
 * InertiaControls — Lenis-style drag-to-pan with momentum.
 *
 * Horizontal drag rotates the gallery cylinder around the Y axis.
 * Vertical drag moves the camera through the difficulty tiers, hard-clamped
 * at the top and bottom rows.
 *
 * The pointer writes to TARGET values; every frame the CURRENT values lerp
 * toward the targets, producing the signature buttery glide. On pointerup,
 * the tracked pointer velocity is projected forward and tweened with a GSAP
 * power3 decay so the gallery coasts to a stop.
 */

const ROT_PER_PX = 0.0028; // radians of cylinder rotation per pixel dragged
const Y_PER_PX = 0.014; // world units of camera height per pixel dragged
const LERP = 0.085; // per-frame smoothing factor (normalized to 60fps)
const THROW_ROT = 160; // momentum multipliers (velocity → projected travel)
const THROW_Y = 600;
const TAP_DIST = 7; // px — under this, a pointerup counts as a click
const TAP_TIME = 280; // ms

export class InertiaControls {
  /**
   * @param {HTMLElement} domElement  the WebGL canvas
   * @param {{ minY: number, maxY: number, startY: number,
   *           onTap: (e: PointerEvent) => void,
   *           onFirstInteraction: () => void }} opts
   */
  constructor(domElement, opts) {
    this.dom = domElement;
    this.opts = opts;
    this.enabled = true;

    // Target values (written by input) and current values (lerped, read by render loop)
    this.targetRotation = 0;
    this.currentRotation = 0;
    this.targetY = opts.startY;
    this.currentY = opts.startY;

    this.minY = opts.minY;
    this.maxY = opts.maxY;

    // Drag state
    this.isDragging = false;
    this.pointerId = null;
    this.last = { x: 0, y: 0, t: 0 };
    this.start = { x: 0, y: 0, t: 0 };
    this.velocity = { x: 0, y: 0 }; // px per ms, smoothed
    this.momentumTween = null;
    this.interacted = false;

    this.#bind();
  }

  #bind() {
    this.onDown = (e) => this.#pointerDown(e);
    this.onMove = (e) => this.#pointerMove(e);
    this.onUp = (e) => this.#pointerUp(e);

    this.dom.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
  }

  #pointerDown(e) {
    if (!this.enabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    this.isDragging = true;
    this.pointerId = e.pointerId;
    try {
      this.dom.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic or already-lost pointer — capture is best-effort */
    }
    this.dom.classList.add('dragging');

    const now = performance.now();
    this.start = { x: e.clientX, y: e.clientY, t: now };
    this.last = { x: e.clientX, y: e.clientY, t: now };
    this.velocity = { x: 0, y: 0 };

    // Grabbing the wall kills any in-flight momentum.
    this.momentumTween?.kill();
    this.momentumTween = null;
  }

  #pointerMove(e) {
    if (!this.isDragging || e.pointerId !== this.pointerId || !this.enabled) return;

    const now = performance.now();
    const dx = e.clientX - this.last.x;
    const dy = e.clientY - this.last.y;
    const dt = Math.max(now - this.last.t, 1);

    // Grab metaphor: content follows the finger.
    this.targetRotation -= dx * ROT_PER_PX;
    this.targetY = this.#clampY(this.targetY + dy * Y_PER_PX);

    // Exponentially-smoothed velocity (px/ms) for the release throw.
    const blend = 0.25;
    this.velocity.x = this.velocity.x * (1 - blend) + (dx / dt) * blend;
    this.velocity.y = this.velocity.y * (1 - blend) + (dy / dt) * blend;

    this.last = { x: e.clientX, y: e.clientY, t: now };

    if (!this.interacted) {
      const travelled = Math.hypot(e.clientX - this.start.x, e.clientY - this.start.y);
      if (travelled > TAP_DIST) {
        this.interacted = true;
        this.opts.onFirstInteraction?.();
      }
    }
  }

  #pointerUp(e) {
    if (!this.isDragging || e.pointerId !== this.pointerId) return;
    this.isDragging = false;
    this.pointerId = null;
    this.dom.classList.remove('dragging');
    try {
      this.dom.releasePointerCapture(e.pointerId);
    } catch {
      /* capture may never have been established */
    }

    if (!this.enabled) return;

    const elapsed = performance.now() - this.start.t;
    const travelled = Math.hypot(e.clientX - this.start.x, e.clientY - this.start.y);

    // Tap → delegate to raycaster for card selection.
    if (travelled < TAP_DIST && elapsed < TAP_TIME) {
      this.opts.onTap?.(e);
      return;
    }

    // ── Inertial decay: project the release velocity forward and let GSAP
    // ease the TARGETS out; the per-frame lerp turns that into a glide.
    const throwRot = -this.velocity.x * ROT_PER_PX * THROW_ROT;
    const throwY = this.velocity.y * Y_PER_PX * THROW_Y * 0.06;

    if (Math.abs(throwRot) > 0.0005 || Math.abs(throwY) > 0.005) {
      const proxy = {
        rot: this.targetRotation,
        y: this.targetY,
      };
      const endRot = this.targetRotation + throwRot;
      const endY = this.#clampY(this.targetY + throwY);
      this.momentumTween = gsap.to(proxy, {
        rot: endRot,
        y: endY,
        duration: 1.6,
        ease: 'power3.out',
        onUpdate: () => {
          this.targetRotation = proxy.rot;
          this.targetY = this.#clampY(proxy.y);
        },
      });
    }
  }

  #clampY(y) {
    return Math.min(Math.max(y, this.minY), this.maxY);
  }

  /** Frame tick — lerp currents toward targets (frame-rate independent). */
  update(dt) {
    const k = 1 - Math.pow(1 - LERP, dt * 60);
    this.currentRotation += (this.targetRotation - this.currentRotation) * k;
    this.currentY += (this.targetY - this.currentY) * k;
  }

  /** Hard-freeze all motion (used when entering the zoom transition). */
  halt() {
    this.momentumTween?.kill();
    this.momentumTween = null;
    this.targetRotation = this.currentRotation;
    this.targetY = this.currentY;
    this.isDragging = false;
    this.dom.classList.remove('dragging');
  }

  dispose() {
    this.momentumTween?.kill();
    this.dom.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
  }
}
