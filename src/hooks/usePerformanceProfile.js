import { useEffect, useState } from 'react';

// Detects device hardware capability, touchscreens & browser tab visibility to scale WebGL
// particle counts, max DPR, shader raymarch steps, and keep mobile smooth at high FPS.
export function usePerformanceProfile(overrideMode = 'auto') {
  const [isTabVisible, setIsTabVisible] = useState(() =>
    typeof document === 'undefined' ? true : !document.hidden
  );
  const [hardwareTier, setHardwareTier] = useState('balanced');

  useEffect(() => {
    const computeTier = () => {
      if (typeof window === 'undefined') return 'high';
      const isCoarsePointer = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
      const isMobile = window.innerWidth < 768 || isCoarsePointer;
      const cores = navigator.hardwareConcurrency || 4;
      const mem = navigator.deviceMemory || 4;
      if (isMobile || cores <= 2 || mem <= 2) return 'eco';
      if (window.innerWidth < 1100 || cores <= 4 || mem <= 4) return 'balanced';
      return 'high';
    };

    setHardwareTier(computeTier());

    const onVisibility = () => setIsTabVisible(!document.hidden);
    const onResize = () => setHardwareTier(computeTier());

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const effectiveTier = overrideMode === 'auto' ? hardwareTier : overrideMode;

  return {
    tier: effectiveTier,
    isTabVisible,
    maxDpr: effectiveTier === 'high' ? 1.5 : effectiveTier === 'balanced' ? 1.25 : 1.0,
    enablePostProcessing: effectiveTier === 'high',
    galaxyStarCount: effectiveTier === 'high' ? 100000 : effectiveTier === 'balanced' ? 48000 : 18000,
    backgroundStarCount: effectiveTier === 'high' ? 7500 : effectiveTier === 'balanced' ? 4200 : 1600,
    nebulaSteps: effectiveTier === 'high' ? 36 : effectiveTier === 'balanced' ? 24 : 16,
    blackHoleSteps: effectiveTier === 'high' ? 92 : effectiveTier === 'balanced' ? 76 : 64,
  };
}

export default usePerformanceProfile;
