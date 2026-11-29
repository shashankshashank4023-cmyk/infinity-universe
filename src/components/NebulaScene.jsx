import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { StarField } from './StarField';
import { GALAXIES_AND_NEBULAE } from '../data/cosmosCatalog';
import {
  getDiffractionStarTexture,
  getGlowSpriteTexture,
  getNebulaCloudTexture,
} from '../utils/proceduralTextures';

// 3D Raymarched Volumetric Emission & Absorption Nebula Shader
// Uses 3D domain-warped FBM density fields with Beer-Lambert optical absorption
// so clouds have real 3D parallax, backlit pillars, and dark dust lanes from all camera angles.
function VolumetricNebulaVolume({ activeNebulaId = 'orion-nebula', speedMultiplier = 1, densityScale = 1.0 }) {
  const matRef = useRef();
  const { camera } = useThree();

  const nebulaIndex =
    activeNebulaId === 'eagle-nebula' ? 1.0 : activeNebulaId === 'carina-nebula' ? 2.0 : 0.0;

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uCamPos: { value: new THREE.Vector3() },
      uType: { value: nebulaIndex },
      uDensity: { value: densityScale },
    }),
    []
  );

  useFrame((_, delta) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value += delta * speedMultiplier;
      matRef.current.uniforms.uCamPos.value.copy(camera.position);
      matRef.current.uniforms.uType.value = nebulaIndex;
      matRef.current.uniforms.uDensity.value = densityScale;
    }
  });

  return (
    <mesh>
      <sphereGeometry args={[24, 48, 48]} />
      <shaderMaterial
        ref={matRef}
        transparent
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `}
        fragmentShader={`
          uniform float uTime;
          uniform vec3 uCamPos;
          uniform float uType;
          uniform float uDensity;
          varying vec3 vWorldPos;

          float hash3(vec3 p) {
            p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.23));
            p *= 17.0;
            return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
          }

          float noise3(vec3 x) {
            vec3 i = floor(x);
            vec3 f = fract(x);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(
                mix(hash3(i + vec3(0, 0, 0)), hash3(i + vec3(1, 0, 0)), f.x),
                mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x),
                f.y
              ),
              mix(
                mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x),
                mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x),
                f.y
              ),
              f.z
            );
          }

          float fbm3(vec3 p) {
            float v = 0.0;
            float a = 0.5;
            for (int i = 0; i < 4; i++) {
              v += a * noise3(p);
              p = p * 2.04 + vec3(1.4, -0.9, 1.1);
              a *= 0.5;
            }
            return v;
          }

          float sampleNebulaDensity(vec3 p, out float ionizationMask, out float dustCore) {
            vec3 drift = vec3(uTime * 0.04, uTime * 0.02, -uTime * 0.03);
            vec3 q = p * 0.24 + drift;
            float warp = fbm3(q);
            vec3 pw = p * 0.32 + vec3(warp * 1.45 - 0.7);
            float n = fbm3(pw);
            float r = length(p);
            float outerMask = 1.0 - smoothstep(6.2, 13.5, r);

            if (uType < 0.5) {
              // ORION NEBULA (M42): Ionized central Trapezium amphitheater + swirling cosmic arms
              float cavity = smoothstep(1.3, 4.6, r);
              float shell = exp(-pow((r - 4.8) * 0.32, 2.0));
              float d = (n * 0.85 + shell * 0.55) * outerMask * (0.28 + 0.72 * cavity);
              ionizationMask = exp(-r * 0.26) * n;
              dustCore = smoothstep(0.56, 0.84, n) * (1.0 - exp(-r * 0.35));
              return max(0.0, d - 0.16) * uDensity;
            } else if (uType < 1.5) {
              // EAGLE NEBULA (M16): Three sculptural Pillars of Creation rising vertically
              vec3 pTilted = vec3(p.x - p.y * 0.18, p.y, p.z + p.y * 0.1);
              float p1 = length(pTilted.xz - vec2(-2.2, 0.2)) - (0.95 - (p.y + 4.5) * 0.055);
              float p2 = length(pTilted.xz - vec2(0.8, -0.5)) - (0.75 - (p.y + 4.5) * 0.045);
              float p3 = length(pTilted.xz - vec2(3.1, 0.7)) - (0.62 - (p.y + 4.5) * 0.04);
              float colSdf = min(p1, min(p2, p3));
              float pillarHeight = smoothstep(-5.5, -2.0, p.y) * (1.0 - smoothstep(2.2, 5.2, p.y));
              float pillar = smoothstep(1.45, -0.55, colSdf + (n - 0.5) * 1.65) * pillarHeight;
              float veil = max(0.0, n - 0.34) * outerMask * 0.85;
              ionizationMask = clamp(pillar * 0.65 + (1.0 - smoothstep(0.0, 2.2, colSdf)) * 0.55, 0.0, 1.0);
              dustCore = clamp(pillar * 0.95, 0.0, 1.0);
              return (pillar * 0.92 + veil * 0.45) * uDensity;
            } else {
              // CARINA NEBULA: Towering stratified cosmic mountain cliff vs ionized sky
              float cliffHeight = (fbm3(vec3(p.x * 0.22, 0.0, p.z * 0.22)) - 0.35) * 7.5;
              float lowerCliff = smoothstep(cliffHeight + 2.4, cliffHeight - 1.8, p.y);
              float ridge = exp(-pow(p.y - cliffHeight, 2.0) * 0.65);
              float d = (lowerCliff * n * 0.9 + n * outerMask * 0.32) * outerMask;
              ionizationMask = ridge * 0.8 + exp(-abs(p.y - cliffHeight) * 0.4) * n * 0.5;
              dustCore = lowerCliff * smoothstep(0.45, 0.85, n);
              return max(0.0, d - 0.12) * uDensity;
            }
          }

          void main() {
            vec3 ro = uCamPos;
            vec3 rd = normalize(vWorldPos - uCamPos);

            // Intersect spherical cloud bounding volume of radius 14.0
            float boundR = 14.0;
            float b = dot(ro, rd);
            float c = dot(ro, ro) - boundR * boundR;
            float disc = b * b - c;
            if (disc < 0.0) {
              gl_FragColor = vec4(0.0);
              return;
            }
            float sqrtDisc = sqrt(disc);
            float tNear = max(0.0, -b - sqrtDisc);
            float tFar = max(tNear, -b + sqrtDisc);
            if (tFar <= tNear) {
              gl_FragColor = vec4(0.0);
              return;
            }

            const int STEPS = 44;
            float stepSize = (tFar - tNear) / float(STEPS);
            float jitter = hash3(rd * 100.0 + uTime) * stepSize;

            vec3 accum = vec3(0.0);
            float transmittance = 1.0;

            for (int i = 0; i < STEPS; i++) {
              if (transmittance < 0.03) break;
              float t = tNear + (float(i) + 0.5) * stepSize + jitter * 0.5;
              vec3 pos = ro + rd * t;

              float ion = 0.0;
              float dust = 0.0;
              float dens = sampleNebulaDensity(pos, ion, dust);

              if (dens > 0.008) {
                vec3 col = vec3(0.0);
                if (uType < 0.5) {
                  // Orion: Cosmic Violet -> Magenta -> Electric Blue -> Aurora Cyan core
                  vec3 deepPurple = vec3(0.32, 0.14, 0.72);
                  vec3 mag = vec3(0.88, 0.36, 1.0);
                  vec3 cyan = vec3(0.21, 0.9, 1.0);
                  col = mix(deepPurple, mag, smoothstep(0.15, 0.65, dens));
                  col = mix(col, cyan, clamp(ion * 1.15, 0.0, 1.0));
                } else if (uType < 1.5) {
                  // Eagle: Teal/Cyan ionized sky + Warm Solar Gold photoevaporating pillar rims + dark dusty cores
                  vec3 teal = vec3(0.08, 0.58, 0.72);
                  vec3 gold = vec3(1.0, 0.71, 0.36);
                  vec3 darkAmber = vec3(0.22, 0.08, 0.06);
                  col = mix(teal, gold, clamp(ion * 1.1, 0.0, 1.0));
                  col = mix(col, darkAmber, dust * 0.72);
                } else {
                  // Carina: Amber-copper dust ridges beneath cobalt & violet upper sky
                  vec3 copper = vec3(0.95, 0.48, 0.18);
                  vec3 navyBlue = vec3(0.16, 0.42, 0.94);
                  vec3 cyanRim = vec3(0.21, 0.9, 1.0);
                  col = mix(navyBlue, copper, dust);
                  col = mix(col, cyanRim, clamp(ion * 0.85, 0.0, 1.0));
                }

                float alphaStep = clamp(dens * stepSize * 0.22, 0.0, 0.85);
                // Absorption inside dark dust cores attenuates transmittance naturally
                float absorb = dens * (0.45 + dust * 0.85) * stepSize * 0.18;
                accum += transmittance * col * alphaStep * 1.35;
                transmittance *= exp(-absorb);
              }
            }

            float finalAlpha = clamp(1.0 - transmittance, 0.0, 0.95);
            gl_FragColor = vec4(accum, finalAlpha);
          }
        `}
      />
    </mesh>
  );
}

export function NebulaScene({
  activeNebulaId = 'orion-nebula',
  onSelectObject,
  speedMultiplier = 1,
  cinemaTour = false,
  showLabels = true,
  hideControls = false,
  densityScale = 1.0,
}) {
  const dustGroupRef = useRef();
  const controlsRef = useRef();
  const { camera } = useThree();

  const glowSprite = useMemo(() => getGlowSpriteTexture(), []);
  const nebulaSprite = useMemo(() => getNebulaCloudTexture(), []);
  const spikeSprite = useMemo(() => getDiffractionStarTexture(), []);

  const nebulaInfo = useMemo(
    () =>
      GALAXIES_AND_NEBULAE.find((g) => g.id === activeNebulaId) ||
      GALAXIES_AND_NEBULAE.find((g) => g.id === 'orion-nebula'),
    [activeNebulaId]
  );

  // Parallax micro-dust + Trapezium / protostellar nursery clusters embedded inside the 3D volume
  const dustCount = 5500;
  const clusterCount = 130;
  const { dustPos, dustCol, clusterPos, clusterCol } = useMemo(() => {
    const dPos = new Float32Array(dustCount * 3);
    const dCol = new Float32Array(dustCount * 3);
    const sPos = new Float32Array(clusterCount * 3);
    const sCol = new Float32Array(clusterCount * 3);

    const palette =
      activeNebulaId === 'eagle-nebula'
        ? [new THREE.Color('#35E6FF'), new THREE.Color('#FFB65C'), new THREE.Color('#925CFF')]
        : activeNebulaId === 'carina-nebula'
          ? [new THREE.Color('#FFB65C'), new THREE.Color('#3B82F6'), new THREE.Color('#35E6FF')]
          : [new THREE.Color('#E05BFF'), new THREE.Color('#925CFF'), new THREE.Color('#35E6FF')];

    let seed = 7717 + activeNebulaId.length * 131;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < dustCount; i++) {
      const r = 1.4 + Math.pow(rand(), 0.72) * 11.2;
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      dPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      dPos[i * 3 + 1] = r * Math.cos(ph) * 0.78;
      dPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const c = palette[i % palette.length];
      dCol[i * 3] = c.r;
      dCol[i * 3 + 1] = c.g;
      dCol[i * 3 + 2] = c.b;
    }

    for (let i = 0; i < clusterCount; i++) {
      // Young OB stars concentrate near nursery core or Eagle pillar tips
      const isCore = i < 36;
      const spread = isCore ? 2.6 : 9.0;
      sPos[i * 3] = (rand() - 0.5) * spread * 1.4;
      sPos[i * 3 + 1] = isCore ? (activeNebulaId === 'eagle-nebula' ? 1.6 + (rand() - 0.5) * 2.2 : (rand() - 0.5) * 2.4) : (rand() - 0.5) * 9.5;
      sPos[i * 3 + 2] = (rand() - 0.5) * spread * 1.4;
      const c = i % 3 === 0 ? new THREE.Color('#F4F7FF') : palette[i % palette.length];
      sCol[i * 3] = c.r;
      sCol[i * 3 + 1] = c.g;
      sCol[i * 3 + 2] = c.b;
    }

    return { dustPos: dPos, dustCol: dCol, clusterPos: sPos, clusterCol: sCol };
  }, [activeNebulaId]);

  const camTargetVec = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }, delta) => {
    if (document.hidden) return;
    const dt = delta * speedMultiplier;
    if (dustGroupRef.current) {
      dustGroupRef.current.rotation.y += dt * 0.018;
    }
    if (cinemaTour && controlsRef.current) {
      const t = clock.getElapsedTime() * 0.22;
      const dist = 12.2 + Math.sin(t * 0.8) * 3.8;
      camTargetVec.set(Math.sin(t) * dist, 1.8 + Math.cos(t * 0.7) * 2.6, Math.cos(t) * dist);
      camera.position.lerp(camTargetVec, Math.min(1, delta * 1.8));
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  });

  return (
    <>
      <color attach="background" args={['#050507']} />
      <ambientLight intensity={0.25} />
      <pointLight position={[0, 0, 0]} intensity={2.4} color="#35E6FF" />
      <StarField count={9500} skyboxOpacity={0.35} />

      <VolumetricNebulaVolume
        activeNebulaId={activeNebulaId}
        speedMultiplier={speedMultiplier}
        densityScale={densityScale}
      />

      {/* Parallax Cosmic Dust & Embedded Star-Forming Nurseries */}
      <group ref={dustGroupRef}>
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" count={500} array={dustPos.slice(0, 1500)} itemSize={3} />
            <bufferAttribute attach="attributes-color" count={500} array={dustCol.slice(0, 1500)} itemSize={3} />
          </bufferGeometry>
          <pointsMaterial
            map={nebulaSprite}
            size={3.4}
            vertexColors
            transparent
            opacity={0.09}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>

        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" count={dustCount} array={dustPos} itemSize={3} />
            <bufferAttribute attach="attributes-color" count={dustCount} array={dustCol} itemSize={3} />
          </bufferGeometry>
          <pointsMaterial
            map={glowSprite}
            size={0.18}
            vertexColors
            transparent
            opacity={0.78}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>

        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" count={clusterCount} array={clusterPos} itemSize={3} />
            <bufferAttribute attach="attributes-color" count={clusterCount} array={clusterCol} itemSize={3} />
          </bufferGeometry>
          <pointsMaterial
            map={spikeSprite}
            size={1.25}
            vertexColors
            transparent
            opacity={0.92}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>
      </group>

      {/* Clickable nursery core target */}
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          if (nebulaInfo) onSelectObject?.(nebulaInfo);
        }}
      >
        <sphereGeometry args={[2.4, 24, 24]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {showLabels && nebulaInfo && (
        <Html position={[0, 4.4, 0]} center distanceFactor={20}>
          <button
            type="button"
            onClick={() => onSelectObject?.(nebulaInfo)}
            className="whitespace-nowrap rounded-full border border-[#E86A42]/50 bg-[#0C0D12]/85 px-3 py-1 font-display text-xs font-medium text-[#FAF7F0] backdrop-blur-md transition hover:border-[#E8B85D]"
          >
            {nebulaInfo.name}
          </button>
        </Html>
      )}

      {!hideControls && (
        <OrbitControls ref={controlsRef} enableDamping dampingFactor={0.07} minDistance={2.5} maxDistance={26} />
      )}
    </>
  );
}

export default NebulaScene;
