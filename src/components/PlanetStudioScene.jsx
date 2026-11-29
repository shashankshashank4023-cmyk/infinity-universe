import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { PLANETS } from '../data/cosmosCatalog';
import { StarField } from './StarField';
import { EarthRealisticMesh } from './EarthRealisticMesh';
import { SunRealisticMesh } from './SunRealisticMesh';
import { RealisticPlanetMesh, RealisticRingMesh } from './RealisticPlanetMesh';
import { MoonModel } from './MoonModel';
import { getRingTexture } from '../utils/proceduralTextures';

export function PlanetStudioScene({
  planetId = 'earth',
  speedMultiplier = 1,
  isPaused = false,
  cinemaTour = false,
  onSelectObject,
}) {
  const controlsRef = useRef();
  const { camera } = useThree();

  const planet = useMemo(
    () => PLANETS.find((p) => p.id === planetId) || PLANETS.find((p) => p.id === 'earth'),
    [planetId]
  );

  const saturnRingTex = useTexture('/textures/2k_saturn_ring_alpha.png');
  saturnRingTex.colorSpace = THREE.SRGBColorSpace;

  const ringMap = useMemo(() => {
    if (!planet.visual.hasRings) return null;
    return planet.id === 'saturn' ? saturnRingTex : getRingTexture(planet.id);
  }, [planet.visual.hasRings, planet.id, saturnRingTex]);

  useFrame(({ clock }, delta) => {
    if (cinemaTour && controlsRef.current) {
      const t = clock.getElapsedTime() * 0.22;
      const dist = planet.visual.hasRings ? 8.8 : 6.4;
      camera.position.lerp(
        new THREE.Vector3(Math.cos(t) * dist, 1.5 + Math.sin(t * 0.9) * 1.1, Math.sin(t) * dist),
        Math.min(1, delta * 2.2)
      );
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  });

  const tiltRad = THREE.MathUtils.degToRad(planet.visual.axialTiltDeg || 0);
  const heroRadius = 2.35;
  const sunPos = [14, 5, 10];
  const rInner = planet.id === 'saturn' ? 2.9 : 2.75;
  const rOuter = planet.id === 'saturn' ? 5.3 : 3.4;

  return (
    <>
      <color attach="background" args={['#030611']} />
      <ambientLight intensity={0.12} />
      <directionalLight position={sunPos} intensity={2.65} color="#fff7ed" />
      <directionalLight position={[-10, -4, -10]} intensity={0.24} color="#00C8FF" />

      <StarField count={9500} skyboxOpacity={0.34} />

      <group key={planet.id} rotation={[0, 0, tiltRad]}>
        {planet.id === 'sun' ? (
          <SunRealisticMesh
            radius={heroRadius}
            isPaused={isPaused}
            speedMultiplier={speedMultiplier}
          />
        ) : planet.visual.hasDayNight ? (
          <EarthRealisticMesh
            radius={heroRadius}
            sunPosition={sunPos}
            rotationSpeed={0.14}
            isPaused={isPaused}
            speedMultiplier={speedMultiplier}
          />
        ) : (
          <RealisticPlanetMesh
            planetId={planet.id}
            radius={heroRadius}
            sunPosition={sunPos}
            rotationSpeed={0.14}
            isPaused={isPaused}
            speedMultiplier={speedMultiplier}
            ringInner={rInner}
            ringOuter={rOuter}
          />
        )}

        {planet.visual.hasRings && ringMap && (
          <RealisticRingMesh
            innerRadius={rInner}
            outerRadius={rOuter}
            planetRadius={heroRadius}
            texture={ringMap}
            sunPosition={sunPos}
            opacity={planet.visual.ringOpacity ?? 0.96}
          />
        )}
      </group>

      {planet.visual.moons?.map((m, idx) => (
        <MoonModel
          key={m.id}
          moon={{
            ...m,
            radius: Math.max(0.18, m.radius * 1.35),
            orbitRadius: (planet.visual.hasRings ? 5.6 : 3.4) + idx * 0.72,
          }}
          sunPosition={sunPos}
          speedMultiplier={isPaused ? 0 : speedMultiplier * 0.75}
          showOrbits
          showLabel={false}
          onSelectObject={onSelectObject}
        />
      ))}

      <OrbitControls ref={controlsRef} enableDamping dampingFactor={0.07} minDistance={3.8} maxDistance={16} />
    </>
  );
}

export default PlanetStudioScene;
