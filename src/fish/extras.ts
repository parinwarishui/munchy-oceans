// =============================================================================
// HEAD EXTRAS: optional parts added to the front of a fish.
//
// Each `if` block below adds one extra (see the Extra type in types.ts) when
// the fish lists it in body.extras. To ADD AN EXTRA: add its name to Extra,
// then add a block here that builds some meshes and adds them to `yaw`.
// =============================================================================

import * as THREE from 'three';
import type { Look } from './types';
import { paint, eyeGeo, eyeMat, pupilMat } from './mesh';
import type { ShapeParams } from './shapes';

/** What an extra needs to know to place itself on the body. */
export interface ExtraContext {
  look: Look;
  s: ShapeParams;
  yaw: THREE.Group; // add meshes here (it turns with the fish)
  bMat: THREE.Material; // the body material (vertex colours)
  hAt: (x: number) => number; // body half-height at x
  wAt: (x: number) => number; // body half-width at x
}

export function addHeadExtras({ look, s, yaw, bMat, hAt, wAt }: ExtraContext) {
  if ((look.extras ?? []).includes('lure')) {
    // anglerfish lure: curved stalk from the forehead with a glowing bulb
    const top = hAt(0.45);
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.45, top - 0.02, 0),
      new THREE.Vector3(0.85, top + 0.75, 0),
      new THREE.Vector3(1.3, top + 0.35, 0),
    );
    yaw.add(new THREE.Mesh(paint(new THREE.TubeGeometry(curve, 10, 0.025, 4), new THREE.Color(look.fin)), bMat));
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xe8ff9a, emissive: 0xd8ff6a, emissiveIntensity: 2.2 }),
    );
    bulb.name = 'lureBulb'; // the dark maps put a light here (game/darkness.ts)
    bulb.position.set(1.3, top + 0.3, 0);
    yaw.add(bulb);
  }
  if ((look.extras ?? []).includes('teeth')) {
    const toothGeo = paint(new THREE.ConeGeometry(0.035, 0.12, 3), new THREE.Color('#f4f0e0'));
    for (let k = 0; k < 6; k++) {
      for (const side of [-1, 1]) {
        const t = new THREE.Mesh(toothGeo, bMat);
        t.position.set(0.78 + k * 0.035, -0.08 * hAt(0.9) + (side > 0 ? 0.03 : -0.03), side * (0.05 + k * 0.02));
        t.rotation.x = side > 0 ? Math.PI : 0;
        yaw.add(t);
      }
    }
  }
  const ex2 = look.extras ?? [];
  if (ex2.includes('arms')) {
    // cuttlefish arms: a bundle of short tapering tentacles out the front
    const arms = new THREE.Group();
    arms.name = 'arms';
    arms.position.set(0.95, -0.02, 0);
    const armGeo = paint(new THREE.ConeGeometry(0.045, 0.55, 4), new THREE.Color(look.belly));
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const arm = new THREE.Mesh(armGeo, bMat);
      arm.position.set(0.25, Math.cos(a) * 0.08, Math.sin(a) * 0.08);
      arm.rotation.set(Math.sin(a) * 0.35, 0, -Math.PI / 2 + Math.cos(a) * 0.35);
      arms.add(arm);
    }
    yaw.add(arms);
  }
  if (ex2.includes('barbel')) {
    const b = new THREE.Mesh(paint(new THREE.ConeGeometry(0.02, 0.22, 3), new THREE.Color(look.belly)), bMat);
    b.position.set(0.82, -hAt(0.85) * 0.9 - 0.08, 0);
    yaw.add(b);
  }
  if (ex2.includes('whiskers')) {
    const wg = paint(new THREE.ConeGeometry(0.018, 0.75, 3), new THREE.Color(look.accent));
    for (const [dy, side] of [
      [0.02, 1],
      [0.02, -1],
      [-0.06, 1],
      [-0.06, -1],
    ] as const) {
      const w = new THREE.Mesh(wg, bMat);
      w.position.set(1.15, -0.05 + dy, side * 0.18);
      w.rotation.set(side * 0.5, 0, -Math.PI / 2 - dy * 4 - 0.25);
      yaw.add(w);
    }
  }
  if (ex2.includes('fangs')) {
    // long needle fangs that stick out past the jaw
    const fg = paint(new THREE.ConeGeometry(0.03, 0.42, 3), new THREE.Color('#f2efe2'));
    for (const [x, up] of [
      [0.95, 1],
      [0.86, 1],
      [0.92, -1],
      [0.8, -1],
    ] as const) {
      for (const side of [-1, 1]) {
        const f = new THREE.Mesh(fg, bMat);
        f.position.set(x, -0.06 + up * 0.12, side * 0.06);
        f.rotation.z = up > 0 ? Math.PI : 0;
        yaw.add(f);
      }
    }
  }
  if (ex2.includes('snout')) {
    const sn = new THREE.Mesh(paint(new THREE.ConeGeometry(0.06, 0.3, 5), new THREE.Color(look.base)), bMat);
    sn.rotation.z = -Math.PI / 2;
    sn.position.set(1.08, -0.06 * s.H, 0);
    yaw.add(sn);
  }
  if ((look.extras ?? []).includes('bill')) {
    const bill = new THREE.Mesh(paint(new THREE.ConeGeometry(0.045, 0.9, 5), new THREE.Color(look.base)), bMat);
    bill.rotation.z = -Math.PI / 2;
    bill.position.set(1.4, -0.02, 0);
    yaw.add(bill);
  }

  const ex3 = look.extras ?? [];
  if (ex3.includes('hammer')) {
    // hammerhead: a wide flat blade across the head, with an eye on each tip
    const span = 0.55;
    const blade = new THREE.Mesh(paint(new THREE.BoxGeometry(0.22, 0.07, span * 2), new THREE.Color(look.base)), bMat);
    blade.position.set(0.9, 0.02, 0);
    yaw.add(blade);
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.scale.setScalar(0.05);
      eye.position.set(0.92, 0.03, side * (span + 0.01));
      const pupil = new THREE.Mesh(eyeGeo, pupilMat);
      pupil.scale.setScalar(0.032);
      pupil.position.set(0.95, 0.03, side * (span + 0.035));
      yaw.add(eye, pupil);
    }
  }
  if (ex3.includes('gills')) {
    // shark gill slits: five thin dark lines on each side, behind the head
    const slit = paint(new THREE.BoxGeometry(0.012, 1, 0.01), new THREE.Color(look.base).multiplyScalar(0.55));
    for (let k = 0; k < 5; k++) {
      const x = 0.62 - k * 0.055;
      for (const side of [-1, 1]) {
        const g = new THREE.Mesh(slit, bMat);
        g.scale.y = hAt(x) * 0.55;
        g.position.set(x, -hAt(x) * 0.05, side * wAt(x) * 0.97);
        g.rotation.y = side * 0.25;
        yaw.add(g);
      }
    }
  }
}
