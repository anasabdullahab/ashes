import * as THREE from 'three';
import {
  BEAT2_LAYOUT,
  BEAT3_LAYOUT,
  BEAT5_LAYOUT,
  BEAT6_LAYOUT,
  BEAT7_LAYOUT,
  CrowdZoneDef,
  ObstacleDef,
} from './levelData';
import {
  addCelMesh,
  createBrickWallTexture,
  createCobbleTexture,
  createParallaxLayerTexture,
  createToonMaterial,
  ParallaxTheme,
} from './materials';
import { createCrowdRig, HumanoidRig } from './characters';
import { PlayBeat } from './types';

export interface AnimatedCloth {
  mesh: THREE.Mesh;
  baseZ: number;
  phase: number;
}

export interface ChickenAnimRef {
  x: number;
  chickenGroup: THREE.Group;
  triggered: boolean;
  flutterTimer: number;
}

export interface WorldRefs {
  beatRoot: THREE.Group;
  parallaxLayers: {
    sky: THREE.Mesh;
    far: THREE.Mesh;
    mid: THREE.Mesh;
  };
  crowds: { rig: HumanoidRig; phase: number }[];
  cloths: AnimatedCloth[];
  chickens: ChickenAnimRef[];
  catTail?: THREE.Object3D;
  breadStack?: THREE.Group;
  crateMesh?: THREE.Group;
  ropeHanging?: THREE.Group;
  ropeDropped?: THREE.Group;
  homeDoorGlow?: THREE.PointLight;
  disposables: { dispose: () => void }[];
}

export interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
  scale: number;
}

export class ParticlePool {
  private particles: Particle[] = [];
  private group = new THREE.Group();

  constructor(scene: THREE.Scene, count = 48) {
    const geo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xe6c79c, transparent: true, opacity: 0.9 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.particles.push({
        mesh,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        gravity: 9,
        scale: 1,
      });
    }
    scene.add(this.group);
  }

  burst(
    x: number,
    y: number,
    z: number,
    count: number,
    colorHex: number,
    spread = 3.0,
    upward = 3.2,
    scale = 1.0,
  ): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.life <= 0) {
        p.life = 0.32 + Math.random() * 0.28;
        p.maxLife = p.life;
        p.vx = (Math.random() - 0.5) * spread * 2;
        p.vy = upward * (0.45 + Math.random() * 0.85);
        p.vz = (Math.random() - 0.5) * 1.4;
        p.gravity = 11;
        p.scale = scale * (0.7 + Math.random() * 0.7);
        p.mesh.position.set(x, y, z);
        p.mesh.scale.setScalar(p.scale);
        (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = 0.95;
        p.mesh.visible = true;
        spawned++;
        if (spawned >= count) break;
      }
    }
  }

  update(dt: number): void {
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 7;
      p.mesh.rotation.z += dt * 5;
      const ratio = p.life / p.maxLife;
      p.mesh.scale.setScalar(p.scale * ratio);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = ratio;
    }
  }

  dispose(): void {
    for (const p of this.particles) {
      (p.mesh.material as THREE.Material).dispose();
    }
    if (this.particles[0]) this.particles[0].mesh.geometry.dispose();
  }
}

function buildCartProp(kind: 'veg' | 'fruit'): THREE.Group {
  const g = new THREE.Group();
  const wood = createToonMaterial(0x8a5832);
  const darkWood = createToonMaterial(0x52341d);
  // Deck
  addCelMesh(g, new THREE.BoxGeometry(2.05, 0.24, 1.15), wood, { position: [0, 0.58, 0], outline: 1.04 });
  // Side rails
  addCelMesh(g, new THREE.BoxGeometry(2.1, 0.26, 0.08), darkWood, { position: [0, 0.78, 0.54], outline: 1.04 });
  addCelMesh(g, new THREE.BoxGeometry(2.1, 0.26, 0.08), darkWood, { position: [0, 0.78, -0.54], outline: 1.04 });
  // Push handles
  addCelMesh(g, new THREE.BoxGeometry(0.45, 0.08, 0.08), darkWood, { position: [-1.18, 0.65, 0.42], outline: 1.04 });
  addCelMesh(g, new THREE.BoxGeometry(0.45, 0.08, 0.08), darkWood, { position: [-1.18, 0.65, -0.42], outline: 1.04 });
  // Wooden spoked wheels
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.1, 12);
  for (const wx of [-0.65, 0.65]) {
    for (const wz of [-0.56, 0.56]) {
      addCelMesh(g, wheelGeo, darkWood, {
        position: [wx, 0.36, wz],
        rotation: [Math.PI / 2, 0, 0],
        outline: 1.05,
      });
    }
  }
  // Produce mound
  const colors = kind === 'veg' ? [0x4c8c3a, 0xd4462c, 0x8db842] : [0xf0a629, 0xe05532, 0x7ab038];
  const itemGeo = new THREE.SphereGeometry(0.18, 8, 7);
  for (let i = 0; i < 9; i++) {
    const col = colors[i % colors.length];
    addCelMesh(g, itemGeo, createToonMaterial(col), {
      position: [-0.72 + (i % 5) * 0.36, 0.88 + Math.floor(i / 5) * 0.18, (i % 2 === 0 ? 0.16 : -0.16)],
      outline: 1.05,
    });
  }
  return g;
}

function buildLaundryLine(cloths: AnimatedCloth[]): THREE.Group {
  const g = new THREE.Group();
  const poleMat = createToonMaterial(0x634229);
  const ropeMat = createToonMaterial(0xccb894);
  // Two bamboo poles on front/back of lane
  addCelMesh(g, new THREE.CylinderGeometry(0.06, 0.07, 3.1, 7), poleMat, { position: [0, 1.55, -1.0], outline: 1.05 });
  addCelMesh(g, new THREE.CylinderGeometry(0.06, 0.07, 3.1, 7), poleMat, { position: [0, 1.55, 1.0], outline: 1.05 });
  // Cross line high enough to slide beneath (bottom of cloth ~ 1.05)
  addCelMesh(g, new THREE.CylinderGeometry(0.025, 0.025, 2.15, 6), ropeMat, {
    position: [0, 2.75, 0],
    rotation: [Math.PI / 2, 0, 0],
    outline: 1.0,
  });

  const fabricColors = [0xd94848, 0xf0b23a, 0x3b8c88, 0xe8ded1];
  for (let i = 0; i < 3; i++) {
    const mat = createToonMaterial(fabricColors[i % fabricColors.length], { side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 0.56), mat);
    mesh.position.set(0, 1.98, -0.58 + i * 0.58);
    mesh.castShadow = true;
    g.add(mesh);
    cloths.push({ mesh, baseZ: mesh.position.z, phase: i * 1.4 });
  }
  return g;
}

function buildChickenCage(x: number, chickens: ChickenAnimRef[]): THREE.Group {
  const g = new THREE.Group();
  const wood = createToonMaterial(0x96643a);
  addCelMesh(g, new THREE.BoxGeometry(1.55, 0.14, 1.05), wood, { position: [0, 0.07, 0], outline: 1.04 });
  addCelMesh(g, new THREE.BoxGeometry(1.55, 0.12, 1.05), wood, { position: [0, 0.92, 0], outline: 1.04 });
  for (const sx of [-0.7, -0.35, 0, 0.35, 0.7]) {
    for (const sz of [-0.46, 0.46]) {
      addCelMesh(g, new THREE.CylinderGeometry(0.03, 0.03, 0.85, 6), wood, {
        position: [sx, 0.5, sz],
        outline: 1.0,
      });
    }
  }
  // Animated plump chicken inside
  const chicken = new THREE.Group();
  const feather = createToonMaterial(0xf2e8d5);
  const comb = createToonMaterial(0xd93829);
  const beak = createToonMaterial(0xebb038);
  addCelMesh(chicken, new THREE.SphereGeometry(0.24, 9, 8), feather, {
    position: [0, 0.34, 0],
    scale: [1.2, 0.9, 0.95],
    outline: 1.06,
  });
  addCelMesh(chicken, new THREE.SphereGeometry(0.12, 8, 7), feather, {
    position: [0.22, 0.5, 0],
    outline: 1.06,
  });
  addCelMesh(chicken, new THREE.ConeGeometry(0.045, 0.12, 5), beak, {
    position: [0.34, 0.49, 0],
    rotation: [0, 0, -Math.PI / 2],
    outline: 1.04,
  });
  addCelMesh(chicken, new THREE.BoxGeometry(0.08, 0.08, 0.04), comb, {
    position: [0.22, 0.62, 0],
    outline: 1.04,
  });
  g.add(chicken);
  chickens.push({ x, chickenGroup: chicken, triggered: false, flutterTimer: 0 });
  return g;
}

function buildWaterTank(): THREE.Group {
  const g = new THREE.Group();
  const metal = createToonMaterial(0x4c6878);
  const trim = createToonMaterial(0x2f434f);
  addCelMesh(g, new THREE.CylinderGeometry(0.75, 0.78, 1.15, 12), metal, { position: [0, 0.68, 0], outline: 1.04 });
  addCelMesh(g, new THREE.CylinderGeometry(0.8, 0.8, 0.12, 12), trim, { position: [0, 1.24, 0], outline: 1.04 });
  addCelMesh(g, new THREE.BoxGeometry(1.5, 0.18, 1.2), createToonMaterial(0x6e6259), {
    position: [0, 0.09, 0],
    outline: 1.03,
  });
  return g;
}

function buildLadder(height: number): THREE.Group {
  const g = new THREE.Group();
  const wood = createToonMaterial(0x8c5b30);
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xf5b942 });
  addCelMesh(g, new THREE.CylinderGeometry(0.055, 0.06, height + 0.3, 6), wood, {
    position: [-0.36, height / 2, -0.35],
    outline: 1.05,
  });
  addCelMesh(g, new THREE.CylinderGeometry(0.055, 0.06, height + 0.3, 6), wood, {
    position: [0.36, height / 2, -0.35],
    outline: 1.05,
  });
  const rungs = Math.floor(height / 0.45);
  for (let i = 1; i <= rungs; i++) {
    addCelMesh(g, new THREE.CylinderGeometry(0.032, 0.032, 0.72, 6), wood, {
      position: [0, i * 0.45, -0.35],
      rotation: [0, 0, Math.PI / 2],
      outline: 1.04,
    });
  }
  // Subtle upward arrow marker on ladder
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.38, 4), glowMat);
  arrow.position.set(0, 1.9, -0.05);
  g.add(arrow);
  return g;
}

function buildSackPile(): THREE.Group {
  const g = new THREE.Group();
  const burlap1 = createToonMaterial(0xb39062);
  const burlap2 = createToonMaterial(0x9c7b50);
  const positions: [number, number, number, number][] = [
    [-0.4, 0.35, 0.15, 0.48],
    [0.36, 0.35, 0.18, 0.46],
    [0, 0.78, 0.1, 0.44],
    [-0.22, 0.38, -0.25, 0.45],
  ];
  positions.forEach(([x, y, z, r], i) => {
    addCelMesh(g, new THREE.SphereGeometry(r, 9, 8), i % 2 === 0 ? burlap1 : burlap2, {
      position: [x, y, z],
      scale: [1.2, 0.82, 0.95],
      outline: 1.05,
    });
  });
  return g;
}

function buildBreadStall(): { group: THREE.Group; breadStack: THREE.Group } {
  const g = new THREE.Group();
  const wood = createToonMaterial(0x7d4c29);
  const canopy = createToonMaterial(0xc44332);
  const stripe = createToonMaterial(0xf2d39b);
  const clay = createToonMaterial(0x9c573c);
  // Counter
  addCelMesh(g, new THREE.BoxGeometry(2.8, 1.05, 1.3), wood, { position: [0, 0.525, -0.95], outline: 1.03 });
  // Canopy posts
  for (const px of [-1.28, 1.28]) {
    addCelMesh(g, new THREE.CylinderGeometry(0.06, 0.06, 2.7, 7), wood, {
      position: [px, 1.35, -0.4],
      outline: 1.04,
    });
    addCelMesh(g, new THREE.CylinderGeometry(0.06, 0.06, 2.7, 7), wood, {
      position: [px, 1.35, -1.55],
      outline: 1.04,
    });
  }
  // Striped sloped awning
  addCelMesh(g, new THREE.BoxGeometry(3.15, 0.14, 1.75), canopy, {
    position: [0, 2.75, -0.95],
    rotation: [0.18, 0, 0],
    outline: 1.03,
  });
  addCelMesh(g, new THREE.BoxGeometry(0.8, 0.15, 1.77), stripe, {
    position: [-0.65, 2.76, -0.95],
    rotation: [0.18, 0, 0],
    outline: 1.0,
  });
  addCelMesh(g, new THREE.BoxGeometry(0.8, 0.15, 1.77), stripe, {
    position: [0.65, 2.76, -0.95],
    rotation: [0.18, 0, 0],
    outline: 1.0,
  });
  // Clay tandoor oven with warm inner ember glow
  addCelMesh(g, new THREE.CylinderGeometry(0.45, 0.55, 0.95, 10), clay, { position: [0.95, 0.48, -1.15], outline: 1.04 });
  const ember = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 10),
    new THREE.MeshBasicMaterial({ color: 0xff9438 }),
  );
  ember.rotation.x = -Math.PI / 2;
  ember.position.set(0.95, 0.97, -1.15);
  g.add(ember);

  // Stacked golden rotis (hide when Kai grabs them!)
  const breadStack = new THREE.Group();
  const rotiMat = createToonMaterial(0xe3a849, { emissive: 0x5c3608, emissiveIntensity: 0.35 });
  const plateMat = createToonMaterial(0xba9b6a);
  addCelMesh(breadStack, new THREE.CylinderGeometry(0.36, 0.32, 0.06, 12), plateMat, {
    position: [-0.55, 1.08, -0.58],
    outline: 1.04,
  });
  for (let i = 0; i < 4; i++) {
    addCelMesh(breadStack, new THREE.CylinderGeometry(0.28, 0.29, 0.045, 12), rotiMat, {
      position: [-0.55, 1.13 + i * 0.05, -0.58],
      outline: 1.05,
    });
  }
  g.add(breadStack);

  return { group: g, breadStack };
}

function buildTeaStall(): THREE.Group {
  const g = new THREE.Group();
  const wood = createToonMaterial(0x784a2a);
  const tin = createToonMaterial(0x526e75);
  addCelMesh(g, new THREE.BoxGeometry(3.2, 0.95, 1.2), wood, { position: [0, 0.475, -1.2], outline: 1.03 });
  addCelMesh(g, new THREE.BoxGeometry(3.6, 0.12, 1.7), tin, {
    position: [0, 2.55, -1.2],
    rotation: [0.15, 0, 0],
    outline: 1.03,
  });
  for (const px of [-1.5, 1.5]) {
    addCelMesh(g, new THREE.CylinderGeometry(0.055, 0.055, 2.55, 7), wood, {
      position: [px, 1.28, -0.65],
      outline: 1.04,
    });
  }
  // Brass chai kettle + glowing lantern bulb
  addCelMesh(g, new THREE.CylinderGeometry(0.22, 0.28, 0.35, 10), createToonMaterial(0xd9a74a), {
    position: [0.3, 1.12, -1.0],
    outline: 1.05,
  });
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd275 }),
  );
  lantern.position.set(0, 2.25, -0.68);
  g.add(lantern);
  return g;
}

function buildStrayCat(): { group: THREE.Group; tail: THREE.Object3D } {
  const g = new THREE.Group();
  const fur = createToonMaterial(0xd68440);
  addCelMesh(g, new THREE.BoxGeometry(0.42, 0.22, 0.18), fur, { position: [0, 0.18, 0], outline: 1.07 });
  addCelMesh(g, new THREE.SphereGeometry(0.12, 8, 7), fur, { position: [0.22, 0.3, 0], outline: 1.07 });
  addCelMesh(g, new THREE.ConeGeometry(0.04, 0.1, 4), fur, { position: [0.22, 0.42, 0.06], outline: 1.06 });
  addCelMesh(g, new THREE.ConeGeometry(0.04, 0.1, 4), fur, { position: [0.22, 0.42, -0.06], outline: 1.06 });
  const tail = new THREE.Group();
  tail.position.set(-0.22, 0.24, 0);
  addCelMesh(tail, new THREE.CylinderGeometry(0.025, 0.03, 0.36, 6), fur, {
    position: [-0.08, 0.14, 0],
    rotation: [0, 0, 0.55],
    outline: 1.06,
  });
  g.add(tail);
  return { group: g, tail };
}

function addBazaarBackdropBuildings(
  parent: THREE.Group,
  startX: number,
  endX: number,
  wallTex: THREE.CanvasTexture,
  isAlley: boolean,
  isLane: boolean,
): void {
  const step = isAlley ? 6.5 : 8.5;
  const awningPalette = [0xc94938, 0x3b7a78, 0xd9922b, 0x8f4058];
  const facadePalette = isAlley
    ? [0x594d48, 0x4d4341, 0x63554d]
    : isLane
      ? [0x9e7158, 0xb88663, 0x875f4e]
      : [0xc99c72, 0xd9ae82, 0xb58362, 0xc98b68];

  let idx = 0;
  for (let x = startX; x <= endX; x += step) {
    const h = isAlley ? 6.2 + (idx % 2) * 1.4 : 4.6 + (idx % 3) * 1.3;
    const w = step - 0.35;
    const zPos = isAlley ? -2.9 : -3.9 - (idx % 2) * 0.45;
    const bMat = createToonMaterial(facadePalette[idx % facadePalette.length], { map: wallTex });
    addCelMesh(parent, new THREE.BoxGeometry(w, h, 2.2), bMat, {
      position: [x, h / 2, zPos],
      outline: 1.015,
      castShadow: false,
      receiveShadow: true,
    });

    // Parapet trim
    addCelMesh(parent, new THREE.BoxGeometry(w + 0.18, 0.24, 2.35), createToonMaterial(0x705342), {
      position: [x, h + 0.1, zPos],
      outline: 1.02,
      castShadow: false,
    });

    // Shop awning or shuttered alley window
    if (!isAlley) {
      const awCol = awningPalette[idx % awningPalette.length];
      addCelMesh(parent, new THREE.BoxGeometry(w * 0.68, 0.12, 1.35), createToonMaterial(awCol), {
        position: [x, 2.55, zPos + 1.55],
        rotation: [0.25, 0, 0],
        outline: 1.02,
        castShadow: false,
      });
    } else {
      // Alley drainpipe
      addCelMesh(parent, new THREE.CylinderGeometry(0.08, 0.08, h, 6), createToonMaterial(0x3a3d42), {
        position: [x - w * 0.38, h / 2, zPos + 1.15],
        outline: 1.03,
        castShadow: false,
      });
    }

    // Warm arched window
    const winMat = new THREE.MeshBasicMaterial({
      color: isLane ? 0xffc870 : isAlley ? 0xd99b52 : 0x3b2d26,
    });
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.25), winMat);
    win.position.set(x + 0.8, 3.6, zPos + 1.12);
    parent.add(win);

    idx++;
  }
}

function addCrowds(
  parent: THREE.Group,
  zones: CrowdZoneDef[],
  crowdsOut: { rig: HumanoidRig; phase: number }[],
): void {
  let seed = 0;
  for (const zone of zones) {
    if (zone.variant === 'tea_stall') {
      const stall = buildTeaStall();
      stall.position.set((zone.startX + zone.endX) * 0.5, 0, 0);
      parent.add(stall);
    }
    const spacing = 3.2;
    for (let x = zone.startX + 1.2; x <= zone.endX - 1.2; x += spacing) {
      const arch = (seed % 4) as 0 | 1 | 2 | 3;
      const colVar = ((seed >> 2) % 2) as 0 | 1;
      const rig = createCrowdRig(arch, colVar);
      // Place slightly behind and slightly in front of Kai's Z=0 line so Kai weaves through the crowd!
      const zOff = seed % 3 === 0 ? 0.82 : -0.78 - (seed % 2) * 0.42;
      rig.root.position.set(x, 0, zOff);
      rig.bodyPivot.rotation.y = seed % 2 === 0 ? 0.45 : Math.PI - 0.55;
      parent.add(rig.root);
      crowdsOut.push({ rig, phase: seed * 1.17 });
      seed++;
    }
  }
}

function addObstacles(
  parent: THREE.Group,
  obstacles: ObstacleDef[],
  cloths: AnimatedCloth[],
  chickens: ChickenAnimRef[],
): void {
  for (const obs of obstacles) {
    let mesh: THREE.Group;
    if (obs.kind === 'cart_veg') mesh = buildCartProp('veg');
    else if (obs.kind === 'cart_fruit') mesh = buildCartProp('fruit');
    else if (obs.kind === 'laundry') mesh = buildLaundryLine(cloths);
    else if (obs.kind === 'chicken_cage') mesh = buildChickenCage(obs.x, chickens);
    else mesh = buildWaterTank();

    mesh.position.set(obs.x, obs.y ?? 0, 0);
    parent.add(mesh);
  }
}

export function buildBeatWorld(
  scene: THREE.Scene,
  beat: PlayBeat,
  maxAnisotropy: number,
): WorldRefs {
  const beatRoot = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const crowds: { rig: HumanoidRig; phase: number }[] = [];
  const cloths: AnimatedCloth[] = [];
  const chickens: ChickenAnimRef[] = [];

  const theme: ParallaxTheme =
    beat === 4 || beat === 6 ? 'alley' : beat === 7 ? 'lane' : 'bazaar';

  // Parallax planes attached to beatRoot (engine repositions their X with camera!)
  const skyTex = createParallaxLayerTexture(theme, 'sky', maxAnisotropy);
  const farTex = createParallaxLayerTexture(theme, 'far', maxAnisotropy);
  const midTex = createParallaxLayerTexture(theme, 'mid', maxAnisotropy);
  disposables.push(skyTex, farTex, midTex);

  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, fog: false, depthWrite: false });
  const farMat = new THREE.MeshBasicMaterial({ map: farTex, transparent: true, fog: false, depthWrite: false });
  const midMat = new THREE.MeshBasicMaterial({ map: midTex, transparent: true, fog: false, depthWrite: false });
  disposables.push(skyMat, farMat, midMat);

  const skyGeo = new THREE.PlaneGeometry(92, 46);
  const farGeo = new THREE.PlaneGeometry(84, 34);
  const midGeo = new THREE.PlaneGeometry(76, 26);
  disposables.push(skyGeo, farGeo, midGeo);

  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.position.set(0, 10, -26);
  sky.renderOrder = -3;
  const far = new THREE.Mesh(farGeo, farMat);
  far.position.set(0, 6.2, -19);
  far.renderOrder = -2;
  const mid = new THREE.Mesh(midGeo, midMat);
  mid.position.set(0, 4.4, -12.5);
  mid.renderOrder = -1;

  beatRoot.add(sky, far, mid);

  // Ground length per beat
  const worldLen =
    beat === 2
      ? 45
      : beat === 3
        ? BEAT3_LAYOUT.length + 35
        : beat === 4
          ? 34
          : beat === 5
            ? BEAT5_LAYOUT.length + 35
            : beat === 6
              ? 36
              : BEAT7_LAYOUT.length + 35;

  const groundTex = createCobbleTexture(
    maxAnisotropy,
    beat === 4 || beat === 6 ? 'alley' : beat === 7 ? 'lane' : 'bazaar',
  );
  groundTex.repeat.set(Math.ceil(worldLen / 4), 2);
  const wallTex = createBrickWallTexture(maxAnisotropy, beat !== 4 && beat !== 6);
  disposables.push(groundTex, wallTex);

  // Main street deck (top surface strictly at Y = 0)
  const groundMat = createToonMaterial(0xffffff, { map: groundTex });
  const groundGeo = new THREE.BoxGeometry(worldLen + 30, 1.0, 9.0);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.set(worldLen / 2 - 8, -0.5, -0.6);
  ground.receiveShadow = true;
  beatRoot.add(ground);
  disposables.push(groundMat, groundGeo);

  // Side curb edging along foreground
  const curbGeo = new THREE.BoxGeometry(worldLen + 30, 0.16, 0.55);
  const curbMat = createToonMaterial(beat === 4 || beat === 6 ? 0x453d39 : 0x997352);
  const curb = new THREE.Mesh(curbGeo, curbMat);
  curb.position.set(worldLen / 2 - 8, 0.08, 2.35);
  beatRoot.add(curb);
  disposables.push(curbGeo, curbMat);

  addBazaarBackdropBuildings(beatRoot, -14, worldLen + 14, wallTex, beat === 4 || beat === 6, beat === 7);

  let breadStack: THREE.Group | undefined;
  let crateMesh: THREE.Group | undefined;
  let ropeHanging: THREE.Group | undefined;
  let ropeDropped: THREE.Group | undefined;
  let catTail: THREE.Object3D | undefined;
  let homeDoorGlow: THREE.PointLight | undefined;

  if (beat === 2) {
    // Beat 2: Bazaar Square stealth setup
    for (const hs of BEAT2_LAYOUT.hideSpots) {
      const prop = hs.kind === 'sack_pile' ? buildSackPile() : buildCartProp('veg');
      prop.position.set(hs.x, 0, 0.55);
      beatRoot.add(prop);
    }
    const stall = buildBreadStall();
    stall.group.position.set(BEAT2_LAYOUT.stallX, 0, 0);
    beatRoot.add(stall.group);
    breadStack = stall.breadStack;

    // A couple of customers chatting near Grub's stall
    const cust1 = createCrowdRig(0, 0);
    cust1.root.position.set(BEAT2_LAYOUT.stallX + 2.3, 0, -0.8);
    cust1.bodyPivot.rotation.y = Math.PI - 0.4;
    beatRoot.add(cust1.root);
    crowds.push({ rig: cust1, phase: 0.4 });

    const cat = buildStrayCat();
    cat.group.position.set(6.2, 2.55, -2.5);
    beatRoot.add(cat.group);
    catTail = cat.tail;
  } else if (beat === 3) {
    addObstacles(beatRoot, BEAT3_LAYOUT.obstacles, cloths, chickens);
    addCrowds(beatRoot, BEAT3_LAYOUT.crowds, crowds);
    // Alley entrance arch at 390
    const archMat = createToonMaterial(0x695042);
    addCelMesh(beatRoot, new THREE.BoxGeometry(1.1, 4.5, 1.2), archMat, {
      position: [BEAT3_LAYOUT.length, 2.25, -1.6],
      outline: 1.03,
    });
    addCelMesh(beatRoot, new THREE.BoxGeometry(1.1, 4.5, 1.2), archMat, {
      position: [BEAT3_LAYOUT.length, 2.25, 1.6],
      outline: 1.03,
    });
    addCelMesh(beatRoot, new THREE.BoxGeometry(1.4, 1.0, 4.4), archMat, {
      position: [BEAT3_LAYOUT.length, 4.6, 0],
      outline: 1.03,
    });
  } else if (beat === 4) {
    // Beat 4: Blocked alley crates & lantern framing
    const crateMat = createToonMaterial(0x7c502b);
    addCelMesh(beatRoot, new THREE.BoxGeometry(1.3, 1.2, 1.3), crateMat, { position: [-0.8, 0.6, 0.2], outline: 1.04 });
    addCelMesh(beatRoot, new THREE.BoxGeometry(1.2, 1.8, 1.3), crateMat, { position: [14.2, 0.9, 0.1], outline: 1.04 });
    const cat = buildStrayCat();
    cat.group.position.set(6.5, 2.8, -1.8);
    beatRoot.add(cat.group);
    catTail = cat.tail;
  } else if (beat === 5) {
    // Beat 5: Ladder + 3 Rooftops + Street Crowds + Obstacles + Locked Gate at 470
    const ladder = buildLadder(BEAT5_LAYOUT.roofY);
    ladder.position.set(BEAT5_LAYOUT.ladderX, 0, 0);
    beatRoot.add(ladder);

    const roofTex = createCobbleTexture(maxAnisotropy, 'roof');
    roofTex.repeat.set(14, 1);
    disposables.push(roofTex);
    const roofMat = createToonMaterial(0xffffff, { map: roofTex });
    const wallUnderMat = createToonMaterial(0xb08463, { map: wallTex });
    disposables.push(roofMat, wallUnderMat);

    for (const seg of BEAT5_LAYOUT.roofs) {
      const len = seg.endX - seg.startX;
      const cx = (seg.startX + seg.endX) * 0.5;
      // Roof walking slab (top surface strictly at seg.y)
      const slab = new THREE.Mesh(new THREE.BoxGeometry(len, 0.45, 2.4), roofMat);
      slab.position.set(cx, seg.y - 0.225, -0.15);
      slab.receiveShadow = true;
      slab.castShadow = true;
      beatRoot.add(slab);

      // Low parapet lip on back edge of roof
      addCelMesh(beatRoot, new THREE.BoxGeometry(len, 0.42, 0.24), createToonMaterial(0x876855), {
        position: [cx, seg.y + 0.21, -1.25],
        outline: 1.02,
        castShadow: false,
      });

      // Supporting building columns behind the street lane so street crowd remains visible below!
      const support = new THREE.Mesh(new THREE.BoxGeometry(len - 0.4, seg.y - 0.45, 1.1), wallUnderMat);
      support.position.set(cx, (seg.y - 0.45) / 2, -1.85);
      beatRoot.add(support);
    }

    addObstacles(beatRoot, BEAT5_LAYOUT.obstacles, cloths, chickens);
    addCrowds(beatRoot, BEAT5_LAYOUT.crowds, crowds);

    // Locked gate preview at 470
    const ironMat = createToonMaterial(0x2a2d34);
    for (let i = -3; i <= 3; i++) {
      addCelMesh(beatRoot, new THREE.CylinderGeometry(0.05, 0.05, 3.6, 6), ironMat, {
        position: [BEAT5_LAYOUT.length, 1.8, i * 0.38],
        outline: 1.02,
      });
    }
  } else if (beat === 6) {
    // Beat 6: Locked Gate Puzzle (13 u courtyard)
    // Pushable wooden crate
    crateMesh = new THREE.Group();
    const crateWood = createToonMaterial(0xa86f38);
    const ironBracket = createToonMaterial(0x3a3634);
    addCelMesh(
      crateMesh,
      new THREE.BoxGeometry(BEAT6_LAYOUT.crateWidth, BEAT6_LAYOUT.crateHeight, 1.15),
      crateWood,
      { position: [0, BEAT6_LAYOUT.crateHeight / 2, 0], outline: 1.04 },
    );
    addCelMesh(crateMesh, new THREE.BoxGeometry(BEAT6_LAYOUT.crateWidth + 0.06, 0.14, 1.2), ironBracket, {
      position: [0, 0.18, 0],
      outline: 1.02,
    });
    addCelMesh(crateMesh, new THREE.BoxGeometry(BEAT6_LAYOUT.crateWidth + 0.06, 0.14, 1.2), ironBracket, {
      position: [0, BEAT6_LAYOUT.crateHeight - 0.18, 0],
      outline: 1.02,
    });
    crateMesh.position.set(BEAT6_LAYOUT.crateStartX, 0, 0);
    beatRoot.add(crateMesh);

    // High stone wall (2.55 u tall — too tall for single jump from ground!)
    const stoneMat = createToonMaterial(0x8a7262, { map: wallTex });
    addCelMesh(
      beatRoot,
      new THREE.BoxGeometry(BEAT6_LAYOUT.wallWidth, BEAT6_LAYOUT.wallHeight, 2.2),
      stoneMat,
      { position: [BEAT6_LAYOUT.wallX, BEAT6_LAYOUT.wallHeight / 2, 0], outline: 1.02 },
    );

    // Overhead rope + heavy hanging laundry bundle above wall/gate path
    ropeHanging = new THREE.Group();
    const ropeMat = createToonMaterial(0xd9c291);
    addCelMesh(ropeHanging, new THREE.CylinderGeometry(0.035, 0.035, 2.4, 6), ropeMat, {
      position: [BEAT6_LAYOUT.ropeX, 4.0, 0.1],
      outline: 1.02,
    });
    // Pulley crossbar overhead
    addCelMesh(ropeHanging, new THREE.BoxGeometry(4.4, 0.16, 0.25), createToonMaterial(0x5c3e26), {
      position: [BEAT6_LAYOUT.ropeX - 0.8, 5.1, 0],
      outline: 1.02,
    });
    // Heavy bundled laundry suspended over gate approach (at x = wallX - 2.0)
    const bundleColors = [0xd94848, 0xf2ba44, 0x3f8a88];
    bundleColors.forEach((col, i) => {
      addCelMesh(ropeHanging!, new THREE.BoxGeometry(0.95, 0.75, 0.8), createToonMaterial(col), {
        position: [BEAT6_LAYOUT.wallX - 1.9 + i * 0.22, 4.25 - i * 0.14, (i - 1) * 0.22],
        rotation: [0.1 * i, 0.2, -0.1 * i],
        outline: 1.04,
      });
    });
    beatRoot.add(ropeHanging);

    // Dropped laundry pile (revealed when rope is pulled!)
    ropeDropped = new THREE.Group();
    bundleColors.forEach((col, i) => {
      addCelMesh(ropeDropped!, new THREE.SphereGeometry(0.65, 9, 7), createToonMaterial(col), {
        position: [BEAT6_LAYOUT.wallX - 2.1 + i * 0.45, 0.38, (i - 1) * 0.28],
        scale: [1.3, 0.65, 1.1],
        outline: 1.04,
      });
    });
    ropeDropped.visible = false;
    beatRoot.add(ropeDropped);

    // Locked iron gate at x = 11.2 (blocks low path, Kai drops over wall behind it)
    const ironMat = createToonMaterial(0x282c33);
    addCelMesh(beatRoot, new THREE.BoxGeometry(0.24, 3.6, 2.6), ironMat, {
      position: [BEAT6_LAYOUT.gateX, 1.8, -1.2],
      outline: 1.02,
    });
    for (let i = -3; i <= 3; i++) {
      addCelMesh(beatRoot, new THREE.CylinderGeometry(0.045, 0.045, 3.5, 6), ironMat, {
        position: [BEAT6_LAYOUT.gateX, 1.75, i * 0.35],
        outline: 1.02,
      });
    }
    // Golden padlock detail
    addCelMesh(beatRoot, new THREE.BoxGeometry(0.24, 0.3, 0.24), createToonMaterial(0xe3ae3b), {
      position: [BEAT6_LAYOUT.gateX - 0.12, 1.45, 0.2],
      outline: 1.06,
    });
  } else if (beat === 7) {
    // Beat 7: Home Lane
    addObstacles(beatRoot, BEAT7_LAYOUT.obstacles, cloths, chickens);
    addCrowds(beatRoot, BEAT7_LAYOUT.crowds, crowds);

    // Warm glowing home door at x = 210
    const house = new THREE.Group();
    house.position.set(BEAT7_LAYOUT.doorX + 1.2, 0, 0);
    addCelMesh(house, new THREE.BoxGeometry(4.2, 5.2, 3.2), createToonMaterial(0x9c6e54, { map: wallTex }), {
      position: [1.2, 2.6, -0.4],
      outline: 1.02,
    });
    // Glowing doorway recessed frame
    const doorGlowMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
    const doorway = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.35), doorGlowMat);
    doorway.position.set(-0.92, 1.18, 0);
    doorway.rotation.y = -Math.PI / 2;
    house.add(doorway);
    // Warm wooden door leaf slightly ajar
    addCelMesh(house, new THREE.BoxGeometry(0.14, 2.35, 1.2), createToonMaterial(0x6e4124), {
      position: [-1.1, 1.18, 0.55],
      rotation: [0, 0.42, 0],
      outline: 1.04,
    });
    homeDoorGlow = new THREE.PointLight(0xffb854, 8, 16);
    homeDoorGlow.position.set(-2.0, 2.1, 0.5);
    house.add(homeDoorGlow);
    beatRoot.add(house);
  }

  scene.add(beatRoot);

  return {
    beatRoot,
    parallaxLayers: { sky, far, mid },
    crowds,
    cloths,
    chickens,
    catTail,
    breadStack,
    crateMesh,
    ropeHanging,
    ropeDropped,
    homeDoorGlow,
    disposables,
  };
}

export function disposeBeatWorld(scene: THREE.Scene, refs: WorldRefs | null): void {
  if (!refs) return;
  scene.remove(refs.beatRoot);
  refs.beatRoot.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
    }
  });
  for (const d of refs.disposables) {
    d.dispose();
  }
}
