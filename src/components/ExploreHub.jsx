import React from 'react';
import { ArrowUpRight, Compass } from 'lucide-react';

const REALMS = [
  {
    code: '01',
    title: 'Black Holes',
    subtitle: 'Event Horizon & Gravitational Lensing',
    summary: 'Raymarched Schwarzschild shadows warping starlight, Doppler-beamed plasma & M87* relativistic jets.',
    mode: 'black-hole',
    focusId: 'sagittarius-a',
    accent: '#FFB65C',
  },
  {
    code: '02',
    title: 'Nebulae',
    subtitle: 'Orion M42, Eagle M16 & Carina Clouds',
    summary: '3D volumetric density fields with optical dust absorption, photoevaporating pillars & young OB clusters.',
    mode: 'nebulae',
    focusId: 'orion-nebula',
    accent: '#E05BFF',
  },
  {
    code: '03',
    title: 'Neutron Stars',
    subtitle: 'Crab Pulsar & Magnetosphere',
    summary: 'Rapidly spinning hyper-dense crust, tilted dipole magnetic flux loops & sweeping polar beams.',
    mode: 'neutron-star',
    focusId: 'crab-pulsar',
    accent: '#35E6FF',
  },
  {
    code: '04',
    title: 'Galaxies',
    subtitle: 'Milky Way, Andromeda, M87 & LMC',
    summary: '90,000+ GPU-rendered stars distributed across multi-slab spiral arms, galactic bars & dust lanes.',
    mode: 'galaxies',
    focusId: 'milky-way',
    accent: '#925CFF',
  },
  {
    code: '05',
    title: 'Solar System',
    subtitle: 'Sun & All Eight Planets',
    summary: '2K PBR planetary maps, Earth ocean glint & city lights, Jupiter storm belts & Saturn ring shadows.',
    mode: 'solar-system',
    focusId: 'earth',
    accent: '#3B82F6',
  },
  {
    code: '06',
    title: 'Spacecraft & Satellites',
    subtitle: 'ISS, Hubble, JWST & GPS Orbits',
    summary: '3D orbital instrumentation tracking real-time ISS coordinates and Sun–Earth L2 observatories.',
    mode: 'satellites',
    focusId: 'iss',
    accent: '#35E6FF',
  },
];

export function ExploreHub({ activeMode, onLaunchMode }) {
  return (
    <section
      id="explore"
      className="border-b border-[#F4F7FF]/8 bg-[#02030A] px-5 py-14 sm:px-8 lg:px-14"
    >
      <div className="mx-auto max-w-[1480px]">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.26em] text-[#35E6FF]">
              <Compass className="h-3.5 w-3.5" />
              Interactive Observatory Index
            </div>
            <h2 className="mt-2 font-orbitron text-2xl font-bold tracking-wide text-[#F4F7FF] sm:text-3xl">
              Explore Cosmic Environments
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-[#F4F7FF]/60">
            Select any realm below to configure the interactive 3D observatory stage directly beneath.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {REALMS.map((realm) => {
            const isActive =
              activeMode === realm.mode ||
              (realm.mode === 'solar-system' &&
                (activeMode === 'planet-studio' || activeMode === 'moons'));

            return (
              <button
                key={realm.mode}
                type="button"
                onClick={() => onLaunchMode(realm.mode, realm.focusId)}
                className={`group flex flex-col justify-between rounded-2xl border p-5 text-left transition ${
                  isActive
                    ? 'border-[#35E6FF]/50 bg-[#101C35]/70'
                    : 'border-[#F4F7FF]/8 bg-[#080D18]/75 hover:border-[#F4F7FF]/25 hover:bg-[#101C35]/45'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className="font-mono text-[10px] font-semibold tracking-[0.22em]"
                      style={{ color: realm.accent }}
                    >
                      {realm.code} // ENVIRONMENT
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-[#F4F7FF]/40 transition group-hover:text-[#35E6FF]" />
                  </div>
                  <h3 className="mt-2.5 font-orbitron text-lg font-bold tracking-wide text-[#F4F7FF]">
                    {realm.title}
                  </h3>
                  <div className="mt-0.5 font-display text-xs font-medium text-[#F4F7FF]/65">
                    {realm.subtitle}
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#F4F7FF]/55">
                    {realm.summary}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default ExploreHub;
