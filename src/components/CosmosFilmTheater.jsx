import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  Download,
  Film,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { StarField } from './StarField';
import { SunRealisticMesh } from './SunRealisticMesh';
import { EarthRealisticMesh } from './EarthRealisticMesh';
import { RealisticPlanetMesh } from './RealisticPlanetMesh';
import { MoonModel } from './MoonModel';
import { PlanetModel } from './PlanetModel';
import { BlackHoleScene } from './BlackHoleScene';
import { NeutronStarScene } from './NeutronStarScene';
import { GalaxyExplorer } from './GalaxyExplorer';
import { NebulaScene } from './NebulaScene';
import { PLANETS } from '../data/cosmosCatalog';
import cinematicScore from '../utils/cinematicAudio';

const FILM_ACTS = [
  { id: 'sun', start: 0, end: 7, title: 'ACT I · THE LIVING SUN', subtitle: 'Solar Photosphere Granulation & Corona' },
  { id: 'solar', start: 7, end: 15, title: 'ACT II · EIGHT WORLDS', subtitle: 'Mercury through Saturn & the Asteroid Belt' },
  { id: 'earth', start: 15, end: 22, title: 'ACT III · EARTH & LUNA', subtitle: '2K Blue Marble Terminator & Lunar Orbit' },
  { id: 'milkyway', start: 22, end: 29, title: 'ACT IV · MILKY WAY GALAXY', subtitle: '90,000 Stars & Dark Interstellar Dust Lanes' },
  { id: 'nebula', start: 29, end: 35, title: 'ACT V · STELLAR NURSERIES', subtitle: 'Orion M42 Volumetric Emission Nebula' },
  { id: 'blackhole', start: 35, end: 42, title: 'ACT VI · SAGITTARIUS A*', subtitle: 'Event Horizon & Gravitational Lensing' },
  { id: 'pulsar', start: 42, end: 47, title: 'ACT VII · CRAB PULSAR', subtitle: 'Dipole Magnetic Fields & Relativistic Beams' },
  { id: 'finale', start: 47, end: 54, title: 'INFINITY UNIVERSE', subtitle: 'BEYOND EVERY HORIZON' },
];
const TOTAL_DURATION = 54;

const FILM_TARGET_POS = new THREE.Vector3();
const FILM_LOOK_TARGET = new THREE.Vector3();

function FilmCameraDirector({ elapsed, actId }) {
  const { camera } = useThree();

  useFrame((_, delta) => {
    const smooth = Math.min(1, delta * 3.2);
    FILM_TARGET_POS.set(0, 2, 10);
    FILM_LOOK_TARGET.set(0, 0, 0);

    if (actId === 'sun') {
      const p = elapsed / 7;
      FILM_TARGET_POS.set(-4.5 + p * 7.5, 1.4 - p * 0.6, 8.5 - p * 3.2);
    } else if (actId === 'solar') {
      const p = (elapsed - 7) / 8;
      const angle = p * 1.15 - 0.5;
      const dist = 34 - p * 10;
      FILM_TARGET_POS.set(Math.sin(angle) * dist, 11 - p * 4, Math.cos(angle) * dist);
    } else if (actId === 'earth') {
      const p = (elapsed - 15) / 7;
      FILM_TARGET_POS.set(-2.5 + p * 5.2, 0.8 + Math.sin(p * Math.PI) * 1.2, 6.2 - p * 1.6);
    } else if (actId === 'milkyway') {
      const p = (elapsed - 22) / 7;
      FILM_TARGET_POS.set(Math.cos(p * 1.2) * (18 - p * 5), 11 - p * 5.5, Math.sin(p * 1.2) * (18 - p * 5));
    } else if (actId === 'nebula') {
      const p = (elapsed - 29) / 6;
      FILM_TARGET_POS.set(-4 + p * 8, 2.5 - p * 2.0, 14 - p * 5.5);
    } else if (actId === 'blackhole') {
      const p = (elapsed - 35) / 7;
      const a = p * 1.4 - 0.6;
      FILM_TARGET_POS.set(Math.sin(a) * 11.5, 1.6 + Math.sin(p * Math.PI) * 1.8, Math.cos(a) * 11.5);
    } else if (actId === 'pulsar') {
      const p = (elapsed - 42) / 5;
      const a = p * 1.5;
      FILM_TARGET_POS.set(Math.sin(a) * 10.5, 2.0, Math.cos(a) * 10.5);
    } else if (actId === 'finale') {
      const p = (elapsed - 47) / 7;
      FILM_TARGET_POS.set(-3 + p * 4.5, 4.5 + p * 2.5, 15 + p * 7);
      FILM_LOOK_TARGET.set(2, 0, -2);
    }

    camera.position.lerp(FILM_TARGET_POS, smooth);
    camera.lookAt(FILM_LOOK_TARGET);
  });

  return null;
}

function FilmSceneStage({ actId, elapsed }) {
  const earthMoon = useMemo(
    () => ({
      id: 'moon',
      name: 'The Moon',
      radius: 0.45,
      orbitRadius: 3.3,
      orbitSpeed: 1.0,
      color: '#cbd5e1',
      textureType: 'moon',
    }),
    []
  );

  return (
    <>
      <FilmCameraDirector elapsed={elapsed} actId={actId} />

      {actId === 'sun' && (
        <>
          <color attach="background" args={['#020308']} />
          <ambientLight intensity={0.2} />
          <StarField count={9000} skyboxOpacity={0.48} />
          <SunRealisticMesh radius={3.2} speedMultiplier={1.4} />
        </>
      )}

      {actId === 'solar' && (
        <>
          <color attach="background" args={['#02040a']} />
          <ambientLight intensity={0.22} />
          <pointLight position={[0, 0, 0]} intensity={3.0} distance={180} decay={0.25} color="#fff3d6" />
          <StarField count={9500} skyboxOpacity={0.58} />
          {PLANETS.map((planet) => (
            <PlanetModel
              key={planet.id}
              planet={planet}
              speedMultiplier={1.6}
              showOrbits
            />
          ))}
        </>
      )}

      {actId === 'earth' && (
        <>
          <color attach="background" args={['#02040a']} />
          <ambientLight intensity={0.14} />
          <directionalLight position={[14, 4, 9]} intensity={2.7} color="#fff7ed" />
          <StarField count={9000} skyboxOpacity={0.42} />
          <EarthRealisticMesh radius={1.75} sunPosition={[14, 4, 9]} rotationSpeed={0.16} />
          <MoonModel moon={earthMoon} speedMultiplier={0.9} showOrbits />
        </>
      )}

      {actId === 'milkyway' && (
        <GalaxyExplorer activeItemId="milky-way" speedMultiplier={1.2} hideControls />
      )}

      {actId === 'nebula' && (
        <NebulaScene activeNebulaId="orion-nebula" speedMultiplier={1.3} hideControls showLabels={false} />
      )}

      {actId === 'blackhole' && <BlackHoleScene speedMultiplier={1.2} hideControls />}

      {actId === 'pulsar' && <NeutronStarScene speedMultiplier={1.2} hideControls />}

      {actId === 'finale' && (
        <>
          <color attach="background" args={['#02040a']} />
          <ambientLight intensity={0.18} />
          <pointLight position={[4.5, 0.5, -4]} intensity={3.4} color="#fff1d6" />
          <StarField count={11000} skyboxOpacity={0.72} />
          <group position={[4.5, 0.5, -4]}>
            <SunRealisticMesh radius={2.4} />
            <group position={[4.8, 0.2, 3.0]}>
              <EarthRealisticMesh radius={0.95} sunPosition={[4.5, 0.5, -4]} rotationSpeed={0.18} />
            </group>
            <group position={[-6.2, -0.4, 2.5]}>
              <RealisticPlanetMesh planetId="jupiter" radius={1.25} sunPosition={[4.5, 0.5, -4]} />
            </group>
          </group>
        </>
      )}
    </>
  );
}

export function CosmosFilmTheater({ isOpen, onClose }) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState(null);
  const theaterRef = useRef(null);
  const canvasElRef = useRef(null);
  const mediaRecorderRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      cinematicScore.stop();
      setIsPlaying(false);
      return;
    }
    setElapsed(0);
    setIsPlaying(true);
    cinematicScore.start();
    return () => {
      cinematicScore.stop();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !isPlaying) return undefined;
    let last = performance.now();
    let raf;
    const tick = (now) => {
      const dt = (now - last) / 1000;
      last = now;
      setElapsed((prev) => {
        const next = prev + dt;
        if (next >= TOTAL_DURATION) {
          setIsPlaying(false);
          if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
          }
          return TOTAL_DURATION;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isOpen, isPlaying]);

  const currentAct = useMemo(
    () => FILM_ACTS.find((a) => elapsed >= a.start && elapsed < a.end) || FILM_ACTS[FILM_ACTS.length - 1],
    [elapsed]
  );

  const togglePlay = () => {
    if (!isPlaying) {
      if (elapsed >= TOTAL_DURATION) setElapsed(0);
      cinematicScore.start();
      setIsPlaying(true);
    } else {
      cinematicScore.stop();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    cinematicScore.setMuted(next);
  };

  const handleRecordVideo = () => {
    const canvas = canvasElRef.current;
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      return;
    }
    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      return;
    }

    setRecordedUrl(null);
    setElapsed(0);
    setIsPlaying(true);
    cinematicScore.start();

    const stream = canvas.captureStream(60);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 16_000_000 });
    const chunks = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      setRecordedUrl(URL.createObjectURL(blob));
      setIsRecording(false);
    };
    mediaRecorderRef.current = recorder;
    recorder.start(500);
    setIsRecording(true);
  };

  if (!isOpen) return null;

  const progressPct = Math.min(100, (elapsed / TOTAL_DURATION) * 100);
  const isFinale = currentAct.id === 'finale';

  return (
    <div
      ref={theaterRef}
      className="fixed inset-0 z-50 flex flex-col bg-[#050507] text-[#FAF7F0]"
      role="dialog"
      aria-modal="true"
      aria-label="INFINITY UNIVERSE Documentary Film"
    >
      {/* Top IMAX Header Bar */}
      <div className="flex items-center justify-between border-b border-white/10 bg-[#050507]/90 px-4 py-2.5 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <Film className="h-4 w-4 text-[#E8B85D]" />
          <span className="font-display text-xs font-bold tracking-[0.2em] text-[#FAF7F0] sm:text-sm">
            INFINITY UNIVERSE · 16:9 DOCUMENTARY FILM
          </span>
          <span className="hidden rounded border border-[#E8B85D]/35 bg-[#151720]/80 px-2 py-0.5 font-mono text-[10px] text-[#E8B85D] sm:inline">
            REAL-TIME 3D WEBGL + ORCHESTRAL SCORE
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRecordVideo}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              isRecording
                ? 'bg-rose-500 text-white animate-pulse'
                : 'border border-[#E86A42]/45 bg-[#E86A42]/20 text-[#FAF7F0] hover:bg-[#E86A42]/35'
            }`}
          >
            <Video className="h-3.5 w-3.5" />
            <span>{isRecording ? 'Stop Recording' : 'Record 16:9 Video'}</span>
          </button>

          {recordedUrl && (
            <a
              href={recordedUrl}
              download="infinity-universe-film.webm"
              className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              <Download className="h-3.5 w-3.5" />
              Save .WebM
            </a>
          )}

          <button
            type="button"
            onClick={() => theaterRef.current?.requestFullscreen?.().catch(() => {})}
            className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-200 hover:text-white"
            title="Fullscreen IMAX"
          >
            <Maximize2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-200 hover:text-white"
            aria-label="Close Film Theater"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 16:9 Widescreen IMAX Stage */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black p-2 sm:p-4">
        <div className="relative aspect-video w-full max-w-[1440px] overflow-hidden rounded-xl border border-white/15 bg-[#020308] shadow-2xl">
          <Canvas
            dpr={[1, 2.5]}
            camera={{ position: [-4.5, 1.4, 8.5], fov: 46 }}
            gl={{
              antialias: true,
              preserveDrawingBuffer: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.18,
            }}
            onCreated={({ gl }) => {
              canvasElRef.current = gl.domElement;
            }}
          >
            <Suspense fallback={null}>
              <FilmSceneStage actId={currentAct.id} elapsed={elapsed} />
            </Suspense>
          </Canvas>

          {/* Subtle IMAX Letterbox Bars */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-black/80 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/85 to-transparent" />

          {/* Cinematic Chapter & Finale Title Overlay */}
          {isFinale ? (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#050507]/35 px-6 text-center">
              <div className="font-mono text-xs uppercase tracking-[0.42em] text-[#E8B85D]">
                DEEP-SPACE OBSERVATORY
              </div>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-[0.16em] text-[#FAF7F0] sm:text-5xl lg:text-6xl">
                INFINITY UNIVERSE
              </h2>
              <div className="mt-2 bg-gradient-to-r from-[#FAF7F0] via-[#F5D06B] to-[#E86A42] bg-clip-text font-display text-base font-semibold tracking-[0.28em] text-transparent sm:text-xl">
                BEYOND EVERY HORIZON
              </div>
            </div>
          ) : (
            <div className="pointer-events-none absolute bottom-5 left-5 right-5 flex items-end justify-between">
              <div>
                <div className="font-mono text-[11px] font-semibold tracking-[0.26em] text-[#E8B85D]">
                  {currentAct.title}
                </div>
                <div className="mt-0.5 font-display text-lg font-semibold text-[#FAF7F0] sm:text-2xl">
                  {currentAct.subtitle}
                </div>
              </div>
              <div className="font-mono text-xs text-[#A39F96]">
                {elapsed.toFixed(1)}s / {TOTAL_DURATION}s
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Playback & Chapter Timeline Controls */}
      <div className="border-t border-white/10 bg-[#050507]/95 px-4 py-3 sm:px-6">
        <div className="mx-auto max-w-[1440px] space-y-2.5">
          <input
            type="range"
            min="0"
            max={TOTAL_DURATION}
            step="0.1"
            value={elapsed}
            onChange={(e) => setElapsed(Number(e.target.value))}
            className="w-full accent-[#E8B85D]"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                className="flex items-center gap-1.5 rounded-lg bg-[#E8B85D] px-3.5 py-1.5 text-xs font-semibold text-[#050507] hover:bg-[#F5D06B]"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setElapsed(0);
                  setIsPlaying(true);
                  cinematicScore.start();
                }}
                className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-[#FAF7F0] hover:border-[#E8B85D]/40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restart
              </button>

              <button
                type="button"
                onClick={toggleMute}
                className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-[#FAF7F0] hover:border-[#E8B85D]/40"
              >
                {isMuted ? <VolumeX className="h-3.5 w-3.5 text-rose-300" /> : <Volume2 className="h-3.5 w-3.5 text-[#E8B85D]" />}
                <span>{isMuted ? 'Unmute Score' : 'Score On'}</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {FILM_ACTS.map((act) => {
                const active = currentAct.id === act.id;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => setElapsed(act.start)}
                    className={`rounded-md px-2 py-1 font-mono text-[10px] transition ${
                      active
                        ? 'bg-[#E8B85D]/20 text-[#F5D06B] ring-1 ring-[#E8B85D]/50'
                        : 'bg-white/5 text-[#A39F96] hover:text-[#FAF7F0]'
                    }`}
                  >
                    {act.id.toUpperCase()}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="h-0.5 w-full overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-gradient-to-r from-[#E8B85D] to-[#E86A42]" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default CosmosFilmTheater;
