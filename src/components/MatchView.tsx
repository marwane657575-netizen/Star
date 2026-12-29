import { useEffect, useState } from 'react';
import { FastForward, Play, Trophy, CheckCircle2, ArrowRight } from 'lucide-react';
import { CareerState, Fixture, LiveMatchState, MatchChoice } from '../types/game';
import { advanceLiveMatchTick, createLiveMatch, quickSimulateFixture, resolveMatchChoice } from '../utils/engine';
import {
  playClick,
  playGoalCheer,
  playMiss,
  playWhistle,
  startCrowdAmbience,
  stopCrowdAmbience,
} from '../utils/audio';
import { ClubCrest } from './ClubCrest';
import { PitchCanvas } from './PitchCanvas';
import { PenaltyShootoutView } from './PenaltyShootoutView';

interface MatchViewProps {
  state: CareerState;
  activeFixture: Fixture | null;
  autoMatch: LiveMatchState | null;
  onFinishMatch: (result: LiveMatchState) => void;
  onStartFixture: (fixture: Fixture) => void;
  onBackToDashboard: () => void;
}

export function MatchView({
  state,
  activeFixture,
  autoMatch,
  onFinishMatch,
  onStartFixture,
  onBackToDashboard,
}: MatchViewProps) {
  const [match, setMatch] = useState<LiveMatchState | null>(autoMatch);

  useEffect(() => {
    if (autoMatch) {
      setMatch(autoMatch);
    } else if (activeFixture) {
      setMatch(createLiveMatch(state, activeFixture));
    }
  }, [activeFixture, autoMatch]);

  // Manage live stadium crowd ambience
  useEffect(() => {
    if (!match) {
      stopCrowdAmbience();
      return;
    }
    if (match.status === 'running') {
      startCrowdAmbience('normal');
    } else if (match.status === 'moment' || match.status === 'target_shot') {
      startCrowdAmbience('tense');
    } else if (match.status === 'finished') {
      stopCrowdAmbience();
    }
  }, [match?.status]);

  useEffect(() => {
    return () => {
      stopCrowdAmbience();
    };
  }, []);

  // Match loop timer
  useEffect(() => {
    if (!match || match.status !== 'running') return;
    const delay = match.speed === 2 ? 220 : 480;
    const timer = window.setTimeout(() => {
      setMatch((prev) => {
        if (!prev || prev.status !== 'running') return prev;
        const next = advanceLiveMatchTick(prev, 2);
        if (next.status === 'finished') playWhistle();
        if (next.status === 'moment') playClick();
        return next;
      });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [match]);

  if (!match) {
    // Show upcoming fixtures schedule
    const upcoming = state.fixtures.filter((f) => !f.played).slice(0, 10);
    const played = state.fixtures.filter((f) => f.played).slice(-8).reverse();

    return (
      <div className="space-y-6 animate-fade-in-up">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">جدول المباريات والبطولات</h1>
          <p className="text-sm text-slate-400 mt-1">الدوري المحلي، الكأس، البطولة القارية، ومباريات المنتخب الوطني.</p>
        </div>

        <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/[0.07] text-sm font-semibold text-white">المباريات القادمة</div>
          <div className="divide-y divide-white/[0.06]">
            {upcoming.map((fx, i) => (
              <div key={fx.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-white truncate">{fx.competitionName}</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    الأسبوع <span className="font-mono tabular-nums">{fx.week}</span>
                    {fx.opponentNameOverride ? ` · ضد ${fx.opponentNameOverride}` : ''}
                  </div>
                </div>
                {i === 0 && state.player.injuryWeeks === 0 && (
                  <button
                    onClick={() => onStartFixture(fx)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold hover:bg-emerald-400 cursor-pointer shrink-0"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    العب الآن
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {played.length > 0 && (
          <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/[0.07] text-sm font-semibold text-white">آخر النتائج</div>
            <div className="divide-y divide-white/[0.06]">
              {played.map((fx) => (
                <div key={fx.id} className="px-5 py-3 flex items-center justify-between gap-4 text-sm">
                  <div className="min-w-0">
                    <div className="text-slate-200 truncate">{fx.competitionName}</div>
                    <div className="text-xs text-slate-500">الأسبوع {fx.week}</div>
                  </div>
                  <div className="flex items-center gap-4 font-mono tabular-nums shrink-0">
                    <span className="font-bold text-white">
                      {fx.homeScore} - {fx.awayScore}
                    </span>
                    {fx.playerRating && (
                      <span className="text-xs text-emerald-400">تقييم {fx.playerRating.toFixed(1)}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const handleStart = () => {
    playWhistle();
    startCrowdAmbience('normal');
    setMatch({ ...match, status: 'running' });
  };

  const handleChoice = (choice: MatchChoice) => {
    playClick();
    // Launch interactive behind-the-ball stadium shooter for shots, penalties & free kicks!
    if (choice.isTargetShot || choice.kind === 'shoot') {
      setMatch({ ...match, pendingChoice: choice, status: 'target_shot' });
      return;
    }
    const prevGoals = match.playerGoals;
    const prevAssists = match.playerAssists;
    const next = resolveMatchChoice(match, state.player.name, choice, 0);
    if (next.playerGoals > prevGoals || next.playerAssists > prevAssists) playGoalCheer();
    else if (next.lastBanner?.tone === 'amber' || next.lastBanner?.tone === 'rose') playMiss();
    setMatch(next);
  };

  const handleInteractiveShotResult = (scored: boolean, zoneBonus: number) => {
    if (!match.pendingChoice) return;
    const next = resolveMatchChoice(match, state.player.name, match.pendingChoice, zoneBonus, scored);
    setMatch(next);
  };

  const handleInstantSim = () => {
    stopCrowdAmbience();
    if (activeFixture) {
      const done = quickSimulateFixture(state, activeFixture);
      playWhistle();
      setMatch(done);
    } else {
      setMatch({ ...match, status: 'finished', minute: 90 });
    }
  };

  const myTeamName = match.isPlayerHome ? match.homeName : match.awayName;
  const myTeamShort = match.isPlayerHome ? match.homeShort : match.awayShort;
  const myTeamColors = match.isPlayerHome ? match.homeColors : match.awayColors;
  const oppColors = match.isPlayerHome ? match.awayColors : match.homeColors;

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* Live Scoreboard Header */}
      <div className="bg-[#131A22] border border-white/[0.1] rounded-2xl p-5">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
          <span>{match.competitionName}</span>
          <span className="font-mono tabular-nums text-emerald-400 font-bold text-sm">
            {match.minute}&apos;{' '}
            {match.status === 'finished'
              ? '· انتهت'
              : match.status === 'target_shot'
              ? '· لحظة التسديد!'
              : match.status === 'moment'
              ? '· لحظة حاسمة'
              : ''}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <ClubCrest colors={match.homeColors} shortCode={match.homeShort} pattern={match.homeCrest} size={42} />
            <span className="font-display text-lg sm:text-xl font-bold text-white truncate">{match.homeName}</span>
          </div>

          <div className="px-5 py-2 rounded-xl bg-[#0B0F14] border border-white/[0.1] font-mono text-2xl sm:text-3xl font-extrabold tabular-nums text-white shrink-0">
            {match.homeScore} <span className="text-slate-600 mx-1">:</span> {match.awayScore}
          </div>

          <div className="flex items-center justify-end gap-3 flex-1 min-w-0">
            <span className="font-display text-lg sm:text-xl font-bold text-white truncate text-left">{match.awayName}</span>
            <ClubCrest colors={match.awayColors} shortCode={match.awayShort} pattern={match.awayCrest} size={42} />
          </div>
        </div>

        {/* Live player metrics */}
        <div className="mt-4 pt-3 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-4">
            <span>
              تقييمك: <strong className="font-mono tabular-nums text-emerald-400">{match.playerRating.toFixed(1)}</strong>
            </span>
            <span>
              أهدافك: <strong className="font-mono tabular-nums text-white">{match.playerGoals}</strong>
            </span>
            <span>
              صناعاتك: <strong className="font-mono tabular-nums text-white">{match.playerAssists}</strong>
            </span>
          </div>
          {match.status === 'running' && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setMatch({ ...match, speed: match.speed === 1 ? 2 : 1 })}
                className="px-3 py-1 rounded-md bg-white/[0.06] text-slate-200 hover:bg-white/[0.12] font-mono cursor-pointer"
              >
                {match.speed === 2 ? 'السرعة: 2×' : 'السرعة: 1×'}
              </button>
              <button
                onClick={handleInstantSim}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-white/[0.06] text-slate-200 hover:bg-white/[0.12] cursor-pointer"
              >
                <FastForward className="w-3.5 h-3.5" />
                إنهاء سريع
              </button>
            </div>
          )}
        </div>
      </div>

      {/* FULL-WIDTH INTERACTIVE BEHIND-THE-BALL SHOOTER FOR PENALTIES / 1v1 / FREE KICKS */}
      {match.status === 'target_shot' && match.pendingChoice ? (
        <div className="animate-scale-pop">
          <PenaltyShootoutView
            title={match.activeMoment?.title || 'انفراد مباشر بالمرمى!'}
            playerName={state.player.name}
            jerseyNumber={state.player.jerseyNumber}
            teamName={myTeamName}
            teamShort={myTeamShort}
            teamColors={myTeamColors}
            oppColors={oppColors}
            baseSuccessChance={match.pendingChoice.successChance}
            isPenalty={match.activeMoment?.type === 'penalty'}
            onResult={handleInteractiveShotResult}
          />
        </div>
      ) : (
        /* Main Split: Pitch + Decision/Commentary */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-4">
            <PitchCanvas
              ballPos={match.ballPos}
              homeColor={match.homeColors[0]}
              awayColor={match.awayColors[0]}
              homeName={match.homeName}
              homeShort={match.homeShort}
              highlightMoment={match.status === 'moment'}
              banner={match.lastBanner}
            />

            {/* Match Stats Bar */}
            <div className="bg-[#131A22] border border-white/[0.08] rounded-xl p-4 grid grid-cols-3 gap-4 text-center text-xs">
              <div>
                <div className="font-mono text-base font-bold tabular-nums text-white">{match.stats.possession}%</div>
                <div className="text-slate-400 mt-0.5">الاستحواذ</div>
              </div>
              <div>
                <div className="font-mono text-base font-bold tabular-nums text-white">
                  {match.stats.homeShots} - {match.stats.awayShots}
                </div>
                <div className="text-slate-400 mt-0.5">التسديدات</div>
              </div>
              <div>
                <div className="font-mono text-base font-bold tabular-nums text-white">{match.stats.passesCompleted}</div>
                <div className="text-slate-400 mt-0.5">التمريرات الدقيقة</div>
              </div>
            </div>
          </div>

          {/* Interactive Right Panel */}
          <div className="lg:col-span-5 space-y-4">
            {match.status === 'intro' && (
              <div className="bg-[#131A22] border border-white/[0.1] rounded-2xl p-6 space-y-4">
                <div className="text-xs text-emerald-400 font-semibold">أجواء الملعب مشتعلة</div>
                <h2 className="font-display text-2xl font-bold text-white">التيفوات جاهزة وصافرة البداية تقترب</h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  في الانفرادات وركلات الجزاء والمخالفات، ستدخل بنفسك خلف الكرة لتسديد الكرة وتحديد الزاوية، وإذا سجلت ستشتعل المدرجات بالشماريخ وأصوات الجماهير!
                </p>
                <div className="flex items-center gap-3 pt-2">
                  <button
                    onClick={handleStart}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-lg bg-emerald-500 text-slate-950 font-bold text-sm hover:bg-emerald-400 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    ابدأ المباراة
                  </button>
                  <button
                    onClick={handleInstantSim}
                    className="px-4 py-3 rounded-lg bg-white/[0.06] border border-white/[0.1] text-sm text-slate-200 hover:bg-white/[0.12] cursor-pointer"
                  >
                    تخطّي
                  </button>
                </div>
              </div>
            )}

            {match.status === 'moment' && match.activeMoment && (
              <div className="bg-[#131A22] border border-amber-400/50 rounded-2xl p-5 space-y-4 animate-scale-pop">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-amber-400 font-bold">لحظة حاسمة · الدقيقة {match.activeMoment.minute}&apos;</span>
                </div>
                <h3 className="font-display text-xl font-bold text-white">{match.activeMoment.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{match.activeMoment.context}</p>
                <div className="space-y-2.5 pt-1">
                  {match.activeMoment.choices.map((ch) => (
                    <button
                      key={ch.id}
                      onClick={() => handleChoice(ch)}
                      className="w-full p-3.5 rounded-xl bg-[#0B0F14] border border-white/[0.12] hover:border-emerald-400 hover:bg-emerald-500/10 text-right transition-all cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-white">
                          {ch.label}
                          {(ch.isTargetShot || ch.kind === 'shoot') && (
                            <span className="text-[11px] text-amber-400 mr-2">(تسديد مباشر)</span>
                          )}
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-emerald-400 shrink-0">
                          {ch.successChance}%
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        {ch.description} · مخاطرة: {ch.risk}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {match.status === 'finished' && (
              <div className="bg-[#131A22] border border-emerald-500/40 rounded-2xl p-6 space-y-4 animate-scale-pop">
                <div className="flex items-center gap-2 text-emerald-400 text-sm font-bold">
                  <Trophy className="w-4 h-4" />
                  صافرة النهاية
                </div>
                <div className="grid grid-cols-3 gap-3 text-center py-3 bg-[#0B0F14] rounded-xl border border-white/[0.06]">
                  <div>
                    <div className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">{match.playerRating.toFixed(1)}</div>
                    <div className="text-[11px] text-slate-400">التقييم</div>
                  </div>
                  <div>
                    <div className="font-mono text-2xl font-bold text-white tabular-nums">{match.playerGoals}</div>
                    <div className="text-[11px] text-slate-400">أهدافك</div>
                  </div>
                  <div>
                    <div className="font-mono text-2xl font-bold text-white tabular-nums">{match.playerAssists}</div>
                    <div className="text-[11px] text-slate-400">صناعاتك</div>
                  </div>
                </div>
                {match.playerRating >= 8.2 && (
                  <div className="text-xs text-[#D4AF37] font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    رجل المباراة! ستحصل على نقطة مهارة إضافية.
                  </div>
                )}
                <button
                  onClick={() => {
                    stopCrowdAmbience();
                    onFinishMatch(match);
                  }}
                  className="w-full py-3 rounded-lg bg-emerald-500 text-slate-950 font-bold text-sm hover:bg-emerald-400 transition-colors cursor-pointer"
                >
                  حفظ النتيجة والمتابعة للأسبوع التالي
                </button>
              </div>
            )}

            {/* Commentary Log */}
            <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-300">التعليق المباشر</span>
                {match.status === 'intro' && (
                  <button
                    onClick={() => {
                      stopCrowdAmbience();
                      onBackToDashboard();
                    }}
                    className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowRight className="w-3 h-3" />
                    رجوع
                  </button>
                )}
              </div>
              <div className="space-y-2.5 max-h-60 overflow-y-auto pl-1">
                {match.logs.map((l, i) => (
                  <div key={i} className="text-xs leading-relaxed flex gap-2.5 border-b border-white/[0.04] pb-2 last:border-0">
                    <span className="font-mono tabular-nums text-slate-500 shrink-0 w-7">{l.minute}&apos;</span>
                    <span
                      className={
                        l.type === 'goal' || l.type === 'assist' || l.type === 'motm'
                          ? 'text-emerald-400 font-semibold'
                          : l.type === 'opp_goal'
                          ? 'text-rose-400'
                          : l.type === 'card_yellow'
                          ? 'text-amber-300'
                          : 'text-slate-300'
                      }
                    >
                      {l.text}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
