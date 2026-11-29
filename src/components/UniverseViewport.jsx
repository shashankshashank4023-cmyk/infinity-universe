import React, { Component, Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import {
  Camera,
  Eye,
  EyeOff,
  Film,
  Info,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Tag,
} from 'lucide-react';
import {
  EXOTIC_OBJECTS,
  GALAXIES_AND_NEBULAE,
  MOONS_CATALOG,
  PLANETS,
  SPACECRAFT_CATALOG,
  STARS_CATALOG,
} from '../data/cosmosCatalog';
import { ObjectInformationPanel } from './ObjectInformationPanel';
import { CinematicPostProcessing } from './CinematicPostProcessing';
import cinematicScore from '../utils/cinematicAudio';

const SolarSystemScene = lazy(() => import('./SolarSystemScene'));
const PlanetStudioScene = lazy(() => import('./PlanetStudioScene'));
const MoonsSystemScene = lazy(() => import('./MoonsSystemScene'));
const StarField = lazy(() => import('./StarField'));
const BlackHoleScene = lazy(() => import('./BlackHoleScene'));
const NeutronStarScene = lazy(() => import('./NeutronStarScene'));
const NebulaScene = lazy(() => import('./NebulaScene'));
const GalaxyExplorer = lazy(() => import('./GalaxyExplorer'));
const SatelliteTracker = lazy(() => import('./SatelliteTracker'));

class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'WebGL rendering error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full min-h-[420px] flex-col items-center justify-center bg-[#050507] p-6 text-center">
          <p className="font-display text-base font-semibold text-[#E8B85D]">
            INFINITY UNIVERSE WebGL Context Unavailable
          </p>
          <p className="mt-2 max-w-md text-xs text-[#A39F96]">{this.state.message}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

class PostProcessingSafeBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

const MODE_CAMERA_PRESETS = {
  'solar-system': [0, 12, 34],
  'planet-studio': [0, 1.3, 6.4],
  moons: [0, 4.2, 10.5],
  'black-hole': [0, 2.6, 13.5],
  nebulae: [0, 1.4, 13.8],
  'neutron-star': [3.4, 1.4, 6.2],
  galaxies: [0, 11.5, 21],
  stars: [0, 3, 24],
  satellites: [0, 2.4, 6.2],
};

function PersistentCameraRig({ activeMode, resetSignal, studioPlanetId }) {
  const { camera } = useThree();
  const prevModeRef = useRef(activeMode);
  const prevResetRef = useRef(resetSignal);
  const prevPlanetRef = useRef(studioPlanetId);

  useEffect(() => {
    if (
      prevModeRef.current !== activeMode ||
      prevResetRef.current !== resetSignal ||
      (activeMode === 'planet-studio' && prevPlanetRef.current !== studioPlanetId)
    ) {
      prevModeRef.current = activeMode;
      prevResetRef.current = resetSignal;
      prevPlanetRef.current = studioPlanetId;
      let preset = MODE_CAMERA_PRESETS[activeMode] || [0, 12, 34];
      if (activeMode === 'planet-studio' && (studioPlanetId === 'saturn' || studioPlanetId === 'uranus')) {
        preset = [0, 2.5, 9.2];
      }
      gsap.killTweensOf(camera.position);
      gsap.to(camera.position, {
        x: preset[0],
        y: preset[1],
        z: preset[2],
        duration: 1.15,
        ease: 'power3.inOut',
        onUpdate: () => {
          camera.lookAt(0, 0, 0);
        },
      });
    }
  }, [activeMode, resetSignal, studioPlanetId, camera]);

  return null;
}

const MODE_META = {
  'black-hole': {
    title: 'Black Holes',
    eduTip: 'Geodesic raymarching bends background starlight & wraps the Doppler-beamed accretion disk over a true black horizon shadow.',
  },
  nebulae: {
    title: 'Nebulae',
    eduTip: '3D volumetric density fields sculpt Orion M42 caverns, Eagle M16 molecular pillars & Carina emission ridges.',
  },
  'neutron-star': {
    title: 'Neutron Stars',
    eduTip: 'Adjust magnetic dipole tilt, flux strength & rotation rate to watch twin pulsar beams sweep through surrounding dust.',
  },
  galaxies: {
    title: 'Galaxies',
    eduTip: 'Explore Milky Way, Andromeda, Messier 87 & Large Magellanic Cloud rendered across 90,000 shader stars.',
  },
  'solar-system': {
    title: 'Solar System',
    eduTip: 'Click any planet to lock smooth orbital tracking, or enter Close-Up Studio for 2K planetary relief inspection.',
  },
  'planet-studio': {
    title: 'Planet Studio',
    eduTip: 'Close-range PBR & Rayleigh atmospheric inspection across all planets + Moon craters.',
  },
  moons: {
    title: 'Earth & Moon',
    eduTip: 'Drag the Lunar Phase slider to observe Sun–Moon–Earth terminator illumination across Apollo terrain relief.',
  },
  satellites: {
    title: 'Satellites',
    eduTip: 'Real-time 3D ISS ground sub-point paired with Hubble, James Webb (JWST), GPS & GOES orbits.',
  },
  stars: {
    title: 'Deep Stars',
    eduTip: 'Compare Sirius A/B binary orbit, Pleiades M45 open cluster, Betelgeuse supergiant & Cassiopeia A remnant.',
  },
};

const MOON_PHASE_NAMES = [
  'New Moon',
  'Waxing Crescent',
  'First Quarter',
  'Waxing Gibbous',
  'Full Moon',
  'Waning Gibbous',
  'Last Quarter',
  'Waning Crescent',
];

export function UniverseViewport({
  activeMode,
  onSelectMode,
  selectedObject,
  onSelectObject,
  bookmarks,
  onToggleBookmark,
  educationalMode,
  issTelemetry,
  cinemaTourSignal = 0,
}) {
  const containerRef = useRef(null);
  const [speed, setSpeed] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [cinemaTour, setCinemaTour] = useState(false);
  const [showOrbits, setShowOrbits] = useState(true);
  const [showAsteroids, setShowAsteroids] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showConstellations, setShowConstellations] = useState(true);
  const [infoOpen, setInfoOpen] = useState(false);

  // Scene-specific controls
  const [activeGalaxyId, setActiveGalaxyId] = useState('milky-way');
  const [activeNebulaId, setActiveNebulaId] = useState('orion-nebula');
  const [nebulaDensity, setNebulaDensity] = useState(1.0);
  const [activeBlackHoleId, setActiveBlackHoleId] = useState('sagittarius-a');
  const [blackHoleShot, setBlackHoleShot] = useState('wide');
  const [dopplerStrength, setDopplerStrength] = useState(1.0);
  const [pulsarTiltDeg, setPulsarTiltDeg] = useState(28);
  const [pulsarMagStrength, setPulsarMagStrength] = useState(1.0);
  const [showPulsarFields, setShowPulsarFields] = useState(true);
  const [pulsarShot, setPulsarShot] = useState('closeup');

  const [studioPlanetId, setStudioPlanetId] = useState('earth');
  const [moonPhaseDeg, setMoonPhaseDeg] = useState(90);
  const [resetSignal, setResetSignal] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [quality, setQuality] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'eco' : 'high'
  );

  useEffect(() => {
    if (cinemaTourSignal > 0) {
      setCinemaTour(true);
      setIsPaused(false);
    }
  }, [cinemaTourSignal]);

  useEffect(() => {
    if (selectedObject) {
      if (selectedObject.category === 'galaxy') {
        setActiveGalaxyId(selectedObject.id);
      }
      if (selectedObject.category === 'nebula') {
        setActiveNebulaId(selectedObject.id);
      }
      if (selectedObject.category === 'blackhole') {
        setActiveBlackHoleId(selectedObject.id);
      }
      if (PLANETS.some((p) => p.id === selectedObject.id)) {
        setStudioPlanetId(selectedObject.id);
      }
    }
  }, [selectedObject]);

  const TOUR_CHAPTERS = useMemo(
    () => ['black-hole', 'nebulae', 'neutron-star', 'galaxies', 'solar-system', 'planet-studio', 'moons', 'satellites'],
    []
  );
  useEffect(() => {
    if (!cinemaTour) return undefined;
    const timer = setInterval(() => {
      const idx = TOUR_CHAPTERS.indexOf(activeMode);
      const next = TOUR_CHAPTERS[(idx + 1) % TOUR_CHAPTERS.length];
      onSelectMode(next);
    }, 9500);
    return () => clearInterval(timer);
  }, [cinemaTour, activeMode, onSelectMode, TOUR_CHAPTERS]);

  const meta = MODE_META[activeMode] || MODE_META['solar-system'];

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  const phaseIndex = Math.round(((moonPhaseDeg % 360) / 360) * 8) % 8;

  const quickChips = useMemo(() => {
    if (activeMode === 'solar-system' || activeMode === 'planet-studio') return PLANETS;
    if (activeMode === 'moons') return MOONS_CATALOG;
    if (activeMode === 'stars') return STARS_CATALOG;
    if (activeMode === 'black-hole') return EXOTIC_OBJECTS.filter((e) => e.category === 'blackhole');
    if (activeMode === 'neutron-star') return EXOTIC_OBJECTS.filter((e) => e.id === 'crab-pulsar');
    if (activeMode === 'nebulae') return GALAXIES_AND_NEBULAE.filter((g) => g.category === 'nebula');
    if (activeMode === 'galaxies') return GALAXIES_AND_NEBULAE.filter((g) => g.category === 'galaxy');
    if (activeMode === 'satellites') return SPACECRAFT_CATALOG;
    return [];
  }, [activeMode]);

  const activeStudioPlanet = useMemo(
    () => PLANETS.find((p) => p.id === studioPlanetId) || PLANETS[3],
    [studioPlanetId]
  );

  const dprSetting = quality === 'high' ? [1, 2.25] : quality === 'balanced' ? [1, 1.5] : [1, 1];
  const starCountSetting = quality === 'high' ? 14000 : quality === 'balanced' ? 8500 : 4000;

  const handleObjectPick = (obj) => {
    if (!obj) return;
    onSelectObject(obj);
    setInfoOpen(true);
  };

  return (
    <section
      id="observatory-stage"
      ref={containerRef}
      className="relative h-[calc(100vh-61px)] min-h-[640px] w-full overflow-hidden bg-[#02030A]"
    >
      <SceneErrorBoundary>
        <Suspense
          fallback={
            <div className="flex h-full items-center justify-center font-orbitron text-xs tracking-[0.24em] text-[#35E6FF]">
              LOADING 3D OBSERVATORY...
            </div>
          }
        >
          <Canvas
            shadows="soft"
            camera={{ position: [0, 12, 34], fov: 46 }}
            dpr={dprSetting}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.12,
            }}
          >
            <PersistentCameraRig
              activeMode={activeMode}
              resetSignal={resetSignal}
              studioPlanetId={studioPlanetId}
            />

            <Environment resolution={128}>
              <Lightformer intensity={1.8} color="#fff7ed" position={[15, 6, 10]} scale={[12, 12, 1]} />
              <Lightformer intensity={0.45} color="#35E6FF" position={[-12, -5, -8]} scale={[18, 18, 1]} />
              <Lightformer intensity={0.3} color="#925CFF" position={[0, 14, -10]} scale={[16, 10, 1]} />
            </Environment>

            {activeMode === 'planet-studio' && (
              <PlanetStudioScene
                planetId={studioPlanetId}
                speedMultiplier={speed}
                isPaused={isPaused}
                cinemaTour={cinemaTour}
                onSelectObject={handleObjectPick}
              />
            )}
            {activeMode === 'solar-system' && (
              <SolarSystemScene
                selectedObject={cinemaTour ? null : selectedObject}
                onSelectObject={(obj) => {
                  setCinemaTour(false);
                  cinematicScore.playInteractionChime(880);
                  handleObjectPick(obj);
                }}
                speedMultiplier={speed}
                isPaused={isPaused}
                showOrbits={showOrbits}
                showAsteroids={showAsteroids}
                showLabels={showLabels}
                resetSignal={resetSignal}
                cinemaTour={cinemaTour}
              />
            )}
            {activeMode === 'moons' && (
              <MoonsSystemScene
                onSelectObject={handleObjectPick}
                speedMultiplier={isPaused ? 0 : speed}
                showOrbits={showOrbits}
                moonPhaseDeg={moonPhaseDeg}
                cinemaTour={cinemaTour}
              />
            )}
            {activeMode === 'stars' && (
              <>
                <color attach="background" args={['#02030A']} />
                <ambientLight intensity={0.35} />
                <StarField
                  count={starCountSetting}
                  showConstellations={showConstellations}
                  interactiveStars
                  showLabels={showLabels}
                  onSelectObject={handleObjectPick}
                />
                <OrbitControls enableDamping dampingFactor={0.07} minDistance={6} maxDistance={65} />
              </>
            )}
            {activeMode === 'black-hole' && (
              <BlackHoleScene
                activeBlackHoleId={activeBlackHoleId}
                onSelectObject={handleObjectPick}
                speedMultiplier={isPaused ? 0 : speed}
                cinemaTour={cinemaTour}
                showLabels={showLabels}
                cameraShot={blackHoleShot}
                dopplerStrength={dopplerStrength}
              />
            )}
            {activeMode === 'neutron-star' && (
              <NeutronStarScene
                onSelectObject={handleObjectPick}
                speedMultiplier={isPaused ? 0 : speed}
                cinemaTour={cinemaTour}
                showLabels={showLabels}
                magneticTiltDeg={pulsarTiltDeg}
                showFieldLines={showPulsarFields}
                magneticStrength={pulsarMagStrength}
                cameraShot={pulsarShot}
              />
            )}
            {activeMode === 'nebulae' && (
              <NebulaScene
                activeNebulaId={activeNebulaId}
                onSelectObject={handleObjectPick}
                speedMultiplier={isPaused ? 0 : speed}
                cinemaTour={cinemaTour}
                showLabels={showLabels}
                densityScale={nebulaDensity}
              />
            )}
            {activeMode === 'galaxies' && (
              <GalaxyExplorer
                activeItemId={activeGalaxyId}
                onSelectObject={handleObjectPick}
                speedMultiplier={isPaused ? 0 : speed}
                cinemaTour={cinemaTour}
                showLabels={showLabels}
              />
            )}
            {activeMode === 'satellites' && (
              <SatelliteTracker
                selectedObject={selectedObject}
                onSelectObject={handleObjectPick}
                speedMultiplier={isPaused ? 0 : speed}
                issTelemetry={issTelemetry}
                cinemaTour={cinemaTour}
                showLabels={showLabels}
              />
            )}

            <PostProcessingSafeBoundary>
              <CinematicPostProcessing quality={quality} enabled={quality !== 'eco'} />
            </PostProcessingSafeBoundary>
          </Canvas>
        </Suspense>
      </SceneErrorBoundary>

      {/* Top Floating Scientific HUD Bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-2 p-3 sm:p-4">
        <div className="av-hud pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-full px-3.5 py-1.5">
          <span className="mr-1 font-orbitron text-[11px] font-bold uppercase tracking-wider text-[#35E6FF]">
            {meta.title}
          </span>

          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            className="flex items-center gap-1 rounded-full bg-[#101C35]/80 px-2.5 py-1 text-[11px] font-medium text-[#F4F7FF] hover:bg-[#3B82F6]/30"
          >
            {isPaused ? <Play className="h-3 w-3 text-[#35E6FF]" /> : <Pause className="h-3 w-3 text-[#35E6FF]" />}
            <span>{isPaused ? 'Play' : 'Pause'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCinemaTour((c) => !c);
              if (!cinemaTour) onSelectObject(null);
            }}
            className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
              cinemaTour
                ? 'border-[#925CFF]/70 bg-[#925CFF]/30 text-[#F4F7FF]'
                : 'border-[#F4F7FF]/10 text-[#F4F7FF]/65 hover:border-[#925CFF]/50 hover:text-[#F4F7FF]'
            }`}
          >
            <Film className="h-3 w-3 text-[#925CFF]" />
            <span>Fly-Through</span>
          </button>

          <label className="hidden items-center gap-1.5 px-1 text-[11px] text-[#F4F7FF]/70 sm:flex">
            <span className="font-mono">{speed.toFixed(1)}×</span>
            <input
              type="range"
              min="0.2"
              max="4"
              step="0.2"
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-14 accent-[#35E6FF]"
            />
          </label>

          <button
            type="button"
            onClick={() => setShowLabels((l) => !l)}
            className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] transition ${
              showLabels
                ? 'border-[#35E6FF]/45 bg-[#101C35]/80 text-[#F4F7FF]'
                : 'border-[#F4F7FF]/10 text-[#F4F7FF]/60 hover:text-[#F4F7FF]'
            }`}
          >
            <Tag className="h-3 w-3" />
            <span className="hidden md:inline">Labels</span>
          </button>

          {/* Black Hole Controls */}
          {activeMode === 'black-hole' && (
            <>
              <div className="hidden items-center gap-1 border-l border-[#F4F7FF]/10 pl-2 lg:flex">
                <Camera className="h-3 w-3 text-[#FFB65C]" />
                {[
                  ['wide', 'Wide'],
                  ['closeup', 'Close'],
                  ['lensing', 'Edge Lensing'],
                  ['polar', 'Polar Jet'],
                ].map(([shotId, shotLabel]) => (
                  <button
                    key={shotId}
                    type="button"
                    onClick={() => {
                      setCinemaTour(false);
                      setBlackHoleShot(shotId);
                    }}
                    className={`rounded-full px-2 py-0.5 text-[10px] transition ${
                      blackHoleShot === shotId
                        ? 'bg-[#FFB65C] font-semibold text-[#02030A]'
                        : 'bg-[#101C35]/60 text-[#F4F7FF]/70 hover:text-[#F4F7FF]'
                    }`}
                  >
                    {shotLabel}
                  </button>
                ))}
              </div>
              <label className="hidden items-center gap-1.5 border-l border-[#F4F7FF]/10 pl-2 text-[10px] text-[#FFB65C] md:flex">
                <span>Doppler</span>
                <input
                  type="range"
                  min="0"
                  max="1.5"
                  step="0.1"
                  value={dopplerStrength}
                  onChange={(e) => setDopplerStrength(Number(e.target.value))}
                  className="w-12 accent-[#FFB65C]"
                />
              </label>
            </>
          )}

          {/* Nebulae Controls */}
          {activeMode === 'nebulae' && (
            <label className="hidden items-center gap-1.5 border-l border-[#F4F7FF]/10 pl-2 text-[10px] text-[#E05BFF] sm:flex">
              <span>Gas Density</span>
              <input
                type="range"
                min="0.5"
                max="1.6"
                step="0.1"
                value={nebulaDensity}
                onChange={(e) => setNebulaDensity(Number(e.target.value))}
                className="w-14 accent-[#E05BFF]"
              />
            </label>
          )}

          {/* Neutron Star Controls */}
          {activeMode === 'neutron-star' && (
            <>
              <button
                type="button"
                onClick={() => setShowPulsarFields((v) => !v)}
                className={`rounded-full border px-2.5 py-1 text-[10px] transition ${
                  showPulsarFields
                    ? 'border-[#35E6FF]/50 bg-[#101C35]/85 text-[#35E6FF]'
                    : 'border-[#F4F7FF]/10 text-[#F4F7FF]/60'
                }`}
              >
                Field Lines
              </button>
              <label className="hidden items-center gap-1.5 border-l border-[#F4F7FF]/10 pl-2 text-[10px] text-[#35E6FF] sm:flex">
                <span>Tilt {pulsarTiltDeg}°</span>
                <input
                  type="range"
                  min="5"
                  max="45"
                  step="1"
                  value={pulsarTiltDeg}
                  onChange={(e) => setPulsarTiltDeg(Number(e.target.value))}
                  className="w-12 accent-[#35E6FF]"
                />
              </label>
              <label className="hidden items-center gap-1.5 text-[10px] text-[#925CFF] md:flex">
                <span>Flux</span>
                <input
                  type="range"
                  min="0.4"
                  max="1.5"
                  step="0.1"
                  value={pulsarMagStrength}
                  onChange={(e) => setPulsarMagStrength(Number(e.target.value))}
                  className="w-12 accent-[#925CFF]"
                />
              </label>
              <div className="hidden items-center gap-1 border-l border-[#F4F7FF]/10 pl-2 lg:flex">
                {[
                  ['closeup', 'Close-Up'],
                  ['wide', 'Wide'],
                ].map(([sId, sLabel]) => (
                  <button
                    key={sId}
                    type="button"
                    onClick={() => {
                      setCinemaTour(false);
                      setPulsarShot(sId);
                    }}
                    className={`rounded-full px-2 py-0.5 text-[10px] ${
                      pulsarShot === sId
                        ? 'bg-[#35E6FF] font-semibold text-[#02030A]'
                        : 'bg-[#101C35]/60 text-[#F4F7FF]/70'
                    }`}
                  >
                    {sLabel}
                  </button>
                ))}
              </div>
            </>
          )}

          {(activeMode === 'solar-system' || activeMode === 'moons') && (
            <button
              type="button"
              onClick={() => setShowOrbits((o) => !o)}
              className="flex items-center gap-1 rounded-full border border-[#F4F7FF]/10 px-2.5 py-1 text-[11px] text-[#F4F7FF]/80 hover:border-[#35E6FF]/45"
            >
              {showOrbits ? <Eye className="h-3 w-3 text-[#35E6FF]" /> : <EyeOff className="h-3 w-3" />}
              <span className="hidden md:inline">Orbits</span>
            </button>
          )}

          {activeMode === 'solar-system' && (
            <button
              type="button"
              onClick={() => setShowAsteroids((a) => !a)}
              className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                showAsteroids
                  ? 'border-[#35E6FF]/45 bg-[#101C35]/80 text-[#F4F7FF]'
                  : 'border-[#F4F7FF]/10 text-[#F4F7FF]/60'
              }`}
            >
              Belt
            </button>
          )}

          {activeMode === 'stars' && (
            <button
              type="button"
              onClick={() => setShowConstellations((c) => !c)}
              className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                showConstellations
                  ? 'border-[#35E6FF]/45 bg-[#101C35]/80 text-[#F4F7FF]'
                  : 'border-[#F4F7FF]/10 text-[#F4F7FF]/60'
              }`}
            >
              Constellations
            </button>
          )}

          {activeMode === 'moons' && (
            <label className="flex items-center gap-1.5 text-[11px] text-[#FFB65C]">
              <span>{MOON_PHASE_NAMES[phaseIndex]}</span>
              <input
                type="range"
                min="0"
                max="360"
                step="15"
                value={moonPhaseDeg}
                onChange={(e) => setMoonPhaseDeg(Number(e.target.value))}
                className="w-16 accent-[#FFB65C]"
              />
            </label>
          )}

          <select
            aria-label="Render Quality"
            value={quality}
            onChange={(e) => setQuality(e.target.value)}
            className="rounded-full border border-[#F4F7FF]/10 bg-[#080D18] px-2.5 py-1 font-mono text-[10px] text-[#F4F7FF]/85 focus:outline-none"
          >
            <option value="high">Ultra Bloom</option>
            <option value="balanced">Balanced</option>
            <option value="eco">Mobile Eco</option>
          </select>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          {activeMode === 'solar-system' && selectedObject && PLANETS.some((p) => p.id === selectedObject.id) && (
            <button
              type="button"
              onClick={() => {
                setStudioPlanetId(selectedObject.id);
                onSelectMode('planet-studio');
              }}
              className="rounded-full border border-[#35E6FF]/45 bg-[#101C35]/85 px-3 py-1.5 text-[11px] font-semibold text-[#F4F7FF] backdrop-blur-md hover:border-[#35E6FF]"
            >
              Close-Up View
            </button>
          )}

          <button
            type="button"
            onClick={() => setInfoOpen((v) => !v)}
            className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-medium backdrop-blur-md transition ${
              infoOpen
                ? 'border-[#35E6FF]/65 bg-[#101C35]/90 text-[#F4F7FF]'
                : 'border-[#F4F7FF]/12 bg-[#080D18]/80 text-[#F4F7FF]/85 hover:border-[#35E6FF]/50'
            }`}
          >
            <Info className="h-3.5 w-3.5 text-[#35E6FF]" />
            <span>Data</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCinemaTour(false);
              onSelectObject(null);
              setResetSignal((n) => n + 1);
            }}
            className="rounded-full border border-[#F4F7FF]/12 bg-[#080D18]/80 p-2 text-[#F4F7FF] backdrop-blur-md hover:border-[#35E6FF]/50"
            title="Reset Camera"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#35E6FF]" />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="rounded-full border border-[#F4F7FF]/12 bg-[#080D18]/80 p-2 text-[#F4F7FF] backdrop-blur-md hover:border-[#35E6FF]/50"
            aria-label="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Minimal Planet Studio Spec Callout */}
      {activeMode === 'planet-studio' && (
        <div className="pointer-events-none absolute left-4 top-20 z-20 hidden max-w-[220px] space-y-2 sm:block">
          <div className="font-orbitron text-[11px] font-bold uppercase tracking-[0.24em] text-[#35E6FF]">
            {activeStudioPlanet.name}
          </div>
          {[
            ['ORBITAL PERIOD', activeStudioPlanet.facts.orbitalPeriod],
            ['DIAMETER', activeStudioPlanet.facts.diameterKm],
            ['GRAVITY', activeStudioPlanet.facts.gravity],
            ['KNOWN MOONS', activeStudioPlanet.facts.knownMoons],
          ].map(([k, v]) => (
            <div
              key={k}
              className="border-l border-[#35E6FF]/55 bg-[#080D18]/55 py-1 pl-2.5 pr-2 backdrop-blur-md"
            >
              <div className="font-mono text-[9px] text-[#F4F7FF]/50">{k}</div>
              <div className="font-mono text-[11px] font-medium text-[#F4F7FF]">{v}</div>
            </div>
          ))}
        </div>
      )}

      {educationalMode && (
        <div className="pointer-events-none absolute bottom-24 left-4 z-20 hidden max-w-sm rounded-2xl border border-[#925CFF]/40 bg-[#080D18]/85 px-3.5 py-2.5 text-[11px] text-[#F4F7FF]/85 backdrop-blur-md sm:block">
          <Sparkles className="mr-1.5 inline h-3.5 w-3.5 text-[#925CFF]" />
          {meta.eduTip}
        </div>
      )}

      {infoOpen && (
        <div className="absolute bottom-20 right-3 top-16 z-30 w-[340px] max-w-[calc(100vw-24px)]">
          <ObjectInformationPanel
            object={selectedObject}
            isBookmarked={Boolean(selectedObject && bookmarks.includes(selectedObject.id))}
            onToggleBookmark={onToggleBookmark}
            onClose={() => setInfoOpen(false)}
          />
        </div>
      )}

      {/* Floating Bottom Target & Environment Dock */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex flex-col items-center gap-2 px-3">
        {quickChips.length > 0 && (
          <div className="av-hud pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-full px-2.5 py-1">
            {quickChips.map((item) => {
              const selected =
                (activeMode === 'planet-studio' && studioPlanetId === item.id) ||
                (activeMode === 'black-hole' && activeBlackHoleId === item.id) ||
                (activeMode === 'nebulae' && activeNebulaId === item.id) ||
                selectedObject?.id === item.id ||
                (activeMode === 'galaxies' && activeGalaxyId === item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setCinemaTour(false);
                    cinematicScore.playInteractionChime(820);
                    if (activeMode === 'galaxies') setActiveGalaxyId(item.id);
                    if (activeMode === 'nebulae') setActiveNebulaId(item.id);
                    if (activeMode === 'black-hole') setActiveBlackHoleId(item.id);
                    if (activeMode === 'planet-studio') setStudioPlanetId(item.id);
                    onSelectObject(item);
                  }}
                  className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                    selected
                      ? 'border border-[#35E6FF]/55 bg-[#101C35] text-[#35E6FF]'
                      : 'text-[#F4F7FF]/65 hover:bg-white/10 hover:text-[#F4F7FF]'
                  }`}
                >
                  {item.name.split(' (')[0]}
                </button>
              );
            })}
          </div>
        )}

        <div className="av-hud pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-full px-2.5 py-1.5">
          {Object.entries(MODE_META).map(([modeKey, info]) => (
            <button
              key={modeKey}
              type="button"
              onClick={() => {
                cinematicScore.playInteractionChime(700);
                onSelectMode(modeKey);
              }}
              className={`whitespace-nowrap rounded-full px-3 py-1 font-display text-[11px] font-medium transition ${
                activeMode === modeKey
                  ? 'bg-[#F4F7FF] font-semibold text-[#02030A]'
                  : 'text-[#F4F7FF]/65 hover:bg-white/10 hover:text-[#F4F7FF]'
              }`}
            >
              {info.title}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export default UniverseViewport;
