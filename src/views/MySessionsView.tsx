import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Download,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { SessionTelemetryBundle } from '../types/session';
import { exportBundleAsJson, saveSessionBundle } from '../utils/bundleStore';
import { formatTimestamp } from '../utils/composure';

interface MySessionsViewProps {
  bundles: SessionTelemetryBundle[];
  userBundleIds: Set<string>;
  onViewStats: (bundleId: string) => void;
  onDeleteBundle: (bundleId: string) => Promise<void>;
  onWipeAll: () => Promise<void>;
  onBundleImported: () => void;
}

export const MySessionsView: React.FC<MySessionsViewProps> = ({
  bundles,
  userBundleIds,
  onViewStats,
  onDeleteBundle,
  onWipeAll,
  onBundleImported,
}) => {
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const userBundles = bundles.filter((b) => userBundleIds.has(b.id));
  const arenaShowcaseBundles = bundles.filter((b) => !userBundleIds.has(b.id));

  const handleImportJson = async (file: File | undefined) => {
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as SessionTelemetryBundle;
      if (!parsed.id || !Array.isArray(parsed.samples)) {
        throw new Error('Invalid Session Telemetry Bundle format.');
      }
      await saveSessionBundle({
        ...parsed,
        id: `imported-${Date.now()}`,
        videoPath: parsed.videoPath.startsWith('seed://') ? parsed.videoPath : 'seed://ultimate-meme-gauntlet',
      });
      onBundleImported();
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Could not import JSON bundle.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#222222] pb-5">
        <div>
          <p className="text-xs font-medium text-[#FF1E38] uppercase tracking-wider">
            Local Storage &amp; Privacy Controls
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-white mt-1">
            My Saved Sessions
          </h1>
          <p className="text-xs text-[#888888] mt-1">
            Manage recorded runs, Beta video bundles, JSON exports, and instant local data deletion.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => void handleImportJson(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 border border-[#222222] bg-[#121212] hover:border-white px-4 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import Bundle JSON</span>
          </button>

          {!confirmWipe ? (
            <button
              type="button"
              onClick={() => setConfirmWipe(true)}
              className="inline-flex items-center gap-1.5 border border-[#FF1E38]/50 hover:bg-[#FF1E38] px-4 py-2 text-xs font-semibold text-[#FF1E38] hover:text-white transition-colors whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Wipe All Local Data</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 border border-[#FF1E38] bg-[#121212] px-3 py-1.5">
              <span className="text-xs text-white">Confirm wipe?</span>
              <button
                type="button"
                onClick={async () => {
                  await onWipeAll();
                  setConfirmWipe(false);
                }}
                className="bg-[#FF1E38] px-2.5 py-1 text-xs font-semibold text-white"
              >
                Yes, Wipe
              </button>
              <button
                type="button"
                onClick={() => setConfirmWipe(false)}
                className="px-2 py-1 text-xs text-[#888888] hover:text-white"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {importError && (
        <div className="border border-[#FF1E38] bg-[#FF1E38]/10 p-3 text-xs text-[#FF1E38]">
          {importError}
        </div>
      )}

      {/* User Recorded & Uploaded Bundles */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-xl font-bold uppercase tracking-wide text-white">
            Your Local Captures &amp; Beta Uploads
          </h2>
          <span className="text-xs font-mono-tabular text-[#888888]">
            {userBundles.length} saved locally
          </span>
        </div>

        {userBundles.length === 0 ? (
          <div className="border border-[#222222] bg-[#121212] p-8 text-center space-y-2">
            <p className="text-sm font-medium text-white">No personal sessions saved yet</p>
            <p className="text-xs text-[#888888]">
              Record a live run in Creator Studio or analyze an existing reaction clip in Beta Upload.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {userBundles.map((bundle) => (
              <div
                key={bundle.id}
                className="border border-[#222222] bg-[#121212] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={bundle.isBeta ? 'text-[#FF1E38] font-semibold' : 'text-[#888888]'}>
                      {bundle.isBeta ? 'BETA Upload' : 'Live Record'} · {formatTimestamp(bundle.durationSec)}
                    </span>
                    <span className="font-mono-tabular text-[#888888]">
                      {new Date(bundle.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-bold uppercase text-white">
                    {bundle.title}
                  </h3>
                  <p className="text-xs font-mono-tabular text-[#CCCCCC]">
                    Composure {bundle.finalComposure}% · Peak {bundle.peakPulseBpm ?? '--'} BPM ·{' '}
                    {bundle.spikes.length} spikes
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[#222222] pt-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => exportBundleAsJson(bundle)}
                      className="inline-flex items-center gap-1 border border-[#222222] hover:border-white px-3 py-1.5 text-xs text-[#CCCCCC] hover:text-white transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>JSON</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteBundle(bundle.id)}
                      className="inline-flex items-center gap-1 border border-[#222222] hover:border-[#FF1E38] px-3 py-1.5 text-xs text-[#888888] hover:text-[#FF1E38] transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onViewStats(bundle.id)}
                    className="inline-flex items-center gap-1 bg-[#FF1E38] hover:bg-[#e01830] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors"
                  >
                    <span>View Stats</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Arena Seeded Reference Bundles */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide text-white">
          Bundled Arena Telemetry Runs
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {arenaShowcaseBundles.map((bundle) => (
            <div
              key={bundle.id}
              className="border border-[#222222] bg-[#121212] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="text-xs text-[#888888]">
                  {bundle.creatorName} · {bundle.isBeta ? 'BETA Upload' : 'Live Record'}
                </div>
                <h3 className="font-display text-lg font-bold uppercase text-white leading-tight">
                  {bundle.title}
                </h3>
                <p className="text-xs font-mono-tabular text-[#CCCCCC]">
                  {bundle.finalComposure}% Composure · {bundle.peakPulseBpm} BPM Peak
                </p>
              </div>
              <button
                type="button"
                onClick={() => onViewStats(bundle.id)}
                className="w-full inline-flex items-center justify-center gap-1.5 border border-[#333333] hover:border-[#FF1E38] hover:bg-[#FF1E38] py-2 text-xs font-semibold text-white transition-colors"
              >
                <span>View Stats</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Privacy & Non-Medical Disclosure Footer Card */}
      <section className="border border-[#222222] bg-[#121212] p-5 flex items-start gap-4">
        <ShieldAlert className="h-5 w-5 text-[#FF1E38] shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs text-[#888888] leading-relaxed">
          <p className="text-white font-semibold">
            Privacy, Presage SmartSpectra Telemetry &amp; Non-Medical Scope
          </p>
          <p>
            Webcam sensing and Beta video decoding require explicit consent and remain separated from Viewer Playback Mode. Video recordings and telemetry bundles stay stored locally in your browser (IndexedDB &amp; localStorage) until you delete or wipe them. This application is built strictly for entertainment and creator reaction workflows and is not intended for medical diagnosis, treatment, or clinical decision-making.
          </p>
        </div>
      </section>
    </div>
  );
};
