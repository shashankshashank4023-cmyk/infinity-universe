import React from 'react';
import {
  Camera,
  Eye,
  EyeOff,
  Info,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Tag,
  X,
} from 'lucide-react';

export function ViewerControls({
  object,
  cameraMode,
  onChangeCameraMode,
  isPaused,
  onTogglePause,
  speed,
  onChangeSpeed,
  showLabels,
  onToggleLabels,
  showOrbits,
  onToggleOrbits,
  infoOpen,
  onToggleInfo,
  quality,
  onChangeQuality,
  isFullscreen,
  onToggleFullscreen,
  onResetCamera,
  onClose,
  extraControls = null,
}) {
  return (
    <>
      {/* Top Bar: Object Title + Camera Shots + Close */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex flex-wrap items-start justify-between gap-3 p-4 sm:p-6">
        <div className="av-hud pointer-events-auto flex items-center gap-3 rounded-2xl px-4 py-2.5">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#E8B85D]">
              {object?.classification || object?.type || object?.orbitType || object?.category || '3D MODEL'}
            </div>
            <h2 className="font-display text-sm font-bold tracking-tight text-[#FAF7F0] sm:text-base">
              {object?.name}
            </h2>
          </div>
          {object?.category === 'planet' && (
            <span className="hidden rounded-full border border-[#E8B85D]/35 bg-[#151720] px-2.5 py-0.5 font-mono text-[9px] text-[#E8B85D] md:inline">
              {object.id === 'sun' ? 'GLSL PHOTOSPHERE' : '2K NASA MAPS'}
            </span>
          )}
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {/* Overview vs Surface Close-Up Camera Switch */}
          <div className="av-hud flex items-center gap-1 rounded-full p-1">
            <button
              type="button"
              onClick={() => onChangeCameraMode('overview')}
              className={`flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium transition ${
                cameraMode === 'overview'
                  ? 'bg-[#FAF7F0] font-semibold text-[#050507]'
                  : 'text-[#A39F96] hover:text-[#FAF7F0]'
              }`}
            >
              <Camera className="h-3 w-3" />
              Overview
            </button>
            <button
              type="button"
              onClick={() => onChangeCameraMode('closeup')}
              className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                cameraMode === 'closeup'
                  ? 'bg-[#E8B85D] font-semibold text-[#050507]'
                  : 'text-[#A39F96] hover:text-[#FAF7F0]'
              }`}
            >
              Close-Up
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleInfo}
            className={`flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium backdrop-blur-md transition ${
              infoOpen
                ? 'border-[#E8B85D]/60 bg-[#151720] text-[#E8B85D]'
                : 'border-[#FAF7F0]/15 bg-[#0C0D12]/85 text-[#FAF7F0] hover:border-[#E8B85D]/50'
            }`}
          >
            <Info className="h-3.5 w-3.5" />
            <span>Scientific Data</span>
          </button>

          <button
            type="button"
            onClick={onResetCamera}
            className="rounded-full border border-[#FAF7F0]/15 bg-[#0C0D12]/85 p-2 text-[#FAF7F0] backdrop-blur-md transition hover:border-[#E8B85D]/50"
            title="Reset Camera"
            aria-label="Reset Camera"
          >
            <RotateCcw className="h-4 w-4 text-[#E8B85D]" />
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            className="rounded-full border border-[#FAF7F0]/15 bg-[#0C0D12]/85 p-2 text-[#FAF7F0] backdrop-blur-md transition hover:border-[#E8B85D]/50"
            title="Toggle Fullscreen"
            aria-label="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 rounded-full border border-[#FAF7F0]/15 bg-[#151720]/90 px-3.5 py-2 text-xs font-semibold text-[#FAF7F0] backdrop-blur-md transition hover:border-[#E86A42] hover:bg-[#E86A42]/20"
            aria-label="Close 3D Viewer"
          >
            <X className="h-4 w-4" />
            <span className="hidden sm:inline">Back to Gallery</span>
          </button>
        </div>
      </div>

      {/* Bottom Dock: Simulation Playback + Category Controls + Interaction Hints */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2 p-4 sm:p-5">
        <div className="av-hud pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full px-4 py-2">
          <button
            type="button"
            onClick={onTogglePause}
            className="flex items-center gap-1 rounded-full bg-[#151720] px-3 py-1 text-[11px] font-medium text-[#FAF7F0] hover:bg-[#E8B85D]/20"
          >
            {isPaused ? <Play className="h-3 w-3 text-[#E8B85D]" /> : <Pause className="h-3 w-3 text-[#E8B85D]" />}
            <span>{isPaused ? 'Play' : 'Pause'}</span>
          </button>

          <label className="flex items-center gap-1.5 text-[11px] text-[#A39F96]">
            <span className="font-mono text-[#FAF7F0]">{speed.toFixed(1)}×</span>
            <input
              type="range"
              min="0.2"
              max="3"
              step="0.2"
              value={speed}
              onChange={(e) => onChangeSpeed(Number(e.target.value))}
              className="w-16 accent-[#E8B85D]"
            />
          </label>

          <button
            type="button"
            onClick={onToggleLabels}
            className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] transition ${
              showLabels
                ? 'border-[#E8B85D]/55 bg-[#151720] text-[#E8B85D]'
                : 'border-[#FAF7F0]/12 text-[#A39F96] hover:text-[#FAF7F0]'
            }`}
          >
            <Tag className="h-3 w-3" />
            <span>Hotspots</span>
          </button>

          {typeof showOrbits === 'boolean' && (
            <button
              type="button"
              onClick={onToggleOrbits}
              className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] transition ${
                showOrbits
                  ? 'border-[#E8B85D]/55 bg-[#151720] text-[#FAF7F0]'
                  : 'border-[#FAF7F0]/12 text-[#A39F96]'
              }`}
            >
              {showOrbits ? <Eye className="h-3 w-3 text-[#E8B85D]" /> : <EyeOff className="h-3 w-3" />}
              <span>Orbits</span>
            </button>
          )}

          {extraControls}

          <select
            aria-label="GPU Rendering Quality"
            value={quality}
            onChange={(e) => onChangeQuality(e.target.value)}
            className="rounded-full border border-[#FAF7F0]/12 bg-[#050507] px-2.5 py-1 font-mono text-[10px] text-[#FAF7F0] focus:outline-none"
          >
            <option value="auto">Auto (Adaptive)</option>
            <option value="high">High (Bloom + HDR)</option>
            <option value="balanced">Balanced</option>
            <option value="eco">Mobile Eco</option>
          </select>
        </div>

        <div className="font-mono text-[10px] tracking-[0.18em] text-[#A39F96]/80">
          DRAG TO ROTATE · SCROLL / PINCH TO ZOOM · RIGHT-DRAG TO PAN
        </div>
      </div>
    </>
  );
}

export default ViewerControls;
