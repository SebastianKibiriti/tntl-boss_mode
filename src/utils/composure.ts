import { SpikeMarker, TelemetrySample } from '../types/session';

export interface ComposureInput {
  pulseBpm?: number;
  baselineBpm?: number;
  breathingRate?: number;
  expressionScore?: number; // 0.0 - 1.0
}

/**
 * Computes a 0-100 Composure Score from SmartSpectra multi-signal inputs:
 * - Expression variance / micro-smile strain carries primary immediate weight
 * - Elevated heart rate delta over baseline reduces composure
 * - Irregular or elevated breathing rate / breath-holding adds strain penalty
 */
export function calculateComposureScore({
  pulseBpm = 74,
  baselineBpm = 72,
  breathingRate = 15,
  expressionScore = 0.05,
}: ComposureInput): number {
  const bpmDelta = Math.max(0, pulseBpm - baselineBpm);
  const pulsePenalty = Math.min(34, bpmDelta * 0.85);

  // Breath holds (< 10 bpm) or hyperventilation (> 21 bpm) signal suppression strain
  const breathDeviation =
    breathingRate < 11
      ? (11 - breathingRate) * 2.2
      : breathingRate > 20
        ? (breathingRate - 20) * 1.9
        : 0;
  const breathPenalty = Math.min(18, breathDeviation);

  const expressionPenalty = Math.min(62, Math.max(0, expressionScore) * 68);

  const raw = 100 - (expressionPenalty + pulsePenalty + breathPenalty);
  return Math.round(Math.max(0, Math.min(100, raw)));
}

/**
 * Extracts significant physiological & expression spike markers from ordered telemetry samples.
 */
export function extractSpikeMarkers(samples: TelemetrySample[]): SpikeMarker[] {
  if (samples.length === 0) return [];

  const markers: SpikeMarker[] = [];
  let lastMarkerTime = -999;

  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    const prev = i > 0 ? samples[i - 1] : s;
    const minSpacing = 4; // Avoid clustering spikes within 4 seconds

    if (s.timeSec - lastMarkerTime < minSpacing) continue;

    if (s.composure <= 30 || (s.expressionScore ?? 0) >= 0.78) {
      markers.push({
        id: `spike-${s.timeSec.toFixed(1)}-${markers.length}`,
        timeSec: Number(s.timeSec.toFixed(1)),
        label: 'Composure Broken',
        severity: 'critical',
      });
      lastMarkerTime = s.timeSec;
    } else if (
      s.composure <= 55 &&
      (prev.composure - s.composure >= 10 || (s.expressionScore ?? 0) >= 0.48)
    ) {
      markers.push({
        id: `spike-${s.timeSec.toFixed(1)}-${markers.length}`,
        timeSec: Number(s.timeSec.toFixed(1)),
        label: 'Almost Broke',
        severity: 'warn',
      });
      lastMarkerTime = s.timeSec;
    } else if ((s.pulseBpm ?? 0) >= 108 && (s.pulseBpm ?? 0) - (prev.pulseBpm ?? 0) >= 4) {
      markers.push({
        id: `spike-${s.timeSec.toFixed(1)}-${markers.length}`,
        timeSec: Number(s.timeSec.toFixed(1)),
        label: 'Pulse Spike',
        severity: 'warn',
      });
      lastMarkerTime = s.timeSec;
    }
  }

  return markers;
}

export function formatTimestamp(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getComposureLabel(composure: number): {
  label: string;
  tone: 'stable' | 'strained' | 'critical';
} {
  if (composure >= 70) return { label: 'Composed', tone: 'stable' };
  if (composure >= 40) return { label: 'Strained', tone: 'strained' };
  return { label: 'Critical', tone: 'critical' };
}
