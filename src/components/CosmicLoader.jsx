import React from 'react';

// Lightweight CSS-only splash loader (zero blocking Canvas/rAF overhead on mobile)
export function CosmicLoader({ visible = true, label = 'CALIBRATING DEEP-SPACE OPTICS' }) {
  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#050507]"
      aria-live="polite"
      aria-label="Loading INFINITY UNIVERSE"
    >
      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-[#E8B85D]/40 bg-[#0C0D12]">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#E8B85D] border-t-transparent" />
        </div>
        <div className="font-display text-lg font-bold tracking-[0.26em] text-[#FAF7F0] sm:text-xl">
          INFINITY <span className="text-[#E8B85D]">UNIVERSE</span>
        </div>
        <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.26em] text-[#A39F96]">
          {label}
        </div>
      </div>
    </div>
  );
}

export default CosmicLoader;
