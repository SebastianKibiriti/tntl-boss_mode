export type IngestionSource = 'live-record' | 'beta-uploaded-video';

export interface TelemetrySample {
  timeSec: number;
  pulseBpm?: number;
  breathingRate?: number;
  expressionScore?: number; // 0.0 - 1.0
  composure: number; // 0 - 100
}

export interface SpikeMarker {
  id: string;
  timeSec: number;
  label: string; // e.g., "Almost Broke", "Pulse Spike", "Composure Broken"
  severity: 'warn' | 'critical';
}

export interface SessionTelemetryBundle {
  id: string;
  title: string;
  challengeId?: string;
  creatorName?: string;
  source: IngestionSource;
  isBeta?: boolean;
  caveatNote?: string;
  createdAt: string;
  videoPath: string; // Local IndexedDB key ("idb://...") or seeded replay identifier
  durationSec: number;
  finalComposure: number;
  peakPulseBpm?: number;
  avgBreathingRate?: number;
  breathHolds?: number;
  spikes: SpikeMarker[];
  samples: TelemetrySample[];
}

export type ChallengeCategory =
  | 'All Challenges'
  | 'Most Popular'
  | 'Critical Strain'
  | 'Memes'
  | 'Animals'
  | 'Short Runs';

export interface ArenaChallenge {
  id: string;
  title: string;
  subtitle: string;
  category: Exclude<ChallengeCategory, 'All Challenges'>;
  intensity: 'Standard' | 'High Intensity' | 'Extreme';
  levelLabel: string;
  durationLabel: string;
  durationSec: number;
  avgBpm: number;
  avgComposure: number;
  survivalRate: number;
  recordedRuns: number;
  breathHolds: number;
  thumbnailUrl: string;
  featuredBundleId: string;
  prompts: { timeSec: number; cue: string; caption: string }[];
}

export type AppView =
  | 'arena'
  | 'record'
  | 'beta-upload'
  | 'playback'
  | 'sessions'
  | 'leaderboard';
