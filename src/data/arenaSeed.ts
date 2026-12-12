import { ArenaChallenge, SessionTelemetryBundle, TelemetrySample } from '../types/session';
import { calculateComposureScore, extractSpikeMarkers } from '../utils/composure';

function buildRealisticSamples(
  durationSec: number,
  baselineBpm: number,
  strainProfile: Array<{ at: number; expr: number; bpmBoost: number; breath: number }>
): TelemetrySample[] {
  const samples: TelemetrySample[] = [];
  const step = 0.5;
  for (let t = 0; t <= durationSec; t += step) {
    let expr = 0.06 + Math.sin(t * 0.7) * 0.03;
    let bpm = baselineBpm + Math.sin(t * 0.35) * 2.5;
    let breath = 15 + Math.cos(t * 0.4) * 1.2;

    for (const peak of strainProfile) {
      const dist = Math.abs(t - peak.at);
      if (dist < 4.5) {
        const weight = Math.exp(-(dist * dist) / 4.2);
        expr = Math.max(expr, peak.expr * weight + 0.08);
        bpm += peak.bpmBoost * weight;
        breath = peak.breath * weight + breath * (1 - weight);
      }
    }

    const clampedExpr = Number(Math.min(0.98, Math.max(0.02, expr)).toFixed(2));
    const clampedBpm = Math.round(Math.min(148, Math.max(58, bpm)));
    const clampedBreath = Number(Math.min(26, Math.max(8, breath)).toFixed(1));
    const composure = calculateComposureScore({
      pulseBpm: clampedBpm,
      baselineBpm,
      breathingRate: clampedBreath,
      expressionScore: clampedExpr,
    });

    samples.push({
      timeSec: Number(t.toFixed(1)),
      pulseBpm: clampedBpm,
      breathingRate: clampedBreath,
      expressionScore: clampedExpr,
      composure,
    });
  }
  return samples;
}

export const ARENA_CHALLENGES: ArenaChallenge[] = [
  {
    id: 'ultimate-meme-gauntlet',
    title: 'The Ultimate Meme Gauntlet',
    subtitle: '2026 Edition · The most failed challenge in arena history. Can you hold composure?',
    category: 'Most Popular',
    intensity: 'Extreme',
    levelLabel: 'Arena Boss · Level 5',
    durationLabel: '00:36',
    durationSec: 36,
    avgBpm: 112,
    avgComposure: 41,
    survivalRate: 8,
    recordedRuns: 2480,
    breathHolds: 7,
    thumbnailUrl: '/src/assets/images/arena_hero_gauntlet_1797066652110.jpg',
    featuredBundleId: 'seed-gauntlet-boss',
    prompts: [
      { timeSec: 0, cue: 'Baseline Calibration', caption: 'Keep a neutral face. Baseline pulse locked.' },
      { timeSec: 7, cue: 'Clip 01 · Silent Stare', caption: 'Deadpan elevator awkwardness begins.' },
      { timeSec: 15, cue: 'Clip 02 · Bass-Boosted Cut', caption: 'Sudden audio drop and frame freeze.' },
      { timeSec: 23, cue: 'Clip 03 · Cat Reaction Loop', caption: 'Unblinking cat stares into the microphone.' },
      { timeSec: 30, cue: 'Final Boss · Rapid Fire', caption: 'Triple meme cut with zero pause.' },
    ],
  },
  {
    id: 'office-memes-compilation',
    title: 'Office Memes Compilation',
    subtitle: 'Muted Teams calls, accidental screen shares, and dry corporate chaos.',
    category: 'Memes',
    intensity: 'Standard',
    levelLabel: 'Level 2 · Endurance',
    durationLabel: '00:30',
    durationSec: 30,
    avgBpm: 84,
    avgComposure: 72,
    survivalRate: 34,
    recordedRuns: 912,
    breathHolds: 3,
    thumbnailUrl: '/src/assets/images/thumb_office_memes_1797066654741.jpg',
    featuredBundleId: 'seed-office-run',
    prompts: [
      { timeSec: 0, cue: 'Baseline Lock', caption: 'Stare straight at the camera.' },
      { timeSec: 8, cue: 'Clip 01 · Unmuted Mic', caption: 'Someone forgets they are live on camera.' },
      { timeSec: 18, cue: 'Clip 02 · Reply-All Storm', caption: 'Increasingly unhinged spreadsheet replies.' },
      { timeSec: 25, cue: 'Clip 03 · Printer Jam', caption: 'Silent slapstick breakdown.' },
    ],
  },
  {
    id: 'water-in-mouth-challenge',
    title: 'Water in Mouth Challenge',
    subtitle: 'High-risk pressure test where a single smirk breaks containment.',
    category: 'Most Popular',
    intensity: 'Extreme',
    levelLabel: 'Community Fav · Level 4',
    durationLabel: '00:32',
    durationSec: 32,
    avgBpm: 114,
    avgComposure: 45,
    survivalRate: 12,
    recordedRuns: 1420,
    breathHolds: 6,
    thumbnailUrl: '/src/assets/images/thumb_water_challenge_1797066654165.jpg',
    featuredBundleId: 'seed-water-run',
    prompts: [
      { timeSec: 0, cue: 'Seal Check', caption: 'Cheeks full. Maintain steady nasal breathing.' },
      { timeSec: 9, cue: 'Clip 01 · Unexpected Whisper', caption: 'Absurdly quiet ASMR interruption.' },
      { timeSec: 19, cue: 'Clip 02 · Delayed Punchline', caption: 'Sudden zoom-in on confused bystander.' },
      { timeSec: 27, cue: 'Clip 03 · Final Bait', caption: 'Slow-motion sneeze bait.' },
    ],
  },
  {
    id: 'impossible-level-99',
    title: 'Impossible Level 99',
    subtitle: 'Rapid surreal cuts engineered to spike heart rate and break jaw tension.',
    category: 'Critical Strain',
    intensity: 'Extreme',
    levelLabel: 'Creator Choice · Level 5',
    durationLabel: '00:34',
    durationSec: 34,
    avgBpm: 121,
    avgComposure: 39,
    survivalRate: 8,
    recordedRuns: 780,
    breathHolds: 8,
    thumbnailUrl: '/src/assets/images/thumb_impossible_corridor_1797066654638.jpg',
    featuredBundleId: 'seed-level99-run',
    prompts: [
      { timeSec: 0, cue: 'Arena Entry', caption: 'Deep breath. Keep shoulders relaxed.' },
      { timeSec: 6, cue: 'Wave 01 · Timing Trap', caption: 'False setup followed by absurd cut.' },
      { timeSec: 16, cue: 'Wave 02 · Audio Glitch', caption: 'Pitch-shifted voice crack.' },
      { timeSec: 26, cue: 'Wave 03 · Boss Sequence', caption: 'Back-to-back surreal clips.' },
    ],
  },
  {
    id: 'laugh-20-pushups',
    title: 'Laugh = 20 Pushups',
    subtitle: 'Physical penalty gauntlet elevating baseline heart rate between clips.',
    category: 'Short Runs',
    intensity: 'High Intensity',
    levelLabel: 'Level 3 · Strain',
    durationLabel: '00:28',
    durationSec: 28,
    avgBpm: 108,
    avgComposure: 58,
    survivalRate: 21,
    recordedRuns: 640,
    breathHolds: 5,
    thumbnailUrl: '/src/assets/images/thumb_pushups_challenge_1797066654225.jpg',
    featuredBundleId: 'seed-pushups-run',
    prompts: [
      { timeSec: 0, cue: 'Elevated Baseline', caption: 'Heart rate already climbing.' },
      { timeSec: 8, cue: 'Clip 01 · Gym Fail', caption: 'Unexpected yoga ball physics.' },
      { timeSec: 19, cue: 'Clip 02 · Coach Commentary', caption: 'Deadpan narration over chaos.' },
    ],
  },
  {
    id: 'animal-memes-sprint',
    title: 'Animal Memes Sprint',
    subtitle: 'Short-form chaotic pets, dramatic huskies, and suspicious Shiba stares.',
    category: 'Animals',
    intensity: 'Standard',
    levelLabel: 'Level 2 · Sprint',
    durationLabel: '00:26',
    durationSec: 26,
    avgBpm: 88,
    avgComposure: 74,
    survivalRate: 41,
    recordedRuns: 1105,
    breathHolds: 2,
    thumbnailUrl: '/src/assets/images/thumb_animal_memes_1797066653992.jpg',
    featuredBundleId: 'seed-animal-run',
    prompts: [
      { timeSec: 0, cue: 'Warmup', caption: 'Neutral expression check.' },
      { timeSec: 7, cue: 'Clip 01 · Side-Eye Shiba', caption: 'Dramatic zoom with vine boom.' },
      { timeSec: 16, cue: 'Clip 02 · Husky Argument', caption: 'Full vocal debate with owner.' },
    ],
  },
];

function createSeedBundle(
  id: string,
  challengeId: string,
  title: string,
  creatorName: string,
  source: 'live-record' | 'beta-uploaded-video',
  durationSec: number,
  baselineBpm: number,
  strainProfile: Array<{ at: number; expr: number; bpmBoost: number; breath: number }>,
  createdAt: string
): SessionTelemetryBundle {
  const samples = buildRealisticSamples(durationSec, baselineBpm, strainProfile);
  const spikes = extractSpikeMarkers(samples);
  const peakPulseBpm = Math.max(...samples.map((s) => s.pulseBpm ?? baselineBpm));
  const avgBreathingRate = Number(
    (samples.reduce((acc, s) => acc + (s.breathingRate ?? 15), 0) / samples.length).toFixed(1)
  );
  const avgComposure = Math.round(
    samples.reduce((acc, s) => acc + s.composure, 0) / samples.length
  );

  return {
    id,
    challengeId,
    title,
    creatorName,
    source,
    isBeta: source === 'beta-uploaded-video',
    caveatNote:
      source === 'beta-uploaded-video'
        ? 'Beta pre-analyzed upload: optical signal accuracy depends on video bitrate, steady framing, and consistent lighting.'
        : undefined,
    createdAt,
    videoPath: `seed://${challengeId}`,
    durationSec,
    finalComposure: avgComposure,
    peakPulseBpm,
    avgBreathingRate,
    breathHolds: spikes.length + 2,
    spikes,
    samples,
  };
}

export const SEED_BUNDLES: SessionTelemetryBundle[] = [
  createSeedBundle(
    'seed-gauntlet-boss',
    'ultimate-meme-gauntlet',
    'The Ultimate Meme Gauntlet · Creator Run',
    'Maya Vance',
    'live-record',
    36,
    76,
    [
      { at: 10, expr: 0.42, bpmBoost: 16, breath: 10 },
      { at: 21, expr: 0.64, bpmBoost: 28, breath: 9.5 },
      { at: 31, expr: 0.86, bpmBoost: 38, breath: 22 },
    ],
    '2026-12-09T19:20:00Z'
  ),
  createSeedBundle(
    'seed-water-run',
    'water-in-mouth-challenge',
    'Water in Mouth · Round 4 Hold',
    'Devon Park',
    'live-record',
    32,
    78,
    [
      { at: 11, expr: 0.52, bpmBoost: 22, breath: 9 },
      { at: 24, expr: 0.79, bpmBoost: 36, breath: 21 },
    ],
    '2026-12-10T14:15:00Z'
  ),
  createSeedBundle(
    'seed-office-run',
    'office-memes-compilation',
    'Office Memes · Deadpan Run',
    'Elena Rostova',
    'live-record',
    30,
    68,
    [
      { at: 13, expr: 0.22, bpmBoost: 8, breath: 13 },
      { at: 24, expr: 0.31, bpmBoost: 12, breath: 12 },
    ],
    '2026-12-11T09:40:00Z'
  ),
  createSeedBundle(
    'seed-level99-run',
    'impossible-level-99',
    'Impossible Level 99 · Critical Strain',
    'Marcus Cole',
    'beta-uploaded-video',
    34,
    80,
    [
      { at: 8, expr: 0.48, bpmBoost: 24, breath: 10.5 },
      { at: 18, expr: 0.72, bpmBoost: 35, breath: 9.2 },
      { at: 29, expr: 0.91, bpmBoost: 42, breath: 23.5 },
    ],
    '2026-12-11T18:05:00Z'
  ),
  createSeedBundle(
    'seed-pushups-run',
    'laugh-20-pushups',
    'Laugh = 20 Pushups · Endurance',
    'Tariq Ali',
    'live-record',
    28,
    86,
    [
      { at: 10, expr: 0.38, bpmBoost: 18, breath: 19 },
      { at: 22, expr: 0.59, bpmBoost: 26, breath: 22 },
    ],
    '2026-12-11T21:10:00Z'
  ),
  createSeedBundle(
    'seed-animal-run',
    'animal-memes-sprint',
    'Animal Memes Sprint · Iron Jaw',
    'Nadia Lin',
    'live-record',
    26,
    70,
    [
      { at: 9, expr: 0.16, bpmBoost: 7, breath: 14 },
      { at: 19, expr: 0.25, bpmBoost: 11, breath: 13 },
    ],
    '2026-12-12T00:30:00Z'
  ),
];
