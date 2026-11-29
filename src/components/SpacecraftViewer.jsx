import React from 'react';
import { SatelliteTracker } from './SatelliteTracker';

export function SpacecraftViewer({
  object,
  cameraMode = 'overview',
  speedMultiplier = 1,
  isPaused = false,
  showLabels = true,
  issTelemetry,
  onSelectObject,
}) {
  return (
    <SatelliteTracker
      selectedObject={object}
      onSelectObject={onSelectObject}
      speedMultiplier={isPaused ? 0 : speedMultiplier}
      issTelemetry={issTelemetry}
      cinemaTour={cameraMode === 'closeup'}
      showLabels={showLabels}
    />
  );
}

export default SpacecraftViewer;
