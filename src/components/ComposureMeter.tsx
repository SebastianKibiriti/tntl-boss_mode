import React from 'react';
import { getComposureLabel } from '../utils/composure';

interface ComposureMeterProps {
  composure: number;
  pulseBpm?: number;
  breathingRate?: number;
  expressionScore?: number;
  compact?: boolean;
}

export const ComposureMeter: React.FC<ComposureMeterProps> = ({
  composure,
  pulseBpm,
  breathingRate,
  expressionScore,
  compact = false,
}) => {
  const safeScore = Math.max(0, Math.min(100, Math.round(composure)));
  const status = getComposureLabel(safeScore);
  const isCritical = status.tone === 'critical';
  const isStrained = status.tone === 'strained';

  const barColor = isCritical
    ? 'bg-[#FF1E38]'
    : isStrained
      ? 'bg-gradient-to-r from-white to-[#FF1E38]'
      : 'bg-white';

  const statusTextColor = isCritical
    ? 'text-[#FF1E38]'
    : isStrained
      ? 'text-[#F59E0B]'
      : 'text-white';

  return (
    <div className="border border-[#222222] bg-[#121212] p-5">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#888888]">Composure Meter</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`font-mono-tabular text-4xl font-bold tracking-tight ${
                isCritical ? 'text-[#FF1E38]' : 'text-white'
              }`}
            >
              {safeScore}%
            </span>
            <span className={`text-xs font-semibold uppercase tracking-wider ${statusTextColor}`}>
              {status.label}
            </span>
          </div>
        </div>

        {!compact && (
          <div className="text-right">
            <p className="text-xs text-[#888888]">Threshold</p>
            <p className="font-mono-tabular text-xs font-medium text-white">Break &le; 30%</p>
          </div>
        )}
      </div>

      {/* Linear Composure Bar */}
      <div className="mt-4 h-2.5 w-full bg-[#0A0A0A] border border-[#222222] overflow-hidden">
        <div
          className={`h-full transition-all duration-150 ${barColor}`}
          style={{ width: `${safeScore}%` }}
        />
      </div>

      {/* Sub-metrics */}
      <div className="mt-4 grid grid-cols-3 gap-3 border-t border-[#222222] pt-4">
        <div>
          <p className="text-[11px] text-[#888888]">Pulse</p>
          <p className="mt-0.5 font-mono-tabular text-base font-semibold text-white">
            {pulseBpm !== undefined ? `${pulseBpm}` : '--'}
            <span className="ml-1 text-[11px] font-normal text-[#888888]">BPM</span>
          </p>
        </div>
        <div>
          <p className="text-[11px] text-[#888888]">Breathing</p>
          <p className="mt-0.5 font-mono-tabular text-base font-semibold text-white">
            {breathingRate !== undefined ? breathingRate.toFixed(1) : '--'}
            <span className="ml-1 text-[11px] font-normal text-[#888888]">/min</span>
          </p>
        </div>
        <div>
          <p className="text-[11px] text-[#888888]">Expression</p>
          <p
            className={`mt-0.5 font-mono-tabular text-base font-semibold ${
              (expressionScore ?? 0) >= 0.55 ? 'text-[#FF1E38]' : 'text-white'
            }`}
          >
            {expressionScore !== undefined ? `${Math.round(expressionScore * 100)}%` : '--'}
          </p>
        </div>
      </div>
    </div>
  );
};
