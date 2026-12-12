import React from 'react';
import { SpikeMarker, TelemetrySample } from '../types/session';
import { formatTimestamp } from '../utils/composure';

interface PlaybackTimelineProps {
  durationSec: number;
  currentTimeSec: number;
  samples: TelemetrySample[];
  spikes: SpikeMarker[];
  onSeek: (timeSec: number) => void;
}

export const PlaybackTimeline: React.FC<PlaybackTimelineProps> = ({
  durationSec,
  currentTimeSec,
  samples,
  spikes,
  onSeek,
}) => {
  const safeDuration = Math.max(1, durationSec);
  const progressPct = Math.min(100, Math.max(0, (currentTimeSec / safeDuration) * 100));

  // Build SVG polyline path for composure curve (0-100 mapped cleanly into 60px height)
  const width = 1000;
  const height = 64;
  const polylinePoints = samples
    .map((s) => {
      const x = (Math.min(safeDuration, s.timeSec) / safeDuration) * width;
      const y = height - (Math.max(0, Math.min(100, s.composure)) / 100) * (height - 10) - 5;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(Number((ratio * safeDuration).toFixed(1)));
  };

  return (
    <div className="border border-[#222222] bg-[#121212] p-4 space-y-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-white">Synchronized Composure &amp; Spike Timeline</span>
        <span className="font-mono-tabular text-[#888888]">
          {formatTimestamp(currentTimeSec)} / {formatTimestamp(safeDuration)}
        </span>
      </div>

      {/* Interactive waveform + scrubber track */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Playback timeline scrubber"
        aria-valuemin={0}
        aria-valuemax={Math.round(safeDuration)}
        aria-valuenow={Math.round(currentTimeSec)}
        onClick={handleTrackClick}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') onSeek(Math.min(safeDuration, currentTimeSec + 2));
          if (e.key === 'ArrowLeft') onSeek(Math.max(0, currentTimeSec - 2));
        }}
        className="relative h-20 w-full cursor-pointer border border-[#222222] bg-[#0A0A0A] select-none overflow-hidden focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF1E38]"
      >
        {/* 30% Critical Break Threshold line */}
        <div
          className="absolute inset-x-0 border-t border-dashed border-[#FF1E38]/40 pointer-events-none"
          style={{ top: '70%' }}
        />

        {/* Composure Telemetry Curve */}
        {samples.length > 1 && (
          <svg
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="none"
            className="h-full w-full pointer-events-none"
          >
            <polyline
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity={0.75}
              strokeWidth={2}
              points={polylinePoints}
            />
          </svg>
        )}

        {/* Spike Markers */}
        {spikes.map((spike) => {
          const leftPct = Math.min(99, Math.max(1, (spike.timeSec / safeDuration) * 100));
          const isCritical = spike.severity === 'critical';
          return (
            <button
              key={spike.id}
              type="button"
              title={`${spike.label} at ${formatTimestamp(spike.timeSec)}`}
              onClick={(e) => {
                e.stopPropagation();
                onSeek(spike.timeSec);
              }}
              style={{ left: `${leftPct}%` }}
              className="group absolute top-0 bottom-0 -translate-x-1/2 w-3 flex flex-col items-center justify-start pt-1 focus:outline-none"
            >
              <span
                className={`h-2.5 w-2.5 rotate-45 border border-[#0A0A0A] ${
                  isCritical ? 'bg-[#FF1E38]' : 'bg-[#F59E0B]'
                }`}
              />
              <span
                className={`w-px flex-1 ${
                  isCritical ? 'bg-[#FF1E38]/60' : 'bg-[#F59E0B]/45'
                }`}
              />
            </button>
          );
        })}

        {/* Active Playback Cursor */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-[#FF1E38] pointer-events-none"
          style={{ left: `${progressPct}%` }}
        />
      </div>

      {/* Spike Quick-Jump Buttons */}
      {spikes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] text-[#888888] mr-1">Jump to spike:</span>
          {spikes.map((spike) => (
            <button
              key={spike.id}
              type="button"
              onClick={() => onSeek(spike.timeSec)}
              className={`px-2.5 py-1 text-[11px] font-mono-tabular border transition-colors whitespace-nowrap shrink-0 ${
                spike.severity === 'critical'
                  ? 'border-[#FF1E38]/50 text-[#FF1E38] hover:bg-[#FF1E38] hover:text-white'
                  : 'border-[#333333] text-[#CCCCCC] hover:border-white hover:text-white'
              }`}
            >
              {formatTimestamp(spike.timeSec)} · {spike.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
