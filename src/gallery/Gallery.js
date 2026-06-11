import * as THREE from 'three';
import { CURRICULUM, TIERS, TIER_BY_INDEX } from '../data/curriculum.js';
import { createCardTexture } from './CardFactory.js';

/**
 * Gallery — lays the 30-module curriculum out on the interior wall of a
 * cylinder using precise cylindrical coordinates, wrapping a 270° arc.
 *
 *   theta = (column_index / total_columns) * Math.PI * 1.5
 *   x     = radius * Math.sin(theta)
 *   z     = radius * Math.cos(theta)
 *   y     = row_height * (row_index - total_rows / 2)
 *
 * Every card is forced to face inward toward the central axis via
 * mesh.lookAt(0, mesh.position.y, 0).
 */

export const GALLERY = {
  RADIUS: 8.5,
  TOTAL_ROWS: 5,
  TOTAL_COLS: 6,
  ROW_HEIGHT: 3.4,
  ARC: Math.PI * 1.5, // 270 degrees
  CARD_W: 4.2,
  CARD_H: 2.6,
};

export class Gallery {
  /** @param {THREE.Scene} scene */
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'gallery-cylinder';
    this.cards = []; // raycast targets
    this.disposables = []; // textures / geometries / materials / canvases

    // One shared plane geometry for every card.
    this.cardGeometry = new THREE.PlaneGeometry(GALLERY.CARD_W, GALLERY.CARD_H);
    this.disposables.push(this.cardGeometry);

    this.#build();
    scene.add(this.group);
  }

  #build() {
    const { RADIUS, TOTAL_ROWS, TOTAL_COLS, ROW_HEIGHT, ARC } = GALLERY;

    for (const item of CURRICULUM) {
      const tierMeta = TIER_BY_INDEX[item.tier];

      // Tier 1 occupies the TOP row; descending the cylinder advances
      // difficulty (drag up to scroll down into harder tiers).
      const rowIndex = TOTAL_ROWS - item.tier; // tier 1 → row 4 (top)
      const colIndex = (item.id - 1) % TOTAL_COLS;

      // ── Precise cylindrical coordinates (spec formula)
      const theta = (colIndex / TOTAL_COLS) * ARC;
      const x = RADIUS * Math.sin(theta);
      const z = RADIUS * Math.cos(theta);
      const y = ROW_HEIGHT * (rowIndex - TOTAL_ROWS / 2);

      const { texture, canvas } = createCardTexture(item, tierMeta);
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        side: THREE.FrontSide,
        transparent: true,
        opacity: 1,
      });

      const mesh = new THREE.Mesh(this.cardGeometry, material);
      mesh.position.set(x, y, z);
      // Force the card to face inward toward the central axis.
      mesh.lookAt(0, mesh.position.y, 0);

      mesh.userData = { item, tierMeta, theta, rowIndex, colIndex };
      mesh.name = `card-${item.id}`;

      this.group.add(mesh);
      this.cards.push(mesh);
      this.disposables.push(texture, material, canvas);
    }
  }

  /** Vertical world-space center of a given tier's row. */
  rowYForTier(tierIndex) {
    const rowIndex = GALLERY.TOTAL_ROWS - tierIndex;
    return GALLERY.ROW_HEIGHT * (rowIndex - GALLERY.TOTAL_ROWS / 2);
  }

  /** Camera Y travel limits across the tier rows. */
  get yBounds() {
    return {
      min: this.rowYForTier(TIERS.length), // bottom row (tier 5)
      max: this.rowYForTier(1), // top row (tier 1)
    };
  }

  /** Tier metadata nearest to a given camera height (for the HUD). */
  tierAtY(y) {
    let best = TIERS[0];
    let bestDist = Infinity;
    for (const tier of TIERS) {
      const d = Math.abs(this.rowYForTier(tier.index) - y);
      if (d < bestDist) {
        bestDist = d;
        best = tier;
      }
    }
    return best;
  }

  dispose() {
    this.scene.remove(this.group);
    for (const d of this.disposables) {
      if (d instanceof HTMLCanvasElement) {
        d.width = d.height = 0; // release canvas backing store
      } else {
        d.dispose?.();
      }
    }
    this.disposables.length = 0;
    this.cards.length = 0;
  }
}
