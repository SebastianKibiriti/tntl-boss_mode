import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CameraOff,
  Download,
  Pause,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { ComposureMeter } from '../components/ComposureMeter';
import { PlaybackTimeline } from '../components/PlaybackTimeline';
import { ArenaChallenge, SessionTelemetryBundle } from '../types/session';
import {
  exportBundleAsJson,
  exportHudOverlayCueSheet,
  getVideoBlob,
} from '../utils/bundleStore';
import { formatTimestamp, getComposureLabel } from '../utils/composure';
import { renderSeedReplayFrame } from '../utils/demoVideoGenerator';

interface ViewerPlaybackViewProps {
  bundle: SessionTelemetryBundle;
  challenge?: ArenaChallenge;
  isUserOwned: boolean;
  onBack: () => void;
  onDeleteBundle: (bundleId: string) => void;
}

export const ViewerPlaybackView: React.FC<ViewerPlaybackViewProps> = ({
  bundle,
  challenge,
  isUserOwned,
  onBack,
  onDeleteBundle,
}) => {
  const [videoObjectUrl, setVideoObjectUrl] = useState<string | null>(null);
  const [videoMissing, setVideoMissing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<1 | 1.5 | 2>(1);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);

  const isSeededReplay = bundle.videoPath.startsWith('seed://');

  // Load IndexedDB video blob if user-recorded or Beta uploaded
  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    setVideoObjectUrl(null);
    setVideoMissing(false);
    setCurrentTimeSec(0);
    setIsPlaying(false);

    if (!isSeededReplay) {
      getVideoBlob(bundle.videoPath)
        .then((blob) => {
          if (!active) return;
          if (blob) {
            createdUrl = URL.createObjectURL(blob);
            setVideoObjectUrl(createdUrl);
          } else {
            setVideoMissing(true);
          }
        })
        .catch(() => {
          if (active) setVideoMissing(true);
        });
    }

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [bundle.id, bundle.videoPath, isSeededReplay]);

  // Preload monochrome background image for seeded canvas replay
  useEffect(() => {
    if (!isSeededReplay || !challenge?.thumbnailUrl) {
      bgImgRef.current = null;
      return;
    }
    const img = new Image();
    img.src = challenge.thumbnailUrl;
    img.onload = () => {
      bgImgRef.current = img;
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          renderSeedReplayFrame(
            ctx,
            canvasRef.current.width,
            canvasRef.current.height,
            challenge,
            bundle,
            currentTimeSec,
            img
          );
        }
      }
    };
  }, [isSeededReplay, challenge, bundle]);

  // Synced Canvas Loop for seeded demo runs (zero camera)
  useEffect(() => {
    if (!isSeededReplay) return;

    const drawCurrent = (t: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      renderSeedReplayFrame(ctx, canvas.width, canvas.height, challenge, bundle, t, bgImgRef.current);
    };

    drawCurrent(currentTimeSec);

    if (!isPlaying) return;

    lastTickRef.current = performance.now();
    const step = (now: number) => {
      const delta = ((now - lastTickRef.current) / 1000) * playbackRate;
      lastTickRef.current = now;
      setCurrentTimeSec((prev) => {
        const next = prev + delta;
        if (next >= bundle.durationSec) {
          setIsPlaying(false);
          drawCurrent(bundle.durationSec);
          return bundle.durationSec;
        }
        drawCurrent(next);
        return next;
      });
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isSeededReplay, isPlaying, playbackRate, bundle, challenge]);

  // Sync video element playback rate
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  const handleTogglePlay = () => {
    if (isSeededReplay) {
      if (currentTimeSec >= bundle.durationSec) {
        setCurrentTimeSec(0);
      }
      setIsPlaying((p) => !p);
      return;
    }

    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      if (vid.currentTime >= bundle.durationSec - 0.1) {
        vid.currentTime = 0;
      }
      void vid.play();
      setIsPlaying(true);
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (timeSec: number) => {
    const clamped = Math.max(0, Math.min(bundle.durationSec, timeSec));
    setCurrentTimeSec(clamped);
    if (!isSeededReplay && videoRef.current) {
      videoRef.current.currentTime = clamped;
    } else if (isSeededReplay && canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        renderSeedReplayFrame(
          ctx,
          canvasRef.current.width,
          canvasRef.current.height,
          challenge,
          bundle,
          clamped,
          bgImgRef.current
        );
      }
    }
  };

  const handleRestart = () => {
    handleSeek(0);
    if (isSeededReplay) {
      setIsPlaying(true);
    } else if (videoRef.current) {
      void videoRef.current.play();
      setIsPlaying(true);
    }
  };

  // Current nearest TelemetrySample synced to playback cursor
  const activeSample = useMemo(() => {
    if (bundle.samples.length === 0) {
      return {
        timeSec: 0,
        pulseBpm: bundle.peakPulseBpm ?? 76,
        breathingRate: bundle.avgBreathingRate ?? 15,
        expressionScore: 0.1,
        composure: bundle.finalComposure,
      };
    }
    return bundle.samples.reduce((prev, curr) =>
      Math.abs(curr.timeSec - currentTimeSec) < Math.abs(prev.timeSec - currentTimeSec)
        ? curr
        : prev
    );
  }, [bundle, currentTimeSec]);

  const verdict = getComposureLabel(bundle.finalComposure);
  const isRunComplete = currentTimeSec >= bundle.durationSec - 0.5;

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#222222] pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-[#CCCCCC] hover:text-white transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Arena</span>
            </button>
            <span className="text-[#444444]">·</span>
            <span className="inline-flex items-center gap-1.5 text-[#888888]">
              <CameraOff className="h-3.5 w-3.5 text-[#888888]" />
              <span>Zero-Camera Playback Mode</span>
            </span>
            {bundle.isBeta && (
              <>
                <span className="text-[#444444]">·</span>
                <span className="border border-[#FF1E38] bg-[#FF1E38]/10 px-2 py-0.5 text-[10px] font-mono-tabular font-bold uppercase text-[#FF1E38]">
                  BETA UPLOAD
                </span>
              </>
            )}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-white">
            {bundle.title}
          </h1>
          <p className="text-xs text-[#888888]">
            Creator: {bundle.creatorName || 'Arena Creator'} · Source:{' '}
            {bundle.isBeta ? 'Beta Pre-Analyzed Video' : 'Creator Live Capture'} · Recorded{' '}
            {new Date(bundle.createdAt).toLocaleDateString()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => exportBundleAsJson(bundle)}
            className="inline-flex items-center gap-1.5 border border-[#222222] bg-[#121212] hover:border-white px-3.5 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Bundle</span>
          </button>
          <button
            type="button"
            onClick={() => exportHudOverlayCueSheet(bundle)}
            className="inline-flex items-center gap-1.5 border border-[#222222] bg-[#121212] hover:border-white px-3.5 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export HUD Overlay</span>
          </button>
          {isUserOwned && (
            <button
              type="button"
              onClick={() => onDeleteBundle(bundle.id)}
              className="inline-flex items-center gap-1.5 border border-[#FF1E38]/40 hover:bg-[#FF1E38] px-3.5 py-2 text-xs font-medium text-[#FF1E38] hover:text-white transition-colors whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </button>
          )}
        </div>
      </div>

      {/* Beta Caveat Notice when bundle came from Beta Upload */}
      {bundle.isBeta && (
        <div className="border border-[#FF1E38]/45 bg-[#121212] p-4 flex items-start gap-3">
          <AlertTriangle className="h-4 w-4 text-[#FF1E38] shrink-0 mt-0.5" />
          <div className="text-xs text-[#CCCCCC] leading-relaxed">
            <strong className="text-white">Beta Pre-Analyzed Telemetry:</strong>{' '}
            {bundle.caveatNote ||
              'Extracted from an uploaded reaction video. Video compression, variable FPS, camera movement, or small PiP framing may reduce optical signal accuracy.'}
          </div>
        </div>
      )}

      {/* Main Split Playback Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Video Viewport */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="relative aspect-video border border-[#222222] bg-[#0A0A0A] overflow-hidden">
            {isSeededReplay ? (
              <canvas
                ref={canvasRef}
                width={960}
                height={540}
                onClick={handleTogglePlay}
                className="h-full w-full cursor-pointer object-contain"
              />
            ) : videoMissing ? (
              <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center space-y-2">
                <p className="text-sm font-medium text-white">Local Video Blob Not Found</p>
                <p className="text-xs text-[#888888] max-w-md">
                  The saved telemetry timeline is intact below, though the local browser media blob was cleared.
                </p>
              </div>
            ) : (
              <video
                ref={videoRef}
                src={videoObjectUrl ?? undefined}
                playsInline
                onClick={handleTogglePlay}
                onTimeUpdate={(e) => setCurrentTimeSec(e.currentTarget.currentTime)}
                onEnded={() => setIsPlaying(false)}
                className="h-full w-full cursor-pointer object-contain bg-black"
              />
            )}
          </div>

          {/* Transport Controls */}
          <div className="border border-[#222222] bg-[#121212] px-4 py-3 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-2 bg-[#FF1E38] hover:bg-[#e01830] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-colors whitespace-nowrap"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5 fill-current" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>{isRunComplete ? 'Replay Run' : 'Play Synced'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-1.5 border border-[#222222] hover:border-white px-3 py-2 text-xs text-[#CCCCCC] hover:text-white transition-colors whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restart</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#888888]">Speed</span>
              {([1, 1.5, 2] as const).map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setPlaybackRate(rate)}
                  className={`px-2.5 py-1 text-xs font-mono-tabular border transition-colors ${
                    playbackRate === rate
                      ? 'bg-white text-[#0A0A0A] border-white font-semibold'
                      : 'bg-[#0A0A0A] text-[#888888] border-[#222222] hover:text-white'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>

          {/* Synchronized Scrubber & Spike Pins */}
          <PlaybackTimeline
            durationSec={bundle.durationSec}
            currentTimeSec={currentTimeSec}
            samples={bundle.samples}
            spikes={bundle.spikes}
            onSeek={handleSeek}
          />
        </div>

        {/* Telemetry & Summary Column */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          <ComposureMeter
            composure={activeSample.composure}
            pulseBpm={activeSample.pulseBpm}
            breathingRate={activeSample.breathingRate}
            expressionScore={activeSample.expressionScore}
          />

          {/* End-of-Run Summary Card */}
          <div
            className={`border p-5 space-y-4 transition-colors ${
              isRunComplete
                ? 'border-[#FF1E38] bg-[#171717]'
                : 'border-[#222222] bg-[#121212]'
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#222222] pb-3">
              <div>
                <p className="text-[11px] text-[#888888] uppercase tracking-wider">
                  Run Summary Card
                </p>
                <h2 className="font-display text-2xl font-bold uppercase text-white">
                  {bundle.finalComposure <= 35 ? 'Composure Broken' : 'Composure Held'}
                </h2>
              </div>
              <span
                className={`font-mono-tabular text-xs font-semibold uppercase ${
                  verdict.tone === 'critical' ? 'text-[#FF1E38]' : 'text-white'
                }`}
              >
                {verdict.label}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="border border-[#222222] bg-[#0A0A0A] p-3">
                <div className="text-[#888888]">Final Composure</div>
                <div className="mt-1 font-mono-tabular text-xl font-bold text-white">
                  {bundle.finalComposure}%
                </div>
              </div>
              <div className="border border-[#222222] bg-[#0A0A0A] p-3">
                <div className="text-[#888888]">Peak Pulse</div>
                <div className="mt-1 font-mono-tabular text-xl font-bold text-[#FF1E38]">
                  {bundle.peakPulseBpm ?? '--'} BPM
                </div>
              </div>
              <div className="border border-[#222222] bg-[#0A0A0A] p-3">
                <div className="text-[#888888]">Avg Breathing</div>
                <div className="mt-1 font-mono-tabular text-base font-semibold text-white">
                  {bundle.avgBreathingRate?.toFixed(1) ?? '--'} /min
                </div>
              </div>
              <div className="border border-[#222222] bg-[#0A0A0A] p-3">
                <div className="text-[#888888]">Logged Spikes</div>
                <div className="mt-1 font-mono-tabular text-base font-semibold text-white">
                  {bundle.spikes.length} events
                </div>
              </div>
            </div>

            {/* Spike Breakdown List */}
            <div className="space-y-2 pt-1">
              <p className="text-[11px] text-[#888888] uppercase tracking-wider">
                Timestamped Spike Log
              </p>
              {bundle.spikes.length === 0 ? (
                <p className="text-xs text-[#666666]">
                  No composure spikes exceeded warning thresholds during this run.
                </p>
              ) : (
                <div className="max-h-44 overflow-y-auto divide-y divide-[#222222] border border-[#222222] bg-[#0A0A0A]">
                  {bundle.spikes.map((spike) => (
                    <button
                      key={spike.id}
                      type="button"
                      onClick={() => handleSeek(spike.timeSec)}
                      className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-[#171717] transition-colors"
                    >
                      <span className="text-xs font-medium text-white">{spike.label}</span>
                      <span
                        className={`font-mono-tabular text-xs font-semibold ${
                          spike.severity === 'critical' ? 'text-[#FF1E38]' : 'text-[#F59E0B]'
                        }`}
                      >
                        {formatTimestamp(spike.timeSec)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
