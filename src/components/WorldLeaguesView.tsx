import { useMemo, useState } from 'react';
import { Search, Heart, Check } from 'lucide-react';
import { CLUBS, CLUB_MAP, LEAGUES, LEAGUE_MAP } from '../data/worldData';
import { CareerState } from '../types/game';
import { sortStandings } from '../utils/engine';
import { ClubCrest } from './ClubCrest';

interface WorldLeaguesViewProps {
  state: CareerState;
  onToggleTargetClub: (clubId: string) => void;
}

export function WorldLeaguesView({ state, onToggleTargetClub }: WorldLeaguesViewProps) {
  const playerClub = CLUB_MAP[state.player.contract.clubId];
  const [selectedLeagueId, setSelectedLeagueId] = useState(playerClub.leagueId);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'scorers'>('table');

  const league = LEAGUE_MAP[selectedLeagueId] || LEAGUES[0];
  const sortedTable = useMemo(
    () => sortStandings(state.standings[selectedLeagueId] || []),
    [state.standings, selectedLeagueId]
  );

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return CLUBS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        c.shortCode.toLowerCase().includes(q)
    );
  }, [search]);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">كل دوريات وأندية العالم</h1>
          <p className="text-sm text-slate-400 mt-1">
            {LEAGUES.length} دورياً عالمياً · {CLUBS.length} نادياً. تصفّح الترتيب وأبدِ رغبتك بالانضمام لأي نادٍ تحلم به!
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث عن أي فريق في العالم..."
            className="w-full pr-10 pl-3 py-2.5 rounded-lg bg-[#131A22] border border-white/[0.12] text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Search Results Mode */}
      {search.trim() ? (
        <div className="space-y-3">
          <div className="text-xs text-slate-400">نتائج البحث ({searchResults.length})</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {searchResults.map((c) => {
              const isMine = c.id === playerClub.id;
              const isTarget = state.player.targetClubIds.includes(c.id);
              return (
                <div key={c.id} className="bg-[#131A22] border border-white/[0.08] rounded-xl p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <ClubCrest colors={c.colors} shortCode={c.shortCode} pattern={c.crestPattern} size={36} />
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-white truncate">{c.name}</div>
                      <div className="text-xs text-slate-400 truncate">
                        {c.country} · OVR <span className="font-mono">{c.rating}</span> · €{c.budget}M
                      </div>
                    </div>
                  </div>
                  {!isMine && (
                    <button
                      onClick={() => onToggleTargetClub(c.id)}
                      className={`p-2 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                        isTarget
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                          : 'bg-white/[0.04] border-white/[0.1] text-slate-400 hover:text-white'
                      }`}
                      title={isTarget ? 'إلغاء الاهتمام' : 'أبدِ رغبتك بالانضمام'}
                    >
                      {isTarget ? <Check className="w-4 h-4" /> : <Heart className="w-4 h-4" />}
                    </button>
                  )}
                </div>
              );
            })}
            {searchResults.length === 0 && (
              <div className="col-span-full py-10 text-center text-sm text-slate-400">لا توجد نتائج مطابقة.</div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* League Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {LEAGUES.map((lg) => {
              const active = lg.id === selectedLeagueId;
              return (
                <button
                  key={lg.id}
                  onClick={() => setSelectedLeagueId(lg.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-500 text-slate-950 font-bold'
                      : 'bg-[#131A22] border border-white/[0.08] text-slate-300 hover:bg-white/[0.06]'
                  }`}
                >
                  {lg.country}
                </button>
              );
            })}
          </div>

          {/* League Header + Toggle */}
          <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-white">{league.name}</h2>
              <div className="text-xs text-slate-400 mt-1">
                {league.continentalCup} · السمعة العالمية <span className="font-mono text-white">{league.reputation}</span> · جائزة البطل <span className="font-mono text-emerald-400">€{league.prizeMoney}M</span>
              </div>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#0B0F14] rounded-lg shrink-0 self-start">
              <button
                onClick={() => setViewMode('table')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  viewMode === 'table' ? 'bg-[#1A232E] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                جدول الترتيب
              </button>
              <button
                onClick={() => setViewMode('scorers')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  viewMode === 'scorers' ? 'bg-[#1A232E] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                الهدافون
              </button>
            </div>
          </div>

          {viewMode === 'table' ? (
            <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead className="text-xs text-slate-400 border-b border-white/[0.08] bg-[#0F151C]">
                  <tr>
                    <th className="py-3 px-4 font-medium w-10">#</th>
                    <th className="py-3 px-4 font-medium">النادي</th>
                    <th className="py-3 px-3 font-medium text-center">تقييم</th>
                    <th className="py-3 px-3 font-medium text-center">لعب</th>
                    <th className="py-3 px-3 font-medium text-center">ف</th>
                    <th className="py-3 px-3 font-medium text-center">ت</th>
                    <th className="py-3 px-3 font-medium text-center">خ</th>
                    <th className="py-3 px-3 font-medium text-center">فارق</th>
                    <th className="py-3 px-4 font-medium text-center">نقاط</th>
                    <th className="py-3 px-4 font-medium text-left">هدف انتقال</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {sortedTable.map((row, i) => {
                    const c = CLUB_MAP[row.clubId];
                    if (!c) return null;
                    const isMine = c.id === playerClub.id;
                    const isTarget = state.player.targetClubIds.includes(c.id);
                    const gd = row.gf - row.ga;
                    return (
                      <tr key={row.clubId} className={`hover:bg-white/[0.03] transition-colors ${isMine ? 'bg-emerald-500/10' : ''}`}>
                        <td className="py-3 px-4 font-mono tabular-nums text-slate-400">{i + 1}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <ClubCrest colors={c.colors} shortCode={c.shortCode} pattern={c.crestPattern} size={26} />
                            <div>
                              <div className={`font-semibold ${isMine ? 'text-emerald-400' : 'text-white'}`}>{c.name}</div>
                              <div className="text-[11px] text-slate-500">{c.city}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-300">{c.rating}</td>
                        <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-300">{row.played}</td>
                        <td className="py-3 px-3 text-center font-mono tabular-nums text-emerald-400">{row.won}</td>
                        <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-400">{row.drawn}</td>
                        <td className="py-3 px-3 text-center font-mono tabular-nums text-rose-400">{row.lost}</td>
                        <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-300">
                          {gd > 0 ? `+${gd}` : gd}
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-bold tabular-nums text-white">{row.points}</td>
                        <td className="py-3 px-4 text-left">
                          {isMine ? (
                            <span className="text-xs text-emerald-400">ناديك</span>
                          ) : (
                            <button
                              onClick={() => onToggleTargetClub(c.id)}
                              className={`text-xs px-3 py-1.5 rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                                isTarget
                                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                                  : 'bg-white/[0.04] border-white/[0.1] text-slate-300 hover:border-white/[0.25]'
                              }`}
                            >
                              {isTarget ? 'مُستهدف ✓' : 'أبدِ رغبتك'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl divide-y divide-white/[0.06]">
              {state.topScorers.map((sc, i) => {
                const scClub = CLUB_MAP[sc.clubId];
                return (
                  <div key={sc.name} className={`p-4 flex items-center justify-between gap-4 ${sc.isPlayer ? 'bg-emerald-500/10' : ''}`}>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm text-slate-500 w-5 tabular-nums">{i + 1}</span>
                      {scClub && <ClubCrest colors={scClub.colors} shortCode={scClub.shortCode} pattern={scClub.crestPattern} size={26} />}
                      <div>
                        <div className={`text-sm font-semibold ${sc.isPlayer ? 'text-emerald-400' : 'text-white'}`}>{sc.name}</div>
                        <div className="text-xs text-slate-400">{scClub?.name}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-6 font-mono text-sm tabular-nums">
                      <div>
                        <span className="text-white font-bold">{sc.goals}</span>
                        <span className="text-xs text-slate-500 mr-1">هدف</span>
                      </div>
                      <div>
                        <span className="text-slate-300">{sc.assists}</span>
                        <span className="text-xs text-slate-500 mr-1">أسيست</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
