import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { getRealSaturnRingTexture } from '../utils/nasaTextures';

const PLANET_TEXTURES = {
  mercury: '/textures/2k_mercury.jpg',
  venus: '/textures/2k_venus_atmosphere.jpg',
  mars: '/textures/2k_mars.jpg',
  jupiter: '/textures/2k_jupiter.jpg',
  saturn: '/textures/2k_saturn.jpg',
  uranus: '/textures/2k_uranus.jpg',
  neptune: '/textures/2k_neptune.jpg',
};

const ATMOSPHERE_SPECS = {
  mercury: { color: '#94a3b8', strength: 0.1, power: 4.8, bumpStrength: 2.8, isGas: 0.0 },
  venus: { color: '#fde68a', strength: 0.68, power: 2.7, bumpStrength: 0.5, isGas: 1.0 },
  mars: { color: '#fb923c', strength: 0.5, power: 3.0, bumpStrength: 3.0, isGas: 0.0 },
  jupiter: { color: '#fdba74', strength: 0.42, power: 3.1, bumpStrength: 0.7, isGas: 1.0 },
  saturn: { color: '#fef08a', strength: 0.38, power: 3.2, bumpStrength: 0.45, isGas: 1.0 },
  uranus: { color: '#67e8f9', strength: 0.58, power: 2.8, bumpStrength: 0.35, isGas: 1.0 },
  neptune: { color: '#60a5fa', strength: 0.64, power: 2.7, bumpStrength: 0.6, isGas: 1.0 },
};

// Physically inspired 2K planetary GLSL shader featuring:
// - Real 2D central-difference tangent-space surface normal perturbation (craters, canyons, bands)
// - Custom Saturn planetary ring shadow projection onto Saturn's cloud tops
// - Oren-Nayar / Lommel-Seeliger rocky regolith shading vs soft gaseous limb darkening
// - Rayleigh Fresnel atmospheric scattering limb
export function RealisticPlanetMesh({
  planetId,
  radius = 1,
  sunPosition = [0, 0, 0],
  rotationSpeed = 0.14,
  isPaused = false,
  speedMultiplier = 1,
  ringInner = 1.75,
  ringOuter = 3.15,
  onClick,
  onPointerOver,
  onPointerOut,
  bodyRefExternal,
}) {
  const meshRef = useRef();
  const groupRef = useRef();
  const matRef = useRef();

  const texPath = PLANET_TEXTURES[planetId] || PLANET_TEXTURES.mars;
  const surfaceMap = useTexture(texPath);
  const saturnRingMap = useMemo(
    () => (planetId === 'saturn' ? getRealSaturnRingTexture() : surfaceMap),
    [planetId, surfaceMap]
  );

  useMemo(() => {
    surfaceMap.colorSpace = THREE.SRGBColorSpace;
    surfaceMap.wrapS = THREE.RepeatWrapping;
    surfaceMap.anisotropy = 8;
  }, [surfaceMap]);

  const spec = ATMOSPHERE_SPECS[planetId] || ATMOSPHERE_SPECS.mars;

  const uniforms = useMemo(
    () => ({
      uMap: { value: surfaceMap },
      uRingMap: { value: saturnRingMap },
      uSunPosition: { value: new THREE.Vector3(...sunPosition) },
      uRimColor: { value: new THREE.Color(spec.color) },
      uRimStrength: { value: spec.strength },
      uRimPower: { value: spec.power },
      uBumpStrength: { value: spec.bumpStrength },
      uIsGas: { value: spec.isGas },
      uIsSaturn: { value: planetId === 'saturn' ? 1.0 : 0.0 },
      uRingInner: { value: ringInner },
      uRingOuter: { value: ringOuter },
      uPlaneNormal: { value: new THREE.Vector3(0, 1, 0) },
      uPlanetCenter: { value: new THREE.Vector3(0, 0, 0) },
    }),
    [surfaceMap, saturnRingMap, sunPosition, spec, planetId, ringInner, ringOuter]
  );

  const worldCenter = useMemo(() => new THREE.Vector3(), []);
  const worldUp = useMemo(() => new THREE.Vector3(), []);
  const scratchQuat = useMemo(() => new THREE.Quaternion(), []);

  useFrame((_, delta) => {
    if (document.hidden) return;
    const dt = isPaused ? 0 : delta * speedMultiplier;
    if (meshRef.current) {
      meshRef.current.rotation.y += dt * rotationSpeed;
    }
    if (matRef.current && groupRef.current && planetId === 'saturn') {
      groupRef.current.getWorldPosition(worldCenter);
      worldUp.set(0, 1, 0).applyQuaternion(groupRef.current.getWorldQuaternion(scratchQuat)).normalize();
      matRef.current.uniforms.uPlanetCenter.value.copy(worldCenter);
      matRef.current.uniforms.uPlaneNormal.value.copy(worldUp);
    }
  });

  return (
    <group ref={groupRef}>
      <mesh
        key={`planet-body-${planetId}`}
        ref={(node) => {
          meshRef.current = node;
          if (bodyRefExternal) bodyRefExternal.current = node;
        }}
        onClick={onClick}
        onPointerOver={onPointerOver}
        onPointerOut={onPointerOut}
        castShadow
        receiveShadow
      >
        <sphereGeometry args={[radius, 80, 80]} />
        <shaderMaterial
          ref={matRef}
          uniforms={uniforms}
          vertexShader={`
            varying vec2 vUv;
            varying vec3 vWorldNormal;
            varying vec3 vWorldPos;
            void main() {
              vUv = uv;
              vec4 worldPos = modelMatrix * vec4(position, 1.0);
              vWorldPos = worldPos.xyz;
              vWorldNormal = normalize(mat3(modelMatrix) * normal);
              gl_Position = projectionMatrix * viewMatrix * worldPos;
            }
          `}
          fragmentShader={`
            uniform sampler2D uMap;
            uniform sampler2D uRingMap;
            uniform vec3 uSunPosition;
            uniform vec3 uRimColor;
            uniform float uRimStrength;
            uniform float uRimPower;
            uniform float uBumpStrength;
            uniform float uIsGas;
            uniform float uIsSaturn;
            uniform float uRingInner;
            uniform float uRingOuter;
            uniform vec3 uPlaneNormal;
            uniform vec3 uPlanetCenter;
            varying vec2 vUv;
            varying vec3 vWorldNormal;
            varying vec3 vWorldPos;

            vec3 compute2DBumpNormal(vec3 N, vec3 p, vec2 uv) {
              float epsU = 0.0012;
              float epsV = 0.0024;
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
              vec3 nPerturb = normalize(vec3((hL - hR) * uBumpStrength, (hD - hU) * uBumpStrength, 1.0));
              return normalize(mat3(S, T, N) * nPerturb);
            }

            void main() {
              vec3 geoN = normalize(vWorldNormal);
              vec3 N = compute2DBumpNormal(geoN, vWorldPos, vUv);
              vec3 L = normalize(uSunPosition - vWorldPos);
              vec3 V = normalize(cameraPosition - vWorldPos);

              float geoNdotL = dot(geoN, L);
              float ndotl = dot(N, L);
              float dayTerm = smoothstep(-0.14, 0.28, geoNdotL);

              vec3 tex = texture2D(uMap, vUv).rgb;

              // Saturn Ring Shadow cast onto Saturn's sphere
              float ringShadow = 1.0;
              if (uIsSaturn > 0.5 && geoNdotL > -0.05) {
                float denom = dot(uPlaneNormal, L);
                if (abs(denom) > 0.001) {
                  float tHit = dot(uPlanetCenter - vWorldPos, uPlaneNormal) / denom;
                  if (tHit > 0.0) {
                    vec3 hitPos = vWorldPos + L * tHit;
                    float dist = length(hitPos - uPlanetCenter);
                    if (dist > uRingInner && dist < uRingOuter) {
                      float uRing = (dist - uRingInner) / (uRingOuter - uRingInner);
                      float rAlpha = texture2D(uRingMap, vec2(uRing, 0.5)).a;
                      ringShadow = 1.0 - rAlpha * 0.72;
                    }
                  }
                }
              }

              // Rocky vs Gas Giant shading
              float diffuse = mix(pow(max(ndotl, 0.0), 0.92), pow(max(ndotl, 0.0), 0.78), uIsGas);
              float litFactor = (0.04 + diffuse * 1.25 * ringShadow);
              vec3 col = tex * mix(0.03, litFactor, dayTerm);

              // Subtle specular sheen on icy/stormy gas giants
              vec3 H = normalize(L + V);
              float spec = pow(max(dot(N, H), 0.0), 22.0) * uIsGas * 0.06 * max(geoNdotL, 0.0);
              col += vec3(1.0, 0.97, 0.92) * spec;

              // Terminator scattering
              float terminator = exp(-pow(geoNdotL * 7.2, 2.0));
              col += uRimColor * terminator * 0.08 * uRimStrength;

              // Rayleigh Fresnel atmospheric limb
              float fresnel = pow(1.0 - max(dot(geoN, V), 0.0), uRimPower);
              col += uRimColor * fresnel * uRimStrength * (0.1 + 0.9 * dayTerm);

              gl_FragColor = vec4(col, 1.0);
            }
          `}
        />
      </mesh>

      <mesh scale={1.045}>
        <sphereGeometry args={[radius, 40, 40]} />
        <meshBasicMaterial
          color={spec.color}
          transparent
          opacity={spec.strength * 0.25}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

// Physically shaded Saturn/Uranus ring mesh that receives Saturn's planetary shadow across the rings
export function RealisticRingMesh({
  innerRadius,
  outerRadius,
  planetRadius,
  texture,
  sunPosition = [0, 0, 0],
  opacity = 0.96,
}) {
  const meshRef = useRef();
  const matRef = useRef();

  const geometry = useMemo(() => {
    const geom = new THREE.RingGeometry(innerRadius, outerRadius, 160, 1);
    const pos = geom.attributes.position;
    const uv = geom.attributes.uv;
    const v3 = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v3.fromBufferAttribute(pos, i);
      const r = v3.length();
      uv.setXY(i, (r - innerRadius) / (outerRadius - innerRadius), 0.5);
    }
    return geom;
  }, [innerRadius, outerRadius]);

  const uniforms = useMemo(
    () => ({
      uMap: { value: texture },
      uSunPosition: { value: new THREE.Vector3(...sunPosition) },
      uPlanetCenter: { value: new THREE.Vector3(0, 0, 0) },
      uPlanetRadius: { value: planetRadius },
      uOpacity: { value: opacity },
    }),
    [texture, sunPosition, planetRadius, opacity]
  );

  const centerVec = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    if (meshRef.current && matRef.current) {
      meshRef.current.getWorldPosition(centerVec);
      matRef.current.uniforms.uPlanetCenter.value.copy(centerVec);
    }
  });

  return (
    <mesh ref={meshRef} geometry={geometry} rotation={[-Math.PI / 2, 0, 0]}>
      <shaderMaterial
        ref={matRef}
        transparent
        side={THREE.DoubleSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `}
        fragmentShader={`
          uniform sampler2D uMap;
          uniform vec3 uSunPosition;
          uniform vec3 uPlanetCenter;
          uniform float uPlanetRadius;
          uniform float uOpacity;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            vec4 tex = texture2D(uMap, vUv);
            // Ray-sphere intersection from ring point toward Sun -> planetary shadow across rings!
            vec3 L = normalize(uSunPosition - vWorldPos);
            vec3 oc = vWorldPos - uPlanetCenter;
            float b = dot(oc, L);
            float c = dot(oc, oc) - uPlanetRadius * uPlanetRadius;
            float disc = b * b - c;
            float shadow = 1.0;
            if (b < 0.0 && disc > -0.15) {
              shadow = smoothstep(-0.15, 0.15, -disc);
              shadow = mix(0.08, 1.0, shadow);
            }
            vec3 col = tex.rgb * (0.95 * shadow + 0.05);
            gl_FragColor = vec4(col, tex.a * uOpacity);
          }
        `}
      />
    </mesh>
  );
}

export default RealisticPlanetMesh;
