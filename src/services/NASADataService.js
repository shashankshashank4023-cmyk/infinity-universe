// Centralized client for INFINITY UNIVERSE backend API proxy.
// Secret API keys never live in the frontend; all NASA / orbital requests go through /api/*.

async function fetchEndpoint(path) {
  const response = await fetch(path, {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`API ${path} failed with HTTP ${response.status}`);
  }
  return response.json();
}

export const NASADataService = {
  getHealth: () => fetchEndpoint('/api/health'),
  getAPOD: () => fetchEndpoint('/api/nasa/apod'),
  getNeoWs: () => fetchEndpoint('/api/nasa/neows'),
  getMarsRoverPhotos: () => fetchEndpoint('/api/nasa/mars-rover'),
  getEPIC: () => fetchEndpoint('/api/nasa/epic'),
  getISSPosition: () => fetchEndpoint('/api/iss/position'),
  getSatelliteTLEs: () => fetchEndpoint('/api/satellites/tle'),
  getISSHub: () => fetchEndpoint('/api/nasa/iss-hub'),
};

export default NASADataService;
