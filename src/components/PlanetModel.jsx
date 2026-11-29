import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { getRingTexture } from '../utils/proceduralTextures';
import { getRealSaturnRingTexture } from '../utils/nasaTextures';
import { MoonModel } from './MoonModel';
import { EarthRealisticMesh } from './EarthRealisticMesh';
import { SunRealisticMesh } from './SunRealisticMesh';
import { RealisticPlanetMesh, RealisticRingMesh } from './RealisticPlanetMesh';

export function PlanetModel({
  planet,
  speedMultiplier = 1,
  isPaused = false,
  showOrbits = true,
  showLabels = true,
  isSelected = false,
  onSelectPlanet,
  registerPlanetRef,
}) {
  const orbitGroupRef = useRef();
  const bodyRef = useRef();
  const [hovered, setHovered] = useState(false);

  const { radius, orbitRadius, orbitSpeed, rotationSpeed, axialTiltDeg, initialAngle = 0 } =
    planet.visual;

  const ringMap = useMemo(() => {
    if (!planet.visual.hasRings) return null;
    return planet.id === 'saturn' ? getRealSaturnRingTexture() : getRingTexture(planet.id);
  }, [planet.visual.hasRings, planet.id]);

  const orbitPoints = useMemo(() => {
    if (!orbitRadius) return [];
    const pts = [];
    const segments = 144;
    for (let i = 0; i <= segments; i++) {
      const theta = (i / segments) * Math.PI * 2;
      pts.push([Math.cos(theta) * orbitRadius, 0, Math.sin(theta) * orbitRadius]);
    }
    return pts;
  }, [orbitRadius]);

  const angleRef = useRef(initialAngle);

  useFrame((_, delta) => {
    const dt = isPaused ? 0 : delta * speedMultiplier;
    if (orbitRadius > 0 && orbitGroupRef.current) {
      angleRef.current += dt * orbitSpeed * 0.22;
      orbitGroupRef.current.position.set(
        Math.cos(angleRef.current) * orbitRadius,
        0,
        Math.sin(angleRef.current) * orbitRadius
      );
    }
    if (registerPlanetRef && orbitGroupRef.current) {
      registerPlanetRef(planet.id, orbitGroupRef.current);
    }
  });

  const handleSelect = (e) => {
    e.stopPropagation();
    onSelectPlanet?.(planet);
  };

  const tiltRad = THREE.MathUtils.degToRad(axialTiltDeg || 0);

  return (
    <group>
      {showOrbits && orbitRadius > 0 && (
        <Line
          points={orbitPoints}
          color={isSelected ? '#00C8FF' : hovered ? '#8493AD' : '#1e293b'}
          lineWidth={isSelected ? 1.6 : 0.85}
          transparent
          opacity={isSelected ? 0.88 : 0.45}
        />
      )}

      <group
        ref={orbitGroupRef}
        position={[Math.cos(initialAngle) * orbitRadius, 0, Math.sin(initialAngle) * orbitRadius]}
      >
        <group rotation={[0, 0, tiltRad]}>
          {planet.id === 'sun' ? (
            <SunRealisticMesh
              radius={radius}
              onClick={handleSelect}
              isPaused={isPaused}
              speedMultiplier={speedMultiplier}
            />
          ) : planet.visual.hasDayNight ? (
            <EarthRealisticMesh
              radius={radius}
              sunPosition={[0, 0, 0]}
              rotationSpeed={rotationSpeed}
              isPaused={isPaused}
              speedMultiplier={speedMultiplier}
              bodyRefExternal={bodyRef}
              onClick={handleSelect}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHovered(true);
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                setHovered(false);
                document.body.style.cursor = 'auto';
              }}
            />
          ) : (
            <RealisticPlanetMesh
              planetId={planet.id}
              radius={radius}
              sunPosition={[0, 0, 0]}
              rotationSpeed={rotationSpeed}
              isPaused={isPaused}
              speedMultiplier={speedMultiplier}
              ringInner={planet.visual.ringInner}
              ringOuter={planet.visual.ringOuter}
              bodyRefExternal={bodyRef}
              onClick={handleSelect}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHovered(true);
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                setHovered(false);
                document.body.style.cursor = 'auto';
              }}
            />
          )}

          {(isSelected || hovered) && (
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[radius * 1.28, radius * 1.38, 64]} />
              <meshBasicMaterial
                color={isSelected ? '#38bdf8' : '#e2e8f0'}
                side={THREE.DoubleSide}
                transparent
                opacity={isSelected ? 0.85 : 0.45}
              />
            </mesh>
          )}

          {planet.visual.hasRings && ringMap && (
            <RealisticRingMesh
              innerRadius={planet.visual.ringInner}
              outerRadius={planet.visual.ringOuter}
              planetRadius={radius}
              texture={ringMap}
              sunPosition={[0, 0, 0]}
              opacity={planet.visual.ringOpacity ?? 0.95}
            />
          )}
        </group>

        {planet.visual.moons?.map((moon) => (
          <MoonModel
            key={moon.id}
            moon={moon}
            speedMultiplier={isPaused ? 0 : speedMultiplier}
            showOrbits={showOrbits}
            showLabel={showLabels && isSelected}
            onSelectObject={onSelectPlanet}
          />
        ))}

        {showLabels && (
          <Html position={[0, radius + 0.55, 0]} center distanceFactor={28}>
            <button
              type="button"
              onClick={handleSelect}
              className={`whitespace-nowrap rounded-full px-2.5 py-0.5 font-display text-[11px] font-medium backdrop-blur-md transition ${
                isSelected
                  ? 'border border-[#00C8FF] bg-[#08152B]/90 text-[#EAF3FF] shadow-[0_0_16px_rgba(0,200,255,0.3)]'
                  : 'border border-white/15 bg-[#030611]/80 text-[#EAF3FF]/85 hover:border-[#00C8FF]/70'
              }`}
            >
              {planet.name}
            </button>
          </Html>
        )}
      </group>
    </group>
  );
}

function RingMesh({ innerRadius, outerRadius, texture, opacity }) {
  const geometry = useMemo(() => {
    const geom = new THREE.RingGeometry(innerRadius, outerRadius, 128, 1);
    const pos = geom.attributes.position;
    const uv = geom.attributes.uv;
    const v3 = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v3.fromBufferAttribute(pos, i);
      const r = v3.length();
      const u = (r - innerRadius) / (outerRadius - innerRadius);
      uv.setXY(i, u, 0.5);
    }
    return geom;
  }, [innerRadius, outerRadius]);

  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]}>
      <meshStandardMaterial
        map={texture}
        transparent
        opacity={opacity}
        side={THREE.DoubleSide}
        roughness={0.8}
        depthWrite={false}
      />
    </mesh>
  );
}

export default PlanetModel;
