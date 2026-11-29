import React, { useEffect, useRef, useState } from 'react';

export function CosmicCursor() {
  const ringRef = useRef(null);
  const dotRef = useRef(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const finePointer = window.matchMedia('(pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reducedMotion.matches) return undefined;

    setEnabled(true);

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let hoveringInteractive = false;
    let visible = false;
    let rafId = 0;

    const tick = () => {
      rafId = 0;
      const dx = mouseX - ringX;
      const dy = mouseY - ringY;
      ringX += dx * 0.22;
      ringY += dy * 0.22;

      if (dotRef.current) {
        dotRef.current.style.opacity = visible ? '1' : '0';
        dotRef.current.style.transform = `translate3d(${mouseX - 2}px, ${mouseY - 2}px, 0)`;
      }
      if (ringRef.current) {
        const scale = hoveringInteractive ? 1.4 : 1;
        ringRef.current.style.opacity = visible ? (hoveringInteractive ? '0.8' : '0.42') : '0';
        ringRef.current.style.borderColor = hoveringInteractive
          ? 'rgba(232, 106, 66, 0.88)'
          : 'rgba(232, 184, 93, 0.58)';
        ringRef.current.style.transform = `translate3d(${ringX - 14}px, ${ringY - 14}px, 0) scale(${scale})`;
      }

      if (visible && (Math.abs(dx) > 0.35 || Math.abs(dy) > 0.35)) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const onMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      visible = true;
      hoveringInteractive = Boolean(
        e.target?.closest?.('button, a, input, select, [role="button"], canvas')
      );
      schedule();
    };

    const onLeave = () => {
      visible = false;
      schedule();
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  if (!enabled) return null;

  return (
    <>
      <div
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[90] h-[28px] w-[28px] rounded-full border transition-colors duration-200"
        style={{ opacity: 0 }}
      />
      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[90] h-[4px] w-[4px] rounded-full bg-[#E8B85D]"
        style={{ opacity: 0 }}
      />
    </>
  );
}

export default CosmicCursor;
