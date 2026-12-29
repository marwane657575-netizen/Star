import { Check, Briefcase, Home, Car, Users, Sparkles } from 'lucide-react';
import { LIFESTYLE_ITEMS, SPONSORSHIP_DEALS } from '../data/gameContent';
import { CareerState } from '../types/game';
import { getPlayerBonuses } from '../utils/engine';
import { formatFollowers, formatMoney } from '../utils/storage';

interface LifestyleViewProps {
  state: CareerState;
  onSignSponsor: (sponsorId: string) => void;
  onBuyItem: (itemId: string) => void;
}

export function LifestyleView({ state, onSignSponsor, onBuyItem }: LifestyleViewProps) {
  const { player } = state;
  const bonuses = getPlayerBonuses(player);
  const netWeekly = player.contract.weeklyWage + bonuses.sponsorIncome + bonuses.weeklyPassive - bonuses.weeklyUpkeep;

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">الرعايات، الاستثمارات وأسلوب الحياة</h1>
        <p className="text-sm text-slate-400 mt-1">حوّل شهرتك داخل الملعب إلى إمبراطورية مالية وطاقم احترافي يدعم مسيرتك.</p>
      </div>

      {/* Cashflow Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#131A22] border border-white/[0.08] rounded-xl p-4">
          <div className="text-xs text-slate-400">الرصيد المتاح</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-[#D4AF37] mt-1">{formatMoney(player.cash)}</div>
        </div>
        <div className="bg-[#131A22] border border-white/[0.08] rounded-xl p-4">
          <div className="text-xs text-slate-400">صافي الدخل الأسبوعي</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-emerald-400 mt-1">{formatMoney(netWeekly)}</div>
        </div>
        <div className="bg-[#131A22] border border-white/[0.08] rounded-xl p-4">
          <div className="text-xs text-slate-400">دخل الرعايات</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-white mt-1">{formatMoney(bonuses.sponsorIncome)}</div>
        </div>
        <div className="bg-[#131A22] border border-white/[0.08] rounded-xl p-4">
          <div className="text-xs text-slate-400">حماية الإصابة</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-sky-400 mt-1">-{bonuses.injuryShield}%</div>
        </div>
      </div>

      {/* Sponsorships */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-emerald-400" />
          عقود الرعاية والإعلانات
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SPONSORSHIP_DEALS.map((sp) => {
            const signed = player.activeSponsorIds.includes(sp.id);
            const eligible = player.followers >= sp.minFollowers && player.reputation >= sp.minReputation;
            return (
              <div
                key={sp.id}
                className={`bg-[#131A22] border rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                  signed ? 'border-emerald-500/60' : 'border-white/[0.08]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                    <span>{sp.category}</span>
                    <span className="font-mono text-emerald-400">{formatMoney(sp.weeklyPay)}/أسبوع</span>
                  </div>
                  <div className="font-display text-lg font-bold text-white">{sp.brand}</div>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{sp.description}</p>
                  <div className="text-[11px] text-slate-500 mt-2">
                    مكافأة توقيع: <span className="font-mono text-slate-300">{formatMoney(sp.signingBonus)}</span> · يتطلب{' '}
                    <span className="font-mono text-slate-300">{formatFollowers(sp.minFollowers)}</span> متابع
                  </div>
                </div>
                {signed ? (
                  <div className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
                    <Check className="w-4 h-4" />
                    عقد نشط
                  </div>
                ) : (
                  <button
                    disabled={!eligible}
                    onClick={() => onSignSponsor(sp.id)}
                    className={`w-full py-2 rounded-lg text-xs font-bold transition-colors ${
                      eligible
                        ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 cursor-pointer'
                        : 'bg-white/[0.05] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {eligible ? 'توقيع العقد' : 'غير مؤهل بعد'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Staff, Cars, Homes, Investments */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold text-white">الطاقم الخاص والاستثمارات</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {LIFESTYLE_ITEMS.map((item) => {
            const owned = player.ownedItems.includes(item.id);
            const canBuy = !owned && player.cash >= item.cost;
            const Icon =
              item.category === 'home'
                ? Home
                : item.category === 'car'
                ? Car
                : item.category === 'staff'
                ? Users
                : Sparkles;
            return (
              <div
                key={item.id}
                className={`bg-[#131A22] border rounded-2xl p-4 flex flex-col justify-between gap-4 ${
                  owned ? 'border-emerald-500/60' : 'border-white/[0.08]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Icon className="w-4 h-4 text-emerald-400" />
                    <span className="font-mono text-xs text-[#D4AF37] font-bold">{formatMoney(item.cost)}</span>
                  </div>
                  <div className="font-semibold text-sm text-white">{item.name}</div>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{item.description}</p>
                  <div className="text-xs text-emerald-400 mt-2 font-medium">{item.effectLabel}</div>
                </div>
                {owned ? (
                  <div className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                    <Check className="w-4 h-4" />
                    مملوك
                  </div>
                ) : (
                  <button
                    disabled={!canBuy}
                    onClick={() => onBuyItem(item.id)}
                    className={`w-full py-2 rounded-lg text-xs font-bold transition-colors ${
                      canBuy
                        ? 'bg-[#D4AF37] text-slate-950 hover:bg-amber-300 cursor-pointer'
                        : 'bg-white/[0.05] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    شراء / تفعيل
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
