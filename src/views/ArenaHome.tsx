import React, { useMemo, useState } from 'react';
import { ArrowRight, CircleDot, FileVideo, Search } from 'lucide-react';
import { ArenaChallenge, ChallengeCategory, SessionTelemetryBundle } from '../types/session';

interface ArenaHomeProps {
  challenges: ArenaChallenge[];
  bundles: SessionTelemetryBundle[];
  onStartRecord: (challengeId?: string) => void;
  onOpenBetaUpload: () => void;
  onViewStats: (bundleId: string) => void;
  onOpenLeaderboard: () => void;
}

const CATEGORIES: ChallengeCategory[] = [
  'All Challenges',
  'Most Popular',
  'Critical Strain',
  'Memes',
  'Animals',
  'Short Runs',
];

export const ArenaHome: React.FC<ArenaHomeProps> = ({
  challenges,
  bundles,
  onStartRecord,
  onOpenBetaUpload,
  onViewStats,
  onOpenLeaderboard,
}) => {
  const [activeCategory, setActiveCategory] = useState<ChallengeCategory>('All Challenges');
  const [searchQuery, setSearchQuery] = useState('');

  const featuredBoss = challenges[0];
  const secondarySpotlights = challenges.slice(2, 4);

  const filteredChallenges = useMemo(() => {
    return challenges.filter((c) => {
      const matchesCat =
        activeCategory === 'All Challenges' || c.category === activeCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [challenges, activeCategory, searchQuery]);

  const highIntensityChallenges = useMemo(
    () =>
      filteredChallenges.filter(
        (c) => c.intensity === 'Extreme' || c.intensity === 'High Intensity'
      ),
    [filteredChallenges]
  );

  const topSurvivors = useMemo(() => {
    return [...bundles]
      .sort((a, b) => b.finalComposure - a.finalComposure)
      .slice(0, 4);
  }, [bundles]);

  return (
    <div className="space-y-10">
      {/* Hero Split Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Featured Arena Boss Card */}
        <div className="lg:col-span-8 relative overflow-hidden border border-[#222222] bg-[#121212] min-h-[360px] flex flex-col justify-end">
          <img
            src={featuredBoss.thumbnailUrl}
            alt={featuredBoss.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover grayscale contrast-115 opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/65 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A]/90 via-[#0A0A0A]/45 to-transparent" />

          <div className="relative z-10 p-6 sm:p-8 flex flex-col gap-5">
            <div className="text-xs font-medium text-[#FF1E38] tracking-wide uppercase">
              Arena Boss of the Week · {featuredBoss.levelLabel}
            </div>

            <div className="max-w-xl space-y-2">
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-white leading-[0.98] [text-wrap:balance]">
                {featuredBoss.title}
              </h1>
              <p className="text-sm text-[#CCCCCC] leading-relaxed">
                {featuredBoss.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-6 border-t border-[#222222]/90 pt-5">
              {/* Key Metrics */}
              <div className="flex flex-wrap items-center gap-6 sm:gap-8">
                <div>
                  <div className="font-mono-tabular text-2xl font-bold text-[#FF1E38]">
                    {featuredBoss.avgComposure}%
                  </div>
                  <div className="text-[11px] text-[#888888] uppercase tracking-wider">
                    Avg Composure
                  </div>
                </div>
                <div>
                  <div className="font-mono-tabular text-2xl font-bold text-white">
                    {featuredBoss.avgBpm}
                    <span className="ml-1 text-xs font-normal text-[#888888]">BPM</span>
                  </div>
                  <div className="text-[11px] text-[#888888] uppercase tracking-wider">
                    Avg Pulse
                  </div>
                </div>
                <div>
                  <div className="font-mono-tabular text-2xl font-bold text-white">
                    {featuredBoss.breathHolds}
                  </div>
                  <div className="text-[11px] text-[#888888] uppercase tracking-wider">
                    Breath Holds
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onStartRecord(featuredBoss.id)}
                  className="inline-flex items-center gap-2 bg-[#FF1E38] hover:bg-[#e01830] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <CircleDot className="h-3.5 w-3.5" />
                  <span>Record Run</span>
                </button>
                <button
                  type="button"
                  onClick={() => onViewStats(featuredBoss.featuredBundleId)}
                  className="inline-flex items-center gap-2 border border-[#333333] bg-[#0A0A0A]/80 hover:border-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <span>View Stats</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Top Composure Survivors Panel */}
        <aside className="lg:col-span-4 border border-[#222222] bg-[#121212] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#222222]">
              <h2 className="font-display text-xl font-bold uppercase tracking-wide text-white">
                Top Composure Survivors
              </h2>
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="text-xs font-medium text-[#888888] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Full Table
              </button>
            </div>

            <div className="divide-y divide-[#222222]">
              {topSurvivors.map((bundle, idx) => (
                <button
                  key={bundle.id}
                  type="button"
                  onClick={() => onViewStats(bundle.id)}
                  className="w-full py-3.5 flex items-center justify-between gap-3 text-left group hover:bg-[#171717] px-2 -mx-2 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-tabular text-sm font-semibold text-[#888888] w-5 shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white truncate group-hover:text-[#FF1E38] transition-colors">
                        {bundle.creatorName || 'Creator'}
                      </div>
                      <div className="text-xs text-[#888888] truncate">
                        {bundle.isBeta ? 'Beta Upload' : 'Live Record'} · {bundle.peakPulseBpm ?? 88} BPM peak
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-tabular text-base font-bold text-white">
                      {bundle.finalComposure}%
                    </div>
                    <div className="text-[11px] text-[#888888]">Composure</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-[#222222] flex items-center justify-between gap-3">
            <div className="text-xs text-[#888888]">
              Have an existing reaction clip?
            </div>
            <button
              type="button"
              onClick={onOpenBetaUpload}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-[#FF1E38] transition-colors whitespace-nowrap shrink-0"
            >
              <FileVideo className="h-3.5 w-3.5" />
              <span>Beta Video Upload</span>
            </button>
          </div>
        </aside>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-y border-[#222222] py-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#0A0A0A] font-semibold'
                    : 'bg-[#121212] text-[#888888] border border-[#222222] hover:text-white'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#888888]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search challenges..."
            aria-label="Search challenges"
            className="w-full border border-[#222222] bg-[#121212] py-2 pl-9 pr-3 text-xs text-white placeholder-[#666666] focus:border-white focus:outline-none"
          />
        </div>
      </section>

      {/* Most Completed Challenges Grid */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
            Challenge Arena Library
          </h2>
          <span className="text-xs text-[#888888] font-mono-tabular">
            {filteredChallenges.length} gauntlets available
          </span>
        </div>

        {filteredChallenges.length === 0 ? (
          <div className="border border-[#222222] bg-[#121212] p-10 text-center space-y-2">
            <p className="text-sm font-medium text-white">No challenges match "{searchQuery}"</p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('All Challenges');
                setSearchQuery('');
              }}
              className="text-xs text-[#FF1E38] hover:underline"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredChallenges.map((challenge) => (
              <article
                key={challenge.id}
                className="border border-[#222222] bg-[#121212] flex flex-col justify-between overflow-hidden group"
              >
                <div>
                  <div className="relative aspect-[16/10] bg-[#0A0A0A] overflow-hidden border-b border-[#222222]">
                    <img
                      src={challenge.thumbnailUrl}
                      alt={challenge.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover grayscale contrast-115 transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/85 via-transparent to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs font-mono-tabular">
                      <span
                        className={
                          challenge.intensity === 'Extreme'
                            ? 'text-[#FF1E38] font-semibold'
                            : 'text-[#CCCCCC]'
                        }
                      >
                        {challenge.intensity}
                      </span>
                      <span className="text-white bg-[#0A0A0A]/80 px-2 py-0.5">
                        {challenge.durationLabel}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 space-y-2">
                    <div className="text-xs text-[#888888]">
                      {challenge.category} · {challenge.recordedRuns.toLocaleString()} runs
                    </div>
                    <h3 className="font-display text-xl font-bold uppercase tracking-wide text-white leading-tight">
                      {challenge.title}
                    </h3>
                    <p className="text-xs text-[#888888] line-clamp-2 leading-relaxed">
                      {challenge.subtitle}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-[#222222] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-4 text-xs font-mono-tabular">
                    <div>
                      <span className="text-white font-semibold">{challenge.avgBpm}</span>
                      <span className="text-[#888888] ml-1">BPM</span>
                    </div>
                    <div>
                      <span
                        className={`font-semibold ${
                          challenge.avgComposure < 50 ? 'text-[#FF1E38]' : 'text-white'
                        }`}
                      >
                        {challenge.avgComposure}%
                      </span>
                      <span className="text-[#888888] ml-1">Composure</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onStartRecord(challenge.id)}
                      className="px-3 py-1.5 text-xs font-medium text-[#CCCCCC] border border-[#222222] hover:border-white hover:text-white transition-colors whitespace-nowrap"
                    >
                      Record
                    </button>
                    <button
                      type="button"
                      onClick={() => onViewStats(challenge.featuredBundleId)}
                      className="inline-flex items-center gap-1 bg-[#FF1E38] hover:bg-[#e01830] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors whitespace-nowrap"
                    >
                      <span>View Stats</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Dual Spotlight Row (Inspired by Community & Creator Gauntlets) */}
      {secondarySpotlights.length === 2 && highIntensityChallenges.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
            High Intensity &amp; Critical Strain Spotlights
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {secondarySpotlights.map((item) => (
              <div
                key={item.id}
                className="border border-[#222222] bg-[#121212] p-5 grid grid-cols-1 sm:grid-cols-12 gap-5 items-stretch"
              >
                <div className="sm:col-span-5 relative aspect-[4/3] sm:aspect-auto overflow-hidden border border-[#222222] bg-[#0A0A0A]">
                  <img
                    src={item.thumbnailUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover grayscale contrast-115"
                  />
                  <span className="absolute bottom-2 right-2 bg-[#0A0A0A]/85 px-2 py-0.5 text-[11px] font-mono-tabular text-white">
                    {item.durationLabel}
                  </span>
                </div>
                <div className="sm:col-span-7 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-[#FF1E38]">
                      {item.levelLabel} · Survival Rate {item.survivalRate}%
                    </div>
                    <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#888888] leading-relaxed">
                      {item.subtitle}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="text-xs font-mono-tabular text-[#CCCCCC] border-t border-[#222222] pt-3">
                      Avg Composure {item.avgComposure}% · Peak Pulse {item.avgBpm} BPM
                    </div>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onStartRecord(item.id)}
                        className="inline-flex items-center gap-1.5 bg-[#FF1E38] hover:bg-[#e01830] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-colors whitespace-nowrap"
                      >
                        <CircleDot className="h-3.5 w-3.5" />
                        <span>Record Run</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onViewStats(item.featuredBundleId)}
                        className="border border-[#333333] hover:border-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-colors whitespace-nowrap"
                      >
                        View Stats
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
