import React from 'react';
import { ArrowDownRight, ArrowUpRight, Box, Film, Sparkles } from 'lucide-react';
import { ALL_COSMIC_OBJECTS } from '../data/cosmosCatalog';

const EDITORIAL_FEATURES = [
  {
    id: 'milky-way',
    eyebrow: 'NASA / JPL-CALTECH · BARRED SPIRAL GALAXY',
    title: 'NASA Milky Way Barred-Spiral Core & Arms',
    copy: 'Fly toward the luminous central golden bar, orbit between spiral arms, and explore star-forming regions in 3D.',
    image: '/images/milky-way-nasa.jpg',
  },
  {
    id: 'bennu',
    eyebrow: 'NEAR-EARTH RUBBLE PILE · OSIRIS-REX',
    title: 'Asteroid 101955 Bennu Surface Relief',
    copy: 'Rotate and zoom close across irregular rocky geometry, impact craters, fractures, and equatorial monolith ridges.',
    image: '/images/asteroid-bennu.jpg',
  },
  {
    id: 'sagittarius-a',
    eyebrow: 'GENERAL RELATIVITY · EHT',
    title: 'Sagittarius A* Event Horizon & Lensing',
    copy: 'Inspect a dark central event horizon shadow bending background starlight and Doppler-beamed accretion plasma.',
    image: '/images/black-hole.jpg',
  },
  {
    id: 'eagle-nebula',
    eyebrow: 'VOLUMETRIC CLOUDS · PILLARS OF CREATION',
    title: 'Eagle & Orion Star-Forming Nebulae',
    copy: 'Navigate layered 3D molecular gas clouds and ionized stellar-nursery cavities sculpted in real-time shaders.',
    image: '/images/nebula-pillars.jpg',
  },
];

export function HeroSection({ onNavigate, onOpenViewer, onOpenFilmTheater }) {
  const handleOpenById = (id) => {
    const found = ALL_COSMIC_OBJECTS.find((o) => o.id === id);
    if (found) onOpenViewer(found);
  };

  return (
    <div>
      {/* Full-Screen Clear Universe 4K Landing Stage (Zero Heavy Startup WebGL Overhead) */}
      <section className="relative flex min-h-[calc(100vh-61px)] w-full flex-col justify-between overflow-hidden border-b border-[#FAF7F0]/10 bg-[#050507]">
        <img
          src="/images/hero-universe.jpg"
          alt="INFINITY UNIVERSE Deep-Space Star Cluster & Nebula"
          fetchPriority="high"
          decoding="async"
          className="pointer-events-none absolute inset-0 z-0 h-full w-full scale-[1.04] object-cover object-center"
        />

        {/* Soft Left-Side Contrast Scrim Leaving Center & Right Universe Image Crystal Clear */}
        <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#050507]/85 via-[#050507]/32 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-32 bg-gradient-to-t from-[#050507] to-transparent" />

        <div className="relative z-20 mx-auto flex w-full max-w-[1520px] flex-1 items-center px-5 py-14 sm:px-8 lg:px-14">
          <div className="iu-fade-in max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.28em] text-[#E8B85D]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E8B85D]" />
              INFINITY UNIVERSE · DEEP-SPACE OBSERVATORY
            </div>

            <h1 className="font-display text-4xl font-bold leading-[1.04] tracking-tight text-[#FAF7F0] drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] sm:text-6xl lg:text-[64px]">
              EXPLORE THE{' '}
              <span className="bg-gradient-to-r from-[#FAF7F0] via-[#F5D06B] to-[#E86A42] bg-clip-text text-transparent">
                INFINITE UNIVERSE
              </span>
            </h1>

            <p className="mt-4 max-w-xl font-serif text-lg italic leading-relaxed text-[#FAF7F0]/90 drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] sm:text-xl">
              An architectural observatory for galaxies, black holes, pulsars, and every world of our Solar System.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="av-btn-primary group inline-flex items-center gap-2.5 rounded-full px-6 py-3 font-display text-xs font-bold uppercase tracking-[0.15em] transition sm:px-7 sm:py-3.5"
              >
                START EXPLORING
                <ArrowDownRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('discover')}
                className="inline-flex items-center gap-2 rounded-full border border-[#E8B85D]/45 bg-[#0C0D12]/80 px-5 py-3 font-display text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF7F0] transition hover:border-[#E8B85D] hover:bg-[#151720] sm:px-6 sm:py-3.5"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#E86A42]" />
                DISCOVER THE UNIVERSE
              </button>

              <button
                type="button"
                onClick={onOpenFilmTheater}
                className="inline-flex items-center gap-2 rounded-full border border-[#FAF7F0]/20 bg-[#050507]/75 px-5 py-3 font-display text-xs font-medium uppercase tracking-[0.12em] text-[#FAF7F0]/85 transition hover:border-[#E8B85D]/45 hover:text-[#FAF7F0] sm:py-3.5"
              >
                <Film className="h-3.5 w-3.5 text-[#E8B85D]" />
                Documentary
              </button>
            </div>
          </div>
        </div>

        <div className="relative z-20 mx-auto flex w-full max-w-[1520px] flex-wrap items-center justify-between gap-2 px-5 pb-5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#FAF7F0]/75 sm:px-8 lg:px-14">
          <span>ON-DEMAND 3D ENVIRONMENTS · MOBILE READY</span>
          <button
            type="button"
            onClick={() => handleOpenById('milky-way')}
            className="text-[#F5D06B] transition hover:text-[#FAF7F0]"
          >
            LAUNCH MILKY WAY 3D →
          </button>
        </div>
      </section>

      {/* Featured Discoveries Editorial Preview Section */}
      <section className="mx-auto max-w-[1520px] px-5 py-14 sm:px-8 lg:px-14">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-[#FAF7F0]/10 pb-6">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E8B85D]">
              CURATED EXHIBITIONS
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#FAF7F0] sm:text-4xl">
              Click Any Discovery to Enter 3D
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-[#A39F96]">
            Editorial previews keep browsing instantaneous across mobile and desktop. High-detail 3D
            scenes activate on demand when you open any object.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {EDITORIAL_FEATURES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleOpenById(item.id)}
              className="group glass-panel relative overflow-hidden rounded-2xl text-left transition duration-300 hover:-translate-y-1 hover:border-[#E8B85D]/50"
            >
              <div
                className={`relative aspect-[16/10] w-full overflow-hidden ${
                  item.id === 'milky-way' ? 'bg-[#000000]' : 'bg-[#050507]'
                }`}
              >
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  className={`h-full w-full ${
                    item.id === 'milky-way' ? 'object-contain p-2' : 'object-cover'
                  } transition duration-700 group-hover:scale-105`}
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/35 to-transparent" />

                <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-[#FAF7F0]/20 bg-[#050507]/85 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FAF7F0] transition group-hover:border-[#E8B85D] group-hover:bg-[#E8B85D] group-hover:text-[#050507]">
                  <Box className="h-3.5 w-3.5" />
                  Explore in 3D
                </span>
              </div>

              <div className="p-6 sm:p-7">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.22em] text-[#E8B85D]">
                  <span>{item.eyebrow}</span>
                  <ArrowUpRight className="h-4 w-4 text-[#A39F96] transition group-hover:text-[#E8B85D]" />
                </div>
                <h3 className="mt-2 font-display text-xl font-bold text-[#FAF7F0] group-hover:text-[#E8B85D]">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#A39F96] sm:text-sm">
                  {item.copy}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

export default HeroSection;
