import { Dumbbell, Heart, Target, Zap, Compass, Flame, Shield, Hand, Check } from 'lucide-react';
import { PLAYER_TRAITS, TRAINING_PROGRAMS } from '../data/gameContent';
import { CareerState, TrainingProgram } from '../types/game';
import { calculateOVR, getPlayerBonuses } from '../utils/engine';

interface TrainingViewProps {
  state: CareerState;
  onRunTraining: (program: TrainingProgram) => void;
  onUnlockTrait: (traitId: string) => void;
}

const ATTR_AR: Record<string, string> = {
  pace: 'السرعة',
  shooting: 'التسديد',
  passing: 'التمرير',
  dribbling: 'المراوغة',
  defending: 'الدفاع',
  physical: 'البدني',
  keeping: 'الحراسة',
};

function ProgramIcon({ k }: { k: string }) {
  const cls = 'w-5 h-5 text-emerald-400';
  switch (k) {
    case 'target': return <Target className={cls} />;
    case 'zap': return <Zap className={cls} />;
    case 'compass': return <Compass className={cls} />;
    case 'flame': return <Flame className={cls} />;
    case 'shield': return <Shield className={cls} />;
    case 'hand': return <Hand className={cls} />;
    case 'heart': return <Heart className="w-5 h-5 text-rose-400" />;
    default: return <Dumbbell className={cls} />;
  }
}

export function TrainingView({ state, onRunTraining, onUnlockTrait }: TrainingViewProps) {
  const { player } = state;
  const ovr = calculateOVR(player.attributes, player.position);
  const bonuses = getPlayerBonuses(player);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">التدريب وتطوير المهارات</h1>
          <p className="text-sm text-slate-400 mt-1">
            يمكنك اختيار حصة تدريبية واحدة كل أسبوع. راقب طاقتك لتجنب الإصابات العضلية!
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-300 bg-[#131A22] border border-white/[0.08] px-4 py-2.5 rounded-xl">
          <span>التقييم: <strong className="font-mono text-emerald-400 tabular-nums">{ovr}</strong> / {player.potential}</span>
          <span aria-hidden="true">·</span>
          <span>الطاقة: <strong className="font-mono text-white tabular-nums">{player.stamina}%</strong></span>
          <span aria-hidden="true">·</span>
          <span>نقاط المهارة: <strong className="font-mono text-[#D4AF37] tabular-nums">{player.skillPoints}</strong></span>
        </div>
      </div>

      {/* Attributes Overview */}
      <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl p-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
        {Object.entries(player.attributes).map(([key, val]) => (
          <div key={key} className="text-center">
            <div className="text-xs text-slate-400">{ATTR_AR[key]}</div>
            <div className="font-mono text-2xl font-bold tabular-nums text-white mt-1">{val}</div>
            <div className="h-1 bg-white/[0.08] rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, val)}%` }} />
            </div>
          </div>
        ))}
      </div>

      {/* Weekly Drills */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">الحصة التدريبية الأسبوعية</h2>
          {player.weeklyTrainingUsed && (
            <span className="text-xs text-emerald-400">تم إكمال تدريب هذا الأسبوع ✓</span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {TRAINING_PROGRAMS.map((prog) => {
            const disabled = player.weeklyTrainingUsed || player.injuryWeeks > 0;
            const realRisk = Math.round(prog.injuryRiskPct * (1 - bonuses.injuryShield / 100));
            return (
              <div key={prog.id} className="bg-[#131A22] border border-white/[0.08] rounded-2xl p-4 flex flex-col justify-between gap-4">
                <div>
                  <div className="mb-3"><ProgramIcon k={prog.iconKey} /></div>
                  <div className="font-semibold text-sm text-white">{prog.name}</div>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{prog.description}</p>
                </div>
                <div className="space-y-2.5">
                  <div className="text-[11px] text-slate-400 flex items-center justify-between">
                    <span>
                      {prog.staminaCost < 0
                        ? `طاقة +${Math.abs(prog.staminaCost)}%`
                        : `طاقة -${prog.staminaCost}%`}
                    </span>
                    {realRisk > 0 && <span className="text-amber-400">خطر إصابة {realRisk}%</span>}
                  </div>
                  <button
                    disabled={disabled}
                    onClick={() => onRunTraining(prog)}
                    className={`w-full py-2 rounded-lg text-xs font-bold transition-colors ${
                      disabled
                        ? 'bg-white/[0.05] text-slate-500 cursor-not-allowed'
                        : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 cursor-pointer'
                    }`}
                  >
                    {prog.id === 'recovery' ? 'بدء الاستشفاء' : 'بدء التمرين'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Playstyles / Traits */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">السمات الخاصة (Playstyles)</h2>
          <span className="text-xs text-slate-400">تزيد فرص نجاحك في اللحظات الحاسمة داخل المباريات</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PLAYER_TRAITS.map((tr) => {
            const owned = player.traits.includes(tr.id);
            const canBuy = !owned && player.skillPoints >= tr.costPoints;
            return (
              <div
                key={tr.id}
                className={`bg-[#131A22] border rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                  owned ? 'border-emerald-500/60 bg-emerald-500/[0.04]' : 'border-white/[0.08]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-white">{tr.name}</span>
                    <span className="text-xs font-mono text-emerald-400">+{tr.bonusAmount} {ATTR_AR[tr.bonusStat]}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{tr.description}</p>
                </div>
                {owned ? (
                  <div className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                    <Check className="w-4 h-4" />
                    مفعّلة
                  </div>
                ) : (
                  <button
                    disabled={!canBuy}
                    onClick={() => onUnlockTrait(tr.id)}
                    className={`w-full py-2 rounded-lg text-xs font-bold transition-colors ${
                      canBuy
                        ? 'bg-[#D4AF37] text-slate-950 hover:bg-amber-300 cursor-pointer'
                        : 'bg-white/[0.05] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    فتح مقابل {tr.costPoints} نقاط مهارة
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
