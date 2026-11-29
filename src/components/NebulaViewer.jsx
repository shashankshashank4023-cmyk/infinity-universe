import React from 'react';
import { NebulaScene } from './NebulaScene';

export function NebulaViewer({
  object,
  cameraMode = 'overview',
  speedMultiplier = 1,
  isPaused = false,
  showLabels = true,
  densityScale = 1.0,
}) {
  return (
    <NebulaScene
      activeNebulaId={object?.id || 'orion-nebula'}
      speedMultiplier={isPaused ? 0 : speedMultiplier}
      cinemaTour={cameraMode === 'closeup'}
      showLabels={showLabels}
      densityScale={densityScale}
    />
  );
}

export default NebulaViewer;
