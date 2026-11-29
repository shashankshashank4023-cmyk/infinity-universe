import React from 'react';
import { ArrowUpRight, Download, Sparkles } from 'lucide-react';

const VISUAL_CARDS = [
  {
    num: '01',
    title: 'Solar System',
    description: '2K PBR planets, Saturn ring shadows, moons and asteroid belt.',
    image: '/images/solar-system.jpg',
    mode: 'solar-system',
    focusId: 'saturn',
    accent: 'from-[#E8B85D]/25 to-[#E86A42]/10',
  },
  {
    num: '02',
    title: 'Black Holes',
    description: 'Schwarzschild geodesic lensing, accretion plasma and relativistic jets.',
    image: '/images/black-hole.jpg',
    mode: 'black-hole',
    focusId: 'sagittarius-a',
    accent: 'from-[#E86A42]/25 to-[#0C0D12]/20',
  },
  {
    num: '03',
    title: 'Neutron Stars',
    description: 'Rotating pulsar beams, magnetic dipole loops and radiation waves.',
    image: '/images/neutron-star.jpg',
    mode: 'neutron-star',
    focusId: 'crab-pulsar',
    accent: 'from-[#F5D06B]/25 to-[#151720]/20',
  },
  {
    num: '04',
    title: 'NASA Milky Way & Nebulae',
    description: 'NASA barred-spiral morphology, dust lanes and stellar nursery clouds.',
    image: '/images/milky-way-nasa.jpg',
    mode: 'galaxies',
    focusId: 'milky-way',
    accent: 'from-[#E8B85D]/20 to-[#E86A42]/15',
  },
  {
    num: '05',
    title: 'Satellites & Probes',
    description: 'ISS, Hubble, James Webb and orbital telemetry over 2K Earth.',
    image: '/images/iss-orbit.jpg',
    mode: 'satellites',
    focusId: 'iss',
    accent: 'from-[#FAF7F0]/20 to-[#0C0D12]/20',
  },
  {
    num: '06',
    title: 'Earth & Moon',
    description: 'Lunar phases, crater relief shading, day/night continents and clouds.',
    image: '/images/earth-moon.jpg',
    mode: 'moons',
    focusId: 'moon',
    accent: 'from-[#E8B85D]/20 to-[#151720]/20',
  },
];

export function VisualDirectionGallery({ onLaunchMode }) {
  return (
    <section id="visual-experiences" className="mx-auto max-w-[1480px] px-4 py-12 sm:px-6">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E8B85D]">
            <Sparkles className="h-3.5 w-3.5" />
            Discover 3D Environments
          </div>
          <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#FAF7F0] sm:text-3xl">
            Interactive Cosmic Modules
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-[#A39F96]">
            Jump directly into any real-time 3D WebGL environment and scientific telemetry inspector.
          </p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {VISUAL_CARDS.map((card) => (
          <button
            key={card.title}
            type="button"
            onClick={() => onLaunchMode(card.mode, card.focusId)}
            className="group glass-panel flex flex-col overflow-hidden rounded-2xl text-left transition hover:-translate-y-1 hover:border-[#E8B85D]/45"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#050507]">
              <img
                src={card.image}
                alt={`${card.title} visualization`}
                className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                loading="lazy"
                decoding="async"
              />
              <div
                className={`pointer-events-none absolute inset-0 bg-gradient-to-t ${card.accent} opacity-50`}
              />
              <span className="absolute left-3 top-3 rounded-full border border-[#E8B85D]/35 bg-[#050507]/85 px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#E8B85D]">
                {card.num} · REAL-TIME 3D
              </span>
              <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#0C0D12]/85 text-[#FAF7F0] transition group-hover:border-[#E8B85D] group-hover:bg-[#E8B85D]/25">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>

            <div className="flex-1 p-4 sm:p-5">
              <div className="font-display text-base font-bold tracking-tight text-[#FAF7F0] group-hover:text-[#E8B85D]">
                {card.title}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A39F96]">{card.description}</p>
            </div>
          </button>
        ))}
      </div>

      {/* 4K Panorama Showcase */}
      <div className="mt-8 glass-panel overflow-hidden rounded-2xl border border-[#E8B85D]/30">
        <div className="grid items-center lg:grid-cols-[1.35fr_1fr]">
          <div className="relative aspect-video w-full overflow-hidden bg-[#050507]">
            <img
              src="/images/universe-4k.jpg"
              alt="4K UHD Deep Space Universe Panorama"
              className="h-full w-full object-cover"
              loading="lazy"
              decoding="async"
            />
            <span className="absolute left-3 top-3 rounded-full border border-[#E86A42]/45 bg-[#050507]/85 px-3 py-1 font-mono text-[11px] font-semibold text-[#E86A42]">
              3840 × 2160 · 4K UHD
            </span>
          </div>
          <div className="p-5 sm:p-7">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E86A42]">
              Deep-Field Panorama
            </div>
            <h3 className="mt-1.5 font-display text-xl font-bold tracking-tight text-[#FAF7F0]">
              4K Universe Showcase
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A39F96]">
              Inspect spiral galaxies, ionized nebulae, and deep-field star clusters in 4K UHD, or
              fly through the live interactive 3D Milky Way particle engine.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href="/images/universe-4k.jpg"
                download="infinity-universe-4k.jpg"
                className="inline-flex items-center gap-2 rounded-full bg-[#E8B85D] px-4 py-2.5 font-display text-xs font-semibold text-[#050507] transition hover:bg-[#F5D06B]"
              >
                <Download className="h-4 w-4" />
                Download 4K Panorama
              </a>
              <button
                type="button"
                onClick={() => onLaunchMode('galaxies', 'milky-way')}
                className="inline-flex items-center gap-2 rounded-full border border-[#E8B85D]/35 bg-[#0C0D12]/80 px-4 py-2.5 font-display text-xs font-semibold text-[#FAF7F0] hover:border-[#E8B85D]"
              >
                Open 3D Milky Way
                <ArrowUpRight className="h-4 w-4 text-[#E8B85D]" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default VisualDirectionGallery;
