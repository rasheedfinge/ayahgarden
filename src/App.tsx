import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Compass, PlayCircle, Star, Users } from 'lucide-react';
import { downloadSurahOffline, listDownloadedUrls, loadCatalog } from './engine/dataLoader';
import {
  createProfile,
  getActiveProfile,
  getSurahProgress,
  loadState,
  saveState,
} from './engine/storage';
import type { AppState, ChildProfile, JuzAmmaCatalog, ReaderMode, Surah } from './engine/types';
import { Onboarding } from './components/Onboarding';
import { TopBar } from './components/TopBar';
import { PlayerTab } from './components/PlayerTab';
import { JourneyTab } from './components/JourneyTab';
import { RewardsTab } from './components/RewardsTab';
import { ParentTab } from './components/ParentTab';

type TabId = 'play' | 'journey' | 'rewards' | 'parent';

export default function App() {
  const [catalog, setCatalog] = useState<JuzAmmaCatalog | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [state, setState] = useState<AppState>(() => loadState());
  const [tab, setTab] = useState<TabId>('play');
  const mainRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }, [tab]);
  const [downloadedUrls, setDownloadedUrls] = useState<Set<string>>(() => new Set());
  const [downloadingSurahId, setDownloadingSurahId] = useState<number | null>(null);
  const [downloadingPct, setDownloadingPct] = useState<number | null>(null);

  useEffect(() => {
    loadCatalog()
      .then(setCatalog)
      .catch((e) => setLoadError(e?.message || 'Could not load Juz Amma data'));
  }, []);

  const refreshDownloads = useCallback(() => {
    listDownloadedUrls().then(setDownloadedUrls);
  }, []);

  useEffect(() => {
    refreshDownloads();
  }, [refreshDownloads]);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const updateActiveProfile = useCallback((updater: (p: ChildProfile) => ChildProfile) => {
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === prev.activeProfileId ? updater(p) : p)),
    }));
  }, []);

  const handleCompleteOnboarding = (name: string, avatar: string, mode: ReaderMode) => {
    const fresh = createProfile(name, avatar, mode);
    setState({
      version: 1,
      onboarded: true,
      activeProfileId: fresh.id,
      profiles: [fresh],
    });
  };

  if (loadError) {
    return (
      <div className="min-h-full grid place-items-center p-6 text-center bg-[#FDF9F1]">
        <div className="bg-white rounded-3xl border border-[#EFE7D8] p-6 max-w-sm">
          <div className="font-display font-semibold text-xl text-[#24382E]">AyahGarden</div>
          <p className="text-sm font-semibold text-[#A43E2D] mt-2">{loadError}</p>
        </div>
      </div>
    );
  }

  if (!catalog) {
    return (
      <div className="min-h-full grid place-items-center bg-[#FDF9F1]">
        <div className="font-display font-semibold text-lg text-[#2E7D5B] animate-pulse">
          Growing your garden…
        </div>
      </div>
    );
  }

  if (!state.onboarded) {
    return <Onboarding onComplete={handleCompleteOnboarding} />;
  }

  const profile = getActiveProfile(state);
  const surah = catalog.suwar.find((s) => s.id === profile.activeSurahId) || catalog.suwar[0];
  const reciter = catalog.reciters.find((r) => r.id === profile.reciterId) || catalog.reciters[0];
  const activeUrl = `${reciter.server}${String(surah.id).padStart(3, '0')}.mp3`;

  const handleDownloadSurah = async (target: Surah) => {
    if (downloadingSurahId !== null) return;
    setDownloadingSurahId(target.id);
    setDownloadingPct(5);
    try {
      await downloadSurahOffline(reciter, target.id, target.numberOfAyahs, (pct) => {
        setDownloadingPct(pct);
      });
      refreshDownloads();
    } catch {
      // handled silently in offline state
    } finally {
      setDownloadingSurahId(null);
      setDownloadingPct(null);
    }
  };

  const handleISaidIt = (ayahNumbers: number[]) => {
    const prevProg = getSurahProgress(profile, surah.id);
    const merged = Array.from(new Set([...prevProg.completedAyahs, ...ayahNumbers])).sort(
      (a, b) => a - b
    );
    const nowGrown = merged.length >= surah.numberOfAyahs;
    const surahJustBloomed = nowGrown && !prevProg.grown;
    const starsAdded = surahJustBloomed ? 6 : 1;

    updateActiveProfile((p) => ({
      ...p,
      stars: p.stars + starsAdded,
      progress: {
        ...p.progress,
        [surah.id]: {
          ...prevProg,
          completedAyahs: merged,
          grown: nowGrown,
          grownAt: surahJustBloomed ? new Date().toISOString() : prevProg.grownAt,
        },
      },
    }));

    return { starsAdded, surahJustBloomed };
  };

  const handleSelectSurah = (surahId: number) => {
    updateActiveProfile((p) => ({
      ...p,
      activeSurahId: surahId,
      activeAyahNumber: 1,
    }));
    setTab('play');
  };

  const navItems: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'play', label: 'Play', icon: <PlayCircle className="w-5 h-5" /> },
    { id: 'journey', label: 'Journey', icon: <Compass className="w-5 h-5" /> },
    { id: 'rewards', label: 'Rewards', icon: <Star className="w-5 h-5" /> },
    { id: 'parent', label: 'Parent', icon: <Users className="w-5 h-5" /> },
  ];

  return (
    <div className="h-full flex flex-col bg-[#FDF9F1] overflow-hidden">
      <TopBar
        mode={profile.mode}
        onModeChange={(mode) => updateActiveProfile((p) => ({ ...p, mode }))}
        avatar={profile.avatar}
        showLock={tab === 'play'}
        onRightAction={() => setTab('parent')}
      />

      <main ref={mainRef} className="flex-1 overflow-y-auto overscroll-contain">
        {tab === 'play' && (
          <PlayerTab
            profile={profile}
            surah={surah}
            reciter={reciter}
            isDownloaded={downloadedUrls.has(activeUrl)}
            downloadingPct={downloadingSurahId === surah.id ? downloadingPct : null}
            onDownloadSurah={handleDownloadSurah}
            onSelectAyah={(ayahNumber) => updateActiveProfile((p) => ({ ...p, activeAyahNumber: ayahNumber }))}
            onChangeBigChunkSize={(bigChunkSize) => updateActiveProfile((p) => ({ ...p, bigChunkSize }))}
            onISaidIt={handleISaidIt}
            onOpenParent={() => setTab('parent')}
            onOpenJourney={() => setTab('journey')}
          />
        )}

        {tab === 'journey' && (
          <JourneyTab
            profile={profile}
            suwar={catalog.suwar}
            reciter={reciter}
            downloadedUrls={downloadedUrls}
            downloadingSurahId={downloadingSurahId}
            onSelectSurah={handleSelectSurah}
            onDownloadSurah={handleDownloadSurah}
          />
        )}

        {tab === 'rewards' && (
          <RewardsTab
            profile={profile}
            suwar={catalog.suwar}
            onSelectSurah={handleSelectSurah}
          />
        )}

        {tab === 'parent' && (
          <ParentTab
            state={state}
            profile={profile}
            suwar={catalog.suwar}
            reciters={catalog.reciters}
            onSelectProfile={(id) => setState((prev) => ({ ...prev, activeProfileId: id }))}
            onAddProfile={(name, avatar, mode) => {
              const created = createProfile(name, avatar, mode);
              setState((prev) => ({
                ...prev,
                activeProfileId: created.id,
                profiles: [...prev.profiles, created],
              }));
            }}
            onDeleteProfile={(id) => {
              setState((prev) => {
                const next = prev.profiles.filter((p) => p.id !== id);
                if (!next.length) return prev;
                return {
                  ...prev,
                  activeProfileId: prev.activeProfileId === id ? next[0].id : prev.activeProfileId,
                  profiles: next,
                };
              });
            }}
            onToggleParentVerified={(surahId) => {
              updateActiveProfile((p) => {
                const prevProg = getSurahProgress(p, surahId);
                const nextVal = !prevProg.recitedToParent;
                return {
                  ...p,
                  progress: {
                    ...p.progress,
                    [surahId]: {
                      ...prevProg,
                      recitedToParent: nextVal,
                      recitedToParentAt: nextVal ? new Date().toISOString() : undefined,
                    },
                  },
                };
              });
            }}
            onChangeReciter={(reciterId) => updateActiveProfile((p) => ({ ...p, reciterId }))}
            onDownloadSurah={handleDownloadSurah}
            onResetProgress={() =>
              updateActiveProfile((p) => ({
                ...p,
                stars: 0,
                activeSurahId: 112,
                activeAyahNumber: 1,
                progress: {},
              }))
            }
            onImportState={(next) => setState(next)}
            onRefreshDownloads={refreshDownloads}
          />
        )}
      </main>

      {/* Bottom Navigation Bar */}
      <nav
        aria-label="Main navigation"
        className="shrink-0 bg-white/95 backdrop-blur-xs border-t border-[#EFE7D8] pb-safe"
      >
        <div className="max-w-md mx-auto grid grid-cols-4 px-2 pt-1.5 pb-1">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-2xl transition cursor-pointer ${
                  active ? 'text-[#2E7D5B]' : 'text-[#7A8B80] hover:text-[#24382E]'
                }`}
              >
                <span className={`p-1 rounded-xl ${active ? 'bg-[#E6F1E9]' : ''}`}>
                  {item.icon}
                </span>
                <span className={`text-[11px] ${active ? 'font-extrabold' : 'font-bold'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
