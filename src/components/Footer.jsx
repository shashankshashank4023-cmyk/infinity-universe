import React from 'react';
import { InfinityLogo } from './Navigation/InfinityLogo';

export function Footer({ onNavigate }) {
  return (
    <footer className="border-t border-[#FAF7F0]/10 bg-[#050507] py-12 text-[#A39F96]">
      <div className="mx-auto grid max-w-[1520px] gap-8 px-5 sm:grid-cols-2 sm:px-8 lg:grid-cols-4 lg:px-14">
        <div>
          <InfinityLogo />
          <p className="mt-4 text-xs leading-relaxed text-[#A39F96]">
            Interactive 3D space observatory pairing curated astronomical imagery with on-demand
            Three.js geometry, custom GLSL physics shaders, and live NASA/orbital telemetry.
          </p>
        </div>

        <div>
          <div className="font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FAF7F0]">
            Exhibitions
          </div>
          <ul className="mt-3 space-y-2 text-xs">
            {[
              ['solar-system', 'Solar System & Planets'],
              ['galaxies', 'Milky Way & Galaxies'],
              ['black-holes', 'Black Holes'],
              ['nebulae', 'Volumetric Nebulae'],
            ].map(([id, label]) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => onNavigate(id)}
                  className="transition hover:text-[#E8B85D]"
                >
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FAF7F0]">
            Explore & Telemetry
          </div>
          <ul className="mt-3 space-y-2 text-xs">
            {[
              ['neutron-stars', 'Neutron Stars & Pulsars'],
              ['asteroids', 'Asteroids (Bennu, Ryugu, Eros, Vesta, Ceres, Apophis)'],
              ['spacecraft', 'Spacecraft & Satellites'],
              ['discover', 'Discover & Live NASA APIs'],
            ].map(([id, label]) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => onNavigate(id)}
                  className="transition hover:text-[#E8B85D]"
                >
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FAF7F0]">
            Scientific Integrity
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[#A39F96]">
            Planetary surface maps reflect NASA/public 2K equirectangular imagery paired with local
            bump & roughness reliefs. Relativistic phenomena and nebulae are scientifically inspired
            real-time visualizations.
          </p>
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-[1520px] flex-wrap items-center justify-between gap-4 border-t border-[#FAF7F0]/10 px-5 pt-6 font-mono text-[11px] text-[#A39F96]/80 sm:px-8 lg:px-14">
        <span>INFINITY UNIVERSE — BEYOND EVERY HORIZON</span>
        <span>NASA Open APIs · WhereTheISS.at · CelesTrak GP/TLE</span>
      </div>
    </footer>
  );
}

export default Footer;
