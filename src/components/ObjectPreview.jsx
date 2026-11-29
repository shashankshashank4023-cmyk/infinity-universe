import React, { memo } from 'react';

// Maps every catalog ID cleanly to local verified photographs in /images/ or local 2K NASA surface maps
const HERO_IMAGES = {
  'solar-system-overview': '/images/solar-system.jpg',
  saturn: '/images/saturn-cassini.jpg',
  earth: '/images/earth-moon.jpg',
  moon: '/images/earth-moon.jpg',
  'sagittarius-a': '/images/black-hole.jpg',
  'm87-star': '/images/black-hole.jpg',
  'eagle-nebula': '/images/nebula-pillars.jpg',
  'orion-nebula': '/images/deep-space.jpg',
  'carina-nebula': '/images/nebula-pillars.jpg',
  'crab-pulsar': '/images/neutron-star.jpg',
  'milky-way': '/images/milky-way-nasa.jpg',
  andromeda: '/images/andromeda.jpg',
  m87: '/images/black-hole.jpg',
  lmc: '/images/deep-space.jpg',
  bennu: '/images/asteroid-bennu.jpg',
  ryugu: '/images/asteroid-bennu.jpg',
  eros: '/images/asteroid-bennu.jpg',
  vesta: '/images/asteroid-bennu.jpg',
  ceres: '/images/asteroid-bennu.jpg',
  apophis: '/images/asteroid-bennu.jpg',
  iss: '/images/iss-orbit.jpg',
  hubble: '/images/universe-4k.jpg',
  jwst: '/images/nebula-pillars.jpg',
  gps: '/images/earth-moon.jpg',
  goes: '/images/earth-moon.jpg',
  'starlink-tdrs': '/images/iss-orbit.jpg',
  'voyager-1': '/images/deep-space.jpg',
  'mars-rovers': '/images/solar-system.jpg',
};

const PLANET_SURFACE_TEX = {
  mercury: '/textures/2k_mercury.jpg',
  venus: '/textures/2k_venus_atmosphere.jpg',
  earth: '/textures/earth_atmos_2048.jpg',
  mars: '/textures/2k_mars.jpg',
  jupiter: '/textures/2k_jupiter.jpg',
  saturn: '/textures/2k_saturn.jpg',
  uranus: '/textures/2k_uranus.jpg',
  neptune: '/textures/2k_neptune.jpg',
  moon: '/textures/moon_1024.jpg',
};

// Smart Astronomical Preview Thumbnail:
// Renders full-bleed real space photography or an illuminated spherical planetary map vignette
// so gallery previews are lightweight (zero WebGL overhead) until clicked to enter full 3D.
function ObjectPreviewInner({ object, className = '' }) {
  const surfaceTex = PLANET_SURFACE_TEX[object?.id];
  const heroPhoto = HERO_IMAGES[object?.id];

  // For individual planets & moons (except Saturn which has Cassini hero photo), show an illuminated 3D-shaded globe preview using their NASA map!
  if (surfaceTex && object?.id !== 'saturn' && object?.id !== 'earth') {
    return (
      <div className={`relative flex items-center justify-center overflow-hidden bg-[#050507] ${className}`}>
        {/* Subtle starfield backdrop */}
        <div
          className="absolute inset-0 opacity-45"
          style={{
            backgroundImage: 'url(/textures/2k_stars_milky_way.jpg)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div className="absolute inset-0 bg-[#050507]/55" />

        {/* Sunlit Planetary Sphere Preview using actual NASA texture */}
        <div
          className="relative h-40 w-40 rounded-full transition duration-700 group-hover:scale-110 sm:h-44 sm:w-44"
          style={{
            backgroundImage: `url(${surfaceTex})`,
            backgroundSize: '200% 100%',
            backgroundPosition: '32% center',
            boxShadow: `
              inset -26px -14px 36px rgba(5, 5, 7, 0.92),
              inset 8px 6px 18px rgba(255, 250, 235, 0.22),
              0 0 38px ${object?.accent || '#E8B85D'}28
            `,
          }}
        />
      </div>
    );
  }

  // Sun preview: luminous fiery photosphere sphere over deep space
  if (object?.id === 'sun') {
    return (
      <div className={`relative flex items-center justify-center overflow-hidden bg-[#050507] ${className}`}>
        <div
          className="relative h-44 w-44 rounded-full transition duration-700 group-hover:scale-110"
          style={{
            background:
              'radial-gradient(circle at 38% 36%, #fff7d6 0%, #FFB65C 38%, #ea580c 72%, #7c2d12 100%)',
            boxShadow:
              '0 0 55px rgba(255, 182, 92, 0.55), 0 0 110px rgba(234, 88, 12, 0.28), inset -16px -12px 30px rgba(124, 45, 18, 0.7)',
          }}
        />
      </div>
    );
  }

  // Asteroid distinct visual tinting over real Bennu close-up photograph
  const isAsteroid = object?.category === 'asteroid';
  const hueFilter =
    object?.id === 'vesta'
      ? 'brightness(1.12) contrast(1.08)'
      : object?.id === 'ceres'
        ? 'brightness(1.06) saturate(0.85)'
        : object?.id === 'eros'
          ? 'sepia(0.28) brightness(1.05)'
          : object?.id === 'ryugu'
            ? 'brightness(0.86) contrast(1.2)'
            : object?.id === 'apophis'
              ? 'hue-rotate(15deg) contrast(1.12)'
              : '';

  const fallbackImg = heroPhoto || '/images/universe-4k.jpg';
  const isCenteredMilkyWay = object?.id === 'milky-way';

  return (
    <div className={`relative overflow-hidden ${isCenteredMilkyWay ? 'bg-[#000000]' : 'bg-[#050507]'} ${className}`}>
      <img
        src={fallbackImg}
        alt={`${object?.name || 'Celestial object'} preview`}
        loading="lazy"
        onError={(e) => {
          e.currentTarget.src = '/images/deep-space.jpg';
        }}
        className={`h-full w-full ${isCenteredMilkyWay ? 'object-contain p-2' : 'object-cover'} transition duration-700 group-hover:scale-105`}
        style={isAsteroid && hueFilter ? { filter: hueFilter } : undefined}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050507] via-transparent to-[#050507]/25" />
    </div>
  );
}

export const ObjectPreview = memo(ObjectPreviewInner);
export default ObjectPreview;
