import React, { Suspense, lazy, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { Box, Camera, Maximize2, Orbit } from 'lucide-react';
import { ASTEROID_BELT_OBJECT, ASTEROIDS_CATALOG } from '../data/cosmosCatalog';
import { SpaceGallery } from './SpaceGallery';
import { usePerformanceProfile } from '../hooks/usePerformanceProfile';

const AsteroidViewer = lazy(() => import('../scenes/AsteroidScene/AsteroidViewer'));

// Dedicated Asteroids Page:
// 1. Large Individual 3D Asteroid Preview Stage (switch cleanly between Bennu, Ryugu, Eros, Vesta, Ceres, Apophis)
// 2. Separate Main Asteroid Belt 3D Environment Card
// 3. Individual Click-to-Explore 3D Asteroid Gallery
export function AsteroidsPage({ onOpenViewer }) {
  const [featuredId, setFeaturedId] = useState('bennu');
  const [previewCamMode, setPreviewCamMode] = useState('overview');
  const perf = usePerformanceProfile();

  const featuredAsteroid =
    ASTEROIDS_CATALOG.find((a) => a.id === featuredId) || ASTEROIDS_CATALOG[0];

  return (
    <div className="bg-[#050507]">
      {/* Hero Interactive Individual 3D Asteroid Preview Stage */}
      <section className="mx-auto max-w-[1520px] px-5 pb-8 pt-8 sm:px-8 lg:px-14">
        <div className="glass-panel grid overflow-hidden rounded-3xl border border-[#FAF7F0]/10 lg:grid-cols-[1.25fr_1fr]">
          {/* Large Clear Individual 3D Asteroid Viewport */}
          <div className="relative min-h-[380px] bg-[#050507] sm:min-h-[470px]">
            <Suspense
              fallback={
                <div className="flex h-full items-center justify-center font-mono text-xs text-[#E8B85D]">
                  BUILDING 3D ASTEROID MESH...
                </div>
              }
            >
              <Canvas
                key={featuredAsteroid.id}
                shadows={perf.tier === 'high'}
                camera={{ position: [0.4, 1.35, 4.9], fov: 44 }}
                dpr={[1, perf.maxDpr]}
                gl={{
                  antialias: perf.tier !== 'eco',
                  powerPreference: 'high-performance',
                  toneMapping: THREE.ACESFilmicToneMapping,
                  toneMappingExposure: 1.15,
                }}
              >
                <AsteroidViewer
                  object={featuredAsteroid}
                  cameraMode={previewCamMode}
                  showLabels
                />
              </Canvas>
            </Suspense>

            <div className="pointer-events-none absolute left-4 top-4 rounded-full border border-[#E8B85D]/40 bg-[#0C0D12]/85 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-[#E8B85D] backdrop-blur-md">
              LIVE INTERACTIVE 3D · DRAG TO INSPECT CRATERS
            </div>

            <div className="absolute bottom-4 left-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setPreviewCamMode((m) => (m === 'overview' ? 'closeup' : 'overview'))
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-[#FAF7F0]/15 bg-[#0C0D12]/85 px-3.5 py-1.5 text-xs font-medium text-[#FAF7F0] backdrop-blur-md transition hover:border-[#E8B85D]"
              >
                <Camera className="h-3.5 w-3.5 text-[#E8B85D]" />
                {previewCamMode === 'closeup' ? 'Overview Angle' : 'Surface Close-Up'}
              </button>
            </div>
          </div>

          {/* Right Editorial Selector & Scientific Specs */}
          <div className="flex flex-col justify-between border-t border-[#FAF7F0]/10 p-6 sm:p-8 lg:border-l lg:border-t-0">
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-[#E86A42]">
                SMALL WORLDS · ASTEROID EXPLORER
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#FAF7F0] sm:text-3xl">
                {featuredAsteroid.name}
              </h1>
              <p className="mt-1 text-xs font-medium text-[#E8B85D]">
                {featuredAsteroid.subtitle}
              </p>

              {/* Quick Switch 6 Featured Asteroids */}
              <div className="mt-5 flex flex-wrap gap-1.5">
                {ASTEROIDS_CATALOG.map((ast) => {
                  const active = ast.id === featuredAsteroid.id;
                  return (
                    <button
                      key={ast.id}
                      type="button"
                      onClick={() => setFeaturedId(ast.id)}
                      className={`rounded-full px-3 py-1 font-display text-xs font-medium transition ${
                        active
                          ? 'bg-[#E8B85D] font-semibold text-[#050507]'
                          : 'border border-[#FAF7F0]/10 bg-[#0C0D12] text-[#A39F96] hover:text-[#FAF7F0]'
                      }`}
                    >
                      {ast.name.replace(/^\d+\s+/, '')}
                    </button>
                  );
                })}
              </div>

              <p className="mt-5 text-xs leading-relaxed text-[#A39F96]">
                {featuredAsteroid.discoveries?.[0]}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                {[
                  ['DIAMETER', featuredAsteroid.facts.diameterKm],
                  ['ORBITAL PERIOD', featuredAsteroid.facts.orbitalPeriod],
                  ['ROTATION', featuredAsteroid.facts.rotationPeriod],
                  ['SURFACE GRAVITY', featuredAsteroid.facts.gravity],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    className="rounded-xl border border-[#FAF7F0]/10 bg-[#050507]/80 px-3 py-2"
                  >
                    <div className="font-mono text-[9px] text-[#A39F96]">{label}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-[#FAF7F0]">{val}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onOpenViewer(featuredAsteroid)}
                className="av-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider transition"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                Open Fullscreen 3D
              </button>

              <button
                type="button"
                onClick={() => onOpenViewer(ASTEROID_BELT_OBJECT)}
                className="inline-flex items-center gap-2 rounded-full border border-[#E86A42]/45 bg-[#151720]/85 px-5 py-2.5 font-display text-xs font-semibold text-[#E86A42] transition hover:border-[#E86A42] hover:bg-[#E86A42]/15"
              >
                <Orbit className="h-3.5 w-3.5" />
                Fly Through Asteroid Belt
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Asteroid Belt Showcase Strip + Click-to-Explore 6-Body Gallery */}
      <section className="mx-auto max-w-[1520px] px-5 pt-4 sm:px-8 lg:px-14">
        <button
          type="button"
          onClick={() => onOpenViewer(ASTEROID_BELT_OBJECT)}
          className="group glass-panel flex w-full flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E8B85D]/25 px-6 py-5 text-left transition hover:border-[#E8B85D]/60"
        >
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E8B85D]">
              INSTANCED ORBITAL ENVIRONMENT · 2,400+ BODIES
            </div>
            <h2 className="mt-1 font-display text-lg font-bold text-[#FAF7F0] sm:text-xl">
              Main Asteroid Belt Fly-Through (Mars to Jupiter)
            </h2>
            <p className="mt-1 text-xs text-[#A39F96]">
              Explore wide orbital separation across three unique irregular faceted rock prototypes driven by GPU InstancedMesh.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#E8B85D] px-4 py-2 font-display text-xs font-bold text-[#050507]">
            <Box className="h-3.5 w-3.5" />
            Launch Belt 3D
          </span>
        </button>
      </section>

      <SpaceGallery
        kicker="INDIVIDUAL SMALL WORLDS · CLICK TO EXPLORE"
        title="Featured Asteroids Collection"
        description="Every asteroid renders irregular sculpted 3D geometry with analytical Voronoi craters, boulder fractures, and close-up solar terminator lighting."
        objects={ASTEROIDS_CATALOG}
        onOpenViewer={onOpenViewer}
      />
    </div>
  );
}

export default AsteroidsPage;
