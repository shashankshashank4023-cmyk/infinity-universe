import React, { useState } from 'react';
import {
  Compass,
  Menu,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { InfinityLogo } from './Navigation/InfinityLogo';
import cinematicScore from '../utils/cinematicAudio';

export const NAV_PAGES = [
  { id: 'home', label: 'HOME' },
  { id: 'explore', label: 'EXPLORE' },
  { id: 'galaxies', label: 'GALAXIES' },
  { id: 'solar-system', label: 'SOLAR SYSTEM' },
  { id: 'black-holes', label: 'BLACK HOLES' },
  { id: 'nebulae', label: 'NEBULAE' },
  { id: 'neutron-stars', label: 'NEUTRON STARS' },
  { id: 'asteroids', label: 'ASTEROIDS' },
  { id: 'spacecraft', label: 'SPACECRAFT' },
];

export function Navbar({
  activePage,
  onNavigate,
  onOpenSearch,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [audioActive, setAudioActive] = useState(false);

  const handleSelect = (pageId) => {
    if (audioActive) cinematicScore.playInteractionChime(760);
    onNavigate(pageId);
    setMobileOpen(false);
  };

  const toggleAmbientAudio = () => {
    if (!audioActive) {
      cinematicScore.setMuted(false);
      cinematicScore.start();
      setAudioActive(true);
    } else {
      cinematicScore.stop();
      setAudioActive(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[#FAF7F0]/10 bg-[#050507]/95 md:bg-[#050507]/85 md:backdrop-blur-md">
      <div className="mx-auto flex max-w-[1520px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            handleSelect('home');
          }}
          className="shrink-0"
        >
          <InfinityLogo />
        </a>

        {/* Architectural Pill Navigation */}
        <nav aria-label="INFINITY UNIVERSE Navigation" className="hidden items-center gap-0.5 xl:flex">
          {NAV_PAGES.map((item) => {
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`whitespace-nowrap rounded-full px-2.5 py-1.5 font-display text-[10px] font-semibold tracking-[0.11em] transition ${
                  active
                    ? 'border border-[#E8B85D]/50 bg-[#151720] text-[#E8B85D]'
                    : 'text-[#A39F96] hover:bg-[#0C0D12] hover:text-[#FAF7F0]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleSelect('discover')}
            className={`hidden items-center gap-1 rounded-full border px-2.5 py-1.5 font-display text-[10px] font-semibold tracking-wider transition sm:flex ${
              activePage === 'discover'
                ? 'border-[#E86A42]/60 bg-[#E86A42]/18 text-[#FAF7F0]'
                : 'border-[#FAF7F0]/12 bg-[#0C0D12] text-[#A39F96] hover:text-[#FAF7F0]'
            }`}
          >
            <Sparkles className="h-3 w-3 text-[#E86A42]" />
            <span>DISCOVER</span>
          </button>

          <button
            type="button"
            onClick={toggleAmbientAudio}
            className={`flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-medium transition ${
              audioActive
                ? 'border-[#E8B85D]/55 bg-[#151720] text-[#E8B85D]'
                : 'border-[#FAF7F0]/12 bg-[#0C0D12] text-[#A39F96] hover:text-[#FAF7F0]'
            }`}
            title="Toggle Ambient Space Audio"
            aria-label="Toggle Ambient Space Audio"
          >
            {audioActive ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            className="flex items-center gap-1.5 rounded-full border border-[#FAF7F0]/12 bg-[#0C0D12] px-2.5 py-1.5 text-[11px] text-[#FAF7F0] transition hover:border-[#E8B85D]/50"
            aria-label="Search Universe"
          >
            <Search className="h-3.5 w-3.5 text-[#E8B85D]" />
            <kbd className="hidden rounded bg-[#050507] px-1.5 py-0.5 font-mono text-[9px] text-[#A39F96] md:inline">
              /
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-full border border-[#FAF7F0]/15 bg-[#0C0D12] p-2 text-[#FAF7F0] xl:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#FAF7F0]/10 bg-[#050507]/95 px-4 py-3 backdrop-blur-xl xl:hidden">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[...NAV_PAGES, { id: 'discover', label: 'DISCOVER' }].map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left font-display text-[11px] font-medium tracking-wider transition ${
                    active
                      ? 'border-[#E8B85D]/55 bg-[#151720] text-[#E8B85D]'
                      : 'border-[#FAF7F0]/10 bg-[#0C0D12] text-[#A39F96] hover:text-[#FAF7F0]'
                  }`}
                >
                  <Compass className="h-3.5 w-3.5 text-[#E8B85D]" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
