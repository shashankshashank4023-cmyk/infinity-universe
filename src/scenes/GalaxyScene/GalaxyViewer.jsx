import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { GALAXIES_AND_NEBULAE } from '../../data/cosmosCatalog';
import { usePerformanceProfile } from '../../hooks/usePerformanceProfile';
import {
  getDiffractionStarTexture,
  getNebulaCloudTexture,
} from '../../utils/proceduralTextures';

// Multi-layer 3D volumetric Milky Way barred-spiral disk matching the uploaded NASA reference
function NasaMilkyWayDisk3D() {
  const { gl } = useThree();
  const tex = useTexture('/images/milky-way-nasa.jpg');
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(16, gl.capabilities?.getMaxAnisotropy?.() || 8);
  tex.needsUpdate = true;

  const haloLayers = [
    { y: -0.26, opacity: 0.16 },
    { y: 0.26, opacity: 0.16 },
  ];

  return (
    <group>
      {/* Crisp Mid-Plane Reference Disk (NormalBlending preserves dark dust lanes & bar contrast) */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[42, 42]} />
        <shaderMaterial
          transparent
          blending={THREE.NormalBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
          uniforms={{ uMap: { value: tex } }}
          vertexShader={`
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            uniform sampler2D uMap;
            varying vec2 vUv;
            void main() {
              vec3 texCol = texture2D(uMap, vUv).rgb;
              float lum = dot(texCol, vec3(0.299, 0.587, 0.114));
              float rDist = length(vUv - vec2(0.5));
              float radialMask = smoothstep(0.495, 0.36, rDist);
              float alpha = smoothstep(0.025, 0.12, lum) * radialMask;
              gl_FragColor = vec4(texCol, alpha);
            }
          `}
        />
      </mesh>

      {/* Subtle Upper/Lower 3D Parallax Volume Strata */}
      {haloLayers.map((layer, idx) => (
        <mesh
          key={idx}
          position={[0, layer.y, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[42, 42]} />
          <shaderMaterial
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
            uniforms={{
              uMap: { value: tex },
              uOpacity: { value: layer.opacity },
            }}
            vertexShader={`
              varying vec2 vUv;
              void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `}
            fragmentShader={`
              uniform sampler2D uMap;
              uniform float uOpacity;
              varying vec2 vUv;
              void main() {
                vec3 texCol = texture2D(uMap, vUv).rgb;
                float lum = dot(texCol, vec3(0.299, 0.587, 0.114));
                float rDist = length(vUv - vec2(0.5));
                float radialMask = smoothstep(0.49, 0.35, rDist);
                float alpha = smoothstep(0.04, 0.18, lum) * radialMask * uOpacity;
                gl_FragColor = vec4(texCol, alpha);
              }
            `}
          />
        </mesh>
      ))}

      {/* Volumetric 3D Central Barred Bulge */}
      <mesh rotation={[0, -Math.PI * 0.25, 0]} scale={[2.6, 1.05, 1.35]}>
        <sphereGeometry args={[1.3, 32, 32]} />
        <meshBasicMaterial
          color="#FFF2D6"
          transparent
          opacity={0.14}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

// Volumetric 3D Galactic Disk Continuum for other spiral galaxies (Andromeda, etc.)
function SpiralGalaxyDiskShader({ primary, secondary, core, arms = 4, bar = 0.35 }) {
  const uniforms = useMemo(
    () => ({
      uPrimary: { value: new THREE.Color(primary) },
      uSecondary: { value: new THREE.Color(secondary) },
      uCore: { value: new THREE.Color(core) },
      uArms: { value: arms },
      uBar: { value: bar },
    }),
    [primary, secondary, core, arms, bar]
  );

  const layers = [
    { y: -0.95, alphaScale: 0.2 },
    { y: -0.55, alphaScale: 0.42 },
    { y: -0.24, alphaScale: 0.7 },
    { y: 0, alphaScale: 0.92 },
    { y: 0.24, alphaScale: 0.7 },
    { y: 0.55, alphaScale: 0.42 },
    { y: 0.95, alphaScale: 0.2 },
  ];

  return (
    <group>
      {layers.map((layer, idx) => (
        <mesh key={idx} position={[0, layer.y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[48, 48]} />
          <shaderMaterial
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
            uniforms={{
              ...uniforms,
              uLayerFade: { value: layer.alphaScale },
            }}
            vertexShader={`
              varying vec2 vPos;
              void main() {
                vPos = position.xy;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `}
            fragmentShader={`
              uniform vec3 uPrimary;
              uniform vec3 uSecondary;
              uniform vec3 uCore;
              uniform float uArms;
              uniform float uBar;
              uniform float uLayerFade;
              varying vec2 vPos;

              float hash(vec2 p) {
                return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
              }
              float noise(vec2 p) {
                vec2 i = floor(p);
                vec2 f = fract(p);
                f = f * f * (3.0 - 2.0 * f);
                return mix(
                  mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                  mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
                  f.y
                );
              }
              float fbm(vec2 p) {
                float v = 0.0;
                float a = 0.5;
                for (int i = 0; i < 4; i++) {
                  v += a * noise(p);
                  p *= 2.06;
                  a *= 0.5;
                }
                return v;
              }
              void main() {
                float r = length(vPos);
                float t = clamp(r / 23.5, 0.0, 1.0);
                float angle = atan(vPos.y, vPos.x);

                float turb = fbm(vPos * 0.28);
                float logR = log(max(r, 0.85));
                float spiralPhase = angle * uArms - logR * 5.2 + (turb - 0.5) * 2.2;
                float mainArms = pow(0.5 + 0.5 * cos(spiralPhase), 2.8);
                float spurs = pow(0.5 + 0.5 * cos(spiralPhase * 2.0 + turb * 3.0), 3.4) * 0.35;

                vec2 barRot = vec2(vPos.x * 0.84 + vPos.y * 0.54, -vPos.x * 0.54 + vPos.y * 0.84);
                float barDist = length(vec2(barRot.x * 0.35, barRot.y * 1.35));
                float barGlow = exp(-barDist * 0.55) * (0.35 + uBar);

                float bulge = exp(-r * 0.38);
                float diskEnvelope = smoothstep(0.06, 0.24, t) * (1.0 - smoothstep(0.7, 1.0, t));
                float dustFilaments = smoothstep(0.28, 0.78, turb);

                vec3 warmBulge = mix(vec3(1.0, 0.96, 0.86), uSecondary, smoothstep(0.05, 0.36, t));
                vec3 armColor = mix(warmBulge, uPrimary, smoothstep(0.22, 0.72, t));
                armColor = mix(armColor, vec3(0.45, 0.76, 0.96), mainArms * smoothstep(0.3, 0.85, t) * 0.35);

                float intensity = (barGlow * 0.55 + bulge * 0.62 + (mainArms + spurs) * diskEnvelope * 0.55) * (0.55 + 0.45 * dustFilaments) * uLayerFade;
                gl_FragColor = vec4(armColor * 1.1, clamp(intensity, 0.0, 0.58));
              }
            `}
          />
        </mesh>
      ))}
    </group>
  );
}

// Single-Draw-Call GPU Star Particle Renderer (adaptive circular stars with spectral colors)
function GPUStarDiskPoints({ positions, colors, sizes, pixelRatio = 1.25 }) {
  const geoRef = useRef();
  const matRef = useRef();

  const uniforms = useMemo(
    () => ({
      uPixelRatio: { value: pixelRatio },
    }),
    [pixelRatio]
  );

  useEffect(() => {
    return () => {
      geoRef.current?.dispose();
      matRef.current?.dispose();
    };
  }, [positions]);

  return (
    <points>
      <bufferGeometry ref={geoRef}>
        <bufferAttribute attach="attributes-position" count={positions.length / 3} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={colors.length / 3} array={colors} itemSize={3} />
        <bufferAttribute attach="attributes-aSize" count={sizes.length} array={sizes} itemSize={1} />
      </bufferGeometry>
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexColors
        uniforms={uniforms}
        vertexShader={`
          attribute float aSize;
          varying vec3 vColor;
          uniform float uPixelRatio;
          void main() {
            vColor = color;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = clamp(aSize * uPixelRatio * (205.0 / max(-mvPosition.z, 1.0)), 1.0, 22.0);
            gl_Position = projectionMatrix * mvPosition;
          }
        `}
        fragmentShader={`
          varying vec3 vColor;
          void main() {
            vec2 uv = gl_PointCoord - vec2(0.5);
            float d = length(uv);
            if (d > 0.5) discard;
            float core = exp(-d * d * 32.0);
            float halo = pow(max(0.0, 1.0 - d * 2.0), 2.8) * 0.44;
            gl_FragColor = vec4(vColor, clamp(core + halo, 0.0, 1.0));
          }
        `}
      />
    </points>
  );
}

const GALAXY_CAMERA_VIEWS = {
  overview: [0, 22.5, 11.5], // Elevated 3D oblique view showcasing the full Milky Way disk & core
  closeup: [0, 3.6, 8.2],    // Fly toward luminous galactic core
  arms: [10.2, 5.2, 11.5],   // Skim sweeping dust arcs & spiral arms
  edge: [0, 1.5, 28.5],      // Edge-on 3D thickness profile
};

export function GalaxyViewer({
  object,
  activeItemId,
  onSelectObject,
  speedMultiplier = 1,
  isPaused = false,
  cinemaTour = false,
  hideControls = false,
  showLabels = true,
  cameraMode = 'overview',
}) {
  const groupRef = useRef();
  const controlsRef = useRef();
  const { camera } = useThree();
  const perf = usePerformanceProfile();
  const prevCamModeRef = useRef(cameraMode);

  const resolvedId = object?.id || activeItemId || 'milky-way';
  const item = useMemo(
    () =>
      GALAXIES_AND_NEBULAE.find((g) => g.id === resolvedId) ||
      GALAXIES_AND_NEBULAE.find((g) => g.id === 'milky-way'),
    [resolvedId]
  );

  const isMilkyWay = item.id === 'milky-way';
  const nebulaSprite = useMemo(() => getNebulaCloudTexture(), []);
  const spikeSprite = useMemo(() => getDiffractionStarTexture(), []);

  const starCount = perf.galaxyStarCount;
  const cloudCount = perf.tier === 'high' ? 1800 : perf.tier === 'balanced' ? 1050 : 600;
  const dustCount = perf.tier === 'high' ? 950 : 500;
  const spikeCount = perf.tier === 'high' ? 140 : 70;
  const bgStarCount = perf.backgroundStarCount;

  const {
    starPos,
    starCol,
    starSizes,
    cloudPos,
    cloudCol,
    dustPos,
    spikePos,
    spikeCol,
    bgPos,
    bgCol,
  } = useMemo(() => {
    const sPos = new Float32Array(starCount * 3);
    const sCol = new Float32Array(starCount * 3);
    const sSizes = new Float32Array(starCount);
    const cPos = new Float32Array(cloudCount * 3);
    const cCol = new Float32Array(cloudCount * 3);
    const dPos = new Float32Array(dustCount * 3);
    const spPos = new Float32Array(spikeCount * 3);
    const spCol = new Float32Array(spikeCount * 3);
    const bPos = new Float32Array(bgStarCount * 3);
    const bCol = new Float32Array(bgStarCount * 3);

    const cBlue = new THREE.Color(isMilkyWay ? '#8EB4E2' : item.visual.primary || '#7BA7D9');
    const cSteel = new THREE.Color('#D5E7F7');
    const cGold = new THREE.Color('#F7DFB4');
    const cOrange = new THREE.Color('#E8B85D');
    const cCore = new THREE.Color(isMilkyWay ? '#FFF6E3' : item.visual.core || '#fef3c7');
    const cH2 = new THREE.Color(isMilkyWay ? '#F26B93' : '#E879A8');

    let seed = 9001 + resolvedId.length * 131;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const kind = item.visual.kind;

    const samplePoint = (idx, isCloud, isDust = false) => {
      let x = 0;
      let y = 0;
      let z = 0;
      let mixColor = cBlue;

      if (kind === 'spiral') {
        const arms = item.visual.arms || 4;
        const bar = item.visual.bar || 0;
        const r = Math.pow(rand(), 1.28) * 21.5;

        const armAngle = ((idx % arms) / arms) * Math.PI * 2;
        const twist = Math.log(Math.max(r, 0.85)) * 1.48 + r * 0.15;
        const dustOffset = isDust ? -0.18 : 0;
        const scatter = (rand() - 0.5) * (isDust ? 0.2 + r * 0.04 : 0.3 + r * 0.08);
        const angle = armAngle + twist + scatter + dustOffset;

        if (!isDust && r < 4.8 && bar > 0.15 && rand() < 0.68) {
          // Tilted ~45 deg NASA central barred bulge
          const bx = (rand() - 0.5) * 8.2;
          const bz = (rand() - 0.5) * 2.2;
          const cosB = 0.707;
          const sinB = -0.707;
          x = bx * cosB - bz * sinB;
          z = bx * sinB + bz * cosB;
        } else {
          x = Math.cos(angle) * r;
          z = Math.sin(angle) * r;
        }

        const bulgeThickness = 2.4 * Math.exp(-r * 0.25);
        const diskThickness = isMilkyWay ? 0.26 : 0.34;
        y = (rand() + rand() - 1) * (isDust ? 0.24 : bulgeThickness + diskThickness);

        const t = Math.min(1, r / 20.0);
        if (isCloud && rand() > 0.58) {
          // Rose-pink H-II star-forming nurseries along Milky Way spiral arms
          mixColor = cH2.clone().lerp(cGold, rand() * 0.25);
        } else if (t < 0.25) {
          mixColor = cCore.clone().lerp(cGold, rand() * 0.6);
        } else {
          const p = rand();
          if (p < 0.45) mixColor = cBlue.clone().lerp(cSteel, rand() * 0.65);
          else if (p < 0.78) mixColor = cSteel.clone();
          else if (p < 0.92) mixColor = cGold.clone();
          else mixColor = cOrange.clone();
        }
      } else if (kind === 'elliptical') {
        const u = rand() * 2 - 1;
        const theta = rand() * Math.PI * 2;
        const r = Math.pow(rand(), 1.9) * 18.5;
        const s = Math.sqrt(1 - u * u);
        x = r * s * Math.cos(theta) * 1.28;
        y = r * u * 0.88;
        z = r * s * Math.sin(theta);
        mixColor = cCore.clone().lerp(cGold, Math.min(1, r / 14));
      } else {
        const clumpIdx = idx % 5;
        const centers = [
          [0, 0, 0],
          [5.4, 1.1, -3.1],
          [-5.6, -0.9, 3.5],
          [2.5, -1.4, 5.5],
          [-2.9, 1.6, -5.2],
        ];
        const c = centers[clumpIdx];
        const spread = clumpIdx === 0 ? 6.8 : 3.9;
        x = c[0] + (rand() + rand() - 1) * spread;
        y = c[1] + (rand() + rand() - 1) * (spread * 0.45);
        z = c[2] + (rand() + rand() - 1) * spread;
        mixColor = rand() > 0.68 ? cH2 : cBlue.clone().lerp(cCore, rand() * 0.55);
      }

      return { x, y, z, mixColor };
    };

    for (let i = 0; i < starCount; i++) {
      const { x, y, z, mixColor } = samplePoint(i, false);
      sPos[i * 3] = x;
      sPos[i * 3 + 1] = y;
      sPos[i * 3 + 2] = z;
      const brightness = isMilkyWay ? 0.16 + rand() * 0.24 : 0.52 + rand() * 0.48;
      sCol[i * 3] = mixColor.r * brightness;
      sCol[i * 3 + 1] = mixColor.g * brightness;
      sCol[i * 3 + 2] = mixColor.b * brightness;
      sSizes[i] = 0.14 + Math.pow(rand(), 3.2) * 0.42;
    }

    for (let i = 0; i < cloudCount; i++) {
      const { x, y, z, mixColor } = samplePoint(i, true);
      cPos[i * 3] = x;
      cPos[i * 3 + 1] = y;
      cPos[i * 3 + 2] = z;
      cCol[i * 3] = mixColor.r;
      cCol[i * 3 + 1] = mixColor.g;
      cCol[i * 3 + 2] = mixColor.b;
    }

    for (let i = 0; i < dustCount; i++) {
      const { x, y, z } = samplePoint(i, false, true);
      dPos[i * 3] = x;
      dPos[i * 3 + 1] = y;
      dPos[i * 3 + 2] = z;
    }

    for (let i = 0; i < spikeCount; i++) {
      const { x, y, z, mixColor } = samplePoint(i * 3, false);
      spPos[i * 3] = x;
      spPos[i * 3 + 1] = y + (rand() - 0.5) * 0.4;
      spPos[i * 3 + 2] = z;
      spCol[i * 3] = Math.min(1, mixColor.r * 1.15);
      spCol[i * 3 + 1] = Math.min(1, mixColor.g * 1.15);
      spCol[i * 3 + 2] = Math.min(1, mixColor.b * 1.15);
    }

    for (let i = 0; i < bgStarCount; i++) {
      const r = 90 + rand() * 240;
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      bPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      bPos[i * 3 + 1] = r * Math.cos(ph);
      bPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const b = 0.45 + rand() * 0.45;
      bCol[i * 3] = 0.88 * b;
      bCol[i * 3 + 1] = 0.92 * b;
      bCol[i * 3 + 2] = 1.0 * b;
    }

    return {
      starPos: sPos,
      starCol: sCol,
      starSizes: sSizes,
      cloudPos: cPos,
      cloudCol: cCol,
      dustPos: dPos,
      spikePos: spPos,
      spikeCol: spCol,
      bgPos: bPos,
      bgCol: bCol,
    };
  }, [resolvedId, item, isMilkyWay, starCount, cloudCount, dustCount, spikeCount, bgStarCount]);

  // Smooth GSAP camera preset transitions (Wide Disk / Core Bulge / Spiral Arms / Edge-On)
  useEffect(() => {
    if (prevCamModeRef.current !== cameraMode) {
      prevCamModeRef.current = cameraMode;
      const targetPos = GALAXY_CAMERA_VIEWS[cameraMode] || GALAXY_CAMERA_VIEWS.overview;
      gsap.killTweensOf(camera.position);
      gsap.to(camera.position, {
        x: targetPos[0],
        y: targetPos[1],
        z: targetPos[2],
        duration: 1.15,
        ease: 'power3.inOut',
        onUpdate: () => {
          controlsRef.current?.target.set(0, 0, 0);
          controlsRef.current?.update();
        },
      });
    }
  }, [cameraMode, camera]);

  const camVec = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }, delta) => {
    if (!perf.isTabVisible || isPaused) return;
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.025 * speedMultiplier;
    }
    if (cinemaTour && controlsRef.current) {
      const t = clock.getElapsedTime() * 0.16;
      const r = 18 + Math.sin(t * 0.7) * 6.5;
      camVec.set(Math.cos(t) * r, 8.2 + Math.sin(t * 1.1) * 5.2, Math.sin(t) * r);
      camera.position.lerp(camVec, Math.min(1, delta * 1.8));
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  });

  return (
    <>
      <color attach="background" args={['#000000']} />
      <ambientLight intensity={0.2} />

      <GPUStarDiskPoints
        positions={bgPos}
        colors={bgCol}
        sizes={useMemo(() => new Float32Array(bgStarCount).fill(0.78), [bgStarCount])}
        pixelRatio={perf.maxDpr}
      />

      <group ref={groupRef} rotation={[0.14, 0, 0.06]}>
        {isMilkyWay ? (
          <Suspense fallback={null}>
            <NasaMilkyWayDisk3D />
          </Suspense>
        ) : (
          item.visual.kind === 'spiral' && (
            <SpiralGalaxyDiskShader
              primary={item.visual.primary}
              secondary={item.visual.secondary}
              core={item.visual.core}
              arms={item.visual.arms || 4}
              bar={item.visual.bar || 0.35}
            />
          )
        )}

        {/* Interstellar Dark Dust Lanes (for procedural galaxies) */}
        {!isMilkyWay && (
          <points>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" count={dustCount} array={dustPos} itemSize={3} />
            </bufferGeometry>
            <pointsMaterial
              map={nebulaSprite}
              color="#050406"
              size={2.8}
              transparent
              opacity={0.5}
              depthWrite={false}
            />
          </points>
        )}

        {/* Inter-Arm Rose-Pink H-II Star-Forming Regions */}
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" count={cloudCount} array={cloudPos} itemSize={3} />
            <bufferAttribute attach="attributes-color" count={cloudCount} array={cloudCol} itemSize={3} />
          </bufferGeometry>
          <pointsMaterial
            map={nebulaSprite}
            size={isMilkyWay ? 1.45 : 2.75}
            vertexColors
            transparent
            opacity={isMilkyWay ? 0.065 : 0.12}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>

        {/* Adaptive 3D Stellar Population Overlay */}
        <GPUStarDiskPoints
          positions={starPos}
          colors={starCol}
          sizes={starSizes}
          pixelRatio={perf.maxDpr}
        />

        {/* Luminous OB Star-Forming Diffraction Spikes */}
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" count={spikeCount} array={spikePos} itemSize={3} />
            <bufferAttribute attach="attributes-color" count={spikeCount} array={spikeCol} itemSize={3} />
          </bufferGeometry>
          <pointsMaterial
            map={spikeSprite}
            size={1.05}
            vertexColors
            transparent
            opacity={0.78}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>

        {item.id === 'm87' && (
          <mesh position={[5.8, 3.2, 0]} rotation={[0, 0, -1.05]}>
            <coneGeometry args={[0.55, 14.5, 24, 1, true]} />
            <meshBasicMaterial
              color="#E8B85D"
              transparent
              opacity={0.48}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Dense Luminous Galactic Nucleus */}
        <mesh onClick={() => onSelectObject?.(item)}>
          <sphereGeometry args={[1.35, 32, 32]} />
          <meshBasicMaterial
            color={item.visual.core}
            transparent
            opacity={isMilkyWay ? 0.12 : 0.62}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        {showLabels && (
          <>
            <Html position={[0, 3.4, 0]} center distanceFactor={26}>
              <button
                type="button"
                onClick={() => onSelectObject?.(item)}
                className="whitespace-nowrap rounded-full border border-[#E8B85D]/50 bg-[#050507]/85 px-3 py-1 font-display text-xs font-medium text-[#FAF7F0] transition hover:border-[#E8B85D]"
              >
                {item.name} · Core Bulge
              </button>
            </Html>
            {isMilkyWay && (
              <Html position={[7.8, 0.7, 3.6]} center distanceFactor={28}>
                <div className="pointer-events-none whitespace-nowrap rounded-full border border-[#E86A42]/50 bg-[#050507]/85 px-2.5 py-0.5 font-mono text-[10px] text-[#FAF7F0]/85">
                  Orion Spur · Solar System
                </div>
              </Html>
            )}
          </>
        )}
      </group>

      {!hideControls && (
        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.07}
          minDistance={3.0}
          maxDistance={58}
          onStart={() => gsap.killTweensOf(camera.position)}
        />
      )}
    </>
  );
}

export default GalaxyViewer;
