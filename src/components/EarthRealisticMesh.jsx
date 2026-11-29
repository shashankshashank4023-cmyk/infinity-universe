import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

// Photorealistic 2K NASA Blue Marble Earth using all 5 maps:
// Albedo (earth_atmos_2048.jpg), Terrain Normal (earth_normal_2048.jpg),
// Ocean Specular Mask (earth_specular_2048.jpg), Night City Lights (earth_lights_2048.png),
// Cloud Deck (earth_clouds_1024.png) + cloud shadow projection & Rayleigh scattering.
export function EarthRealisticMesh({
  radius = 1,
  sunPosition = [0, 0, 0],
  rotationSpeed = 0.14,
  isPaused = false,
  speedMultiplier = 1,
  onClick,
  onPointerOver,
  onPointerOut,
  bodyRefExternal,
}) {
  const earthGroupRef = useRef();
  const cloudsRef = useRef();
  const matRef = useRef();

  const [dayMap, normalMap, nightMap, cloudsMap, specularMap] = useTexture([
    '/textures/earth_atmos_2048.jpg',
    '/textures/earth_normal_2048.jpg',
    '/textures/earth_lights_2048.png',
    '/textures/earth_clouds_1024.png',
    '/textures/earth_specular_2048.jpg',
  ]);

  useMemo(() => {
    [dayMap, nightMap, cloudsMap].forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.anisotropy = 16;
    });
    [normalMap, specularMap].forEach((t) => {
      t.colorSpace = THREE.NoColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.anisotropy = 16;
    });
  }, [dayMap, normalMap, nightMap, cloudsMap, specularMap]);

  const uniforms = useMemo(
    () => ({
      uDayMap: { value: dayMap },
      uNormalMap: { value: normalMap },
      uNightMap: { value: nightMap },
      uCloudsMap: { value: cloudsMap },
      uSpecMap: { value: specularMap },
      uSunPosition: { value: new THREE.Vector3(...sunPosition) },
      uCloudOffset: { value: 0 },
    }),
    [dayMap, normalMap, nightMap, cloudsMap, specularMap, sunPosition]
  );

  useFrame((_, delta) => {
    const dt = isPaused ? 0 : delta * speedMultiplier;
    if (earthGroupRef.current) {
      earthGroupRef.current.rotation.y += dt * rotationSpeed;
    }
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += dt * rotationSpeed * 1.18;
    }
    if (matRef.current) {
      matRef.current.uniforms.uCloudOffset.value += dt * rotationSpeed * 0.028;
    }
  });

  return (
    <group>
      <mesh
        ref={(node) => {
          earthGroupRef.current = node;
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
            uniform sampler2D uDayMap;
            uniform sampler2D uNormalMap;
            uniform sampler2D uNightMap;
            uniform sampler2D uCloudsMap;
            uniform sampler2D uSpecMap;
            uniform vec3 uSunPosition;
            uniform float uCloudOffset;
            varying vec2 vUv;
            varying vec3 vWorldNormal;
            varying vec3 vWorldPos;

            vec3 perturbNormal(vec3 N, vec3 p, vec2 uv, vec3 mapN) {
              vec3 q0 = dFdx(p);
              vec3 q1 = dFdy(p);
              vec2 st0 = dFdx(uv);
              vec2 st1 = dFdy(uv);
              vec3 S = normalize(q0 * st1.t - q1 * st0.t);
              vec3 T = normalize(-q0 * st1.s + q1 * st0.s);
              mat3 tsn = mat3(S, T, N);
              return normalize(tsn * mapN);
            }

            void main() {
              vec3 geoN = normalize(vWorldNormal);
              vec3 L = normalize(uSunPosition - vWorldPos);
              vec3 V = normalize(cameraPosition - vWorldPos);

              // Decode 2K Earth terrain normal map (Himalayas, Andes, Rockies relief)
              vec3 nSample = texture2D(uNormalMap, vUv).xyz * 2.0 - 1.0;
              nSample.xy *= 0.85;
              vec3 N = perturbNormal(geoN, vWorldPos, vUv, nSample);

              float geoNdotL = dot(geoN, L);
              float ndotl = dot(N, L);
              float dayFactor = smoothstep(-0.14, 0.24, geoNdotL);

              vec3 dayTex = texture2D(uDayMap, vUv).rgb;
              vec3 nightTex = texture2D(uNightMap, vUv).rgb;
              float specMask = texture2D(uSpecMap, vUv).r;

              // Cloud shadow cast slightly offset from sun direction
              float cloudShadowSample = texture2D(uCloudsMap, vUv - vec2(uCloudOffset + 0.004, 0.002)).a;
              float cloudShadow = 1.0 - cloudShadowSample * 0.36;

              // Ocean sun specular glint (Cook-Torrance inspired exponent)
              vec3 H = normalize(L + V);
              float spec = pow(max(dot(N, H), 0.0), 54.0) * specMask * max(geoNdotL, 0.0) * cloudShadow;

              vec3 dayLit = (dayTex * (0.07 + max(ndotl, 0.0) * 1.28) * cloudShadow) + vec3(1.0, 0.96, 0.88) * spec * 0.62;
              vec3 nightLit = nightTex * 1.65 + dayTex * 0.02;

              vec3 col = mix(nightLit, dayLit, dayFactor);

              // Atmospheric sunset twilight along solar terminator
              float twilight = exp(-pow(geoNdotL * 7.5, 2.0));
              col += vec3(0.95, 0.42, 0.14) * twilight * 0.14;

              // Rayleigh atmospheric limb scattering
              float fresnel = pow(1.0 - max(dot(geoN, V), 0.0), 3.3);
              col += vec3(0.28, 0.68, 1.0) * fresnel * (0.16 + 0.78 * dayFactor);

              gl_FragColor = vec4(col, 1.0);
            }
          `}
        />
      </mesh>

      {/* Moving NASA Cloud Deck */}
      <mesh ref={cloudsRef} scale={1.015}>
        <sphereGeometry args={[radius, 64, 64]} />
        <meshStandardMaterial
          map={cloudsMap}
          bumpMap={cloudsMap}
          bumpScale={0.01}
          transparent
          opacity={0.85}
          roughness={0.92}
          depthWrite={false}
        />
      </mesh>

      {/* Outer Rayleigh Atmosphere Limb Halo */}
      <mesh scale={1.06}>
        <sphereGeometry args={[radius, 48, 48]} />
        <meshBasicMaterial
          color="#60a5fa"
          transparent
          opacity={0.18}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

export default EarthRealisticMesh;
