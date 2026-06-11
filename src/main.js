import * as THREE from 'three';
import gsap from 'gsap';
import { Gallery, GALLERY } from './gallery/Gallery.js';
import { InertiaControls } from './controls/InertiaControls.js';
import { AudioEngine } from './audio/AudioEngine.js';
import { Particles } from './fx/Particles.js';
import { ReadingPane } from './ui/ReadingPane.js';

/**
 * GEN·AI ARCHIVE — immersive curved learning gallery.
 *
 * The camera sits near the central axis of a 270° cylindrical wall of
 * curriculum cards. Dragging rotates the cylinder (X) and climbs the tier
 * rows (Y) with Lenis-style inertia. Clicking a card flies the camera
 * straight into it until the card eclipses the frustum, at which point the
 * 2D reading pane fades in.
 */

const CAMERA_Z = -2.6; // pulled slightly back from the axis, opposite the wall
const FOV = 55;

class App {
  constructor() {
    this.mode = 'grid'; // 'grid' | 'transition' | 'focus'
    this.container = document.getElementById('gl');

    // ── Renderer / scene / camera ───────────────────────────────
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor('#040507', 1);
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#040507', 9, 17);

    this.camera = new THREE.PerspectiveCamera(
      FOV,
      window.innerWidth / window.innerHeight,
      0.05,
      60,
    );

    // ── World ───────────────────────────────────────────────────
    this.gallery = new Gallery(this.scene);
    this.particles = new Particles(this.scene);
    this.audio = new AudioEngine();
    this.readingPane = new ReadingPane();

    const bounds = this.gallery.yBounds;
    const startY = bounds.max; // begin at Tier 1 (top row)
    this.camera.position.set(0, startY, CAMERA_Z);
    this.lookTarget = new THREE.Vector3(0, startY, GALLERY.RADIUS);
    this.camera.lookAt(this.lookTarget);

    // ── Controls ────────────────────────────────────────────────
    this.controls = new InertiaControls(this.renderer.domElement, {
      minY: bounds.min,
      maxY: bounds.max,
      startY,
      onTap: (e) => this.#handleTap(e),
      onFirstInteraction: () => this.#dismissHint(),
    });

    // ── Raycasting / hover ──────────────────────────────────────
    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2(-2, -2); // offscreen until first move
    this.hoveredCard = null;
    this.focusedCard = null;
    this.savedCamera = null;
    this.transitionTl = null;

    // ── UI ──────────────────────────────────────────────────────
    this.ui = {
      soundToggle: document.getElementById('soundToggle'),
      soundState: document.querySelector('#soundToggle .chip-state'),
      backBtn: document.getElementById('backBtn'),
      hint: document.getElementById('hint'),
      tierHud: document.getElementById('tierHud'),
      hudTier: document.querySelector('#tierHud .hud-tier'),
      hudName: document.querySelector('#tierHud .hud-name'),
      hudLevel: document.querySelector('#tierHud .hud-level'),
    };
    this.currentTierIndex = 1;
    this.hintDismissed = false;
    this.#bindUI();

    // ── Cinematic intro: glide the cylinder into place ──────────
    this.controls.currentRotation = 0.9;
    this.controls.targetRotation = 0;

    // ── Lifecycle ───────────────────────────────────────────────
    this.onResize = () => this.#resize();
    this.onPointerMove = (e) => {
      this.pointerNDC.set(
        (e.clientX / window.innerWidth) * 2 - 1,
        -(e.clientY / window.innerHeight) * 2 + 1,
      );
    };
    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointermove', this.onPointerMove);

    this.clock = new THREE.Clock();
    this.renderer.setAnimationLoop(() => this.#tick());
  }

  // ════════════════════════════════════════════════════════════
  //  UI wiring
  // ════════════════════════════════════════════════════════════
  #bindUI() {
    this.ui.soundToggle.addEventListener('click', () => {
      const on = this.audio.toggle();
      this.ui.soundState.textContent = on ? '[ON]' : '[OFF]';
      this.ui.soundToggle.classList.toggle('on', on);
      this.ui.soundToggle.setAttribute('aria-pressed', String(on));
    });

    this.ui.backBtn.addEventListener('click', () => this.#exitFocus());
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.mode === 'focus') this.#exitFocus();
    });
  }

  #dismissHint() {
    if (this.hintDismissed) return;
    this.hintDismissed = true;
    this.ui.hint.classList.add('hidden');
  }

  #updateTierHud() {
    const tier = this.gallery.tierAtY(this.controls.currentY);
    if (tier.index === this.currentTierIndex) return;
    this.currentTierIndex = tier.index;
    this.ui.hudTier.textContent = `TIER 0${tier.index}`;
    this.ui.hudTier.style.color = tier.accent;
    this.ui.hudName.textContent = tier.name;
    this.ui.hudLevel.textContent = tier.level;
    gsap.fromTo(this.ui.tierHud, { opacity: 0.2 }, { opacity: 1, duration: 0.6 });
  }

  // ════════════════════════════════════════════════════════════
  //  Hover (raycast every frame in grid mode)
  // ════════════════════════════════════════════════════════════
  #updateHover() {
    if (this.controls.isDragging) return;

    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.gallery.cards, false);
    const card = hits.length ? hits[0].object : null;

    if (card !== this.hoveredCard) {
      if (this.hoveredCard) {
        gsap.to(this.hoveredCard.scale, { x: 1, y: 1, z: 1, duration: 0.45, ease: 'power2.out' });
      }
      this.hoveredCard = card;
      if (card) {
        gsap.to(card.scale, { x: 1.05, y: 1.05, z: 1.05, duration: 0.45, ease: 'power2.out' });
        this.audio.playTick();
      }
      this.renderer.domElement.classList.toggle('hovering', !!card);
    }
  }

  // ════════════════════════════════════════════════════════════
  //  Zoom-to-fill cinematic
  // ════════════════════════════════════════════════════════════
  #handleTap(e) {
    if (this.mode !== 'grid') return;
    this.pointerNDC.set(
      (e.clientX / window.innerWidth) * 2 - 1,
      -(e.clientY / window.innerHeight) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.gallery.cards, false);
    if (!hits.length) return;
    this.#focusCard(hits[0].object);
  }

  /** Distance at which the card plane exactly fills the viewport frustum. */
  #fillDistance() {
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const distH = GALLERY.CARD_H / 2 / Math.tan(vFov / 2);
    const distW = GALLERY.CARD_W / 2 / (Math.tan(vFov / 2) * this.camera.aspect);
    return Math.min(distH, distW);
  }

  #focusCard(mesh) {
    this.mode = 'transition';
    this.#dismissHint();
    this.controls.enabled = false;
    this.controls.halt();
    this.focusedCard = mesh;

    // Clear hover state
    if (this.hoveredCard) {
      gsap.to(this.hoveredCard.scale, { x: 1, y: 1, z: 1, duration: 0.3 });
      this.hoveredCard = null;
      this.renderer.domElement.classList.remove('hovering');
    }

    const { item, tierMeta } = mesh.userData;
    const worldPos = mesh.getWorldPosition(new THREE.Vector3());
    // Inward normal: from the card toward the central axis at its own height.
    const normal = new THREE.Vector3(0, worldPos.y, 0).sub(worldPos).normalize();
    // Stop slightly INSIDE the fill distance so the card overfills the frustum.
    const endPos = worldPos.clone().addScaledVector(normal, this.#fillDistance() * 0.92);

    // Save the return state for a perfect reverse flight.
    this.savedCamera = {
      position: this.camera.position.clone(),
      lookTarget: this.lookTarget.clone(),
    };

    this.ui.tierHud.classList.add('hidden');

    this.transitionTl?.kill();
    this.transitionTl = gsap
      .timeline({
        onComplete: () => {
          this.mode = 'focus';
        },
      })
      // 1 — swing the gaze to dead-center on the card
      .to(this.lookTarget, {
        x: worldPos.x,
        y: worldPos.y,
        z: worldPos.z,
        duration: 0.85,
        ease: 'power2.inOut',
      })
      // whoosh as the flight begins
      .add(() => this.audio.playWhoosh(false), 0.4)
      // 2 — fly forward along the look vector, straight into the card
      .to(
        this.camera.position,
        {
          x: endPos.x,
          y: endPos.y,
          z: endPos.z,
          duration: 1.35,
          ease: 'power3.inOut',
        },
        0.45,
      )
      // 3 — the millisecond the card eclipses the viewport: pane + ducking
      .add(() => {
        this.readingPane.show(item, tierMeta);
        this.audio.duck(true);
        this.ui.backBtn.classList.add('visible');
        this.ui.backBtn.setAttribute('aria-hidden', 'false');
      }, '>-0.12');
  }

  #exitFocus() {
    if (this.mode !== 'focus') return;
    this.mode = 'transition';

    this.ui.backBtn.classList.remove('visible');
    this.ui.backBtn.setAttribute('aria-hidden', 'true');

    const paneFade = this.readingPane.hide();
    this.audio.duck(false);
    this.audio.playWhoosh(true);

    const { position, lookTarget } = this.savedCamera;

    this.transitionTl?.kill();
    this.transitionTl = gsap
      .timeline({
        delay: paneFade * 0.5,
        onComplete: () => {
          this.mode = 'grid';
          this.controls.enabled = true;
          this.focusedCard = null;
          this.ui.tierHud.classList.remove('hidden');
        },
      })
      // Pull the camera back out along the same vector…
      .to(this.camera.position, {
        x: position.x,
        y: position.y,
        z: position.z,
        duration: 1.3,
        ease: 'power3.inOut',
      })
      // …and swing the gaze back to the wall.
      .to(
        this.lookTarget,
        {
          x: lookTarget.x,
          y: lookTarget.y,
          z: lookTarget.z,
          duration: 0.9,
          ease: 'power2.inOut',
        },
        0.45,
      );
  }

  // ════════════════════════════════════════════════════════════
  //  Frame loop
  // ════════════════════════════════════════════════════════════
  #tick() {
    const dt = Math.min(this.clock.getDelta(), 0.05);

    if (this.mode === 'grid') {
      this.controls.update(dt);
      this.gallery.group.rotation.y = this.controls.currentRotation;
      this.camera.position.y = this.controls.currentY;
      this.lookTarget.set(0, this.controls.currentY, GALLERY.RADIUS);
      this.#updateHover();
      this.#updateTierHud();
    }

    this.camera.lookAt(this.lookTarget);
    this.particles.update(dt);
    this.renderer.render(this.scene, this.camera);
  }

  #resize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }

  /** Full teardown — textures, geometries, audio nodes, listeners. */
  dispose() {
    this.renderer.setAnimationLoop(null);
    this.transitionTl?.kill();
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointerMove);
    this.controls.dispose();
    this.gallery.dispose();
    this.particles.dispose();
    this.audio.dispose();
    this.readingPane.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

const app = new App();
if (import.meta.env.DEV) window.__app = app;

// Vite HMR: tear the old world down completely before the module reloads.
if (import.meta.hot) {
  import.meta.hot.dispose(() => app.dispose());
}
