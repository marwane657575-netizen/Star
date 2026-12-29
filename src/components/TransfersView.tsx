import { useState } from 'react';
import { Briefcase, Check, X, Handshake, Flag } from 'lucide-react';
import { AGENTS } from '../data/gameContent';
import { CLUB_MAP, LEAGUE_MAP } from '../data/worldData';
import { CareerState, TransferOffer } from '../types/game';
import { calculateMarketValue } from '../utils/engine';
import { formatMoney } from '../utils/storage';
import { ClubCrest } from './ClubCrest';

interface TransfersViewProps {
  state: CareerState;
  onAcceptOffer: (offer: TransferOffer) => void;
  onRejectOffer: (offerId: string) => void;
  onHireAgent: (agentId: string) => void;
  onRequestTransfer: () => void;
  onRemoveTarget: (clubId: string) => void;
}

const ROLE_LABELS: Record<string, string> = {
  star: 'نجم أساسي',
  regular: 'لاعب أساسي',
  rotation: 'تناوب',
  prospect: 'موهبة واعدة',
};

export function TransfersView({
  state,
  onAcceptOffer,
  onRejectOffer,
  onHireAgent,
  onRequestTransfer,
  onRemoveTarget,
}: TransfersViewProps) {
  const { player } = state;
  const currentClub = CLUB_MAP[player.contract.clubId];
  const marketValue = calculateMarketValue(player);
  const [negotiating, setNegotiating] = useState<TransferOffer | null>(null);
  const [desiredWage, setDesiredWage] = useState(0);
  const [desiredBonus, setDesiredBonus] = useState(0);
  const [desiredYears, setDesiredYears] = useState(3);
  const [negFeedback, setNegFeedback] = useState<string | null>(null);

  const pendingOffers = state.offers.filter((o) => o.status === 'pending');

  const openNegotiation = (offer: TransferOffer) => {
    setNegotiating(offer);
    setDesiredWage(offer.weeklyWage);
    setDesiredBonus(offer.goalBonus);
    setDesiredYears(offer.years);
    setNegFeedback(null);
  };

  const submitCounterOffer = () => {
    if (!negotiating) return;
    const wageStretch = (desiredWage - negotiating.weeklyWage) / Math.max(1, negotiating.weeklyWage);
    const bonusStretch = (desiredBonus - negotiating.goalBonus) / Math.max(1, negotiating.goalBonus);

    if (wageStretch <= 0.16 && bonusStretch <= 0.25) {
      const agreed: TransferOffer = {
        ...negotiating,
        weeklyWage: desiredWage,
        goalBonus: desiredBonus,
        years: desiredYears,
      };
      onAcceptOffer(agreed);
      setNegotiating(null);
    } else if (negotiating.patience > 40) {
      const trimmedWage = Math.round((negotiating.weeklyWage * 1.09) / 100) * 100;
      setNegotiating({
        ...negotiating,
        weeklyWage: trimmedWage,
        patience: negotiating.patience - 30,
      });
      setDesiredWage(trimmedWage);
      setNegFeedback(`النادي يرفض مطالبك المرتفعة ويعرض حلاً وسطاً: ${formatMoney(trimmedWage)} أسبوعياً.`);
    } else {
      onRejectOffer(negotiating.id);
      setNegotiating(null);
    }
  };

  const windowLabel =
    state.transferWindow === 'summer'
      ? 'الانتقالات الصيفية مفتوحة'
      : state.transferWindow === 'winter'
      ? 'الانتقالات الشتوية مفتوحة'
      : 'السوق مغلق (المفاوضات المبدئية متاحة)';

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header & Current Contract */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">سوق الانتقالات والعقود</h1>
          <p className="text-sm text-slate-400 mt-1">{windowLabel}</p>
        </div>
        {!player.hasRequestedTransfer && (
          <button
            onClick={onRequestTransfer}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-semibold hover:bg-amber-500/25 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Flag className="w-4 h-4" />
            تقديم طلب انتقال رسمي
          </button>
        )}
      </div>

      {/* Active Contract Bar */}
      <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl p-5 grid grid-cols-2 lg:grid-cols-5 gap-4 items-center">
        <div className="col-span-2 lg:col-span-2 flex items-center gap-3.5">
          <ClubCrest colors={currentClub.colors} shortCode={currentClub.shortCode} pattern={currentClub.crestPattern} size={44} />
          <div>
            <div className="text-xs text-slate-400">النادي الحالي · {ROLE_LABELS[player.contract.role]}</div>
            <div className="font-display text-lg font-bold text-white">{currentClub.name}</div>
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-400">القيمة السوقية</div>
          <div className="font-mono text-lg font-bold tabular-nums text-white">{formatMoney(marketValue)}</div>
        </div>
        <div>
          <div className="text-xs text-slate-400">الراتب الأسبوعي</div>
          <div className="font-mono text-lg font-bold tabular-nums text-emerald-400">{formatMoney(player.contract.weeklyWage)}</div>
        </div>
        <div>
          <div className="text-xs text-slate-400">الشرط الجزائي / المدة</div>
          <div className="font-mono text-sm font-bold tabular-nums text-slate-200">
            €{player.contract.releaseClause}M · {player.contract.yearsRemaining} سنوات
          </div>
        </div>
      </div>

      {/* Incoming Offers */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold text-white">العروض الواردة ({pendingOffers.length})</h2>
        {pendingOffers.length === 0 ? (
          <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl p-8 text-center">
            <p className="text-sm text-slate-300">لا توجد عروض رسمية في صندوقك الآن.</p>
            <p className="text-xs text-slate-500 mt-1">
              واصل التألق في المباريات، أو تصفّح «كل الدوريات» وأبدِ رغبتك في الانضمام لنادٍ محدد، أو اطلب الانتقال الرسمي.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingOffers.map((offer) => {
              const club = CLUB_MAP[offer.clubId];
              const league = LEAGUE_MAP[club.leagueId];
              const typeText = offer.type === 'renewal' ? 'تجديد عقد' : offer.type === 'loan' ? 'إعارة موسم واحد' : 'انتقال دائم';
              return (
                <div key={offer.id} className="bg-[#131A22] border border-white/[0.1] rounded-2xl p-5 flex flex-col justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <ClubCrest colors={club.colors} shortCode={club.shortCode} pattern={club.crestPattern} size={46} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs text-emerald-400 font-medium">{typeText}</div>
                      <div className="font-display text-lg font-bold text-white truncate">{club.name}</div>
                      <div className="text-xs text-slate-400 truncate">{league.name} · تقييم النادي {club.rating}</div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{offer.message}</p>

                  <div className="grid grid-cols-3 gap-2 py-3 border-y border-white/[0.07] text-center text-xs">
                    <div>
                      <div className="font-mono font-bold tabular-nums text-emerald-400">{formatMoney(offer.weeklyWage)}</div>
                      <div className="text-slate-500">أسبوعياً</div>
                    </div>
                    <div>
                      <div className="font-mono font-bold tabular-nums text-white">{offer.years} سنوات</div>
                      <div className="text-slate-500">{ROLE_LABELS[offer.role]}</div>
                    </div>
                    <div>
                      <div className="font-mono font-bold tabular-nums text-white">
                        {offer.transferFee > 0 ? `€${offer.transferFee}M` : 'مجاني'}
                      </div>
                      <div className="text-slate-500">قيمة الصفقة</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onAcceptOffer(offer)}
                      className="flex-1 py-2.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 cursor-pointer"
                    >
                      قبول والتوقيع
                    </button>
                    <button
                      onClick={() => openNegotiation(offer)}
                      className="flex-1 py-2.5 rounded-lg bg-white/[0.06] border border-white/[0.12] text-white font-semibold text-xs hover:bg-white/[0.12] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Handshake className="w-3.5 h-3.5" />
                      تفاوض
                    </button>
                    <button
                      onClick={() => onRejectOffer(offer.id)}
                      className="p-2.5 rounded-lg bg-white/[0.04] border border-white/[0.1] text-slate-400 hover:text-rose-400 cursor-pointer"
                      aria-label="رفض العرض"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Dream Clubs Watchlist */}
      {player.targetClubIds.length > 0 && (
        <div className="bg-[#131A22] border border-white/[0.08] rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3">الأندية التي أبديت رغبتك بالانضمام إليها</h3>
          <div className="flex flex-wrap gap-3">
            {player.targetClubIds.map((id) => {
              const c = CLUB_MAP[id];
              if (!c) return null;
              return (
                <div key={id} className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#0B0F14] border border-white/[0.08] text-xs">
                  <ClubCrest colors={c.colors} shortCode={c.shortCode} pattern={c.crestPattern} size={22} />
                  <span className="text-white font-medium">{c.name}</span>
                  <button onClick={() => onRemoveTarget(id)} className="text-slate-500 hover:text-rose-400 cursor-pointer" aria-label="إزالة">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Agents Section */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-emerald-400" />
          وكلاء الأعمال
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {AGENTS.map((ag) => {
            const isMine = player.agentId === ag.id;
            const canAfford = player.cash >= ag.fee && player.reputation >= ag.minReputation;
            return (
              <div
                key={ag.id}
                className={`bg-[#131A22] border rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                  isMine ? 'border-emerald-500' : 'border-white/[0.08]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                    <span>المستوى {ag.tier}</span>
                    <span className="font-mono">عمولة {ag.commission}%</span>
                  </div>
                  <div className="font-display text-lg font-bold text-white">{ag.name}</div>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{ag.description}</p>
                  <div className="text-xs text-emerald-400 mt-2">
                    +{ag.bonusWagePct}% قوة تفاوض في الرواتب
                  </div>
                </div>
                {isMine ? (
                  <div className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                    <Check className="w-4 h-4" />
                    وكيلك الحالي
                  </div>
                ) : (
                  <button
                    disabled={!canAfford}
                    onClick={() => onHireAgent(ag.id)}
                    className={`w-full py-2.5 rounded-lg text-xs font-bold transition-colors ${
                      canAfford
                        ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 cursor-pointer'
                        : 'bg-white/[0.05] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {player.reputation < ag.minReputation
                      ? `يتطلب شهرة ${ag.minReputation}+`
                      : `تعيين (${formatMoney(ag.fee)})`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Negotiation Modal */}
      {negotiating && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#131A22] border border-white/[0.12] rounded-2xl max-w-md w-full p-6 space-y-5 animate-scale-pop">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-white">
                التفاوض مع {CLUB_MAP[negotiating.clubId].name}
              </h3>
              <button onClick={() => setNegotiating(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-400">الراتب الأسبوعي المطلوب</span>
                  <span className="font-mono font-bold text-emerald-400">{formatMoney(desiredWage)}</span>
                </div>
                <input
                  type="range"
                  min={Math.round(negotiating.weeklyWage * 0.9)}
                  max={Math.round(negotiating.weeklyWage * 1.4)}
                  step={500}
                  value={desiredWage}
                  onChange={(e) => setDesiredWage(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-400">مكافأة كل هدف</span>
                  <span className="font-mono font-bold text-white">{formatMoney(desiredBonus)}</span>
                </div>
                <input
                  type="range"
                  min={Math.round(negotiating.goalBonus * 0.8)}
                  max={Math.round(negotiating.goalBonus * 1.6)}
                  step={200}
                  value={desiredBonus}
                  onChange={(e) => setDesiredBonus(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1.5">مدة العقد</label>
                <div className="grid grid-cols-4 gap-2">
                  {[2, 3, 4, 5].map((y) => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => setDesiredYears(y)}
                      className={`py-2 rounded-lg text-xs font-mono font-bold cursor-pointer ${
                        desiredYears === y
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-[#0B0F14] border border-white/[0.1] text-slate-300'
                      }`}
                    >
                      {y} سنوات
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">صبر الإدارة</span>
                  <span className="font-mono tabular-nums text-white">{negotiating.patience}%</span>
                </div>
                <div className="h-1.5 bg-white/[0.08] rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${negotiating.patience > 50 ? 'bg-emerald-500' : 'bg-rose-500'}`}
                    style={{ width: `${negotiating.patience}%` }}
                  />
                </div>
              </div>

              {negFeedback && <div className="text-xs text-amber-300 bg-amber-500/10 p-3 rounded-lg">{negFeedback}</div>}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={submitCounterOffer}
                className="flex-1 py-2.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-sm hover:bg-emerald-400 cursor-pointer"
              >
                إرسال العرض المضاد
              </button>
              <button
                onClick={() => setNegotiating(null)}
                className="px-4 py-2.5 rounded-lg bg-white/[0.06] text-sm text-slate-300 cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
