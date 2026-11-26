// =============================================================================
// Things every scenery builder shares: colour lists and simple unit shapes
// (scaled and coloured when used).
// =============================================================================

import * as THREE from 'three';

export const CORALS = ['#ff6f91', '#ff9671', '#ffc75f', '#c56cf0', '#f9f871', '#ff5e78', '#7ee8c9', '#4fc3f7'];

export const CANYON = ['#c1440e', '#e07a3f', '#d9a066', '#8c3b1f', '#f2c38b', '#a8502a'];

export const STONE = ['#c9c2a8', '#b5ae94', '#a8b08e', '#d8d1b8', '#9fa58a'];

export const WOOD = ['#6b4f35', '#5a3f28', '#7a5a3a', '#4f3a26'];

// shared unit geometries
export const G = {
  ico0: new THREE.IcosahedronGeometry(1, 0),
  ico1: new THREE.IcosahedronGeometry(1, 1),
  cone5: new THREE.ConeGeometry(1, 1, 5),
  cone4: new THREE.ConeGeometry(1, 1, 4),
  cyl6: new THREE.CylinderGeometry(1, 1, 1, 6),
  cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
  cyl10: new THREE.CylinderGeometry(1, 1.08, 1, 10),
  box: new THREE.BoxGeometry(1, 1, 1),
  oct: new THREE.OctahedronGeometry(1, 0),
  sphere: new THREE.SphereGeometry(1, 8, 6),
  hemi: new THREE.SphereGeometry(1, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2),
  disc: new THREE.CircleGeometry(1, 7, 0, Math.PI),
  torus: new THREE.TorusGeometry(1, 0.35, 5, 10),
  plane: new THREE.PlaneGeometry(1, 1),
};

export interface Sway {
  obj: THREE.Object3D;
  phase: number;
  amp: number;
  speed: number;
  axis: 'x' | 'z';
}
