import React, { useState } from 'react';
import { AlertTriangle, Camera, FileVideo, ShieldCheck, X } from 'lucide-react';

interface ConsentDialogProps {
  isOpen: boolean;
  mode: 'live-record' | 'beta-upload';
  onAccept: () => void;
  onDecline: () => void;
}

export const ConsentDialog: React.FC<ConsentDialogProps> = ({
  isOpen,
  mode,
  onAccept,
  onDecline,
}) => {
  const [checkedCameraOrVideo, setCheckedCameraOrVideo] = useState(false);
  const [checkedNonMedical, setCheckedNonMedical] = useState(false);

  if (!isOpen) return null;

  const isLive = mode === 'live-record';
  const canProceed = checkedCameraOrVideo && checkedNonMedical;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consent-dialog-title"
    >
      <div className="w-full max-w-xl border border-[#222222] bg-[#121212] p-6 sm:p-8 text-white">
        <div className="flex items-start justify-between gap-4 border-b border-[#222222] pb-5">
          <div className="flex items-center gap-3">
            {isLive ? (
              <Camera className="h-5 w-5 text-[#FF1E38] shrink-0" />
            ) : (
              <FileVideo className="h-5 w-5 text-[#FF1E38] shrink-0" />
            )}
            <div>
              <p className="text-xs font-medium text-[#888888]">
                {isLive ? 'Creator Record Mode · Consent Required' : 'Beta Video Analysis · Consent Required'}
              </p>
              <h2
                id="consent-dialog-title"
                className="font-display text-2xl font-bold tracking-wide uppercase text-white"
              >
                {isLive
                  ? 'Camera & SmartSpectra Telemetry Consent'
                  : 'Beta Reaction Video Analysis Consent'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onDecline}
            aria-label="Close consent dialog"
            className="p-2 text-[#888888] hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm leading-relaxed text-[#CCCCCC]">
          <div className="border border-[#222222] bg-[#0A0A0A] p-4 space-y-2">
            <div className="flex items-center gap-2 text-white font-medium">
              <ShieldCheck className="h-4 w-4 text-[#FF1E38] shrink-0" />
              <span>How SmartSpectra Signals Are Processed</span>
            </div>
            <p className="text-[#888888] text-xs leading-relaxed">
              {isLive
                ? 'Activating Creator Record Mode requests your webcam and microphone to measure pulse rate, breathing rhythm, and facial expression cues synced to your reaction video. Viewer Playback Mode never activates any camera.'
                : 'Uploading an existing reaction video runs offscreen frame-by-frame SmartSpectra optical signal extraction locally in your browser. No webcam is activated during upload or replay.'}
            </p>
          </div>

          {!isLive && (
            <div className="border border-[#FF1E38]/40 bg-[#FF1E38]/5 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-[#FF1E38] text-xs font-semibold uppercase tracking-wider">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Beta Signal-Quality Caveats</span>
              </div>
              <p className="text-xs text-[#CCCCCC] leading-relaxed">
                Pre-recorded videos often contain compression artifacts, variable frame rates, jump cuts, camera shake, or small picture-in-picture face crops that reduce physiological accuracy compared to a direct live webcam feed.
              </p>
            </div>
          )}

          <div className="border border-[#222222] bg-[#0A0A0A] p-4 space-y-2 text-xs text-[#888888]">
            <p className="text-white font-medium text-sm">Local Storage, Privacy & Non-Medical Notice</p>
            <p>
              Recorded videos and Session Telemetry Bundles are saved locally on your device (IndexedDB and local storage) with full delete and one-click wipe controls inside My Sessions. Presage SmartSpectra telemetry is used strictly for entertainment and creator workflows—never for medical diagnosis, treatment, or clinical decisions.
            </p>
          </div>

          <label className="flex items-start gap-3 pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={checkedCameraOrVideo}
              onChange={(e) => setCheckedCameraOrVideo(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#FF1E38]"
            />
            <span className="text-xs text-white">
              {isLive
                ? 'I explicitly consent to activating my webcam and microphone for Creator Record Mode and saving my local Session Telemetry Bundle.'
                : 'I confirm I have rights to analyze this reaction video and understand Beta accuracy caveats for compressed/pre-recorded footage.'}
            </span>
          </label>

          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={checkedNonMedical}
              onChange={(e) => setCheckedNonMedical(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#FF1E38]"
            />
            <span className="text-xs text-white">
              I acknowledge the Presage telemetry disclosure and understand this app is strictly for non-medical entertainment use.
            </span>
          </label>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#222222] pt-5">
          <button
            type="button"
            onClick={onDecline}
            className="px-4 py-2.5 text-xs font-medium text-[#CCCCCC] border border-[#222222] hover:border-white hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canProceed}
            onClick={onAccept}
            className={`px-5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              canProceed
                ? 'bg-[#FF1E38] text-white hover:bg-[#e01830]'
                : 'bg-[#222222] text-[#666666] cursor-not-allowed'
            }`}
          >
            {isLive ? 'Enable Camera & Continue' : 'Confirm & Continue'}
          </button>
        </div>
      </div>
    </div>
  );
};
