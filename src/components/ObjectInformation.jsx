import React from 'react';
import { MapPin, X } from 'lucide-react';
import { ObjectInformationPanel } from './ObjectInformationPanel';

// Reusable Scientific Information Wrapper supporting Surface Hotspot Inspection
export function ObjectInformation({
  object,
  isBookmarked,
  onToggleBookmark,
  onClose,
  activeHotspot = null,
  onClearHotspot,
}) {
  return (
    <div className="flex max-h-full flex-col gap-3">
      {activeHotspot && (
        <div className="glass-panel rounded-2xl border border-[#E8B85D]/40 p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#E8B85D]">
              <MapPin className="h-3.5 w-3.5" />
              Surface Hotspot
            </div>
            {onClearHotspot && (
              <button
                type="button"
                onClick={onClearHotspot}
                className="text-[#A39F96] hover:text-[#FAF7F0]"
                aria-label="Dismiss hotspot note"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="mt-1 font-display text-sm font-semibold text-[#FAF7F0]">
            {activeHotspot.label}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#A39F96]">{activeHotspot.detail}</p>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-hidden">
        <ObjectInformationPanel
          object={object}
          isBookmarked={isBookmarked}
          onToggleBookmark={onToggleBookmark}
          onClose={onClose}
        />
      </div>
    </div>
  );
}

export default ObjectInformation;
