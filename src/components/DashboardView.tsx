import { Play, FastForward, Calendar, Target, TrendingUp, Users, ArrowLeftRight, Share2, Dumbbell } from 'lucide-react';
import { POSITION_LABELS } from '../data/gameContent';
import { CLUB_MAP, LEAGUE_MAP, NATION_MAP } from '../data/worldData';
import { CareerState, CareerTab, Fixture } from '../types/game';
import { calculateMarketValue, calculateOVR, sortStandings } from '../utils/engine';
import { formatFollowers, formatMoney } from '../utils/storage';
import { ClubCrest } from './ClubCrest';

interface DashboardViewProps {
  state: CareerState;
  nextFixture: Fixture | null;
  onPlayMatch: (fixture: Fixture) => void;
  onQuickSim: (fixture: Fixture) => void;
  onAdvanceInjury: () => void;
  onNavigate: (tab: CareerTab) => void;
  onOpenPress: () => void;
}

export function DashboardView({
  state,
  nextFixture,
  onPlayMatch,
  onQuickSim,
  onAdvanceInjury,
  onNavigate,
  onOpenPress,
}: DashboardViewProps) {
  const { player } = state;
  const club = CLUB_MAP[player.contract.clubId];
  const league = LEAGUE_MAP[club.leagueId];
  const nation = NATION_MAP[player.nationId];
  const ovr = calculateOVR(player.attributes, player.position);
  const marketVal = calculateMarketValue(player);
  const avgRating = player.seasonStats.appearances > 0 ? player.seasonStats.ratingsSum / player.seasonStats.appearances : 0;

  const sortedTable = sortStandings(state.standings[club.leagueId] || []);
  const myRank = sortedTable.findIndex((r) => r.clubId === club.id) + 1;

  const oppClub = nextFixture
    ? nextFixture.homeClubId === club.id
      ? CLUB_MAP[nextFixture.awayClubId]
      : CLUB_MAP[nextFixture.homeClubId]
    : null;
  const oppName = nextFixture
    ? nextFixture.opponentNameOverride || oppClub?.name || 'المنافس'
    : '';
  const oppShort = nextFixture?.competition === 'national' ? 'INT' : oppClub?.shortCode || 'OPP';
  const oppColors: [string, string] = oppClub?.colors || ['#334155', '#94A3B8'];
  const oppCrest = oppClub?.crestPattern || 'solid';

  const attrItems =
    player.position === 'GK'
      ? [
          { label: 'الحراسة', val: player.attributes.keeping },
          { label: 'القوة', val: player.attributes.physical },
          { label: 'التمرير', val: player.attributes.passing },
          { label: 'السرعة', val: player.attributes.pace },
        ]
      : [
          { label: 'السرعة', val: player.attributes.pace },
          { label: 'التسديد', val: player.attributes.shooting },
          { label: 'التمرير', val: player.attributes.passing },
          { label: 'المراوغة', val: player.attributes.dribbling },
          { label: 'الدفاع', val: player.attributes.defending },
          { label: 'البدني', val: player.attributes.physical },
        ];

  const pendingOffers = state.offers.filter((o) => o.status === 'pending').length;

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Press Conference Alert Strip */}
      {state.pendingPressEvent && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-amber-400 font-semibold">{state.pendingPressEvent.source}</div>
            <div className="text-sm font-semibold text-white mt-0.5">{state.pendingPressEvent.title}</div>
          </div>
          <button
            onClick={onOpenPress}
            className="px-4 py-2 rounded-lg bg-amber-400 text-slate-950 text-xs font-bold hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            الرد على الصحافة
          </button>
        </div>
      )}

      {/* Hero Split: Next Match + Player Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Next Match Hero (7 cols) */}
        <div className="lg:col-span-7 bg-[#131A22] border border-white/[0.08] rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-5">
              <span>{nextFixture ? nextFixture.competitionName : 'نهاية الموسم'}</span>
              <span className="font-mono tabular-nums">
                الأسبوع {state.week} / {state.totalWeeksPerSeason}
              </span>
            </div>

            {player.injuryWeeks > 0 ? (
              <div className="py-6 space-y-4">
                <div className="text-rose-400 font-semibold text-sm">إصابة حالية · {player.injuryName}</div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  تحتاج للراحة لمدة {player.injuryWeeks} {player.injuryWeeks === 1 ? 'أسبوع' : 'أسابيع'}
                </h2>
                <p className="text-sm text-slate-400 max-w-md">
                  سيتابع الفريق مبارياته بينما تكمل برنامج التأهيل الطبي وتستعيد كامل لياقتك.
                </p>
                <button
                  onClick={onAdvanceInjury}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-amber-400 text-slate-950 font-bold text-sm hover:bg-amber-300 transition-colors cursor-pointer"
                >
                  <Calendar className="w-4 h-4" />
                  تقدم أسبوع (تأهيل طبي)
                </button>
              </div>
            ) : nextFixture ? (
              <>
                <div className="flex items-center justify-between gap-4 py-4">
                  {/* Player Club */}
                  <div className="flex flex-col items-center gap-2.5 flex-1 text-center">
                    <ClubCrest
                      colors={nextFixture.competition === 'national' ? [nation.flagColors[0], nation.flagColors[1]] : club.colors}
                      shortCode={nextFixture.competition === 'national' ? nation.code : club.shortCode}
                      pattern={nextFixture.competition === 'national' ? 'stripes' : club.crestPattern}
                      size={60}
                    />
                    <div className="font-display text-lg font-bold text-white leading-tight">
                      {nextFixture.competition === 'national' ? `منتخب ${nation.name}` : club.name}
                    </div>
                  </div>

                  <div className="flex flex-col items-center gap-1 shrink-0 px-3">
                    <span className="font-mono text-xs text-slate-500">ضد</span>
                    <span className="font-mono text-2xl font-bold text-slate-300">VS</span>
                  </div>

                  {/* Opponent */}
                  <div className="flex flex-col items-center gap-2.5 flex-1 text-center">
                    <ClubCrest colors={oppColors} shortCode={oppShort} pattern={oppCrest} size={60} />
                    <div className="font-display text-lg font-bold text-white leading-tight">{oppName}</div>
                  </div>
                </div>

                <div className="mt-4 pt-5 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-4">
                  <div className="text-xs text-slate-400 flex items-center gap-3">
                    <span>
                      الطاقة: <strong className="font-mono tabular-nums text-white">{player.stamina}%</strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      الفورمة: <strong className="font-mono tabular-nums text-emerald-400">{player.form}</strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      ثقة المدرب: <strong className="font-mono tabular-nums text-white">{player.managerTrust}%</strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      onClick={() => onQuickSim(nextFixture)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-white/[0.06] border border-white/[0.1] text-sm font-medium text-slate-200 hover:bg-white/[0.12] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <FastForward className="w-4 h-4" />
                      محاكاة سريعة
                    </button>
                    <button
                      onClick={() => onPlayMatch(nextFixture)}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-sm hover:bg-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      العب المباراة
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="py-8 text-center text-slate-400 text-sm">اكتملت جميع مباريات هذا الموسم.</div>
            )}
          </div>
        </div>

        {/* Player Broadcast Card (5 cols) */}
        <div className="lg:col-span-5 bg-[#131A22] border border-white/[0.08] rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex items-start gap-4">
            <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-900 border border-white/[0.12] shrink-0">
              <img
                src={player.avatarUrl}
                alt={player.name}
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover ${player.avatarClass}`}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-display text-xl font-bold text-white truncate">{player.name}</h2>
                  <div className="text-xs text-slate-400 mt-0.5 truncate">
                    {POSITION_LABELS[player.position]} · #{player.jerseyNumber} · {player.age} عاماً
                  </div>
                </div>
                <div className="text-center shrink-0">
                  <div className="font-mono text-3xl font-extrabold tabular-nums text-emerald-400 leading-none">{ovr}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{player.position}</div>
                </div>
              </div>
              <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-300">
                <ClubCrest colors={club.colors} shortCode={club.shortCode} pattern={club.crestPattern} size={18} />
                <span className="truncate">{club.name}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-slate-400">#{myRank || '-'}</span>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-x-4 gap-y-3 pt-4 border-t border-white/[0.07]">
            {attrItems.map((a) => (
              <div key={a.label}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-400">{a.label}</span>
                  <span className="font-mono font-bold tabular-nums text-white">{a.val}</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${Math.min(100, a.val)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-white/[0.07] flex items-center justify-between text-xs text-slate-400">
            <span>القيمة السوقية: <strong className="font-mono tabular-nums text-white">{formatMoney(marketVal)}</strong></span>
            <span>الراتب: <strong className="font-mono tabular-nums text-emerald-400">{formatMoney(player.contract.weeklyWage)}/أسبوع</strong></span>
          </div>
        </div>
      </div>

      {/* 4-Column Season KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#131A22] border border-white/[0.08] rounded-xl p-4">
          <div className="text-xs text-slate-400">الأهداف / الصناعة (الموسم)</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-white mt-1.5">
            {player.seasonStats.goals} <span className="text-slate-500 text-lg">/</span> {player.seasonStats.assists}
          </div>
          <div className="text-xs text-slate-500 mt-1">{player.seasonStats.appearances} مباراة</div>
        </div>

        <div className="bg-[#131A22] border border-white/[0.08] rounded-xl p-4">
          <div className="text-xs text-slate-400">متوسط التقييم</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-emerald-400 mt-1.5">
            {avgRating > 0 ? avgRating.toFixed(2) : '—'}
          </div>
          <div className="text-xs text-slate-500 mt-1">{player.seasonStats.manOfTheMatch}× رجل المباراة</div>
        </div>

        <div className="bg-[#131A22] border border-white/[0.08] rounded-xl p-4">
          <div className="text-xs text-slate-400">المتابعون والشهرة</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-white mt-1.5">
            {formatFollowers(player.followers)}
          </div>
          <div className="text-xs text-slate-500 mt-1">محبة الجماهير {player.fanLove}%</div>
        </div>

        <div className="bg-[#131A22] border border-white/[0.08] rounded-xl p-4">
          <div className="text-xs text-slate-400">الرصيد البنكي</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-[#D4AF37] mt-1.5">
            {formatMoney(player.cash)}
          </div>
          <div className="text-xs text-slate-500 mt-1">عقد متبقٍ {player.contract.yearsRemaining} سنوات</div>
        </div>
      </div>

      {/* Bottom Grid: Objectives + Quick Actions + Top Standings + Social Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Season Objective & Shortcuts (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span className="inline-flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-emerald-400" />
                هدف الموسم
              </span>
              <span className={state.objective.completed ? 'text-emerald-400 font-semibold' : 'text-amber-400'}>
                {state.objective.completed ? 'مكتمل' : 'قيد التنفيذ'}
              </span>
            </div>
            <p className="text-sm font-medium text-white leading-relaxed">{state.objective.title}</p>
            <div className="mt-4 pt-3 border-t border-white/[0.07] flex items-center justify-between text-xs text-slate-400">
              <span>الدوري: {league.name}</span>
              <span className="font-mono tabular-nums text-white">نقاط المهارة: {player.skillPoints}</span>
            </div>
          </div>

          {/* Quick Jump Buttons */}
          <div className="grid grid-cols-3 gap-3">
            <button
              onClick={() => onNavigate('training')}
              className="bg-[#131A22] border border-white/[0.08] hover:border-emerald-500/50 rounded-xl p-3.5 flex flex-col items-center gap-2 transition-colors cursor-pointer"
            >
              <Dumbbell className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-medium text-white">
                {player.weeklyTrainingUsed ? 'المهارات' : 'تدريب أسبوعي'}
              </span>
            </button>
            <button
              onClick={() => onNavigate('transfers')}
              className="bg-[#131A22] border border-white/[0.08] hover:border-emerald-500/50 rounded-xl p-3.5 flex flex-col items-center gap-2 transition-colors cursor-pointer relative"
            >
              <ArrowLeftRight className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-medium text-white">
                العروض {pendingOffers > 0 ? `(${pendingOffers})` : ''}
              </span>
            </button>
            <button
              onClick={() => onNavigate('social')}
              className="bg-[#131A22] border border-white/[0.08] hover:border-emerald-500/50 rounded-xl p-3.5 flex flex-col items-center gap-2 transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-medium text-white">نبض الكرة</span>
            </button>
          </div>
        </div>

        {/* Standings Mini-Table (4 cols) */}
        <div className="lg:col-span-4 bg-[#131A22] border border-white/[0.08] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm font-semibold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              ترتيب {league.country}
            </div>
            <button onClick={() => onNavigate('leagues')} className="text-xs text-emerald-400 hover:underline cursor-pointer">
              الكل
            </button>
          </div>
          <div className="divide-y divide-white/[0.05] text-xs">
            {sortedTable.slice(0, 6).map((row, i) => {
              const rClub = CLUB_MAP[row.clubId];
              const isMe = row.clubId === club.id;
              return (
                <div
                  key={row.clubId}
                  className={`py-2.5 flex items-center justify-between gap-2 ${isMe ? 'text-emerald-400 font-semibold' : 'text-slate-300'}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono w-4 text-slate-500 tabular-nums">{i + 1}</span>
                    <ClubCrest colors={rClub.colors} shortCode={rClub.shortCode} pattern={rClub.crestPattern} size={18} />
                    <span className="truncate">{rClub.name}</span>
                  </div>
                  <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                    <span className="text-slate-500">{row.played}</span>
                    <span className="w-6 text-left text-white font-bold">{row.points}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Latest Social Buzz (3 cols) */}
        <div className="lg:col-span-3 bg-[#131A22] border border-white/[0.08] rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-400" />
                آخر الأخبار
              </span>
              <button onClick={() => onNavigate('social')} className="text-xs text-emerald-400 hover:underline cursor-pointer">
                فتح
              </button>
            </div>
            {state.socialPosts.slice(0, 2).map((post) => (
              <div key={post.id} className="pb-3 mb-3 border-b border-white/[0.06] last:border-0 last:mb-0 last:pb-0">
                <div className="text-xs font-semibold text-slate-200">{post.authorName}</div>
                <p className="text-xs text-slate-400 mt-1 line-clamp-3 leading-relaxed">{post.content}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
