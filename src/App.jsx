import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Compass, Satellite, Sparkles } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { SpaceGallery } from './components/SpaceGallery';
import { Footer } from './components/Footer';
import { CosmicCursor } from './components/CosmicCursor';
import { CosmicLoader } from './components/CosmicLoader';
import {
  ALL_COSMIC_OBJECTS,
  ASTEROID_BELT_OBJECT,
  ASTEROIDS_CATALOG,
  EXOTIC_OBJECTS,
  GALAXIES_AND_NEBULAE,
  MOONS_CATALOG,
  PLANETS,
  SPACECRAFT_CATALOG,
} from './data/cosmosCatalog';
import NASADataService from './services/NASADataService';

// Lazy-load non-initial heavy routes & modals to keep initial Homepage JS bundle lean
const AsteroidsPage = lazy(() => import('./components/AsteroidsPage'));
const Interactive3DViewer = lazy(() => import('./components/Interactive3DViewer'));
const SearchExplorer = lazy(() => import('./components/SearchExplorer'));
const CosmosFilmTheater = lazy(() => import('./components/CosmosFilmTheater'));
const NasaIssShowcase = lazy(() => import('./components/NasaIssShowcase'));
const SpaceDashboard = lazy(() => import('./components/SpaceDashboard'));

const SOLAR_SYSTEM_OVERVIEW_OBJ = {
  id: 'solar-system-overview',
  name: 'Full 3D Solar System Simulation',
  category: 'planet',
  classification: 'Heliocentric Planetary System',
  subtitle: 'Sun, Eight Planets, Moons & Main Asteroid Belt',
  accent: '#E8B85D',
  facts: {
    distanceFromSun: '0 – 30.07 AU (Sun to Neptune)',
    diameterKm: '~9 billion km (Neptune orbit)',
    orbitalPeriod: '88 days (Mercury) to 164.8 years (Neptune)',
    knownMoons: '290+ confirmed planetary moons',
    epistemicStatus: 'Logarithmic orbital display for simultaneous interactive inspection; NASA planetary data.',
  },
  discoveries: [
    'Contains the G2V Sun (99.86% of total mass), four rocky terrestrial planets, the main Asteroid Belt, two gas giants, and two ice giants.',
    'Click any orbiting planet label inside the 3D viewport to track it interactively.',
  ],
  scienceNote: 'Orbit speeds and scales are artistically compressed so all eight worlds can be viewed together.',
};

const PAGE_HEADERS = {
  'solar-system': {
    kicker: 'HELIOCENTRIC SYSTEM · 2K NASA TEXTURES',
    title: 'Solar System & Worlds',
    description:
      'Launch the full multi-planet heliocentric simulation or select the Sun, any of the eight planets, or Earth’s Moon to inspect surface relief, atmospheres, clouds, and ring shadows in full-screen 3D.',
    image: '/images/solar-system.jpg',
    primaryActionLabel: 'Launch Full 3D Solar System',
    primaryObj: SOLAR_SYSTEM_OVERVIEW_OBJ,
  },
  galaxies: {
    kicker: 'NASA / JPL-CALTECH · ADAPTIVE 3D GALACTIC MORPHOLOGY',
    title: 'NASA Milky Way & Extragalactic Realms',
    description:
      'Explore NASA’s barred-spiral Milky Way architecture in 3D, fly toward the luminous golden core bulge, skim four spiral arms, and inspect Andromeda, M87, and the Large Magellanic Cloud.',
    image: '/images/milky-way-nasa.jpg',
    primaryActionLabel: 'Enter NASA Milky Way 3D',
    primaryObj: GALAXIES_AND_NEBULAE.find((g) => g.id === 'milky-way'),
  },
  'black-holes': {
    kicker: 'STRONG-FIELD RELATIVITY · SCHWARZSCHILD LENSING',
    title: 'Black Holes & Horizons',
    description:
      'Study dark event horizon shadows, gravitational lensing bending background starlight, Doppler-boosted plasma disks, and relativistic polar jets.',
    image: '/images/black-hole.jpg',
    primaryActionLabel: 'Enter Sagittarius A* 3D',
    primaryObj: EXOTIC_OBJECTS.find((o) => o.id === 'sagittarius-a'),
  },
  nebulae: {
    kicker: 'INTERSTELLAR NURSERIES · 3D VOLUMETRIC CLOUDS',
    title: 'Emission & Molecular Nebulae',
    description:
      'Fly through layered 3D procedural density fields illuminated inside the Orion Nebula (M42), Eagle Nebula Pillars of Creation (M16), and Carina Nebula.',
    image: '/images/nebula-pillars.jpg',
    primaryActionLabel: 'Explore Orion Nebula in 3D',
    primaryObj: GALAXIES_AND_NEBULAE.find((g) => g.id === 'orion-nebula'),
  },
  'neutron-stars': {
    kicker: 'DEGENERATE COMPACT REMNANTS · PSR B0531+21',
    title: 'Neutron Stars & Pulsars',
    description:
      'Inspect a hyper-dense spinning pulsar crust, tilted dipole magnetic flux lines, opposing synchrotron beams, and surrounding nebula dust.',
    image: '/images/neutron-star.jpg',
    primaryActionLabel: 'Inspect Crab Pulsar 3D',
    primaryObj: EXOTIC_OBJECTS.find((o) => o.id === 'crab-pulsar'),
  },
  spacecraft: {
    kicker: 'ORBITAL INSTRUMENTATION · LIVE TRACKING',
    title: 'Spacecraft & Observatories',
    description:
      'Track the International Space Station above 2K Earth alongside the Hubble Space Telescope, James Webb Space Telescope (L2), GPS, GOES-18, Voyager, and Mars rovers.',
    image: '/images/iss-orbit.jpg',
    primaryActionLabel: 'Track ISS & Spacecraft in 3D',
    primaryObj: SPACECRAFT_CATALOG.find((s) => s.id === 'iss'),
  },
};

function CategoryHeroBanner({ config, onOpenViewer }) {
  if (!config) return null;
  const isSquareGalaxy = config.image === '/images/milky-way-nasa.jpg';
  return (
    <section
      className={`relative overflow-hidden border-b border-[#FAF7F0]/10 ${
        isSquareGalaxy ? 'bg-[#000000]' : 'bg-[#050507]'
      }`}
    >
      <div className="relative mx-auto flex min-h-[340px] max-w-[1520px] flex-col justify-end px-5 py-12 sm:min-h-[380px] sm:px-8 lg:px-14">
        <img
          src={config.image}
          alt={config.title}
          className={`pointer-events-none absolute inset-0 h-full w-full ${
            isSquareGalaxy
              ? 'object-contain object-right p-4 opacity-85'
              : 'object-cover opacity-50'
          }`}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050507] via-[#050507]/78 to-[#050507]/35" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050507] via-transparent to-[#050507]/60" />

        <div className="relative z-10 max-w-2xl">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E8B85D]">
            {config.kicker}
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#FAF7F0] sm:text-5xl">
            {config.title}
          </h1>
          <p className="mt-3 text-xs leading-relaxed text-[#A39F96] sm:text-sm">
            {config.description}
          </p>

          {config.primaryObj && (
            <button
              type="button"
              onClick={() => onOpenViewer(config.primaryObj)}
              className="av-btn-primary mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 font-display text-xs font-bold uppercase tracking-[0.14em] transition"
            >
              <Box className="h-4 w-4" />
              {config.primaryActionLabel}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

export function App() {
  const [activePage, setActivePage] = useState('home');
  const [exploreFilter, setExploreFilter] = useState('all');
  const [viewerObject, setViewerObject] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [filmOpen, setFilmOpen] = useState(false);
  const [issTelemetry, setIssTelemetry] = useState(null);
  const [bookmarks, setBookmarks] = useState(() => {
    try {
      const saved =
        localStorage.getItem('infinity_universe_bookmarks') ||
        localStorage.getItem('astravia3d_bookmarks');
      return saved ? JSON.parse(saved) : ['milky-way', 'bennu', 'sagittarius-a'];
    } catch {
      return ['milky-way', 'bennu', 'sagittarius-a'];
    }
  });

  const refreshIss = useCallback(async () => {
    try {
      const res = await NASADataService.getISSPosition();
      setIssTelemetry(res);
    } catch {
      // Handled gracefully
    }
  }, []);

  // Only poll live ISS coordinates when actually inspecting Spacecraft / Discover / Spacecraft Viewer
  const needsLiveIss =
    activePage === 'spacecraft' ||
    activePage === 'discover' ||
    viewerObject?.category === 'spacecraft';

  useEffect(() => {
    if (!needsLiveIss) return undefined;
    refreshIss();
    const timer = setInterval(refreshIss, 20000);
    return () => clearInterval(timer);
  }, [needsLiveIss, refreshIss]);

  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#obj=')) {
      const id = decodeURIComponent(hash.slice(5));
      const match =
        id === 'solar-system-overview'
          ? SOLAR_SYSTEM_OVERVIEW_OBJ
          : id === 'asteroid-belt'
            ? ASTEROID_BELT_OBJECT
            : ALL_COSMIC_OBJECTS.find((o) => o.id === id);
      if (match) {
        setViewerObject(match);
      }
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === '/' && !searchOpen && !viewerObject && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, viewerObject]);

  const navigateTo = useCallback((pageId) => {
    setActivePage(pageId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const toggleBookmark = useCallback((id) => {
    setBookmarks((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem('infinity_universe_bookmarks', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const fullExploreItems = useMemo(() => {
    const all = [
      ...GALAXIES_AND_NEBULAE,
      ...ASTEROIDS_CATALOG,
      ASTEROID_BELT_OBJECT,
      ...EXOTIC_OBJECTS.filter((e) => e.id !== 'hexagonal-nebula'),
      ...PLANETS,
      MOONS_CATALOG[0],
      ...SPACECRAFT_CATALOG.slice(0, 4),
    ];
    if (exploreFilter === 'all') return all;
    if (exploreFilter === 'solar-system') return [...PLANETS, MOONS_CATALOG[0]];
    if (exploreFilter === 'black-holes') return EXOTIC_OBJECTS.filter((e) => e.category === 'blackhole');
    if (exploreFilter === 'nebulae') return GALAXIES_AND_NEBULAE.filter((g) => g.category === 'nebula');
    if (exploreFilter === 'neutron-stars') return EXOTIC_OBJECTS.filter((e) => e.category === 'neutron');
    if (exploreFilter === 'asteroids') return [...ASTEROIDS_CATALOG, ASTEROID_BELT_OBJECT];
    if (exploreFilter === 'galaxies') return GALAXIES_AND_NEBULAE.filter((g) => g.category === 'galaxy');
    if (exploreFilter === 'spacecraft') return SPACECRAFT_CATALOG;
    return all;
  }, [exploreFilter]);

  const solarSystemObjects = useMemo(
    () => [SOLAR_SYSTEM_OVERVIEW_OBJ, ...PLANETS, MOONS_CATALOG[0]],
    []
  );
  const galaxiesObjects = useMemo(
    () => GALAXIES_AND_NEBULAE.filter((g) => g.category === 'galaxy'),
    []
  );
  const nebulaeObjects = useMemo(
    () => GALAXIES_AND_NEBULAE.filter((g) => g.category === 'nebula'),
    []
  );
  const blackHoleObjects = useMemo(
    () => EXOTIC_OBJECTS.filter((e) => e.category === 'blackhole'),
    []
  );
  const neutronObjects = useMemo(
    () => EXOTIC_OBJECTS.filter((e) => e.category === 'neutron'),
    []
  );

  return (
    <div className="min-h-screen bg-[#050507] text-[#FAF7F0]">
      <CosmicCursor />

      <Navbar
        activePage={activePage}
        onNavigate={navigateTo}
        onOpenSearch={() => setSearchOpen(true)}
      />

      <main className="min-h-[calc(100vh-140px)]">
        {activePage === 'home' && (
          <HeroSection
            onNavigate={navigateTo}
            onOpenViewer={(obj) => setViewerObject(obj)}
            onOpenFilmTheater={() => setFilmOpen(true)}
          />
        )}

        {activePage === 'explore' && (
          <SpaceGallery
            kicker="INFINITY UNIVERSE · VISUAL MUSEUM"
            title="Explore Astronomical Worlds"
            description="Click any preview photograph or Explore in 3D badge to launch its dedicated interactive WebGL model with drag rotation, zoom, camera presets, and scientific data."
            objects={fullExploreItems}
            onOpenViewer={(obj) => setViewerObject(obj)}
            activeFilter={exploreFilter}
            onChangeFilter={setExploreFilter}
            featuredFirst
            filterCategories={[
              ['all', 'All Worlds'],
              ['galaxies', 'Galaxies'],
              ['asteroids', 'Asteroids'],
              ['black-holes', 'Black Holes'],
              ['nebulae', 'Nebulae'],
              ['neutron-stars', 'Pulsars'],
              ['solar-system', 'Solar System'],
              ['spacecraft', 'Spacecraft'],
            ]}
          />
        )}

        {activePage === 'galaxies' && (
          <>
            <CategoryHeroBanner
              config={PAGE_HEADERS.galaxies}
              onOpenViewer={(obj) => setViewerObject(obj)}
            />
            <SpaceGallery
              kicker="LOCAL GROUP & VIRGO SUPERCLUSTER"
              title="Galaxies Collection"
              objects={galaxiesObjects}
              onOpenViewer={(obj) => setViewerObject(obj)}
            />
          </>
        )}

        {activePage === 'solar-system' && (
          <>
            <CategoryHeroBanner
              config={PAGE_HEADERS['solar-system']}
              onOpenViewer={(obj) => setViewerObject(obj)}
            />
            <SpaceGallery
              kicker="PLANETARY BODIES & MOON"
              title="Sun, Eight Planets & Luna"
              objects={solarSystemObjects}
              onOpenViewer={(obj) => setViewerObject(obj)}
              featuredFirst
            />
          </>
        )}

        {activePage === 'black-holes' && (
          <>
            <CategoryHeroBanner
              config={PAGE_HEADERS['black-holes']}
              onOpenViewer={(obj) => setViewerObject(obj)}
            />
            <SpaceGallery
              kicker="SUPERMASSIVE RELATIVISTIC SINGULARITIES"
              title="Black Hole Observatory"
              objects={blackHoleObjects}
              onOpenViewer={(obj) => setViewerObject(obj)}
            />
          </>
        )}

        {activePage === 'nebulae' && (
          <>
            <CategoryHeroBanner
              config={PAGE_HEADERS.nebulae}
              onOpenViewer={(obj) => setViewerObject(obj)}
            />
            <SpaceGallery
              kicker="VOLUMETRIC EMISSION CLOUDS"
              title="Nebulae Environments"
              objects={nebulaeObjects}
              onOpenViewer={(obj) => setViewerObject(obj)}
            />
          </>
        )}

        {activePage === 'neutron-stars' && (
          <>
            <CategoryHeroBanner
              config={PAGE_HEADERS['neutron-stars']}
              onOpenViewer={(obj) => setViewerObject(obj)}
            />
            <SpaceGallery
              kicker="MAGNETOSPHERE & SYNCHROTRON BEAMS"
              title="Neutron Stars & Pulsars"
              objects={neutronObjects}
              onOpenViewer={(obj) => setViewerObject(obj)}
            />
          </>
        )}

        {activePage === 'asteroids' && (
          <Suspense
            fallback={
              <div className="flex min-h-[60vh] items-center justify-center font-mono text-xs text-[#E8B85D]">
                LOADING ASTEROID EXPLORER...
              </div>
            }
          >
            <AsteroidsPage onOpenViewer={(obj) => setViewerObject(obj)} />
          </Suspense>
        )}

        {activePage === 'spacecraft' && (
          <>
            <CategoryHeroBanner
              config={PAGE_HEADERS.spacecraft}
              onOpenViewer={(obj) => setViewerObject(obj)}
            />
            <SpaceGallery
              kicker="HUMAN SPACEFLIGHT & DEEP-SPACE PROBES"
              title="Spacecraft & Satellites"
              objects={SPACECRAFT_CATALOG}
              onOpenViewer={(obj) => setViewerObject(obj)}
            />
          </>
        )}

        {activePage === 'discover' && (
          <div className="mx-auto max-w-[1520px] px-5 py-12 sm:px-8 lg:px-14">
            <div className="mb-10 border-b border-[#FAF7F0]/10 pb-6">
              <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E86A42]">
                <Sparkles className="h-3.5 w-3.5" />
                DISCOVER · SCIENTIFIC ARCHIVE & LIVE FEEDS
              </div>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#FAF7F0] sm:text-5xl">
                Astrophysics & Live NASA Missions
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#A39F96]">
                Explore verified scientific discoveries, real-time International Space Station
                telemetry, NASA Open APIs, and launch any celestial body directly into 3D.
              </p>
            </div>

            <div className="mb-10 grid gap-5 lg:grid-cols-3">
              {[
                {
                  objId: 'milky-way',
                  kicker: 'GALACTIC STRUCTURE · GAIA DR3',
                  title: 'Mapping Four Spiral Arms',
                  body: 'Gaia star parallax combined with neutral hydrogen radio surveys reveals the Milky Way as a barred spiral stretching over 105,000 light-years across.',
                },
                {
                  objId: 'bennu',
                  kicker: 'SMALL WORLDS · OSIRIS-REX',
                  title: 'Carbonaceous Rubble Piles',
                  body: 'Low-density asteroids like Bennu and Ryugu preserve pristine organic carbon and hydrated minerals dating back 4.5 billion years to solar nebula formation.',
                },
                {
                  objId: 'sagittarius-a',
                  kicker: 'RELATIVITY · EHT',
                  title: 'Gravitational Light Bending',
                  body: 'Photons skimming the photon sphere curve sharply around the shadow, warping the far side of the glowing accretion plasma into upper and lower rings.',
                },
              ].map((essay) => {
                const matchObj = ALL_COSMIC_OBJECTS.find((o) => o.id === essay.objId);
                return (
                  <article
                    key={essay.objId}
                    className="glass-panel flex flex-col justify-between rounded-2xl p-6"
                  >
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#E8B85D]">
                        {essay.kicker}
                      </div>
                      <h3 className="mt-2 font-display text-lg font-bold text-[#FAF7F0]">
                        {essay.title}
                      </h3>
                      <p className="mt-2.5 text-xs leading-relaxed text-[#A39F96]">{essay.body}</p>
                    </div>
                    {matchObj && (
                      <button
                        type="button"
                        onClick={() => setViewerObject(matchObj)}
                        className="mt-5 inline-flex items-center gap-1.5 self-start font-display text-xs font-semibold text-[#E8B85D] transition hover:text-[#FAF7F0]"
                      >
                        <Compass className="h-3.5 w-3.5" />
                        Inspect {matchObj.name} in 3D
                      </button>
                    )}
                  </article>
                );
              })}
            </div>

            <div className="mb-6 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#A39F96]">
              <Satellite className="h-4 w-4 text-[#E8B85D]" />
              <span>Live ISS Telemetry & Scientific Dashboard</span>
            </div>

            <Suspense
              fallback={
                <div className="py-12 text-center font-mono text-xs text-[#E8B85D]">
                  LOADING LIVE NASA TELEMETRY HUB...
                </div>
              }
            >
              <NasaIssShowcase
                issTelemetry={issTelemetry}
                onRefreshIss={refreshIss}
                onLaunchIss3D={() => {
                  const iss = SPACECRAFT_CATALOG.find((s) => s.id === 'iss');
                  if (iss) setViewerObject(iss);
                }}
              />
              <SpaceDashboard
                issTelemetry={issTelemetry}
                onRefreshIss={refreshIss}
                bookmarks={bookmarks}
                onSelectObjectFromDashboard={(obj) => setViewerObject(obj)}
              />
            </Suspense>
          </div>
        )}
      </main>

      <Footer onNavigate={navigateTo} />

      {viewerObject && (
        <Suspense
          fallback={
            <CosmicLoader
              label={`STREAMING ${viewerObject.name.toUpperCase()} 3D ASSETS`}
              visible
            />
          }
        >
          <Interactive3DViewer
            object={viewerObject}
            isOpen={Boolean(viewerObject)}
            onClose={() => setViewerObject(null)}
            onSelectObject={(obj) => setViewerObject(obj)}
            bookmarks={bookmarks}
            onToggleBookmark={toggleBookmark}
            issTelemetry={issTelemetry}
          />
        </Suspense>
      )}

      {searchOpen && (
        <Suspense fallback={null}>
          <SearchExplorer
            isOpen={searchOpen}
            onClose={() => setSearchOpen(false)}
            onSelectResult={(item) => setViewerObject(item)}
          />
        </Suspense>
      )}

      {filmOpen && (
        <Suspense fallback={null}>
          <CosmosFilmTheater isOpen={filmOpen} onClose={() => setFilmOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}

export default App;
