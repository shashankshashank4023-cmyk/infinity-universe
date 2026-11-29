import React, { useEffect, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { CosmicLoader } from './CosmicLoader';

// Dual-purpose loading indicator:
// 1. Live Three.js asset loading progress bar overlay inside 3D viewers (auto-hides immediately when no pending downloads)
// 2. Full-screen boot splash screen
export function LoadingExperience({ inline = false, objectName = '', visible = true }) {
  const { active, progress } = useProgress();
  const [smoothPct, setSmoothPct] = useState(12);

  useEffect(() => {
    if (progress > smoothPct) {
      setSmoothPct(Math.round(progress));
    }
  }, [progress, smoothPct]);

  if (!inline) {
    return (
      <CosmicLoader
        visible={visible}
        label={
          objectName
            ? `STREAMING ${objectName.toUpperCase()} 3D ASSETS`
            : 'INFINITY UNIVERSE // DEEP-SPACE 3D OBSERVATORY'
        }
      />
    );
  }

  // GPU procedural scenes (Black Hole, Neutron Star, Nebula, Asteroid, Milky Way) make 0 DefaultLoadingManager HTTP calls.
  // Hiding whenever !active prevents the inline loading overlay from getting stuck at progress=0 on procedural scenes.
  if (!active || progress >= 100) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#050507]/80 backdrop-blur-md">
      <div className="mb-3 h-10 w-10 animate-spin rounded-full border-2 border-[#E8B85D] border-t-transparent" />
      <div className="font-display text-xs font-semibold uppercase tracking-[0.24em] text-[#FAF7F0]">
        Loading {objectName || '3D Scene'}
      </div>
      <div className="mt-3 h-1 w-48 overflow-hidden rounded-full bg-[#151720]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#E86A42] via-[#E8B85D] to-[#F5D06B] transition-all duration-300"
          style={{ width: `${Math.max(15, Math.round(progress || smoothPct))}%` }}
        />
      </div>
      <div className="mt-2 font-mono text-[10px] text-[#A39F96]">
        {Math.max(15, Math.round(progress || smoothPct))}% · PREPARING GEOMETRY & MAPS
      </div>
    </div>
  );
}

export default LoadingExperience;
