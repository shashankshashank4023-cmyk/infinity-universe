import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { usePerformanceProfile } from '../../hooks/usePerformanceProfile';
import { getNebulaCloudTexture } from '../../utils/proceduralTextures';

// Ultra-fast Hero Background Scene:
// Zero multi-megabyte external texture fetches on startup -> instantaneous load, 60 FPS GPU shaders.
// Sweeping 3D Milky Way spiral galaxy + dense animated deep-space starfield + volumetric dust glow.
export function HeroSpaceScene() {
  const galaxyRef = useRef();
  const starBgRef = useRef();
  const { camera } = useThree();
  const perf = usePerformanceProfile();
  const nebulaSprite = useMemo(() => getNebulaCloudTexture(), []);

  const galaxyStarCount = perf.tier === 'high' ? 32000 : perf.tier === 'balanced' ? 18000 : 9000;
  const bgStarCount = perf.tier === 'high' ? 6000 : 3000;

  const { gPos, gCol, gSizes, bPos, bCol, bSizes, dPos, dCol } = useMemo(() => {
    const pos = new Float32Array(galaxyStarCount * 3);
    const col = new Float32Array(galaxyStarCount * 3);
    const sizes = new Float32Array(galaxyStarCount);

    const bp = new Float32Array(bgStarCount * 3);
    const bc = new Float32Array(bgStarCount * 3);
    const bs = new Float32Array(bgStarCount);

    const dustCount = 420;
    const dp = new Float32Array(dustCount * 3);
    const dc = new Float32Array(dustCount * 3);

    const cBlue = new THREE.Color('#8FB8DE');
    const cCyan = new THREE.Color('#F5D06B');
    const cViolet = new THREE.Color('#E86A42');
    const cCore = new THREE.Color('#FAF7F0');
    const cGold = new THREE.Color('#E8B85D');

    let seed = 4099;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < galaxyStarCount; i++) {
      const r = Math.pow(rand(), 1.28) * 19.5;
      const arm = ((i % 4) / 4) * Math.PI * 2;
      const twist = Math.log(Math.max(r, 0.85)) * 1.45 + r * 0.14;
      const scatter = (rand() - 0.5) * (0.35 + r * 0.09);
      const a = arm + twist + scatter;

      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = (rand() + rand() - 1) * (1.8 * Math.exp(-r * 0.22) + 0.25);
      pos[i * 3 + 2] = Math.sin(a) * r;

      const t = Math.min(1, r / 17.5);
      const c =
        t < 0.2
          ? cCore.clone().lerp(cGold, rand() * 0.55)
          : t < 0.55
            ? cCyan.clone().lerp(cBlue, (t - 0.2) / 0.35)
            : cBlue.clone().lerp(cViolet, (t - 0.55) / 0.45);
      const br = 0.55 + rand() * 0.45;
      col[i * 3] = c.r * br;
      col[i * 3 + 1] = c.g * br;
      col[i * 3 + 2] = c.b * br;
      sizes[i] = 0.18 + Math.pow(rand(), 3.0) * 0.45;
    }

    for (let i = 0; i < dustCount; i++) {
      const r = 1.5 + Math.pow(rand(), 0.9) * 15.0;
      const a = ((i % 4) / 4) * Math.PI * 2 + Math.log(Math.max(r, 0.85)) * 1.45 + (rand() - 0.5) * 0.5;
      dp[i * 3] = Math.cos(a) * r;
      dp[i * 3 + 1] = (rand() - 0.5) * 0.7;
      dp[i * 3 + 2] = Math.sin(a) * r;
      const c = i % 2 === 0 ? cCyan : cViolet;
      dc[i * 3] = c.r;
      dc[i * 3 + 1] = c.g;
      dc[i * 3 + 2] = c.b;
    }

    for (let i = 0; i < bgStarCount; i++) {
      const r = 45 + rand() * 140;
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      bp[i * 3] = r * Math.sin(ph) * Math.cos(th);
      bp[i * 3 + 1] = r * Math.cos(ph);
      bp[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const br = 0.45 + rand() * 0.55;
      bc[i * 3] = 0.85 * br;
      bc[i * 3 + 1] = 0.92 * br;
      bc[i * 3 + 2] = 1.0 * br;
      bs[i] = 0.55 + rand() * 0.9;
    }

    return {
      gPos: pos,
      gCol: col,
      gSizes: sizes,
      bPos: bp,
      bCol: bc,
      bSizes: bs,
      dPos: dp,
      dCol: dc,
    };
  }, [galaxyStarCount, bgStarCount]);

  const gGeoRef = useRef();
  const gMatRef = useRef();
  const bGeoRef = useRef();
  const bMatRef = useRef();

  useEffect(() => {
    return () => {
      gGeoRef.current?.dispose();
      gMatRef.current?.dispose();
      bGeoRef.current?.dispose();
      bMatRef.current?.dispose();
    };
  }, []);

  const targetVec = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock, pointer }, delta) => {
    if (!perf.isTabVisible) return;
    const t = clock.getElapsedTime();
    if (galaxyRef.current) galaxyRef.current.rotation.y = t * 0.025;
    if (starBgRef.current) starBgRef.current.rotation.y = -t * 0.004;

    const ease = 1 - Math.pow(1 - Math.min(1, t / 6.5), 3);
    targetVec.set(
      pointer.x * 1.1,
      THREE.MathUtils.lerp(2.4, 4.2, ease) + pointer.y * 0.6,
      THREE.MathUtils.lerp(24.0, 15.6, ease)
    );
    camera.position.lerp(targetVec, Math.min(1, delta * 2.2));
    camera.lookAt(2.2, 0.2, -2.5);
  });

  return (
    <>
      {/* Transparent 3D overlay so the hero universe backdrop remains vivid */}
      {/* Background Deep Starfield */}
      <points ref={starBgRef}>
        <bufferGeometry ref={bGeoRef}>
          <bufferAttribute attach="attributes-position" count={bgStarCount} array={bPos} itemSize={3} />
          <bufferAttribute attach="attributes-color" count={bgStarCount} array={bCol} itemSize={3} />
          <bufferAttribute attach="attributes-aSize" count={bgStarCount} array={bSizes} itemSize={1} />
        </bufferGeometry>
        <shaderMaterial
          ref={bMatRef}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          vertexColors
          vertexShader={`
            attribute float aSize;
            varying vec3 vColor;
            void main() {
              vColor = color;
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              gl_PointSize = clamp(aSize * (160.0 / max(-mv.z, 1.0)), 1.0, 10.0);
              gl_Position = projectionMatrix * mv;
            }
          `}
          fragmentShader={`
            varying vec3 vColor;
            void main() {
              float d = length(gl_PointCoord - vec2(0.5));
              if (d > 0.5) discard;
              gl_FragColor = vec4(vColor, exp(-d * d * 24.0));
            }
          `}
        />
      </points>

      {/* Hero Milky Way Subtle Spiral Accent on Right-Center Stage */}
      <group ref={galaxyRef} position={[6.2, -0.8, -5.5]} rotation={[0.56, 0.15, -0.28]} scale={0.68}>
        <points>
          <bufferGeometry ref={gGeoRef}>
            <bufferAttribute attach="attributes-position" count={galaxyStarCount} array={gPos} itemSize={3} />
            <bufferAttribute attach="attributes-color" count={galaxyStarCount} array={gCol} itemSize={3} />
            <bufferAttribute attach="attributes-aSize" count={galaxyStarCount} array={gSizes} itemSize={1} />
          </bufferGeometry>
          <shaderMaterial
            ref={gMatRef}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            vertexColors
            vertexShader={`
              attribute float aSize;
              varying vec3 vColor;
              void main() {
                vColor = color;
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = clamp(aSize * (240.0 / max(-mv.z, 1.0)), 1.1, 20.0);
                gl_Position = projectionMatrix * mv;
              }
            `}
            fragmentShader={`
              varying vec3 vColor;
              void main() {
                float d = length(gl_PointCoord - vec2(0.5));
                if (d > 0.5) discard;
                float core = exp(-d * d * 28.0);
                gl_FragColor = vec4(vColor, core);
              }
            `}
          />
        </points>

        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" count={420} array={dPos} itemSize={3} />
            <bufferAttribute attach="attributes-color" count={420} array={dCol} itemSize={3} />
          </bufferGeometry>
          <pointsMaterial
            map={nebulaSprite}
            size={3.0}
            vertexColors
            transparent
            opacity={0.11}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>

        <mesh>
          <sphereGeometry args={[1.3, 24, 24]} />
          <meshBasicMaterial
            color="#FFF5DE"
            transparent
            opacity={0.52}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh scale={2.8}>
          <sphereGeometry args={[1.3, 20, 20]} />
          <meshBasicMaterial
            color="#FFB45E"
            transparent
            opacity={0.12}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
    </>
  );
}

export default HeroSpaceScene;
