import React from 'react';

// Lightweight CSS aperture fade transition (zero framer-motion runtime bundle cost)
export function CinematicTransition({ isOpen, children }) {
  if (!isOpen) return null;
  return (
    <div className="iu-fade-in fixed inset-0 z-[70] bg-[#050507]">
      {children}
    </div>
  );
}

export default CinematicTransition;
