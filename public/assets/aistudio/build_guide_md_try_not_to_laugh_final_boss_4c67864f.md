# `BUILD_GUIDE.md` — Try Not to Laugh: Final Boss

> **AGENT INSTRUCTION:** Build **Try Not to Laugh: Final Boss** as a standalone **Electron + Node.js + React + TypeScript** desktop application using `@smartspectra/node-sdk` for the **Presage SmartSpectra SDK Challenge: Round Two**. Keep **Creator Record Mode** and the **Beta Pre-Analyzed Video Upload** flow strictly separate from **Viewer Playback Mode** (which plays a video + saved telemetry bundle without activating the camera).

---

## 1. Core System Rules & Operating Modes
* **Project Name:** `Try Not to Laugh: Final Boss`
* **Creator Record Mode:** Activates `@smartspectra/node-sdk` on the creator's live camera stream, captures reaction/screen video, logs timestamped biometric telemetry synced to video elapsed time, and saves a **Session Telemetry Bundle** (`videoRef` + `telemetry[]` + summary stats) with HUD/overlay export support.
* **Pre-Analyzed Reaction Video Upload *(Beta Mode)*:** Marked clearly as **BETA** in the UI; lets a user pick an existing reaction video file and confirm consent before running SmartSpectra video analysis to output a **Session Telemetry Bundle** for **Viewer Playback Mode**, while surfacing explicit caveats about compression, FPS, movement, cropping, or framing affecting signal reliability.
* **Viewer Playback Mode (`View Stats`):** Loads a reaction video + saved **Session Telemetry Bundle** and plays them back together with **no camera activation** and no live re-sensing, displaying a synchronized composure meter, timestamped spike markers, and a run summary card.

---

## 2. Visual Design System (Black, White & Neon Red)
* **Backgrounds:** Matte black (`#0A0A0A`) canvas, dark charcoal (`#121212`) cards with subtle `1px solid #222222` borders.
* **Text:** Crisp white (`#FFFFFF`) primary text, muted gray (`#888888`) secondary labels, monospace numbers (`JetBrains Mono`) for BPM, percentages, and timestamps.
* **Accent Color:** **Neon Red (`#FF1E38`)** for primary record actions, active indicators, spike markers, and critical composure states.
* **Thumbnails:** High-contrast monochrome/desaturated thumbnails in card grids so neon red stats and `View Stats` controls stand out clearly.

---

## 3. Recommended Desktop Project Structure
```text
tntl-final-boss/
├── electron/
│   ├── main.ts                  # Electron window, IPC handlers, file/recording capture
│   ├── preload.ts               # Typed IPC bridge for SDK, beta upload analysis & bundles
│   ├── smartspectraEngine.ts    # @smartspectra/node-sdk live stream + beta video analyzer
│   └── bundleStore.ts           # Local JSON/media storage + delete/wipe controls
├── src/
│   ├── types/session.ts         # TelemetrySample, SpikeMarker, SessionTelemetryBundle
│   ├── utils/composure.ts       # Composure score calculation & spike marker extraction
│   ├── components/
│   │   ├── ConsentDialog.tsx    # Explicit consent & Presage telemetry/non-medical notice
│   │   ├── ComposureMeter.tsx   # Live / synced composure gauge (white -> neon red)
│   │   └── PlaybackTimeline.tsx # Scrubber with spike markers & sync cursor
│   ├── views/
│   │   ├── ArenaHome.tsx        # Thumbnail grid with basic stats + View Stats button
│   │   ├── CreatorRecordView.tsx# Live SmartSpectra sensing + reaction recording
│   │   ├── BetaUploadView.tsx   # Beta reaction video upload + caveats -> bundle generator
│   │   └── ViewerPlaybackView.tsx# Zero-camera replay + telemetry markers + summary card
│   └── App.tsx
├── .env.example
└── README.md
```

---

## 4. Data Schema (`src/types/session.ts`)
```ts
export type IngestionSource = 'live-record' | 'beta-uploaded-video';

export interface TelemetrySample {
  timeSec: number;
  pulseBpm?: number;
  breathingRate?: number;
  expressionScore?: number; // 0.0 - 1.0
  composure: number;        // 0 - 100
}

export interface SpikeMarker {
  id: string;
  timeSec: number;
  label: string;            // e.g., "Almost Broke", "Pulse Spike", "Composure Broken"
  severity: 'warn' | 'critical';
}

export interface SessionTelemetryBundle {
  id: string;
  title: string;
  source: IngestionSource;
  isBeta?: boolean;
  caveatNote?: string;
  createdAt: string;
  videoPath: string;
  durationSec: number;
  finalComposure: number;
  peakPulseBpm?: number;
  avgBreathingRate?: number;
  spikes: SpikeMarker[];
  samples: TelemetrySample[];
}
```

---

## 5. Implementation Steps for Coding Agents
1. **Scaffold Electron + Vite + React + TypeScript + Tailwind:** Configure the black/white/neon-red theme tokens and typed IPC channels in `electron/preload.ts`.
2. **Implement Consent & SmartSpectra Engine:** Build `ConsentDialog.tsx` and `smartspectraEngine.ts` using `@smartspectra/node-sdk` for (a) live camera sessions in **Creator Record Mode** and (b) **Beta** video-file telemetry extraction in `BetaUploadView.tsx` (with clear framing/compression/FPS caveats), outputting `SessionTelemetryBundle` records.
3. **Build Arena Home (`ArenaHome.tsx`):** Render video thumbnails with concise stats (`BPM` / `Composure %`), a **`View Stats`** button to open **Viewer Playback Mode**, and actions to start **Creator Record Mode** or open the **Beta** reaction-video upload flow.
4. **Build Viewer Playback Mode (`ViewerPlaybackView.tsx`):** Play the reaction video and step through `samples` and `spikes` by `timeSec` with **no camera activation**, rendering the composure meter, clickable spike markers, Beta badge/caveats when applicable, and end-of-run summary card.
5. **Add Privacy Controls & Submission Docs:** Include session deletion / data wipe controls, a clear telemetry and non-medical disclaimer, `.env.example`, and setup instructions in `README.md` for the December 27 DEV submission.