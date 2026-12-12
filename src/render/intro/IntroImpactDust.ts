import * as THREE from 'three/webgpu';

interface DustParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  age: number;
  life: number;
  baseScale: number;
  kind: 'puff' | 'pebble';
}

const MAX_DUST_PARTICLES = 128;

/** Transient tactile dust puffs and soil/pebble flecks triggered when each LEGO-like
 * starting capsule hits and bounces on the diorama mat.
 * Self-retiring: when all scheduled bursts expire, caller disposes and nulls it out (zero post-intro cost). */
export class IntroImpactDust {
  readonly group = new THREE.Group();
  private readonly mesh: THREE.InstancedMesh;
  private readonly geometry: THREE.IcosahedronGeometry;
  private readonly material: THREE.MeshStandardNodeMaterial;
  private readonly particles: DustParticle[] = [];
  private readonly dummy = new THREE.Object3D();
  private readonly color = new THREE.Color();
  private seed = 1337;
  private disposed = false;

  constructor() {
    this.group.name = 'intro-capsule-impact-dust';
    this.geometry = new THREE.IcosahedronGeometry(0.45, 0);
    this.material = new THREE.MeshStandardNodeMaterial({
      color: 0xffffff,
      roughness: 0.96,
      metalness: 0,
    });
    this.mesh = new THREE.InstancedMesh(this.geometry, this.material, MAX_DUST_PARTICLES);
    this.mesh.name = 'intro-dust-instances';
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    this.mesh.frustumCulled = false;
    // Allocate the colour stream up front: setColorAt would otherwise add it at the first
    // burst and switch the pipeline variant in the middle of the landing.
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_DUST_PARTICLES * 3).fill(1), 3);
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.group.add(this.mesh);
  }

  /** Expose one (degenerate) instance to renderer.compileAsync; returns the restore. */
  prepareForCompile(): () => void {
    if (this.disposed) return () => {};
    const count = this.mesh.count, visible = this.mesh.visible;
    if (count === 0) {
      this.dummy.position.set(0, -1e4, 0);
      this.dummy.scale.setScalar(0.001);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(0, this.dummy.matrix);
      this.mesh.instanceMatrix.needsUpdate = true;
      this.mesh.count = 1;
    }
    this.mesh.visible = true;
    return () => {
      if (this.disposed) return;
      this.mesh.count = count;
      this.mesh.visible = visible;
    };
  }

  private nextRand(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  /** Spawn a stylized low-poly impact burst (strength: 1.0 = primary slam, 0.55 = bounce 2, 0.25 = micro tap). */
  spawnBurst(x: number, z: number, strength: number): void {
    if (this.disposed) return;
    const puffCount = Math.max(4, Math.round(14 * strength));
    const pebbleCount = Math.max(2, Math.round(9 * strength));

    for (let i = 0; i < puffCount && this.particles.length < MAX_DUST_PARTICLES; i++) {
      const angle = (i / puffCount) * Math.PI * 2 + (this.nextRand() - 0.5) * 0.45;
      const speed = (1.8 + this.nextRand() * 2.8) * strength;
      this.particles.push({
        x: x + Math.cos(angle) * 0.42,
        y: 0.16 + this.nextRand() * 0.15,
        z: z + Math.sin(angle) * 0.42,
        vx: Math.cos(angle) * speed,
        vy: (1.4 + this.nextRand() * 2.2) * strength,
        vz: Math.sin(angle) * speed,
        rx: this.nextRand() * Math.PI * 2,
        ry: this.nextRand() * Math.PI * 2,
        rz: this.nextRand() * Math.PI * 2,
        vrx: (this.nextRand() - 0.5) * 3.5,
        vry: (this.nextRand() - 0.5) * 3.5,
        vrz: (this.nextRand() - 0.5) * 3.5,
        age: 0,
        life: 0.55 + this.nextRand() * 0.45,
        baseScale: (0.42 + this.nextRand() * 0.36) * (0.65 + 0.45 * strength),
        kind: 'puff',
      });
    }

    for (let i = 0; i < pebbleCount && this.particles.length < MAX_DUST_PARTICLES; i++) {
      const angle = this.nextRand() * Math.PI * 2;
      const speed = (2.4 + this.nextRand() * 4.4) * strength;
      this.particles.push({
        x: x + Math.cos(angle) * 0.3,
        y: 0.12,
        z: z + Math.sin(angle) * 0.3,
        vx: Math.cos(angle) * speed,
        vy: (3.8 + this.nextRand() * 4.6) * strength,
        vz: Math.sin(angle) * speed,
        rx: this.nextRand() * Math.PI,
        ry: this.nextRand() * Math.PI,
        rz: this.nextRand() * Math.PI,
        vrx: (this.nextRand() - 0.5) * 14,
        vry: (this.nextRand() - 0.5) * 14,
        vrz: (this.nextRand() - 0.5) * 14,
        age: 0,
        life: 0.65 + this.nextRand() * 0.4,
        baseScale: 0.14 + this.nextRand() * 0.12,
        kind: 'pebble',
      });
    }
  }

  get activeCount(): number {
    return this.particles.length;
  }

  /** Advance active bursts; returns true while any particle remains visible. */
  update(dt: number): boolean {
    if (this.disposed || this.particles.length === 0) {
      this.mesh.visible = false;
      return false;
    }

    let write = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i]!;
      p.age += dt;
      if (p.age >= p.life) continue;

      const u = p.age / p.life;
      if (p.kind === 'puff') {
        const drag = Math.exp(-3.4 * dt);
        p.vx *= drag;
        p.vz *= drag;
        p.vy = p.vy * drag + 0.55 * dt;
        p.x += p.vx * dt;
        p.y = Math.max(0.08, p.y + p.vy * dt);
        p.z += p.vz * dt;
      } else {
        p.vy -= 18 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (p.y < 0.08) {
          p.y = 0.08;
          p.vy = Math.abs(p.vy) * 0.32;
          p.vx *= 0.62;
          p.vz *= 0.62;
        }
      }
      p.rx += p.vrx * dt;
      p.ry += p.vry * dt;
      p.rz += p.vrz * dt;

      // Puff swells quickly then shrinks smoothly to 0; pebble shrinks near life end.
      const scale = p.kind === 'puff'
        ? p.baseScale * Math.sin(Math.pow(u, 0.55) * Math.PI) * (1.25 - 0.35 * u)
        : p.baseScale * (1 - THREE.MathUtils.smoothstep(u, 0.72, 1.0));

      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(p.rx, p.ry, p.rz);
      this.dummy.scale.setScalar(Math.max(0.001, scale));
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(write, this.dummy.matrix);
      this.color.setHex(p.kind === 'puff' ? 0xd8cdb8 : 0x7c6a56);
      this.mesh.setColorAt(write, this.color);
      this.particles[write] = p;
      write++;
    }

    this.particles.length = write;
    this.mesh.count = write;
    this.mesh.visible = write > 0;
    if (write > 0) {
      this.mesh.instanceMatrix.needsUpdate = true;
      if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    }
    return write > 0;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.particles.length = 0;
    this.group.removeFromParent();
    this.geometry.dispose();
    this.material.dispose();
    this.mesh.dispose();
    this.group.clear();
  }
}
