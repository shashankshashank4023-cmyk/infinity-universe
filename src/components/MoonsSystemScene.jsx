import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, Line, OrbitControls, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { PLANETS } from '../data/cosmosCatalog';
import { MoonModel } from './MoonModel';
import { StarField } from './StarField';
import { EarthRealisticMesh } from './EarthRealisticMesh';
import { RealisticPlanetMesh, RealisticRingMesh } from './RealisticPlanetMesh';

export function MoonsSystemScene({
  onSelectObject,
  speedMultiplier = 1,
  showOrbits = true,
  moonPhaseDeg = 90,
  cinemaTour = false,
}) {
  const controlsRef = useRef();
  const { camera } = useThree();

  const saturnRing = useTexture('/textures/2k_saturn_ring_alpha.png');
  saturnRing.colorSpace = THREE.SRGBColorSpace;

  const earthData = useMemo(() => PLANETS.find((p) => p.id === 'earth'), []);
  const jupiterData = useMemo(() => PLANETS.find((p) => p.id === 'jupiter'), []);
  const saturnData = useMemo(() => PLANETS.find((p) => p.id === 'saturn'), []);

  const earthMoon = useMemo(
    () => ({
      id: 'moon',
      name: 'The Moon (Luna)',
      radius: 0.44,
      orbitRadius: 3.4,
      orbitSpeed: 1.0,
      color: '#cbd5e1',
      textureType: 'moon',
    }),
    []
  );

  const ringRadii = [2.2, 3.4, 4.4];
  const concentricRings = useMemo(
    () =>
      ringRadii.map((r) => {
        const pts = [];
        for (let i = 0; i <= 96; i++) {
          const a = (i / 96) * Math.PI * 2;
          pts.push([Math.cos(a) * r, 0, Math.sin(a) * r]);
        }
        return pts;
      }),
    []
  );

  useFrame(({ clock }, delta) => {
    if (cinemaTour && controlsRef.current) {
      const t = clock.getElapsedTime() * 0.25;
      camera.position.lerp(
        new THREE.Vector3(Math.cos(t) * 9.0, 3.4 + Math.sin(t) * 1.5, Math.sin(t) * 9.0),
        Math.min(1, delta * 2.2)
      );
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  });

  const phaseRad = THREE.MathUtils.degToRad(moonPhaseDeg);
  const sunPos = [-14, 7, 10];

  return (
    <>
      <color attach="background" args={['#030611']} />
      <ambientLight intensity={0.22} />
      <directionalLight position={sunPos} intensity={2.4} color="#fff7ed" />
      <StarField count={8000} />

      <group position={[0, 0, 0]}>
        <EarthRealisticMesh
          radius={1.45}
          sunPosition={sunPos}
          rotationSpeed={0.14}
          speedMultiplier={speedMultiplier}
          onClick={() => earthData && onSelectObject?.(earthData)}
        />

        {showOrbits &&
          concentricRings.map((pts, idx) => (
            <Line
              key={idx}
              points={pts}
              color="#00C8FF"
              lineWidth={idx === 1 ? 1.2 : 0.65}
              transparent
              opacity={idx === 1 ? 0.55 : 0.22}
            />
          ))}

        <MoonModel
          moon={earthMoon}
          sunPosition={sunPos}
          phaseAngleRad={phaseRad}
          showOrbits={false}
          showLabel
          onSelectObject={onSelectObject}
        />

        <Html position={[0, 2.25, 0]} center distanceFactor={16}>
          <div className="whitespace-nowrap rounded-full border border-[#00C8FF]/45 bg-[#08152B]/85 px-2.5 py-0.5 font-display text-[11px] font-semibold text-[#EAF3FF] backdrop-blur-md">
            Earth & Lunar Phases
          </div>
        </Html>
      </group>

      <group position={[-12.5, 0, -4]}>
        <RealisticPlanetMesh
          planetId="jupiter"
          radius={1.45}
          sunPosition={sunPos}
          rotationSpeed={0.28}
          speedMultiplier={speedMultiplier}
          onClick={() => jupiterData && onSelectObject?.(jupiterData)}
        />
        {jupiterData?.visual.moons?.map((m) => (
          <MoonModel
            key={m.id}
            moon={m}
            sunPosition={sunPos}
            speedMultiplier={speedMultiplier}
            showOrbits={showOrbits}
            showLabel
            onSelectObject={onSelectObject}
          />
        ))}
        <Html position={[0, 2.25, 0]} center distanceFactor={20}>
          <div className="whitespace-nowrap rounded-full border border-[#FF9B45]/45 bg-[#08152B]/85 px-2.5 py-0.5 font-display text-[11px] font-semibold text-[#FF9B45] backdrop-blur-md">
            Jupiter & Galilean Moons
          </div>
        </Html>
      </group>

      <group position={[12.5, 0, -4]}>
        <group rotation={[0.25, 0, 0.3]}>
          <RealisticPlanetMesh
            planetId="saturn"
            radius={1.2}
            sunPosition={sunPos}
            rotationSpeed={0.25}
            speedMultiplier={speedMultiplier}
            ringInner={1.5}
            ringOuter={2.6}
            onClick={() => saturnData && onSelectObject?.(saturnData)}
          />
          <RealisticRingMesh
            innerRadius={1.5}
            outerRadius={2.6}
            planetRadius={1.2}
            texture={saturnRing}
            sunPosition={sunPos}
            opacity={0.95}
          />
        </group>
        {saturnData?.visual.moons?.map((m) => (
          <MoonModel
            key={m.id}
            moon={m}
            sunPosition={sunPos}
            speedMultiplier={speedMultiplier}
            showOrbits={showOrbits}
            showLabel
            onSelectObject={onSelectObject}
          />
        ))}
        <Html position={[0, 2.25, 0]} center distanceFactor={20}>
          <div className="whitespace-nowrap rounded-full border border-[#FF9B45]/45 bg-[#08152B]/85 px-2.5 py-0.5 font-display text-[11px] font-semibold text-[#EAF3FF] backdrop-blur-md">
            Saturn, Titan & Enceladus
          </div>
        </Html>
      </group>

      <OrbitControls ref={controlsRef} enableDamping dampingFactor={0.07} minDistance={4} maxDistance={40} />
    </>
  );
}

export default MoonsSystemScene;
