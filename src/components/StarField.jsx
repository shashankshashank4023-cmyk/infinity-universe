import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { CONSTELLATIONS, STARS_CATALOG } from '../data/cosmosCatalog';
import { getGlowSpriteTexture } from '../utils/proceduralTextures';
import { getMilkyWaySkyboxTexture } from '../utils/nasaTextures';

// InstancedMesh Open Star Cluster (Pleiades M45)
function InstancedStarCluster({ position, onSelect, showLabels }) {
  const meshRef = useRef();
  const count = 180;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const clusterData = useMemo(() => {
    const items = [];
    let seed = 4545;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < count; i++) {
      const r = Math.pow(rand(), 0.7) * 3.2;
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      items.push({
        pos: [r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)],
        scale: 0.04 + rand() * 0.14,
      });
    }
    return items;
  }, []);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < count; i++) {
      const d = clusterData[i];
      dummy.position.set(d.pos[0], d.pos[1], d.pos[2]);
      const twinkle = 0.85 + 0.15 * Math.sin(t * 2.5 + i);
      dummy.scale.setScalar(d.scale * twinkle);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={position}>
      <instancedMesh
        ref={meshRef}
        args={[null, null, count]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.();
        }}
      >
        <sphereGeometry args={[1, 10, 10]} />
        <meshBasicMaterial color="#bae6fd" />
      </instancedMesh>
      <mesh scale={3.6}>
        <sphereGeometry args={[1, 20, 20]} />
        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.09}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {showLabels && (
        <Html position={[0, 3.6, 0]} center distanceFactor={20}>
          <button
            type="button"
            onClick={onSelect}
            className="whitespace-nowrap rounded-full border border-sky-400/40 bg-slate-950/85 px-2.5 py-0.5 text-xs font-medium text-sky-200 hover:border-cyan-300"
          >
            Pleiades Star Cluster (M45)
          </button>
        </Html>
      )}
    </group>
  );
}

// Expanding Supernova Remnant Shock Shell (Cassiopeia A)
function SupernovaRemnantShell({ position, onSelect, showLabels }) {
  const matRef = useRef();
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  useFrame((_, delta) => {
    if (matRef.current) matRef.current.uniforms.uTime.value += delta;
  });

  return (
    <group position={position}>
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.();
        }}
      >
        <sphereGeometry args={[2.3, 48, 48]} />
        <shaderMaterial
          ref={matRef}
          transparent
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          uniforms={uniforms}
          vertexShader={`
            varying vec3 vObjPos;
            varying vec3 vNormalView;
            void main() {
              vObjPos = normalize(position);
              vNormalView = normalize(normalMatrix * normal);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            uniform float uTime;
            varying vec3 vObjPos;
            varying vec3 vNormalView;
            void main() {
              float fil = sin(vObjPos.x * 11.0 + uTime * 0.4) * cos(vObjPos.y * 13.0 - uTime * 0.3) * sin(vObjPos.z * 9.0);
              float edge = pow(1.0 - abs(vNormalView.z), 1.6);
              float pattern = smoothstep(-0.2, 0.7, fil);
              vec3 col = mix(vec3(0.95, 0.28, 0.55), vec3(0.22, 0.85, 0.96), pattern);
              gl_FragColor = vec4(col, clamp((edge * 0.6 + 0.15) * (0.4 + 0.6 * pattern), 0.0, 0.85));
            }
          `}
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshBasicMaterial color="#e0f2fe" />
      </mesh>
      {showLabels && (
        <Html position={[0, 2.7, 0]} center distanceFactor={20}>
          <button
            type="button"
            onClick={onSelect}
            className="whitespace-nowrap rounded-full border border-pink-400/45 bg-slate-950/85 px-2.5 py-0.5 text-xs font-medium text-pink-200 hover:border-pink-300"
          >
            Cassiopeia A (Supernova Remnant)
          </button>
        </Html>
      )}
    </group>
  );
}

export function StarField({
  count = 12000,
  showConstellations = false,
  onSelectObject,
  interactiveStars = false,
  showMilkyWayDome = true,
  skyboxOpacity = 0.52,
  showLabels = true,
}) {
  const pointsRef = useRef();
  const [hoveredStarId, setHoveredStarId] = useState(null);
  const glowSprite = useMemo(() => getGlowSpriteTexture(), []);
  const milkyWayMap = useMemo(
    () => (showMilkyWayDome ? getMilkyWaySkyboxTexture() : null),
    [showMilkyWayDome]
  );

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);

    const spectralPalette = [
      new THREE.Color('#93c5fd'),
      new THREE.Color('#e0f2fe'),
      new THREE.Color('#fef9c3'),
      new THREE.Color('#fed7aa'),
      new THREE.Color('#fca5a5'),
    ];

    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      const r = 75 + rand() * 260;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);

      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const pick = rand();
      const c =
        pick < 0.1
          ? spectralPalette[0]
          : pick < 0.28
            ? spectralPalette[1]
            : pick < 0.58
              ? spectralPalette[2]
              : pick < 0.82
                ? spectralPalette[3]
                : spectralPalette[4];
      const brightness = 0.65 + rand() * 0.35;
      col[i * 3] = c.r * brightness;
      col[i * 3 + 1] = c.g * brightness;
      col[i * 3 + 2] = c.b * brightness;
    }

    return { positions: pos, colors: col };
  }, [count]);

  useFrame((_, delta) => {
    if (document.hidden) return;
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.0025;
    }
  });

  const featuredPositions = useMemo(
    () => ({
      'proxima-centauri': [-13, -3.5, 4],
      'alpha-centauri-a': [-6, -2.5, 6],
      'sirius-ab': [0, 3.2, 0],
      rigel: [12, -4.5, -5],
      betelgeuse: [-11, 6.8, -6],
      'gd356-whitedwarf': [6.5, -2.0, 5.5],
    }),
    []
  );

  return (
    <group>
      {showMilkyWayDome && milkyWayMap && (
        <mesh rotation={[0.45, 0.2, 0.25]}>
          <sphereGeometry args={[280, 48, 48]} />
          <meshBasicMaterial
            map={milkyWayMap}
            side={THREE.BackSide}
            transparent
            opacity={skyboxOpacity}
            depthWrite={false}
          />
        </mesh>
      )}

      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
          <bufferAttribute attach="attributes-color" count={count} array={colors} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial
          map={glowSprite}
          size={0.95}
          vertexColors
          transparent
          opacity={0.95}
          sizeAttenuation
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {showConstellations &&
        CONSTELLATIONS.map((c) => (
          <group key={c.id}>
            {c.edges.map(([a, b], idx) => (
              <Line
                key={idx}
                points={[c.stars[a], c.stars[b]]}
                color={c.color}
                lineWidth={1.3}
                transparent
                opacity={0.55}
              />
            ))}
            {c.stars.map((pt, idx) => (
              <mesh key={idx} position={pt}>
                <sphereGeometry args={[0.22, 12, 12]} />
                <meshBasicMaterial color={c.color} />
              </mesh>
            ))}
            {showLabels && (
              <Html position={c.stars[0]} distanceFactor={28}>
                <div className="pointer-events-none whitespace-nowrap rounded-full border border-cyan-400/30 bg-slate-950/75 px-2.5 py-0.5 text-[11px] font-medium text-cyan-200">
                  {c.name}
                </div>
              </Html>
            )}
          </group>
        ))}

      {interactiveStars && (
        <>
          <BinaryStarSystem
            position={featuredPositions['sirius-ab']}
            onSelect={() => onSelectObject?.(STARS_CATALOG.find((s) => s.id === 'sirius-ab'))}
            showLabels={showLabels}
          />
          <InstancedStarCluster
            position={[11, 5.5, -2]}
            onSelect={() => onSelectObject?.(STARS_CATALOG.find((s) => s.id === 'pleiades-cluster'))}
            showLabels={showLabels}
          />
          <SupernovaRemnantShell
            position={[-2, -6.5, -4]}
            onSelect={() => onSelectObject?.(STARS_CATALOG.find((s) => s.id === 'cassiopeia-a'))}
            showLabels={showLabels}
          />
        </>
      )}

      {interactiveStars &&
        STARS_CATALOG.filter(
          (s) => !['sirius-ab', 'pleiades-cluster', 'cassiopeia-a'].includes(s.id)
        ).map((star) => {
          const pos = featuredPositions[star.id] || [0, 0, 0];
          const size =
            star.id === 'betelgeuse'
              ? 2.0
              : star.id === 'rigel'
                ? 1.45
                : star.id === 'alpha-centauri-a'
                  ? 1.0
                  : star.id === 'gd356-whitedwarf'
                    ? 0.42
                    : 0.68;
          return (
            <group key={star.id} position={pos}>
              <mesh
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectObject?.(star);
                }}
                onPointerOver={() => setHoveredStarId(star.id)}
                onPointerOut={() => setHoveredStarId(null)}
              >
                <sphereGeometry args={[size, 32, 32]} />
                <meshBasicMaterial color={star.colorHex} />
              </mesh>
              <mesh scale={1.55}>
                <sphereGeometry args={[size, 24, 24]} />
                <meshBasicMaterial
                  color={star.colorHex}
                  transparent
                  opacity={hoveredStarId === star.id ? 0.36 : 0.22}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
              {showLabels && (
                <Html position={[0, size + 0.65, 0]} center distanceFactor={18}>
                  <button
                    type="button"
                    onClick={() => onSelectObject?.(star)}
                    className="whitespace-nowrap rounded-full border border-white/20 bg-slate-950/80 px-2.5 py-0.5 text-xs font-medium text-white hover:border-cyan-400"
                  >
                    {star.name}
                  </button>
                </Html>
              )}
            </group>
          );
        })}
    </group>
  );
}

function BinaryStarSystem({ position, onSelect, showLabels }) {
  const groupRef = useRef();

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = clock.getElapsedTime() * 0.85;
    }
  });

  return (
    <group position={position}>
      <group ref={groupRef}>
        <mesh position={[-1.4, 0, 0]} onClick={(e) => { e.stopPropagation(); onSelect?.(); }}>
          <sphereGeometry args={[1.05, 32, 32]} />
          <meshBasicMaterial color="#dbeafe" />
        </mesh>
        <mesh position={[-1.4, 0, 0]} scale={1.42}>
          <sphereGeometry args={[1.05, 24, 24]} />
          <meshBasicMaterial color="#93c5fd" transparent opacity={0.24} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh position={[2.2, 0, 0]} onClick={(e) => { e.stopPropagation(); onSelect?.(); }}>
          <sphereGeometry args={[0.26, 20, 20]} />
          <meshBasicMaterial color="#f8fafc" />
        </mesh>
      </group>
      {showLabels && (
        <Html position={[0, 1.9, 0]} center distanceFactor={18}>
          <button
            type="button"
            onClick={onSelect}
            className="whitespace-nowrap rounded-full border border-sky-400/40 bg-slate-950/85 px-2.5 py-0.5 text-xs font-medium text-sky-200 hover:border-cyan-300"
          >
            Sirius A & B (Binary)
          </button>
        </Html>
      )}
    </group>
  );
}

export default StarField;
