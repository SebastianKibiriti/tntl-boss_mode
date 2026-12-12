import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { SessionTelemetryBundle } from '../types/session';
import { formatTimestamp } from '../utils/composure';

interface LeaderboardViewProps {
  bundles: SessionTelemetryBundle[];
  onViewStats: (bundleId: string) => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  bundles,
  onViewStats,
}) => {
  const [sourceFilter, setSourceFilter] = useState<'all' | 'live-record' | 'beta-uploaded-video'>(
    'all'
  );

  const ranked = useMemo(() => {
    return bundles
      .filter((b) => sourceFilter === 'all' || b.source === sourceFilter)
      .sort((a, b) => b.finalComposure - a.finalComposure);
  }, [bundles, sourceFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#222222] pb-5">
        <div>
          <p className="text-xs font-medium text-[#FF1E38] uppercase tracking-wider">
            Endurance Standings
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-white mt-1">
            Composure Leaderboard
          </h1>
          <p className="text-xs text-[#888888] mt-1">
            Click any run to inspect its synchronized telemetry timeline in Zero-Camera Viewer Playback Mode.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {[
            { id: 'all', label: 'All Runs' },
            { id: 'live-record', label: 'Live Record' },
            { id: 'beta-uploaded-video', label: 'Beta Upload' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSourceFilter(tab.id as typeof sourceFilter)}
              className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                sourceFilter === tab.id
                  ? 'bg-white text-[#0A0A0A] font-semibold'
                  : 'bg-[#121212] text-[#888888] border border-[#222222] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="border border-[#222222] bg-[#121212] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#222222] text-[11px] uppercase tracking-wider text-[#888888]">
              <th className="py-3.5 px-4 font-medium">Rank</th>
              <th className="py-3.5 px-4 font-medium">Creator</th>
              <th className="py-3.5 px-4 font-medium">Session</th>
              <th className="py-3.5 px-4 font-medium">Source</th>
              <th className="py-3.5 px-4 font-medium text-right">Duration</th>
              <th className="py-3.5 px-4 font-medium text-right">Peak Pulse</th>
              <th className="py-3.5 px-4 font-medium text-right">Composure</th>
              <th className="py-3.5 px-4 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#222222] text-sm">
            {ranked.map((bundle, idx) => (
              <tr
                key={bundle.id}
                className="hover:bg-[#171717] transition-colors"
              >
                <td className="py-3.5 px-4 font-mono-tabular font-bold text-[#888888]">
                  #{idx + 1}
                </td>
                <td className="py-3.5 px-4 font-medium text-white whitespace-nowrap">
                  {bundle.creatorName || 'Arena Creator'}
                </td>
                <td className="py-3.5 px-4 text-[#CCCCCC] max-w-xs truncate">
                  {bundle.title}
                </td>
                <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                  <span className={bundle.isBeta ? 'text-[#FF1E38] font-semibold' : 'text-[#888888]'}>
                    {bundle.isBeta ? 'BETA Upload' : 'Live Record'}
                  </span>
                </td>
                <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#CCCCCC] text-right">
                  {formatTimestamp(bundle.durationSec)}
                </td>
                <td className="py-3.5 px-4 font-mono-tabular text-xs text-white text-right">
                  {bundle.peakPulseBpm ?? '--'} BPM
                </td>
                <td
                  className={`py-3.5 px-4 font-mono-tabular text-base font-bold text-right ${
                    bundle.finalComposure <= 40 ? 'text-[#FF1E38]' : 'text-white'
                  }`}
                >
                  {bundle.finalComposure}%
                </td>
                <td className="py-3.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => onViewStats(bundle.id)}
                    className="inline-flex items-center gap-1 bg-[#FF1E38] hover:bg-[#e01830] px-3 py-1.5 text-xs font-semibold text-white transition-colors whitespace-nowrap"
                  >
                    <span>View Stats</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
