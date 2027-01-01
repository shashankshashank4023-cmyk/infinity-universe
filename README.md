[![INFINITY UNIVERSE — Explore, Learn, Discover, Beyond Limits](./public/images/infinity-universe-hero.jpg)](https://infinity-universe-dun.vercel.app/)

# INFINITY UNIVERSE — Interactive 3D Space Observatory

[![INFINITY UNIVERSE CI](https://github.com/shashankshashank4023-cmyk/infinity-universe/actions/workflows/ci.yml/badge.svg)](https://github.com/shashankshashank4023-cmyk/infinity-universe/actions/workflows/ci.yml)
![React 18](https://img.shields.io/badge/React-18-000000?style=flat&logo=react)
![Three.js](https://img.shields.io/badge/Three.js-0.169%20WebGL-000000?style=flat&logo=threedotjs)
![GLSL Shaders](https://img.shields.io/badge/Shaders-GLSL%20Raymarching-000000?style=flat)
![NASA Open API](https://img.shields.io/badge/Telemetry-NASA%20%26%20TLE-000000?style=flat&logo=nasa)
![License: MIT](https://img.shields.io/badge/License-MIT-000000?style=flat)

> **Beyond Every Horizon:** A real-time, GPU-adaptive WebGL 3D astrophysics observatory and living space museum pairing custom GLSL raymarched shaders, SGP4 orbital mechanics, and fault-tolerant live NASA telemetry.

### Live Deployments
- **Primary Live Observatory (Vercel):** https://infinity-universe-dun.vercel.app/
- **Full-Stack Express + Static Mirror (Render):** https://infinity-universe.onrender.com

---

## Why This Stands Out Technically

Most 3D web demos load static `.glb` meshes and freeze on mobile GPUs or break when third-party APIs rate-limit. **INFINITY UNIVERSE** is architected like a resilient scientific visualization platform:

1. **Custom GLSL Raymarched Schwarzschild Black Hole (`BlackHoleScene.jsx`):**
   - Analytical ray-entry intersection onto a `rBound = 12.0` lensing sphere guarantees bounded ray integration across desktop and mobile GPUs.
   - Models an exact `#000000` event horizon shadow, razor-sharp inner photon-sphere ring, warped equatorial accretion disk, and interactive relativistic **Doppler beaming** controls (`Sagittarius A*` and `M87*`).
2. **Adaptive GPU Performance Tiering (`usePerformanceProfile.js`):**
   - Dynamically scales particle budgets, shader step counts (`maxSteps`), and `postprocessing` (Bloom + ACES Filmic tone mapping) so mobile browsers render smoothly while desktop GPUs unlock full cinematic fidelity.
3. **SGP4 Orbital Propagation & Resilient NASA Proxy (`server/index.js` + `satellite.js`):**
   - Propagates real Two-Line Element (TLE) orbits client-side for ISS, Hubble, James Webb (L2), GPS, and GOES-18.
   - Express telemetry gateway implements per-endpoint TTL caching, `AbortController` upstream timeouts (`8000ms`), and deterministic `fallbackData.js` snapshots so rate-limits (`DEMO_KEY`) or offline networks never degrade the UX.
4. **Interactive Observatory Toolkit:**
   - **16:9 WebGL Documentary Theater (`CosmosFilmTheater.jsx`):** Live canvas recording and `.webm` export.
   - **Procedural Astrophysics Scenes:** Volumetric FBM emission nebulae (`Orion`, `Eagle`, `Carina`), tilted-dipole `Crab Pulsar` radiation cones, 6 procedural Voronoi asteroids, and an instanced 2,400-body Main Asteroid Belt fly-through.

---

## System Architecture

```mermaid
flowchart LR
    UI["React 18 + Tailwind Observatory"] -->|"Adaptive GPU Profile"| R3F["Three.js / React Three Fiber"]
    R3F -->|"Custom GLSL"| BH["Schwarzschild Raymarched Black Hole"]
    R3F -->|"Instanced Mesh + FBM"| COS["Milky Way, Nebulae, Pulsars & 2,400 Asteroids"]
    UI -->|"SGP4 Propagation"| SAT["satellite.js Orbital Engine"]
    UI -->|"/api/nasa/* & /api/iss/*"| API["Express Caching Proxy (server/index.js)"]
    API -->|"8s Timeout + TTL Cache"| NASA["NASA APOD / NeoWs / EPIC / TLE"]
    API -->|"Graceful Degradation"| FB["Verified Fallback Telemetry"]
```

---

## Project Structure

```text
cosmos-3d/
├── src/
│   ├── components/     # 3D viewers (BlackHoleScene, NebulaScene, SolarSystemScene, CosmosFilmTheater, etc.)
│   ├── scenes/         # AsteroidBeltScene, GalaxyViewer, HeroSpaceScene
│   ├── hooks/          # usePerformanceProfile (GPU tiering)
│   ├── services/       # NASADataService
│   ├── data/           # Curated astrophysics catalog (cosmosCatalog.js)
│   └── utils/          # Procedural & NASA texture generators + Web Audio synthesizer
├── server/
│   ├── index.js        # Express telemetry proxy with TTL cache & AbortController timeouts
│   └── fallbackData.js # Deterministic resilience snapshots
├── render.yaml         # Render Blueprint deployment
└── vite.config.js      # Vite build & API proxy configuration
```

---

## Quick Start

```bash
git clone https://github.com/shashankshashank4023-cmyk/infinity-universe.git
cd infinity-universe
npm install
cp .env.example .env
```

Optional environment variables (defaults safely to NASA `DEMO_KEY` and cached fallbacks):

```env
NASA_API_KEY=your_nasa_api_key_here
PORT=3001
```

Run both the Express telemetry proxy (`:3001`) and Vite dev client (`:5173`):

```bash
npm run dev
```

Or build and serve the production bundle:

```bash
npm run build
node server/index.js
```

---

## License
Licensed under the [MIT License](LICENSE).
