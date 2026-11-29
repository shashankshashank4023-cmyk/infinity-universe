import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  FALLBACK_APOD,
  FALLBACK_EPIC,
  FALLBACK_ISS,
  FALLBACK_MARS_ROVER,
  FALLBACK_NEOWS,
  FALLBACK_TLE_LIST,
} from './fallbackData.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.resolve(__dirname, '../dist');
const publicPath = path.resolve(__dirname, '../public');

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const NASA_API_KEY = process.env.NASA_API_KEY || 'DEMO_KEY';

app.use(cors());
app.use(express.json());

// Serve /public/images even in dev/API server mode
if (fs.existsSync(publicPath)) {
  app.use(express.static(publicPath));
}

const cache = new Map();
function getCached(key, ttlMs) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.storedAt > ttlMs) return null;
  return entry.value;
}
function setCached(key, value) {
  cache.set(key, { value, storedAt: Date.now() });
}

async function fetchWithTimeout(url, timeoutMs = 8000, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function searchNasaImages(query, pageSize = 6) {
  const url = `https://images-api.nasa.gov/search?q=${encodeURIComponent(
    query
  )}&media_type=image&page_size=${pageSize}`;
  const resp = await fetchWithTimeout(url, 8000);
  if (!resp.ok) throw new Error(`NASA Image Library HTTP ${resp.status}`);
  const json = await resp.json();
  const items = json?.collection?.items || [];
  return items
    .map((item) => {
      const meta = item.data?.[0] || {};
      const links = item.links || [];
      const large =
        links.find((l) => l.href?.includes('~large'))?.href ||
        links.find((l) => l.href?.includes('~medium'))?.href ||
        links.find((l) => l.render === 'image')?.href;
      return {
        nasaId: meta.nasa_id,
        title: meta.title,
        date: meta.date_created?.slice(0, 10) || '',
        description: meta.description || '',
        center: meta.center || 'NASA',
        imageUrl: large || null,
      };
    })
    .filter((i) => Boolean(i.imageUrl));
}

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'infinity-universe-api-proxy',
    hasCustomNasaKey: Boolean(process.env.NASA_API_KEY && process.env.NASA_API_KEY !== 'DEMO_KEY'),
    timestamp: new Date().toISOString(),
  });
});

// 1. NASA Astronomy Picture of the Day (with NASA Image Library live backup before local fallback)
app.get('/api/nasa/apod', async (_req, res) => {
  const cached = getCached('apod', 30 * 60 * 1000);
  if (cached) return res.json(cached);

  try {
    const resp = await fetchWithTimeout(
      `https://api.nasa.gov/planetary/apod?api_key=${encodeURIComponent(NASA_API_KEY)}&thumbs=true`
    );
    if (!resp.ok) throw new Error(`NASA APOD HTTP ${resp.status}`);
    const data = await resp.json();
    const payload = {
      source: 'live',
      isFallback: false,
      provider: 'NASA APOD API',
      fetchedAt: new Date().toISOString(),
      data,
    };
    setCached('apod', payload);
    return res.json(payload);
  } catch (err) {
    // Try NASA Image & Video Library (keyless official NASA imagery)
    try {
      const imgs = await searchNasaImages('James Webb Carina Nebula deep space', 3);
      if (imgs.length > 0) {
        const pick = imgs[0];
        const payload = {
          source: 'live',
          isFallback: false,
          provider: 'NASA Image Library (APOD Backup)',
          fetchedAt: new Date().toISOString(),
          data: {
            title: pick.title,
            date: pick.date,
            explanation: pick.description,
            media_type: 'image',
            url: pick.imageUrl,
            hdurl: pick.imageUrl,
            copyright: `NASA / ${pick.center}`,
          },
        };
        setCached('apod', payload);
        return res.json(payload);
      }
    } catch {
      // Fall through to local generated sample
    }

    return res.json({
      source: 'fallback',
      isFallback: true,
      provider: 'Local Reference Fallback',
      fetchedAt: new Date().toISOString(),
      error: err.message,
      data: {
        ...FALLBACK_APOD,
        url: '/images/deep-space.jpg',
        hdurl: '/images/deep-space.jpg',
      },
    });
  }
});

// 2. NASA Near Earth Object Web Service (NeoWs)
app.get('/api/nasa/neows', async (_req, res) => {
  const cached = getCached('neows', 30 * 60 * 1000);
  if (cached) return res.json(cached);

  try {
    const today = new Date();
    const start = today.toISOString().slice(0, 10);
    const endDate = new Date(today.getTime() + 2 * 86400000).toISOString().slice(0, 10);
    const resp = await fetchWithTimeout(
      `https://api.nasa.gov/neo/rest/v1/feed?start_date=${start}&end_date=${endDate}&api_key=${encodeURIComponent(NASA_API_KEY)}`
    );
    if (!resp.ok) throw new Error(`NASA NeoWs HTTP ${resp.status}`);
    const raw = await resp.json();
    const flattened = Object.values(raw.near_earth_objects || {})
      .flat()
      .slice(0, 12)
      .map((neo) => {
        const approach = neo.close_approach_data?.[0] || {};
        return {
          id: neo.id,
          name: neo.name,
          estimated_diameter_km_min: Number(
            neo.estimated_diameter?.kilometers?.estimated_diameter_min || 0
          ).toFixed(3),
          estimated_diameter_km_max: Number(
            neo.estimated_diameter?.kilometers?.estimated_diameter_max || 0
          ).toFixed(3),
          is_potentially_hazardous_asteroid: Boolean(neo.is_potentially_hazardous_asteroid),
          close_approach_date: approach.close_approach_date_full || approach.close_approach_date || start,
          relative_velocity_kph: Math.round(
            Number(approach.relative_velocity?.kilometers_per_hour || 0)
          ).toString(),
          miss_distance_km: Math.round(
            Number(approach.miss_distance?.kilometers || 0)
          ).toString(),
        };
      });

    const payload = {
      source: 'live',
      isFallback: false,
      provider: 'NASA NeoWs API',
      fetchedAt: new Date().toISOString(),
      data: {
        element_count: raw.element_count || flattened.length,
        near_earth_objects: flattened,
      },
    };
    setCached('neows', payload);
    return res.json(payload);
  } catch (err) {
    return res.json({
      source: 'fallback',
      isFallback: true,
      provider: 'Local Reference Fallback',
      fetchedAt: new Date().toISOString(),
      error: err.message,
      data: FALLBACK_NEOWS,
    });
  }
});

// 3. NASA Mars Rover Imagery (Mars Photos API with live NASA Image Library fallback)
app.get('/api/nasa/mars-rover', async (_req, res) => {
  const cached = getCached('mars-rover', 60 * 60 * 1000);
  if (cached) return res.json(cached);

  try {
    const resp = await fetchWithTimeout(
      `https://api.nasa.gov/mars-photos/api/v1/rovers/curiosity/latest_photos?api_key=${encodeURIComponent(NASA_API_KEY)}`,
      5000
    );
    if (!resp.ok) throw new Error(`NASA Mars Rover HTTP ${resp.status}`);
    const raw = await resp.json();
    const photos = (raw.latest_photos || []).slice(0, 6).map((p) => ({
      id: p.id,
      sol: p.sol,
      earth_date: p.earth_date,
      camera: p.camera?.full_name || p.camera?.name,
      rover: p.rover?.name || 'Curiosity',
      img_src: p.img_src,
    }));
    const payload = {
      source: 'live',
      isFallback: false,
      provider: 'NASA Mars Rover Photos API',
      fetchedAt: new Date().toISOString(),
      data: {
        rover: photos[0]?.rover || 'Curiosity',
        status: raw.latest_photos?.[0]?.rover?.status || 'active',
        photos,
      },
    };
    setCached('mars-rover', payload);
    return res.json(payload);
  } catch (err) {
    // Live NASA JPL Image Library fallback (official Perseverance & Curiosity images)
    try {
      const imgs = await searchNasaImages('Perseverance Mars rover surface Jezero', 4);
      if (imgs.length > 0) {
        const photos = imgs.map((item, idx) => ({
          id: item.nasaId || `nasa-mars-${idx}`,
          sol: 'Archive',
          earth_date: item.date,
          camera: item.title,
          rover: 'Perseverance / Curiosity (NASA JPL)',
          img_src: item.imageUrl,
          description: item.description?.slice(0, 180),
        }));
        const payload = {
          source: 'live',
          isFallback: false,
          provider: 'NASA JPL Image Library',
          fetchedAt: new Date().toISOString(),
          data: {
            rover: 'Perseverance & Curiosity',
            status: 'active',
            photos,
          },
        };
        setCached('mars-rover', payload);
        return res.json(payload);
      }
    } catch {
      // Fall through to offline fallback
    }

    return res.json({
      source: 'fallback',
      isFallback: true,
      provider: 'Local Reference Fallback',
      fetchedAt: new Date().toISOString(),
      error: err.message,
      data: FALLBACK_MARS_ROVER,
    });
  }
});

// 4. NASA DSCOVR EPIC (Direct GSFC EPIC API — no API key required)
app.get('/api/nasa/epic', async (_req, res) => {
  const cached = getCached('epic', 60 * 60 * 1000);
  if (cached) return res.json(cached);

  try {
    const resp = await fetchWithTimeout('https://epic.gsfc.nasa.gov/api/natural', 8000);
    if (!resp.ok) throw new Error(`NASA GSFC EPIC HTTP ${resp.status}`);
    const list = await resp.json();
    const latest = Array.isArray(list) ? list[0] : null;
    if (!latest) throw new Error('No EPIC frames returned');
    const [datePart] = (latest.date || '').split(' ');
    const [yyyy, mm, dd] = datePart.split('-');
    const publicArchiveUrl = `https://epic.gsfc.nasa.gov/archive/natural/${yyyy}/${mm}/${dd}/png/${latest.image}.png`;

    const payload = {
      source: 'live',
      isFallback: false,
      provider: 'NASA DSCOVR EPIC (GSFC)',
      fetchedAt: new Date().toISOString(),
      data: {
        date: latest.date,
        caption: latest.caption,
        centroid_coordinates: latest.centroid_coordinates,
        image_url: publicArchiveUrl,
      },
    };
    setCached('epic', payload);
    return res.json(payload);
  } catch (err) {
    return res.json({
      source: 'fallback',
      isFallback: true,
      provider: 'Local Reference Fallback',
      fetchedAt: new Date().toISOString(),
      error: err.message,
      data: {
        ...FALLBACK_EPIC,
        image_url: '/images/earth-moon.jpg',
      },
    });
  }
});

// 5. Live ISS Position (WhereTheISS.at)
app.get('/api/iss/position', async (_req, res) => {
  const cached = getCached('iss', 5000);
  if (cached) return res.json(cached);

  try {
    const resp = await fetchWithTimeout('https://api.wheretheiss.at/v1/satellites/25544', 6000);
    if (!resp.ok) throw new Error(`WhereTheISS HTTP ${resp.status}`);
    const data = await resp.json();
    const payload = {
      source: 'live',
      isFallback: false,
      provider: 'wheretheiss.at Telemetry API',
      fetchedAt: new Date().toISOString(),
      data: {
        name: data.name,
        id: data.id,
        latitude: Number(data.latitude.toFixed(4)),
        longitude: Number(data.longitude.toFixed(4)),
        altitude: Number(data.altitude.toFixed(2)),
        velocity: Number(data.velocity.toFixed(2)),
        visibility: data.visibility,
        timestamp: new Date(data.timestamp * 1000).toISOString(),
      },
    };
    setCached('iss', payload);
    return res.json(payload);
  } catch (err) {
    return res.json({
      source: 'fallback',
      isFallback: true,
      provider: 'Local Reference Fallback',
      fetchedAt: new Date().toISOString(),
      error: err.message,
      data: FALLBACK_ISS,
    });
  }
});

// 6. CelesTrak TLE Orbital Elements (stations group)
app.get('/api/satellites/tle', async (_req, res) => {
  const cached = getCached('tle', 60 * 60 * 1000);
  if (cached) return res.json(cached);

  try {
    const resp = await fetchWithTimeout(
      'https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=tle',
      7000
    );
    if (!resp.ok) throw new Error(`CelesTrak HTTP ${resp.status}`);
    const text = await resp.text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed = [];
    for (let i = 0; i + 2 < lines.length && parsed.length < 8; i += 3) {
      const name = lines[i];
      const tle1 = lines[i + 1];
      const tle2 = lines[i + 2];
      if (tle1.startsWith('1 ') && tle2.startsWith('2 ')) {
        parsed.push({
          name,
          noradId: tle1.slice(2, 7).trim(),
          tle1,
          tle2,
        });
      }
    }
    if (parsed.length === 0) throw new Error('Empty TLE payload');

    const payload = {
      source: 'live',
      isFallback: false,
      provider: 'CelesTrak GP/TLE Feed',
      fetchedAt: new Date().toISOString(),
      data: parsed,
    };
    setCached('tle', payload);
    return res.json(payload);
  } catch (err) {
    return res.json({
      source: 'fallback',
      isFallback: true,
      provider: 'Local Reference TLE Fallback',
      fetchedAt: new Date().toISOString(),
      error: err.message,
      data: FALLBACK_TLE_LIST,
    });
  }
});

// 7. Live NASA ISS Crew (Open-Notify) + Official NASA ISS Imagery
app.get('/api/nasa/iss-hub', async (_req, res) => {
  const cached = getCached('iss-hub', 15 * 60 * 1000);
  if (cached) return res.json(cached);

  let crew = [];
  let crewSource = 'fallback';
  let gallery = [];
  let gallerySource = 'fallback';

  try {
    const crewResp = await fetchWithTimeout('http://api.open-notify.org/astros.json', 5000);
    if (crewResp.ok) {
      const crewJson = await crewResp.json();
      crew = (crewJson.people || []).filter((p) => p.craft === 'ISS');
      crewSource = 'live';
    }
  } catch {
    crew = [];
  }

  try {
    gallery = await searchNasaImages('International Space Station Earth horizon solar arrays', 6);
    if (gallery.length > 0) gallerySource = 'live';
  } catch {
    gallery = [];
  }

  const payload = {
    source: crewSource === 'live' || gallerySource === 'live' ? 'live' : 'fallback',
    isFallback: crewSource !== 'live' && gallerySource !== 'live',
    provider: 'Open-Notify & NASA Image Library',
    fetchedAt: new Date().toISOString(),
    data: {
      crew,
      crewSource,
      gallery:
        gallery.length > 0
          ? gallery
          : [
              {
                nasaId: 'local-iss',
                title: 'International Space Station in Low Earth Orbit',
                date: 'Reference Render',
                description:
                  'Orbital research complex featuring 8 solar array wings, Integrated Truss, and pressurized modules.',
                center: 'NASA Reference',
                imageUrl: '/images/iss-orbit.jpg',
              },
            ],
    },
  };
  setCached('iss-hub', payload);
  return res.json(payload);
});

if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    return res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`[INFINITY UNIVERSE API] Server listening on http://localhost:${PORT}`);
});
