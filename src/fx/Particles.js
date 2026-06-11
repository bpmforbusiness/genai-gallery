import * as THREE from 'three';

/**
 * Particles — a slow, swirling dust field suspended inside the cylindrical
 * space. THREE.Points with additive blending; the whole field rotates
 * gently while individual particles drift vertically on offset sine phases.
 */

const COUNT = 700;
const INNER_R = 1.5;
const OUTER_R = 7.6;
const Y_MIN = -11;
const Y_MAX = 8;

export class Particles {
  /** @param {THREE.Scene} scene */
  constructor(scene) {
    this.scene = scene;

    const positions = new Float32Array(COUNT * 3);
    this.basePositions = new Float32Array(COUNT * 3);
    this.phases = new Float32Array(COUNT);

    for (let i = 0; i < COUNT; i++) {
      const angle = Math.random() * Math.PI * 2;
      // sqrt-distributed radius for even areal density
      const r = Math.sqrt(
        Math.random() * (OUTER_R * OUTER_R - INNER_R * INNER_R) + INNER_R * INNER_R,
      );
      const i3 = i * 3;
      positions[i3] = Math.sin(angle) * r;
      positions[i3 + 1] = Y_MIN + Math.random() * (Y_MAX - Y_MIN);
      positions[i3 + 2] = Math.cos(angle) * r;
      this.basePositions[i3] = positions[i3];
      this.basePositions[i3 + 1] = positions[i3 + 1];
      this.basePositions[i3 + 2] = positions[i3 + 2];
      this.phases[i] = Math.random() * Math.PI * 2;
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    this.material = new THREE.PointsMaterial({
      color: new THREE.Color('#5fa8c8'),
      size: 0.035,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.name = 'dust-field';
    scene.add(this.points);

    this.elapsed = 0;
  }

  update(dt) {
    this.elapsed += dt;
    // Whole-field swirl around the central axis.
    this.points.rotation.y += dt * 0.022;

    // Gentle vertical bobbing per particle (cheap CPU pass, 700 points).
    const pos = this.geometry.attributes.position;
    for (let i = 0; i < COUNT; i++) {
      const i3 = i * 3;
      pos.array[i3 + 1] =
        this.basePositions[i3 + 1] + Math.sin(this.elapsed * 0.25 + this.phases[i]) * 0.35;
    }
    pos.needsUpdate = true;
  }

  dispose() {
    this.scene.remove(this.points);
    this.geometry.dispose();
    this.material.dispose();
  }
}
