import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { StarField } from './StarField';
import { EXOTIC_OBJECTS } from '../data/cosmosCatalog';
import { getGlowSpriteTexture, getNebulaCloudTexture } from '../utils/proceduralTextures';

// Hyper-dense Neutron Star crust shader: cooler crystalline iron-crust plates fractured by
// hot relativistic magnetospheric plasma fissures + glowing polar hotspots.
function PulsarCoreShader({ magneticStrength = 1.0 }) {
  const matRef = useRef();
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMag: { value: magneticStrength },
    }),
    []
  );

  useFrame((_, delta) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value += delta;
      matRef.current.uniforms.uMag.value = magneticStrength;
    }
  });

  return (
    <shaderMaterial
      ref={matRef}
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
        uniform float uMag;
        varying vec3 vObjPos;
        varying vec3 vNormalView;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float noise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }

        void main() {
          float n1 = noise(vObjPos * 6.5 + vec3(uTime * 0.7));
          float n2 = noise(vObjPos * 14.0 - vec3(uTime * 1.25));
          float fissures = smoothstep(0.45, 0.94, 1.0 - abs(n1 - n2) * 4.4);

          // Polar X-ray thermal caps aligned along magnetic poles (+Y / -Y in tilted frame)
          float polarHot = pow(abs(vObjPos.y), 4.2);
          float fresnel = pow(1.0 - clamp(abs(vNormalView.z), 0.0, 1.0), 2.3);

          vec3 ironPlate = vec3(0.05, 0.14, 0.36);
          vec3 electricBlue = vec3(0.23, 0.51, 0.96);
          vec3 auroraCyan = vec3(0.21, 0.9, 1.0);
          vec3 stellarWhite = vec3(0.96, 0.98, 1.0);

          vec3 col = mix(ironPlate, electricBlue, n1 * 0.85);
          col = mix(col, auroraCyan, clamp(fissures * (0.7 + uMag * 0.35), 0.0, 1.0));
          col = mix(col, stellarWhite, clamp(polarHot * 1.15 + fresnel * 0.55, 0.0, 1.0));

          gl_FragColor = vec4(col * (1.15 + polarHot * 0.8), 1.0);
        }
      `}
    />
  );
}

// Helical volumetric pulsar synchrotron jet cone shooting out along magnetic axis
function SweptPulsarBeam({ position, rotation = [0, 0, 0], beamStrength = 1.0 }) {
  const matRef = useRef();
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uStrength: { value: beamStrength },
    }),
    []
  );

  useFrame((_, delta) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value += delta;
      matRef.current.uniforms.uStrength.value = beamStrength;
    }
  });

  return (
    <group position={position} rotation={rotation}>
      {/* Wide diffuse synchrotron cone */}
      <mesh>
        <coneGeometry args={[1.35, 14.5, 48, 1, true]} />
        <shaderMaterial
          ref={matRef}
          transparent
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          uniforms={uniforms}
          vertexShader={`
            varying vec2 vUv;
            varying vec3 vNormalView;
            void main() {
              vUv = uv;
              vNormalView = normalize(normalMatrix * normal);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            uniform float uTime;
            uniform float uStrength;
            varying vec2 vUv;
            varying vec3 vNormalView;
            void main() {
              float edge = pow(abs(vNormalView.z), 2.3);
              float axial = smoothstep(0.0, 0.1, vUv.y) * pow(1.0 - vUv.y, 1.1);
              float pulse = 0.65 + 0.35 * sin(vUv.y * 24.0 + uTime * 11.0 + vUv.x * 6.2831);
              vec3 violetOuter = vec3(0.57, 0.36, 1.0);
              vec3 cyanMid = vec3(0.21, 0.9, 1.0);
              vec3 whiteCore = vec3(0.96, 0.97, 1.0);

              vec3 col = mix(violetOuter, cyanMid, pow(edge, 1.2));
              col = mix(col, whiteCore, pow(edge, 3.0) * pulse);
              float alpha = edge * axial * pulse * 0.78 * uStrength;
              gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
            }
          `}
        />
      </mesh>
    </group>
  );
}

// Dynamic glowing 3D magnetic dipole tubes with animated plasma packets flowing pole-to-pole
function AnimatedMagneticFieldTube({ geometry, opacity = 0.55, speed = 1 }) {
  const matRef = useRef();
  const uniforms = useMemo(
    () => ({
      uTime: { value: Math.random() * 6 },
      uOpacity: { value: opacity },
    }),
    []
  );

  useFrame((_, delta) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value += delta * speed;
      matRef.current.uniforms.uOpacity.value = opacity;
    }
  });

  return (
    <mesh geometry={geometry}>
      <shaderMaterial
        ref={matRef}
        transparent
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform float uTime;
          uniform float uOpacity;
          varying vec2 vUv;
          void main() {
            float flow = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(vUv.x * 18.0 - uTime * 4.5), 2.5);
            vec3 col = mix(vec3(0.23, 0.51, 0.96), vec3(0.21, 0.9, 1.0), flow);
            float endsFade = sin(vUv.x * 3.14159);
            gl_FragColor = vec4(col, clamp(endsFade * flow * uOpacity, 0.0, 0.85));
          }
        `}
      />
    </mesh>
  );
}

export function NeutronStarScene({
  onSelectObject,
  speedMultiplier = 1,
  cinemaTour = false,
  showLabels = true,
  hideControls = false,
  magneticTiltDeg = 28,
  showFieldLines = true,
  magneticStrength = 1.0,
  cameraShot = 'closeup',
}) {
  const spinGroupRef = useRef();
  const pwnParticlesRef = useRef();
  const controlsRef = useRef();
  const { camera } = useThree();
  const prevShotRef = useRef(cameraShot);

  const glowSprite = useMemo(() => getGlowSpriteTexture(), []);
  const nebulaSprite = useMemo(() => getNebulaCloudTexture(), []);
  const crab = useMemo(() => EXOTIC_OBJECTS.find((o) => o.id === 'crab-pulsar'), []);

  // Generate 3D dipole TubeGeometries for smooth flowing magnetic field lines
  const dipoleGeometries = useMemo(() => {
    const items = [];
    const shells = [2.9, 4.4];
    const azimuthCount = 6;
    for (let sIdx = 0; sIdx < shells.length; sIdx++) {
      const maxR = shells[sIdx];
      for (let aIdx = 0; aIdx < azimuthCount; aIdx++) {
        const az = (aIdx / azimuthCount) * Math.PI * 2;
        const pts = [];
        const steps = 40;
        for (let s = 0; s <= steps; s++) {
          const theta = 0.14 + (s / steps) * (Math.PI - 0.28);
          const r = Math.max(0.88, maxR * Math.pow(Math.sin(theta), 2));
          const y = r * Math.cos(theta);
          const rho = r * Math.sin(theta);
          pts.push(new THREE.Vector3(rho * Math.cos(az), y, rho * Math.sin(az)));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const geo = new THREE.TubeGeometry(curve, 44, sIdx === 0 ? 0.022 : 0.015, 6, false);
        items.push({ geo, opacity: sIdx === 0 ? 0.65 : 0.36 });
      }
    }
    return items;
  }, []);

  // Electromagnetic charged plasma & pulsar wind nebula dust surrounding the magnetosphere
  const pwnCount = 4200;
  const pwnDustCount = 420;
  const { pwnPos, pwnCol, dustPos, dustCol } = useMemo(() => {
    const pos = new Float32Array(pwnCount * 3);
    const col = new Float32Array(pwnCount * 3);
    const dPos = new Float32Array(pwnDustCount * 3);
    const dCol = new Float32Array(pwnDustCount * 3);

    const cCyan = new THREE.Color('#35E6FF');
    const cViolet = new THREE.Color('#925CFF');
    const cGold = new THREE.Color('#FFB65C');
    const cWhite = new THREE.Color('#F4F7FF');

    let seed = 717;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < pwnCount; i++) {
      const r = 2.1 + Math.pow(rand(), 0.78) * 6.5;
      const a = rand() * Math.PI * 2;
      const ySpread = (rand() - 0.5) * (0.45 + (r - 2.0) * 0.28);
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = ySpread;
      pos[i * 3 + 2] = Math.sin(a) * r;
      const p = rand();
      const c = p < 0.38 ? cCyan : p < 0.68 ? cViolet : p < 0.88 ? cGold : cWhite;
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    for (let i = 0; i < pwnDustCount; i++) {
      const r = 3.5 + rand() * 8.0;
      const a = rand() * Math.PI * 2;
      dPos[i * 3] = Math.cos(a) * r;
      dPos[i * 3 + 1] = (rand() - 0.5) * 4.0;
      dPos[i * 3 + 2] = Math.sin(a) * r;
      const c = rand() > 0.5 ? cCyan : cViolet;
      dCol[i * 3] = c.r;
      dCol[i * 3 + 1] = c.g;
      dCol[i * 3 + 2] = c.b;
    }

    return { pwnPos: pos, pwnCol: col, dustPos: dPos, dustCol: dCol };
  }, []);

  const camGoalVec = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    return () => {
      dipoleGeometries.forEach((d) => d.geo?.dispose());
    };
  }, [dipoleGeometries]);

  useFrame(({ clock }, delta) => {
    if (document.hidden) return;
    if (spinGroupRef.current) {
      spinGroupRef.current.rotation.y += delta * 2.2 * speedMultiplier;
    }
    if (pwnParticlesRef.current) {
      pwnParticlesRef.current.rotation.y += delta * 0.22 * speedMultiplier;
    }

    if (prevShotRef.current !== cameraShot && !cinemaTour && controlsRef.current) {
      if (cameraShot === 'wide') {
        camGoalVec.set(0, 3.8, 15.0);
      } else {
        camGoalVec.set(3.4, 1.4, 6.2);
      }
      camera.position.lerp(camGoalVec, Math.min(1, delta * 3.5));
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
      if (camera.position.distanceTo(camGoalVec) < 0.15) {
        prevShotRef.current = cameraShot;
      }
    }

    if (cinemaTour && controlsRef.current) {
      const t = clock.getElapsedTime() * 0.26;
      const r = 8.4 + Math.sin(t * 0.8) * 3.0;
      camGoalVec.set(Math.cos(t) * r, 1.9 + Math.sin(t * 1.1) * 1.8, Math.sin(t) * r);
      camera.position.lerp(camGoalVec, Math.min(1, delta * 2.0));
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  });

  const magTiltRad = THREE.MathUtils.degToRad(magneticTiltDeg);

  return (
    <>
      <color attach="background" args={['#050507']} />
      <ambientLight intensity={0.22} />
      <pointLight position={[0, 0, 0]} intensity={4.0} color="#35E6FF" />
      <StarField count={8500} skyboxOpacity={0.3} />

      {/* Pulsar Wind Nebula synchrotron particles & cosmic dust */}
      <group ref={pwnParticlesRef} rotation={[0.16, 0, -0.18]}>
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" count={pwnDustCount} array={dustPos} itemSize={3} />
            <bufferAttribute attach="attributes-color" count={pwnDustCount} array={dustCol} itemSize={3} />
          </bufferGeometry>
          <pointsMaterial
            map={nebulaSprite}
            size={3.2}
            vertexColors
            transparent
            opacity={0.07}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>

        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" count={pwnCount} array={pwnPos} itemSize={3} />
            <bufferAttribute attach="attributes-color" count={pwnCount} array={pwnCol} itemSize={3} />
          </bufferGeometry>
          <pointsMaterial
            map={glowSprite}
            size={0.2}
            vertexColors
            transparent
            opacity={0.76}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>
      </group>

      {/* Rapidly spinning rotational axis carrying the tilted magnetic dipole */}
      <group ref={spinGroupRef}>
        <group rotation={[0, 0, magTiltRad]}>
          <mesh
            onClick={(e) => {
              e.stopPropagation();
              if (crab) onSelectObject?.(crab);
            }}
          >
            <sphereGeometry args={[0.92, 64, 64]} />
            <PulsarCoreShader magneticStrength={magneticStrength} />
          </mesh>

          <mesh scale={1.36}>
            <sphereGeometry args={[0.92, 32, 32]} />
            <meshBasicMaterial
              color="#35E6FF"
              transparent
              opacity={0.24 * magneticStrength}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>

          <mesh scale={1.9}>
            <sphereGeometry args={[0.92, 24, 24]} />
            <meshBasicMaterial
              color="#925CFF"
              transparent
              opacity={0.11 * magneticStrength}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>

          {/* Two Opposing Animated Swept Pulsar Beams */}
          <SweptPulsarBeam position={[0, 7.2, 0]} rotation={[Math.PI, 0, 0]} beamStrength={magneticStrength} />
          <SweptPulsarBeam position={[0, -7.2, 0]} rotation={[0, 0, 0]} beamStrength={magneticStrength} />

          {/* Dynamic 3D Dipole Magnetic Field Loops */}
          {showFieldLines &&
            dipoleGeometries.map((item, idx) => (
              <AnimatedMagneticFieldTube
                key={idx}
                geometry={item.geo}
                opacity={item.opacity * Math.min(1.3, magneticStrength)}
                speed={speedMultiplier}
              />
            ))}
        </group>
      </group>

      {showLabels && (
        <Html position={[0, 2.35, 0]} center distanceFactor={18}>
          <button
            type="button"
            onClick={() => crab && onSelectObject?.(crab)}
            className="whitespace-nowrap rounded-full border border-[#E8B85D]/50 bg-[#0C0D12]/85 px-3 py-1 font-display text-xs font-medium text-[#FAF7F0] backdrop-blur-md transition hover:border-[#E8B85D]"
          >
            Crab Pulsar (PSR B0531+21)
          </button>
        </Html>
      )}

      {!hideControls && (
        <OrbitControls ref={controlsRef} enableDamping dampingFactor={0.07} minDistance={3.4} maxDistance={28} />
      )}
    </>
  );
}

export default NeutronStarScene;
