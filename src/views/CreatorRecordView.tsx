import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Download,
  Flag,
  Play,
  Square,
} from 'lucide-react';
import { ComposureMeter } from '../components/ComposureMeter';
import { ConsentDialog } from '../components/ConsentDialog';
import {
  ArenaChallenge,
  SessionTelemetryBundle,
  SpikeMarker,
  TelemetrySample,
} from '../types/session';
import {
  exportHudOverlayCueSheet,
  hasConsentForMode,
  recordConsentForMode,
  saveSessionBundle,
} from '../utils/bundleStore';
import { extractSpikeMarkers, formatTimestamp } from '../utils/composure';
import { SmartSpectraLiveProcessor } from '../utils/smartspectraEngine';

interface CreatorRecordViewProps {
  challenges: ArenaChallenge[];
  initialChallengeId?: string;
  onSessionSaved: (bundle: SessionTelemetryBundle) => void;
  onOpenPlayback: (bundleId: string) => void;
  onOpenBetaUpload: () => void;
}

export const CreatorRecordView: React.FC<CreatorRecordViewProps> = ({
  challenges,
  initialChallengeId,
  onSessionSaved,
  onOpenPlayback,
  onOpenBetaUpload,
}) => {
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>(
    initialChallengeId || challenges[0]?.id || ''
  );
  const [syncExternalMode, setSyncExternalMode] = useState(false);
  const [creatorName, setCreatorName] = useState('Arena Creator');
  const [sessionTitle, setSessionTitle] = useState('');

  const [consentOpen, setConsentOpen] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [signalQuality, setSignalQuality] = useState(0);

  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [liveSample, setLiveSample] = useState<TelemetrySample>({
    timeSec: 0,
    pulseBpm: 72,
    breathingRate: 15,
    expressionScore: 0.04,
    composure: 96,
  });
  const [manualSpikes, setManualSpikes] = useState<SpikeMarker[]>([]);
  const [savedBundle, setSavedBundle] = useState<SessionTelemetryBundle | null>(null);
  const [saving, setSaving] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const processorRef = useRef<SmartSpectraLiveProcessor>(new SmartSpectraLiveProcessor());
  const samplesRef = useRef<TelemetrySample[]>([]);
  const recordStartMsRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);

  const selectedChallenge = challenges.find((c) => c.id === selectedChallengeId) ?? challenges[0];

  const stopCameraTracks = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setIsRecording(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCameraTracks();
    };
  }, [stopCameraTracks]);

  const startLiveCamera = useCallback(async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: true,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      processorRef.current.reset();
      setCameraActive(true);

      // Start passive SmartSpectra preview loop (logs only while recording)
      if (timerRef.current) window.clearInterval(timerRef.current);
      timerRef.current = window.setInterval(() => {
        if (!videoRef.current) return;
        const nowElapsed =
          recordStartMsRef.current > 0
            ? (Date.now() - recordStartMsRef.current) / 1000
            : performance.now() / 1000;
        const reading = processorRef.current.processFrame(videoRef.current, nowElapsed);
        if (reading) {
          setSignalQuality(reading.signalQuality);
          setLiveSample(reading.sample);
          if (recorderRef.current?.state === 'recording') {
            samplesRef.current.push(reading.sample);
            setElapsedSec(reading.sample.timeSec);
          }
        }
      }, 350);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to access webcam. Check browser permissions and camera availability.';
      setCameraError(msg);
      setCameraActive(false);
    }
  }, []);

  const handleRequestCamera = () => {
    if (hasConsentForMode('live-record')) {
      void startLiveCamera();
    } else {
      setConsentOpen(true);
    }
  };

  const handleStartRecording = () => {
    if (!streamRef.current) return;
    setSavedBundle(null);
    samplesRef.current = [];
    setManualSpikes([]);
    chunksRef.current = [];
    processorRef.current.reset();
    recordStartMsRef.current = Date.now();
    setElapsedSec(0);

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : '';

    const recorder = mimeType
      ? new MediaRecorder(streamRef.current, { mimeType })
      : new MediaRecorder(streamRef.current);

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        chunksRef.current.push(e.data);
      }
    };

    recorder.onstop = async () => {
      setSaving(true);
      try {
        const blob = new Blob(chunksRef.current, { type: mimeType || 'video/webm' });
        const recordedSamples =
          samplesRef.current.length > 0
            ? samplesRef.current
            : [{ ...liveSample, timeSec: Math.max(1, elapsedSec) }];

        const durationSec = Math.max(
          2,
          Number(((Date.now() - recordStartMsRef.current) / 1000).toFixed(1))
        );
        const autoSpikes = extractSpikeMarkers(recordedSamples);
        const allSpikes = [...manualSpikes, ...autoSpikes].sort((a, b) => a.timeSec - b.timeSec);
        const peakPulseBpm = Math.max(...recordedSamples.map((s) => s.pulseBpm ?? 74));
        const avgBreathingRate = Number(
          (
            recordedSamples.reduce((acc, s) => acc + (s.breathingRate ?? 15), 0) /
            recordedSamples.length
          ).toFixed(1)
        );
        const finalComposure = Math.round(
          recordedSamples.reduce((acc, s) => acc + s.composure, 0) / recordedSamples.length
        );

        const id = `live-${Date.now()}`;
        const videoKey = `idb://video-${id}`;
        const bundle: SessionTelemetryBundle = {
          id,
          title:
            sessionTitle.trim() ||
            `${selectedChallenge?.title || 'Custom Reaction'} · Live Run`,
          challengeId: syncExternalMode ? undefined : selectedChallenge?.id,
          creatorName: creatorName.trim() || 'Arena Creator',
          source: 'live-record',
          isBeta: false,
          createdAt: new Date().toISOString(),
          videoPath: videoKey,
          durationSec,
          finalComposure,
          peakPulseBpm,
          avgBreathingRate,
          breathHolds: allSpikes.length + 1,
          spikes: allSpikes,
          samples: recordedSamples,
        };

        await saveSessionBundle(bundle, blob);
        setSavedBundle(bundle);
        onSessionSaved(bundle);
      } finally {
        setSaving(false);
        recordStartMsRef.current = 0;
      }
    };

    recorderRef.current = recorder;
    recorder.start(500);
    setIsRecording(true);
  };

  const handleStopRecording = () => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleMarkSpike = useCallback(
    (label = 'Manual Spike', severity: 'warn' | 'critical' = 'warn') => {
      if (!isRecording) return;
      const t = Number(((Date.now() - recordStartMsRef.current) / 1000).toFixed(1));
      setManualSpikes((prev) => [
        ...prev,
        {
          id: `manual-${t}-${prev.length}`,
          timeSec: t,
          label,
          severity,
        },
      ]);
    },
    [isRecording]
  );

  // Hotkey support for Sync & Overlay Mode: M = Mark Spike
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key.toLowerCase() === 'm' && isRecording) {
        e.preventDefault();
        handleMarkSpike('Hotkey Spike', 'critical');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isRecording, handleMarkSpike]);

  // Active challenge prompt based on recording elapsed time
  const activePrompt = (() => {
    if (!selectedChallenge) return null;
    let current = selectedChallenge.prompts[0];
    for (const p of selectedChallenge.prompts) {
      if (elapsedSec >= p.timeSec) current = p;
    }
    return current;
  })();

  return (
    <div className="space-y-6">
      <ConsentDialog
        isOpen={consentOpen}
        mode="live-record"
        onAccept={() => {
          recordConsentForMode('live-record');
          setConsentOpen(false);
          void startLiveCamera();
        }}
        onDecline={() => setConsentOpen(false)}
      />

      {/* Mode Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#222222] pb-5">
        <div>
          <p className="text-xs font-medium text-[#FF1E38] uppercase tracking-wider">
            Mode 1 · Live SmartSpectra Camera Sensing
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-white mt-1">
            Creator Record Studio
          </h1>
          <p className="text-xs text-[#888888] mt-1">
            Captures raw webcam frames for pulse, breathing, and expression composure before saving a synced Session Telemetry Bundle.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSyncExternalMode((v) => !v)}
            className={`px-3.5 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              syncExternalMode
                ? 'bg-white text-[#0A0A0A] border-white font-semibold'
                : 'bg-[#121212] text-[#CCCCCC] border-[#222222] hover:border-white'
            }`}
          >
            {syncExternalMode ? 'External Sync HUD: On' : 'External Sync HUD'}
          </button>
          <button
            type="button"
            onClick={onOpenBetaUpload}
            className="px-3.5 py-2 text-xs font-medium border border-[#222222] bg-[#121212] text-[#CCCCCC] hover:border-white hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Switch to Beta Video Upload
          </button>
        </div>
      </div>

      {/* Session Configuration Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border border-[#222222] bg-[#121212] p-4">
        <div>
          <label htmlFor="creator-name" className="block text-[11px] text-[#888888] mb-1.5">
            Creator Handle
          </label>
          <input
            id="creator-name"
            type="text"
            value={creatorName}
            onChange={(e) => setCreatorName(e.target.value)}
            className="w-full border border-[#222222] bg-[#0A0A0A] px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="session-title" className="block text-[11px] text-[#888888] mb-1.5">
            Session Title (Optional)
          </label>
          <input
            id="session-title"
            type="text"
            value={sessionTitle}
            onChange={(e) => setSessionTitle(e.target.value)}
            placeholder={selectedChallenge ? `${selectedChallenge.title} · Live Run` : 'Custom Session'}
            className="w-full border border-[#222222] bg-[#0A0A0A] px-3 py-2 text-xs text-white placeholder-[#555555] focus:border-white focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="challenge-select" className="block text-[11px] text-[#888888] mb-1.5">
            Challenge Prompt Deck
          </label>
          <select
            id="challenge-select"
            value={selectedChallengeId}
            disabled={syncExternalMode}
            onChange={(e) => setSelectedChallengeId(e.target.value)}
            className="w-full border border-[#222222] bg-[#0A0A0A] px-3 py-2 text-xs text-white focus:border-white focus:outline-none disabled:opacity-50"
          >
            {challenges.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({c.durationLabel})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Split Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Challenge Stage OR External Sync HUD */}
        <div className="lg:col-span-7 border border-[#222222] bg-[#121212] flex flex-col justify-between overflow-hidden">
          {syncExternalMode ? (
            <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#FF1E38] uppercase tracking-wider">
                  Sync &amp; Overlay Companion Mode
                </p>
                <h2 className="font-display text-2xl font-bold uppercase text-white">
                  React to Any External Browser Video
                </h2>
                <p className="text-xs text-[#888888] leading-relaxed max-w-lg">
                  Keep this window visible beside YouTube, TikTok, or Twitch. Press{' '}
                  <kbd className="border border-[#333333] bg-[#0A0A0A] px-1.5 py-0.5 font-mono-tabular text-white">
                    M
                  </kbd>{' '}
                  anytime while recording to drop a timestamped spike marker onto your SmartSpectra timeline.
                </p>
              </div>

              <div className="border border-[#222222] bg-[#0A0A0A] p-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#888888]">Logged Spikes This Session</span>
                  <span className="font-mono-tabular text-white font-semibold">
                    {manualSpikes.length} marked
                  </span>
                </div>
                {manualSpikes.length === 0 ? (
                  <p className="text-xs text-[#666666]">
                    No manual spikes logged yet. Start recording and press M or click Mark Spike.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {manualSpikes.map((s) => (
                      <span
                        key={s.id}
                        className="border border-[#FF1E38]/50 bg-[#FF1E38]/10 px-2.5 py-1 text-[11px] font-mono-tabular text-[#FF1E38]"
                      >
                        {formatTimestamp(s.timeSec)} · {s.label}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="relative flex-1 min-h-[320px] flex flex-col justify-end bg-[#0A0A0A]">
              {selectedChallenge && (
                <img
                  src={selectedChallenge.thumbnailUrl}
                  alt={selectedChallenge.title}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover grayscale contrast-115 opacity-55"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/50 to-transparent" />

              <div className="relative z-10 p-6 space-y-3">
                <div className="flex items-center justify-between text-xs font-mono-tabular">
                  <span className="text-[#FF1E38] font-semibold uppercase">
                    {selectedChallenge?.title}
                  </span>
                  <span className="text-white">
                    {formatTimestamp(elapsedSec)} / {selectedChallenge?.durationLabel}
                  </span>
                </div>

                {activePrompt && (
                  <div className="border border-[#222222] bg-[#0A0A0A]/90 p-4">
                    <p className="text-[11px] font-mono-tabular text-[#888888] uppercase">
                      {activePrompt.cue}
                    </p>
                    <p className="mt-1 text-base font-semibold text-white">
                      {activePrompt.caption}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Recording Control Footer */}
          <div className="border-t border-[#222222] bg-[#121212] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {!cameraActive ? (
                <button
                  type="button"
                  onClick={handleRequestCamera}
                  className="inline-flex items-center gap-2 bg-white text-[#0A0A0A] hover:bg-[#E5E5E5] px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors whitespace-nowrap"
                >
                  <Camera className="h-4 w-4" />
                  <span>Enable Camera Feed</span>
                </button>
              ) : !isRecording ? (
                <button
                  type="button"
                  onClick={handleStartRecording}
                  className="inline-flex items-center gap-2 bg-[#FF1E38] hover:bg-[#e01830] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-colors whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Start Recording</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopRecording}
                  className="inline-flex items-center gap-2 bg-white text-[#0A0A0A] hover:bg-[#E5E5E5] px-5 py-2 text-xs font-semibold uppercase tracking-wider transition-colors whitespace-nowrap"
                >
                  <Square className="h-3.5 w-3.5 fill-current text-[#FF1E38]" />
                  <span>Stop &amp; Save Bundle</span>
                </button>
              )}

              {isRecording && (
                <button
                  type="button"
                  onClick={() => handleMarkSpike('Almost Broke', 'warn')}
                  className="inline-flex items-center gap-1.5 border border-[#333333] hover:border-[#FF1E38] px-3.5 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap"
                >
                  <Flag className="h-3.5 w-3.5 text-[#FF1E38]" />
                  <span>Mark Spike (M)</span>
                </button>
              )}
            </div>

            {cameraActive && (
              <button
                type="button"
                onClick={stopCameraTracks}
                className="inline-flex items-center gap-1.5 text-xs text-[#888888] hover:text-white transition-colors whitespace-nowrap"
              >
                <CameraOff className="h-3.5 w-3.5" />
                <span>Release Camera</span>
              </button>
            )}
          </div>
        </div>

        {/* Right: Live Webcam + SmartSpectra Composure HUD */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <div className="relative aspect-video border border-[#222222] bg-[#0A0A0A] overflow-hidden">
            <video
              ref={videoRef}
              muted
              playsInline
              className={`h-full w-full object-cover -scale-x-100 ${
                cameraActive ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* Face ROI Reticle when camera is active */}
            {cameraActive && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-36 w-28 border border-white/30 relative">
                  <span className="absolute -top-5 left-0 text-[10px] font-mono-tabular text-white/70">
                    ROI LOCK · {signalQuality}% SNR
                  </span>
                </div>
              </div>
            )}

            {/* Live recording telemetry indicator (only shown when actively recording) */}
            {isRecording && (
              <div className="absolute top-3 left-3 flex items-center gap-2 bg-[#0A0A0A]/85 px-2.5 py-1 border border-[#FF1E38]/50">
                <span className="h-2 w-2 rounded-full bg-[#FF1E38] animate-pulse" />
                <span className="font-mono-tabular text-[11px] font-semibold text-white">
                  REC {formatTimestamp(elapsedSec)}
                </span>
              </div>
            )}

            {!cameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-3">
                {cameraError ? (
                  <>
                    <AlertCircle className="h-7 w-7 text-[#FF1E38]" />
                    <p className="text-xs font-medium text-white">Camera Unavailable</p>
                    <p className="text-[11px] text-[#888888] max-w-xs">{cameraError}</p>
                    <button
                      type="button"
                      onClick={handleRequestCamera}
                      className="border border-[#333333] hover:border-white px-3.5 py-1.5 text-xs text-white transition-colors"
                    >
                      Retry Camera
                    </button>
                  </>
                ) : (
                  <>
                    <Camera className="h-7 w-7 text-[#888888]" />
                    <p className="text-xs font-medium text-white">Camera Inactive</p>
                    <p className="text-[11px] text-[#888888] max-w-xs">
                      Camera stays off until you explicitly consent and enable Creator Record Mode.
                    </p>
                  </>
                )}
              </div>
            )}
          </div>

          <ComposureMeter
            composure={liveSample.composure}
            pulseBpm={liveSample.pulseBpm}
            breathingRate={liveSample.breathingRate}
            expressionScore={liveSample.expressionScore}
          />

          {saving && (
            <div className="border border-[#222222] bg-[#121212] p-4 text-xs text-[#CCCCCC]">
              Saving recorded video and Session Telemetry Bundle locally...
            </div>
          )}

          {savedBundle && (
            <div className="border border-[#FF1E38]/60 bg-[#121212] p-5 space-y-3">
              <div className="flex items-center gap-2 text-white font-medium text-sm">
                <CheckCircle2 className="h-4 w-4 text-[#FF1E38]" />
                <span>Session Telemetry Bundle Saved</span>
              </div>
              <p className="text-xs text-[#888888]">
                Final Composure {savedBundle.finalComposure}% · Peak Pulse {savedBundle.peakPulseBpm} BPM · {savedBundle.spikes.length} spike markers
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    stopCameraTracks();
                    onOpenPlayback(savedBundle.id);
                  }}
                  className="bg-[#FF1E38] hover:bg-[#e01830] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-colors whitespace-nowrap"
                >
                  Open Viewer Playback
                </button>
                <button
                  type="button"
                  onClick={() => exportHudOverlayCueSheet(savedBundle)}
                  className="inline-flex items-center gap-1.5 border border-[#333333] hover:border-white px-3.5 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export HUD Overlay</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
