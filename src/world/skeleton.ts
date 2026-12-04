// =============================================================================
// The parts every map has: lights, the background dome, the water surface and
// sky (open-sky maps), the seabed, light rays, drifting specks and bubble vents.
// =============================================================================

import * as THREE from 'three';
import type { Ocean } from './Ocean';
import { G } from './shared';
import { canvasTexture, dotTexture, ringTexture } from './textures';

export function buildLights(ocean: Ocean) {
  // dark levels keep a little light so you can still make out shapes
  const dim = (ocean.kind === 'cave' ? 0.75 : ocean.kind === 'shipwreck' ? 0.85 : 1) * Math.max(0.02, (1 - ocean.darkness) ** 2.2);
  ocean.group.add(new THREE.HemisphereLight(new THREE.Color(ocean.th.surface), new THREE.Color(ocean.th.deep), 1.3 * dim));
  const sun = new THREE.DirectionalLight(ocean.kind === 'purple' ? 0xffd6e6 : 0xffffff, 1.7 * dim);
  sun.position.set(8, 30, 14);
  ocean.group.add(sun);
}

export function buildDome(ocean: Ocean, openSky: boolean) {
  const shade = 1 - 0.9 * ocean.darkness; // backdrop as dark as the unlit fish, so they blend in
  const topCol = (openSky ? new THREE.Color(ocean.th.surface) : new THREE.Color(ocean.th.water).lerp(new THREE.Color(ocean.th.deep), 0.55)).multiplyScalar(shade);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: topCol },
      mid: { value: new THREE.Color(ocean.th.water).multiplyScalar(shade) },
      bottom: { value: new THREE.Color(ocean.th.deep).multiplyScalar(shade) },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; varying vec3 vDir;
      void main(){ float h = vDir.y; vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.02, 0.6, h)) : mix(mid, bottom, smoothstep(0.02, 0.5, -h));
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
      }`,
  });
  ocean.dome = new THREE.Mesh(ocean.geo(new THREE.SphereGeometry(450, 32, 16)), domeMat);
  ocean.dome.renderOrder = -10;
  ocean.group.add(ocean.dome);
}

/** Water surface seen from below, a waterline at the play plane, and sky above it. */
export function buildSurfaceAndSky(ocean: Ocean) {
  const top = ocean.top;
  ocean.surfaceTex = canvasTexture(256, 256, (g) => {
    g.fillStyle = '#b9dcea';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      g.lineWidth = 1.5 + Math.random() * 3;
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + (Math.random() - 0.5) * 60, y + (Math.random() - 0.5) * 60, x + (Math.random() - 0.5) * 80, y + (Math.random() - 0.5) * 80);
      g.stroke();
    }
  });
  ocean.surfaceTex.wrapS = ocean.surfaceTex.wrapT = THREE.RepeatWrapping;
  ocean.surfaceTex.repeat.set(50, 26);
  // front edge sits exactly on the play plane (z = 0) so the sky shows above the waterline
  const surf = new THREE.Mesh(
    ocean.geo(new THREE.PlaneGeometry(ocean.spread * 2 + 600, 440)),
    new THREE.MeshBasicMaterial({ map: ocean.surfaceTex, color: new THREE.Color(ocean.th.surface), side: THREE.DoubleSide }),
  );
  surf.rotation.x = Math.PI / 2;
  surf.position.set(0, top + 0.4, -220);
  ocean.group.add(surf);

  const foam = new THREE.Mesh(
    ocean.geo(new THREE.PlaneGeometry(ocean.spread * 2 + 600, 0.22)),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, fog: false }),
  );
  foam.position.set(0, top + 0.4, 0.05);
  ocean.group.add(foam);

  // sky backdrop far behind, above the water level
  const skyMat = new THREE.ShaderMaterial({
    fog: false,
    depthWrite: false,
    uniforms: { a: { value: new THREE.Color(ocean.th.skyHorizon) }, b: { value: new THREE.Color(ocean.th.skyTop) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 a; uniform vec3 b; varying vec2 vUv;
      void main(){ gl_FragColor = vec4(mix(a, b, smoothstep(0.0, 0.25, vUv.y)), 1.0);
      #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(ocean.geo(new THREE.PlaneGeometry(8000, 1600)), skyMat);
  sky.position.set(0, top + 800, -340);
  sky.renderOrder = -9;
  ocean.group.add(sky);

  // low-poly clouds (they sit in the band the camera sees above the waterline)
  const cloudMat = new THREE.MeshBasicMaterial({ color: ocean.kind === 'purple' ? 0xffc3d8 : ocean.kind === 'wasteland' ? 0xa9a68c : 0xffffff, fog: false });
  for (let i = 0; i < 26; i++) {
    const g = new THREE.Group();
    const n = 3 + Math.floor(ocean.r(0, 4));
    for (let k = 0; k < n; k++) ocean.mesh(G.ico0, cloudMat, [k * 9 - n * 4, ocean.r(-2, 3), 0], [ocean.r(8, 14), ocean.r(5, 8), 4], [0, 0, ocean.r(0, 3)], g);
    g.position.set(ocean.r(-ocean.spread * 5, ocean.spread * 5), top + ocean.r(70, 160), -320);
    ocean.group.add(g);
  }
  if (ocean.kind === 'wasteland') {
    // factory skyline on the horizon, belching smoke
    const dark = new THREE.MeshBasicMaterial({ color: 0x3e4034, fog: false });
    for (let i = 0; i < 14; i++) {
      const x = ocean.r(-ocean.spread * 4, ocean.spread * 4);
      const w = ocean.r(12, 30);
      const h = ocean.r(10, 30);
      ocean.mesh(G.box, dark, [x, top + 55 + h / 2, -322], [w, h, 2]);
      for (let k = 0; k < 2; k++) {
        const ch = ocean.r(14, 30);
        const cx = x + ocean.r(-w / 2, w / 2);
        ocean.mesh(G.cyl8, dark, [cx, top + 55 + h + ch / 2, -321], [1.8, ch, 1.8]);
        ocean.mesh(G.ico0, cloudMat, [cx + 6, top + 60 + h + ch, -322], [9, 5, 2]);
      }
    }
  }
  if (ocean.kind === 'purple') {
    const sun = new THREE.Mesh(ocean.geo(new THREE.CircleGeometry(30, 20)), new THREE.MeshBasicMaterial({ color: 0xffd9a0, fog: false }));
    sun.position.set(ocean.spread * 0.6, top + 95, -330);
    ocean.group.add(sun);
  }
}

/** Seabed with low-poly dunes; past a shelf it drops away into the deep. */
export function buildSeabed(ocean: Ocean) {
  const bedGeo = ocean.geo(new THREE.PlaneGeometry(ocean.spread * 2 + 300, 240, 100, 36).toNonIndexed());
  bedGeo.rotateX(-Math.PI / 2);
  bedGeo.translate(0, 0, -105);
  const p = bedGeo.getAttribute('position') as THREE.BufferAttribute;
  const rough = ocean.kind === 'pier' ? 0.6 : 1;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const far = THREE.MathUtils.clamp(-z / 14, 0, 1);
    const drop = Math.max(0, -z - 8) * 0.42;
    p.setY(i, (Math.sin(x * 0.21 + z * 0.13) + Math.sin(x * 0.07 - z * 0.31) * 0.8) * (0.15 + far * 1.2) * rough - drop);
  }
  const sand = new THREE.Color(ocean.th.sand);
  const cols = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) {
    const c = sand.clone().multiplyScalar(0.85 + ocean.rnd() * 0.22);
    for (let k = 0; k < 3; k++) cols.set([c.r, c.g, c.b], (i + k) * 3);
  }
  bedGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  bedGeo.computeVertexNormals();
  const bed = new THREE.Mesh(bedGeo, ocean.vcMat({ roughness: 1 }));
  bed.position.y = ocean.bottom - 0.35;
  ocean.group.add(bed);

  // distant hills on the drop-off
  const hm = ocean.mat(ocean.th.rock, { roughness: 0.95 });
  for (const [z, scale] of [
    [-24, 0.8],
    [-45, 1.4],
    [-80, 2.4],
  ] as const) {
    for (let x = -ocean.spread * 1.6; x < ocean.spread * 1.6; x += 9 * scale) {
      if (ocean.rnd() < 0.35) continue;
      ocean.mesh(
        G.ico1,
        hm,
        [x + ocean.r(0, 4) * scale, ocean.bottom - 0.35 - Math.max(0, -z - 8) * 0.42, z + ocean.r(-4, 4)],
        [ocean.r(4, 9) * scale, ocean.r(2, 8) * scale, ocean.r(3, 6) * scale],
        [0, ocean.r(0, 3), 0],
      );
    }
  }
}

export function buildRays(ocean: Ocean, strength: number) {
  const rayTex = canvasTexture(64, 256, (g) => {
    const v = g.createLinearGradient(0, 0, 0, 256);
    v.addColorStop(0, 'rgba(255,255,255,1)');
    v.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = v;
    g.fillRect(0, 0, 64, 256);
    g.globalCompositeOperation = 'destination-in';
    const hz = g.createLinearGradient(0, 0, 64, 0);
    hz.addColorStop(0, 'rgba(0,0,0,0)');
    hz.addColorStop(0.5, 'rgba(0,0,0,1)');
    hz.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = hz;
    g.fillRect(0, 0, 64, 256);
  });
  for (let i = 0; i < Math.round(ocean.spread / 4); i++) {
    const mat = new THREE.MeshBasicMaterial({
      map: rayTex,
      color: new THREE.Color(ocean.th.rays),
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const hgt = ocean.H * ocean.r(1.4, 2.4);
    ocean.mesh(G.plane, mat, [ocean.r(-ocean.spread, ocean.spread), ocean.top - hgt / 2 + 0.4, ocean.r(-30, -4)], [ocean.r(1.5, 5.5), hgt, 1], [0, 0, 0.32]);
    ocean.rays.push({ mat, phase: ocean.r(0, 6), base: (0.05 + ocean.rnd() * 0.08) * strength });
  }
}

export function buildSnow(ocean: Ocean) {
  const n = 700;
  const sp = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) sp.set([ocean.r(-45, 45), ocean.bottom + ocean.rnd() * ocean.H, ocean.r(-24, 6)], i * 3);
  const g = ocean.geo(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  ocean.snow = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      size: 0.09,
      map: dotTexture,
      transparent: true,
      opacity: ocean.kind === 'cave' ? 0.8 : 0.55,
      depthWrite: false,
      color: ocean.kind === 'cave' ? 0x9ff6ff : ocean.kind === 'purple' ? 0xffd8f6 : 0xe8f6ff,
    }),
  );
  ocean.group.add(ocean.snow);
}

export function buildVents(ocean: Ocean) {
  const emitters = Array.from({ length: Math.max(3, Math.round(ocean.W / 12)) }, () => ({ x: ocean.r(-ocean.W / 2 - 10, ocean.W / 2 + 10), z: ocean.r(-12, -2) }));
  for (let i = 0; i < emitters.length * 14; i++) {
    const e = emitters[i % emitters.length];
    ocean.ventData.push({ x: e.x, z: e.z, y: ocean.bottom + ocean.rnd() * ocean.H, speed: ocean.r(1.2, 2.2), phase: ocean.r(0, 6) });
  }
  const g = ocean.geo(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ocean.ventData.length * 3), 3));
  ocean.vents = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.28, map: ringTexture, transparent: true, opacity: 0.7, depthWrite: false }));
  ocean.group.add(ocean.vents);
}

export function buildCaveShell(ocean: Ocean) {
  const rockC = new THREE.Color(ocean.th.rock);
  const floorC = new THREE.Color(ocean.th.sand);
  const surfaceGeo = (sign: 1 | -1, base: number, color: THREE.Color) => {
    const g = ocean.geo(new THREE.PlaneGeometry(ocean.spread * 2 + 200, 80, 90, 30).toNonIndexed());
    g.rotateX(sign * -Math.PI / 2);
    g.translate(0, 0, -36);
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const far = THREE.MathUtils.clamp(-z / 10, 0, 1);
      const n = (Math.sin(x * 0.3 + z * 0.4) + Math.sin(x * 0.11 - z * 0.27)) * (0.2 + far * 1.4);
      // floor rises and ceiling falls toward the back so the cave closes in
      p.setY(i, sign * (n + Math.max(0, -z - 14) * 0.12));
    }
    const cols = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i += 3) {
      const c = color.clone().multiplyScalar(0.8 + ocean.rnd() * 0.3);
      for (let k = 0; k < 3; k++) cols.set([c.r, c.g, c.b], (i + k) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, ocean.vcMat({ roughness: 1, side: THREE.DoubleSide }));
    m.position.y = base;
    ocean.group.add(m);
  };
  surfaceGeo(1, ocean.bottom - 0.35, floorC);
  surfaceGeo(-1, ocean.top + 0.6, rockC.clone().multiplyScalar(0.8));
  // back wall
  const wall = ocean.geo(new THREE.PlaneGeometry(ocean.spread * 2 + 200, ocean.H + 30, 80, 20).toNonIndexed());
  const p = wall.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setZ(i, (Math.sin(p.getX(i) * 0.4) + Math.sin(p.getY(i) * 0.5 + p.getX(i) * 0.13)) * 1.5);
  wall.computeVertexNormals();
  ocean.mesh(wall, ocean.mat(rockC.clone().multiplyScalar(0.4).getStyle(), { side: THREE.DoubleSide }), [0, 0, -40]);
}

/**
 * Dark maps (caves, trench): a rocky wall close behind the play area. The
 * scenery's own lights are almost off there, so the wall is only seen where
 * the light on your fish's lure reaches it: a pool of light on the rock that
 * shows the bumps, ledges and boulders around you and fades out at its edges.
 */
export function buildNearWall(ocean: Ocean) {
  const z0 = -6.5;
  const base = new THREE.Color(ocean.th.rock).lerp(new THREE.Color('#8a8f99'), 0.35);
  const wall = ocean.geo(new THREE.PlaneGeometry(ocean.spread * 2 + 40, ocean.H + 14, Math.round(ocean.spread * 1.4), Math.round(ocean.H * 1.2)).toNonIndexed());
  const p = wall.getAttribute('position') as THREE.BufferAttribute;
  const bump = (x: number, y: number) =>
    Math.sin(x * 0.45 + y * 0.2) * 0.9 + Math.sin(y * 0.7 - x * 0.15) * 0.6 + Math.sin(x * 1.3 + y * 1.1) * 0.25;
  for (let i = 0; i < p.count; i++) p.setZ(i, bump(p.getX(i), p.getY(i)) + (ocean.rnd() - 0.5) * 0.35);
  const cols = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) {
    const c = base.clone().multiplyScalar(0.75 + ocean.rnd() * 0.4);
    for (let k = 0; k < 3; k++) cols.set([c.r, c.g, c.b], (i + k) * 3);
  }
  wall.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  wall.computeVertexNormals();
  ocean.mesh(wall, ocean.vcMat({ roughness: 1 }), [0, 0, z0]);
  // ledges and boulders sticking out of the wall, so the light catches edges
  const rockM = ocean.mat(base.clone().multiplyScalar(0.9).getStyle());
  for (let x = -ocean.spread; x < ocean.spread; x += ocean.r(2.5, 5)) {
    const y = ocean.r(ocean.bottom + 1, ocean.top - 1);
    const s = ocean.r(0.7, 1.8);
    ocean.mesh(G.ico0, rockM, [x, y, z0 + ocean.r(0.6, 1.4)], [s * ocean.r(1, 1.8), s, s * 0.8], [ocean.r(0, 3), ocean.r(0, 3), ocean.r(0, 3)]);
  }
}
