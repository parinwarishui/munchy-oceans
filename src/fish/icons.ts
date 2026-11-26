// =============================================================================
// FISH ICONS: renders small side-view pictures of fish for the menus and HUD.
// =============================================================================

import * as THREE from 'three';
import type { Look } from './types';
import { fishTemplate } from './model';

/** Render side-view PNG icons of fish looks (for the HUD growth bar and menus). */
export interface FishIcon {
  url: string;
  span: number; // world width covered by the image at root scale 1 (for true-to-scale display)
}

export function renderIcons(entries: { key: string; look: Look }[], w = 128, h = 80): Map<string, FishIcon> {
  const out = new Map<string, FishIcon>();
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(2, 4, 5);
  scene.add(sun);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  cam.position.set(0, 0, 8);

  const box = new THREE.Box3();
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  for (const { key, look } of entries) {
    if (out.has(key)) continue;
    const fish = fishTemplate(key, look).clone(true);
    fish.rotation.y = -0.35;
    scene.add(fish);
    fish.updateMatrixWorld(true);
    box.setFromObject(fish).getSize(size);
    box.getCenter(center);
    const aspect = w / h;
    const half = Math.max(size.x / 2, (size.y / 2) * aspect) * 1.08;
    cam.left = center.x - half;
    cam.right = center.x + half;
    cam.top = center.y + half / aspect;
    cam.bottom = center.y - half / aspect;
    cam.updateProjectionMatrix();
    renderer.render(scene, cam);
    out.set(key, { url: renderer.domElement.toDataURL('image/png'), span: half * 2 });
    scene.remove(fish);
  }
  renderer.dispose();
  renderer.forceContextLoss();
  return out;
}
