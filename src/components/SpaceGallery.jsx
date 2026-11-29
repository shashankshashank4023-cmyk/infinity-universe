import React, { memo } from 'react';
import { ArrowUpRight, Box } from 'lucide-react';
import { ObjectPreview } from './ObjectPreview';

function SpaceGalleryInner({
  title,
  kicker = 'INTERACTIVE 3D COLLECTION',
  description,
  objects = [],
  onOpenViewer,
  filterCategories = null,
  activeFilter = 'all',
  onChangeFilter = null,
  featuredFirst = false,
}) {
  return (
    <section className="mx-auto max-w-[1480px] px-5 py-12 sm:px-8 lg:px-14">
      {/* Header & Optional Filter Bar */}
      {(title || filterCategories) && (
        <div className="mb-9 flex flex-wrap items-end justify-between gap-5 border-b border-[#FAF7F0]/10 pb-6">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E8B85D]">
              {kicker}
            </div>
            {title && (
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#FAF7F0] sm:text-4xl">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#A39F96]">
                {description}
              </p>
            )}
          </div>

          {filterCategories && onChangeFilter && (
            <div className="flex flex-wrap gap-1.5">
              {filterCategories.map(([key, label]) => {
                const active = activeFilter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onChangeFilter(key)}
                    className={`rounded-full px-3.5 py-1.5 font-display text-xs font-medium transition ${
                      active
                        ? 'border border-[#E8B85D]/55 bg-[#151720] text-[#E8B85D]'
                        : 'border border-[#FAF7F0]/10 bg-[#0C0D12] text-[#A39F96] hover:text-[#FAF7F0]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Museum Gallery Grid (Zero JS Scroll-Observer Overhead on Mobile) */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {objects.map((obj, idx) => {
          const isWideHero = featuredFirst && idx === 0 && objects.length > 2;
          return (
            <button
              key={obj.id}
              type="button"
              onClick={() => onOpenViewer(obj)}
              className={`group glass-panel flex flex-col overflow-hidden rounded-2xl text-left transition duration-300 hover:-translate-y-1 hover:border-[#E8B85D]/50 ${
                isWideHero ? 'sm:col-span-2 lg:col-span-2' : ''
              }`}
            >
              {/* Preview Photograph / Sunlit Globe Render */}
              <div
                className={`relative w-full overflow-hidden ${
                  isWideHero ? 'aspect-[16/9] lg:aspect-[21/10]' : 'aspect-[16/10]'
                }`}
              >
                <ObjectPreview object={obj} className="h-full w-full" />

                {/* Top Category & Explore in 3D Pill */}
                <div className="pointer-events-none absolute inset-x-3.5 top-3.5 flex items-center justify-between gap-2">
                  <span
                    className="rounded-full border px-2.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-widest"
                    style={{
                      backgroundColor: 'rgba(5, 5, 7, 0.85)',
                      borderColor: `${obj.accent || '#E8B85D'}55`,
                      color: obj.accent || '#E8B85D',
                    }}
                  >
                    {obj.classification || obj.type || obj.orbitType || obj.category}
                  </span>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FAF7F0]/20 bg-[#050507]/85 px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#FAF7F0] transition group-hover:border-[#E8B85D] group-hover:bg-[#E8B85D] group-hover:text-[#050507]">
                    <Box className="h-3 w-3" />
                    Explore in 3D
                  </span>
                </div>
              </div>

              {/* Editorial Card Copy */}
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-base font-bold tracking-tight text-[#FAF7F0] transition group-hover:text-[#E8B85D] sm:text-lg">
                      {obj.name}
                    </h3>
                    <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-[#A39F96] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#E8B85D]" />
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#A39F96]">
                    {obj.discoveries?.[0] || obj.missionDetails || obj.subtitle}
                  </p>
                </div>

                {obj.facts?.distanceFromSun && (
                  <div className="mt-4 flex items-center justify-between border-t border-[#FAF7F0]/8 pt-3 font-mono text-[10px] text-[#A39F96]">
                    <span>DISTANCE</span>
                    <span className="text-[#FAF7F0]">{obj.facts.distanceFromSun.split(' (')[0]}</span>
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export const SpaceGallery = memo(SpaceGalleryInner);
export default SpaceGallery;
