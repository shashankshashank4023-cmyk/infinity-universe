import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  BlendFunction,
  BloomEffect,
  EffectComposer,
  EffectPass,
  NoiseEffect,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from 'postprocessing';

// React-18 native pmndrs/postprocessing HDR VFX pipeline:
// Mipmap Bloom + Filmic Grain + Vignette + ACES_FILMIC / AGX Tone Mapping
export function CinematicPostProcessing({ quality = 'high', enabled = true }) {
  const { gl, scene, camera, size } = useThree();
  const composerRef = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;

    const prevToneMapping = gl.toneMapping;
    // ToneMappingEffect applies ACES_FILMIC after HDR Bloom, avoiding double tone mapping
    gl.toneMapping = THREE.NoToneMapping;

    const composer = new EffectComposer(gl, {
      frameBufferType: THREE.HalfFloatType,
      multisampling: 0,
    });

    const renderPass = new RenderPass(scene, camera);

    const bloom = new BloomEffect({
      mipmapBlur: true,
      luminanceThreshold: 0.84,
      luminanceSmoothing: 0.24,
      intensity: quality === 'high' ? 0.56 : 0.36,
      radius: 0.8,
    });

    const noise = new NoiseEffect({
      blendFunction: BlendFunction.SCREEN,
    });
    noise.blendMode.opacity.value = 0.022;

    const vignette = new VignetteEffect({
      eskil: false,
      offset: 0.24,
      darkness: 0.46,
    });

    const toneMapping = new ToneMappingEffect({
      mode: ToneMappingMode.ACES_FILMIC,
    });

    const effectPass = new EffectPass(camera, bloom, noise, vignette, toneMapping);

    composer.addPass(renderPass);
    composer.addPass(effectPass);
    composer.setSize(size.width, size.height);
    composerRef.current = composer;

    return () => {
      composer.dispose();
      composerRef.current = null;
      gl.toneMapping = prevToneMapping;
    };
  }, [gl, scene, camera, quality, enabled]);

  useEffect(() => {
    if (composerRef.current) {
      composerRef.current.setSize(size.width, size.height);
    }
  }, [size.width, size.height]);

  useFrame((_, delta) => {
    if (enabled && composerRef.current) {
      composerRef.current.render(delta);
    }
  }, enabled ? 1 : 0);

  return null;
}

export default CinematicPostProcessing;
