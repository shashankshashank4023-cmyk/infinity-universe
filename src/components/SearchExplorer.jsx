import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { ALL_COSMIC_OBJECTS } from '../data/cosmosCatalog';

export function SearchExplorer({ isOpen, onClose, onSelectResult }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_COSMIC_OBJECTS.filter((item) => {
      if (item.id === 'hexagonal-nebula') return false;
      if (filter !== 'all' && item.category !== filter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.subtitle || '').toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [query, filter]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#050507]/85 p-4 pt-16 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="INFINITY UNIVERSE Catalog Search"
    >
      <div className="glass-panel w-full max-w-2xl overflow-hidden rounded-2xl">
        <div className="flex items-center gap-3 border-b border-[#FAF7F0]/10 px-4 py-3.5">
          <Search className="h-5 w-5 text-[#E8B85D]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Bennu, Saturn, Sagittarius A*, Orion Nebula, Andromeda, ISS..."
            className="w-full bg-transparent text-sm text-[#FAF7F0] placeholder-[#A39F96] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#A39F96] hover:bg-white/10 hover:text-[#FAF7F0]"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-[#FAF7F0]/10 px-4 py-2.5">
          {[
            ['all', 'All'],
            ['planet', 'Planets'],
            ['moon', 'Moons'],
            ['star', 'Stars'],
            ['asteroid', 'Asteroids'],
            ['blackhole', 'Black Holes'],
            ['neutron', 'Pulsars'],
            ['galaxy', 'Galaxies'],
            ['nebula', 'Nebulae'],
            ['spacecraft', 'Spacecraft'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                filter === key
                  ? 'border border-[#E8B85D]/55 bg-[#151720] text-[#E8B85D]'
                  : 'bg-[#0C0D12] text-[#A39F96] hover:text-[#FAF7F0]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="max-h-[420px] divide-y divide-white/5 overflow-y-auto">
          {results.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#A39F96]">
              No celestial objects matched "{query}".
            </div>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectResult(item);
                  onClose();
                }}
                className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition hover:bg-[#151720]/70"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.accent || '#E8B85D' }}
                    />
                    <span className="font-display text-sm font-semibold text-[#FAF7F0]">
                      {item.name}
                    </span>
                    <span className="rounded bg-[#0C0D12] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#A39F96]">
                      {item.category}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#A39F96]">{item.subtitle}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#E8B85D]" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default SearchExplorer;
