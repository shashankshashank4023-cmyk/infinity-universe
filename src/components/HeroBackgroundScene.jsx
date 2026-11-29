import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import {
  getDiffractionStarTexture,
  getGlowSpriteTexture,
  getNebulaCloudTexture,
} from '../utils/proceduralTextures';
import { StarField } from './StarField';
import { SunRealisticMesh } from './SunRealisticMesh';
import { EarthRealisticMesh } from './EarthRealisticMesh';
import { RealisticPlanetMesh, RealisticRingMesh } from './RealisticPlanetMesh';

// INFINITY UNIVERSE Opening Deep-Space Observatory Vista
export function HeroBackgroundScene() {
  const earthOrbitRef = useRef();
  const galaxyRef = useRef();
  const dustRef = useRef();
  const { camera } = useThree();

  const saturnRing = useTexture('/textures/2k_saturn_ring_alpha.png');
  saturnRing.colorSpace = THREE.SRGBColorSpace;
  const moonTex = useTexture('/textures/moon_1024.jpg');
  moonTex.colorSpace = THREE.SRGBColorSpace;

  const glowSprite = useMemo(() => getGlowSpriteTexture(), []);
  const nebulaSprite = useMemo(() => getNebulaCloudTexture(), []);
  const spikeSprite = useMemo(() => getDiffractionStarTexture(), []);

  const galaxyCount = 8500;
  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(galaxyCount * 3);
    const col = new Float32Array(galaxyCount * 3);
    const cCyan = new THREE.Color('#35E6FF');
    const cViolet = new THREE.Color('#925CFF');
    const cBlue = new THREE.Color('#3B82F6');
    const cWhite = new THREE.Color('#F4F7FF');
    let seed = 2026;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < galaxyCount; i++) {
      const r = Math.pow(rand(), 1.2) * 21;
      const a = ((i % 4) / 4) * Math.PI * 2 + r * 0.44 + (rand() - 0.5) * 0.72;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = (rand() - 0.5) * 1.4;
      pos[i * 3 + 2] = Math.sin(a) * r;
      const t = Math.min(1, r / 18);
      const c =
        t < 0.25
          ? cWhite.clone().lerp(cCyan, t / 0.25)
          : t < 0.65
            ? cCyan.clone().lerp(cBlue, (t - 0.25) / 0.4)
            : cBlue.clone().lerp(cViolet, (t - 0.65) / 0.35);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    return { positions: pos, colors: col };
  }, []);

  useFrame(({ clock, pointer }, delta) => {
    const t = clock.getElapsedTime();
    if (galaxyRef.current) galaxyRef.current.rotation.y = t * 0.022;
    if (dustRef.current) dustRef.current.rotation.y = -t * 0.012;
    if (earthOrbitRef.current) earthOrbitRef.current.rotation.y = t * 0.06;

    const travelP = Math.min(1, t / 8.0);
    const easeOut = 1 - Math.pow(1 - travelP, 3);
    const targetX = pointer.x * 0.85;
    const targetY = THREE.MathUtils.lerp(0.35, 1.2, easeOut) + pointer.y * 0.42;
    const targetZ = THREE.MathUtils.lerp(22.5, 12.6, easeOut);
    camera.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), Math.min(1, delta * 2.2));
    camera.lookAt(1.8, -0.1, -1.0);
  });

  const sunPos = [-8.8, 3.8, -14.2];

  return (
    <>
      <color attach="background" args={['#02030A']} />
      <ambientLight intensity={0.13} />
      <pointLight position={sunPos} intensity={4.1} color="#fff3dc" />
      <directionalLight position={[10, -4, 6]} intensity={0.28} color="#35E6FF" />
      <directionalLight position={[-12, 6, -8]} intensity={0.26} color="#925CFF" />

      <StarField count={11000} skyboxOpacity={0.48} />

      <group ref={galaxyRef} position={[-4.8, 2.9, -18]} rotation={[0.52, 0.25, -0.34]}>
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" count={galaxyCount} array={positions} itemSize={3} />
            <bufferAttribute attach="attributes-color" count={galaxyCount} array={colors} itemSize={3} />
          </bufferGeometry>
          <pointsMaterial
            map={glowSprite}
            size={0.26}
            vertexColors
            transparent
            opacity={0.85}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>
        <points ref={dustRef}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" count={950} array={positions.slice(0, 2850)} itemSize={3} />
            <bufferAttribute attach="attributes-color" count={950} array={colors.slice(0, 2850)} itemSize={3} />
          </bufferGeometry>
          <pointsMaterial
            map={nebulaSprite}
            size={3.1}
            vertexColors
            transparent
            opacity={0.11}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" count={70} array={positions.slice(0, 210)} itemSize={3} />
            <bufferAttribute attach="attributes-color" count={70} array={colors.slice(0, 210)} itemSize={3} />
          </bufferGeometry>
          <pointsMaterial
            map={spikeSprite}
            size={1.15}
            vertexColors
            transparent
            opacity={0.75}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>
      </group>

      <group position={sunPos}>
        <SunRealisticMesh radius={1.95} />
      </group>

      <group position={[4.2, -0.25, 1.4]}>
        <EarthRealisticMesh radius={2.58} sunPosition={sunPos} rotationSpeed={0.085} />
        <group ref={earthOrbitRef}>
          <mesh position={[-4.0, 0.55, 1.8]}>
            <sphereGeometry args={[0.42, 36, 36]} />
            <meshStandardMaterial map={moonTex} bumpMap={moonTex} bumpScale={0.015} roughness={0.94} />
          </mesh>
        </group>
      </group>

      <group position={[10.5, 2.7, -7.2]} rotation={[0.32, 0.1, 0.42]}>
        <RealisticPlanetMesh
          planetId="saturn"
          radius={0.95}
          sunPosition={sunPos}
          rotationSpeed={0.18}
          ringInner={1.25}
          ringOuter={2.15}
        />
        <RealisticRingMesh
          innerRadius={1.25}
          outerRadius={2.15}
          planetRadius={0.95}
          texture={saturnRing}
          sunPosition={sunPos}
          opacity={0.95}
        />
      </group>
    </>
  );
}

export default HeroBackgroundScene;
