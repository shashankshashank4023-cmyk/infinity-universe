import * as THREE from 'three';

const textureCache = new Map();

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix, iy, seed) {
  const n = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}

function fbm(x, y, seed, octaves = 5) {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * valueNoise(x * freq, y * freq, seed + i * 17);
    freq *= 2.02;
    amp *= 0.5;
  }
  return val;
}

function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

// Smooth Gaussian circular glow sprite (eliminates square WebGL points)
export function getGlowSpriteTexture() {
  const key = 'sprite-glow';
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 128;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.18, 'rgba(255, 255, 255, 0.92)');
  grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.34)');
  grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.06)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

// Soft organic volumetric cloud sprite for nebulae & galaxy H-II gas clouds
export function getNebulaCloudTexture() {
  const key = 'sprite-nebula';
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 256;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  for (let y = 0; y < size; y++) {
    const dy = (y / size - 0.5) * 2;
    for (let x = 0; x < size; x++) {
      const dx = (x / size - 0.5) * 2;
      const dist = Math.hypot(dx, dy);
      const radial = Math.max(0, 1 - dist);
      const falloff = Math.pow(radial, 2.1);
      const n = fbm(x * 0.025 + 4, y * 0.025 + 9, 73, 4);
      const alpha = Math.min(255, Math.max(0, falloff * (0.45 + 0.85 * n) * 255));
      const idx = (y * size + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = alpha;
    }
  }
  ctx.putImageData(imgData, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

// 4-point Hubble/JWST diffraction-spike star sprite for bright hero stars
export function getDiffractionStarTexture() {
  const key = 'sprite-diffraction-star';
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 256;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const c = size / 2;

  const core = ctx.createRadialGradient(c, c, 0, c, c, c * 0.45);
  core.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  core.addColorStop(0.15, 'rgba(255,255,255,0.85)');
  core.addColorStop(0.5, 'rgba(200,230,255,0.2)');
  core.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, size, size);

  // 6-point JWST diffraction spikes (0°, 60°, 120°)
  const drawAngledSpike = (angleDeg, length, thickness) => {
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate((angleDeg * Math.PI) / 180);
    const grad = ctx.createLinearGradient(-length / 2, 0, length / 2, 0);
    grad.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.95)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(-length / 2, -thickness / 2, length, thickness);
    ctx.restore();
  };
  drawAngledSpike(0, size * 0.92, 2.5);
  drawAngledSpike(60, size * 0.92, 2.5);
  drawAngledSpike(120, size * 0.92, 2.5);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

// Rotating cloud layer for Earth
export function getEarthCloudsTexture() {
  const key = 'earth-clouds';
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 1024;
  const h = 512;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(w, h);
  const data = imgData.data;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const nx = Math.cos(u * Math.PI * 2) * 2.6 + 5.0;
      const nz = Math.sin(u * Math.PI * 2) * 2.6 + 5.0;
      const ny = v * 5.2;
      const swirl = fbm(nx * 1.6 + Math.sin(v * 12) * 0.35, nz * 1.6 + ny * 0.9, 303, 5);
      const density = Math.max(0, (swirl - 0.48) * 2.6);
      const idx = (y * w + x) * 4;
      data[idx] = 248;
      data[idx + 1] = 251;
      data[idx + 2] = 255;
      data[idx + 3] = Math.min(220, Math.round(density * 230));
    }
  }
  ctx.putImageData(imgData, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  textureCache.set(key, texture);
  return texture;
}

export function getPlanetTexture(type) {
  const key = `planet-hd-${type}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const isHero = ['earth', 'jupiter', 'saturn', 'mars', 'sun'].includes(type);
  const w = isHero ? 1024 : 512;
  const h = isHero ? 512 : 256;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(w, h);
  const data = imgData.data;

  const seedMap = {
    sun: 11,
    mercury: 22,
    venus: 33,
    earth: 44,
    mars: 55,
    jupiter: 66,
    saturn: 77,
    uranus: 88,
    neptune: 99,
    moon: 111,
    io: 122,
    europa: 133,
    ganymede: 144,
    callisto: 155,
    titan: 166,
    rock: 177,
  };
  const seed = seedMap[type] || 42;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const lat = (v - 0.5) * Math.PI;
    const polar = Math.abs(v - 0.5) * 2;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = (y * w + x) * 4;
      const nx = Math.cos(u * Math.PI * 2) * 2.2 + 3.0;
      const nz = Math.sin(u * Math.PI * 2) * 2.2 + 3.0;
      const ny = v * 4.4;
      const n = fbm(nx + ny * 0.35, nz + ny * 0.85, seed, 5);

      let r = 128;
      let g = 128;
      let b = 128;

      if (type === 'sun') {
        const gran = fbm(nx * 3.0, nz * 3.0 + ny * 3.0, 91, 5);
        const spot = fbm(nx * 1.1, nz * 1.1 + ny * 1.1, 19, 3);
        const darkSpot = spot < 0.28 ? 0.65 : 1.0;
        r = Math.min(255, (230 + gran * 30) * darkSpot);
        g = Math.min(255, (125 + gran * 105 + n * 25) * darkSpot);
        b = Math.min(255, (22 + gran * 60) * darkSpot);
      } else if (type === 'mercury' || type === 'moon' || type === 'rock' || type === 'callisto') {
        const base = type === 'mercury' ? 128 : type === 'callisto' ? 92 : 148;
        const mare = type === 'moon' && n < 0.44 ? -28 : 0;
        const shade = base + (n - 0.5) * 95 + mare;
        r = shade * (type === 'mercury' ? 1.03 : 1.0);
        g = shade * 0.98;
        b = shade * (type === 'callisto' ? 1.06 : 0.96);
      } else if (type === 'venus') {
        const swirl = fbm(nx * 1.3 + Math.sin(v * 10) * 0.4, ny * 2.1, seed, 5);
        r = 198 + swirl * 46;
        g = 155 + swirl * 50;
        b = 88 + swirl * 35;
      } else if (type === 'earth') {
        const cont = fbm(nx * 1.45, nz * 1.45 + ny * 1.15, seed, 6);
        const detail = fbm(nx * 5.2, nz * 5.2 + ny * 4.5, 409, 3);
        if (polar > 0.84 - n * 0.08) {
          r = 238;
          g = 246;
          b = 254;
        } else if (cont > 0.525) {
          const elev = (cont - 0.525) / 0.475;
          const arid = Math.max(0, 1 - Math.abs(Math.abs(lat) - 0.42) * 3.2) * detail;
          r = 38 + elev * 138 + arid * 60;
          g = 98 + (1 - Math.abs(lat)) * 45 + elev * 48 + arid * 22;
          b = 44 + elev * 42;
        } else {
          const depth = cont / 0.525;
          r = 8 + depth * 22;
          g = 44 + depth * 68;
          b = 110 + depth * 105;
        }
      } else if (type === 'mars') {
        if (polar > 0.9 - n * 0.05) {
          r = 240;
          g = 236;
          b = 232;
        } else {
          const basalt = n < 0.42 ? 0.72 : 1.0;
          r = (165 + n * 75) * basalt;
          g = (72 + n * 52) * basalt;
          b = (42 + n * 28) * basalt;
        }
      } else if (type === 'jupiter') {
        const turb = fbm(nx * 3.5, ny * 5.0, 612, 4);
        const band = Math.sin(v * Math.PI * 16 + n * 2.8 + turb * 1.1) * 0.5 + 0.5;
        const stormDist = Math.hypot((u - 0.62) * 2.3, (v - 0.58) * 4.7);
        if (stormDist < 0.16) {
          r = 212 + n * 32;
          g = 90 + n * 24;
          b = 62 + n * 20;
        } else {
          r = 160 + band * 74 + (turb - 0.5) * 28;
          g = 122 + band * 70 + (turb - 0.5) * 22;
          b = 92 + band * 52;
        }
      } else if (type === 'saturn') {
        const band = Math.sin(v * Math.PI * 22 + n * 1.4) * 0.5 + 0.5;
        r = 198 + band * 44;
        g = 176 + band * 40;
        b = 124 + band * 34;
      } else if (type === 'uranus') {
        const band = Math.sin(v * Math.PI * 8 + n * 0.7) * 0.5 + 0.5;
        r = 105 + band * 25;
        g = 205 + band * 28;
        b = 220 + band * 26;
      } else if (type === 'neptune') {
        const band = Math.sin(v * Math.PI * 10 + n * 1.8) * 0.5 + 0.5;
        r = 34 + band * 28 + n * 22;
        g = 86 + band * 45 + n * 20;
        b = 198 + band * 48;
      } else if (type === 'io') {
        r = 218 + n * 35;
        g = 175 + n * 48;
        b = 48 + (1 - n) * 40;
      } else if (type === 'europa') {
        const line = Math.abs(Math.sin((u * 14 + v * 9 + n * 2) * Math.PI));
        r = 195 + line * 42;
        g = 208 + line * 36;
        b = 222 + line * 25;
      } else if (type === 'ganymede') {
        r = 122 + n * 58;
        g = 118 + n * 54;
        b = 112 + n * 48;
      } else if (type === 'titan') {
        r = 208 + n * 32;
        g = 142 + n * 34;
        b = 58 + n * 24;
      }

      data[idx] = Math.max(0, Math.min(255, r));
      data[idx + 1] = Math.max(0, Math.min(255, g));
      data[idx + 2] = Math.max(0, Math.min(255, b));
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);

  if (type === 'moon' || type === 'mercury' || type === 'callisto') {
    const rand = mulberry32(seed + 500);
    for (let i = 0; i < 85; i++) {
      const cx = rand() * w;
      const cy = rand() * h;
      const rad = 2 + rand() * 14;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(20, 24, 34, 0.25)';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.18)';
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

export function getEarthNightTexture() {
  const key = 'earth-night-hd';
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 1024;
  const h = 512;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#020510';
  ctx.fillRect(0, 0, w, h);

  const rand = mulberry32(404);
  for (let y = 44; y < h - 44; y += 2) {
    const v = y / h;
    for (let x = 0; x < w; x += 2) {
      const u = x / w;
      const nx = Math.cos(u * Math.PI * 2) * 2.2 + 3.0;
      const nz = Math.sin(u * Math.PI * 2) * 2.2 + 3.0;
      const ny = v * 4.4;
      const cont = fbm(nx * 1.45, nz * 1.45 + ny * 1.15, 44, 6);
      if (cont > 0.55 && rand() > 0.7) {
        const intensity = 0.4 + rand() * 0.6;
        ctx.fillStyle = `rgba(255, 206, 118, ${intensity.toFixed(2)})`;
        ctx.fillRect(x, y, rand() > 0.85 ? 2 : 1, 1);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  textureCache.set(key, texture);
  return texture;
}

export function getRingTexture(planetId = 'saturn') {
  const key = `ring-hd-${planetId}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 1024;
  const h = 32;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  for (let x = 0; x < w; x++) {
    const t = x / w;
    let alpha = 0;
    let color = '215, 198, 165';

    if (planetId === 'uranus') {
      alpha = t > 0.2 && t < 0.85 ? (Math.sin(t * 95) > 0.65 ? 0.55 : 0.12) : 0;
      color = '165, 228, 240';
    } else {
      if (t < 0.18) alpha = 0.2;
      else if (t < 0.55) alpha = 0.78 + Math.sin(t * 175) * 0.14;
      else if (t < 0.62) alpha = 0.03; // Cassini Division
      else if (t < 0.86) alpha = 0.56 + Math.sin(t * 210) * 0.12;
      else if (t < 0.88) alpha = 0.06; // Encke Gap
      else if (t < 0.94) alpha = 0.36;
      else alpha = 0.05;
      color = t < 0.55 ? '238, 215, 172' : '206, 190, 166';
    }

    ctx.fillStyle = `rgba(${color}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
    ctx.fillRect(x, 0, 1, h);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  textureCache.set(key, texture);
  return texture;
}
