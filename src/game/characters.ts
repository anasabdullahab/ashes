import * as THREE from 'three';
import { addCelMesh, createContactShadow, createToonMaterial } from './materials';
import { GrubAnimState, KaiAnimState, ShopBoyAnimState } from './types';

export interface HumanoidRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  leftForearm: THREE.Group;
  rightArm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  leftShin: THREE.Group;
  rightLeg: THREE.Group;
  rightShin: THREE.Group;
  shadow: THREE.Mesh;
  materials: THREE.MeshToonMaterial[];
  rotiBundle?: THREE.Group;
  tangledCloth?: THREE.Group;
  eyeIndicator?: {
    group: THREE.Group;
    openMesh: THREE.Group;
    closedMesh: THREE.Group;
  };
  weapon?: THREE.Group;
  runCycle: number;
  facing: number;
}

function buildHeadAndEyes(
  head: THREE.Group,
  skinMat: THREE.MeshToonMaterial,
  hairMat: THREE.MeshToonMaterial,
  scale = 1,
  style: 'kai' | 'grub' | 'shopboy' | 'man' | 'woman' | 'elder' | 'kid',
): void {
  // Base head sphere
  const headGeo = new THREE.SphereGeometry(0.21 * scale, 12, 10);
  addCelMesh(head, headGeo, skinMat, { position: [0, 0.2 * scale, 0], outline: 1.07 });

  // Anime eyes (placed on +X face since characters look along +X in side-scrolling view,
  // with slight 3/4 turn toward camera +Z so faces read clearly!)
  const eyeWhite = createToonMaterial(0xfbf7f0);
  const pupilMat = createToonMaterial(0x1b1411);
  const eyeGeo = new THREE.BoxGeometry(0.03 * scale, 0.055 * scale, 0.055 * scale);
  const pupilGeo = new THREE.BoxGeometry(0.034 * scale, 0.035 * scale, 0.03 * scale);
  for (const zOff of [-0.075, 0.075]) {
    const e = new THREE.Mesh(eyeGeo, eyeWhite);
    e.position.set(0.18 * scale, 0.21 * scale, zOff * scale);
    head.add(e);
    const p = new THREE.Mesh(pupilGeo, pupilMat);
    p.position.set(0.195 * scale, 0.205 * scale, zOff * scale);
    head.add(p);
  }

  // Distinct hair / headgear per character
  if (style === 'kai') {
    // Messy dark windswept anime hair tufts
    const capGeo = new THREE.SphereGeometry(0.225 * scale, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6);
    addCelMesh(head, capGeo, hairMat, { position: [-0.01, 0.22 * scale, 0], outline: 1.06 });
    const spikeGeo = new THREE.ConeGeometry(0.075 * scale, 0.19 * scale, 6);
    const spikes: [number, number, number, number, number][] = [
      [-0.14, 0.36, 0, 0, 0.7],
      [-0.04, 0.41, 0.06, 0.2, 0.25],
      [0.08, 0.39, -0.05, -0.2, -0.35],
      [0.14, 0.33, 0.08, 0.3, -0.8],
      [-0.17, 0.27, -0.06, -0.2, 1.15],
    ];
    for (const [sx, sy, sz, rx, rz] of spikes) {
      addCelMesh(head, spikeGeo, hairMat, {
        position: [sx * scale, sy * scale, sz * scale],
        rotation: [rx, 0, rz],
        outline: 1.06,
      });
    }
  } else if (style === 'grub') {
    // Saffron merchant turban + bushy mustache + fierce eyebrows
    const turbanMat = createToonMaterial(0xd98a2b);
    const turbanGeo = new THREE.TorusGeometry(0.19 * scale, 0.085 * scale, 8, 14);
    addCelMesh(head, turbanGeo, turbanMat, {
      position: [-0.01, 0.32 * scale, 0],
      rotation: [Math.PI / 2, 0.1, 0],
      outline: 1.06,
    });
    const domeGeo = new THREE.SphereGeometry(0.18 * scale, 10, 8);
    addCelMesh(head, domeGeo, turbanMat, {
      position: [-0.01, 0.34 * scale, 0],
      scale: [1, 0.72, 1],
      outline: 1.06,
    });
    // Thick curled mustache
    const stacheGeo = new THREE.BoxGeometry(0.08 * scale, 0.055 * scale, 0.24 * scale);
    addCelMesh(head, stacheGeo, hairMat, { position: [0.19 * scale, 0.12 * scale, 0], outline: 1.05 });
    // Angry slanted brow
    const browGeo = new THREE.BoxGeometry(0.04 * scale, 0.03 * scale, 0.21 * scale);
    addCelMesh(head, browGeo, hairMat, {
      position: [0.19 * scale, 0.26 * scale, 0],
      rotation: [0, 0, -0.15],
      outline: 1.03,
    });
  } else if (style === 'shopboy') {
    // Tied cloth headband + swept hair
    const bandMat = createToonMaterial(0xc83e2b);
    const capGeo = new THREE.SphereGeometry(0.22 * scale, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
    addCelMesh(head, capGeo, hairMat, { position: [-0.01, 0.22 * scale, 0], outline: 1.06 });
    const bandGeo = new THREE.CylinderGeometry(0.222 * scale, 0.222 * scale, 0.065 * scale, 12);
    addCelMesh(head, bandGeo, bandMat, { position: [0, 0.28 * scale, 0], outline: 1.04 });
    const tailGeo = new THREE.BoxGeometry(0.18 * scale, 0.045 * scale, 0.04 * scale);
    addCelMesh(head, tailGeo, bandMat, {
      position: [-0.26 * scale, 0.25 * scale, 0.03],
      rotation: [0, 0, 0.35],
      outline: 1.04,
    });
  } else if (style === 'woman') {
    const shawlMat = createToonMaterial(0xd45058);
    const hoodGeo = new THREE.SphereGeometry(0.24 * scale, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.7);
    addCelMesh(head, hoodGeo, shawlMat, {
      position: [-0.03 * scale, 0.21 * scale, 0],
      rotation: [0, 0, 0.28],
      outline: 1.05,
    });
  } else if (style === 'elder') {
    const whiteHair = createToonMaterial(0xe6dfd3);
    const capGeo = new THREE.CylinderGeometry(0.18 * scale, 0.2 * scale, 0.1 * scale, 10);
    addCelMesh(head, capGeo, createToonMaterial(0xf0eadf), {
      position: [0, 0.36 * scale, 0],
      outline: 1.05,
    });
    const beardGeo = new THREE.ConeGeometry(0.11 * scale, 0.2 * scale, 8);
    addCelMesh(head, beardGeo, whiteHair, {
      position: [0.14 * scale, 0.05 * scale, 0],
      rotation: [0, 0, Math.PI],
      outline: 1.05,
    });
  } else {
    const capGeo = new THREE.SphereGeometry(0.22 * scale, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
    addCelMesh(head, capGeo, hairMat, { position: [-0.01, 0.22 * scale, 0], outline: 1.05 });
  }
}

function createBaseHumanoid(config: {
  heightScale: number;
  widthScale: number;
  skinColor: number;
  hairColor: number;
  shirtColor: number;
  pantsColor: number;
  accentColor: number;
  style: 'kai' | 'grub' | 'shopboy' | 'man' | 'woman' | 'elder' | 'kid';
}): HumanoidRig {
  const { heightScale: hs, widthScale: ws } = config;
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = createToonMaterial(config.skinColor);
  const hairMat = createToonMaterial(config.hairColor);
  const shirtMat = createToonMaterial(config.shirtColor);
  const pantsMat = createToonMaterial(config.pantsColor);
  const accentMat = createToonMaterial(config.accentColor);
  const shoeMat = createToonMaterial(0x3a281e);
  const materials = [skinMat, hairMat, shirtMat, pantsMat, accentMat, shoeMat];

  const hipHeight = 0.78 * hs;
  const hips = new THREE.Group();
  hips.position.y = hipHeight;
  bodyPivot.add(hips);

  // Pelvis / Kurta hem
  const pelvisGeo = new THREE.CylinderGeometry(0.18 * ws, 0.22 * ws, 0.24 * hs, 8);
  addCelMesh(hips, pelvisGeo, shirtMat, { position: [0, -0.02 * hs, 0], outline: 1.06 });
  // Waist sash
  const sashGeo = new THREE.CylinderGeometry(0.195 * ws, 0.195 * ws, 0.08 * hs, 8);
  addCelMesh(hips, sashGeo, accentMat, { position: [0, 0.07 * hs, 0], outline: 1.05 });

  // Torso
  const torso = new THREE.Group();
  torso.position.y = 0.1 * hs;
  hips.add(torso);

  const chestGeo = new THREE.CylinderGeometry(0.22 * ws, 0.18 * ws, 0.46 * hs, 8);
  addCelMesh(torso, chestGeo, shirtMat, { position: [0, 0.23 * hs, 0], outline: 1.06 });

  if (config.style === 'grub') {
    // Round merchant belly & flour-dusted apron
    const bellyGeo = new THREE.SphereGeometry(0.27 * ws, 10, 8);
    addCelMesh(torso, bellyGeo, accentMat, {
      position: [0.09 * ws, 0.16 * hs, 0],
      scale: [0.85, 1.0, 0.95],
      outline: 1.05,
    });
  } else if (config.style === 'kai') {
    // Collar scarf / ragged shawl detail
    const scarfGeo = new THREE.TorusGeometry(0.14 * ws, 0.045 * ws, 6, 10);
    addCelMesh(torso, scarfGeo, accentMat, {
      position: [0, 0.44 * hs, 0],
      rotation: [Math.PI / 2, 0.12, 0],
      outline: 1.05,
    });
  } else if (config.style === 'woman') {
    // Draped dupatta sash across chest
    const drapeGeo = new THREE.BoxGeometry(0.32 * ws, 0.44 * hs, 0.16 * ws);
    addCelMesh(torso, drapeGeo, accentMat, {
      position: [0.03, 0.2 * hs, 0.1 * ws],
      rotation: [0, 0, 0.2],
      outline: 1.05,
    });
  }

  // Head
  const head = new THREE.Group();
  head.position.y = 0.48 * hs;
  torso.add(head);
  buildHeadAndEyes(head, skinMat, hairMat, Math.max(0.82, hs * 0.96), config.style);

  // Arms (upper + forearm)
  const buildArm = (zSide: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(0, 0.41 * hs, zSide * 0.25 * ws);
    torso.add(shoulder);

    const upperGeo = new THREE.CapsuleGeometry(0.068 * ws, 0.18 * hs, 5, 8);
    addCelMesh(shoulder, upperGeo, shirtMat, { position: [0, -0.14 * hs, 0], outline: 1.07 });

    const forearm = new THREE.Group();
    forearm.position.y = -0.27 * hs;
    shoulder.add(forearm);

    const lowerGeo = new THREE.CapsuleGeometry(0.056 * ws, 0.17 * hs, 5, 8);
    addCelMesh(forearm, lowerGeo, skinMat, { position: [0, -0.12 * hs, 0], outline: 1.07 });

    const handGeo = new THREE.SphereGeometry(0.062 * ws, 7, 7);
    addCelMesh(forearm, handGeo, skinMat, { position: [0, -0.24 * hs, 0], outline: 1.07 });

    return { shoulder, forearm };
  };

  const leftArmSet = buildArm(1);
  const rightArmSet = buildArm(-1);

  // Legs (thigh + shin + foot)
  const buildLeg = (zSide: number) => {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(0, -0.06 * hs, zSide * 0.11 * ws);
    hips.add(hipJoint);

    const thighGeo = new THREE.CapsuleGeometry(0.082 * ws, 0.22 * hs, 5, 8);
    addCelMesh(hipJoint, thighGeo, pantsMat, { position: [0, -0.18 * hs, 0], outline: 1.07 });

    const shin = new THREE.Group();
    shin.position.y = -0.35 * hs;
    hipJoint.add(shin);

    const calfGeo = new THREE.CapsuleGeometry(0.066 * ws, 0.22 * hs, 5, 8);
    addCelMesh(shin, calfGeo, pantsMat, { position: [0, -0.17 * hs, 0], outline: 1.07 });

    const footGeo = new THREE.BoxGeometry(0.22 * ws, 0.08 * hs, 0.11 * ws);
    addCelMesh(shin, footGeo, shoeMat, { position: [0.05 * ws, -0.34 * hs, 0], outline: 1.06 });

    return { hipJoint, shin };
  };

  const leftLegSet = buildLeg(1);
  const rightLegSet = buildLeg(-1);

  const shadow = createContactShadow(0.45 * ws, 0.32 * ws);
  root.add(shadow);

  // Slight 3/4 yaw toward camera so 3D character reads expressively in 2.5D side-scroll
  bodyPivot.rotation.y = 0.24;

  return {
    root,
    bodyPivot,
    hips,
    torso,
    head,
    leftArm: leftArmSet.shoulder,
    leftForearm: leftArmSet.forearm,
    rightArm: rightArmSet.shoulder,
    rightForearm: rightArmSet.forearm,
    leftLeg: leftLegSet.hipJoint,
    leftShin: leftLegSet.shin,
    rightLeg: rightLegSet.hipJoint,
    rightShin: rightLegSet.shin,
    shadow,
    materials,
    runCycle: 0,
    facing: 1,
  };
}

export function createKaiRig(): HumanoidRig {
  const rig = createBaseHumanoid({
    heightScale: 0.94,
    widthScale: 0.9,
    skinColor: 0xc98b60,
    hairColor: 0x1e191a,
    shirtColor: 0x3b637c, // Dusty Ashpur indigo kurta
    pantsColor: 0x3f342d,
    accentColor: 0xd9873b, // Saffron-ochre neck cloth
    style: 'kai',
  });

  // Cloth-wrapped 3-roti bundle tucked under Kai's left arm when grabbed
  const bundle = new THREE.Group();
  const clothMat = createToonMaterial(0xede0c8);
  const rotiMat = createToonMaterial(0xd99b43);
  addCelMesh(bundle, new THREE.CylinderGeometry(0.14, 0.15, 0.12, 10), clothMat, {
    rotation: [0, 0, Math.PI / 2],
    outline: 1.07,
  });
  addCelMesh(bundle, new THREE.CylinderGeometry(0.12, 0.12, 0.05, 10), rotiMat, {
    position: [0.06, 0.02, 0],
    rotation: [0, 0, Math.PI / 2],
    outline: 1.06,
  });
  bundle.position.set(0.12, -0.14, 0.08);
  bundle.visible = false;
  rig.leftForearm.add(bundle);
  rig.rotiBundle = bundle;

  return rig;
}

export function createGrubRig(): HumanoidRig {
  const rig = createBaseHumanoid({
    heightScale: 1.18,
    widthScale: 1.38,
    skinColor: 0xbe7e52,
    hairColor: 0x221814,
    shirtColor: 0x7d2926, // Deep maroon tunic
    pantsColor: 0x3a2e28,
    accentColor: 0xefe3ce, // Baker apron
    style: 'grub',
  });

  // Wooden rolling pin / paddle in right hand
  const weapon = new THREE.Group();
  const woodMat = createToonMaterial(0x9e693b);
  addCelMesh(weapon, new THREE.CylinderGeometry(0.045, 0.055, 0.62, 8), woodMat, {
    position: [0.18, -0.24, 0],
    rotation: [0, 0, -Math.PI / 2.6],
    outline: 1.06,
  });
  rig.rightForearm.add(weapon);
  rig.weapon = weapon;

  // Tangled cloth draped over Grub's head (for Beat 6 rope trap)
  const tangled = new THREE.Group();
  addCelMesh(tangled, new THREE.BoxGeometry(0.65, 0.55, 0.52), createToonMaterial(0xd94848), {
    position: [0, 0.25, 0],
    rotation: [0.1, 0.2, 0.15],
    outline: 1.05,
  });
  addCelMesh(tangled, new THREE.BoxGeometry(0.58, 0.35, 0.46), createToonMaterial(0xe3b13b), {
    position: [0.1, 0.04, 0.12],
    rotation: [-0.2, -0.1, 0.25],
    outline: 1.05,
  });
  tangled.visible = false;
  rig.head.add(tangled);
  rig.tangledCloth = tangled;

  // Floating 3D Eye icon over Grub's head for Beat 2 stealth
  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(0, 2.35, 0);
  const openMesh = new THREE.Group();
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xfff4e0 });
  const irisMat = new THREE.MeshBasicMaterial({ color: 0xd93829 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x160e0b });
  const eyeRing = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), scleraMat);
  eyeRing.scale.set(1.35, 0.85, 0.35);
  openMesh.add(eyeRing);
  const iris = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.18, 12), irisMat);
  iris.rotation.x = Math.PI / 2;
  iris.position.z = 0.04;
  openMesh.add(iris);
  const pupil = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 10), pupilMat);
  pupil.rotation.x = Math.PI / 2;
  pupil.position.z = 0.05;
  openMesh.add(pupil);

  const closedMesh = new THREE.Group();
  const lidMat = new THREE.MeshBasicMaterial({ color: 0x2c2523 });
  const lid = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 14, Math.PI), lidMat);
  lid.rotation.z = Math.PI;
  lid.position.y = 0.08;
  closedMesh.add(lid);

  eyeGroup.add(openMesh);
  eyeGroup.add(closedMesh);
  eyeGroup.visible = false;
  rig.root.add(eyeGroup);
  rig.eyeIndicator = { group: eyeGroup, openMesh, closedMesh };

  return rig;
}

export function createShopBoyRig(variant: 0 | 1): HumanoidRig {
  const rig = createBaseHumanoid({
    heightScale: 1.02,
    widthScale: 1.0,
    skinColor: variant === 0 ? 0xc28358 : 0xb3744b,
    hairColor: 0x1a1514,
    shirtColor: variant === 0 ? 0xa3432e : 0x4c6b45,
    pantsColor: 0x2e2926,
    accentColor: variant === 0 ? 0xe0a243 : 0xc95a38,
    style: 'shopboy',
  });

  // Wooden lathi stick
  const stick = new THREE.Group();
  const stickMat = createToonMaterial(0x7c512c);
  addCelMesh(stick, new THREE.CylinderGeometry(0.032, 0.036, 1.08, 8), stickMat, {
    position: [0.34, -0.18, 0],
    rotation: [0, 0, -Math.PI / 2.3],
    outline: 1.06,
  });
  rig.rightForearm.add(stick);
  rig.weapon = stick;

  return rig;
}

export function createCrowdRig(
  archetype: 0 | 1 | 2 | 3,
  colorVariant: 0 | 1,
): HumanoidRig {
  const palettes = [
    [
      { shirt: 0xd17e3a, pants: 0x453a34, accent: 0xead8b8, style: 'man' as const, hs: 1.05, ws: 1.02 },
      { shirt: 0x3b7a78, pants: 0x3a322d, accent: 0xdf9f44, style: 'man' as const, hs: 1.03, ws: 1.0 },
    ],
    [
      { shirt: 0xc94954, pants: 0x6e2b38, accent: 0xf0be54, style: 'woman' as const, hs: 0.98, ws: 0.94 },
      { shirt: 0x49689c, pants: 0x2e3b5c, accent: 0xe68452, style: 'woman' as const, hs: 0.99, ws: 0.94 },
    ],
    [
      { shirt: 0xded5c5, pants: 0x5c534a, accent: 0x996d49, style: 'elder' as const, hs: 0.96, ws: 0.92 },
      { shirt: 0xb8a386, pants: 0x47413c, accent: 0x7a573d, style: 'elder' as const, hs: 0.95, ws: 0.92 },
    ],
    [
      { shirt: 0xe0a23b, pants: 0x3c4b59, accent: 0xc94a38, style: 'kid' as const, hs: 0.72, ws: 0.76 },
      { shirt: 0x5c8f5c, pants: 0x4a3d33, accent: 0xe8bc4f, style: 'kid' as const, hs: 0.74, ws: 0.78 },
    ],
  ];

  const spec = palettes[archetype][colorVariant];
  return createBaseHumanoid({
    heightScale: spec.hs,
    widthScale: spec.ws,
    skinColor: colorVariant === 0 ? 0xc4865c : 0xb5764e,
    hairColor: 0x1e1918,
    shirtColor: spec.shirt,
    pantsColor: spec.pants,
    accentColor: spec.accent,
    style: spec.style,
  });
}

export function setRigFlash(rig: HumanoidRig, whiteAmount: number): void {
  for (const m of rig.materials) {
    if (whiteAmount > 0.01) {
      m.emissive.setHex(0xfff4e0);
      m.emissiveIntensity = whiteAmount * 1.15;
    } else {
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0;
    }
  }
}

function resetPose(rig: HumanoidRig, hipBase: number): void {
  rig.hips.position.set(0, hipBase, 0);
  rig.hips.rotation.set(0, 0, 0);
  rig.torso.rotation.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
  rig.leftArm.rotation.set(0, 0, 0);
  rig.leftForearm.rotation.set(0, 0, 0);
  rig.rightArm.rotation.set(0, 0, 0);
  rig.rightForearm.rotation.set(0, 0, 0);
  rig.leftLeg.rotation.set(0, 0, 0);
  rig.leftShin.rotation.set(0, 0, 0);
  rig.rightLeg.rotation.set(0, 0, 0);
  rig.rightShin.rotation.set(0, 0, 0);
  rig.bodyPivot.scale.set(1, 1, 1);
}

export function updateKaiAnimation(
  rig: HumanoidRig,
  state: KaiAnimState,
  moveSpeed: number,
  stateTime: number,
  dt: number,
  facingRight: boolean,
  hasRotis: boolean,
): void {
  const hipBase = 0.78 * 0.94;
  resetPose(rig, hipBase);

  const targetYaw = facingRight ? 0.24 : Math.PI - 0.24;
  rig.bodyPivot.rotation.y = THREE.MathUtils.damp(rig.bodyPivot.rotation.y, targetYaw, 18, dt);

  if (rig.rotiBundle) {
    rig.rotiBundle.visible = hasRotis;
  }

  // Tie run/walk stride frequency directly to world movement speed so feet never slide
  if (state === 'sprint' || state === 'look_back_run' || state === 'tired_run') {
    rig.runCycle += dt * Math.max(2.0, moveSpeed) * 2.15;
    const c = rig.runCycle;
    const s = Math.sin(c);
    const cos = Math.cos(c);
    const lean = state === 'tired_run' ? -0.34 : -0.25;
    rig.hips.position.y = hipBase + Math.abs(cos) * 0.1 - 0.04;
    rig.torso.rotation.z = lean;
    rig.leftLeg.rotation.z = s * 0.95;
    rig.leftShin.rotation.z = Math.min(0, -Math.max(0, -cos) * 1.15 - 0.15);
    rig.rightLeg.rotation.z = -s * 0.95;
    rig.rightShin.rotation.z = Math.min(0, -Math.max(0, cos) * 1.15 - 0.15);

    if (hasRotis) {
      // Tuck left arm holding bread bundle tightly against chest
      rig.leftArm.rotation.z = 0.55;
      rig.leftForearm.rotation.z = 1.1;
    } else {
      rig.leftArm.rotation.z = -s * 0.9;
      rig.leftForearm.rotation.z = 0.85;
    }
    rig.rightArm.rotation.z = s * 0.95;
    rig.rightForearm.rotation.z = 0.95;

    if (state === 'look_back_run') {
      rig.head.rotation.y = -0.75;
    } else if (state === 'tired_run') {
      rig.head.rotation.z = -0.22 + Math.sin(c * 0.5) * 0.08;
    }
  } else if (state === 'walk' || state === 'sneak') {
    rig.runCycle += dt * Math.max(1.2, Math.abs(moveSpeed)) * 2.4;
    const s = Math.sin(rig.runCycle);
    const sneakDip = state === 'sneak' ? 0.18 : 0;
    rig.hips.position.y = hipBase - sneakDip + Math.abs(Math.cos(rig.runCycle)) * 0.04;
    rig.torso.rotation.z = state === 'sneak' ? -0.42 : -0.08;
    rig.leftLeg.rotation.z = s * 0.55;
    rig.rightLeg.rotation.z = -s * 0.55;
    rig.leftShin.rotation.z = state === 'sneak' ? -0.5 : -0.1;
    rig.rightShin.rotation.z = state === 'sneak' ? -0.5 : -0.1;
    rig.leftArm.rotation.z = hasRotis ? 0.5 : -s * 0.45;
    rig.leftForearm.rotation.z = hasRotis ? 1.05 : 0.35;
    rig.rightArm.rotation.z = s * 0.45;
    rig.rightForearm.rotation.z = 0.35;
  } else if (state === 'hide_crouch') {
    rig.hips.position.y = hipBase - 0.32;
    rig.torso.rotation.z = -0.55;
    rig.leftLeg.rotation.z = 0.95;
    rig.leftShin.rotation.z = -1.6;
    rig.rightLeg.rotation.z = 0.7;
    rig.rightShin.rotation.z = -1.45;
    rig.leftArm.rotation.z = 0.4;
    rig.leftForearm.rotation.z = 0.85;
    rig.rightArm.rotation.z = 0.35;
    rig.rightForearm.rotation.z = 0.8;
    rig.head.rotation.z = 0.38;
  } else if (state === 'hop_jump' || state === 'parkour_jump' || state === 'air_tuck') {
    rig.bodyPivot.scale.set(0.92, 1.08, 0.94);
    rig.torso.rotation.z = -0.22;
    rig.leftLeg.rotation.z = 0.9;
    rig.leftShin.rotation.z = -1.25;
    rig.rightLeg.rotation.z = -0.35;
    rig.rightShin.rotation.z = -0.75;
    rig.rightArm.rotation.z = 1.25;
    rig.rightForearm.rotation.z = 0.45;
    rig.leftArm.rotation.z = hasRotis ? 0.55 : -0.75;
    rig.leftForearm.rotation.z = hasRotis ? 1.15 : 0.5;
  } else if (state === 'fall' || state === 'drop_down') {
    rig.torso.rotation.z = -0.12;
    rig.leftLeg.rotation.z = 0.3;
    rig.leftShin.rotation.z = -0.4;
    rig.rightLeg.rotation.z = -0.25;
    rig.rightShin.rotation.z = -0.35;
    rig.rightArm.rotation.z = 1.7;
    rig.leftArm.rotation.z = hasRotis ? 0.55 : 1.5;
  } else if (state === 'slide') {
    // Low baseball/parkour slide under laundry lines
    rig.hips.position.y = 0.24;
    rig.hips.rotation.z = 1.18;
    rig.torso.rotation.z = -0.2;
    rig.head.rotation.z = -0.75;
    rig.leftLeg.rotation.z = 0.15;
    rig.leftShin.rotation.z = -0.15;
    rig.rightLeg.rotation.z = 0.65;
    rig.rightShin.rotation.z = -1.1;
    rig.rightArm.rotation.z = -0.8;
    rig.leftArm.rotation.z = hasRotis ? 0.6 : 0.9;
  } else if (state === 'climb_ladder' || state === 'climb_up') {
    const c = stateTime * 11;
    const s = Math.sin(c);
    rig.bodyPivot.rotation.y = 0; // Face ladder
    rig.torso.rotation.z = -0.06;
    rig.leftArm.rotation.z = 1.6 + s * 0.55;
    rig.rightArm.rotation.z = 1.6 - s * 0.55;
    rig.leftForearm.rotation.z = 0.65;
    rig.rightForearm.rotation.z = 0.65;
    rig.leftLeg.rotation.z = 0.4 - s * 0.55;
    rig.rightLeg.rotation.z = 0.4 + s * 0.55;
    rig.leftShin.rotation.z = -0.7;
    rig.rightShin.rotation.z = -0.7;
  } else if (state === 'fight_idle') {
    const b = Math.sin(stateTime * 6.5);
    rig.hips.position.y = hipBase - 0.08 + b * 0.025;
    rig.torso.rotation.z = -0.14;
    rig.leftLeg.rotation.z = 0.35;
    rig.leftShin.rotation.z = -0.4;
    rig.rightLeg.rotation.z = -0.32;
    rig.rightShin.rotation.z = -0.25;
    rig.leftArm.rotation.z = 0.85;
    rig.leftForearm.rotation.z = 1.15;
    rig.rightArm.rotation.z = 0.65 + b * 0.08;
    rig.rightForearm.rotation.z = 1.25;
  } else if (state === 'push_1' || state === 'push_2') {
    const thrust = Math.sin(Math.min(1, stateTime / 0.22) * Math.PI);
    rig.hips.position.y = hipBase - 0.07;
    rig.torso.rotation.z = -0.28 * thrust;
    rig.rightArm.rotation.z = state === 'push_1' ? 1.55 * thrust + 0.3 : 0.3;
    rig.rightForearm.rotation.z = 0.25;
    rig.leftArm.rotation.z = state === 'push_2' ? 1.6 * thrust + 0.3 : 0.4;
    rig.leftForearm.rotation.z = 0.25;
    rig.leftLeg.rotation.z = 0.45;
    rig.rightLeg.rotation.z = -0.45;
  } else if (state === 'kick') {
    const snap = Math.sin(Math.min(1, stateTime / 0.3) * Math.PI);
    rig.hips.position.y = hipBase + 0.06 * snap;
    rig.torso.rotation.z = 0.35 * snap;
    rig.rightLeg.rotation.z = 1.75 * snap;
    rig.rightShin.rotation.z = -0.15;
    rig.leftLeg.rotation.z = -0.2;
    rig.rightArm.rotation.z = -0.7;
    rig.leftArm.rotation.z = 0.9;
  } else if (state === 'dodge_roll') {
    const progress = Math.min(1, stateTime / 0.38);
    rig.hips.position.y = 0.42;
    rig.hips.rotation.z = -progress * Math.PI * 2;
    rig.leftLeg.rotation.z = 1.1;
    rig.leftShin.rotation.z = -1.6;
    rig.rightLeg.rotation.z = 1.1;
    rig.rightShin.rotation.z = -1.6;
    rig.leftArm.rotation.z = 0.9;
    rig.rightArm.rotation.z = 0.9;
  } else if (state === 'push_crate') {
    rig.runCycle += dt * Math.max(0.8, Math.abs(moveSpeed)) * 2.5;
    const s = Math.sin(rig.runCycle);
    rig.hips.position.y = hipBase - 0.14;
    rig.torso.rotation.z = -0.52;
    rig.leftArm.rotation.z = 1.45;
    rig.rightArm.rotation.z = 1.45;
    rig.leftForearm.rotation.z = 0.2;
    rig.rightForearm.rotation.z = 0.2;
    rig.leftLeg.rotation.z = s * 0.45;
    rig.rightLeg.rotation.z = -s * 0.45;
  } else if (state === 'pull_rope' || state === 'grab') {
    const tug = Math.sin(Math.min(1, stateTime / 0.35) * Math.PI);
    rig.torso.rotation.z = state === 'pull_rope' ? 0.22 * tug : -0.35 * tug;
    rig.leftArm.rotation.z = state === 'pull_rope' ? 2.4 - 0.7 * tug : 1.15 * tug;
    rig.rightArm.rotation.z = state === 'pull_rope' ? 2.4 - 0.7 * tug : 1.25 * tug;
  } else if (state === 'hit' || state === 'stumble') {
    rig.torso.rotation.z = 0.45;
    rig.head.rotation.z = 0.3;
    rig.leftArm.rotation.z = -0.8;
    rig.rightArm.rotation.z = 1.1;
  } else if (state === 'knockdown' || state === 'caught') {
    rig.hips.position.y = 0.25;
    rig.hips.rotation.z = 1.35;
    rig.leftArm.rotation.z = 0.5;
    rig.rightArm.rotation.z = -0.4;
  } else {
    // Idle breathing
    const b = Math.sin(stateTime * 2.8);
    rig.hips.position.y = hipBase + b * 0.015;
    rig.leftArm.rotation.z = hasRotis ? 0.55 : 0.06 + b * 0.04;
    rig.leftForearm.rotation.z = hasRotis ? 1.1 : 0.2;
    rig.rightArm.rotation.z = -0.06 - b * 0.04;
    rig.rightForearm.rotation.z = 0.2;
  }
}

export function updateGrubAnimation(
  rig: HumanoidRig,
  state: GrubAnimState,
  speed: number,
  time: number,
  dt: number,
  facingRight: boolean,
): void {
  const hipBase = 0.78 * 1.18;
  resetPose(rig, hipBase);

  const targetYaw = facingRight ? 0.24 : Math.PI - 0.24;
  rig.bodyPivot.rotation.y = THREE.MathUtils.damp(rig.bodyPivot.rotation.y, targetYaw, 10, dt);

  if (rig.tangledCloth) {
    rig.tangledCloth.visible = state === 'tangled';
  }

  if (state === 'run') {
    rig.runCycle += dt * Math.max(2.0, speed) * 1.85;
    const c = rig.runCycle;
    const s = Math.sin(c);
    rig.hips.position.y = hipBase + Math.abs(Math.cos(c)) * 0.09 - 0.03;
    rig.torso.rotation.z = -0.22;
    rig.leftLeg.rotation.z = s * 0.8;
    rig.rightLeg.rotation.z = -s * 0.8;
    rig.leftArm.rotation.z = -s * 0.75;
    rig.rightArm.rotation.z = 1.35 + Math.sin(c * 2) * 0.28; // Waving rolling pin!
    rig.rightForearm.rotation.z = 0.45;
  } else if (state === 'shout') {
    const shake = Math.sin(time * 24) * 0.1;
    rig.torso.rotation.z = -0.15 + shake;
    rig.rightArm.rotation.z = 1.9 + shake * 2;
    rig.leftArm.rotation.z = 1.4;
  } else if (state === 'tangled') {
    const flail = Math.sin(time * 13);
    rig.torso.rotation.z = flail * 0.22;
    rig.leftArm.rotation.z = 1.9 + flail * 0.5;
    rig.rightArm.rotation.z = 1.9 - flail * 0.5;
    rig.leftLeg.rotation.z = flail * 0.2;
    rig.rightLeg.rotation.z = -flail * 0.2;
  } else if (state === 'turn_look') {
    rig.torso.rotation.z = -0.06;
    rig.rightArm.rotation.z = 0.5;
    rig.leftArm.rotation.z = 0.2;
  } else {
    // idle_talk at bread stall
    const talk = Math.sin(time * 4.5);
    rig.hips.position.y = hipBase + Math.abs(talk) * 0.02;
    rig.rightArm.rotation.z = 0.45 + talk * 0.22;
    rig.rightForearm.rotation.z = 0.65;
    rig.leftArm.rotation.z = 0.35 - talk * 0.18;
    rig.leftForearm.rotation.z = 0.6;
  }
}

export function updateShopBoyAnimation(
  rig: HumanoidRig,
  state: ShopBoyAnimState,
  stateTime: number,
  dt: number,
  facingRight: boolean,
): void {
  const hipBase = 0.78 * 1.02;
  resetPose(rig, hipBase);

  const targetYaw = facingRight ? 0.24 : Math.PI - 0.24;
  rig.bodyPivot.rotation.y = THREE.MathUtils.damp(rig.bodyPivot.rotation.y, targetYaw, 14, dt);

  if (state === 'walk') {
    rig.runCycle += dt * 7.2;
    const s = Math.sin(rig.runCycle);
    rig.hips.position.y = hipBase + Math.abs(Math.cos(rig.runCycle)) * 0.05;
    rig.leftLeg.rotation.z = s * 0.55;
    rig.rightLeg.rotation.z = -s * 0.55;
    rig.leftArm.rotation.z = -s * 0.45;
    rig.rightArm.rotation.z = 0.55 + s * 0.2;
    rig.rightForearm.rotation.z = 0.5;
  } else if (state === 'windup') {
    // Clear dramatic overhead telegraph!
    const t = Math.min(1, stateTime / 0.6);
    rig.torso.rotation.z = 0.28 * t;
    rig.rightArm.rotation.z = 2.45 * t + 0.3;
    rig.rightForearm.rotation.z = 0.35;
    rig.leftArm.rotation.z = 0.7;
    rig.leftLeg.rotation.z = 0.35;
    rig.rightLeg.rotation.z = -0.35;
  } else if (state === 'swing') {
    const t = Math.min(1, stateTime / 0.22);
    rig.torso.rotation.z = -0.35 * t;
    rig.rightArm.rotation.z = 2.4 - 2.15 * t;
    rig.rightForearm.rotation.z = 0.15;
    rig.leftLeg.rotation.z = 0.48;
    rig.rightLeg.rotation.z = -0.45;
  } else if (state === 'hit') {
    rig.torso.rotation.z = 0.55;
    rig.head.rotation.z = 0.32;
    rig.rightArm.rotation.z = -0.6;
    rig.leftArm.rotation.z = 0.9;
  } else if (state === 'knockdown') {
    const t = Math.min(1, stateTime / 0.35);
    rig.hips.position.y = THREE.MathUtils.lerp(hipBase, 0.22, t);
    rig.hips.rotation.z = t * 1.48;
    rig.leftArm.rotation.z = 0.8;
    rig.rightArm.rotation.z = -0.6;
  } else {
    const b = Math.sin(stateTime * 4.5);
    rig.hips.position.y = hipBase - 0.05 + b * 0.02;
    rig.rightArm.rotation.z = 0.75 + b * 0.08;
    rig.rightForearm.rotation.z = 0.8;
    rig.leftArm.rotation.z = 0.4;
  }
}

export function updateCrowdAnimation(rig: HumanoidRig, time: number, phaseOffset: number): void {
  const sway = Math.sin(time * 2.2 + phaseOffset);
  rig.torso.rotation.z = sway * 0.05;
  rig.head.rotation.y = Math.sin(time * 1.3 + phaseOffset * 1.7) * 0.25;
  rig.leftArm.rotation.z = 0.12 + sway * 0.08;
  rig.rightArm.rotation.z = -0.12 - sway * 0.08;
}
