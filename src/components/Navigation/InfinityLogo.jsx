import React from 'react';

export function InfinityLogo({ compact = false }) {
  return (
    <div className="leading-tight select-none">
      <div className="font-display text-sm font-bold tracking-[0.22em] text-[#FAF7F0] sm:text-base">
        INFINITY <span className="text-[#E8B85D]">UNIVERSE</span>
      </div>
      {!compact && (
        <div className="hidden text-[8.5px] font-medium uppercase tracking-[0.26em] text-[#A39F96] sm:block">
          Deep-Space Observatory
        </div>
      )}
    </div>
  );
}

export default InfinityLogo;
