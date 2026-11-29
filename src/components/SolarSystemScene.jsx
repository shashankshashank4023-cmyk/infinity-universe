import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { PLANETS } from '../data/cosmosCatalog';
import { PlanetModel } from './PlanetModel';
import { StarField } from './StarField';

// Instanced main Asteroid Belt between Mars (16.5) and Jupiter (23.8)
function AsteroidBelt({ count = 1600, speedMultiplier = 1, isPaused = false }) {
  const meshRef = useRef();

  const asteroids = useMemo(() => {
    const list = [];
    let seed = 8821;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < count; i++) {
      const r = 18.6 + rand() * 3.1;
      const angle = rand() * Math.PI * 2;
      const y = (rand() - 0.5) * 1.15;
      const scale = 0.03 + rand() * 0.085;
      list.push({
        r,
        angle,
        y,
        scale,
        rot: [rand() * Math.PI, rand() * Math.PI, rand() * Math.PI],
        speed: 0.04 + rand() * 0.04,
      });
    }
    return list;
  }, [count]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const initializedRef = useRef(false);

  useFrame(({ clock }) => {
    if (!meshRef.current || document.hidden) return;
    if (isPaused && initializedRef.current) return;
    initializedRef.current = true;
    const t = isPaused ? 0 : clock.getElapsedTime() * speedMultiplier;
    for (let i = 0; i < asteroids.length; i++) {
      const a = asteroids[i];
      const ang = a.angle + t * a.speed;
      dummy.position.set(Math.cos(ang) * a.r, a.y, Math.sin(ang) * a.r);
      dummy.rotation.set(a.rot[0] + t * 0.2, a.rot[1] + t * 0.15, a.rot[2]);
      dummy.scale.set(a.scale, a.scale * 0.78, a.scale * 1.15);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#94a3b8" roughness={0.92} metalness={0.1} />
    </instancedMesh>
  );
}

export function SolarSystemScene({
  selectedObject,
  onSelectObject,
  speedMultiplier = 1,
  isPaused = false,
  showOrbits = true,
  showAsteroids = true,
  showLabels = true,
  resetSignal = 0,
  cinemaTour = false,
}) {
  const controlsRef = useRef();
  const planetRefs = useRef({});
  const { camera } = useThree();
  const lastResetRef = useRef(resetSignal);
  const lastTargetIdRef = useRef(null);
  const isFlyingRef = useRef(false);
  const userDraggingRef = useRef(false);

  const registerPlanetRef = (id, obj) => {
    planetRefs.current[id] = obj;
  };

  // Smooth multi-frame camera flight + continuous target lock onto moving planet
  useFrame(({ clock }, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (cinemaTour) {
      const t = clock.getElapsedTime() * 0.18;
      const r = 28 + Math.sin(t * 1.4) * 9;
      camera.position.lerp(
        new THREE.Vector3(Math.cos(t) * r, 8.5 + Math.sin(t * 0.9) * 5.5, Math.sin(t) * r),
        Math.min(1, delta * 2.0)
      );
      controls.target.set(0, 0, 0);
      controls.update();
      return;
    }

    if (resetSignal !== lastResetRef.current) {
      lastResetRef.current = resetSignal;
      isFlyingRef.current = false;
      lastTargetIdRef.current = null;
      camera.position.set(0, 12, 34);
      controls.target.set(0, 0, 0);
      controls.update();
      return;
    }

    const selectedId = selectedObject?.id;
    const body = PLANETS.find((p) => p.id === selectedId);
    if (body && planetRefs.current[selectedId]) {
      const targetPos = new THREE.Vector3();
      planetRefs.current[selectedId].getWorldPosition(targetPos);

      if (lastTargetIdRef.current !== selectedId) {
        lastTargetIdRef.current = selectedId;
        isFlyingRef.current = true;
      }

      if (isFlyingRef.current && !userDraggingRef.current) {
        const offsetDist = Math.max(3.8, (body.visual?.radius || 1) * 4.4);
        const desiredCam = targetPos
          .clone()
          .add(new THREE.Vector3(offsetDist, offsetDist * 0.52, offsetDist * 1.15));
        camera.position.lerp(desiredCam, Math.min(1, delta * 3.4));
        if (camera.position.distanceTo(desiredCam) < 0.35) {
          isFlyingRef.current = false;
        }
      }

      controls.target.lerp(targetPos, Math.min(1, delta * 6.5));
      controls.update();
    } else if (lastTargetIdRef.current) {
      lastTargetIdRef.current = null;
      isFlyingRef.current = false;
    }
  });

  return (
    <>
      <color attach="background" args={['#030611']} />
      <ambientLight intensity={0.22} color="#8493AD" />
      <pointLight position={[0, 0, 0]} intensity={2.9} distance={180} decay={0.25} color="#fff3d6" />
      <directionalLight position={[15, 25, 10]} intensity={0.2} color="#00C8FF" />

      <StarField count={10000} />

      {PLANETS.map((planet) => (
        <PlanetModel
          key={planet.id}
          planet={planet}
          speedMultiplier={speedMultiplier}
          isPaused={isPaused}
          showOrbits={showOrbits}
          showLabels={showLabels}
          isSelected={selectedObject?.id === planet.id}
          onSelectPlanet={onSelectObject}
          registerPlanetRef={registerPlanetRef}
        />
      ))}

      {showAsteroids && <AsteroidBelt speedMultiplier={speedMultiplier} isPaused={isPaused} />}

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        minDistance={2.2}
        maxDistance={130}
        onStart={() => {
          userDraggingRef.current = true;
          isFlyingRef.current = false;
        }}
        onEnd={() => {
          userDraggingRef.current = false;
        }}
      />
    </>
  );
}

export default SolarSystemScene;
