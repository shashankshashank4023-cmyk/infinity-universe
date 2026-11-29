import React from 'react';
import { NeutronStarScene } from './NeutronStarScene';

export function NeutronStarViewer({
  cameraMode = 'overview',
  speedMultiplier = 1,
  isPaused = false,
  showLabels = true,
  magneticTiltDeg = 28,
  showFieldLines = true,
  magneticStrength = 1.0,
}) {
  return (
    <NeutronStarScene
      speedMultiplier={isPaused ? 0 : speedMultiplier}
      showLabels={showLabels}
      magneticTiltDeg={magneticTiltDeg}
      showFieldLines={showFieldLines}
      magneticStrength={magneticStrength}
      cameraShot={cameraMode === 'closeup' ? 'closeup' : 'wide'}
    />
  );
}

export default NeutronStarViewer;
