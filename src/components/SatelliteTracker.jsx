import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { SPACECRAFT_CATALOG } from '../data/cosmosCatalog';
import { StarField } from './StarField';
import { EarthRealisticMesh } from './EarthRealisticMesh';

function latLonToCartesian(latDeg, lonDeg, radius) {
  const lat = THREE.MathUtils.degToRad(latDeg);
  const lon = THREE.MathUtils.degToRad(lonDeg);
  const x = radius * Math.cos(lat) * Math.cos(lon);
  const y = radius * Math.sin(lat);
  const z = -radius * Math.cos(lat) * Math.sin(lon);
  return [x, y, z];
}

function ISSSpacecraftMesh() {
  const wingOffsets = [-0.26, -0.18, 0.18, 0.26];
  return (
    <group scale={2.05}>
      <mesh>
        <boxGeometry args={[0.66, 0.028, 0.028]} />
        <meshStandardMaterial color="#EAF3FF" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.036, 0.036, 0.36, 18]} />
        <meshStandardMaterial color="#f8fafc" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0.06, 0, 0.045]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.026, 0.026, 0.12, 14]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.55} roughness={0.32} />
      </mesh>
      <mesh position={[-0.06, 0, 0.045]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.026, 0.026, 0.12, 14]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.55} roughness={0.32} />
      </mesh>
      <mesh position={[-0.085, 0.022, -0.075]}>
        <boxGeometry args={[0.06, 0.008, 0.12]} />
        <meshStandardMaterial color="#EAF3FF" roughness={0.42} />
      </mesh>
      <mesh position={[0.085, 0.022, -0.075]}>
        <boxGeometry args={[0.06, 0.008, 0.12]} />
        <meshStandardMaterial color="#EAF3FF" roughness={0.42} />
      </mesh>
      {wingOffsets.map((xPos, idx) => (
        <group key={idx} position={[xPos, 0, 0]}>
          <mesh position={[0, 0, 0.14]}>
            <boxGeometry args={[0.052, 0.006, 0.24]} />
            <meshStandardMaterial
              color="#FF9B45"
              emissive="#92400e"
              emissiveIntensity={0.42}
              metalness={0.75}
              roughness={0.24}
            />
          </mesh>
          <mesh position={[0, 0, -0.14]}>
            <boxGeometry args={[0.052, 0.006, 0.24]} />
            <meshStandardMaterial
              color="#FF9B45"
              emissive="#92400e"
              emissiveIntensity={0.42}
              metalness={0.75}
              roughness={0.24}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function HubbleTelescopeMesh() {
  return (
    <group scale={1.45}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.055, 0.06, 0.28, 20]} />
        <meshStandardMaterial color="#EAF3FF" metalness={0.88} roughness={0.22} />
      </mesh>
      <mesh position={[0.16, 0.04, 0]} rotation={[0, 0, -0.5]}>
        <boxGeometry args={[0.08, 0.008, 0.09]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.82} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0, 0.18]}>
        <boxGeometry args={[0.08, 0.006, 0.24]} />
        <meshStandardMaterial color="#00C8FF" emissive="#08152B" emissiveIntensity={0.45} metalness={0.65} />
      </mesh>
      <mesh position={[0, 0, -0.18]}>
        <boxGeometry args={[0.08, 0.006, 0.24]} />
        <meshStandardMaterial color="#00C8FF" emissive="#08152B" emissiveIntensity={0.45} metalness={0.65} />
      </mesh>
    </group>
  );
}

function JWSTTelescopeMesh() {
  return (
    <group scale={1.5}>
      <mesh position={[0, -0.04, 0]} scale={[1.45, 0.04, 0.9]}>
        <octahedronGeometry args={[0.18, 0]} />
        <meshStandardMaterial color="#cbd5e1" emissive="#7547FF" emissiveIntensity={0.25} metalness={0.88} roughness={0.18} />
      </mesh>
      <mesh position={[0.02, 0.09, 0]} rotation={[0, Math.PI / 2, 0]}>
        <cylinderGeometry args={[0.11, 0.11, 0.018, 6]} />
        <meshStandardMaterial color="#FF9B45" emissive="#ca8a04" emissiveIntensity={0.45} metalness={0.92} roughness={0.16} />
      </mesh>
      <mesh position={[0.11, 0.09, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.006, 0.006, 0.14, 8]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh position={[0.18, 0.09, 0]}>
        <sphereGeometry args={[0.018, 12, 12]} />
        <meshStandardMaterial color="#FF9B45" metalness={0.92} />
      </mesh>
    </group>
  );
}

function OrbitingSatellite({ craft, speedMultiplier, isSelected, onSelect, showLabels = true }) {
  const craftRef = useRef();
  const angleRef = useRef(
    craft.id === 'iss' ? 0.85 : (craft.id.charCodeAt(0) % 6) * 1.05
  );
  const { orbitRadius, inclinationDeg, speed, color } = craft.visual;
  const incRad = THREE.MathUtils.degToRad(inclinationDeg);

  const ringPoints = useMemo(() => {
    const pts = [];
    const segs = 96;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push([Math.cos(a) * orbitRadius, 0, Math.sin(a) * orbitRadius]);
    }
    return pts;
  }, [orbitRadius]);

  useFrame((_, delta) => {
    angleRef.current += delta * speed * speedMultiplier * 0.45;
    if (craftRef.current) {
      craftRef.current.position.set(
        Math.cos(angleRef.current) * orbitRadius,
        0,
        Math.sin(angleRef.current) * orbitRadius
      );
      craftRef.current.rotation.y = -angleRef.current;
    }
  });

  return (
    <group rotation={[incRad, 0, 0]}>
      <Line
        points={ringPoints}
        color={color}
        lineWidth={isSelected ? 1.8 : 0.85}
        transparent
        opacity={isSelected ? 0.88 : 0.4}
      />
      <group
        ref={craftRef}
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.(craft);
        }}
      >
        {craft.id === 'iss' ? (
          <ISSSpacecraftMesh />
        ) : craft.id === 'hubble' ? (
          <HubbleTelescopeMesh />
        ) : craft.id === 'jwst' ? (
          <JWSTTelescopeMesh />
        ) : (
          <group>
            <mesh>
              <boxGeometry args={[0.14, 0.08, 0.14]} />
              <meshStandardMaterial color="#EAF3FF" metalness={0.75} roughness={0.28} />
            </mesh>
            <mesh position={[0.22, 0, 0]}>
              <boxGeometry args={[0.24, 0.015, 0.09]} />
              <meshStandardMaterial color="#00C8FF" emissive={color} emissiveIntensity={0.4} />
            </mesh>
            <mesh position={[-0.22, 0, 0]}>
              <boxGeometry args={[0.24, 0.015, 0.09]} />
              <meshStandardMaterial color="#00C8FF" emissive={color} emissiveIntensity={0.4} />
            </mesh>
          </group>
        )}

        {showLabels && (
          <Html position={[0, craft.id === 'iss' ? 0.38 : 0.28, 0]} center distanceFactor={14}>
            <button
              type="button"
              onClick={() => onSelect?.(craft)}
              className={`whitespace-nowrap rounded-full px-2.5 py-0.5 font-display text-[10px] font-medium backdrop-blur-md transition ${
                isSelected
                  ? 'border border-[#00C8FF] bg-[#08152B]/90 text-[#EAF3FF] shadow-[0_0_12px_rgba(0,200,255,0.4)]'
                  : 'border border-white/15 bg-[#030611]/80 text-[#EAF3FF]/85 hover:border-[#00C8FF]'
              }`}
            >
              {craft.name.split(' (')[0]}
            </button>
          </Html>
        )}
      </group>
    </group>
  );
}

export function SatelliteTracker({
  selectedObject,
  onSelectObject,
  speedMultiplier = 1,
  issTelemetry,
  cinemaTour = false,
  showLabels = true,
}) {
  const controlsRef = useRef();
  const { camera } = useThree();

  useFrame(({ clock }, delta) => {
    if (cinemaTour && controlsRef.current) {
      const t = clock.getElapsedTime() * 0.25;
      camera.position.lerp(
        new THREE.Vector3(Math.cos(t) * 6.2, 2.2 + Math.sin(t * 1.2) * 1.4, Math.sin(t) * 6.2),
        Math.min(1, delta * 2.2)
      );
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  });

  const issGroundPin = useMemo(() => {
    if (!issTelemetry?.data) return null;
    const { latitude, longitude } = issTelemetry.data;
    if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;
    return latLonToCartesian(latitude, longitude, 1.81);
  }, [issTelemetry]);

  return (
    <>
      <color attach="background" args={['#030611']} />
      <ambientLight intensity={0.28} />
      <directionalLight position={[12, 8, 10]} intensity={2.4} color="#fff7ed" />
      <StarField count={8500} />

      <group>
        <EarthRealisticMesh
          radius={1.75}
          sunPosition={[12, 8, 10]}
          rotationSpeed={0.05}
          speedMultiplier={speedMultiplier}
        />

        {issGroundPin && (
          <group position={issGroundPin}>
            <mesh>
              <sphereGeometry args={[0.055, 16, 16]} />
              <meshBasicMaterial color="#00C8FF" />
            </mesh>
            {showLabels && (
              <Html position={[0, 0.14, 0]} center distanceFactor={10}>
                <div className="pointer-events-none whitespace-nowrap rounded-full border border-[#00C8FF]/50 bg-[#08152B]/90 px-2 py-0.5 font-mono text-[9px] text-[#00C8FF]">
                  ISS Sub-Point {issTelemetry?.isFallback ? '(Ref)' : '(Live)'}
                </div>
              </Html>
            )}
          </group>
        )}
      </group>

      {SPACECRAFT_CATALOG.map((craft) => (
        <OrbitingSatellite
          key={craft.id}
          craft={craft}
          speedMultiplier={speedMultiplier}
          isSelected={selectedObject?.id === craft.id}
          onSelect={onSelectObject}
          showLabels={showLabels}
        />
      ))}

      <OrbitControls ref={controlsRef} enableDamping dampingFactor={0.07} minDistance={3.0} maxDistance={18} />
    </>
  );
}

export default SatelliteTracker;
