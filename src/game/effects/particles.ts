// =============================================================================
// Particle effects: bubbles, sparks, spray, embers, and the soft billowing
// clouds used for volcano plumes and smoke.
// =============================================================================

import * as THREE from 'three';

/**
 * Soft billowing particles with per-particle size and an age colour ramp:
 * hot = additive yellow -> orange -> red (lava plume), otherwise lit smoke.
 */
export class PlumeFx {
  readonly points: THREE.Points;
  private pos: Float32Array;
  private vel: Float32Array;
  private size: Float32Array;
  private age: Float32Array;
  private life: Float32Array;
  private s0: Float32Array;
  private s1: Float32Array;
  private next = 0;
  private alive = 0;
  private mat: THREE.ShaderMaterial;
  constructor(
    n: number,
    hot: boolean,
    private drag: number,
    private lift: number,
  ) {
    this.pos = new Float32Array(n * 3).fill(9999);
    this.vel = new Float32Array(n * 3);
    this.size = new Float32Array(n);
    this.age = new Float32Array(n).fill(1);
    this.life = new Float32Array(n).fill(1);
    this.s0 = new Float32Array(n);
    this.s1 = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    g.setAttribute('aAge', new THREE.BufferAttribute(this.age, 1));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 400 }, uHot: { value: hot ? 1 : 0 } },
      vertexShader: `
        attribute float aSize; attribute float aAge;
        uniform float uScale;
        varying float vAge;
        void main() {
          vAge = aAge;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aAge >= 1.0 ? 0.0 : aSize * uScale / -mv.z;
        }`,
      fragmentShader: `
        uniform float uHot;
        varying float vAge;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float soft = smoothstep(1.0, 0.15, d);
          float a = vAge;
          vec3 c; float alpha;
          if (uHot > 0.5) {
            vec3 white = vec3(1.0, 0.96, 0.7), yellow = vec3(1.0, 0.78, 0.2), orange = vec3(1.0, 0.42, 0.06), red = vec3(0.55, 0.08, 0.02);
            c = a < 0.08 ? mix(white, yellow, a / 0.08) : a < 0.45 ? mix(yellow, orange, (a - 0.08) / 0.37) : mix(orange, red, (a - 0.45) / 0.55);
            alpha = soft * soft * pow(1.0 - a, 1.2) * 0.3;
          } else {
            c = mix(vec3(0.62, 0.26, 0.08), vec3(0.17, 0.12, 0.13), smoothstep(0.0, 0.6, a));
            alpha = soft * smoothstep(0.0, 0.12, a) * (1.0 - a) * 0.55;
          }
          gl_FragColor = vec4(c, alpha);
        }`,
      transparent: true,
      depthWrite: false,
      blending: hot ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = hot ? 3 : 2;
  }
  emit(x: number, y: number, z: number, vx: number, vy: number, life: number, s0: number, s1: number) {
    const k = this.next;
    this.next = (this.next + 1) % this.life.length;
    this.pos.set([x, y, z], k * 3);
    this.vel.set([vx, vy, 0], k * 3);
    this.age[k] = 0;
    this.life[k] = life;
    this.s0[k] = s0;
    this.s1[k] = s1;
    this.size[k] = s0;
    this.alive++;
  }
  setScale(s: number) {
    this.mat.uniforms.uScale.value = s;
  }
  update(dt: number) {
    if (this.alive === 0) return;
    const f = Math.exp(-this.drag * dt);
    let alive = 0;
    for (let i = 0; i < this.age.length; i++) {
      if (this.age[i] >= 1) continue;
      alive++;
      this.age[i] = Math.min(1, this.age[i] + dt / this.life[i]);
      const a = this.age[i];
      this.vel[i * 3] = this.vel[i * 3] * f + (Math.random() - 0.5) * dt * (2 + 22 * a);
      this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * f + this.lift * dt;
      this.pos[i * 3] += this.vel[i * 3] * dt;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.size[i] = this.s0[i] + (this.s1[i] - this.s0[i]) * Math.sqrt(a);
    }
    this.alive = alive;
    this.flush();
  }
  private flush() {
    const g = this.points.geometry;
    g.getAttribute('position').needsUpdate = true;
    g.getAttribute('aSize').needsUpdate = true;
    g.getAttribute('aAge').needsUpdate = true;
  }
  /** Drop every particle (new level): the GPU copy must be refreshed too. */
  clear() {
    this.age.fill(1);
    this.alive = 0;
    this.flush();
  }
}

/** Pooled point particles (bubbles, sparks). */
export class Particles {
  readonly points: THREE.Points;
  private pos: Float32Array;
  private vel: Float32Array;
  private life: Float32Array;
  private next = 0;
  constructor(n: number, mat: THREE.PointsMaterial, private gravity: number) {
    this.pos = new Float32Array(n * 3).fill(9999);
    this.vel = new Float32Array(n * 3);
    this.life = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.points = new THREE.Points(g, mat);
    this.points.frustumCulled = false;
  }
  burst(x: number, y: number, z: number, n: number, spd: number, life = 0.9, up = false) {
    const N = this.life.length;
    for (let i = 0; i < n; i++) {
      const k = this.next;
      this.next = (this.next + 1) % N;
      const a = up ? Math.PI * (0.15 + Math.random() * 0.7) : Math.random() * Math.PI * 2;
      const s = spd * (0.3 + Math.random() * 0.7);
      this.pos.set([x + (Math.random() - 0.5) * 0.2, y + (Math.random() - 0.5) * 0.2, z], k * 3);
      this.vel.set([Math.cos(a) * s, Math.sin(a) * s, (Math.random() - 0.5) * s], k * 3);
      this.life[k] = life * (0.6 + Math.random() * 0.6);
    }
  }
  update(dt: number) {
    const N = this.life.length;
    for (let k = 0; k < N; k++) {
      if (this.life[k] <= 0) continue;
      this.life[k] -= dt;
      if (this.life[k] <= 0) {
        this.pos[k * 3] = 9999;
        continue;
      }
      this.vel[k * 3 + 1] += this.gravity * dt;
      this.vel[k * 3] *= 0.96;
      this.vel[k * 3 + 2] *= 0.96;
      for (let j = 0; j < 3; j++) this.pos[k * 3 + j] += this.vel[k * 3 + j] * dt;
    }
    (this.points.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
  }
  clear() {
    this.life.fill(0);
    this.pos.fill(9999);
  }
}
