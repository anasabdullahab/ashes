import * as THREE from 'three';

let sharedToonGradient: THREE.DataTexture | null = null;
let sharedOutlineMat: THREE.MeshBasicMaterial | null = null;
let sharedContactShadowTex: THREE.CanvasTexture | null = null;

export function getToonGradient(): THREE.DataTexture {
  if (sharedToonGradient) return sharedToonGradient;
  // 4-band crisp anime cel shading gradient
  const data = new Uint8Array([82, 152, 215, 255]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedToonGradient = tex;
  return tex;
}

export function getOutlineMaterial(): THREE.MeshBasicMaterial {
  if (sharedOutlineMat) return sharedOutlineMat;
  sharedOutlineMat = new THREE.MeshBasicMaterial({
    color: 0x16100d,
    side: THREE.BackSide,
  });
  return sharedOutlineMat;
}

export function createToonMaterial(
  color: number,
  opts?: {
    emissive?: number;
    emissiveIntensity?: number;
    map?: THREE.Texture;
    side?: THREE.Side;
    transparent?: boolean;
    opacity?: number;
  },
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradient(),
    emissive: opts?.emissive ?? 0x000000,
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
    map: opts?.map ?? null,
    side: opts?.side ?? THREE.FrontSide,
    transparent: opts?.transparent ?? false,
    opacity: opts?.opacity ?? 1,
  });
}

export function addCelMesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  options?: {
    outline?: number;
    castShadow?: boolean;
    receiveShadow?: boolean;
    position?: [number, number, number];
    rotation?: [number, number, number];
    scale?: [number, number, number];
  },
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = options?.castShadow ?? true;
  mesh.receiveShadow = options?.receiveShadow ?? true;
  if (options?.position) mesh.position.set(...options.position);
  if (options?.rotation) mesh.rotation.set(...options.rotation);
  if (options?.scale) mesh.scale.set(...options.scale);

  const outlineThickness = options?.outline ?? 1.055;
  if (outlineThickness > 1.0) {
    const outline = new THREE.Mesh(geometry, getOutlineMaterial());
    outline.scale.setScalar(outlineThickness);
    outline.castShadow = false;
    outline.receiveShadow = false;
    mesh.add(outline);
  }

  parent.add(mesh);
  return mesh;
}

export function getContactShadowTexture(): THREE.CanvasTexture {
  if (sharedContactShadowTex) return sharedContactShadowTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(18, 10, 6, 0.58)');
  grad.addColorStop(0.55, 'rgba(18, 10, 6, 0.25)');
  grad.addColorStop(1, 'rgba(18, 10, 6, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  sharedContactShadowTex = tex;
  return tex;
}

export function createContactShadow(radiusX = 0.55, radiusZ = 0.35): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.025;
  return mesh;
}

export function createCobbleTexture(
  maxAnisotropy: number,
  palette: 'bazaar' | 'alley' | 'lane' | 'roof',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const bg =
    palette === 'roof'
      ? '#8a7a6d'
      : palette === 'alley'
        ? '#584e49'
        : palette === 'lane'
          ? '#967658'
          : '#b48d66';
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  if (palette === 'roof') {
    // Concrete roof slabs + subtle weathering seams
    ctx.strokeStyle = 'rgba(42,35,30,0.34)';
    ctx.lineWidth = 3;
    for (let x = 0; x < 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y < 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    for (let i = 0; i < 320; i++) {
      const rx = (i * 73) % 512;
      const ry = (i * 139) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,244,225,0.08)' : 'rgba(30,22,18,0.1)';
      ctx.fillRect(rx, ry, 10 + (i % 14), 6 + (i % 9));
    }
  } else {
    // Warm Ashpur sandstone paving blocks
    const rows = 8;
    const cols = 6;
    const rh = 512 / rows;
    const cw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const shade = ((r * 13 + c * 29) % 5) - 2;
        const baseL = palette === 'alley' ? 35 : palette === 'lane' ? 49 : 58;
        const hue = palette === 'alley' ? 22 : 30;
        const sat = palette === 'alley' ? 14 : 30;
        ctx.fillStyle = `hsl(${hue}, ${sat}%, ${baseL + shade * 2.6}%)`;
        const bx = c * cw + offset + 3;
        const by = r * rh + 3;
        ctx.fillRect(bx, by, cw - 6, rh - 6);
        ctx.strokeStyle = 'rgba(34, 21, 14, 0.38)';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, cw - 6, rh - 6);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createBrickWallTexture(maxAnisotropy: number, warm = true): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = warm ? '#c79971' : '#6b5e58';
  ctx.fillRect(0, 0, 512, 512);

  // Lime plaster patches + exposed brick courses
  for (let r = 0; r < 16; r++) {
    const y = r * 32;
    const shift = (r % 2) * 32;
    for (let c = -1; c < 9; c++) {
      const x = c * 64 + shift;
      const v = (r * 17 + c * 31) % 7;
      ctx.fillStyle = warm
        ? `hsl(${26 + (v % 3)}, ${34 + v * 2}%, ${56 + (v - 3) * 2.5}%)`
        : `hsl(${18 + (v % 3)}, ${12 + v}%, ${36 + (v - 3) * 2.2}%)`;
      ctx.fillRect(x + 2, y + 2, 60, 28);
    }
  }
  // Subtle stucco streaks
  ctx.fillStyle = warm ? 'rgba(252,235,208,0.16)' : 'rgba(24,18,16,0.18)';
  ctx.fillRect(40, 20, 180, 140);
  ctx.fillRect(280, 210, 190, 160);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export type ParallaxTheme = 'bazaar' | 'roof' | 'alley' | 'lane';

export function createParallaxLayerTexture(
  theme: ParallaxTheme,
  layer: 'sky' | 'far' | 'mid',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  if (layer === 'sky') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (theme === 'bazaar') {
      grad.addColorStop(0, '#3a5878');
      grad.addColorStop(0.45, '#d68a5c');
      grad.addColorStop(0.82, '#f5c782');
      grad.addColorStop(1, '#fbe0a8');
    } else if (theme === 'roof') {
      grad.addColorStop(0, '#2c537e');
      grad.addColorStop(0.48, '#7ea8c4');
      grad.addColorStop(0.84, '#f1c27d');
      grad.addColorStop(1, '#f8dcb0');
    } else if (theme === 'alley') {
      grad.addColorStop(0, '#222b3b');
      grad.addColorStop(0.55, '#46424c');
      grad.addColorStop(1, '#785a4a');
    } else {
      // Home lane warm late afternoon golden rose
      grad.addColorStop(0, '#353559');
      grad.addColorStop(0.42, '#9a5458');
      grad.addColorStop(0.78, '#e3905c');
      grad.addColorStop(1, '#f4c583');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Painted sun disc + warm atmospheric halo
    const sunX = theme === 'lane' ? 760 : 280;
    const sunY = theme === 'alley' ? 120 : 185;
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 175);
    sunGrad.addColorStop(0, 'rgba(255, 248, 220, 0.92)');
    sunGrad.addColorStop(0.28, 'rgba(255, 212, 138, 0.45)');
    sunGrad.addColorStop(1, 'rgba(255, 190, 120, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, w, h);

    // Stylized painted clouds (seamless wrap)
    ctx.fillStyle = theme === 'alley' ? 'rgba(130, 118, 125, 0.25)' : 'rgba(255, 236, 206, 0.34)';
    const clouds = [
      [120, 95, 140, 26],
      [440, 130, 180, 30],
      [780, 88, 150, 24],
      [960, 142, 130, 22],
    ];
    for (const [cx, cy, cw, ch] of clouds) {
      for (const offset of [0, -w, w]) {
        ctx.beginPath();
        ctx.ellipse(cx + offset, cy, cw * 0.5, ch * 0.5, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + offset - cw * 0.22, cy + 6, cw * 0.32, ch * 0.4, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + offset + cw * 0.24, cy + 5, cw * 0.3, ch * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (layer === 'far') {
    // Transparent sky, seamless painted far Ashpur skyline (domes, minarets, sandstone ridge)
    ctx.clearRect(0, 0, w, h);
    const fillMain =
      theme === 'alley'
        ? '#393239'
        : theme === 'lane'
          ? '#6f484e'
          : theme === 'roof'
            ? '#746c7a'
            : '#8d6558';
    const fillHighlight =
      theme === 'alley'
        ? '#4d4147'
        : theme === 'lane'
          ? '#965d58'
          : '#b4816b';

    ctx.fillStyle = fillMain;
    // Rolling Ashpur terraced city skyline
    const blocks = [
      [0, 290, 110, 222],
      [105, 250, 95, 262],
      [195, 305, 120, 207],
      [310, 220, 85, 292],
      [390, 275, 130, 237],
      [515, 240, 105, 272],
      [615, 295, 125, 217],
      [735, 230, 95, 282],
      [825, 270, 110, 242],
      [930, 290, 96, 222],
    ];
    for (const [bx, by, bw, bh] of blocks) {
      ctx.fillRect(bx, by, bw, bh);
      // Warm sunlit top edge
      ctx.fillStyle = fillHighlight;
      ctx.fillRect(bx, by, bw, 7);
      ctx.fillStyle = fillMain;
    }

    // Iconic Ashpur onion domes & slender minarets
    const domes = [
      [152, 250, 38],
      [568, 240, 44],
      [782, 230, 34],
    ];
    for (const [dx, dy, dr] of domes) {
      ctx.beginPath();
      ctx.arc(dx, dy, dr, Math.PI, 0);
      ctx.fill();
      // Spire
      ctx.fillRect(dx - 3, dy - dr - 24, 6, 26);
    }
    const minarets = [
      [335, 148, 16, 80],
      [602, 162, 14, 86],
      [855, 175, 15, 98],
    ];
    for (const [mx, my, mw, mh] of minarets) {
      ctx.fillRect(mx, my, mw, mh);
      ctx.beginPath();
      ctx.arc(mx + mw / 2, my, mw * 0.65, Math.PI, 0);
      ctx.fill();
    }

    // Tiny sunlit distant windows
    ctx.fillStyle = 'rgba(255, 225, 160, 0.35)';
    for (let i = 0; i < 42; i++) {
      const wx = (i * 53 + 22) % (w - 20);
      const wy = 285 + ((i * 37) % 120);
      ctx.fillRect(wx, wy, 7, 11);
    }
  } else {
    // Mid-distance buildings / water tanks / arches
    ctx.clearRect(0, 0, w, h);
    const wallCol =
      theme === 'alley'
        ? '#2c2529'
        : theme === 'lane'
          ? '#573b3e'
          : theme === 'roof'
            ? '#645457'
            : '#6f4c42';
    const trimCol =
      theme === 'alley'
        ? '#45383c'
        : theme === 'lane'
          ? '#87574c'
          : '#9d6a54';

    for (let i = 0; i < 8; i++) {
      const bx = i * 128;
      const topY = 235 + ((i * 47) % 78);
      ctx.fillStyle = wallCol;
      ctx.fillRect(bx, topY, 122, h - topY);
      ctx.fillStyle = trimCol;
      ctx.fillRect(bx, topY, 122, 10);

      // Rooftop water tank silhouettes on roof/bazaar themes
      if ((theme === 'roof' || theme === 'bazaar') && i % 2 === 0) {
        ctx.fillStyle = '#3d373d';
        ctx.fillRect(bx + 26, topY - 40, 38, 34);
        ctx.fillRect(bx + 30, topY - 6, 5, 8);
        ctx.fillRect(bx + 54, topY - 6, 5, 8);
      }

      // Glowing arched windows
      ctx.fillStyle = theme === 'lane' ? 'rgba(255, 198, 108, 0.52)' : 'rgba(255, 218, 145, 0.28)';
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 2; col++) {
          const wx = bx + 22 + col * 48;
          const wy = topY + 36 + row * 52;
          ctx.fillRect(wx, wy, 20, 28);
          ctx.beginPath();
          ctx.arc(wx + 10, wy, 10, Math.PI, 0);
          ctx.fill();
        }
      }
    }

    // Overhead powerlines/bunting curving seamlessly
    ctx.strokeStyle = 'rgba(24, 16, 14, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 210);
    ctx.quadraticCurveTo(256, 255, 512, 210);
    ctx.quadraticCurveTo(768, 255, 1024, 210);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}
