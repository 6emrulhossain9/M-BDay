import {
  Bloom,
  EffectComposer,
  ToneMapping,
  Vignette,
} from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';

export function Effects({
  enabled,
  intensity = 0.55,
}: {
  enabled: boolean;
  intensity?: number;
}) {
  if (!enabled) return null;
  return (
    <EffectComposer multisampling={0}>
      <Bloom
        mipmapBlur
        luminanceThreshold={0.78}
        luminanceSmoothing={0.22}
        intensity={intensity}
        radius={0.72}
      />
      <Vignette offset={0.24} darkness={0.52} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
