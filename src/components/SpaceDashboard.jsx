import React, { useEffect, useMemo, useState } from 'react';
import * as satellite from 'satellite.js';
import {
  Activity,
  Bookmark,
  Calculator,
  CheckCircle2,
  Clock,
  HelpCircle,
  Radio,
  RefreshCw,
  Ruler,
  Satellite,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  ALL_COSMIC_OBJECTS,
  MISSION_TIMELINE,
  PLANETS,
  QUIZ_QUESTIONS,
  STELLAR_LIFECYCLE,
} from '../data/cosmosCatalog';
import NASADataService from '../services/NASADataService';

function SourceBadge({ payload }) {
  if (!payload) return null;
  const isFallback = payload.isFallback;
  return (
    <div className="flex flex-wrap items-center gap-2 text-[11px]">
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${
          isFallback
            ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40'
            : 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40'
        }`}
      >
        <Radio className="h-3 w-3" />
        {isFallback ? 'Reference Fallback Data' : `Live: ${payload.provider}`}
      </span>
      {payload.fetchedAt && (
        <span className="font-mono text-[10px] text-slate-400">
          Updated {new Date(payload.fetchedAt).toLocaleTimeString()}
        </span>
      )}
    </div>
  );
}

export function SpaceDashboard({
  issTelemetry,
  onRefreshIss,
  bookmarks,
  onSelectObjectFromDashboard,
}) {
  const [activeTab, setActiveTab] = useState('nasa-live');

  // NASA Live Data state
  const [apod, setApod] = useState(null);
  const [neows, setNeows] = useState(null);
  const [marsRover, setMarsRover] = useState(null);
  const [epic, setEpic] = useState(null);
  const [tleData, setTleData] = useState(null);
  const [loadingFeeds, setLoadingFeeds] = useState(false);

  // Planet comparison tool state
  const [planetAId, setPlanetAId] = useState('earth');
  const [planetBId, setPlanetBId] = useState('jupiter');

  // Cosmic Distance & Light-Year converter state
  const [distanceValue, setDistanceValue] = useState(4.2465);
  const [distanceUnit, setDistanceUnit] = useState('ly');

  // Space Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState(null);
  const [score, setScore] = useState(0);
  const [quizCompleted, setQuizCompleted] = useState(false);

  const loadAllFeeds = async () => {
    setLoadingFeeds(true);
    try {
      const [apodRes, neoRes, marsRes, epicRes, tleRes] = await Promise.allSettled([
        NASADataService.getAPOD(),
        NASADataService.getNeoWs(),
        NASADataService.getMarsRoverPhotos(),
        NASADataService.getEPIC(),
        NASADataService.getSatelliteTLEs(),
      ]);
      if (apodRes.status === 'fulfilled') setApod(apodRes.value);
      if (neoRes.status === 'fulfilled') setNeows(neoRes.value);
      if (marsRes.status === 'fulfilled') setMarsRover(marsRes.value);
      if (epicRes.status === 'fulfilled') setEpic(epicRes.value);
      if (tleRes.status === 'fulfilled') setTleData(tleRes.value);
    } finally {
      setLoadingFeeds(false);
    }
  };

  useEffect(() => {
    loadAllFeeds();
  }, []);

  // Propagate real-time orbital positions from TLE elements using satellite.js
  const propagatedSatellites = useMemo(() => {
    if (!tleData?.data) return [];
    const now = new Date();
    return tleData.data.slice(0, 5).map((sat) => {
      try {
        const satrec = satellite.twoline2satrec(sat.tle1, sat.tle2);
        const pv = satellite.propagate(satrec, now);
        if (!pv.position) return { ...sat, error: true };
        const gmst = satellite.gstime(now);
        const geo = satellite.eciToGeodetic(pv.position, gmst);
        const lat = satellite.degreesLat(geo.latitude);
        const lon = satellite.degreesLong(geo.longitude);
        const velKmS = pv.velocity
          ? Math.hypot(pv.velocity.x, pv.velocity.y, pv.velocity.z)
          : null;
        return {
          ...sat,
          lat: Number.isFinite(lat) ? lat.toFixed(2) : '—',
          lon: Number.isFinite(lon) ? lon.toFixed(2) : '—',
          altKm: Number.isFinite(geo.height) ? geo.height.toFixed(1) : '—',
          speedKph: velKmS ? Math.round(velKmS * 3600).toLocaleString() : '—',
        };
      } catch {
        return { ...sat, error: true };
      }
    });
  }, [tleData]);

  // Cosmic distance conversion math
  const distanceConversions = useMemo(() => {
    const val = Math.max(0, Number(distanceValue) || 0);
    const KM_PER_AU = 149597870.7;
    const KM_PER_LY = 9.4607304725808e12;
    const KM_PER_PC = 3.08567758149137e13;

    let km = val;
    if (distanceUnit === 'au') km = val * KM_PER_AU;
    else if (distanceUnit === 'ly') km = val * KM_PER_LY;
    else if (distanceUnit === 'pc') km = val * KM_PER_PC;

    const au = km / KM_PER_AU;
    const ly = km / KM_PER_LY;
    const pc = km / KM_PER_PC;
    const lightMinutes = km / (299792.458 * 60);
    const voyagerYears = km / (17.0 * 31557600); // ~17 km/s

    return {
      km: km.toExponential(3),
      au: au < 1000 ? au.toFixed(3) : au.toExponential(3),
      ly: ly < 1000 ? ly.toFixed(5) : ly.toExponential(3),
      pc: pc < 1000 ? pc.toFixed(5) : pc.toExponential(3),
      lightMinutes:
        lightMinutes < 120
          ? `${lightMinutes.toFixed(2)} min`
          : `${(lightMinutes / 525960).toFixed(4)} light-years`,
      voyagerYears: voyagerYears < 10000 ? `${voyagerYears.toFixed(1)} yrs` : `${voyagerYears.toExponential(2)} yrs`,
    };
  }, [distanceValue, distanceUnit]);

  const planetA = PLANETS.find((p) => p.id === planetAId) || PLANETS[3];
  const planetB = PLANETS.find((p) => p.id === planetBId) || PLANETS[5];

  const bookmarkedObjects = useMemo(
    () => ALL_COSMIC_OBJECTS.filter((obj) => bookmarks.includes(obj.id)),
    [bookmarks]
  );

  const currentQuestion = QUIZ_QUESTIONS[quizIndex];

  return (
    <section id="space-dashboard" className="mx-auto max-w-[1480px] py-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-[#E8B85D]">
            Scientific Telemetry & Calculators
          </div>
          <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#FAF7F0] sm:text-3xl">
            INFINITY UNIVERSE Telemetry Dashboard
          </h2>
        </div>

        {/* Dashboard Section Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            ['nasa-live', 'NASA & Orbital Telemetry', Activity],
            ['compare', 'Planet Compare & Scale', Ruler],
            ['converter', 'Distance & Light-Year Calc', Calculator],
            ['quiz-timeline', 'Quiz, Stellar Cycle & Timeline', HelpCircle],
          ].map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 rounded-full px-4 py-2 font-display text-xs font-medium transition ${
                activeTab === id
                  ? 'border border-[#E8B85D]/55 bg-[#151720] text-[#FAF7F0]'
                  : 'border border-[#FAF7F0]/10 bg-[#0C0D12] text-[#A39F96] hover:text-[#FAF7F0]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 text-[#E8B85D]" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: NASA & LIVE SPACE DATA */}
      {activeTab === 'nasa-live' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FAF7F0]/10 bg-[#0C0D12]/70 px-4 py-3">
            <p className="text-xs text-[#A39F96]">
              All NASA API requests execute securely through the Express backend proxy (`server/index.js`).
              If upstream APIs are offline or rate-limited, clearly tagged reference samples are shown.
            </p>
            <button
              type="button"
              onClick={() => {
                loadAllFeeds();
                onRefreshIss?.();
              }}
              disabled={loadingFeeds}
              className="flex items-center gap-1.5 rounded-lg border border-[#E8B85D]/40 bg-[#E8B85D]/15 px-3 py-1.5 text-xs font-medium text-[#F5D06B] hover:bg-[#E8B85D]/25 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingFeeds ? 'animate-spin' : ''}`} />
              Refresh Feeds
            </button>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* APOD */}
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-[#FAF7F0]">
                  Astronomy Picture of the Day (APOD)
                </h3>
                <SourceBadge payload={apod} />
              </div>
              {apod?.data ? (
                <div className="mt-4 space-y-3">
                  {apod.data.url && apod.data.media_type === 'image' && (
                    <img
                      src={apod.data.url}
                      alt={apod.data.title}
                      onError={(e) => {
                        e.currentTarget.src = '/images/deep-space.jpg';
                      }}
                      className="h-56 w-full rounded-xl object-cover ring-1 ring-white/10"
                      loading="lazy"
                    />
                  )}
                  <div className="flex items-center justify-between text-xs text-[#E8B85D]">
                    <span className="font-semibold">{apod.data.title}</span>
                    <span className="font-mono text-slate-400">{apod.data.date}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">{apod.data.explanation}</p>
                </div>
              ) : (
                <p className="mt-4 text-xs text-slate-400">Loading NASA APOD...</p>
              )}
            </div>

            {/* Live ISS + CelesTrak TLE Propagation */}
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
                  <Satellite className="h-4 w-4 text-cyan-400" />
                  ISS Live Telemetry & TLE Orbits
                </h3>
                <SourceBadge payload={issTelemetry} />
              </div>

              {issTelemetry?.data && (
                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    ['Latitude', `${issTelemetry.data.latitude}°`],
                    ['Longitude', `${issTelemetry.data.longitude}°`],
                    ['Altitude', `${issTelemetry.data.altitude} km`],
                    ['Velocity', `${Math.round(issTelemetry.data.velocity).toLocaleString()} km/h`],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-xl border border-white/10 bg-slate-950/60 p-2.5">
                      <div className="text-[10px] uppercase text-slate-400">{k}</div>
                      <div className="mt-0.5 font-mono text-xs font-semibold text-cyan-200">{v}</div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    SGP4 Propagated Stations (satellite.js)
                  </span>
                  <SourceBadge payload={tleData} />
                </div>
                <div className="overflow-x-auto rounded-xl border border-white/10">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-white/5 text-[10px] uppercase text-slate-400">
                      <tr>
                        <th className="px-3 py-2">Object</th>
                        <th className="px-3 py-2">NORAD</th>
                        <th className="px-3 py-2">Lat / Lon</th>
                        <th className="px-3 py-2">Alt (km)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-slate-200">
                      {propagatedSatellites.map((sat) => (
                        <tr key={sat.noradId}>
                          <td className="px-3 py-2 font-medium">{sat.name}</td>
                          <td className="px-3 py-2 font-mono text-slate-400">{sat.noradId}</td>
                          <td className="px-3 py-2 font-mono">
                            {sat.lat}°, {sat.lon}°
                          </td>
                          <td className="px-3 py-2 font-mono">{sat.altKm}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* NASA NeoWs */}
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-white">
                  Near-Earth Objects (NASA NeoWs)
                </h3>
                <SourceBadge payload={neows} />
              </div>
              <div className="mt-4 space-y-2.5">
                {(neows?.data?.near_earth_objects || []).slice(0, 5).map((neo) => (
                  <div
                    key={neo.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-950/55 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-white">{neo.name}</div>
                      <div className="text-[11px] text-slate-400">
                        Approach: {neo.close_approach_date} · Diameter:{' '}
                        {neo.estimated_diameter_km_min}–{neo.estimated_diameter_km_max} km
                      </div>
                    </div>
                    <div className="text-right">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          neo.is_potentially_hazardous_asteroid
                            ? 'bg-rose-500/20 text-rose-200'
                            : 'bg-slate-700/60 text-slate-300'
                        }`}
                      >
                        {neo.is_potentially_hazardous_asteroid ? 'PHA Tracked' : 'Non-Hazardous'}
                      </span>
                      <div className="mt-1 font-mono text-[11px] text-[#E8B85D]">
                        {Number(neo.miss_distance_km).toLocaleString()} km miss
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Mars Rover & EPIC */}
            <div className="glass-panel space-y-5 rounded-2xl p-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-white">
                    Mars Rover Telemetry (Curiosity)
                  </h3>
                  <SourceBadge payload={marsRover} />
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {(marsRover?.data?.photos || []).slice(0, 2).map((photo) => (
                    <div
                      key={photo.id}
                      className="rounded-xl border border-white/10 bg-slate-950/55 p-3 text-xs"
                    >
                      {photo.img_src && (
                        <img
                          src={photo.img_src}
                          alt={`Mars Curiosity Sol ${photo.sol}`}
                          className="mb-2 h-32 w-full rounded-lg object-cover"
                          loading="lazy"
                        />
                      )}
                      <div className="font-semibold text-orange-200">
                        Sol {photo.sol} · {photo.camera}
                      </div>
                      <div className="text-[11px] text-slate-400">Earth Date: {photo.earth_date}</div>
                      {photo.description && (
                        <p className="mt-1 text-[11px] text-slate-300">{photo.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-white/10 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-semibold text-white">
                    NASA DSCOVR EPIC (L1 Earth View)
                  </h4>
                  <SourceBadge payload={epic} />
                </div>
                {epic?.data && (
                  <div className="mt-2 flex items-center gap-3 text-xs text-slate-300">
                    {epic.data.image_url && (
                      <img
                        src={epic.data.image_url}
                        alt="NASA EPIC Earth"
                        onError={(e) => {
                          e.currentTarget.src = '/images/earth-moon.jpg';
                        }}
                        className="h-16 w-16 rounded-full object-cover ring-1 ring-[#E8B85D]/40"
                        loading="lazy"
                      />
                    )}
                    <div>
                      <div className="font-mono text-[11px] text-[#E8B85D]">{epic.data.date}</div>
                      <p className="mt-0.5 text-[11px] text-slate-300">{epic.data.caption}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PLANET COMPARISON & SOLAR SYSTEM SCALE */}
      {activeTab === 'compare' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="glass-panel rounded-2xl p-5">
            <h3 className="font-display text-lg font-semibold text-white">
              Planet Comparison Tool
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <select
                value={planetAId}
                onChange={(e) => setPlanetAId(e.target.value)}
                className="rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                {PLANETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                value={planetBId}
                onChange={(e) => setPlanetBId(e.target.value)}
                className="rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                {PLANETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4 overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/5 text-[10px] uppercase text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Property</th>
                    <th className="px-3 py-2 text-[#E8B85D]">{planetA.name}</th>
                    <th className="px-3 py-2 text-[#E86A42]">{planetB.name}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-slate-200">
                  {[
                    ['Distance from Sun', 'distanceFromSun'],
                    ['Diameter', 'diameterKm'],
                    ['Mass', 'mass'],
                    ['Surface Gravity', 'gravity'],
                    ['Orbital Period', 'orbitalPeriod'],
                    ['Rotation Period', 'rotationPeriod'],
                    ['Temperature', 'temperature'],
                    ['Known Moons', 'knownMoons'],
                  ].map(([label, key]) => (
                    <tr key={key}>
                      <td className="px-3 py-2 text-slate-400">{label}</td>
                      <td className="px-3 py-2 font-mono">{planetA.facts[key]}</td>
                      <td className="px-3 py-2 font-mono">{planetB.facts[key]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5">
            <h3 className="font-display text-lg font-semibold text-white">
              Solar System True Scale Comparison
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              True relative planetary diameters (Earth = 12,742 km) vs AU distance from the Sun.
            </p>
            <div className="mt-4 space-y-2.5">
              {[
                ['Mercury', 4879, 0.39, '#94a3b8'],
                ['Venus', 12104, 0.72, '#eab308'],
                ['Earth', 12742, 1.0, '#38bdf8'],
                ['Mars', 6779, 1.52, '#f97316'],
                ['Jupiter', 139820, 5.2, '#fb923c'],
                ['Saturn', 116460, 9.58, '#fde047'],
                ['Uranus', 50724, 19.19, '#67e8f9'],
                ['Neptune', 49244, 30.07, '#3b82f6'],
              ].map(([name, diamKm, au, color]) => {
                const pct = Math.max(3, (diamKm / 139820) * 100);
                return (
                  <div key={name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-white">{name}</span>
                      <span className="font-mono text-slate-400">
                        {diamKm.toLocaleString()} km · {au} AU
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: COSMIC DISTANCE CALCULATOR & LIGHT-YEAR CONVERTER */}
      {activeTab === 'converter' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="glass-panel rounded-2xl p-5">
            <h3 className="font-display text-lg font-semibold text-white">
              Cosmic Distance & Light-Year Converter
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Convert between kilometers, Astronomical Units (AU), light-years (ly), and parsecs (pc).
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <input
                type="number"
                min="0"
                step="any"
                value={distanceValue}
                onChange={(e) => setDistanceValue(e.target.value)}
                className="flex-1 rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 font-mono text-sm text-white"
              />
              <select
                value={distanceUnit}
                onChange={(e) => setDistanceUnit(e.target.value)}
                className="rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
              >
                <option value="ly">Light-Years (ly)</option>
                <option value="au">Astronomical Units (AU)</option>
                <option value="pc">Parsecs (pc)</option>
                <option value="km">Kilometers (km)</option>
              </select>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {[
                ['Earth–Moon', 0.00257, 'au'],
                ['Sun–Neptune', 30.07, 'au'],
                ['Proxima Centauri', 4.2465, 'ly'],
                ['Sagittarius A*', 26670, 'ly'],
                ['Andromeda (M31)', 2537000, 'ly'],
              ].map(([label, v, u]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    setDistanceValue(v);
                    setDistanceUnit(u);
                  }}
                  className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-[#A39F96] hover:border-[#E8B85D]/50 hover:text-[#FAF7F0]"
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              {[
                ['Kilometers', distanceConversions.km],
                ['Astronomical Units', `${distanceConversions.au} AU`],
                ['Light-Years', `${distanceConversions.ly} ly`],
                ['Parsecs', `${distanceConversions.pc} pc`],
                ['Light Travel Time', distanceConversions.lightMinutes],
                ['Voyager 1 (~17 km/s)', distanceConversions.voyagerYears],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-white/10 bg-[#050507]/70 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-[#A39F96]">{label}</div>
                  <div className="mt-1 font-mono text-sm font-semibold text-[#F5D06B]">{value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Bookmarked Celestial Objects */}
          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-center gap-2">
              <Bookmark className="h-4 w-4 text-[#E8B85D]" />
              <h3 className="font-display text-lg font-semibold text-[#FAF7F0]">
                Bookmarked Celestial Objects ({bookmarkedObjects.length})
              </h3>
            </div>
            {bookmarkedObjects.length === 0 ? (
              <p className="mt-4 text-xs text-[#A39F96]">
                No bookmarks yet. Click the bookmark icon on any object in the Telemetry Inspector
                to save your favorite worlds, stars, or galaxies here.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {bookmarkedObjects.map((obj) => (
                  <button
                    key={obj.id}
                    type="button"
                    onClick={() => onSelectObjectFromDashboard?.(obj)}
                    className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#050507]/70 px-3.5 py-2.5 text-left transition hover:border-[#E8B85D]/50"
                  >
                    <div>
                      <div className="text-sm font-semibold text-[#FAF7F0]">{obj.name}</div>
                      <div className="text-xs text-[#A39F96]">{obj.subtitle}</div>
                    </div>
                    <span className="text-xs text-[#E8B85D]">Focus 3D →</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: QUIZ, STELLAR LIFE CYCLE & TIMELINE */}
      {activeTab === 'quiz-timeline' && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Interactive Space Quiz */}
          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#FAF7F0]">Astrophysics Quiz</h3>
              <span className="rounded-full bg-[#E8B85D]/20 px-2.5 py-0.5 font-mono text-xs text-[#F5D06B]">
                Score: {score}/{QUIZ_QUESTIONS.length}
              </span>
            </div>

            {quizCompleted ? (
              <div className="mt-6 space-y-4 text-center">
                <div className="font-display text-3xl font-bold text-[#E8B85D]">
                  {score} / {QUIZ_QUESTIONS.length}
                </div>
                <p className="text-xs text-[#A39F96]">
                  Quiz completed! Reset to test your knowledge again.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuizIndex(0);
                    setSelectedChoice(null);
                    setScore(0);
                    setQuizCompleted(false);
                  }}
                  className="rounded-xl bg-[#E8B85D]/20 px-4 py-2 text-xs font-semibold text-[#FAF7F0] ring-1 ring-[#E8B85D]/50"
                >
                  Restart Quiz
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="text-[11px] font-mono text-[#A39F96]">
                  Question {quizIndex + 1} of {QUIZ_QUESTIONS.length}
                </div>
                <p className="text-sm font-medium text-[#FAF7F0]">{currentQuestion.question}</p>
                <div className="space-y-2">
                  {currentQuestion.options.map((opt, idx) => {
                    const answered = selectedChoice !== null;
                    const isCorrect = idx === currentQuestion.answerIndex;
                    const isChosen = idx === selectedChoice;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={answered}
                        onClick={() => {
                          setSelectedChoice(idx);
                          if (isCorrect) setScore((s) => s + 1);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                          !answered
                            ? 'border-white/10 bg-white/5 text-[#FAF7F0] hover:border-[#E8B85D]/50'
                            : isCorrect
                              ? 'border-emerald-400/60 bg-emerald-950/40 text-emerald-200'
                              : isChosen
                                ? 'border-rose-400/60 bg-rose-950/40 text-rose-200'
                                : 'border-white/10 bg-white/[0.02] text-[#A39F96]'
                        }`}
                      >
                        <span>{opt}</span>
                        {answered && isCorrect && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                        {answered && isChosen && !isCorrect && (
                          <XCircle className="h-4 w-4 text-rose-400" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedChoice !== null && (
                  <div className="space-y-2 pt-2">
                    <p className="rounded-lg bg-[#050507]/75 p-2.5 text-[11px] text-[#A39F96]">
                      {currentQuestion.explanation}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (quizIndex + 1 >= QUIZ_QUESTIONS.length) {
                          setQuizCompleted(true);
                        } else {
                          setQuizIndex((i) => i + 1);
                          setSelectedChoice(null);
                        }
                      }}
                      className="w-full rounded-xl bg-[#E8B85D]/20 py-2 text-xs font-semibold text-[#FAF7F0] ring-1 ring-[#E8B85D]/40"
                    >
                      {quizIndex + 1 >= QUIZ_QUESTIONS.length ? 'Finish Quiz' : 'Next Question'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Stellar Life Cycle Visualization */}
          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#E8B85D]" />
              <h3 className="font-display text-lg font-semibold text-[#FAF7F0]">Stellar Life Cycle</h3>
            </div>
            <div className="mt-4 space-y-2.5">
              {STELLAR_LIFECYCLE.map((step) => (
                <div
                  key={step.stage}
                  className="rounded-xl border border-white/10 bg-[#050507]/60 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#F5D06B]">{step.stage}</span>
                    <span className="font-mono text-[10px] text-[#A39F96]">{step.massRange}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#A39F96]">{step.summary}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Space Mission Timeline */}
          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#E86A42]" />
              <h3 className="font-display text-lg font-semibold text-[#FAF7F0]">
                Space Exploration Timeline
              </h3>
            </div>
            <div className="mt-4 max-h-[430px] space-y-3 overflow-y-auto pr-1">
              {MISSION_TIMELINE.map((m) => (
                <div key={m.year} className="relative border-l border-[#E8B85D]/35 pl-3.5">
                  <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#E8B85D]" />
                  <div className="font-mono text-[11px] font-semibold text-[#E8B85D]">{m.year}</div>
                  <div className="text-xs font-semibold text-[#FAF7F0]">{m.title}</div>
                  <p className="text-[11px] text-[#A39F96]">{m.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default SpaceDashboard;
