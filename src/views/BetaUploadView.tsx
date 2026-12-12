import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileVideo,
  Upload,
} from 'lucide-react';
import { ConsentDialog } from '../components/ConsentDialog';
import { SessionTelemetryBundle } from '../types/session';
import {
  hasConsentForMode,
  recordConsentForMode,
  saveSessionBundle,
} from '../utils/bundleStore';
import {
  analyzeUploadedVideoWithSmartSpectra,
  BetaAnalysisResult,
} from '../utils/smartspectraEngine';

interface BetaUploadViewProps {
  onBundleCreated: (bundle: SessionTelemetryBundle) => void;
  onOpenPlayback: (bundleId: string) => void;
}

export const BetaUploadView: React.FC<BetaUploadViewProps> = ({
  onBundleCreated,
  onOpenPlayback,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [creatorName, setCreatorName] = useState('Beta Creator');
  const [consentOpen, setConsentOpen] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressStage, setProgressStage] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<BetaAnalysisResult | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFilePicked = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setErrorMsg('Please select a valid video file (.mp4, .webm, .mov).');
      return;
    }
    setErrorMsg(null);
    setResult(null);
    setSelectedFile(file);
    if (!title) {
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const runAnalysis = async () => {
    if (!selectedFile) return;
    setAnalyzing(true);
    setErrorMsg(null);
    setProgressPct(5);
    setProgressStage('Initializing offscreen SmartSpectra decoder...');

    try {
      const analysis = await analyzeUploadedVideoWithSmartSpectra(
        selectedFile,
        title,
        creatorName,
        (pct, stage) => {
          setProgressPct(pct);
          setProgressStage(stage);
        }
      );

      await saveSessionBundle(analysis.bundle, selectedFile);
      setResult(analysis);
      onBundleCreated(analysis.bundle);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Failed to decode and analyze the uploaded reaction video.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAnalyzeClick = () => {
    if (!selectedFile) return;
    if (hasConsentForMode('beta-upload')) {
      void runAnalysis();
    } else {
      setConsentOpen(true);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <ConsentDialog
        isOpen={consentOpen}
        mode="beta-upload"
        onAccept={() => {
          recordConsentForMode('beta-upload');
          setConsentOpen(false);
          void runAnalysis();
        }}
        onDecline={() => setConsentOpen(false)}
      />

      {/* Header */}
      <div className="border-b border-[#222222] pb-5 space-y-2">
        <div className="flex items-center gap-3">
          <span className="border border-[#FF1E38] bg-[#FF1E38]/10 px-2 py-0.5 text-[11px] font-mono-tabular font-bold uppercase tracking-wider text-[#FF1E38]">
            BETA
          </span>
          <span className="text-xs font-medium text-[#888888]">
            Ingestion Path 2 · Pre-Analyzed Reaction Video Upload
          </span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-white">
          Beta Reaction Video Analyzer
        </h1>
        <p className="text-sm text-[#888888] max-w-2xl leading-relaxed">
          Upload an existing reaction video file to extract an experimental Session Telemetry Bundle without activating a webcam. Once generated, open it cleanly inside Zero-Camera Viewer Playback Mode.
        </p>
      </div>

      {/* Explicit Beta Signal Quality Caveats Banner */}
      <div className="border border-[#FF1E38]/45 bg-[#121212] p-5 flex items-start gap-4">
        <AlertTriangle className="h-5 w-5 text-[#FF1E38] shrink-0 mt-0.5" />
        <div className="space-y-1.5">
          <h2 className="text-sm font-semibold text-white">
            Beta Signal Reliability Notice
          </h2>
          <p className="text-xs text-[#CCCCCC] leading-relaxed">
            Pre-recorded reaction videos often have heavy video compression, variable frame rates, camera shake, jump cuts, or small picture-in-picture face/chest crops. These artifacts degrade physiological pulse and breathing signal accuracy compared to direct live webcam capture in Creator Record Mode.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upload & Form Column */}
        <div className="lg:col-span-7 border border-[#222222] bg-[#121212] p-6 space-y-5">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFilePicked(e.dataTransfer.files?.[0]);
            }}
            onClick={() => inputRef.current?.click()}
            className="cursor-pointer border border-dashed border-[#333333] hover:border-white bg-[#0A0A0A] p-8 text-center space-y-3 transition-colors"
          >
            <input
              ref={inputRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => handleFilePicked(e.target.files?.[0])}
            />
            <Upload className="h-7 w-7 text-[#888888] mx-auto" />
            {selectedFile ? (
              <div className="space-y-1">
                <p className="text-sm font-medium text-white">{selectedFile.name}</p>
                <p className="text-xs font-mono-tabular text-[#888888]">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · Ready for Beta analysis
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-sm font-medium text-white">
                  Select or drop an existing reaction video
                </p>
                <p className="text-xs text-[#888888]">
                  Supports MP4, WebM, and MOV reaction clips. Stays local on your device.
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="beta-title" className="block text-[11px] text-[#888888] mb-1.5">
                Bundle Title
              </label>
              <input
                id="beta-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Late Night Meme Reaction"
                className="w-full border border-[#222222] bg-[#0A0A0A] px-3 py-2 text-xs text-white placeholder-[#555555] focus:border-white focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="beta-creator" className="block text-[11px] text-[#888888] mb-1.5">
                Creator Name
              </label>
              <input
                id="beta-creator"
                type="text"
                value={creatorName}
                onChange={(e) => setCreatorName(e.target.value)}
                className="w-full border border-[#222222] bg-[#0A0A0A] px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="border border-[#FF1E38] bg-[#FF1E38]/10 p-3 text-xs text-[#FF1E38]">
              {errorMsg}
            </div>
          )}

          {analyzing && (
            <div className="border border-[#222222] bg-[#0A0A0A] p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-white font-medium">{progressStage}</span>
                <span className="font-mono-tabular text-[#FF1E38] font-semibold">
                  {progressPct}%
                </span>
              </div>
              <div className="h-2 w-full bg-[#121212] border border-[#222222] overflow-hidden">
                <div
                  className="h-full bg-[#FF1E38] transition-all duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={!selectedFile || analyzing}
            onClick={handleAnalyzeClick}
            className={`w-full py-3 text-xs font-semibold uppercase tracking-wider transition-colors ${
              !selectedFile || analyzing
                ? 'bg-[#222222] text-[#666666] cursor-not-allowed'
                : 'bg-[#FF1E38] hover:bg-[#e01830] text-white'
            }`}
          >
            {analyzing ? 'Analyzing Reaction Video (Beta)...' : 'Run Beta SmartSpectra Analysis'}
          </button>
        </div>

        {/* Diagnostics / Output Column */}
        <div className="lg:col-span-5 border border-[#222222] bg-[#121212] p-6 flex flex-col justify-between space-y-5">
          {!result ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-white font-medium text-sm">
                <FileVideo className="h-4 w-4 text-[#FF1E38]" />
                <span>Recommended Clip Conditions</span>
              </div>
              <ul className="space-y-3 text-xs text-[#888888] leading-relaxed">
                <li className="border-b border-[#222222] pb-2.5">
                  <strong className="text-white block mb-0.5">Steady Face Framing</strong>
                  Choose clips where the creator face occupies at least 25% of the frame without heavy overlays.
                </li>
                <li className="border-b border-[#222222] pb-2.5">
                  <strong className="text-white block mb-0.5">Consistent Lighting &amp; FPS</strong>
                  Constant frame rate (24–60 fps) and even facial illumination yield cleaner optical pulse curves.
                </li>
                <li>
                  <strong className="text-white block mb-0.5">Zero-Camera Playback Output</strong>
                  Generated bundles store an explicit Beta tag and caveat summary inside Viewer Playback Mode.
                </li>
              </ul>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <CheckCircle2 className="h-4 w-4 text-[#FF1E38]" />
                  <span>Beta Telemetry Bundle Ready</span>
                </div>
                <span className="border border-[#FF1E38] px-2 py-0.5 text-[10px] font-mono-tabular font-bold text-[#FF1E38]">
                  BETA
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 border border-[#222222] bg-[#0A0A0A] p-4">
                <div>
                  <div className="text-[11px] text-[#888888]">Avg Composure</div>
                  <div className="font-mono-tabular text-xl font-bold text-white">
                    {result.bundle.finalComposure}%
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#888888]">Peak Pulse</div>
                  <div className="font-mono-tabular text-xl font-bold text-[#FF1E38]">
                    {result.bundle.peakPulseBpm} BPM
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#888888]">Sampled Frames</div>
                  <div className="font-mono-tabular text-sm font-semibold text-white">
                    {result.diagnostics.sampledFrames}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#888888]">Detected Spikes</div>
                  <div className="font-mono-tabular text-sm font-semibold text-white">
                    {result.bundle.spikes.length}
                  </div>
                </div>
              </div>

              <div className="border border-[#222222] bg-[#0A0A0A] p-3.5 space-y-1.5">
                <p className="text-[11px] font-semibold text-[#FF1E38] uppercase">
                  Recorded Signal Caveats
                </p>
                {result.diagnostics.caveatsTriggered.map((note, idx) => (
                  <p key={idx} className="text-[11px] text-[#888888] leading-relaxed">
                    • {note}
                  </p>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onOpenPlayback(result.bundle.id)}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#FF1E38] hover:bg-[#e01830] py-3 text-xs font-semibold uppercase tracking-wider text-white transition-colors"
              >
                <span>Open in Viewer Playback Mode</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
