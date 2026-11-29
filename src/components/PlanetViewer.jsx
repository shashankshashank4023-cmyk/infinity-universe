import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { PLANETS } from '../data/cosmosCatalog';
import { StarField } from './StarField';
import { EarthRealisticMesh } from './EarthRealisticMesh';
import { SunRealisticMesh } from './SunRealisticMesh';
import { RealisticPlanetMesh, RealisticRingMesh } from './RealisticPlanetMesh';
import { MoonModel } from './MoonModel';
import { SolarSystemScene } from './SolarSystemScene';
import { getRingTexture } from '../utils/proceduralTextures';

const PLANET_HOTSPOTS = {
  earth: [
    { pos: [1.55, 1.35, 1.15], label: 'Tropospheric Cloud Deck', detail: 'Active cyclone and cloud shadow layer cast dynamically over oceans.' },
    { pos: [-1.85, -0.45, 1.4], label: 'Terminator & City Lights', detail: 'Infrared night-side urban illumination emerging along solar twilight.' },
  ],
  mars: [
    { pos: [-1.45, 0.9, 1.65], label: 'Olympus Mons (~21.9 km)', detail: 'Tallest known planetary shield volcano in the Solar System.' },
    { pos: [1.1, -0.25, 2.05], label: 'Valles Marineris Canyon', detail: '4,000 km tectonic rift system scarring the Martian equator.' },
  ],
  jupiter: [
    { pos: [0.95, -0.82, 2.02], label: 'Great Red Spot', detail: 'Persistent high-pressure anticyclonic storm larger than Earth.' },
    { pos: [-1.35, 1.1, 1.6], label: 'Equatorial Cloud Belts', detail: 'Ammonia-hydrosulfide counter-flowing jet streams.' },
  ],
  saturn: [
    { pos: [3.85, 0.12, 0.45], label: 'Cassini Division', detail: '4,800 km gravitational orbital resonance gap inside the A & B rings.' },
    { pos: [0.4, -0.65, 2.28], label: 'Projected Ring Shadow', detail: 'Real-time solar shadow cast by translucent icy ring particles.' },
  ],
};

export function PlanetViewer({
  object,
  cameraMode = 'overview',
  speedMultiplier = 1,
  isPaused = false,
  showLabels = true,
  showOrbits = true,
  onSelectObject,
  onSelectHotspot,
  resetSignal = 0,
}) {
  const controlsRef = useRef();
  const { camera } = useThree();
  const prevCamRef = useRef(cameraMode);

  // Full Solar System Overview mode if user opened the whole system card
  if (object?.id === 'solar-system-overview') {
    return (
      <SolarSystemScene
        selectedObject={null}
        onSelectObject={onSelectObject}
        speedMultiplier={speedMultiplier}
        isPaused={isPaused}
        showOrbits={showOrbits}
        showAsteroids
        showLabels={showLabels}
        resetSignal={resetSignal}
      />
    );
  }

  const isMoon = object?.category === 'moon';
  const planet = useMemo(
    () =>
      isMoon
        ? null
        : PLANETS.find((p) => p.id === object?.id) || PLANETS.find((p) => p.id === 'earth'),
    [object?.id, isMoon]
  );

  const saturnRingTex = useTexture('/textures/2k_saturn_ring_alpha.png');
  saturnRingTex.colorSpace = THREE.SRGBColorSpace;

  const ringMap = useMemo(() => {
    if (!planet?.visual?.hasRings) return null;
    return planet.id === 'saturn' ? saturnRingTex : getRingTexture(planet.id);
  }, [planet, saturnRingTex]);

  useFrame((_, delta) => {
    if (prevCamRef.current !== cameraMode && controlsRef.current) {
      const hasRings = Boolean(planet?.visual?.hasRings);
      const goal =
        cameraMode === 'closeup'
          ? new THREE.Vector3(2.4, 0.85, hasRings ? 4.4 : 3.35)
          : new THREE.Vector3(0, hasRings ? 2.5 : 1.35, hasRings ? 8.8 : 6.2);
      camera.position.lerp(goal, Math.min(1, delta * 3.8));
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
      if (camera.position.distanceTo(goal) < 0.08) {
        prevCamRef.current = cameraMode;
      }
    }
  });

  const sunPos = [14, 5, 10];
  const heroRadius = 2.35;

  if (isMoon) {
    return (
      <>
        <color attach="background" args={['#050507']} />
        <ambientLight intensity={0.14} />
        <directionalLight position={sunPos} intensity={2.8} color="#fff7ed" />
        <StarField count={9500} skyboxOpacity={0.34} />
        <MoonModel
          moon={{
            id: object.id,
            name: object.name,
            radius: 2.15,
            orbitRadius: 0,
            orbitSpeed: 0,
            color: object.accent || '#cbd5e1',
            textureType: object.id === 'moon' ? 'moon' : object.visual?.textureType || 'moon',
          }}
          sunPosition={sunPos}
          showOrbits={false}
          showLabel={false}
          speedMultiplier={isPaused ? 0 : speedMultiplier}
        />
        <OrbitControls ref={controlsRef} enableDamping dampingFactor={0.07} minDistance={2.8} maxDistance={14} />
      </>
    );
  }

  const tiltRad = THREE.MathUtils.degToRad(planet.visual.axialTiltDeg || 0);
  const rInner = planet.id === 'saturn' ? 2.9 : 2.75;
  const rOuter = planet.id === 'saturn' ? 5.3 : 3.4;
  const hotspots = PLANET_HOTSPOTS[planet.id] || [];

  return (
    <>
      <color attach="background" args={['#03040A']} />
      <ambientLight intensity={0.12} />
      <directionalLight position={sunPos} intensity={2.75} color="#fff7ed" />
      <directionalLight position={[-10, -4, -10]} intensity={0.26} color="#42E5FF" />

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

        {showLabels &&
          hotspots.map((spot) => (
            <Html key={spot.label} position={spot.pos} center distanceFactor={10}>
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

      {showOrbits &&
        planet.visual.moons?.map((m, idx) => (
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

      <OrbitControls ref={controlsRef} enableDamping dampingFactor={0.07} minDistance={2.9} maxDistance={16} />
    </>
  );
}

export default PlanetViewer;
