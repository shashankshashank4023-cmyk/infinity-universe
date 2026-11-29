import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { getPlanetTexture } from '../utils/proceduralTextures';
import { MOONS_CATALOG } from '../data/cosmosCatalog';

// High-detail lunar & icy moon GLSL shader with tangent-space crater bump relief + Lommel-Seeliger limb shading
export function MoonModel({
  moon,
  speedMultiplier = 1,
  showOrbits = true,
  showLabel = false,
  onSelectObject,
  phaseAngleRad = null,
  sunPosition = [0, 0, 0],
}) {
  const orbitRef = useRef();
  const meshRef = useRef();
  const matRef = useRef();

  const nasaMoonMap = useTexture('/textures/moon_1024.jpg');
  nasaMoonMap.colorSpace = THREE.SRGBColorSpace;
  nasaMoonMap.wrapS = THREE.RepeatWrapping;

  const texture = useMemo(() => {
    if (moon.id === 'moon' || moon.textureType === 'moon') {
      return nasaMoonMap;
    }
    const tex = getPlanetTexture(moon.textureType || 'moon');
    tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }, [moon.id, moon.textureType, nasaMoonMap]);

  const uniforms = useMemo(
    () => ({
      uMap: { value: texture },
      uSunPosition: { value: new THREE.Vector3(...sunPosition) },
      uTint: { value: new THREE.Color(moon.color || '#EAF3FF') },
      uIsLuna: { value: moon.id === 'moon' || moon.textureType === 'moon' ? 1.0 : 0.0 },
    }),
    [texture, sunPosition, moon.color, moon.id, moon.textureType]
  );

  const orbitPoints = useMemo(() => {
    const pts = [];
    const segs = 64;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push([Math.cos(a) * moon.orbitRadius, 0, Math.sin(a) * moon.orbitRadius]);
    }
    return pts;
  }, [moon.orbitRadius]);

  useFrame((_, delta) => {
    if (orbitRef.current) {
      if (phaseAngleRad !== null) {
        orbitRef.current.rotation.y = phaseAngleRad;
      } else {
        orbitRef.current.rotation.y += delta * moon.orbitSpeed * speedMultiplier * 0.45;
      }
    }
    if (meshRef.current && orbitRef.current) {
      meshRef.current.rotation.y = -orbitRef.current.rotation.y * 0.1;
    }
  });

  const handleClick = (e) => {
    e.stopPropagation();
    const fullEntry = MOONS_CATALOG.find((m) => m.id === moon.id);
    if (fullEntry && onSelectObject) {
      onSelectObject(fullEntry);
    }
  };

  return (
    <group>
      {showOrbits && (
        <Line
          points={orbitPoints}
          color={moon.color || '#8493AD'}
          lineWidth={0.75}
          transparent
          opacity={0.32}
        />
      )}
      <group ref={orbitRef}>
        <mesh
          ref={meshRef}
          position={[moon.orbitRadius, 0, 0]}
          onClick={handleClick}
          castShadow
          receiveShadow
        >
          <sphereGeometry args={[moon.radius, 48, 48]} />
          <shaderMaterial
            ref={matRef}
            uniforms={uniforms}
            vertexShader={`
              varying vec2 vUv;
              varying vec3 vWorldNormal;
              varying vec3 vWorldPos;
              void main() {
                vUv = uv;
                vec4 wp = modelMatrix * vec4(position, 1.0);
                vWorldPos = wp.xyz;
                vWorldNormal = normalize(mat3(modelMatrix) * normal);
                gl_Position = projectionMatrix * viewMatrix * wp;
              }
            `}
            fragmentShader={`
              uniform sampler2D uMap;
              uniform vec3 uSunPosition;
              uniform vec3 uTint;
              uniform float uIsLuna;
              varying vec2 vUv;
              varying vec3 vWorldNormal;
              varying vec3 vWorldPos;

              vec3 perturbMoonNormal(vec3 N, vec3 p, vec2 uv) {
                float epsU = 0.0018;
                float epsV = 0.0036;
                float hL = dot(texture2D(uMap, uv - vec2(epsU, 0.0)).rgb, vec3(0.3, 0.59, 0.11));
                float hR = dot(texture2D(uMap, uv + vec2(epsU, 0.0)).rgb, vec3(0.3, 0.59, 0.11));
                float hD = dot(texture2D(uMap, uv - vec2(0.0, epsV)).rgb, vec3(0.3, 0.59, 0.11));
                float hU = dot(texture2D(uMap, uv + vec2(0.0, epsV)).rgb, vec3(0.3, 0.59, 0.11));
                vec3 q0 = dFdx(p);
                vec3 q1 = dFdy(p);
                vec2 st0 = dFdx(uv);
                vec2 st1 = dFdy(uv);
                vec3 S = normalize(q0 * st1.t - q1 * st0.t);
                vec3 T = normalize(-q0 * st1.s + q1 * st0.s);
                return normalize(mat3(S, T, N) * normalize(vec3((hL - hR) * 3.4, (hD - hU) * 3.4, 1.0)));
              }

              void main() {
                vec3 geoN = normalize(vWorldNormal);
                vec3 N = perturbMoonNormal(geoN, vWorldPos, vUv);
                vec3 L = normalize(uSunPosition - vWorldPos);
                vec3 V = normalize(cameraPosition - vWorldPos);

                float geoNdotL = dot(geoN, L);
                float ndotl = max(dot(N, L), 0.0);
                float dayTerm = smoothstep(-0.12, 0.24, geoNdotL);

                vec3 albedo = texture2D(uMap, vUv).rgb;
                albedo = mix(albedo * uTint, albedo, uIsLuna);

                // Lommel-Seeliger inspired regolith response for realistic crater depth at terminator
                float nv = max(dot(N, V), 0.08);
                float regolith = ndotl / max(ndotl + nv * 0.55, 0.25);
                float lit = mix(0.03, 0.05 + regolith * 1.25, dayTerm);

                gl_FragColor = vec4(albedo * lit, 1.0);
              }
            `}
          />
          {showLabel && (
            <Html position={[0, moon.radius + 0.18, 0]} center distanceFactor={10}>
              <button
                type="button"
                onClick={handleClick}
                className="whitespace-nowrap rounded-full border border-[#00C8FF]/35 bg-[#08152B]/85 px-2 py-0.5 text-[10px] font-medium text-[#EAF3FF] backdrop-blur-md transition hover:border-[#00C8FF]"
              >
                {moon.name}
              </button>
            </Html>
          )}
        </mesh>
      </group>
    </group>
  );
}

export default MoonModel;
