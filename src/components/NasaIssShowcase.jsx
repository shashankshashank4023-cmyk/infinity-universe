import React, { useEffect, useState } from 'react';
import {
  Compass,
  Gauge,
  Globe2,
  Layers,
  Orbit,
  Radio,
  RefreshCw,
  Satellite,
  Users,
} from 'lucide-react';
import NASADataService from '../services/NASADataService';

const ISS_MODULES = [
  {
    name: 'Zarya & Zvezda (Russian Orbital Segment)',
    role: 'Propulsion, power storage, attitude control & crew living quarters',
    year: '1998 / 2000',
  },
  {
    name: 'Destiny & Columbus Laboratories',
    role: 'Primary NASA & ESA microgravity biology, physics & fluid research labs',
    year: '2001 / 2008',
  },
  {
    name: 'Kibo (JEM) & Exposed Facility',
    role: 'JAXA pressurized lab with robotic arm & external space-exposure deck',
    year: '2008–2009',
  },
  {
    name: 'Cupola Observatory Dome',
    role: 'Seven-window panoramic Earth observation & Canadarm2 robotics station',
    year: '2010',
  },
  {
    name: 'Integrated Truss & 8 Solar Array Wings',
    role: '109 m structural backbone generating up to ~120 kW (plus iROSA upgrades)',
    year: '2000–2024',
  },
];

export function NasaIssShowcase({ issTelemetry, onRefreshIss, onLaunchIss3D }) {
  const [issHub, setIssHub] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadHub = async () => {
    setLoading(true);
    try {
      const data = await NASADataService.getISSHub();
      setIssHub(data);
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHub();
  }, []);

  const livePos = issTelemetry?.data;
  const crew = issHub?.data?.crew || [];
  const gallery = issHub?.data?.gallery || [];

  return (
    <section id="nasa-iss" className="mx-auto max-w-[1480px] py-4">
      <div className="glass-panel overflow-hidden rounded-3xl border border-[#E8B85D]/20">
        {/* Top Banner: Realistic ISS Visual + Live Telemetry */}
        <div className="grid lg:grid-cols-[1.1fr_1fr]">
          <div className="relative min-h-[290px] overflow-hidden bg-[#050507]">
            <img
              src="/images/iss-orbit.jpg"
              alt="NASA International Space Station orbiting above Earth"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/35 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E8B85D]/40 bg-[#0C0D12]/85 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#E8B85D] backdrop-blur-md">
                  <Satellite className="h-3.5 w-3.5" />
                  NASA / Partner Orbital Laboratory
                </div>
                <h2 className="mt-2 font-display text-xl font-bold tracking-tight text-[#FAF7F0] sm:text-2xl">
                  International Space Station (ISS)
                </h2>
              </div>

              <button
                type="button"
                onClick={onLaunchIss3D}
                className="av-btn-primary inline-flex items-center gap-2 rounded-full px-4 py-2 font-display text-xs font-bold transition"
              >
                <Orbit className="h-4 w-4" />
                Track ISS in 3D
              </button>
            </div>
          </div>

          {/* Right Live Telemetry & Core Specs */}
          <div className="flex flex-col justify-between p-5 sm:p-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                    issTelemetry?.isFallback
                      ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40'
                      : 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40'
                  }`}
                >
                  <Radio className="h-3 w-3" />
                  {issTelemetry?.isFallback
                    ? 'Reference Baseline (Offline)'
                    : 'Live Orbital Telemetry'}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    onRefreshIss?.();
                    loadHub();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#FAF7F0]/15 bg-white/5 px-2.5 py-1 text-[11px] text-[#FAF7F0] hover:border-[#E8B85D]/50"
                >
                  <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
                  Refresh ISS
                </button>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[#A39F96]">
                Spanning <strong className="text-[#FAF7F0]">109 meters</strong> end-to-end (~420 metric
                tons), the ISS orbits Earth at <strong className="text-[#FAF7F0]">51.64°</strong>{' '}
                inclination every <strong className="text-[#FAF7F0]">~92.9 minutes</strong>, experiencing
                16 sunrises and sunsets daily while hosting continuous human microgravity research
                since November 2000.
              </p>

              {/* Live Coordinates Grid */}
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  ['Latitude', livePos ? `${livePos.latitude}°` : '—', Globe2],
                  ['Longitude', livePos ? `${livePos.longitude}°` : '—', Compass],
                  ['Altitude', livePos ? `${livePos.altitude} km` : '418 km', Layers],
                  [
                    'Velocity',
                    livePos ? `${Math.round(livePos.velocity).toLocaleString()} km/h` : '27,580 km/h',
                    Gauge,
                  ],
                ].map(([label, value, Icon]) => (
                  <div
                    key={label}
                    className="rounded-xl border border-[#FAF7F0]/10 bg-[#050507]/75 p-2.5"
                  >
                    <div className="flex items-center gap-1 text-[10px] uppercase text-[#A39F96]">
                      <Icon className="h-3 w-3 text-[#E8B85D]" />
                      {label}
                    </div>
                    <div className="mt-1 font-mono text-xs font-semibold text-[#F5D06B]">{value}</div>
                  </div>
                ))}
              </div>
              {issTelemetry?.fetchedAt && (
                <div className="mt-2 font-mono text-[10px] text-[#A39F96]">
                  Telemetry Timestamp: {new Date(issTelemetry.fetchedAt).toLocaleString()} ·
                  Visibility: {livePos?.visibility || 'unknown'}
                </div>
              )}
            </div>

            {/* Active Expedition Crew (Open-Notify Live when online) */}
            <div className="mt-5 rounded-xl border border-[#FAF7F0]/10 bg-[#050507]/65 p-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FAF7F0]">
                  <Users className="h-3.5 w-3.5 text-[#E8B85D]" />
                  ISS Crew Feed ({crew.length > 0 ? `${crew.length} aboard` : 'Expedition Roster'})
                </div>
                <span className="font-mono text-[10px] text-[#A39F96]">
                  {issHub?.data?.crewSource === 'live' ? 'Open-Notify Live' : 'Archive Roster'}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {crew.length > 0 ? (
                  crew.map((member) => (
                    <span
                      key={member.name}
                      className="rounded-full border border-[#E8B85D]/30 bg-[#151720] px-2.5 py-0.5 text-[11px] text-[#FAF7F0]"
                    >
                      {member.name}
                    </span>
                  ))
                ) : (
                  <span className="text-[11px] text-[#A39F96]">
                    Continuous crewed expeditions (NASA, Roscosmos, ESA, JAXA, CSA).
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Modules + Real NASA ISS Image Gallery */}
        <div className="grid gap-6 border-t border-[#FAF7F0]/10 p-5 sm:p-7 lg:grid-cols-2">
          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-[#E8B85D]">
              ISS Structural Architecture & Key Modules
            </h3>
            <div className="mt-3 space-y-2">
              {ISS_MODULES.map((m) => (
                <div
                  key={m.name}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#FAF7F0]/10 bg-[#050507]/60 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#FAF7F0]">{m.name}</div>
                    <div className="mt-0.5 text-[11px] text-[#A39F96]">{m.role}</div>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-[#E8B85D]">{m.year}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-[#E86A42]">
                Official NASA ISS Photography
              </h3>
              <span className="font-mono text-[10px] text-slate-400">
                {issHub?.provider || 'NASA Image Library'}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {gallery.slice(0, 6).map((item) => (
                <div
                  key={item.nasaId || item.title}
                  className="group overflow-hidden rounded-xl border border-white/10 bg-slate-950"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    onError={(e) => {
                      e.currentTarget.src = '/images/iss-orbit.jpg';
                    }}
                    className="h-24 w-full object-cover transition duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="p-2">
                    <div className="line-clamp-1 text-[11px] font-medium text-slate-200">
                      {item.title}
                    </div>
                    <div className="font-mono text-[10px] text-slate-500">{item.date}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default NasaIssShowcase;
