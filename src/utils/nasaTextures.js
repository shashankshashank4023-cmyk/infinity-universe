import * as THREE from 'three';

const loader = new THREE.TextureLoader();
const loadedCache = new Map();

function loadTex(url, isSRGB = true) {
  if (loadedCache.has(url)) return loadedCache.get(url);
  const tex = loader.load(url);
  tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 16;
  loadedCache.set(url, tex);
  return tex;
}

export function getNasaEarthTextures() {
  return {
    dayMap: loadTex('/textures/earth_atmos_2048.jpg', true),
    nightMap: loadTex('/textures/earth_lights_2048.png', true),
    cloudsMap: loadTex('/textures/earth_clouds_1024.png', true),
    normalMap: loadTex('/textures/earth_normal_2048.jpg', false),
    specularMap: loadTex('/textures/earth_specular_2048.jpg', false),
  };
}

export function getNasaMoonTexture() {
  return loadTex('/textures/moon_1024.jpg', true);
}

const PLANET_2K_FILES = {
  mercury: '/textures/2k_mercury.jpg',
  venus: '/textures/2k_venus_atmosphere.jpg',
  mars: '/textures/2k_mars.jpg',
  jupiter: '/textures/2k_jupiter.jpg',
  saturn: '/textures/2k_saturn.jpg',
  uranus: '/textures/2k_uranus.jpg',
  neptune: '/textures/2k_neptune.jpg',
};

export function getRealPlanetTexture(planetId) {
  const path = PLANET_2K_FILES[planetId];
  return path ? loadTex(path, true) : null;
}

export function getRealSaturnRingTexture() {
  return loadTex('/textures/2k_saturn_ring_alpha.png', true);
}

export function getMilkyWaySkyboxTexture() {
  return loadTex('/textures/2k_stars_milky_way.jpg', true);
}
