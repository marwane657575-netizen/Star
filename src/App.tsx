import { useEffect, useMemo, useState } from 'react';
import {
  Home,
  CalendarDays,
  ArrowLeftRight,
  Share2,
  Dumbbell,
  Globe,
  Shield,
  Briefcase,
  Trophy,
  Volume2,
  VolumeX,
  Music,
  Menu,
  X,
  LogOut,
  Award,
} from 'lucide-react';
import { CLUB_MAP, BALLON_DOR_URL, LEAGUE_MAP } from './data/worldData';
import { LIFESTYLE_ITEMS, PLAYER_TRAITS, SPONSORSHIP_DEALS } from './data/gameContent';
import {
  ArchetypeId,
  CareerState,
  CareerTab,
  Fixture,
  GameScreen,
  LiveMatchState,
  Position,
  PressEventOption,
  SocialReplyOption,
  TrainingProgram,
  TransferOffer,
} from './types/game';
import {
  advanceInjuryWeek,
  applyMatchResultAndAdvance,
  calculateLegacyScore,
  calculateOVR,
  completeTransfer,
  createNewCareer,
  getPlayerBonuses,
  quickSimulateFixture,
  startNextSeason,
  uid,
} from './utils/engine';
import { clearCareer, loadCareer, saveCareer, formatFollowers, formatMoney } from './utils/storage';
import {
  isMuted,
  isMusicMuted,
  playClick,
  playSuccessChime,
  setMuted,
  setMusicMuted,
  unlockAudioOnFirstGesture,
} from './utils/audio';

import { TitleScreen } from './components/TitleScreen';
import { PlayerCreator } from './components/PlayerCreator';
import { DashboardView } from './components/DashboardView';
import { MatchView } from './components/MatchView';
import { TransfersView } from './components/TransfersView';
import { SocialView } from './components/SocialView';
import { WorldLeaguesView } from './components/WorldLeaguesView';
import { TrainingView } from './components/TrainingView';
import { NationalTeamView } from './components/NationalTeamView';
import { LifestyleView } from './components/LifestyleView';
import { TrophiesView } from './components/TrophiesView';
import { PressModal } from './components/PressModal';
import { ToastBar } from './components/ToastBar';
import { ClubCrest } from './components/ClubCrest';

const NAV_ITEMS: { id: CareerTab; label: string; icon: typeof Home }[] = [
  { id: 'dashboard', label: 'لوحة القيادة', icon: Home },
  { id: 'matches', label: 'المباريات', icon: CalendarDays },
  { id: 'transfers', label: 'الانتقالات', icon: ArrowLeftRight },
  { id: 'social', label: 'نبض الكرة', icon: Share2 },
  { id: 'training', label: 'التدريب والمهارات', icon: Dumbbell },
  { id: 'leagues', label: 'كل الدوريات', icon: Globe },
  { id: 'national', label: 'المنتخب الوطني', icon: Shield },
  { id: 'lifestyle', label: 'الرعايات والحياة', icon: Briefcase },
  { id: 'trophies', label: 'الألقاب والأسطورة', icon: Trophy },
];

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [career, setCareer] = useState<CareerState | null>(() => loadCareer());
  const [tab, setTab] = useState<CareerTab>('dashboard');
  const [activeFixture, setActiveFixture] = useState<Fixture | null>(null);
  const [autoMatchResult, setAutoMatchResult] = useState<LiveMatchState | null>(null);
  const [pressModalOpen, setPressModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mutedState, setMutedState] = useState(isMuted());
  const [musicMutedState, setMusicMutedState] = useState(isMusicMuted());
  const [toasts, setToasts] = useState<{ id: string; text: string }[]>([]);

  useEffect(() => {
    if (career) {
      saveCareer(career);
    }
  }, [career]);

  // Unlock background music & crowd Web Audio on first user interaction
  useEffect(() => {
    const onFirstGesture = () => {
      unlockAudioOnFirstGesture();
      window.removeEventListener('pointerdown', onFirstGesture);
    };
    window.addEventListener('pointerdown', onFirstGesture);
    return () => window.removeEventListener('pointerdown', onFirstGesture);
  }, []);

  const notify = (text: string) => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const toggleMute = () => {
    const next = !mutedState;
    setMuted(next);
    setMutedState(next);
  };

  const toggleMusic = () => {
    const next = !musicMutedState;
    setMusicMuted(next);
    setMusicMutedState(next);
  };

  const nextFixture = useMemo(() => {
    if (!career) return null;
    return career.fixtures.find((f) => !f.played) || null;
  }, [career]);

  const handleCreateCareer = (data: {
    name: string;
    jerseyNumber: number;
    age: number;
    nationId: string;
    position: Position;
    preferredFoot: 'يمين' | 'يسار' | 'كلتا القدمين';
    archetype: ArchetypeId;
    avatarId: string;
    startingClubId: string;
  }) => {
    const fresh = createNewCareer(data);
    setCareer(fresh);
    setTab('dashboard');
    setActiveFixture(null);
    setAutoMatchResult(null);
    setScreen('CAREER');
    playSuccessChime();
    notify(`مرحباً ${fresh.player.name}! بدأت رحلتك نحو المجد.`);
  };

  const handlePlayMatch = (fx: Fixture) => {
    playClick();
    setAutoMatchResult(null);
    setActiveFixture(fx);
    setTab('matches');
  };

  const handleQuickSim = (fx: Fixture) => {
    if (!career) return;
    playClick();
    const res = quickSimulateFixture(career, fx);
    setActiveFixture(fx);
    setAutoMatchResult(res);
    setTab('matches');
  };

  const handleFinishMatch = (result: LiveMatchState) => {
    if (!career) return;
    const { nextState, alerts } = applyMatchResultAndAdvance(career, result);
    setCareer(nextState);
    setActiveFixture(null);
    setAutoMatchResult(null);
    setTab('dashboard');
    playSuccessChime();
    alerts.forEach((a) => notify(a));
  };

  const handleAdvanceInjury = () => {
    if (!career) return;
    const { nextState, alerts } = advanceInjuryWeek(career);
    setCareer(nextState);
    alerts.forEach((a) => notify(a));
  };

  const handleAcceptOffer = (offer: TransferOffer) => {
    if (!career) return;
    const next = completeTransfer(career, offer);
    setCareer(next);
    playSuccessChime();
    notify(`تم التوقيع رسمياً مع ${CLUB_MAP[offer.clubId].name}!`);
  };

  const handleRejectOffer = (offerId: string) => {
    if (!career) return;
    playClick();
    setCareer({
      ...career,
      offers: career.offers.map((o) => (o.id === offerId ? { ...o, status: 'rejected' } : o)),
    });
    notify('تم رفض العرض.');
  };

  const handleHireAgent = (agentId: string) => {
    if (!career) return;
    const agents = {
      local_agent: { fee: 0, name: 'كريم بن صالح' },
      euro_agent: { fee: 150_000, name: 'ماركو رومانو' },
      super_agent: { fee: 900_000, name: 'خورخي دا سيلفا' },
    } as Record<string, { fee: number; name: string }>;
    const ag = agents[agentId];
    if (!ag || career.player.cash < ag.fee) return;
    playSuccessChime();
    setCareer({
      ...career,
      player: {
        ...career.player,
        agentId,
        cash: career.player.cash - ag.fee,
      },
    });
    notify(`أصبح ${ag.name} وكيل أعمالك الرسمي!`);
  };

  const handleRequestTransfer = () => {
    if (!career) return;
    playClick();
    setCareer({
      ...career,
      player: {
        ...career.player,
        hasRequestedTransfer: true,
        managerTrust: Math.max(10, career.player.managerTrust - 14),
        fanLove: Math.max(10, career.player.fanLove - 8),
      },
    });
    notify('تم تقديم طلب انتقال رسمي — ستبدأ العروض بالوصول قريباً!');
  };

  const handleToggleTargetClub = (clubId: string) => {
    if (!career) return;
    playClick();
    const club = CLUB_MAP[clubId];
    const exists = career.player.targetClubIds.includes(clubId);
    setCareer({
      ...career,
      player: {
        ...career.player,
        targetClubIds: exists
          ? career.player.targetClubIds.filter((id) => id !== clubId)
          : [...career.player.targetClubIds.slice(-4), clubId],
      },
    });
    notify(exists ? `تمت إزالة ${club.name} من اهتماماتك.` : `أبديت رغبتك باللعب لـ ${club.name}!`);
  };

  const handleToggleLike = (postId: string) => {
    if (!career) return;
    playClick();
    setCareer({
      ...career,
      socialPosts: career.socialPosts.map((p) => (p.id === postId ? { ...p, likedByMe: !p.likedByMe } : p)),
    });
  };

  const handleToggleRepost = (postId: string) => {
    if (!career) return;
    playClick();
    setCareer({
      ...career,
      socialPosts: career.socialPosts.map((p) => (p.id === postId ? { ...p, repostedByMe: !p.repostedByMe } : p)),
    });
  };

  const handleReplyPost = (postId: string, option: SocialReplyOption) => {
    if (!career) return;
    playSuccessChime();
    const p = career.player;
    setCareer({
      ...career,
      player: {
        ...p,
        followers: Math.max(0, p.followers + option.followerDelta),
        fanLove: Math.min(100, Math.max(0, p.fanLove + option.fanLoveDelta)),
        managerTrust: Math.min(100, Math.max(0, p.managerTrust + option.managerTrustDelta)),
        ego: Math.min(100, Math.max(0, p.ego + option.egoDelta)),
      },
      socialPosts: career.socialPosts.map((post) =>
        post.id === postId ? { ...post, selectedReply: { tone: option.tone, text: option.text } } : post
      ),
    });
    notify(`ردك لاقى تفاعلاً كبيراً! +${option.followerDelta.toLocaleString()} متابع.`);
  };

  const handleCreatePost = (text: string, category: 'training' | 'hype' | 'fans' | 'hint') => {
    if (!career) return;
    playSuccessChime();
    const p = career.player;
    const club = CLUB_MAP[p.contract.clubId];
    const gain = Math.round((category === 'hint' ? 14000 : 6500) * (0.7 + p.reputation / 65));
    const newPost = {
      id: uid('post'),
      authorName: p.name,
      handle: `@${club.shortCode}${p.jerseyNumber}`,
      roleLabel: 'منشورك الرسمي',
      verified: true,
      avatarInitials: p.name.slice(0, 2),
      avatarColor: '#10B981',
      content: text,
      hashtag: category === 'hint' ? '#الميركاتو' : category === 'training' ? '#العمل_الجاد' : '#مسيرة_نجم',
      timestampLabel: 'الآن',
      week: career.week,
      likes: Math.round(p.followers * 0.08 + 150),
      reposts: Math.round(p.followers * 0.015 + 25),
      likedByMe: false,
      repostedByMe: false,
      isMine: true,
    };
    setCareer({
      ...career,
      lastPostedWeek: career.week,
      socialPosts: [newPost, ...career.socialPosts],
      player: {
        ...p,
        followers: p.followers + gain,
        fanLove: Math.min(100, p.fanLove + (category === 'fans' ? 5 : category === 'hint' ? -3 : 2)),
        managerTrust: Math.max(0, p.managerTrust + (category === 'hint' ? -6 : 1)),
      },
    });
    notify(`تم النشر! كسبت +${gain.toLocaleString()} متابع جديد.`);
  };

  const handleRunTraining = (program: TrainingProgram) => {
    if (!career || career.player.weeklyTrainingUsed) return;
    const p = { ...career.player, attributes: { ...career.player.attributes } };
    const bonuses = getPlayerBonuses(p);

    if (program.id === 'recovery') {
      p.stamina = Math.min(100, p.stamina + 36);
      p.morale = Math.min(100, p.morale + 5);
      p.weeklyTrainingUsed = true;
      setCareer({ ...career, player: p });
      playSuccessChime();
      notify('جلسة استشفاء رائعة! استعدت طاقتك بالكامل تقريباً.');
      return;
    }

    const boostMult = 1 + bonuses.trainingBoost / 100;
    const primGain = Math.random() < 0.72 * boostMult ? 1 : 0;
    const secGain = Math.random() < 0.35 * boostMult ? 1 : 0;
    p.attributes[program.primaryAttr] = Math.min(p.potential, p.attributes[program.primaryAttr] + primGain);
    p.attributes[program.secondaryAttr] = Math.min(p.potential, p.attributes[program.secondaryAttr] + secGain);
    p.stamina = Math.max(10, p.stamina - program.staminaCost);
    p.weeklyTrainingUsed = true;
    p.form = Math.min(99, p.form + 2);

    const realRisk = program.injuryRiskPct * (1 - bonuses.injuryShield / 100);
    if (Math.random() * 100 < realRisk) {
      p.injuryWeeks = 1;
      p.injuryName = 'شد عضلي أثناء التمرين';
      notify('للأسف! تعرضت لإصابة خفيفة في التمرين (أسبوع واحد).');
    } else {
      playSuccessChime();
      notify(primGain > 0 ? `تطور ممتاز! +${primGain} في المهارة الأساسية.` : 'حصة تدريبية مفيدة حافظت على جاهزيتك.');
    }

    setCareer({ ...career, player: p });
  };

  const handleUnlockTrait = (traitId: string) => {
    if (!career) return;
    const trait = PLAYER_TRAITS.find((t) => t.id === traitId);
    if (!trait || career.player.traits.includes(traitId) || career.player.skillPoints < trait.costPoints) return;
    playSuccessChime();
    const attrs = { ...career.player.attributes };
    attrs[trait.bonusStat] = Math.min(99, attrs[trait.bonusStat] + trait.bonusAmount);
    setCareer({
      ...career,
      player: {
        ...career.player,
        attributes: attrs,
        skillPoints: career.player.skillPoints - trait.costPoints,
        traits: [...career.player.traits, traitId],
      },
    });
    notify(`تم فتح السمة الخاصة: ${trait.name}!`);
  };

  const handleSignSponsor = (sponsorId: string) => {
    if (!career) return;
    const sp = SPONSORSHIP_DEALS.find((s) => s.id === sponsorId);
    if (!sp || career.player.activeSponsorIds.includes(sponsorId)) return;
    playSuccessChime();
    setCareer({
      ...career,
      player: {
        ...career.player,
        activeSponsorIds: [...career.player.activeSponsorIds, sponsorId],
        cash: career.player.cash + sp.signingBonus,
        reputation: Math.min(99, career.player.reputation + 3),
      },
    });
    notify(`مبروك! وقّعت عقد رعاية مع ${sp.brand} (+${formatMoney(sp.signingBonus)}).`);
  };

  const handleBuyItem = (itemId: string) => {
    if (!career) return;
    const item = LIFESTYLE_ITEMS.find((i) => i.id === itemId);
    if (!item || career.player.ownedItems.includes(itemId) || career.player.cash < item.cost) return;
    playSuccessChime();
    setCareer({
      ...career,
      player: {
        ...career.player,
        ownedItems: [...career.player.ownedItems, itemId],
        cash: career.player.cash - item.cost,
        morale: Math.min(100, career.player.morale + (item.bonus?.morale ?? 0)),
        fanLove: Math.min(100, career.player.fanLove + (item.bonus?.fanLove ?? 0)),
        reputation: Math.min(99, career.player.reputation + (item.bonus?.reputation ?? 0)),
      },
    });
    notify(`تم تفعيل: ${item.name}!`);
  };

  const handlePressOption = (opt: PressEventOption) => {
    if (!career || !career.pendingPressEvent) return;
    playSuccessChime();
    const p = career.player;
    setCareer({
      ...career,
      pendingPressEvent: null,
      player: {
        ...p,
        morale: Math.min(100, Math.max(0, p.morale + (opt.effects.morale ?? 0))),
        managerTrust: Math.min(100, Math.max(0, p.managerTrust + (opt.effects.managerTrust ?? 0))),
        fanLove: Math.min(100, Math.max(0, p.fanLove + (opt.effects.fanLove ?? 0))),
        ego: Math.min(100, Math.max(0, p.ego + (opt.effects.ego ?? 0))),
        reputation: Math.min(99, Math.max(0, p.reputation + (opt.effects.reputation ?? 0))),
        followers: Math.max(0, p.followers + (opt.effects.followers ?? 0)),
        form: Math.min(99, Math.max(20, p.form + (opt.effects.form ?? 0))),
        cash: Math.max(0, p.cash + (opt.effects.cash ?? 0)),
      },
      socialPosts: [
        {
          id: uid('post'),
          authorName: 'نبض الكرة العاجل',
          handle: '@NabdAlKora',
          roleLabel: 'أخبار رياضية',
          verified: true,
          avatarInitials: 'NK',
          avatarColor: '#10B981',
          content: opt.socialHeadline,
          hashtag: '#تصريحات_الصحافة',
          timestampLabel: `الأسبوع ${career.week}`,
          week: career.week,
          likes: Math.round(p.followers * 0.05 + 800),
          reposts: 450,
          likedByMe: false,
          repostedByMe: false,
        },
        ...career.socialPosts,
      ],
    });
    setPressModalOpen(false);
    notify('انتشر تصريحك في الصحافة والمنصات!');
  };

  const handleNextSeason = () => {
    if (!career) return;
    setCareer(startNextSeason(career));
    setTab('dashboard');
    playSuccessChime();
    notify('انطلق موسم جديد مليء بالتحديات!');
  };

  const handleRetire = () => {
    setScreen('RETIRED');
    playSuccessChime();
  };

  // --- Screens ---
  if (screen === 'TITLE') {
    return (
      <TitleScreen
        savedCareer={career}
        onContinue={() => {
          playClick();
          setScreen('CAREER');
        }}
        onNewCareer={() => {
          playClick();
          setScreen('CREATOR');
        }}
      />
    );
  }

  if (screen === 'CREATOR') {
    return <PlayerCreator onCancel={() => setScreen('TITLE')} onCreate={handleCreateCareer} />;
  }

  if (screen === 'RETIRED' && career) {
    const legacy = calculateLegacyScore(career);
    return (
      <div className="min-h-screen bg-[#0B0F14] flex items-center justify-center p-6">
        <div className="max-w-xl w-full bg-[#131A22] border border-[#D4AF37]/40 rounded-3xl overflow-hidden text-center">
          <div className="relative h-56 overflow-hidden">
            <img src={BALLON_DOR_URL} alt="قاعة الأساطير" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#131A22] via-[#131A22]/40 to-transparent" />
            <div className="absolute bottom-4 inset-x-0">
              <div className="text-xs text-[#D4AF37] font-semibold">قاعة الأساطير</div>
              <h1 className="font-display text-3xl font-extrabold text-white mt-1">{career.player.name}</h1>
            </div>
          </div>
          <div className="p-8 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
              <div>
                <div className="font-mono text-2xl font-bold text-white tabular-nums">{career.player.careerStats.appearances}</div>
                <div className="text-xs text-slate-400">مباراة</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">{career.player.careerStats.goals}</div>
                <div className="text-xs text-slate-400">هدف</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">{career.player.trophies.length}</div>
                <div className="text-xs text-slate-400">لقب</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold text-white tabular-nums">{formatFollowers(career.player.followers)}</div>
                <div className="text-xs text-slate-400">متابع</div>
              </div>
            </div>

            <div className="py-4 rounded-xl bg-[#0B0F14] border border-white/[0.08]">
              <div className="text-xs text-slate-400">تصنيف الإرث الكروي</div>
              <div className="font-mono text-4xl font-extrabold text-[#D4AF37] mt-1 tabular-nums">{legacy}</div>
            </div>

            <button
              onClick={() => {
                clearCareer();
                setCareer(null);
                setScreen('CREATOR');
              }}
              className="w-full py-3.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm hover:bg-emerald-400 cursor-pointer"
            >
              ابدأ مسيرة أسطورية جديدة
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!career) return null;

  const club = CLUB_MAP[career.player.contract.clubId];
  const league = LEAGUE_MAP[club.leagueId];
  const ovr = calculateOVR(career.player.attributes, career.player.position);
  const pendingOffersCount = career.offers.filter((o) => o.status === 'pending').length;

  return (
    <div className="min-h-screen bg-[#0B0F14] text-slate-100 flex">
      {/* Desktop RTL Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-l border-white/[0.07] bg-[#0E141B] sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-white/[0.07] flex items-center justify-between">
          <span className="font-display text-xl font-extrabold text-white whitespace-nowrap">مسيرة نجم</span>
        </div>

        {/* Player Mini Lockup */}
        <div className="px-5 py-4 border-b border-white/[0.07] flex items-center gap-3">
          <ClubCrest colors={club.colors} shortCode={club.shortCode} pattern={club.crestPattern} size={34} />
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-sm text-white truncate">{career.player.name}</div>
            <div className="text-[11px] text-slate-400 truncate">
              {career.player.position} · <span className="font-mono text-emerald-400">{ovr}</span> · {club.shortCode}
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  playClick();
                  setTab(item.id);
                  if (item.id !== 'matches') {
                    setActiveFixture(null);
                    setAutoMatchResult(null);
                  }
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.id === 'transfers' && pendingOffersCount > 0 && (
                  <span className="font-mono text-xs font-bold text-amber-400">{pendingOffersCount}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="px-4 py-3.5 border-t border-white/[0.07] space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={toggleMusic}
              className={`inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                musicMutedState ? 'text-slate-500' : 'text-emerald-400'
              }`}
              title="تشغيل / إيقاف الموسيقى"
            >
              <Music className="w-4 h-4" />
              <span>{musicMutedState ? 'موسيقى: إيقاف' : 'موسيقى: تشغيل'}</span>
            </button>
            <button
              onClick={toggleMute}
              className={`inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                mutedState ? 'text-slate-500' : 'text-slate-200 hover:text-white'
              }`}
              title="تشغيل / كتم صوت الجمهور والمؤثرات"
            >
              {mutedState ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{mutedState ? 'كتم' : 'الجمهور'}</span>
            </button>
          </div>
          <button
            onClick={() => setScreen('TITLE')}
            className="w-full pt-2 border-t border-white/[0.05] inline-flex items-center justify-center gap-1.5 text-slate-400 hover:text-white cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>الشاشة الرئيسية</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-[#0E141B] border-l border-white/[0.1] h-full flex flex-col p-4">
            <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
              <span className="font-display text-lg font-bold text-white">مسيرة نجم</span>
              <button onClick={() => setMobileMenuOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                      tab === item.id ? 'bg-emerald-500/15 text-emerald-400' : 'text-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="flex items-center justify-between py-3 border-t border-white/[0.08] text-xs">
              <button
                onClick={toggleMusic}
                className={`inline-flex items-center gap-1.5 cursor-pointer ${musicMutedState ? 'text-slate-500' : 'text-emerald-400'}`}
              >
                <Music className="w-4 h-4" />
                <span>{musicMutedState ? 'موسيقى: إيقاف' : 'موسيقى'}</span>
              </button>
              <button
                onClick={toggleMute}
                className={`inline-flex items-center gap-1.5 cursor-pointer ${mutedState ? 'text-slate-500' : 'text-slate-200'}`}
              >
                {mutedState ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{mutedState ? 'كتم' : 'الجمهور'}</span>
              </button>
            </div>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                setScreen('TITLE');
              }}
              className="w-full py-2.5 text-xs text-slate-400 border-t border-white/[0.08] cursor-pointer"
            >
              العودة للشاشة الرئيسية
            </button>
          </div>
          <div className="flex-1 bg-black/60" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Minimal Top Header */}
        <header className="px-5 md:px-8 py-4 border-b border-white/[0.07] bg-[#0B0F14]/90 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:bg-white/[0.06] cursor-pointer"
              aria-label="القائمة"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs sm:text-sm text-slate-300 truncate">
              <span className="font-semibold text-white">{league.name}</span>
              <span className="mx-2 text-slate-600">·</span>
              <span className="font-mono tabular-nums text-slate-400">
                موسم {career.seasonYear} · أسبوع {career.week}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline font-mono text-xs tabular-nums text-[#D4AF37] font-semibold">
              {formatMoney(career.player.cash)}
            </span>
            {nextFixture && career.player.injuryWeeks === 0 && tab !== 'matches' && (
              <button
                onClick={() => handlePlayMatch(nextFixture)}
                className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                المباراة القادمة
              </button>
            )}
          </div>
        </header>

        {/* Active View */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-5 md:px-8 py-6 md:py-8">
          {tab === 'dashboard' && (
            <DashboardView
              state={career}
              nextFixture={nextFixture}
              onPlayMatch={handlePlayMatch}
              onQuickSim={handleQuickSim}
              onAdvanceInjury={handleAdvanceInjury}
              onNavigate={setTab}
              onOpenPress={() => setPressModalOpen(true)}
            />
          )}

          {tab === 'matches' && (
            <MatchView
              state={career}
              activeFixture={activeFixture}
              autoMatch={autoMatchResult}
              onFinishMatch={handleFinishMatch}
              onStartFixture={handlePlayMatch}
              onBackToDashboard={() => setTab('dashboard')}
            />
          )}

          {tab === 'transfers' && (
            <TransfersView
              state={career}
              onAcceptOffer={handleAcceptOffer}
              onRejectOffer={handleRejectOffer}
              onHireAgent={handleHireAgent}
              onRequestTransfer={handleRequestTransfer}
              onRemoveTarget={handleToggleTargetClub}
            />
          )}

          {tab === 'social' && (
            <SocialView
              state={career}
              onToggleLike={handleToggleLike}
              onToggleRepost={handleToggleRepost}
              onReplyPost={handleReplyPost}
              onCreatePost={handleCreatePost}
            />
          )}

          {tab === 'training' && (
            <TrainingView state={career} onRunTraining={handleRunTraining} onUnlockTrait={handleUnlockTrait} />
          )}

          {tab === 'leagues' && (
            <WorldLeaguesView state={career} onToggleTargetClub={handleToggleTargetClub} />
          )}

          {tab === 'national' && <NationalTeamView state={career} />}

          {tab === 'lifestyle' && (
            <LifestyleView state={career} onSignSponsor={handleSignSponsor} onBuyItem={handleBuyItem} />
          )}

          {tab === 'trophies' && <TrophiesView state={career} onRetire={handleRetire} />}
        </main>

        <footer className="px-5 md:px-8 py-4 border-t border-white/[0.06] text-center">
          <span className="text-xs text-slate-500 tracking-wide font-mono">by marwane btata</span>
        </footer>
      </div>

      {/* Press Conference Modal */}
      {pressModalOpen && career.pendingPressEvent && (
        <PressModal event={career.pendingPressEvent} onSelect={handlePressOption} />
      )}

      {/* Season Summary Modal */}
      {career.lastSeasonSummary && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#131A22] border border-[#D4AF37]/40 rounded-2xl max-w-lg w-full p-7 space-y-5 animate-scale-pop text-center">
            <Award className="w-10 h-10 text-[#D4AF37] mx-auto" />
            <div>
              <div className="text-xs text-[#D4AF37] font-semibold">ملخص نهاية الموسم</div>
              <h2 className="font-display text-3xl font-extrabold text-white mt-1">
                موسم {career.lastSeasonSummary.seasonYear}
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                المركز #{career.lastSeasonSummary.finalLeaguePosition} في {career.lastSeasonSummary.leagueName}
              </p>
            </div>

            <div className="grid grid-cols-4 gap-3 py-4 rounded-xl bg-[#0B0F14] border border-white/[0.08]">
              <div>
                <div className="font-mono text-xl font-bold text-white tabular-nums">{career.lastSeasonSummary.goals}</div>
                <div className="text-[11px] text-slate-400">أهداف</div>
              </div>
              <div>
                <div className="font-mono text-xl font-bold text-white tabular-nums">{career.lastSeasonSummary.assists}</div>
                <div className="text-[11px] text-slate-400">أسيست</div>
              </div>
              <div>
                <div className="font-mono text-xl font-bold text-emerald-400 tabular-nums">
                  {career.lastSeasonSummary.avgRating.toFixed(1)}
                </div>
                <div className="text-[11px] text-slate-400">التقييم</div>
              </div>
              <div>
                <div className="font-mono text-xl font-bold text-[#D4AF37] tabular-nums">
                  #{career.lastSeasonSummary.ballonDorRank}
                </div>
                <div className="text-[11px] text-slate-400">الكرة الذهبية</div>
              </div>
            </div>

            <div className="text-sm text-slate-300">
              التقييم العام الجديد:{' '}
              <strong className="font-mono text-emerald-400 text-lg">{career.lastSeasonSummary.newOvr}</strong>
              <span className="font-mono text-xs text-slate-400 mr-1.5">
                ({career.lastSeasonSummary.ovrChange >= 0 ? `+${career.lastSeasonSummary.ovrChange}` : career.lastSeasonSummary.ovrChange})
              </span>
            </div>

            {career.lastSeasonSummary.trophiesWon.length > 0 && (
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3 text-xs text-emerald-300">
                ألقاب هذا الموسم: {career.lastSeasonSummary.trophiesWon.join(' · ')}
              </div>
            )}

            <button
              onClick={handleNextSeason}
              className="w-full py-3.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm hover:bg-emerald-400 cursor-pointer"
            >
              ابدأ الموسم القادم
            </button>
          </div>
        </div>
      )}

      <ToastBar messages={toasts} onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))} />
    </div>
  );
}
