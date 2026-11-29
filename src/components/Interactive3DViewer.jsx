import React, { Component, Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { ViewerControls } from './ViewerControls';
import { ObjectInformation } from './ObjectInformation';
import { LoadingExperience } from './LoadingExperience';
import { CinematicTransition } from './CinematicTransition';
import { usePerformanceProfile } from '../hooks/usePerformanceProfile';

const CinematicPostProcessing = lazy(() =>
  import('./CinematicPostProcessing').then((m) => ({ default: m.CinematicPostProcessing }))
);

const PlanetViewer = lazy(() => import('./PlanetViewer'));
const BlackHoleViewer = lazy(() => import('./BlackHoleViewer'));
const NebulaViewer = lazy(() => import('./NebulaViewer'));
const NeutronStarViewer = lazy(() => import('./NeutronStarViewer'));
const AsteroidViewer = lazy(() => import('../scenes/AsteroidScene/AsteroidViewer'));
const AsteroidBeltScene = lazy(() => import('../scenes/AsteroidScene/AsteroidBeltScene'));
const GalaxyViewer = lazy(() => import('../scenes/GalaxyScene/GalaxyViewer'));
const SpacecraftViewer = lazy(() => import('./SpacecraftViewer'));

class ViewerErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || '3D Viewer WebGL error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full flex-col items-center justify-center bg-[#050507] p-6 text-center">
          <p className="font-display text-base font-semibold text-[#E86A42]">
            3D Renderer Unavailable
          </p>
          <p className="mt-2 max-w-md text-xs text-[#A39F96]">{this.state.message}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

function getInitialCameraForObject(object) {
  if (!object) return [0, 2, 10];
  if (object.id === 'solar-system-overview') return [0, 12, 34];
  if (object.category === 'blackhole') return [0, 1.6, 13.8];
  if (object.category === 'nebula') return [0, 1.4, 13.8];
  if (object.category === 'neutron') return [3.4, 1.4, 6.2];
  if (object.category === 'galaxy') return [0, 22.5, 11.5];
  if (object.category === 'asteroid-belt') return [20.5, 3.2, 6.0];
  if (object.category === 'asteroid') return [0.4, 1.35, 4.9];
  if (object.category === 'spacecraft') return [0, 2.4, 6.2];
  if (object.id === 'saturn' || object.id === 'uranus') return [0, 2.5, 9.2];
  return [0, 1.35, 6.2];
}

function ViewerCameraResetRig({ object, resetSignal }) {
  const { camera } = useThree();
  const prevResetRef = useRef(resetSignal);

  useEffect(() => {
    if (prevResetRef.current !== resetSignal) {
      prevResetRef.current = resetSignal;
      const pos = getInitialCameraForObject(object);
      gsap.killTweensOf(camera.position);
      gsap.to(camera.position, {
        x: pos[0],
        y: pos[1],
        z: pos[2],
        duration: 0.9,
        ease: 'power3.inOut',
        onUpdate: () => camera.lookAt(0, 0, 0),
      });
    }
  }, [resetSignal, object, camera]);

  return null;
}

export function Interactive3DViewer({
  object,
  isOpen,
  onClose,
  onSelectObject,
  bookmarks = [],
  onToggleBookmark,
  issTelemetry,
}) {
  const containerRef = useRef(null);
  const [cameraMode, setCameraMode] = useState('overview');
  const [galaxyView, setGalaxyView] = useState('overview');
  const [isPaused, setIsPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showLabels, setShowLabels] = useState(true);
  const [showOrbits, setShowOrbits] = useState(true);
  const [infoOpen, setInfoOpen] = useState(true);
  const [activeHotspot, setActiveHotspot] = useState(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [quality, setQuality] = useState('auto');

  const perf = usePerformanceProfile(quality);

  const [dopplerStrength, setDopplerStrength] = useState(1.0);
  const [nebulaDensity, setNebulaDensity] = useState(1.0);
  const [pulsarTiltDeg, setPulsarTiltDeg] = useState(28);
  const [showPulsarFields, setShowPulsarFields] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setCameraMode('overview');
      setGalaxyView('overview');
      setActiveHotspot(null);
      setIsPaused(false);
      setInfoOpen(typeof window !== 'undefined' ? window.innerWidth >= 1024 : true);
    }
  }, [isOpen, object?.id]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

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

  const renderSpecializedViewer = () => {
    if (!object) return null;
    if (object.category === 'blackhole') {
      return (
        <BlackHoleViewer
          object={object}
          cameraMode={cameraMode}
          speedMultiplier={speed}
          isPaused={isPaused}
          showLabels={showLabels}
          dopplerStrength={dopplerStrength}
        />
      );
    }
    if (object.category === 'nebula') {
      return (
        <NebulaViewer
          object={object}
          cameraMode={cameraMode}
          speedMultiplier={speed}
          isPaused={isPaused}
          showLabels={showLabels}
          densityScale={nebulaDensity}
        />
      );
    }
    if (object.category === 'neutron') {
      return (
        <NeutronStarViewer
          object={object}
          cameraMode={cameraMode}
          speedMultiplier={speed}
          isPaused={isPaused}
          showLabels={showLabels}
          magneticTiltDeg={pulsarTiltDeg}
          showFieldLines={showPulsarFields}
        />
      );
    }
    if (object.category === 'asteroid-belt') {
      return (
        <AsteroidBeltScene
          speedMultiplier={speed}
          isPaused={isPaused}
          cinemaTour={cameraMode === 'closeup'}
          showLabels={showLabels}
          onSelectObject={onSelectObject}
        />
      );
    }
    if (object.category === 'asteroid') {
      return (
        <AsteroidViewer
          object={object}
          cameraMode={cameraMode}
          speedMultiplier={speed}
          isPaused={isPaused}
          showLabels={showLabels}
          onSelectHotspot={(spot) => {
            setActiveHotspot(spot);
            setInfoOpen(true);
          }}
        />
      );
    }
    if (object.category === 'galaxy') {
      return (
        <GalaxyViewer
          object={object}
          cameraMode={cameraMode === 'closeup' ? 'closeup' : galaxyView}
          speedMultiplier={speed}
          isPaused={isPaused}
          cinemaTour={false}
          showLabels={showLabels}
          onSelectObject={onSelectObject}
        />
      );
    }
    if (object.category === 'spacecraft') {
      return (
        <SpacecraftViewer
          object={object}
          cameraMode={cameraMode}
          speedMultiplier={speed}
          isPaused={isPaused}
          showLabels={showLabels}
          issTelemetry={issTelemetry}
          onSelectObject={onSelectObject}
        />
      );
    }
    return (
      <PlanetViewer
        object={object}
        cameraMode={cameraMode}
        speedMultiplier={speed}
        isPaused={isPaused}
        showLabels={showLabels}
        showOrbits={showOrbits}
        onSelectObject={onSelectObject}
        onSelectHotspot={(spot) => {
          setActiveHotspot(spot);
          setInfoOpen(true);
        }}
        resetSignal={resetSignal}
      />
    );
  };

  const extraControls =
    object?.category === 'galaxy' ? (
      <div className="flex items-center gap-1 border-l border-[#FAF7F0]/10 pl-2">
        {[
          ['overview', 'Wide Disk'],
          ['closeup', 'Core Bulge'],
          ['arms', 'Spiral Arms'],
          ['edge', 'Edge-On'],
        ].map(([viewId, viewLabel]) => (
          <button
            key={viewId}
            type="button"
            onClick={() => {
              setCameraMode(viewId === 'closeup' ? 'closeup' : 'overview');
              setGalaxyView(viewId);
            }}
            className={`rounded-full px-2 py-0.5 text-[10px] transition ${
              (cameraMode === 'closeup' ? 'closeup' : galaxyView) === viewId
                ? 'bg-[#E8B85D] font-semibold text-[#050507]'
                : 'bg-[#151720] text-[#A39F96] hover:text-[#FAF7F0]'
            }`}
          >
            {viewLabel}
          </button>
        ))}
      </div>
    ) : object?.category === 'blackhole' ? (
      <label className="flex items-center gap-1.5 border-l border-[#FAF7F0]/10 pl-2 text-[10px] text-[#E8B85D]">
        <span>Doppler</span>
        <input
          type="range"
          min="0"
          max="1.5"
          step="0.1"
          value={dopplerStrength}
          onChange={(e) => setDopplerStrength(Number(e.target.value))}
          className="w-14 accent-[#E8B85D]"
        />
      </label>
    ) : object?.category === 'nebula' ? (
      <label className="flex items-center gap-1.5 border-l border-[#FAF7F0]/10 pl-2 text-[10px] text-[#E86A42]">
        <span>Gas Density</span>
        <input
          type="range"
          min="0.5"
          max="1.6"
          step="0.1"
          value={nebulaDensity}
          onChange={(e) => setNebulaDensity(Number(e.target.value))}
          className="w-14 accent-[#E86A42]"
        />
      </label>
    ) : object?.category === 'neutron' ? (
      <>
        <button
          type="button"
          onClick={() => setShowPulsarFields((v) => !v)}
          className={`rounded-full border px-2.5 py-1 text-[10px] ${
            showPulsarFields
              ? 'border-[#E8B85D]/50 bg-[#151720] text-[#E8B85D]'
              : 'border-[#FAF7F0]/10 text-[#A39F96]'
          }`}
        >
          Field Lines
        </button>
        <label className="flex items-center gap-1.5 text-[10px] text-[#E8B85D]">
          <span>Tilt {pulsarTiltDeg}°</span>
          <input
            type="range"
            min="5"
            max="45"
            step="1"
            value={pulsarTiltDeg}
            onChange={(e) => setPulsarTiltDeg(Number(e.target.value))}
            className="w-12 accent-[#E8B85D]"
          />
        </label>
      </>
    ) : null;

  const initialCamPos = getInitialCameraForObject(object);

  const usePureBlackStage = object?.category === 'blackhole' || object?.category === 'galaxy';

  return (
    <CinematicTransition isOpen={Boolean(isOpen && object)}>
      <div
        ref={containerRef}
        className={`relative h-full w-full overflow-hidden ${usePureBlackStage ? 'bg-[#000000]' : 'bg-[#050507]'}`}
      >
        <ViewerErrorBoundary>
          <Canvas
            key={object?.id || 'viewer'}
            shadows={perf.tier === 'high' ? 'soft' : false}
            camera={{ position: initialCamPos, fov: 46 }}
            dpr={[1, perf.maxDpr]}
            gl={{
              antialias: perf.tier !== 'eco',
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.12,
            }}
          >
            <ViewerCameraResetRig object={object} resetSignal={resetSignal} />

            <Environment resolution={128}>
              <Lightformer intensity={1.85} color="#fff7ed" position={[15, 6, 10]} scale={[12, 12, 1]} />
              <Lightformer intensity={0.45} color="#E8B85D" position={[-12, -5, -8]} scale={[18, 18, 1]} />
              <Lightformer intensity={0.32} color="#E86A42" position={[0, 14, -10]} scale={[16, 10, 1]} />
            </Environment>

            <Suspense fallback={null}>
              {renderSpecializedViewer()}
            </Suspense>

            {perf.enablePostProcessing && (
              <Suspense fallback={null}>
                <CinematicPostProcessing
                  quality={perf.tier}
                  enabled={perf.enablePostProcessing}
                />
              </Suspense>
            )}
          </Canvas>
          <LoadingExperience inline objectName={object?.name} />
        </ViewerErrorBoundary>

        <ViewerControls
          object={object}
          cameraMode={cameraMode}
          onChangeCameraMode={setCameraMode}
          isPaused={isPaused}
          onTogglePause={() => setIsPaused((p) => !p)}
          speed={speed}
          onChangeSpeed={setSpeed}
          showLabels={showLabels}
          onToggleLabels={() => setShowLabels((l) => !l)}
          showOrbits={object?.category === 'planet' || object?.id === 'solar-system-overview' ? showOrbits : null}
          onToggleOrbits={() => setShowOrbits((o) => !o)}
          infoOpen={infoOpen}
          onToggleInfo={() => setInfoOpen((v) => !v)}
          quality={quality}
          onChangeQuality={setQuality}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onResetCamera={() => {
            setCameraMode('overview');
            setGalaxyView('overview');
            setResetSignal((n) => n + 1);
          }}
          onClose={onClose}
          extraControls={extraControls}
        />

        {infoOpen && (
          <div className="absolute bottom-24 right-4 top-24 z-30 w-[345px] max-w-[calc(100vw-32px)]">
            <ObjectInformation
              object={object}
              isBookmarked={Boolean(object && bookmarks.includes(object.id))}
              onToggleBookmark={onToggleBookmark}
              onClose={() => setInfoOpen(false)}
              activeHotspot={activeHotspot}
              onClearHotspot={() => setActiveHotspot(null)}
            />
          </div>
        )}
      </div>
    </CinematicTransition>
  );
}

export default Interactive3DViewer;
