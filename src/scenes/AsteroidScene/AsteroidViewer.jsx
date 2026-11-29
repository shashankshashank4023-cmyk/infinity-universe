import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { StarField } from '../../components/StarField';
import { usePerformanceProfile } from '../../hooks/usePerformanceProfile';

function hash3D(x, y, z, seed) {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 0.13) * 43758.5453;
  return n - Math.floor(n);
}

function fbm3CPU(x, y, z, seed) {
  let v = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let o = 0; o < 4; o++) {
    const px = x * freq;
    const py = y * freq;
    const pz = z * freq;
    const ix = Math.floor(px);
    const iy = Math.floor(py);
    const iz = Math.floor(pz);
    const fx = px - ix;
    const fy = py - iy;
    const fz = pz - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const uz = fz * fz * (3 - 2 * fz);

    const n000 = hash3D(ix, iy, iz, seed);
    const n100 = hash3D(ix + 1, iy, iz, seed);
    const n010 = hash3D(ix, iy + 1, iz, seed);
    const n110 = hash3D(ix + 1, iy + 1, iz, seed);
    const n001 = hash3D(ix, iy, iz + 1, seed);
    const n101 = hash3D(ix + 1, iy, iz + 1, seed);
    const n011 = hash3D(ix, iy + 1, iz + 1, seed);
    const n111 = hash3D(ix + 1, iy + 1, iz + 1, seed);

    const nx00 = THREE.MathUtils.lerp(n000, n100, ux);
    const nx10 = THREE.MathUtils.lerp(n010, n110, ux);
    const nx01 = THREE.MathUtils.lerp(n001, n101, ux);
    const nx11 = THREE.MathUtils.lerp(n011, n111, ux);
    const nxy0 = THREE.MathUtils.lerp(nx00, nx10, uy);
    const nxy1 = THREE.MathUtils.lerp(nx01, nx11, uy);
    v += amp * THREE.MathUtils.lerp(nxy0, nxy1, uz);

    freq *= 2.08;
    amp *= 0.5;
  }
  return v;
}

function buildAsteroidGeometry(asteroid) {
  const geom = new THREE.SphereGeometry(1, 104, 104);
  const pos = geom.attributes.position;
  const v = new THREE.Vector3();
  const shape = asteroid.visual?.shape || 'spinning-top';
  const scale = asteroid.visual?.scale || [1.6, 1.35, 1.6];
  const seed = asteroid.visual?.seed || 101;

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x;
    const ny = v.y;
    const nz = v.z;

    let macro = 1.0;
    if (shape === 'spinning-top' || shape === 'diamond') {
      const eqBulge = Math.exp(-ny * ny * 8.0) * 0.21;
      macro += eqBulge - Math.abs(ny) * 0.09;
    } else if (shape === 'peanut') {
      const pinch = Math.exp(-nx * nx * 5.2) * 0.26;
      const bendY = Math.sin(nx * 1.4) * 0.14;
      macro -= pinch;
      v.y += bendY;
    } else if (shape === 'vesta') {
      if (ny < -0.56) {
        macro -= (-0.56 - ny) * 0.48;
      }
    }

    const rockyRough = (fbm3CPU(nx * 2.2, ny * 2.2, nz * 2.2, seed) - 0.5) * 0.25;
    const ridges = (fbm3CPU(nx * 5.4 + 2.0, ny * 5.4, nz * 5.4, seed) - 0.5) * 0.12;
    const r = Math.max(0.52, macro + rockyRough + ridges);
    pos.setXYZ(i, v.x * scale[0] * r, v.y * scale[1] * r, v.z * scale[2] * r);
  }

  geom.computeVertexNormals();
  return geom;
}

export function AsteroidViewer({
  object,
  speedMultiplier = 1,
  isPaused = false,
  showLabels = true,
  cameraMode = 'overview',
  onSelectHotspot,
}) {
  const asteroidRef = useRef();
  const matRef = useRef();
  const controlsRef = useRef();
  const { camera } = useThree();
  const perf = usePerformanceProfile();
  const prevCamModeRef = useRef(cameraMode);

  const asteroid = object;
  const geometry = useMemo(() => buildAsteroidGeometry(asteroid), [asteroid]);

  const uniforms = useMemo(
    () => ({
      uBaseColor: { value: new THREE.Color(asteroid.visual?.baseColor || '#585c64') },
      uRidgeColor: { value: new THREE.Color(asteroid.visual?.ridgeColor || '#8d877f') },
      uCraterColor: { value: new THREE.Color(asteroid.visual?.craterTint || '#262930') },
      uSunPosition: { value: new THREE.Vector3(14, 7, 11) },
      uSeed: { value: (asteroid.visual?.seed || 101) % 997 },
      uHasBrightSpot: { value: asteroid.visual?.brightSpot ? 1.0 : 0.0 },
    }),
    [asteroid]
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      matRef.current?.dispose();
    };
  }, [geometry]);

  useEffect(() => {
    if (prevCamModeRef.current !== cameraMode) {
      prevCamModeRef.current = cameraMode;
      const goal = cameraMode === 'closeup' ? [1.75, 0.65, 2.25] : [0.4, 1.35, 4.9];
      gsap.killTweensOf(camera.position);
      gsap.to(camera.position, {
        x: goal[0],
        y: goal[1],
        z: goal[2],
        duration: 1.0,
        ease: 'power3.inOut',
        onUpdate: () => {
          controlsRef.current?.target.set(0, 0, 0);
          controlsRef.current?.update();
        },
      });
    }
  }, [cameraMode, camera]);

  useFrame((_, delta) => {
    if (!perf.isTabVisible || isPaused) return;
    const dt = delta * speedMultiplier;
    if (asteroidRef.current) {
      asteroidRef.current.rotation.y += dt * 0.14;
      if (asteroid.visual?.shape === 'peanut') {
        asteroidRef.current.rotation.z = Math.sin(asteroidRef.current.rotation.y * 0.35) * 0.08;
      }
    }
  });

  const hotspots = asteroid.visual?.hotspots || [];

  return (
    <>
      <color attach="background" args={['#050507']} />
      <StarField count={perf.backgroundStarCount} showMilkyWayDome={false} skyboxOpacity={0.3} />

      <group ref={asteroidRef}>
        <mesh geometry={geometry} castShadow receiveShadow>
          <shaderMaterial
            ref={matRef}
            uniforms={uniforms}
            vertexShader={`
              varying vec3 vObjDir;
              varying vec3 vWorldNormal;
              varying vec3 vWorldPos;
              void main() {
                vObjDir = normalize(position);
                vec4 wp = modelMatrix * vec4(position, 1.0);
                vWorldPos = wp.xyz;
                vWorldNormal = normalize(mat3(modelMatrix) * normal);
                gl_Position = projectionMatrix * viewMatrix * wp;
              }
            `}
            fragmentShader={`
              uniform vec3 uBaseColor;
              uniform vec3 uRidgeColor;
              uniform vec3 uCraterColor;
              uniform vec3 uSunPosition;
              uniform float uSeed;
              uniform float uHasBrightSpot;

              varying vec3 vObjDir;
              varying vec3 vWorldNormal;
              varying vec3 vWorldPos;

              float hash31(vec3 p) {
                p = fract(p * 0.1031 + vec3(0.07, 0.11, 0.13) * uSeed);
                p += dot(p, p.zyx + 31.32);
                return fract((p.x + p.y) * p.z);
              }

              vec3 hash33(vec3 p) {
                p = vec3(
                  dot(p, vec3(127.1, 311.7, 74.7)),
                  dot(p, vec3(269.5, 183.3, 246.1)),
                  dot(p, vec3(113.5, 271.9, 124.6))
                );
                return fract(sin(p + uSeed) * 43758.5453);
              }

              float noise3(vec3 x) {
                vec3 i = floor(x);
                vec3 f = fract(x);
                f = f * f * (3.0 - 2.0 * f);
                return mix(
                  mix(
                    mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
                    mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y
                  ),
                  mix(
                    mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
                    mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y
                  ),
                  f.z
                );
              }

              float fbm(vec3 p) {
                float v = 0.0;
                float a = 0.5;
                for (int i = 0; i < 5; i++) {
                  v += a * noise3(p);
                  p = p * 2.09 + vec3(1.3, -0.7, 0.9);
                  a *= 0.5;
                }
                return v;
              }

              // Multi-scale Voronoi boulder rubble & analytical impact craters in seamless 3D
              float cratersAndBoulders(vec3 p, out float craterBowl, out float crackMask) {
                float boulderHeight = 0.0;
                float cracks = 0.0;

                // Tactile rocky mineral fractures
                float f1 = fbm(p * 4.5);
                float f2 = abs(fbm(p * 11.5) - 0.5) * 2.0;
                crackMask = 1.0 - smoothstep(0.0, 0.14, f2);
                boulderHeight += f1 * 0.55 - crackMask * 0.25;

                // Voronoi craters across 3D sphere cells
                vec3 gp = p * 5.2;
                vec3 ip = floor(gp);
                vec3 fp = fract(gp);
                float minD = 8.0;
                for (int z = -1; z <= 1; z++) {
                  for (int y = -1; y <= 1; y++) {
                    for (int x = -1; x <= 1; x++) {
                      vec3 off = vec3(float(x), float(y), float(z));
                      vec3 rnd = hash33(ip + off);
                      vec3 diff = off + rnd * 0.72 - fp;
                      minD = min(minD, length(diff));
                    }
                  }
                }
                float rC = clamp(minD * 1.45, 0.0, 1.5);
                float bowl = smoothstep(0.75, 0.15, rC);
                float rim = exp(-pow((rC - 0.78) * 5.5, 2.0));
                craterBowl = bowl;

                // Fine Voronoi pebble rubble (Bennu boulders!)
                float microGrain = fbm(p * 26.0);
                return boulderHeight - bowl * 0.45 + rim * 0.22 + (microGrain - 0.5) * 0.18;
              }

              void main() {
                vec3 geoN = normalize(vWorldNormal);
                float bowl = 0.0;
                float crack = 0.0;
                float h = cratersAndBoulders(vObjDir, bowl, crack);

                // Screen-space analytical normal perturbation for crisp razor-sharp close-up crater relief
                vec3 dPdx = dFdx(vWorldPos);
                vec3 dPdy = dFdy(vWorldPos);
                float dHdx = dFdx(h);
                float dHdy = dFdy(h);
                vec3 r1 = cross(dPdy, geoN);
                vec3 r2 = cross(geoN, dPdx);
                float det = dot(dPdx, r1);
                vec3 surfGrad = sign(det) * (dHdx * r1 + dHdy * r2);
                vec3 N = normalize(abs(det) * geoN - surfGrad * 1.65);

                vec3 L = normalize(uSunPosition - vWorldPos);
                vec3 V = normalize(cameraPosition - vWorldPos);

                // Natural grey/brown mineral surface tinting
                vec3 albedo = mix(uBaseColor, uRidgeColor, clamp(h * 1.15, 0.0, 1.0));
                albedo = mix(albedo, uCraterColor, clamp(bowl * 0.75 + crack * 0.65, 0.0, 1.0));

                // Ceres bright Occator Crater evaporite dome
                if (uHasBrightSpot > 0.5) {
                  float dBright = distance(vObjDir, normalize(vec3(0.45, 0.28, 0.85)));
                  float salt = smoothstep(0.14, 0.02, dBright);
                  albedo = mix(albedo, vec3(0.95, 0.97, 1.0), salt * 0.88);
                }

                // Lommel-Seeliger + Oren-Nayar regolith reflection (real dusty asteroid light response)
                float geoNdotL = dot(geoN, L);
                float ndotl = max(dot(N, L), 0.0);
                float ndotv = max(dot(N, V), 0.1);
                float dayTerm = smoothstep(-0.1, 0.22, geoNdotL);
                float regolith = ndotl / max(ndotl + ndotv * 0.52, 0.22);

                vec3 sunCol = vec3(1.0, 0.96, 0.88);
                vec3 col = albedo * sunCol * mix(0.022, 0.03 + regolith * 1.38, dayTerm);

                // Subtle cool deep-space fill so shadow crags retain 3D readability
                col += albedo * vec3(0.18, 0.28, 0.52) * max(dot(N, -L), 0.0) * 0.04;

                gl_FragColor = vec4(col, 1.0);
              }
            `}
          />
        </mesh>

        {showLabels &&
          hotspots.map((spot) => (
            <Html key={spot.label} position={spot.pos} center distanceFactor={8}>
              <button
                type="button"
                onClick={() => onSelectHotspot?.(spot)}
                className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E8B85D]/50 bg-[#0C0D12]/90 px-2.5 py-0.5 font-mono text-[10px] text-[#FAF7F0] backdrop-blur-md transition hover:border-[#E8B85D] hover:bg-[#151720]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#E8B85D]" />
                {spot.label}
              </button>
            </Html>
          ))}
      </group>

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        minDistance={2.15}
        maxDistance={12}
      />
    </>
  );
}

export default AsteroidViewer;
