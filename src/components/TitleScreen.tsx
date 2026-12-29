import { Play, PlusCircle, Trophy, Globe, Share2, ArrowLeftRight } from 'lucide-react';
import { BALLON_DOR_URL, CLUB_MAP, HERO_STADIUM_URL, LEAGUE_MAP } from '../data/worldData';
import { CareerState } from '../types/game';
import { calculateOVR } from '../utils/engine';
import { formatFollowers } from '../utils/storage';
import { ClubCrest } from './ClubCrest';

interface TitleScreenProps {
  savedCareer: CareerState | null;
  onContinue: () => void;
  onNewCareer: () => void;
}

export function TitleScreen({ savedCareer, onContinue, onNewCareer }: TitleScreenProps) {
  const savedClub = savedCareer ? CLUB_MAP[savedCareer.player.contract.clubId] : null;
  const savedLeague = savedClub ? LEAGUE_MAP[savedClub.leagueId] : null;

  return (
    <div className="min-h-screen bg-[#0B0F14] text-slate-100 flex flex-col">
      {/* Minimal 3-Zone Top Bar */}
      <header className="w-full px-6 md:px-10 py-5 flex items-center justify-between gap-8 border-b border-white/[0.06] bg-[#0B0F14]/90 backdrop-blur-md z-20">
        <span className="font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0">
          مسيرة نجم
        </span>
        <nav className="hidden md:flex items-center gap-7 text-sm text-slate-400">
          <span className="whitespace-nowrap shrink-0">16 دوري عالمي</span>
          <span className="whitespace-nowrap shrink-0">175+ نادي حقيقي</span>
          <span className="whitespace-nowrap shrink-0">مباريات تفاعلية</span>
          <span className="whitespace-nowrap shrink-0">سوشيال ميديا</span>
        </nav>
        <button
          onClick={onNewCareer}
          className="px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          ابدأ المسيرة
        </button>
      </header>

      {/* Main Hero */}
      <main className="relative flex-1 flex items-center overflow-hidden">
        {/* Background Stadium Image with measured scrim */}
        <div className="absolute inset-0">
          <img
            src={HERO_STADIUM_URL}
            alt="ملعب كرة قدم مضاء ليلاً"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F14] via-[#0B0F14]/70 to-[#0B0F14]/45" />
          <div className="absolute inset-0 bg-gradient-to-l from-[#0B0F14]/95 via-[#0B0F14]/60 to-transparent" />
        </div>

        <div className="relative z-10 max-w-6xl w-full mx-auto px-6 md:px-10 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          {/* Right (RTL Primary) Column */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <div className="text-xs font-medium text-emerald-400 mb-4 flex items-center gap-2">
              <span>محاكاة مسيرة اللاعب المحترف</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-400">موسم 2026/27</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.12] text-white mb-5 max-w-2xl">
              اصنع أسطورتك من الملاعب المحلية حتى الكرة الذهبية
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl mb-8">
              عش تجربة كارير مود كاملة بالعربية: اختر أي نادٍ من 16 دورياً عالمياً بما فيها الدوري الجزائري والعربي والأوروبي، العب لحظات المباراة الحاسمة، تفاوض على العقود، وتفاعل مع جماهيرك عبر منصة «نبض الكرة».
            </p>

            <div className="flex flex-wrap items-center gap-4">
              {savedCareer ? (
                <>
                  <button
                    onClick={onContinue}
                    className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-base hover:bg-emerald-400 transition-colors cursor-pointer"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    متابعة المسيرة
                  </button>
                  <button
                    onClick={onNewCareer}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-white/[0.06] border border-white/[0.14] text-white font-semibold text-base hover:bg-white/[0.12] transition-colors cursor-pointer"
                  >
                    <PlusCircle className="w-5 h-5" />
                    مسيرة جديدة
                  </button>
                </>
              ) : (
                <button
                  onClick={onNewCareer}
                  className="inline-flex items-center gap-2.5 px-8 py-4 rounded-lg bg-emerald-500 text-slate-950 font-bold text-base hover:bg-emerald-400 transition-colors cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" />
                  إنشاء نجمك الآن
                </button>
              )}
            </div>

            {/* Clean unboxed feature line below CTAs */}
            <div className="mt-10 pt-8 border-t border-white/[0.08] grid grid-cols-2 sm:grid-cols-4 gap-6 text-sm">
              <div>
                <Globe className="w-4 h-4 text-emerald-400 mb-2" />
                <div className="font-semibold text-white">كل الدوريات</div>
                <div className="text-xs text-slate-400 mt-0.5">أوروبا، إفريقيا، الخليج والعالم</div>
              </div>
              <div>
                <ArrowLeftRight className="w-4 h-4 text-emerald-400 mb-2" />
                <div className="font-semibold text-white">سوق الانتقالات</div>
                <div className="text-xs text-slate-400 mt-0.5">تفاوض، إعارات، ووكلاء أعمال</div>
              </div>
              <div>
                <Share2 className="w-4 h-4 text-emerald-400 mb-2" />
                <div className="font-semibold text-white">سوشيال ميديا</div>
                <div className="text-xs text-slate-400 mt-0.5">متابعون، تصريحات، ومؤتمرات</div>
              </div>
              <div>
                <Trophy className="w-4 h-4 text-[#D4AF37] mb-2" />
                <div className="font-semibold text-white">الكرة الذهبية</div>
                <div className="text-xs text-slate-400 mt-0.5">ألقاب قارية ومنتخب وطني</div>
              </div>
            </div>
          </div>

          {/* Left Column: Saved Career Card or Golden Trophy Spotlight */}
          <div className="lg:col-span-5 flex flex-col justify-center">
            {savedCareer && savedClub ? (
              <div className="bg-[#131A22]/90 backdrop-blur-md border border-white/[0.1] rounded-2xl p-6 flex flex-col gap-5">
                <div className="text-xs text-slate-400 flex items-center justify-between">
                  <span>آخر مسيرة محفوظة</span>
                  <span className="font-mono tabular-nums text-emerald-400">
                    موسم {savedCareer.seasonYear} · أسبوع {savedCareer.week}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-800 border border-white/[0.1] shrink-0">
                    <img
                      src={savedCareer.player.avatarUrl}
                      alt={savedCareer.player.name}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${savedCareer.player.avatarClass}`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-2xl font-bold text-white truncate">{savedCareer.player.name}</div>
                    <div className="text-sm text-slate-300 flex items-center gap-2 mt-1">
                      <ClubCrest colors={savedClub.colors} shortCode={savedClub.shortCode} pattern={savedClub.crestPattern} size={22} />
                      <span className="truncate">{savedClub.name}</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">{savedLeague?.name}</div>
                  </div>
                  <div className="text-center shrink-0">
                    <div className="font-mono text-3xl font-bold tabular-nums text-emerald-400">
                      {calculateOVR(savedCareer.player.attributes, savedCareer.player.position)}
                    </div>
                    <div className="text-[11px] text-slate-400">{savedCareer.player.position}</div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/[0.08] text-center">
                  <div>
                    <div className="font-mono text-lg font-bold tabular-nums text-white">{savedCareer.player.careerStats.goals}</div>
                    <div className="text-xs text-slate-400">أهداف المسيرة</div>
                  </div>
                  <div>
                    <div className="font-mono text-lg font-bold tabular-nums text-white">{savedCareer.player.trophies.length}</div>
                    <div className="text-xs text-slate-400">ألقاب</div>
                  </div>
                  <div>
                    <div className="font-mono text-lg font-bold tabular-nums text-white">{formatFollowers(savedCareer.player.followers)}</div>
                    <div className="text-xs text-slate-400">متابع</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="relative rounded-2xl overflow-hidden border border-white/[0.1] bg-[#131A22] aspect-square max-h-[420px] w-full mx-auto">
                <img
                  src={BALLON_DOR_URL}
                  alt="جائزة الكرة الذهبية"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F14]/90 via-transparent to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-6">
                  <div className="text-xs text-[#D4AF37] font-semibold mb-1">الهدف الأسمى</div>
                  <div className="font-display text-2xl font-bold text-white">تُوج بالكرة الذهبية</div>
                  <div className="text-sm text-slate-300 mt-1">
                    نافس نجوم العالم على الجوائز الفردية والألقاب القارية وكأس العالم.
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="relative z-20 px-6 md:px-10 py-4 border-t border-white/[0.06] bg-[#0B0F14]/90 text-center">
        <span className="text-xs text-slate-400 tracking-wide font-mono">by marwane btata</span>
      </footer>
    </div>
  );
}
