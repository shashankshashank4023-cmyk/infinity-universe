# INFINITY UNIVERSE — Interactive 3D Space Observatory

An interactive 3D space observatory and scientific museum built with React, Vite, Three.js (`@react-three/fiber` & `@react-three/drei`), Tailwind CSS, `satellite.js`, and an Express API proxy for live NASA and orbital telemetry.

## Overview
https://infinity-universe.onrender.com

**INFINITY UNIVERSE** pairs a curated editorial astronomy gallery with on-demand WebGL 3D scenes so mobile and desktop devices load quickly while delivering rich real-time shaders and NASA imagery when exploring objects in 3D.

## Key Features

- **Milky Way & Extragalactic 3D Environments**: Multi-layer NASA-inspired barred-spiral Milky Way projection (`1024×1024`) paired with adaptive GPU star particles, rose-pink H-II regions, Andromeda (M31), Messier 87, and the Large Magellanic Cloud.
- **Schwarzschild Black Hole 3D**: Raymarched geodesic black hole visualization (`Sagittarius A*` and `M87*`) on a `#000000` background with an inner photon-sphere ring, warped accretion disk, and Doppler beaming control.
- **Solar System & Planetary Worlds**: Full interactive heliocentric system plus individual 3D views of the Sun (animated GLSL photosphere & corona), all eight planets using 2K NASA textures with bump/roughness relief, Saturn's ring shadows, and Earth's Moon.
- **Nebulae, Pulsars & Asteroids**: 3D volumetric FBM emission nebulae (`Orion`, `Eagle`, `Carina`), tilted-dipole `Crab Pulsar` magnetosphere and radiation beams, 6 procedural Voronoi asteroids (`Bennu`, `Ryugu`, `Eros`, `Vesta`, `Ceres`, `Apophis`), and an instanced 2,400-body Main Asteroid Belt fly-through.
- **Spacecraft & Live NASA Telemetry**: Track the International Space Station, Hubble, James Webb (L2), GPS, GOES-18, and deep-space probes alongside live Express API proxy feeds (`/api/nasa/apod`, `/api/nasa/neows`, `/api/nasa/mars-rover`, `/api/nasa/epic`, `/api/iss/position`, `/api/satellites/tle`).
- **Observatory Tools**: Interactive 16:9 WebGL Documentary Theater (`CosmosFilmTheater`) with `.webm` capture, Planet Comparison & Scale visualizer, Cosmic Distance & Light-Year converter, Astrophysics Quiz, Search (`/`), bookmarks, and deep-linked object URLs (`#obj=<id>`).

## Tech Stack

- **Frontend**: React 18, Vite 5, Tailwind CSS, Lucide Icons
- **3D & Shaders**: Three.js (`0.169`), React Three Fiber, Drei, native `postprocessing` (Bloom & ACES Filmic tone mapping on high-tier desktops)
- **Orbital Math & Backend**: `satellite.js`, Express (`server/index.js`) with upstream fallback handling

## Installation & Running Locally

```bash
npm install
cp .env.example .env
```

Optional NASA Open API key (defaults safely to `DEMO_KEY` and cached reference fallbacks when offline/rate-limited):

```env
NASA_API_KEY=your_nasa_api_key_here
PORT=3001
```

Start the Express API + Vite dev server (`:5173` proxying `/api` to `:3001`):

```bash
npm run dev
```

Or build and serve the production bundle on port `3001`:

```bash
npm run build
node server/index.js
```
