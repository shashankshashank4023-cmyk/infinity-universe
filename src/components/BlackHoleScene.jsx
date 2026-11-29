import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { EXOTIC_OBJECTS } from '../data/cosmosCatalog';
import { usePerformanceProfile } from '../hooks/usePerformanceProfile';

// Scientifically inspired Schwarzschild geodesic raymarched Black Hole (Gargantua / EHT visual aesthetic):
// - Analytical ray entry to lensing sphere (rBound = 12.0) guarantees every ray completes integration even on mobile
// - True #000000 event horizon shadow bounded by a razor-sharp bright inner photon sphere ring
// - Silky concentric cream-gold & warm amber accretion disk warped symmetrically above & below the shadow
// - Pure #000000 cosmic void background with subtle pinpoint stars
function SchwarzschildBlackHole({
  speedMultiplier = 1,
  activeBlackHoleId = 'sagittarius-a',
  dopplerStrength = 1.0,
  maxSteps = 92,
}) {
  const matRef = useRef();
  const { camera } = useThree();

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uCamPos: { value: new THREE.Vector3() },
      uIsM87: { value: activeBlackHoleId === 'm87-star' ? 1.0 : 0.0 },
      uDoppler: { value: dopplerStrength },
      uMaxSteps: { value: maxSteps },
    }),
    []
  );

  useFrame((_, delta) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value += delta * speedMultiplier;
      matRef.current.uniforms.uCamPos.value.copy(camera.position);
      matRef.current.uniforms.uIsM87.value = activeBlackHoleId === 'm87-star' ? 1.0 : 0.0;
      matRef.current.uniforms.uDoppler.value = dopplerStrength;
      matRef.current.uniforms.uMaxSteps.value = maxSteps;
    }
  });

  return (
    <mesh frustumCulled={false}>
      <sphereGeometry args={[34, 64, 64]} />
      <shaderMaterial
        ref={matRef}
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
          uniform float uIsM87;
          uniform float uDoppler;
          uniform float uMaxSteps;
          varying vec3 vWorldPos;

          float hash13(vec3 p3) {
            p3 = fract(p3 * 0.1031);
            p3 += dot(p3, p3.zyx + 31.32);
            return fract((p3.x + p3.y) * p3.z);
          }

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }

          float noise2D(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
              mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
              f.y
            );
          }

          float fbm(vec2 p) {
            float v = 0.0;
            float a = 0.5;
            for (int i = 0; i < 4; i++) {
              v += a * noise2D(p);
              p = p * 2.13 + vec2(1.7, 9.2);
              a *= 0.5;
            }
            return v;
          }

          // Pure #000000 black background with crisp pinpoint distant starlight
          vec3 sampleLensedCosmos(vec3 dir, float deflectionAngle) {
            vec3 d = normalize(dir);

            vec3 cell1 = floor(d * 215.0);
            float h1 = hash13(cell1);
            float stars1 = smoothstep(0.9952, 0.9999, h1) * 0.78;
            vec3 starTint1 = mix(vec3(0.84, 0.91, 1.0), vec3(1.0, 0.90, 0.74), fract(h1 * 37.0));

            vec3 cell2 = floor(d * 98.0);
            float h2 = hash13(cell2);
            float stars2 = smoothstep(0.9982, 1.0, h2) * 1.1;
            vec3 starTint2 = mix(vec3(0.92, 0.96, 1.0), vec3(1.0, 0.84, 0.62), fract(h2 * 19.0));

            float mag = 1.0 + clamp(deflectionAngle * 0.9, 0.0, 0.85);
            return (stars1 * starTint1 + stars2 * starTint2) * mag;
          }

          void main() {
            // Subtle Gargantua disk inclination (~10 deg) matching clean overview framing
            float tilt = 0.17;
            mat3 rotTilt = mat3(
              cos(tilt), -sin(tilt), 0.0,
              sin(tilt),  cos(tilt), 0.0,
              0.0,        0.0,       1.0
            );

            vec3 ro = rotTilt * uCamPos;
            vec3 rdInit = normalize(rotTilt * (vWorldPos - uCamPos));

            float Rs = 1.55;
            float diskInner = 2.20;
            float diskOuter = 9.40;
            float rBound = 11.6;

            // Analytical ray intersection to rBound sphere so ALL geodesic steps focus inside the strong-field zone
            float rCam = length(ro);
            vec3 p = ro;
            if (rCam > rBound) {
              float bProj = dot(ro, rdInit);
              float disc = bProj * bProj - (rCam * rCam - rBound * rBound);
              if (disc <= 0.0) {
                gl_FragColor = vec4(sampleLensedCosmos(rdInit, 0.0), 1.0);
                return;
              }
              float tEnter = -bProj - sqrt(disc);
              if (tEnter <= 0.0) {
                gl_FragColor = vec4(sampleLensedCosmos(rdInit, 0.0), 1.0);
                return;
              }
              p = ro + rdInit * tEnter;
            }

            vec3 vel = rdInit;
            vec3 accumColor = vec3(0.0);
            float accumAlpha = 0.0;
            bool captured = false;
            float minR = length(p);

            // Adaptive geodesic integration from r <= 11.6 (works reliably at any camera distance or mobile tier)
            for (int i = 0; i < 96; i++) {
              if (float(i) >= uMaxSteps) break;
              float r = length(p);
              minR = min(minR, r);

              if (r < Rs * 1.01) {
                captured = true;
                break;
              }
              if (r > rBound + 0.8 && dot(p, vel) > 0.0) {
                break;
              }

              float h2 = dot(cross(p, vel), cross(p, vel));
              float stepSize = clamp((r - Rs * 0.85) * 0.15, 0.048, 0.42);
              vec3 accel = -1.62 * Rs * h2 / pow(max(r, 0.42), 5.0) * p;
              vel = normalize(vel + accel * stepSize);
              vec3 prevP = p;
              p += vel * stepSize;

              // Equatorial accretion disk crossing (primary front plane + bent upper/lower secondary arches)
              if ((prevP.y > 0.0 && p.y <= 0.0) || (prevP.y < 0.0 && p.y >= 0.0)) {
                float frac = abs(prevP.y) / max(abs(prevP.y - p.y), 0.0001);
                vec3 hit = mix(prevP, p, frac);
                float hr = length(hit.xz);

                if (hr > diskInner && hr < diskOuter) {
                  float radialT = (hr - diskInner) / (diskOuter - diskInner);
                  float ang = atan(hit.z, hit.x);
                  float keplerOmega = 1.9 / pow(max(hr * 0.36, 0.22), 1.15);
                  float shearedAngle = ang - uTime * keplerOmega + 1.35 / max(radialT + 0.16, 0.16);

                  // Silky concentric plasma striations matching reference image
                  float turb = fbm(vec2(hr * 3.1, shearedAngle * 0.9));
                  float fineRings = 0.62 + 0.38 * sin(hr * 18.0 - uTime * 2.1 + turb * 3.8);
                  float streaks = smoothstep(0.14, 0.92, turb * 0.55 + fineRings * 0.45);

                  float radialEnvelope = smoothstep(0.0, 0.045, radialT) * pow(1.0 - radialT, 1.45);

                  // Subtle relativistic Doppler beaming (keeps both sides of cream-gold halo luminous & smooth)
                  vec3 tangent = normalize(vec3(-hit.z, 0.0, hit.x));
                  float vDot = dot(tangent, -rdInit);
                  float doppler = clamp(1.0 + uDoppler * 0.32 * vDot, 0.65, 1.42);

                  vec3 creamWhite = vec3(1.0, 0.965, 0.89);
                  vec3 warmGold = vec3(0.97, 0.80, 0.50);
                  vec3 bronzeAmber = vec3(0.68, 0.40, 0.16);
                  vec3 outerEdge = vec3(0.18, 0.07, 0.02);

                  vec3 dCol = mix(creamWhite, warmGold, smoothstep(0.02, 0.34, radialT));
                  dCol = mix(dCol, bronzeAmber, smoothstep(0.34, 0.72, radialT));
                  dCol = mix(dCol, outerEdge, smoothstep(0.72, 0.98, radialT));

                  float dAlpha = clamp(radialEnvelope * (0.48 + 0.52 * streaks) * 0.96, 0.0, 0.98);
                  vec3 emission = dCol * doppler * (1.26 + uIsM87 * 0.12);

                  accumColor += (1.0 - accumAlpha) * emission * dAlpha;
                  accumAlpha = clamp(accumAlpha + (1.0 - accumAlpha) * dAlpha, 0.0, 0.985);
                }
              }
            }

            // Razor-thin luminous photon sphere ring hugging the circular black event horizon shadow
            if (!captured) {
              float photonRingDist = abs(minR - Rs * 1.42);
              float photonRing = exp(-pow(photonRingDist * 14.0, 2.0)) * 0.92;
              vec3 ringCol = vec3(1.0, 0.95, 0.82) * photonRing;
              accumColor += (1.0 - accumAlpha * 0.75) * ringCol;
              accumAlpha = clamp(accumAlpha + photonRing * 0.8, 0.0, 1.0);
            }

            if (captured) {
              // Pitch-black center shadow behind any foreground disk crossing
              gl_FragColor = vec4(accumColor, 1.0);
              return;
            }

            float deflection = length(vel - rdInit);
            vec3 lensedBg = sampleLensedCosmos(vel, deflection);
            vec3 finalColor = accumColor + (1.0 - accumAlpha) * lensedBg;
            gl_FragColor = vec4(finalColor, 1.0);
          }
        `}
      />
    </mesh>
  );
}

// Multi-layer collimated relativistic polar plasma jet (only for M87*)
function RelativisticJetBeam({ position, rotation = [0, 0, 0], isM87 = false }) {
  const outerRadius = isM87 ? 0.82 : 0.36;
  const opacityScale = isM87 ? 0.72 : 0.16;

  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <coneGeometry args={[outerRadius, 14.0, 40, 1, true]} />
        <shaderMaterial
          transparent
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          uniforms={{ uOpacityScale: { value: opacityScale } }}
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
            uniform float uOpacityScale;
            varying vec2 vUv;
            varying vec3 vNormalView;
            void main() {
              float edge = pow(abs(vNormalView.z), 2.4);
              float axial = smoothstep(0.0, 0.12, vUv.y) * pow(1.0 - vUv.y, 1.35);
              vec3 col = mix(vec3(0.57, 0.36, 1.0), vec3(0.21, 0.9, 1.0), pow(edge, 1.3));
              col = mix(col, vec3(0.96, 0.97, 1.0), pow(edge, 3.2));
              gl_FragColor = vec4(col, clamp(edge * axial * uOpacityScale, 0.0, 0.88));
            }
          `}
        />
      </mesh>
    </group>
  );
}

const CAMERA_SHOT_POSITIONS = {
  wide: [0, 1.6, 13.8],
  closeup: [-3.8, 0.9, 6.8],
  lensing: [0.3, 0.4, 11.2],
  polar: [4.5, 9.2, 7.2],
};

export function BlackHoleScene({
  activeBlackHoleId = 'sagittarius-a',
  onSelectObject,
  speedMultiplier = 1,
  cinemaTour = false,
  showLabels = true,
  hideControls = false,
  cameraShot = 'wide',
  dopplerStrength = 1.0,
}) {
  const controlsRef = useRef();
  const { camera } = useThree();
  const perf = usePerformanceProfile();
  const prevShotRef = useRef(cameraShot);

  const activeBh = useMemo(
    () =>
      EXOTIC_OBJECTS.find((o) => o.id === activeBlackHoleId) ||
      EXOTIC_OBJECTS.find((o) => o.id === 'sagittarius-a'),
    [activeBlackHoleId]
  );
  const isM87 = activeBlackHoleId === 'm87-star';
  const goalVec = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }, delta) => {
    if (!perf.isTabVisible) return;

    if (prevShotRef.current !== cameraShot && !cinemaTour && controlsRef.current) {
      const target = CAMERA_SHOT_POSITIONS[cameraShot] || CAMERA_SHOT_POSITIONS.wide;
      goalVec.set(target[0], target[1], target[2]);
      camera.position.lerp(goalVec, Math.min(1, delta * 3.8));
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
      if (camera.position.distanceTo(goalVec) < 0.15) {
        prevShotRef.current = cameraShot;
      }
    }

    if (cinemaTour && controlsRef.current) {
      const t = clock.getElapsedTime() * 0.2;
      const dist = 11.2 + Math.sin(t * 1.4) * 2.8;
      goalVec.set(Math.cos(t) * dist, 1.1 + Math.sin(t * 0.9) * 1.6, Math.sin(t) * dist);
      camera.position.lerp(goalVec, Math.min(1, delta * 1.8));
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  });

  return (
    <>
      <color attach="background" args={['#000000']} />
      <ambientLight intensity={0.14} />

      <SchwarzschildBlackHole
        speedMultiplier={speedMultiplier}
        activeBlackHoleId={activeBlackHoleId}
        dopplerStrength={dopplerStrength}
        maxSteps={perf.blackHoleSteps}
      />

      {isM87 && (
        <group rotation={[0, 0, -0.17]}>
          <RelativisticJetBeam position={[0, 6.8, 0]} rotation={[Math.PI, 0, 0]} isM87 />
          <RelativisticJetBeam position={[0, -6.8, 0]} rotation={[0, 0, 0]} isM87 />
        </group>
      )}

      {/* Clickable horizon proxy sphere */}
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          if (activeBh) onSelectObject?.(activeBh);
        }}
      >
        <sphereGeometry args={[2.1, 24, 24]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {showLabels && activeBh && (
        <Html position={[0, 4.1, 0]} center distanceFactor={20}>
          <button
            type="button"
            onClick={() => onSelectObject?.(activeBh)}
            className="whitespace-nowrap rounded-full border border-[#E8B85D]/50 bg-[#050507]/85 px-3 py-1 font-display text-xs font-medium text-[#FAF7F0] transition hover:border-[#E8B85D]"
          >
            {activeBh.name}
          </button>
        </Html>
      )}

      {!hideControls && (
        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.07}
          minDistance={4.4}
          maxDistance={24}
          onStart={() => {
            prevShotRef.current = cameraShot;
          }}
        />
      )}
    </>
  );
}

export default BlackHoleScene;
