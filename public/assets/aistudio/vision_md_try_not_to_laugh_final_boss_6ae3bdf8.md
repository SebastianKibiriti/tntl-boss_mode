# `VISION.md` — Try Not to Laugh: Final Boss

## 1. Executive Vision & Challenge Positioning
**Try Not to Laugh: Final Boss** turns comedy reaction gauntlets and creator content production into a measurable physiological endurance experience. Powered by the **Presage SmartSpectra SDK**, the app tracks real-time human signals—including pulse, breathing rate, and expressions—to power a live **Composure Meter** that measures when a creator or player begins to crack before a full laugh breaks through.

### Target Challenge Categories
* **Primary:** **Best Overall Human-Sensing App** — Real-time multi-signal sensing driving interactive gameplay and creator telemetry.
* **Secondary:** **Best Game or Interactive Experience** — Live physiological and expression signals directly govern the **Composure Meter**, escalating tension states and logging "Composure Broken" moments.

### Why This Wins
* **Meaningful Multi-Signal Sensing:** Combines pulse, breathing rate, and expression cues into a single **Composure Score (0–100%)** and timestamped spike timeline.
* **Clear Separation of Live Sensing & Replay:** Keeps primary live SmartSpectra processing inside **Creator Record Mode**, while **Viewer Playback Mode** replays saved telemetry bundles cleanly without touching the viewer's camera.
* **Built for Creators & Viewers:** Lets creators record live sessions or test an experimental **Beta** pre-analyzed video upload flow into a saved telemetry bundle, and lets viewers watch replayed runs with synchronized composure bars, spike markers, and end-of-run summary cards.

---

## 2. Architecture & Acceptable Format Selection
**Selected Format:** **Standalone Desktop Application (Electron + Node.js)** using `@smartspectra/node-sdk`.

### Why Desktop (Electron + Node.js) Fits Best
* **Native SDK Support:** SmartSpectra ships as native/desktop SDKs (such as Node.js/Electron) rather than a browser-only script, making a desktop app the most reliable core engine.
* **Deterministic Timeline Sync:** Bundled/local challenge videos and saved session telemetry bundles align cleanly by video elapsed time without third-party video-scraping fragility.
* **Native Capture & Local Bundles:** Supports desktop screen/window capture and local storage of reaction videos paired with **Session Telemetry Bundles**.

---

## 3. Application Operating Modes & Ingestion Flows
The app separates **live SmartSpectra sensing** from **zero-camera playback**, with **Pre-Analyzed Reaction Video Upload** explicitly offered in **Beta Mode**:

### Mode 1: Creator Record Mode (Primary Live Sensing + Session Recording)
* Live SmartSpectra SDK sensing runs directly from the creator's webcam feed during recording.
* Captures raw camera input through SmartSpectra for stronger signal reliability before any picture-in-picture compositing or compression.
* Logs timestamped biometric signals synced to video elapsed time and saves a **Session Telemetry Bundle** alongside the recorded reaction video (plus HUD/overlay export options for creators).

### Ingestion Path 2: Pre-Analyzed Reaction Video Upload *(Beta Mode)*
* **Beta Status & Caveats:** Pre-analyzing an existing reaction video file is offered in **Beta Mode** because pre-recorded reaction videos often suffer from compression artifacts, variable frame rates, camera movement, jump cuts, or small picture-in-picture face/chest framing that can degrade physiological signal accuracy compared to a direct live webcam feed.
* **How It Works:** Allows a user to pick an existing reaction video file and confirm consent before running it through the SmartSpectra analysis pipeline to generate a **Session Telemetry Bundle** that can be loaded into **Viewer Playback Mode** separately from live creator recording.
* **Beta Guardrails:** Displays a `BETA` badge and signal-quality/framing caveats in the UI when analyzing uploaded reaction videos so users treat extracted metrics as experimental rather than guaranteed lab-grade accuracy.

### Mode 2: Viewer Playback Mode (`View Stats` & Telemetry Replay)
* Replays a reaction video paired with its saved **Session Telemetry Bundle** (whether created via **Creator Record Mode** or **Beta Pre-Analyzed Video Upload**).
* **Does not** activate the viewer's webcam or re-run live camera sensing during playback.
* Renders synchronized playback telemetry alongside the video: live composure bar, timestamped spike markers (such as *"almost broke"* or composure breaks), and an end-of-run summary card.

### Optional Companion Flow: Sync & Overlay Mode
* Provides a lightweight floating HUD / hotkey timestamp workflow (`Start`, `Mark Spike`, `Stop`) for creators watching external videos in a browser while logging spikes against a session timeline.

---

## 4. Visual Direction & Core Views
* **Visual Style:** Minimalist dark-mode desktop UI in **black and white** with **neon red** reserved for active states, record actions, spike alerts, and key metrics.
* **Challenge Arena (Main View):** Displays a clean grid/rows of challenge video thumbnails with basic stats (**BPM**, **Composure %**) and a **`View Stats`** button alongside triggers to record or open playback.
* **Creator Record & Beta Video Upload View:** Handles live split-screen recording or Beta reaction-video upload for SmartSpectra telemetry extraction into a saved bundle.
* **Viewer Playback View:** Replays the video with synchronized biometric markers, a composure meter, and a summary card.

---

## 5. Privacy, Consent & Challenge Compliance
Built for the **Presage SmartSpectra SDK Challenge: Round Two** (submissions due **December 27, 2026**):
* **Explicit Camera & Video Consent:** Clear opt-in consent prompt before activating the camera or analyzing reaction footage (including Beta uploaded videos); no covert or non-consensual monitoring.
* **Data & Telemetry Disclosure:** Discloses local storage, retention/deletion controls, and Presage SmartSpectra SDK telemetry per the Presage Telemetry and Privacy documentation in both the app and the DEV submission post.
* **Non-Medical Scope:** Clearly states the app is for entertainment and creator workflows only—not for medical diagnosis, treatment, or medical decision-making.

---

## 6. Build Milestones (Due December 27, 2026)
1. **SDK & Telemetry Core:** Wire `@smartspectra/node-sdk` in Electron with consent gating and **Session Telemetry Bundle** storage.
2. **Arena & Creator Record Mode:** Build the thumbnail array (`BPM`, `Composure %`, `View Stats`) and live split-screen recording flow.
3. **Beta Pre-Analyzed Video Upload & Viewer Playback Mode:** Add Beta reaction-video upload -> SmartSpectra analysis (with beta caveats) -> saved bundle loading into zero-camera **Viewer Playback Mode** with timeline markers and summary card.
4. **Demo Video & DEV Submission:** Publish the public repo with setup instructions, record a demo video showing live/analyzed SmartSpectra signals and playback telemetry, and submit on DEV with `#presagechallenge`.