import React, { useCallback, useMemo, useState } from 'react';
import { CircleDot } from 'lucide-react';
import { ARENA_CHALLENGES } from './data/arenaSeed';
import { AppView, SessionTelemetryBundle } from './types/session';
import {
  deleteSessionBundle,
  loadAllBundles,
  loadUserBundles,
  wipeAllLocalSessionData,
} from './utils/bundleStore';
import { ArenaHome } from './views/ArenaHome';
import { BetaUploadView } from './views/BetaUploadView';
import { CreatorRecordView } from './views/CreatorRecordView';
import { LeaderboardView } from './views/LeaderboardView';
import { MySessionsView } from './views/MySessionsView';
import { ViewerPlaybackView } from './views/ViewerPlaybackView';

export function App() {
  const [view, setView] = useState<AppView>('arena');
  const [bundles, setBundles] = useState<SessionTelemetryBundle[]>(() => loadAllBundles());
  const [userBundleIds, setUserBundleIds] = useState<Set<string>>(
    () => new Set(loadUserBundles().map((b) => b.id))
  );
  const [activeBundleId, setActiveBundleId] = useState<string>(
    () => ARENA_CHALLENGES[0].featuredBundleId
  );
  const [selectedRecordChallengeId, setSelectedRecordChallengeId] = useState<string | undefined>(
    undefined
  );

  const refreshBundles = useCallback(() => {
    setBundles(loadAllBundles());
    setUserBundleIds(new Set(loadUserBundles().map((b) => b.id)));
  }, []);

  const handleOpenRecord = (challengeId?: string) => {
    setSelectedRecordChallengeId(challengeId);
    setView('record');
  };

  const handleOpenPlayback = (bundleId: string) => {
    setActiveBundleId(bundleId);
    setView('playback');
  };

  const handleDeleteBundle = async (bundleId: string) => {
    await deleteSessionBundle(bundleId);
    refreshBundles();
    if (view === 'playback' && activeBundleId === bundleId) {
      setView('arena');
    }
  };

  const handleWipeAll = async () => {
    await wipeAllLocalSessionData();
    refreshBundles();
    setView('arena');
  };

  const activeBundle = useMemo(
    () => bundles.find((b) => b.id === activeBundleId) ?? bundles[0],
    [bundles, activeBundleId]
  );

  const activeChallenge = useMemo(
    () => ARENA_CHALLENGES.find((c) => c.id === activeBundle?.challengeId),
    [activeBundle]
  );

  const navItems: { id: AppView; label: string }[] = [
    { id: 'arena', label: 'Challenge Arena' },
    { id: 'record', label: 'Creator Studio' },
    { id: 'beta-upload', label: 'Beta Upload' },
    { id: 'sessions', label: 'My Sessions' },
    { id: 'leaderboard', label: 'Leaderboard' },
  ];

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white flex flex-col">
      {/* Three-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-[#222222] bg-[#0A0A0A]/95 backdrop-blur-sm">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setView('arena')}
            className="font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wider text-white whitespace-nowrap shrink-0 hover:text-[#FF1E38] transition-colors"
          >
            TNTL Biometric Arena
          </button>

          {/* Zone 2: Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-xs font-medium uppercase tracking-wider"
          >
            {navItems.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#FF1E38] text-white font-semibold'
                      : 'border-transparent text-[#888888] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => handleOpenRecord()}
              className="inline-flex items-center gap-2 bg-[#FF1E38] hover:bg-[#e01830] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-colors whitespace-nowrap shrink-0"
            >
              <CircleDot className="h-3.5 w-3.5" />
              <span>Record Session</span>
            </button>
          </div>
        </div>

        {/* Mobile Nav Strip */}
        <div className="md:hidden border-t border-[#222222] px-4 py-2 flex items-center gap-4 overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                view === item.id ? 'text-[#FF1E38] font-semibold' : 'text-[#888888]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="flex-1 mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 py-8">
        {view === 'arena' && (
          <ArenaHome
            challenges={ARENA_CHALLENGES}
            bundles={bundles}
            onStartRecord={handleOpenRecord}
            onOpenBetaUpload={() => setView('beta-upload')}
            onViewStats={handleOpenPlayback}
            onOpenLeaderboard={() => setView('leaderboard')}
          />
        )}

        {view === 'record' && (
          <CreatorRecordView
            challenges={ARENA_CHALLENGES}
            initialChallengeId={selectedRecordChallengeId}
            onSessionSaved={() => refreshBundles()}
            onOpenPlayback={handleOpenPlayback}
            onOpenBetaUpload={() => setView('beta-upload')}
          />
        )}

        {view === 'beta-upload' && (
          <BetaUploadView
            onBundleCreated={() => refreshBundles()}
            onOpenPlayback={handleOpenPlayback}
          />
        )}

        {view === 'playback' && activeBundle && (
          <ViewerPlaybackView
            bundle={activeBundle}
            challenge={activeChallenge}
            isUserOwned={userBundleIds.has(activeBundle.id)}
            onBack={() => setView('arena')}
            onDeleteBundle={(id) => void handleDeleteBundle(id)}
          />
        )}

        {view === 'sessions' && (
          <MySessionsView
            bundles={bundles}
            userBundleIds={userBundleIds}
            onViewStats={handleOpenPlayback}
            onDeleteBundle={handleDeleteBundle}
            onWipeAll={handleWipeAll}
            onBundleImported={refreshBundles}
          />
        )}

        {view === 'leaderboard' && (
          <LeaderboardView bundles={bundles} onViewStats={handleOpenPlayback} />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#222222] bg-[#0A0A0A] py-5 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1440px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#666666]">
          <p>
            Try Not to Laugh: Final Boss · Powered by Presage SmartSpectra telemetry · Non-medical entertainment use only.
          </p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setView('sessions')}
              className="hover:text-white transition-colors"
            >
              Privacy &amp; Data Controls
            </button>
            <button
              type="button"
              onClick={() => setView('beta-upload')}
              className="hover:text-white transition-colors"
            >
              Beta Video Analyzer
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
