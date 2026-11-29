// Reference fallback payloads used ONLY when live upstream APIs are unreachable or rate-limited.
// Every fallback response is explicitly tagged with source: "fallback" and isFallback: true.

export const FALLBACK_APOD = {
  title: 'The Pillars of Creation in Infrared & Visible Light (Reference Sample)',
  date: 'Reference Archive',
  explanation:
    'Towering columns of interstellar gas and dust in the Eagle Nebula (M16), roughly 6,500 light-years from Earth in Serpens. Active star formation occurs inside dense knots of molecular hydrogen. This is a local fallback sample shown when the NASA APOD endpoint is unreachable.',
  media_type: 'image',
  url: null,
  hdurl: null,
  copyright: 'NASA, ESA, CSA, STScI (Reference Sample)',
};

export const FALLBACK_NEOWS = {
  element_count: 3,
  near_earth_objects: [
    {
      id: '2099942',
      name: '99942 Apophis (2004 MN4) [Reference]',
      estimated_diameter_km_min: 0.31,
      estimated_diameter_km_max: 0.37,
      is_potentially_hazardous_asteroid: true,
      close_approach_date: '2029-04-13',
      relative_velocity_kph: '26748',
      miss_distance_km: '38012',
    },
    {
      id: '2101955',
      name: '101955 Bennu (1999 RQ36) [Reference]',
      estimated_diameter_km_min: 0.48,
      estimated_diameter_km_max: 0.51,
      is_potentially_hazardous_asteroid: true,
      close_approach_date: '2182-09-24',
      relative_velocity_kph: '22000',
      miss_distance_km: '748000',
    },
    {
      id: '2000433',
      name: '433 Eros (A898 PA) [Reference]',
      estimated_diameter_km_min: 13.0,
      estimated_diameter_km_max: 29.0,
      is_potentially_hazardous_asteroid: false,
      close_approach_date: '2056-01-24',
      relative_velocity_kph: '21400',
      miss_distance_km: '22300000',
    },
  ],
};

export const FALLBACK_MARS_ROVER = {
  rover: 'Curiosity (MSL)',
  landing_date: '2012-08-06',
  status: 'active',
  photos: [
    {
      id: 102693,
      sol: 4102,
      earth_date: '2024-02-19',
      camera: 'MAST (Mast Camera)',
      rover: 'Curiosity',
      img_src: null,
      description:
        'Reference sample metadata for Gale Crater layered sedimentary strata. Live rover imagery loads automatically when NASA Mars Rover Photos API is reachable.',
    },
  ],
};

export const FALLBACK_EPIC = {
  date: 'Reference Archive',
  caption:
    'NASA DSCOVR EPIC observes Earth from the Sun–Earth L1 Lagrange point (~1.5 million km away). Live daily frames appear here when the EPIC API responds.',
  centroid_coordinates: { lat: 12.4, lon: -42.1 },
  image_url: null,
};

export const FALLBACK_ISS = {
  name: 'iss',
  id: 25544,
  latitude: 28.5729,
  longitude: -80.649,
  altitude: 418.4,
  velocity: 27588.2,
  visibility: 'daylight',
  timestamp: null,
  note: 'Reference orbital baseline (live telemetry unavailable).',
};

// Standard historical reference TLEs used only for offline propagation fallback
export const FALLBACK_TLE_LIST = [
  {
    name: 'ISS (ZARYA)',
    noradId: '25544',
    tle1: '1 25544U 98067A   24300.51423611  .00016717  00000-0  30112-3 0  9995',
    tle2: '2 25544  51.6416  34.2185 0006703 130.5360 325.0288 15.49815489478812',
  },
  {
    name: 'HST (HUBBLE)',
    noradId: '20580',
    tle1: '1 20580U 90037B   24300.41250000  .00001812  00000-0  82341-4 0  9991',
    tle2: '2 20580  28.4698 112.4412 0002841 214.1120 145.9210 15.17421234912345',
  },
  {
    name: 'CSS (TIANHE)',
    noradId: '48274',
    tle1: '1 48274U 21035A   24300.48120000  .00021045  00000-0  24512-3 0  9998',
    tle2: '2 48274  41.4742 208.1190 0005124  92.3412 267.8123 15.60123456198765',
  },
];
