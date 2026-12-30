import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  HardDrive,
  Lock,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import { AVATAR_OPTIONS, getSurahProgress } from '../engine/storage';
import { clearOfflineAudio, getOfflineCacheBytes } from '../engine/dataLoader';
import type { AppState, ChildProfile, ReaderMode, Reciter, Surah } from '../engine/types';

interface ParentTabProps {
  state: AppState;
  profile: ChildProfile;
  suwar: Surah[];
  reciters: Reciter[];
  onSelectProfile: (id: string) => void;
  onAddProfile: (name: string, avatar: string, mode: ReaderMode) => void;
  onDeleteProfile: (id: string) => void;
  onToggleParentVerified: (surahId: number) => void;
  onChangeReciter: (reciterId: string) => void;
  onDownloadSurah: (surah: Surah) => void;
  onResetProgress: () => void;
  onImportState: (next: AppState) => void;
  onRefreshDownloads: () => void;
}

function makeMathChallenge() {
  const a = 3 + Math.floor(Math.random() * 7); // 3..9
  const b = 3 + Math.floor(Math.random() * 7); // 3..9
  return { a, b, answer: a * b };
}

export const ParentTab: React.FC<ParentTabProps> = ({
  state,
  profile,
  suwar,
  reciters,
  onSelectProfile,
  onAddProfile,
  onDeleteProfile,
  onToggleParentVerified,
  onChangeReciter,
  onDownloadSurah,
  onResetProgress,
  onImportState,
  onRefreshDownloads,
}) => {
  const [unlocked, setUnlocked] = useState(false);
  const [challenge, setChallenge] = useState(makeMathChallenge);
  const [answerInput, setAnswerInput] = useState('');
  const [gateError, setGateError] = useState('');

  // Add child form
  const [showAddChild, setShowAddChild] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState('🌻');
  const [newMode, setNewMode] = useState<ReaderMode>('little');

  // Offline & backup feedback
  const [cacheBytes, setCacheBytes] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (unlocked) {
      getOfflineCacheBytes().then(setCacheBytes);
    }
  }, [unlocked]);

  const sortedForParent = useMemo(() => {
    return [...suwar].sort((a, b) => {
      const pa = getSurahProgress(profile, a.id);
      const pb = getSurahProgress(profile, b.id);
      const score = (p: typeof pa) => (p.grown ? 2 : p.completedAyahs.length > 0 ? 1 : 0);
      return score(pb) - score(pa) || a.order - b.order;
    });
  }, [suwar, profile]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(answerInput.trim()) === challenge.answer) {
      setUnlocked(true);
      setGateError('');
    } else {
      setGateError('Not quite — try again!');
      setAnswerInput('');
      setChallenge(makeMathChallenge());
    }
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ayahgarden-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Backup JSON downloaded.');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as AppState;
      if (!parsed || !Array.isArray(parsed.profiles) || parsed.profiles.length === 0) {
        throw new Error('Invalid AyahGarden backup file');
      }
      onImportState({ ...parsed, version: 1, onboarded: true });
      setStatusMsg('Backup restored successfully!');
    } catch (err: any) {
      setStatusMsg(err?.message || 'Could not read backup file');
    }
    e.target.value = '';
  };

  const handleClearCache = async () => {
    await clearOfflineAudio();
    setCacheBytes(0);
    onRefreshDownloads();
    setStatusMsg('Offline audio cache cleared.');
  };

  if (!unlocked) {
    return (
      <div className="px-4 pt-6 pb-8 max-w-md mx-auto">
        <div className="bg-white rounded-[28px] border border-[#EFE7D8] shadow-[0_10px_28px_rgba(36,56,46,0.06)] p-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#E6F1E9] text-[#2E7D5B] grid place-items-center mx-auto mb-3">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="font-display font-semibold text-2xl text-[#24382E]">Parent Corner</h1>
          <p className="text-sm font-semibold text-[#6F7F74] mt-1">
            Quick grown-up check to unlock reciters, profiles, and Mum/Dad stamps.
          </p>

          <form onSubmit={handleUnlock} className="mt-5 space-y-3">
            <div className="py-3 px-4 rounded-2xl bg-[#FDF9F1] border border-[#EFE7D8] font-display font-semibold text-xl text-[#24382E]">
              What is {challenge.a} × {challenge.b}?
            </div>

            <input
              type="number"
              inputMode="numeric"
              value={answerInput}
              onChange={(e) => setAnswerInput(e.target.value)}
              placeholder="Enter answer"
              aria-label="Math gate answer"
              className="w-full px-4 py-3 rounded-2xl border-2 border-[#EFE7D8] bg-white text-center font-display font-semibold text-xl text-[#24382E] focus:outline-none focus:border-[#2E7D5B]"
            />

            {gateError && <div className="text-xs font-extrabold text-[#B84532]">{gateError}</div>}

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-[#2E7D5B] hover:bg-[#246649] text-white font-display font-semibold text-base transition cursor-pointer"
            >
              Unlock Parent Corner
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 pt-2 pb-10 space-y-5 max-w-md mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#2E7D5B]">
            Grown-Up Controls
          </div>
          <h1 className="font-display font-semibold text-[26px] text-[#24382E]">Parent Corner</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setUnlocked(false);
            setAnswerInput('');
            setChallenge(makeMathChallenge());
          }}
          className="px-3 py-1.5 rounded-full bg-[#EFE8DA] text-[#4E6155] text-xs font-extrabold cursor-pointer"
        >
          Lock
        </button>
      </div>

      {statusMsg && (
        <div className="px-3.5 py-2.5 rounded-2xl bg-[#E6F1E9] text-[#24382E] text-xs font-extrabold">
          {statusMsg}
        </div>
      )}

      {/* Child Profiles */}
      <section className="bg-white rounded-[24px] border border-[#EFE7D8] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-[17px] text-[#24382E]">Child Profiles</h2>
          <button
            type="button"
            onClick={() => setShowAddChild((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E6F1E9] text-[#2E7D5B] text-xs font-extrabold cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" /> Add Child
          </button>
        </div>

        <div className="space-y-2">
          {state.profiles.map((p) => {
            const active = p.id === profile.id;
            return (
              <div
                key={p.id}
                className={`flex items-center justify-between gap-2 p-2.5 rounded-2xl border transition ${
                  active ? 'bg-[#E6F1E9] border-[#2E7D5B]' : 'bg-[#FDF9F1] border-[#EFE7D8]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectProfile(p.id)}
                  className="flex items-center gap-2.5 flex-1 text-left cursor-pointer"
                >
                  <span className="w-9 h-9 rounded-xl bg-white grid place-items-center text-lg border border-[#EFE7D8]">
                    {p.avatar}
                  </span>
                  <div>
                    <div className="font-display font-semibold text-[15px] text-[#24382E]">
                      {p.name}
                    </div>
                    <div className="text-[11px] font-bold text-[#6F7F74]">
                      {p.mode === 'little' ? 'Little · 4–7' : 'Big · 8–12'} · {p.stars} ⭐
                    </div>
                  </div>
                </button>
                {state.profiles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteProfile(p.id)}
                    aria-label={`Remove ${p.name}`}
                    className="p-2 text-[#8C6D63] hover:text-[#B84532] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {showAddChild && (
          <div className="p-3 rounded-2xl bg-[#FDF9F1] border border-[#EFE7D8] space-y-2.5">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Child's name"
              className="w-full px-3 py-2 rounded-xl border border-[#DFD5C2] bg-white text-sm font-bold"
            />
            <div className="flex gap-1.5 flex-wrap">
              {AVATAR_OPTIONS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setNewAvatar(em)}
                  className={`w-9 h-9 rounded-xl text-lg border cursor-pointer ${
                    newAvatar === em ? 'bg-[#E6F1E9] border-[#2E7D5B]' : 'bg-white border-[#EFE7D8]'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setNewMode('little')}
                className={`flex-1 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  newMode === 'little' ? 'bg-[#2E7D5B] text-white border-[#2E7D5B]' : 'bg-white text-[#5A6C61] border-[#EFE7D8]'
                }`}
              >
                Little · 4–7
              </button>
              <button
                type="button"
                onClick={() => setNewMode('big')}
                className={`flex-1 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  newMode === 'big' ? 'bg-[#2E7D5B] text-white border-[#2E7D5B]' : 'bg-white text-[#5A6C61] border-[#EFE7D8]'
                }`}
              >
                Big · 8–12
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!newName.trim()) return;
                onAddProfile(newName.trim(), newAvatar, newMode);
                setNewName('');
                setShowAddChild(false);
                setStatusMsg(`Added ${newName.trim()}'s garden!`);
              }}
              className="w-full py-2 rounded-xl bg-[#E8A838] text-[#24382E] font-display font-semibold text-sm flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Create Profile
            </button>
          </div>
        )}
      </section>

      {/* Reciter Picker */}
      <section className="bg-white rounded-[24px] border border-[#EFE7D8] p-4 space-y-2.5">
        <h2 className="font-display font-semibold text-[17px] text-[#24382E]">Reciter</h2>
        <div className="space-y-2">
          {reciters.map((r) => {
            const selected = r.id === profile.reciterId;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => onChangeReciter(r.id)}
                className={`w-full text-left p-3 rounded-2xl border flex items-center justify-between gap-2 transition cursor-pointer ${
                  selected ? 'bg-[#E6F1E9] border-[#2E7D5B]' : 'bg-[#FDF9F1] border-[#EFE7D8]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-display font-semibold text-[15px] text-[#24382E]">
                      {r.name}
                    </span>
                    {r.isTeacherKids && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FBEBC8] text-[#8E5B10] text-[10px] font-extrabold">
                        {r.style}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-bold text-[#6F7F74] truncate">
                    {r.fullName} {!r.isTeacherKids ? `· ${r.style}` : ''}
                  </div>
                </div>
                {selected && <Check className="w-5 h-5 text-[#2E7D5B] shrink-0" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* Recited to Mum/Dad ✓ */}
      <section className="bg-white rounded-[24px] border border-[#EFE7D8] p-4 space-y-2.5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#E8A838]" />
          <h2 className="font-display font-semibold text-[17px] text-[#24382E]">
            Recited to Mum/Dad ✓
          </h2>
        </div>
        <p className="text-xs font-semibold text-[#6F7F74]">
          Tap a surah once {profile.name} recites it to you from memory — adds a golden badge on their garden map.
        </p>

        <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
          {sortedForParent.map((s) => {
            const prog = getSurahProgress(profile, s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onToggleParentVerified(s.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition cursor-pointer ${
                  prog.recitedToParent
                    ? 'bg-[#FBEBC8] border-[#E8A838]'
                    : 'bg-[#FDF9F1] border-[#EFE7D8]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-extrabold text-[#24382E] truncate">
                    {s.id} · {s.englishName}
                  </div>
                  <div className="text-[11px] font-semibold text-[#6F7F74]">
                    {prog.grown ? 'Grown in app' : `${prog.completedAyahs.length}/${s.numberOfAyahs} ayahs`}
                  </div>
                </div>
                <span
                  className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                    prog.recitedToParent
                      ? 'bg-[#E8A838] text-[#24382E]'
                      : 'bg-white text-[#6F7F74] border border-[#E5DEC9]'
                  }`}
                >
                  {prog.recitedToParent ? 'Verified ✓' : 'Mark ✓'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Offline Audio */}
      <section className="bg-white rounded-[24px] border border-[#EFE7D8] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-[#2E7D5B]" />
            <h2 className="font-display font-semibold text-[17px] text-[#24382E]">Offline Audio</h2>
          </div>
          <span className="text-xs font-extrabold text-[#6F7F74]">
            {(cacheBytes / (1024 * 1024)).toFixed(1)} MB cached
          </span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              const cur = suwar.find((s) => s.id === profile.activeSurahId) || suwar[0];
              onDownloadSurah(cur);
              setStatusMsg(`Downloading ${cur.englishName} for offline use…`);
            }}
            className="flex-1 py-2.5 rounded-xl bg-[#E6F1E9] text-[#2E7D5B] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Save Active Surah
          </button>
          <button
            type="button"
            onClick={handleClearCache}
            className="px-3.5 py-2.5 rounded-xl bg-[#FDF9F1] border border-[#EFE7D8] text-[#6F7F74] text-xs font-extrabold cursor-pointer"
          >
            Clear
          </button>
        </div>
      </section>

      {/* Backup, Restore & Reset */}
      <section className="bg-white rounded-[24px] border border-[#EFE7D8] p-4 space-y-3">
        <h2 className="font-display font-semibold text-[17px] text-[#24382E]">Backup &amp; Reset</h2>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="py-2.5 rounded-xl bg-[#FDF9F1] border border-[#EFE7D8] text-[#24382E] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="py-2.5 rounded-xl bg-[#FDF9F1] border border-[#EFE7D8] text-[#24382E] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Restore JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImport}
            className="hidden"
          />
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="w-full py-2.5 rounded-xl bg-[#FDF0ED] text-[#A43E2D] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset {profile.name}&apos;s Progress
          </button>
        ) : (
          <div className="p-3 rounded-xl bg-[#FDF0ED] space-y-2">
            <div className="text-xs font-extrabold text-[#A43E2D]">
              Erase all stars and flowers for {profile.name}?
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                  setStatusMsg(`Reset ${profile.name}'s progress.`);
                }}
                className="flex-1 py-2 rounded-lg bg-[#A43E2D] text-white text-xs font-extrabold cursor-pointer"
              >
                Yes, Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 py-2 rounded-lg bg-white text-[#24382E] text-xs font-extrabold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Privacy & Attribution */}
      <section className="bg-white rounded-[24px] border border-[#EFE7D8] p-4 space-y-2 text-xs font-semibold text-[#5E7065]">
        <div className="font-display font-semibold text-[15px] text-[#24382E]">
          Privacy &amp; Attribution
        </div>
        <p>
          100% free, kids-safe, zero ads or tracking. Audio &amp; ayah timings by MP3Quran.net; Uthmani Arabic &amp; Sahih International meanings via AlQuran.cloud.
        </p>
        <div className="flex gap-3 pt-1">
          <a
            href="./privacy.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#2E7D5B] font-extrabold hover:underline"
          >
            Privacy Policy <ExternalLink className="w-3 h-3" />
          </a>
          <a
            href="./support.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#2E7D5B] font-extrabold hover:underline"
          >
            Support &amp; Attribution <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </section>
    </div>
  );
};
