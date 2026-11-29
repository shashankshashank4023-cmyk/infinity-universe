import React from 'react';
import { BlackHoleScene } from './BlackHoleScene';

export function BlackHoleViewer({
  object,
  cameraMode = 'overview',
  speedMultiplier = 1,
  isPaused = false,
  showLabels = true,
  dopplerStrength = 1.0,
}) {
  const shot = cameraMode === 'closeup' ? 'closeup' : 'wide';
  return (
    <BlackHoleScene
      activeBlackHoleId={object?.id === 'm87-star' ? 'm87-star' : 'sagittarius-a'}
      speedMultiplier={isPaused ? 0 : speedMultiplier}
      showLabels={showLabels}
      cameraShot={shot}
      dopplerStrength={dopplerStrength}
    />
  );
}

export default BlackHoleViewer;
