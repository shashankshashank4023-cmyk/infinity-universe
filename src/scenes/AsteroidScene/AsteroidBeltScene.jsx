import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { StarField } from '../../components/StarField';
import { usePerformanceProfile } from '../../hooks/usePerformanceProfile';

// Builds an irregular rocky instanced prototype geometry
function createRockPrototype(seedOffset) {
  const geom = new THREE.DodecahedronGeometry(1, 1);
  const pos = geom.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n =
      Math.sin(v.x * 3.1 + seedOffset) *
      Math.cos(v.y * 2.7 - seedOffset) *
      Math.sin(v.z * 3.5 + seedOffset);
    const scale = 0.78 + n * 0.34;
    pos.setXYZ(i, v.x * scale, v.y * scale * 0.8, v.z * scale * 1.15);
  }
  geom.computeVertexNormals();
  return geom;
}

// Separate Performance-Optimized 3D Main Asteroid Belt Environment (2,400 instanced irregular rocks)
export function AsteroidBeltScene({
  speedMultiplier = 1,
  isPaused = false,
  cinemaTour = true,
  showLabels = true,
  onSelectObject,
}) {
  const instA = useRef();
  const instB = useRef();
  const instC = useRef();
  const controlsRef = useRef();
  const { camera } = useThree();
  const perf = usePerformanceProfile();

  const totalCount = perf.tier === 'high' ? 2400 : perf.tier === 'balanced' ? 1500 : 800;
  const perBatch = Math.floor(totalCount / 3);

  const geoA = useMemo(() => createRockPrototype(1.7), []);
  const geoB = useMemo(() => createRockPrototype(4.3), []);
  const geoC = useMemo(() => createRockPrototype(8.9), []);
  const matShared = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#8e8880',
        roughness: 0.92,
        metalness: 0.08,
      }),
    []
  );

  useEffect(() => {
    return () => {
      geoA.dispose();
      geoB.dispose();
      geoC.dispose();
      matShared.dispose();
    };
  }, [geoA, geoB, geoC, matShared]);

  const batches = useMemo(() => {
    let seed = 4401;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const makeBatch = (count) =>
      Array.from({ length: count }, () => ({
        r: 13.5 + rand() * 11.5,
        angle: rand() * Math.PI * 2,
        y: (rand() - 0.5) * 3.4,
        scale: 0.055 + Math.pow(rand(), 2.2) * 0.24,
        rot: [rand() * Math.PI, rand() * Math.PI, rand() * Math.PI],
        speed: 0.025 + rand() * 0.032,
      }));
    return [makeBatch(perBatch), makeBatch(perBatch), makeBatch(perBatch)];
  }, [perBatch]);

  const guideOrbitPoints = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 128; i++) {
      const a = (i / 128) * Math.PI * 2;
      pts.push([Math.cos(a) * 19.2, 0, Math.sin(a) * 19.2]);
    }
    return pts;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const camGoal = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }, delta) => {
    if (!perf.isTabVisible) return;
    const t = isPaused ? 0 : clock.getElapsedTime() * speedMultiplier;

    const refs = [instA.current, instB.current, instC.current];
    for (let bIdx = 0; bIdx < 3; bIdx++) {
      const mesh = refs[bIdx];
      const list = batches[bIdx];
      if (!mesh) continue;
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        const ang = a.angle + t * a.speed;
        dummy.position.set(Math.cos(ang) * a.r, a.y, Math.sin(ang) * a.r);
        dummy.rotation.set(a.rot[0] + t * 0.18, a.rot[1] + t * 0.12, a.rot[2]);
        dummy.scale.setScalar(a.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }

    if (cinemaTour && controlsRef.current) {
      const ft = clock.getElapsedTime() * 0.12;
      const r = 19.0 + Math.sin(ft * 1.5) * 4.2;
      camGoal.set(Math.cos(ft) * r, 2.4 + Math.sin(ft * 0.9) * 1.8, Math.sin(ft) * r);
      camera.position.lerp(camGoal, Math.min(1, delta * 1.5));
      controlsRef.current.target.set(Math.cos(ft + 0.35) * 19.0, 0, Math.sin(ft + 0.35) * 19.0);
      controlsRef.current.update();
    }
  });

  return (
    <>
      <color attach="background" args={['#050507']} />
      <ambientLight intensity={0.18} color="#94A3B8" />
      <pointLight position={[0, 0, 0]} intensity={3.2} distance={140} decay={0.25} color="#fff3dc" />

      <StarField count={perf.backgroundStarCount} skyboxOpacity={0.42} />

      {/* Central Sun marker */}
      <mesh>
        <sphereGeometry args={[1.4, 24, 24]} />
        <meshBasicMaterial color="#FFB45E" />
      </mesh>

      <Line points={guideOrbitPoints} color="#E8B85D" lineWidth={0.75} transparent opacity={0.22} />

      <instancedMesh ref={instA} args={[geoA, matShared, perBatch]} />
      <instancedMesh ref={instB} args={[geoB, matShared, perBatch]} />
      <instancedMesh ref={instC} args={[geoC, matShared, perBatch]} />

      {showLabels && (
        <Html position={[19.2, 1.8, 0]} center distanceFactor={24}>
          <div className="whitespace-nowrap rounded-full border border-[#E8B85D]/45 bg-[#0C0D12]/85 px-3 py-1 font-mono text-[10px] text-[#FAF7F0] backdrop-blur-md">
            Main Asteroid Belt (2.2 – 3.2 AU · {totalCount.toLocaleString()} Instanced Bodies)
          </div>
        </Html>
      )}

      <OrbitControls ref={controlsRef} enableDamping dampingFactor={0.07} minDistance={3.0} maxDistance={48} />
    </>
  );
}

export default AsteroidBeltScene;
