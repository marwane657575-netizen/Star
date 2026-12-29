import { Award, ShieldCheck, Globe } from 'lucide-react';
import { NATION_MAP } from '../data/worldData';
import { CareerState } from '../types/game';
import { calculateOVR } from '../utils/engine';

interface NationalTeamViewProps {
  state: CareerState;
}

export function NationalTeamView({ state }: NationalTeamViewProps) {
  const { player } = state;
  const nation = NATION_MAP[player.nationId];
  const ovr = calculateOVR(player.attributes, player.position);
  const nationalFixtures = state.fixtures.filter((f) => f.competition === 'national');

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          {/* Procedural Flag Shield */}
          <div className="w-16 h-20 rounded-xl overflow-hidden border border-white/[0.2] flex shrink-0">
            <div className="flex-1" style={{ backgroundColor: nation.flagColors[0] }} />
            <div className="flex-1" style={{ backgroundColor: nation.flagColors[1] }} />
            <div className="flex-1" style={{ backgroundColor: nation.flagColors[2] }} />
          </div>
          <div>
            <div className="text-xs text-emerald-400 font-semibold">المنتخب الوطني</div>
            <h1 className="font-display text-3xl font-bold text-white mt-0.5">منتخب {nation.name}</h1>
            <div className="text-xs text-slate-400 mt-1">
              البطولة القارية: {nation.tournamentName} · قوة المنتخب <span className="font-mono text-white">{nation.strength}</span>
            </div>
          </div>
        </div>

        <div className="text-right sm:text-left">
          <div className="text-xs text-slate-400">وضعك في القائمة الدولية</div>
          <div className="text-sm font-bold mt-1 flex items-center gap-1.5 text-emerald-400">
            <ShieldCheck className="w-4 h-4" />
            {player.isNationalCaptain
              ? 'قائد المنتخب (الكابتن)'
              : player.nationalCallup || ovr >= 72
              ? 'مستدعى رسمياً للمنتخب'
              : 'قيد المراقبة (يتطلب تقييم 72+)'}
          </div>
        </div>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#131A22] border border-white/[0.08] rounded-xl p-4">
          <div className="text-xs text-slate-400">المشاركات الدولية</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-white mt-1">{player.careerStats.internationalCaps}</div>
        </div>
        <div className="bg-[#131A22] border border-white/[0.08] rounded-xl p-4">
          <div className="text-xs text-slate-400">الأهداف الدولية</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-emerald-400 mt-1">{player.careerStats.internationalGoals}</div>
        </div>
        <div className="bg-[#131A22] border border-white/[0.08] rounded-xl p-4">
          <div className="text-xs text-slate-400">البطولة القادمة</div>
          <div className="text-base font-bold text-white mt-1.5 truncate">{nation.tournamentName}</div>
        </div>
        <div className="bg-[#131A22] border border-white/[0.08] rounded-xl p-4">
          <div className="text-xs text-slate-400">ألقاب مع المنتخب</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-[#D4AF37] mt-1">
            {player.trophies.filter((t) => t.type === 'world').length}
          </div>
        </div>
      </div>

      {/* Schedule */}
      <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.07] text-sm font-semibold text-white flex items-center gap-2">
          <Globe className="w-4 h-4 text-emerald-400" />
          مواعيد المباريات الدولية هذا الموسم
        </div>
        <div className="divide-y divide-white/[0.06]">
          {nationalFixtures.map((fx) => (
            <div key={fx.id} className="px-5 py-3.5 flex items-center justify-between gap-4 text-sm">
              <div>
                <div className="text-white font-medium">{fx.competitionName}</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  الأسبوع {fx.week} · ضد {fx.opponentNameOverride}
                </div>
              </div>
              <div className="font-mono text-sm tabular-nums">
                {fx.played ? (
                  <span className="text-emerald-400 font-bold">
                    {fx.homeScore} - {fx.awayScore}
                  </span>
                ) : (
                  <span className="text-slate-500 text-xs">قادمة</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl p-5 flex items-start gap-3">
        <Award className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
        <p className="text-xs text-slate-300 leading-relaxed">
          الفوز بلقب {nation.tournamentName} يمنحك قفزة هائلة في المتابعين (+450K متابع)، ويرفع فرصك بشكل كبير في التتويج بجائزة الكرة الذهبية في نهاية الموسم!
        </p>
      </div>
    </div>
  );
}
