// =============================================================================
// MESH HELPERS: small tools shared by every part of the fish builder.
//
// Fish are "low poly": every triangle has ONE flat colour. Mesher collects
// triangles and their colours and turns them into a three.js geometry.
// =============================================================================

import * as THREE from 'three';

/** A repeatable pseudo-random number 0..1 for a 3D point (same input, same output). */
export function hash3(x: number, y: number, z: number) {
  const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return v - Math.floor(v);
}

/** A 2D point [x, y] (fins are drawn flat). */
export type V2 = [number, number];

/** Collects coloured triangles, then builds one geometry from them. */
export class Mesher {
  pos: number[] = [];
  col: number[] = [];
  tri(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, color: THREE.Color) {
    this.pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    for (let i = 0; i < 3; i++) this.col.push(color.r, color.g, color.b);
  }
  tri2(a: V2, b: V2, c: V2, z: number, color: THREE.Color) {
    this.tri(new THREE.Vector3(a[0], a[1], z), new THREE.Vector3(b[0], b[1], z), new THREE.Vector3(c[0], c[1], z), color);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return g;
  }
}


/** Give a stock geometry a flat vertex colour so it works with the shared material. */
export function paint(geo: THREE.BufferGeometry, color: THREE.Color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.getAttribute('position').count;
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.set([color.r, color.g, color.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}

// Shared materials: every fish uses the same few materials, and the colours
// come from the triangles (vertexColors), which keeps drawing fast.
export const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.55, metalness: 0.05 });
export const finMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.7, side: THREE.DoubleSide });
export const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
export const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0d0d12, roughness: 0.2 });
export const mouthMat = new THREE.MeshBasicMaterial({ color: 0x2a0c10 });
export const eyeGeo = new THREE.SphereGeometry(1, 8, 6);
export const mouthGeo = new THREE.IcosahedronGeometry(1, 1);
