import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// 3D Magnetic Solar Prominence Loop erupting from the solar chromosphere
function SolarProminenceArc({ radius, latDeg, lonDeg, scale = 1, tilt = 0, speed = 1 }) {
  const matRef = useRef();
  const uniforms = useMemo(() => ({ uTime: { value: Math.random() * 10 } }), []);

  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.28 * scale, 0, 0),
      new THREE.Vector3(-0.18 * scale, 0.32 * scale, 0.06 * scale),
      new THREE.Vector3(0, 0.44 * scale, 0),
      new THREE.Vector3(0.18 * scale, 0.3 * scale, -0.06 * scale),
      new THREE.Vector3(0.28 * scale, 0, 0),
    ]);
    return new THREE.TubeGeometry(curve, 32, 0.038 * scale, 10, false);
  }, [scale]);

  useFrame((_, delta) => {
    if (matRef.current) matRef.current.uniforms.uTime.value += delta * speed;
  });

  const lat = THREE.MathUtils.degToRad(latDeg);
  const lon = THREE.MathUtils.degToRad(lonDeg);
  const pos = [
    radius * 0.98 * Math.cos(lat) * Math.cos(lon),
    radius * 0.98 * Math.sin(lat),
    radius * 0.98 * Math.cos(lat) * Math.sin(lon),
  ];

  return (
    <group position={pos} rotation={[0, -lon + Math.PI / 2, lat + tilt]}>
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
            varying vec2 vUv;
            void main() {
              float archFade = sin(vUv.x * 3.14159);
              float flow = 0.55 + 0.45 * sin(vUv.x * 16.0 - uTime * 2.8);
              float core = 1.0 - abs(vUv.y - 0.5) * 2.0;
              vec3 col = mix(vec3(1.0, 0.28, 0.03), vec3(1.0, 0.85, 0.35), core * flow);
              gl_FragColor = vec4(col * 1.4, clamp(archFade * core * flow * 0.9, 0.0, 0.95));
            }
          `}
        />
      </mesh>
    </group>
  );
}

// Physically inspired SDO solar photosphere with animated convection granulation,
// umbra/penumbra sunspots, 3D magnetic prominence flares, and volumetric corona.
export function SunRealisticMesh({ radius = 3.1, onClick, isPaused = false, speedMultiplier = 1 }) {
  const sunGroupRef = useRef();
  const photosphereMat = useRef();
  const coronaMat = useRef();

  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const coronaUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  useFrame((_, delta) => {
    const dt = isPaused ? 0 : delta * speedMultiplier;
    if (photosphereMat.current) photosphereMat.current.uniforms.uTime.value += dt;
    if (coronaMat.current) coronaMat.current.uniforms.uTime.value += dt;
    if (sunGroupRef.current) sunGroupRef.current.rotation.y += dt * 0.035;
  });

  return (
    <group ref={sunGroupRef}>
      <mesh onClick={onClick}>
        <sphereGeometry args={[radius, 72, 72]} />
        <shaderMaterial
          ref={photosphereMat}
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
            float fbm(vec3 p) {
              float v = 0.0;
              float a = 0.5;
              for (int i = 0; i < 6; i++) {
                v += a * noise(p);
                p = p * 2.12 + vec3(uTime * 0.035, -uTime * 0.025, uTime * 0.02);
                a *= 0.5;
              }
              return v;
            }
            void main() {
              vec3 p = vObjPos * 6.5 + vec3(uTime * 0.03, 0.0, 0.0);
              float gran = fbm(p);
              float fineCells = fbm(p * 3.4 - vec3(0.0, uTime * 0.08, 0.0));
              float spotField = fbm(vObjPos * 3.0 + vec3(2.3, -1.1, 0.8));
              float sunspotMask = smoothstep(0.24, 0.37, spotField);
              float faculae = smoothstep(0.68, 0.86, gran);

              float plasma = clamp(gran * 0.6 + fineCells * 0.45, 0.0, 1.0);
              vec3 umbra = vec3(0.25, 0.04, 0.0);
              vec3 deepOrange = vec3(0.95, 0.3, 0.02);
              vec3 brightGold = vec3(1.0, 0.74, 0.2);
              vec3 whiteHot = vec3(1.0, 0.98, 0.86);

              vec3 col = mix(deepOrange, brightGold, smoothstep(0.24, 0.68, plasma));
              col = mix(col, whiteHot, smoothstep(0.68, 0.94, plasma) + faculae * 0.35);
              col = mix(umbra, col, sunspotMask);

              // Solar limb darkening + chromospheric edge fire
              float mu = clamp(vNormalView.z, 0.0, 1.0);
              float limb = pow(mu, 0.45);
              col = mix(vec3(0.98, 0.25, 0.02), col * 1.28, limb);

              gl_FragColor = vec4(col, 1.0);
            }
          `}
        />
      </mesh>

      {/* 3D Animated Magnetic Solar Prominence Flares */}
      <SolarProminenceArc radius={radius} latDeg={18} lonDeg={25} scale={radius * 0.48} tilt={0.3} />
      <SolarProminenceArc radius={radius} latDeg={-22} lonDeg={145} scale={radius * 0.55} tilt={-0.4} />
      <SolarProminenceArc radius={radius} latDeg={12} lonDeg={-110} scale={radius * 0.42} tilt={0.2} />
      <SolarProminenceArc radius={radius} latDeg={-15} lonDeg={-40} scale={radius * 0.38} tilt={0.5} />

      {/* Animated Chromosphere & Volumetric Corona Streamers */}
      <mesh scale={1.19}>
        <sphereGeometry args={[radius, 48, 48]} />
        <shaderMaterial
          ref={coronaMat}
          transparent
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          uniforms={coronaUniforms}
          vertexShader={`
            varying vec3 vNormalView;
            varying vec3 vObjPos;
            void main() {
              vObjPos = normalize(position);
              vNormalView = normalize(normalMatrix * normal);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            uniform float uTime;
            varying vec3 vNormalView;
            varying vec3 vObjPos;
            void main() {
              float rim = pow(clamp(1.0 + vNormalView.z, 0.0, 1.0), 2.7);
              float streamer = 0.72 + 0.28 * sin(vObjPos.x * 10.0 + uTime * 0.9) * cos(vObjPos.y * 9.0 - uTime * 0.7);
              vec3 col = vec3(1.0, 0.48, 0.1) * rim * streamer * 1.15;
              gl_FragColor = vec4(col, clamp(rim * 0.88, 0.0, 0.9));
            }
          `}
        />
      </mesh>

      <mesh scale={1.45}>
        <sphereGeometry args={[radius, 32, 32]} />
        <meshBasicMaterial
          color="#f59e0b"
          transparent
          opacity={0.1}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

export default SunRealisticMesh;
