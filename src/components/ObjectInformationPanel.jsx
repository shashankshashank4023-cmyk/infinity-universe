import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  Info,
  Share2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';

export function ObjectInformationPanel({
  object,
  isBookmarked,
  onToggleBookmark,
  onClose,
}) {
  const [copied, setCopied] = useState(false);

  if (!object) {
    return (
      <aside className="glass-panel flex h-full flex-col justify-between rounded-2xl p-5">
        <div>
          <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E8B85D]">
            <Info className="h-4 w-4" />
            INFINITY UNIVERSE Data Overlay
          </div>
          <h3 className="mt-2 font-display text-lg font-semibold text-[#FAF7F0]">
            Select Celestial Body
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-[#A39F96]">
            Click any planet, black hole, nebula, pulsar, galaxy, or spacecraft inside the 3D
            observatory to inspect verified scientific data.
          </p>
        </div>
        <div className="mt-6 rounded-xl border border-[#E8B85D]/20 bg-[#0C0D12]/85 p-3.5 text-xs text-[#FAF7F0]/80">
          <strong className="text-[#E8B85D]">Scale Notice:</strong> Orbital distances use logarithmic
          scaling for simultaneous visual clarity. Numerical telemetry reflects verified measurements.
        </div>
      </aside>
    );
  }

  const facts = object.facts || {};
  const metricEntries = [
    ['Distance', facts.distanceFromSun || facts.distanceFromParent || facts.altitude],
    ['Radius', facts.radiusKm],
    ['Diameter', facts.diameterKm],
    ['Mass', facts.mass],
    ['Gravity', facts.gravity],
    ['Orbital Period', facts.orbitalPeriod],
    ['Rotation Period', facts.rotationPeriod],
    ['Temperature', facts.temperature],
    ['Known Moons / Companions', facts.knownMoons],
    ['Speed', facts.speed],
    ['Inclination', facts.inclination],
    ['Agency / Launch', facts.agency ? `${facts.agency} (${facts.launchDate || ''})` : null],
  ].filter(([, val]) => Boolean(val));

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#obj=${encodeURIComponent(
      object.id
    )}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.hash = `obj=${object.id}`;
    }
  };

  return (
    <aside className="glass-panel flex max-h-full flex-col overflow-hidden rounded-2xl">
      <div className="border-b border-[#FAF7F0]/10 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
              style={{
                backgroundColor: `${object.accent || '#E8B85D'}22`,
                color: object.accent || '#E8B85D',
                border: `1px solid ${object.accent || '#E8B85D'}55`,
              }}
            >
              {object.classification || object.type || object.orbitType || object.category}
            </span>
            <h3 className="mt-2 font-display text-lg font-bold tracking-tight text-[#FAF7F0]">
              {object.name}
            </h3>
            {object.subtitle && <p className="mt-0.5 text-xs text-[#A39F96]">{object.subtitle}</p>}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleBookmark?.(object.id)}
              className={`rounded-lg p-2 transition ${
                isBookmarked
                  ? 'bg-[#E8B85D]/20 text-[#E8B85D] ring-1 ring-[#E8B85D]/50'
                  : 'bg-[#0C0D12]/80 text-[#A39F96] hover:text-[#FAF7F0]'
              }`}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark object'}
              title="Bookmark celestial object"
            >
              <Bookmark className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="rounded-lg bg-[#0C0D12]/80 p-2 text-[#A39F96] transition hover:text-[#E8B85D]"
              aria-label="Copy shareable link"
              title="Copy shareable link"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Share2 className="h-4 w-4" />}
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-[#0C0D12]/80 p-2 text-[#A39F96] hover:text-[#FAF7F0]"
                aria-label="Close telemetry panel"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
        {facts.epistemicStatus && (
          <div className="flex items-start gap-2 rounded-xl border border-[#E8B85D]/20 bg-[#0C0D12]/80 p-3 text-xs text-[#FAF7F0]/85">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#E8B85D]" />
            <div>
              <span className="font-semibold text-[#E8B85D]">Provenance: </span>
              {facts.epistemicStatus}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {metricEntries.map(([label, val]) => (
            <div
              key={label}
              className="rounded-xl border border-[#FAF7F0]/8 bg-[#050507]/80 px-3 py-2"
            >
              <div className="text-[10px] font-medium uppercase tracking-wider text-[#A39F96]">
                {label}
              </div>
              <div className="mt-0.5 font-mono text-xs text-[#FAF7F0]">{val}</div>
            </div>
          ))}
        </div>

        {object.missionDetails && (
          <div className="rounded-xl border border-[#FAF7F0]/8 bg-[#0C0D12]/75 p-3.5">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#E8B85D]">
              Mission Overview
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#FAF7F0]/85">{object.missionDetails}</p>
          </div>
        )}

        {object.discoveries?.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#E86A42]">
              <Sparkles className="h-3.5 w-3.5" />
              Scientific Observations
            </div>
            <ul className="mt-2 space-y-2">
              {object.discoveries.map((item, idx) => (
                <li
                  key={idx}
                  className="rounded-xl border border-[#FAF7F0]/8 bg-[#0C0D12]/65 px-3 py-2 text-xs leading-relaxed text-[#FAF7F0]/80"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}

        {object.scienceNote && (
          <div className="rounded-xl border border-[#E8B85D]/25 bg-[#E8B85D]/10 p-3 text-xs leading-relaxed text-[#FAF7F0]/85">
            <strong className="text-[#E8B85D]">Simulation Note:</strong> {object.scienceNote}
          </div>
        )}
      </div>
    </aside>
  );
}

export default ObjectInformationPanel;
