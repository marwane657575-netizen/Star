import { Trophy, Award, Flag } from 'lucide-react';
import { BALLON_DOR_URL } from '../data/worldData';
import { CareerState } from '../types/game';
import { calculateLegacyScore } from '../utils/engine';
import { formatMoney } from '../utils/storage';

interface TrophiesViewProps {
  state: CareerState;
  onRetire: () => void;
}

export function TrophiesView({ state, onRetire }: TrophiesViewProps) {
  const { player } = state;
  const legacyScore = calculateLegacyScore(state);
  const myBdRank = state.ballonDorRanking.findIndex((c) => c.isPlayer) + 1;

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Hero Ballon d'Or Spotlight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-white/[0.1] bg-[#131A22] min-h-[260px]">
          <img
            src={BALLON_DOR_URL}
            alt="الكرة الذهبية"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F14]/95 via-[#0B0F14]/40 to-transparent" />
          <div className="absolute bottom-0 inset-x-0 p-6">
            <div className="text-xs text-[#D4AF37] font-semibold">سباق الكرة الذهبية</div>
            <div className="font-display text-2xl font-bold text-white mt-0.5">
              ترتيبك الحالي: #{myBdRank || '—'}
            </div>
            <div className="text-xs text-slate-300 mt-1">
              الألقاب المحققة: <strong className="font-mono">{player.trophies.length}</strong> · نقاط الأسطورة:{' '}
              <strong className="font-mono text-emerald-400">{legacyScore}</strong>
            </div>
          </div>
        </div>

        {/* Ballon d'Or Ranking */}
        <div className="lg:col-span-7 bg-[#131A22] border border-white/[0.08] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-[#D4AF37]" />
              ترتيب المرشحين للكرة الذهبية
            </h2>
            <span className="text-xs text-slate-500">موسم {state.seasonYear}</span>
          </div>
          <div className="divide-y divide-white/[0.06] text-xs">
            {state.ballonDorRanking.slice(0, 7).map((cand, i) => (
              <div
                key={cand.id}
                className={`py-2.5 flex items-center justify-between gap-3 ${cand.isPlayer ? 'text-emerald-400 font-semibold' : 'text-slate-300'}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`font-mono w-5 tabular-nums ${i === 0 ? 'text-[#D4AF37] font-bold' : 'text-slate-500'}`}>
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm">{cand.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">{cand.clubName} · {cand.nationName}</div>
                  </div>
                </div>
                <div className="flex items-center gap-4 font-mono tabular-nums shrink-0">
                  <span>{cand.goals} هدف</span>
                  <span>{cand.assists} أسيست</span>
                  <span className="text-white font-bold">{cand.score} ن</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Trophy Cabinet */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
          <Trophy className="w-5 h-5 text-[#D4AF37]" />
          خزانة الألقاب ({player.trophies.length})
        </h2>
        {player.trophies.length === 0 ? (
          <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl p-8 text-center text-sm text-slate-400">
            خزانة ألقابك بانتظار أول بطولة! نافس على الدوري أو الكأس أو دوري الأبطال أو الكرة الذهبية.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {player.trophies.map((tr) => (
              <div key={tr.id} className="bg-[#131A22] border border-[#D4AF37]/35 rounded-2xl p-4 flex items-start gap-3">
                <Trophy className="w-6 h-6 text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-sm text-white">{tr.name}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{tr.clubName}</div>
                  <div className="font-mono text-[11px] text-[#D4AF37] mt-1">{tr.season}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Season-by-Season History */}
      <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-white/[0.07] text-sm font-semibold text-white">سجل المواسم السابقة</div>
        {state.history.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">سيظهر تاريخك الاحترافي هنا بعد إنهاء أول موسم.</div>
        ) : (
          <table className="w-full text-xs text-right">
            <thead className="text-slate-400 border-b border-white/[0.06] bg-[#0F151C]">
              <tr>
                <th className="py-2.5 px-4">الموسم</th>
                <th className="py-2.5 px-4">النادي</th>
                <th className="py-2.5 px-3 text-center">مباريات</th>
                <th className="py-2.5 px-3 text-center">أهداف</th>
                <th className="py-2.5 px-3 text-center">أسيست</th>
                <th className="py-2.5 px-3 text-center">التقييم</th>
                <th className="py-2.5 px-4 text-left">القيمة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {state.history.map((h) => (
                <tr key={h.seasonYear}>
                  <td className="py-3 px-4 font-mono text-white">{h.seasonYear}</td>
                  <td className="py-3 px-4 text-slate-200">{h.clubName}</td>
                  <td className="py-3 px-3 text-center font-mono tabular-nums">{h.appearances}</td>
                  <td className="py-3 px-3 text-center font-mono tabular-nums text-emerald-400 font-bold">{h.goals}</td>
                  <td className="py-3 px-3 text-center font-mono tabular-nums">{h.assists}</td>
                  <td className="py-3 px-3 text-center font-mono tabular-nums text-white">{h.avgRating.toFixed(2)}</td>
                  <td className="py-3 px-4 text-left font-mono tabular-nums text-[#D4AF37]">{formatMoney(h.marketValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Retirement Hall of Fame CTA */}
      <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="font-semibold text-sm text-white">تعليق الحذاء والاعتزال</div>
          <p className="text-xs text-slate-400 mt-0.5">يمكنك الاعتزال في أي وقت لتسجيل اسمك في قاعة الأساطير مع إحصائيات مسيرتك الكاملة.</p>
        </div>
        <button
          onClick={onRetire}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-semibold hover:bg-rose-500/25 cursor-pointer shrink-0"
        >
          <Flag className="w-4 h-4" />
          اعتزال المسيرة
        </button>
      </div>
    </div>
  );
}
