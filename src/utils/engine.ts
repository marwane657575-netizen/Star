import {
  AGENTS,
  ARCHETYPES,
  JOURNALIST_ACCOUNTS,
  LIFESTYLE_ITEMS,
  PLAYER_TRAITS,
  POSITION_LABELS,
  PRESS_EVENTS,
  SPONSORSHIP_DEALS,
} from '../data/gameContent';
import {
  AVATAR_OPTIONS,
  CLUBS,
  CLUB_MAP,
  CONTINENTAL_OPPONENTS,
  LEAGUES,
  LEAGUE_MAP,
  NATION_MAP,
  WORLD_RIVAL_STARS,
} from '../data/worldData';
import {
  ArchetypeId,
  BallonDorCandidate,
  CareerState,
  Club,
  Fixture,
  LeagueStanding,
  LiveMatchState,
  MatchChoice,
  MatchMoment,
  Player,
  PlayerAttributes,
  Position,
  SeasonEndSummary,
  SocialPost,
  TransferOffer,
  TrophyRecord,
} from '../types/game';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function rand(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function randInt(min: number, max: number): number {
  return Math.floor(rand(min, max + 1));
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36).slice(-4)}`;
}

export function calculateOVR(attrs: PlayerAttributes, pos: Position): number {
  let score: number;
  switch (pos) {
    case 'ST':
      score = attrs.shooting * 0.34 + attrs.pace * 0.22 + attrs.dribbling * 0.18 + attrs.physical * 0.16 + attrs.passing * 0.1;
      break;
    case 'LW':
    case 'RW':
      score = attrs.pace * 0.28 + attrs.dribbling * 0.28 + attrs.shooting * 0.22 + attrs.passing * 0.16 + attrs.physical * 0.06;
      break;
    case 'CAM':
      score = attrs.passing * 0.3 + attrs.dribbling * 0.28 + attrs.shooting * 0.2 + attrs.pace * 0.14 + attrs.physical * 0.08;
      break;
    case 'CM':
      score = attrs.passing * 0.3 + attrs.dribbling * 0.2 + attrs.defending * 0.18 + attrs.physical * 0.18 + attrs.shooting * 0.14;
      break;
    case 'CDM':
      score = attrs.defending * 0.32 + attrs.physical * 0.24 + attrs.passing * 0.24 + attrs.dribbling * 0.1 + attrs.pace * 0.1;
      break;
    case 'CB':
      score = attrs.defending * 0.44 + attrs.physical * 0.3 + attrs.pace * 0.12 + attrs.passing * 0.1 + attrs.dribbling * 0.04;
      break;
    case 'LB':
    case 'RB':
      score = attrs.pace * 0.26 + attrs.defending * 0.28 + attrs.passing * 0.18 + attrs.physical * 0.16 + attrs.dribbling * 0.12;
      break;
    case 'GK':
      score = attrs.keeping * 0.68 + attrs.physical * 0.18 + attrs.passing * 0.08 + attrs.pace * 0.06;
      break;
    default:
      score = (attrs.pace + attrs.shooting + attrs.passing + attrs.dribbling + attrs.defending + attrs.physical) / 6;
  }
  return clamp(Math.round(score), 45, 99);
}

export function calculateMarketValue(player: Player): number {
  const ovr = calculateOVR(player.attributes, player.position);
  const ageFactor = player.age <= 22 ? 1.45 : player.age <= 26 ? 1.3 : player.age <= 29 ? 1.0 : player.age <= 32 ? 0.68 : 0.38;
  const formFactor = 0.8 + player.form / 250;
  const base = Math.pow(Math.max(1, ovr - 48), 2.55) * 420;
  const repBonus = 1 + player.reputation / 200;
  return Math.max(250_000, Math.round((base * ageFactor * formFactor * repBonus) / 100_000) * 100_000);
}

export function expectedWeeklyWage(ovr: number, leagueRep: number): number {
  const base = Math.pow(Math.max(1, ovr - 48), 2.2) * 18;
  const mult = 0.45 + leagueRep / 120;
  return Math.max(1_200, Math.round((base * mult) / 100) * 100);
}

export function getTransferWindowForWeek(week: number): 'summer' | 'winter' | 'closed' {
  if (week <= 5 || week >= 36) return 'summer';
  if (week >= 18 && week <= 22) return 'winter';
  return 'closed';
}

export function getPlayerBonuses(player: Player) {
  let injuryShield = 0;
  let trainingBoost = 0;
  let staminaRecovery = 0;
  let weeklyPassive = 0;
  let weeklyUpkeep = 0;

  for (const id of player.ownedItems) {
    const item = LIFESTYLE_ITEMS.find((i) => i.id === id);
    if (!item) continue;
    weeklyUpkeep += item.weeklyUpkeep > 0 ? item.weeklyUpkeep : 0;
    if (item.bonus) {
      injuryShield += item.bonus.injuryShield ?? 0;
      trainingBoost += item.bonus.trainingBoost ?? 0;
      staminaRecovery += item.bonus.staminaRecovery ?? 0;
      weeklyPassive += item.bonus.weeklyPassive ?? 0;
    }
  }

  let sponsorIncome = 0;
  for (const sid of player.activeSponsorIds) {
    const sp = SPONSORSHIP_DEALS.find((s) => s.id === sid);
    if (sp) sponsorIncome += sp.weeklyPay;
  }

  return {
    injuryShield: Math.min(75, injuryShield),
    trainingBoost,
    staminaRecovery,
    weeklyPassive,
    weeklyUpkeep,
    sponsorIncome,
  };
}

export function buildEmptyStandings(): Record<string, LeagueStanding[]> {
  const map: Record<string, LeagueStanding[]> = {};
  for (const league of LEAGUES) {
    map[league.id] = CLUBS.filter((c) => c.leagueId === league.id).map((c) => ({
      clubId: c.id,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      points: 0,
    }));
  }
  return map;
}

export function sortStandings(rows: LeagueStanding[]): LeagueStanding[] {
  return [...rows].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const gdA = a.gf - a.ga;
    const gdB = b.gf - b.ga;
    if (gdB !== gdA) return gdB - gdA;
    return b.gf - a.gf;
  });
}

export function generateFixturesForSeason(clubId: string, nationId: string): Fixture[] {
  const club = CLUB_MAP[clubId];
  const league = LEAGUE_MAP[club.leagueId];
  const nation = NATION_MAP[nationId];
  const leagueClubs = CLUBS.filter((c) => c.leagueId === club.leagueId && c.id !== clubId);

  // Build 26 league matches + continental + cup + national matches distributed across 34 weeks
  const fixtures: Fixture[] = [];
  const shuffled = [...leagueClubs].sort(() => Math.random() - 0.5);
  const opponentsPool: string[] = [];
  while (opponentsPool.length < 24) {
    opponentsPool.push(...shuffled.map((c) => c.id));
  }

  const totalWeeks = 32;
  const contOpps = CONTINENTAL_OPPONENTS[league.region] || CONTINENTAL_OPPONENTS.europe;
  const nationalRivals = ['فرنسا', 'إسبانيا', 'الأرجنتين', 'المغرب', 'الجزائر', 'مصر', 'البرازيل', 'ألمانيا', 'السنغال', 'البرتغال'].filter(
    (n) => n !== nation.name
  );

  let leagueIdx = 0;
  for (let week = 1; week <= totalWeeks; week++) {
    // Continental matches
    if ([7, 13, 19, 25, 29].includes(week)) {
      const opp = pick(contOpps.filter((o) => o.name !== club.name));
      const stageName =
        week === 7
          ? 'دور المجموعات'
          : week === 13
          ? 'ثمن النهائي'
          : week === 19
          ? 'ربع النهائي'
          : week === 25
          ? 'نصف النهائي'
          : 'النهائي الكبير';
      const isHome = week % 2 === 1;
      fixtures.push({
        id: uid('fx'),
        week,
        homeClubId: isHome ? clubId : 'cont_opp',
        awayClubId: isHome ? 'cont_opp' : clubId,
        competition: 'continental',
        competitionName: `${league.continentalCup} · ${stageName}`,
        played: false,
        opponentNameOverride: opp?.name ?? 'منافس قاري',
        opponentRatingOverride: opp?.rating ?? Math.min(92, league.reputation - 5),
      });
      continue;
    }

    // Domestic Cup matches
    if ([10, 22, 31].includes(week)) {
      const oppId = pick(leagueClubs).id;
      const stageName = week === 10 ? 'الدور الـ 16' : week === 22 ? 'نصف النهائي' : 'نهائي الكأس';
      const isHome = week !== 22;
      fixtures.push({
        id: uid('fx'),
        week,
        homeClubId: isHome ? clubId : oppId,
        awayClubId: isHome ? oppId : clubId,
        competition: 'cup',
        competitionName: `كأس ${league.country} · ${stageName}`,
        played: false,
      });
      continue;
    }

    // National team breaks
    if ([9, 16, 24, 32].includes(week)) {
      const oppName = pick(nationalRivals);
      const isFinal = week === 32;
      fixtures.push({
        id: uid('fx'),
        week,
        homeClubId: clubId,
        awayClubId: 'nat_opp',
        competition: 'national',
        competitionName: isFinal ? `${nation.tournamentName} · المواجهة الحاسمة` : `مباراة دولية · منتخب ${nation.name}`,
        played: false,
        opponentNameOverride: `منتخب ${oppName}`,
        opponentRatingOverride: randInt(74, 89),
      });
      continue;
    }

    // Regular league match
    const oppId = opponentsPool[leagueIdx % opponentsPool.length];
    const isHome = leagueIdx % 2 === 0;
    leagueIdx++;
    fixtures.push({
      id: uid('fx'),
      week,
      homeClubId: isHome ? clubId : oppId,
      awayClubId: isHome ? oppId : clubId,
      competition: 'league',
      competitionName: league.name,
      played: false,
    });
  }

  return fixtures;
}

export function createInitialSocialPosts(player: Player, club: Club): SocialPost[] {
  const posLabel = POSITION_LABELS[player.position];
  const ovr = calculateOVR(player.attributes, player.position);
  return [
    {
      id: uid('post'),
      authorName: 'فابريزيو رومانو',
      handle: '@FabrizioRomanoAR',
      roleLabel: 'خبير الانتقالات',
      verified: true,
      avatarInitials: 'FR',
      avatarColor: '#0284C7',
      content: `هير وي غو! ${club.name} يوقع رسمياً مع الموهبة الصاعدة ${player.name} (${player.age} عاماً · ${posLabel}). أرقام واعدة وتقييم أولي ${ovr}، أعين الكشافين تراقبه عن كثب!`,
      hashtag: '#هير_وي_غو',
      timestampLabel: 'الآن',
      week: 1,
      likes: randInt(1800, 6200),
      reposts: randInt(320, 1100),
      likedByMe: false,
      repostedByMe: false,
      replyOptions: [
        {
          id: 'r1',
          tone: 'متواضع',
          text: 'شكراً على التغطية، حان وقت العمل الجاد داخل الملعب.',
          followerDelta: 2400,
          fanLoveDelta: 5,
          managerTrustDelta: 4,
          egoDelta: -3,
        },
        {
          id: 'r2',
          tone: 'واثق',
          text: 'تذكروا هذا الاسم جيداً… هذه البداية فقط!',
          followerDelta: 5200,
          fanLoveDelta: 6,
          managerTrustDelta: -2,
          egoDelta: 8,
        },
        {
          id: 'r3',
          tone: 'طريف',
          text: 'يا فابريزيو حضّر «هير وي غو» ثانية بعد موسمين.',
          followerDelta: 6800,
          fanLoveDelta: 8,
          managerTrustDelta: 0,
          egoDelta: 5,
        },
      ],
    },
    {
      id: uid('post'),
      authorName: club.name,
      handle: `@${club.shortCode}Official`,
      roleLabel: 'الحساب الرسمي للنادي',
      verified: true,
      avatarInitials: club.shortCode.slice(0, 2),
      avatarColor: club.colors[0] === '#FFFFFF' ? '#1E293B' : club.colors[0],
      content: `أهلاً بك في عائلة ${club.name} يا ${player.name}! القميص رقم ${player.jerseyNumber} جاهز لكتابة التاريخ هذا الموسم.`,
      hashtag: `#${club.shortCode}`,
      timestampLabel: 'منذ ساعتين',
      week: 1,
      likes: randInt(900, 3200),
      reposts: randInt(140, 650),
      likedByMe: false,
      repostedByMe: false,
    },
    {
      id: uid('post'),
      authorName: 'مدرج الجماهير',
      handle: '@UltrasPulse',
      roleLabel: 'رابطة مشجعين',
      verified: false,
      avatarInitials: 'UP',
      avatarColor: '#F59E0B',
      content: `هل تعتقدون أن ${player.name} سيحجز مكاناً أساسياً سريعاً في تشكيلة ${club.name}؟ ننتظر أول ظهور له على أرض الملعب!`,
      hashtag: '#مسيرة_نجم',
      timestampLabel: 'منذ 5 ساعات',
      week: 1,
      likes: randInt(400, 1600),
      reposts: randInt(60, 280),
      likedByMe: false,
      repostedByMe: false,
    },
  ];
}

export function buildTopScorers(player: Player, leagueId: string) {
  const clubPeers = CLUBS.filter((c) => c.leagueId === leagueId);
  const fakeNames = ['لوكاس مارتينيز', 'سفيان بن رحمة', 'إبراهيم دياز', 'أمين غويري', 'ألكسندر إيزاك', 'يوسف النصيري', 'ماكسيميليان باير', 'روبن نيفيز', 'رافينيا', 'فيليب فودين'];
  const list = fakeNames.slice(0, 7).map((name, i) => ({
    name,
    clubId: clubPeers[i % clubPeers.length]?.id || player.contract.clubId,
    goals: 0,
    assists: 0,
    isPlayer: false,
  }));
  list.push({
    name: player.name,
    clubId: player.contract.clubId,
    goals: player.seasonStats.goals,
    assists: player.seasonStats.assists,
    isPlayer: true,
  });
  return list;
}

export function buildBallonDorRanking(player: Player): BallonDorCandidate[] {
  const club = CLUB_MAP[player.contract.clubId];
  const nation = NATION_MAP[player.nationId];
  const avgRating = player.seasonStats.appearances > 0 ? player.seasonStats.ratingsSum / player.seasonStats.appearances : 6.8;
  const leagueRep = LEAGUE_MAP[club.leagueId]?.reputation || 70;
  const playerScore = Math.round(
    (player.seasonStats.goals * 3.8 +
      player.seasonStats.assists * 2.9 +
      (avgRating - 6.0) * 18 +
      player.trophies.length * 10) *
      (0.55 + leagueRep / 150)
  );

  const rivals: BallonDorCandidate[] = WORLD_RIVAL_STARS.slice(0, 9).map((r, i) => {
    const rClub = CLUB_MAP[r.clubId];
    const baseGoals = Math.max(0, Math.round(player.seasonStats.appearances * (0.48 - i * 0.03) + randInt(0, 3)));
    const baseAssists = Math.max(0, Math.round(player.seasonStats.appearances * (0.28 - i * 0.015) + randInt(0, 2)));
    const rating = Number((7.8 - i * 0.09 + rand(-0.15, 0.15)).toFixed(1));
    const score = Math.round((baseGoals * 3.4 + baseAssists * 2.6 + (rating - 6.0) * 19) * (0.75 + (rClub?.reputation || 85) / 220));
    return {
      id: `rival_${i}`,
      name: r.name,
      clubName: rClub?.name || 'نادي عالمي',
      nationName: r.nationName,
      goals: baseGoals,
      assists: baseAssists,
      rating,
      trophies: i < 3 ? 1 : 0,
      score,
      isPlayer: false,
    };
  });

  rivals.push({
    id: 'player',
    name: player.name,
    clubName: club.name,
    nationName: nation.name,
    goals: player.seasonStats.goals,
    assists: player.seasonStats.assists,
    rating: Number(avgRating.toFixed(1)),
    trophies: player.trophies.length,
    score: playerScore,
    isPlayer: true,
  });

  return rivals.sort((a, b) => b.score - a.score);
}

export function createNewCareer(params: {
  name: string;
  jerseyNumber: number;
  age: number;
  nationId: string;
  position: Position;
  preferredFoot: 'يمين' | 'يسار' | 'كلتا القدمين';
  archetype: ArchetypeId;
  avatarId: string;
  startingClubId: string;
}): CareerState {
  const club = CLUB_MAP[params.startingClubId] || CLUBS[0];
  const league = LEAGUE_MAP[club.leagueId];
  const avatar = AVATAR_OPTIONS.find((a) => a.id === params.avatarId) || AVATAR_OPTIONS[0];
  const archetype = ARCHETYPES.find((a) => a.id === params.archetype) || ARCHETYPES[0];

  // Base attributes scaled slightly to starting club strength (so player feels relevant immediately!)
  const baseLevel = clamp(Math.round(club.rating * 0.72 + (params.age - 17) * 1.6), 58, 75);
  const attrs: PlayerAttributes = {
    pace: clamp(baseLevel + randInt(-3, 4), 48, 86),
    shooting: clamp(baseLevel + randInt(-3, 4), 45, 86),
    passing: clamp(baseLevel + randInt(-3, 4), 48, 86),
    dribbling: clamp(baseLevel + randInt(-3, 4), 48, 86),
    defending: clamp(baseLevel + randInt(-6, 2), 38, 86),
    physical: clamp(baseLevel + randInt(-3, 4), 50, 86),
    keeping: params.position === 'GK' ? clamp(baseLevel + 6, 62, 86) : randInt(22, 38),
  };

  // Position weighting
  if (['ST', 'LW', 'RW'].includes(params.position)) {
    attrs.shooting = clamp(attrs.shooting + 6, 55, 88);
    attrs.pace = clamp(attrs.pace + 5, 55, 88);
    attrs.defending = clamp(attrs.defending - 10, 32, 70);
  } else if (['CAM', 'CM'].includes(params.position)) {
    attrs.passing = clamp(attrs.passing + 6, 55, 88);
    attrs.dribbling = clamp(attrs.dribbling + 5, 55, 88);
  } else if (['CDM', 'CB'].includes(params.position)) {
    attrs.defending = clamp(attrs.defending + 10, 58, 88);
    attrs.physical = clamp(attrs.physical + 6, 58, 88);
    attrs.shooting = clamp(attrs.shooting - 8, 36, 72);
  } else if (['LB', 'RB'].includes(params.position)) {
    attrs.pace = clamp(attrs.pace + 7, 58, 88);
    attrs.defending = clamp(attrs.defending + 6, 54, 86);
  }

  // Apply archetype bonus
  for (const [k, v] of Object.entries(archetype.bonus)) {
    const key = k as keyof PlayerAttributes;
    attrs[key] = clamp(attrs[key] + (v ?? 0), 30, 90);
  }

  const ovr = calculateOVR(attrs, params.position);
  const startWage = expectedWeeklyWage(ovr, league.reputation);

  const player: Player = {
    name: params.name.trim() || 'رياض النجم',
    jerseyNumber: clamp(params.jerseyNumber || 10, 1, 99),
    age: params.age,
    birthYear: 2026 - params.age,
    nationId: params.nationId,
    position: params.position,
    preferredFoot: params.preferredFoot,
    archetype: params.archetype,
    avatarUrl: avatar.url,
    avatarClass: avatar.cropClass,
    attributes: attrs,
    potential: clamp(ovr + randInt(16, 26), 86, 97),
    form: 74,
    morale: 82,
    stamina: 100,
    managerTrust: 64,
    fanLove: 55,
    reputation: clamp(Math.round(league.reputation * 0.35 + ovr * 0.18), 22, 58),
    ego: 35,
    injuryWeeks: 0,
    injuryName: null,
    followers: randInt(4500, 14000),
    cash: Math.round(startWage * 8),
    skillPoints: 2,
    weeklyTrainingUsed: false,
    traits: [],
    agentId: 'local_agent',
    contract: {
      clubId: club.id,
      weeklyWage: startWage,
      yearsRemaining: 3,
      releaseClause: Math.max(4, Math.round((calculateMarketValueSeed(ovr, params.age) * 1.6) / 1_000_000)),
      role: 'regular',
      goalBonus: Math.max(400, Math.round(startWage * 0.12)),
      isLoan: false,
    },
    seasonStats: emptyStats(),
    careerStats: emptyStats(),
    trophies: [],
    ownedItems: [],
    activeSponsorIds: [],
    targetClubIds: [],
    isNationalCaptain: false,
    nationalCallup: ovr >= 72,
    hasRequestedTransfer: false,
  };

  const targetGoals = ['ST', 'LW', 'RW'].includes(params.position) ? 14 : ['CAM', 'CM'].includes(params.position) ? 8 : params.position === 'GK' ? 0 : 4;
  const targetAssists = ['CAM', 'LW', 'RW', 'CM'].includes(params.position) ? 9 : 4;

  const state: CareerState = {
    version: 1,
    createdAt: Date.now(),
    seasonNumber: 1,
    seasonYear: '2026/27',
    week: 1,
    totalWeeksPerSeason: 32,
    transferWindow: 'summer',
    player,
    standings: buildEmptyStandings(),
    fixtures: generateFixturesForSeason(club.id, player.nationId),
    offers: [],
    socialPosts: createInitialSocialPosts(player, club),
    history: [],
    pendingPressEvent: null,
    lastSeasonSummary: null,
    ballonDorRanking: buildBallonDorRanking(player),
    topScorers: buildTopScorers(player, club.leagueId),
    objective: {
      title:
        params.position === 'GK'
          ? 'تألق في موسمك الأول وحافظ على متوسط تقييم 7.0+'
          : `سجّل ${targetGoals} هدفاً واصنع ${targetAssists} تمريرات حاسمة هذا الموسم`,
      targetGoals,
      targetAssists,
      targetRating: 7.0,
      completed: false,
    },
    lastPostedWeek: 0,
    notificationsCount: 0,
    newsHeadlines: [
      `انطلاق موسم 2026/27 في ${league.name}`,
      `${player.name} يبدأ مشواره الاحترافي بقميص ${club.name}`,
    ],
  };

  return state;
}

function calculateMarketValueSeed(ovr: number, age: number): number {
  const ageFactor = age <= 21 ? 1.4 : 1.15;
  return Math.max(500_000, Math.pow(Math.max(1, ovr - 48), 2.5) * 400 * ageFactor);
}

export function emptyStats() {
  return {
    appearances: 0,
    starts: 0,
    goals: 0,
    assists: 0,
    cleanSheets: 0,
    yellowCards: 0,
    redCards: 0,
    manOfTheMatch: 0,
    ratingsSum: 0,
    internationalCaps: 0,
    internationalGoals: 0,
  };
}

// ---------- LIVE INTERACTIVE MATCH ENGINE ----------

function traitBonus(player: Player, kind: MatchChoice['kind'], isSetPiece = false): number {
  let b = 0;
  if (kind === 'shoot' && player.traits.includes('finesse_shot')) b += 7;
  if (kind === 'header' && player.traits.includes('clinical_head')) b += 9;
  if (kind === 'dribble' && player.traits.includes('flair_dribbler')) b += 8;
  if (kind === 'pass' && player.traits.includes('vision_pass')) b += 8;
  if (isSetPiece && player.traits.includes('set_piece_king')) b += 12;
  if (kind === 'tackle' && player.traits.includes('iron_tackle')) b += 8;
  if (kind === 'save' && player.traits.includes('cat_reflexes')) b += 10;
  if (player.traits.includes('speed_demon') && (kind === 'dribble' || kind === 'shoot')) b += 4;
  return b;
}

function chanceCalc(player: Player, attr: keyof PlayerAttributes, oppStrength: number, baseMod: number, kind: MatchChoice['kind'], isSetPiece = false): number {
  const statVal = player.attributes[attr];
  const staminaPenalty = player.stamina < 35 ? -14 : player.stamina < 55 ? -6 : 0;
  const formBonus = (player.form - 65) * 0.25;
  const raw = 50 + (statVal - oppStrength) * 0.95 + baseMod + staminaPenalty + formBonus + traitBonus(player, kind, isSetPiece);
  return clamp(Math.round(raw), 18, 95);
}

export function createLiveMatch(state: CareerState, fixture: Fixture): LiveMatchState {
  const player = state.player;
  const playerClub = CLUB_MAP[player.contract.clubId];
  const nation = NATION_MAP[player.nationId];
  const isNational = fixture.competition === 'national';
  const isPlayerHome = fixture.homeClubId === player.contract.clubId || isNational;

  const oppClub =
    fixture.homeClubId === player.contract.clubId ? CLUB_MAP[fixture.awayClubId] : CLUB_MAP[fixture.homeClubId];

  const homeName = isNational ? `منتخب ${nation.name}` : isPlayerHome ? playerClub.name : fixture.opponentNameOverride || oppClub?.name || 'الخصم';
  const awayName = isNational ? fixture.opponentNameOverride || 'المنتخب المنافس' : !isPlayerHome ? playerClub.name : fixture.opponentNameOverride || oppClub?.name || 'الخصم';
  const homeShort = isNational ? nation.code : isPlayerHome ? playerClub.shortCode : oppClub?.shortCode || 'OPP';
  const awayShort = isNational ? 'INT' : !isPlayerHome ? playerClub.shortCode : oppClub?.shortCode || 'OPP';
  const homeColors: [string, string] = isNational ? [nation.flagColors[0], nation.flagColors[1]] : isPlayerHome ? playerClub.colors : oppClub?.colors || ['#334155', '#94A3B8'];
  const awayColors: [string, string] = isNational ? ['#334155', '#E2E8F0'] : !isPlayerHome ? playerClub.colors : oppClub?.colors || ['#334155', '#94A3B8'];
  const homeCrest = isNational ? 'stripes' : isPlayerHome ? playerClub.crestPattern : oppClub?.crestPattern || 'solid';
  const awayCrest = isNational ? 'solid' : !isPlayerHome ? playerClub.crestPattern : oppClub?.crestPattern || 'solid';

  const oppStrength = fixture.opponentRatingOverride ?? oppClub?.rating ?? 72;
  const playerTeamStrength = isNational ? nation.strength : playerClub.rating;
  const isDerby = !isNational && !!oppClub && (playerClub.rivalId === oppClub.id || fixture.competition === 'continental' || fixture.competition === 'cup');

  const moments = generateMomentsForPlayer(player, oppStrength, isDerby);

  return {
    fixtureId: fixture.id,
    homeName,
    awayName,
    homeShort,
    awayShort,
    homeColors,
    awayColors,
    homeCrest,
    awayCrest,
    isPlayerHome,
    competitionName: fixture.competitionName,
    competition: fixture.competition,
    homeScore: 0,
    awayScore: 0,
    minute: 0,
    speed: 1,
    status: 'intro',
    momentsQueue: moments,
    activeMoment: null,
    pendingChoice: null,
    logs: [
      {
        minute: 0,
        text: `أجواء مشتعلة قبل صافرة البداية بين ${homeName} و${awayName} ضمن ${fixture.competitionName}!`,
        type: 'info',
      },
    ],
    playerGoals: 0,
    playerAssists: 0,
    playerRating: 6.4,
    playerYellows: 0,
    playerRed: false,
    stats: {
      possession: clamp(50 + Math.round((playerTeamStrength - oppStrength) * 0.8), 34, 68),
      homeShots: 0,
      awayShots: 0,
      homeOnTarget: 0,
      awayOnTarget: 0,
      passesCompleted: 0,
      tacklesWon: 0,
    },
    ballPos: { x: 50, y: 50 },
    lastBanner: null,
    opponentStrength: oppStrength,
    playerTeamStrength,
    isDerby,
  };
}

function generateMomentsForPlayer(player: Player, oppStrength: number, isDerby: boolean): MatchMoment[] {
  const pos = player.position;
  const count = isDerby ? 5 : 4;
  const minutes = [14, 31, 49, 68, 84].slice(0, count).map((m) => clamp(m + randInt(-4, 4), 7, 90));
  const moments: MatchMoment[] = [];

  for (let i = 0; i < minutes.length; i++) {
    const min = minutes[i];
    if (pos === 'GK') {
      moments.push({
        id: uid('mom'),
        minute: min,
        title: i % 2 === 0 ? 'انفراد خطير على مرماك!' : 'تصويبة صاروخية نحو الزاوية العليا!',
        context: 'المهاجم المنافس ينفرد بك وجهاً لوجه داخل منطقة الجزاء. ردة فعلك تحسم اللقطة.',
        type: 'gk_save',
        ballStart: { x: 24, y: 46 + randInt(-12, 12) },
        choices: [
          {
            id: 'gk1',
            label: 'ارتمِ بسرعة نحو الزاوية',
            description: 'تصدٍ خارق يعتمد على ردة فعلك',
            risk: 'متوسط',
            successChance: chanceCalc(player, 'keeping', oppStrength, 10, 'save'),
            attrKey: 'keeping',
            kind: 'save',
          },
          {
            id: 'gk2',
            label: 'تقدّم لغلق زاوية التسديد',
            description: 'استخدام ذكي للقوة البدنية والتمركز',
            risk: 'مرتفع',
            successChance: chanceCalc(player, 'physical', oppStrength, 4, 'save'),
            attrKey: 'physical',
            kind: 'save',
          },
          {
            id: 'gk3',
            label: 'أمسك الكرة بثبات وابنِ مرتدة',
            description: 'خيار آمن يبدأ هجمة سريعة لفريقك',
            risk: 'منخفض',
            successChance: chanceCalc(player, 'passing', oppStrength, 16, 'pass'),
            attrKey: 'passing',
            kind: 'pass',
          },
        ],
      });
      continue;
    }

    if (pos === 'CB' || pos === 'LB' || pos === 'RB' || pos === 'CDM') {
      const isAttackingMoment = i === 2 || (i === 4 && Math.random() < 0.55);
      if (!isAttackingMoment) {
        moments.push({
          id: uid('mom'),
          minute: min,
          title: 'هجمة مرتدة خطيرة للخصم!',
          context: 'مهاجم الخصم يقتحم نصف ملعبكم بسرعة عالية، أنت آخر خط دفاعي!',
          type: 'defense',
          ballStart: { x: 32, y: 50 + randInt(-18, 18) },
          choices: [
            {
              id: 'df1',
              label: 'تدخل انزلاقي حاسم',
              description: 'افتكاك قوي يقطع الهجمة تماماً (خطر بطاقة)',
              risk: 'مرتفع',
              successChance: chanceCalc(player, 'defending', oppStrength, 8, 'tackle'),
              attrKey: 'defending',
              kind: 'tackle',
            },
            {
              id: 'df2',
              label: 'تغطية المساحة ومزاحمة بالجسد',
              description: 'إغلاق زاوية التمرير بالهدوء والقوة',
              risk: 'منخفض',
              successChance: chanceCalc(player, 'physical', oppStrength, 14, 'tackle'),
              attrKey: 'physical',
              kind: 'tackle',
            },
            {
              id: 'df3',
              label: 'افتكاك وإطلاق تمريرة طويلة',
              description: 'تحويل الدفاع لهجمة مرتدة فورية',
              risk: 'متوسط',
              successChance: chanceCalc(player, 'passing', oppStrength, 4, 'pass'),
              attrKey: 'passing',
              kind: 'pass',
            },
          ],
        });
        continue;
      }
    }

    // Attacking / midfield key moments
    const roll = Math.random();
    if (i === 3 && roll < 0.42) {
      // Penalty kick interactive target grid!
      moments.push({
        id: uid('mom'),
        minute: min,
        title: 'ركلة جزاء حاسمة!',
        context: 'الحكم يشير لنقطة الجزاء! الجماهير تحبس أنفاسها… الكرة بين قدميك الآن.',
        type: 'penalty',
        ballStart: { x: 86, y: 50 },
        choices: [
          {
            id: 'pen1',
            label: 'اختر زاوية التسديد',
            description: 'صوّب بنفسك داخل المرمى لإسكانها الشباك!',
            risk: 'متوسط',
            successChance: chanceCalc(player, 'shooting', oppStrength - 8, 22, 'shoot', true),
            attrKey: 'shooting',
            kind: 'shoot',
            isTargetShot: true,
          },
          {
            id: 'pen2',
            label: 'تسديدة بانينكا خادعة',
            description: 'مغامرة جنونية ترفع حب الجماهير لو نجحت!',
            risk: 'مرتفع',
            successChance: chanceCalc(player, 'dribbling', oppStrength, 6, 'shoot', true),
            attrKey: 'dribbling',
            kind: 'shoot',
          },
        ],
      });
    } else if (roll < 0.65) {
      moments.push({
        id: uid('mom'),
        minute: min,
        title: 'انفراد صريح بالحارس!',
        context: 'تمريرة سحرية تضعك في مواجهة مباشرة مع حارس المرمى على مشارف منطقة الجزاء.',
        type: 'one_on_one',
        ballStart: { x: 78, y: 42 + randInt(-14, 16) },
        choices: [
          {
            id: 'att1',
            label: 'تسديدة مقوسة نحو الزاوية',
            description: 'اختر موضع التسديد بيدك لهدف تاريخي!',
            risk: 'متوسط',
            successChance: chanceCalc(player, 'shooting', oppStrength, 8, 'shoot'),
            attrKey: 'shooting',
            kind: 'shoot',
            isTargetShot: true,
          },
          {
            id: 'att2',
            label: 'مراوغة الحارس والانفراد بالشباك',
            description: 'مهارة فائقة تخدع الحارس وتلهب المدرجات',
            risk: 'مرتفع',
            successChance: chanceCalc(player, 'dribbling', oppStrength, 2, 'dribble'),
            attrKey: 'dribbling',
            kind: 'dribble',
          },
          {
            id: 'att3',
            label: 'تمريرة عرضية لزميلك الخالي',
            description: 'فرصة مضمونة لصناعة هدف حاسم',
            risk: 'منخفض',
            successChance: chanceCalc(player, 'passing', oppStrength, 16, 'pass'),
            attrKey: 'passing',
            kind: 'pass',
          },
        ],
      });
    } else if (roll < 0.85) {
      moments.push({
        id: uid('mom'),
        minute: min,
        title: 'مخالفة مباشرة على مشارف المنطقة',
        context: 'المسافة مثالية 22 متراً عن المرمى، والحائط البشري يحاول إغلاق الزاوية.',
        type: 'free_kick',
        ballStart: { x: 72, y: 55 + randInt(-14, 10) },
        choices: [
          {
            id: 'fk1',
            label: 'تسديدة مباشرة فوق الحائط',
            description: 'اختر الزاوية المناسبة في المرمى!',
            risk: 'مرتفع',
            successChance: chanceCalc(player, 'shooting', oppStrength, -2, 'shoot', true),
            attrKey: 'shooting',
            kind: 'shoot',
            isTargetShot: true,
          },
          {
            id: 'fk2',
            label: 'عرضية متقنة لرأس المهاجم',
            description: 'أسيست رائع لو ارتقى زميلك بشكل مثالي',
            risk: 'منخفض',
            successChance: chanceCalc(player, 'passing', oppStrength, 14, 'pass'),
            attrKey: 'passing',
            kind: 'pass',
          },
          {
            id: 'fk3',
            label: 'خدعة سريعة وتوغل بالسرعة',
            description: 'مباغتة الدفاع بانطلاقة سريعة',
            risk: 'متوسط',
            successChance: chanceCalc(player, 'pace', oppStrength, 6, 'dribble'),
            attrKey: 'pace',
            kind: 'dribble',
          },
        ],
      });
    } else {
      moments.push({
        id: uid('mom'),
        minute: min,
        title: 'عرضية عالية داخل منطقة الست ياردات',
        context: 'زميلك يرفع كرة مقوسة مثالية نحو القائم البعيد وسط زحمة المدافعين!',
        type: 'header',
        ballStart: { x: 85, y: 48 },
        choices: [
          {
            id: 'hd1',
            label: 'رأسية صاروخية في الشباك',
            description: 'الارتقاء فوق المدافعين بقوتك البدنية',
            risk: 'متوسط',
            successChance: chanceCalc(player, 'physical', oppStrength, 6, 'header'),
            attrKey: 'physical',
            kind: 'header',
          },
          {
            id: 'hd2',
            label: 'تحويل بالرأس لزميل قريب',
            description: 'صناعة ذكية لهدف جماعي',
            risk: 'منخفض',
            successChance: chanceCalc(player, 'passing', oppStrength, 16, 'pass'),
            attrKey: 'passing',
            kind: 'pass',
          },
          {
            id: 'hd3',
            label: 'مقصية خلفية للتاريخ!',
            description: 'مخاطرة قصوى لكنها هدف الموسم لو دخلت',
            risk: 'مرتفع',
            successChance: chanceCalc(player, 'dribbling', oppStrength, -10, 'shoot'),
            attrKey: 'dribbling',
            kind: 'shoot',
          },
        ],
      });
    }
  }

  return moments;
}

export function resolveMatchChoice(
  match: LiveMatchState,
  playerName: string,
  choice: MatchChoice,
  shotZoneBonus = 0,
  forcedSuccess?: boolean
): LiveMatchState {
  const m: LiveMatchState = JSON.parse(JSON.stringify(match));
  const chance = clamp(choice.successChance + shotZoneBonus, 12, 97);
  const success = forcedSuccess !== undefined ? forcedSuccess : Math.random() * 100 <= chance;
  const min = m.activeMoment?.minute ?? m.minute;

  const addTeamGoal = () => {
    if (m.isPlayerHome) m.homeScore++;
    else m.awayScore++;
  };
  const addOppGoal = () => {
    if (m.isPlayerHome) m.awayScore++;
    else m.homeScore++;
  };
  const addTeamShot = (onTarget: boolean) => {
    if (m.isPlayerHome) {
      m.stats.homeShots++;
      if (onTarget) m.stats.homeOnTarget++;
    } else {
      m.stats.awayShots++;
      if (onTarget) m.stats.awayOnTarget++;
    }
  };
  const addOppShot = (onTarget: boolean) => {
    if (m.isPlayerHome) {
      m.stats.awayShots++;
      if (onTarget) m.stats.awayOnTarget++;
    } else {
      m.stats.homeShots++;
      if (onTarget) m.stats.homeOnTarget++;
    }
  };

  if (choice.kind === 'shoot' || choice.kind === 'header' || choice.kind === 'dribble') {
    addTeamShot(success || Math.random() < 0.5);
    if (success) {
      addTeamGoal();
      m.playerGoals++;
      m.playerRating = clamp(Number((m.playerRating + 0.95).toFixed(1)), 4.0, 10.0);
      m.ballPos = { x: 96, y: 50 };
      const phrasing =
        choice.kind === 'header'
          ? `جوووول! ${playerName} يطير فوق الجميع ويسجل رأسية لا تُصد!`
          : choice.kind === 'dribble'
          ? `يا له من هدف خرافي! ${playerName} يراوغ الحارس بهدوء ويهز الشباك!`
          : `جوووول عالمي! ${playerName} يسكن الكرة في الزاوية القاتلة والمدرجات تنفجر!`;
      m.logs.unshift({ minute: min, text: phrasing, type: 'goal' });
      m.lastBanner = { text: `هدف رائع من ${playerName}!`, tone: 'emerald' };
    } else {
      m.playerRating = clamp(Number((m.playerRating - 0.15).toFixed(1)), 4.0, 10.0);
      m.ballPos = { x: 92, y: 32 };
      const missText = pick([
        `يا خسارة! تسديدة ${playerName} ترتطم بالعارضة وتخرج وسط حسرة الجماهير.`,
        `تصدٍ مذهل من حارس الخصم يمنع ${playerName} من تسجيل هدف محقق.`,
        `${playerName} يسدد بقوة لكن الكرة تمر بمحاذاة القائم الأيمن.`,
      ]);
      m.logs.unshift({ minute: min, text: missText, type: 'miss' });
      m.lastBanner = { text: 'فرصة ضائعة بفارق سنتيمترات!', tone: 'amber' };
    }
  } else if (choice.kind === 'pass') {
    m.stats.passesCompleted += 4;
    if (success) {
      addTeamGoal();
      addTeamShot(true);
      m.playerAssists++;
      m.playerRating = clamp(Number((m.playerRating + 0.72).toFixed(1)), 4.0, 10.0);
      m.ballPos = { x: 94, y: 52 };
      m.logs.unshift({
        minute: min,
        text: `أسيست سحري! تمريرة ذهبية من ${playerName} تترجم مباشرة إلى هدف رائع!`,
        type: 'assist',
      });
      m.lastBanner = { text: `تمريرة حاسمة من ${playerName}!`, tone: 'emerald' };
    } else {
      m.playerRating = clamp(Number((m.playerRating - 0.1).toFixed(1)), 4.0, 10.0);
      m.logs.unshift({ minute: min, text: `مدافع الخصم يعترض تمريرة ${playerName} في اللحظة الأخيرة.`, type: 'miss' });
      m.lastBanner = { text: 'الخصم يقطع التمريرة', tone: 'slate' };
    }
  } else if (choice.kind === 'tackle') {
    if (success) {
      m.stats.tacklesWon += 2;
      m.playerRating = clamp(Number((m.playerRating + 0.55).toFixed(1)), 4.0, 10.0);
      m.ballPos = { x: 45, y: 52 };
      m.logs.unshift({ minute: min, text: `تدخل بطولي! ${playerName} يفتك الكرة وينقذ فريقه من هدف مؤكد!`, type: 'save' });
      m.lastBanner = { text: 'افتكاك دفاعي ممتاز!', tone: 'emerald' };
    } else {
      addOppShot(true);
      if (Math.random() < 0.38) {
        m.playerYellows++;
        m.logs.unshift({ minute: min, text: `بطاقة صفراء لـ ${playerName} بعد تدخل متأخر على المهاجم.`, type: 'card_yellow' });
      }
      if (Math.random() < 0.52) {
        addOppGoal();
        m.playerRating = clamp(Number((m.playerRating - 0.45).toFixed(1)), 4.0, 10.0);
        m.logs.unshift({ minute: min, text: `هدف للخصم بعد تجاوز خط الدفاع.`, type: 'opp_goal' });
        m.lastBanner = { text: 'الخصم يسجل!', tone: 'rose' };
      } else {
        m.logs.unshift({ minute: min, text: `الخصم ينجح في التسديد لكن الحارس ينقذ الموقف!`, type: 'save' });
        m.lastBanner = { text: 'الحارس ينقذ الشباك', tone: 'amber' };
      }
    }
  } else if (choice.kind === 'save') {
    addOppShot(true);
    if (success) {
      m.stats.tacklesWon++;
      m.playerRating = clamp(Number((m.playerRating + 0.78).toFixed(1)), 4.0, 10.0);
      m.ballPos = { x: 10, y: 50 };
      m.logs.unshift({ minute: min, text: `تصدٍ أسطوري من ${playerName}! الحارس يحافظ على نظافة الشباك بإنقاذ إعجازي!`, type: 'save' });
      m.lastBanner = { text: `إنقاذ بطولي من ${playerName}!`, tone: 'emerald' };
    } else {
      addOppGoal();
      m.playerRating = clamp(Number((m.playerRating - 0.45).toFixed(1)), 4.0, 10.0);
      m.logs.unshift({ minute: min, text: `هدف في مرمى فريقك… تسديدة قوية لم يتمكن ${playerName} من صدها.`, type: 'opp_goal' });
      m.lastBanner = { text: 'هدف في مرمانا', tone: 'rose' };
    }
  }

  m.activeMoment = null;
  m.pendingChoice = null;
  m.status = 'running';
  return m;
}

export function advanceLiveMatchTick(match: LiveMatchState, step = 2): LiveMatchState {
  if (match.status !== 'running') return match;
  const m: LiveMatchState = JSON.parse(JSON.stringify(match));
  const prevMin = m.minute;
  m.minute = Math.min(90, m.minute + step);

  // Subtle background ball drift
  m.ballPos = {
    x: clamp(50 + Math.round(rand(-32, 32)), 14, 86),
    y: clamp(50 + Math.round(rand(-32, 32)), 14, 86),
  };

  // Check for key moment
  const nextMoment = m.momentsQueue.find((mm) => mm.minute > prevMin && mm.minute <= m.minute);
  if (nextMoment) {
    m.minute = nextMoment.minute;
    m.activeMoment = nextMoment;
    m.momentsQueue = m.momentsQueue.filter((mm) => mm.id !== nextMoment.id);
    m.ballPos = nextMoment.ballStart;
    m.status = 'moment';
    return m;
  }

  // Random ambient match events
  const strengthDiff = m.playerTeamStrength - m.opponentStrength;
  const eventRoll = Math.random();
  if (eventRoll < 0.032) {
    const oppScoresChance = clamp(0.46 - strengthDiff * 0.012, 0.18, 0.72);
    if (Math.random() < oppScoresChance) {
      if (m.isPlayerHome) {
        m.awayScore++;
        m.stats.awayShots++;
        m.stats.awayOnTarget++;
      } else {
        m.homeScore++;
        m.stats.homeShots++;
        m.stats.homeOnTarget++;
      }
      m.logs.unshift({ minute: m.minute, text: `هدف للمنافس من هجمة منظمة في الدقيقة ${m.minute}.`, type: 'opp_goal' });
      m.lastBanner = { text: 'المنافس يهز الشباك', tone: 'rose' };
    } else {
      if (m.isPlayerHome) {
        m.homeScore++;
        m.stats.homeShots++;
        m.stats.homeOnTarget++;
      } else {
        m.awayScore++;
        m.stats.awayShots++;
        m.stats.awayOnTarget++;
      }
      m.logs.unshift({ minute: m.minute, text: `جوووول لزميلك في الفريق بعد جملة تكتيكية جميلة!`, type: 'goal' });
      m.lastBanner = { text: 'هدف لفريقك!', tone: 'emerald' };
    }
  } else if (eventRoll < 0.09) {
    m.stats.passesCompleted += randInt(2, 5);
  }

  if (m.minute >= 90) {
    m.status = 'finished';
    if (m.playerRating >= 7.8) {
      m.logs.unshift({ minute: 90, text: `صافرة النهاية! أداء استثنائي وتقييم رائع (${m.playerRating.toFixed(1)})!`, type: 'motm' });
    } else {
      m.logs.unshift({ minute: 90, text: `صافرة النهاية! النتيجة النهائية: ${m.homeName} ${m.homeScore} - ${m.awayScore} ${m.awayName}.`, type: 'info' });
    }
  }

  return m;
}

export function quickSimulateFixture(state: CareerState, fixture: Fixture): LiveMatchState {
  let m = createLiveMatch(state, fixture);
  m.status = 'running';
  while (m.status !== 'finished') {
    if (m.status === 'moment' && m.activeMoment) {
      const best = [...m.activeMoment.choices].sort((a, b) => b.successChance - a.successChance)[0];
      m = resolveMatchChoice(m, state.player.name, best, 0);
    } else {
      m = advanceLiveMatchTick(m, 3);
    }
  }
  return m;
}

// ---------- APPLY MATCH & ADVANCE WEEK ----------

export function applyMatchResultAndAdvance(state: CareerState, result: LiveMatchState): { nextState: CareerState; alerts: string[] } {
  const s: CareerState = JSON.parse(JSON.stringify(state));
  const alerts: string[] = [];
  const p = s.player;
  const club = CLUB_MAP[p.contract.clubId];
  const league = LEAGUE_MAP[club.leagueId];

  const fixture = s.fixtures.find((f) => f.id === result.fixtureId);
  if (fixture) {
    fixture.played = true;
    fixture.homeScore = result.homeScore;
    fixture.awayScore = result.awayScore;
    fixture.playerPlayed = true;
    fixture.playerRating = result.playerRating;
    fixture.playerGoals = result.playerGoals;
    fixture.playerAssists = result.playerAssists;
  }

  const teamScore = result.isPlayerHome ? result.homeScore : result.awayScore;
  const oppScore = result.isPlayerHome ? result.awayScore : result.homeScore;
  const won = teamScore > oppScore;
  const draw = teamScore === oppScore;

  // Update player stats
  p.seasonStats.appearances++;
  p.seasonStats.starts++;
  p.seasonStats.goals += result.playerGoals;
  p.seasonStats.assists += result.playerAssists;
  p.seasonStats.yellowCards += result.playerYellows;
  p.seasonStats.ratingsSum += result.playerRating;
  p.careerStats.appearances++;
  p.careerStats.starts++;
  p.careerStats.goals += result.playerGoals;
  p.careerStats.assists += result.playerAssists;
  p.careerStats.yellowCards += result.playerYellows;
  p.careerStats.ratingsSum += result.playerRating;

  if (oppScore === 0) {
    p.seasonStats.cleanSheets++;
    p.careerStats.cleanSheets++;
  }
  const isMotm = result.playerRating >= 8.2 || result.playerGoals >= 2;
  if (isMotm) {
    p.seasonStats.manOfTheMatch++;
    p.careerStats.manOfTheMatch++;
    alerts.push('حصلت على جائزة رجل المباراة!');
  }
  if (result.competition === 'national') {
    p.seasonStats.internationalCaps++;
    p.seasonStats.internationalGoals += result.playerGoals;
    p.careerStats.internationalCaps++;
    p.careerStats.internationalGoals += result.playerGoals;
    p.nationalCallup = true;
  }

  // Update morale, form, trust, fans, followers, stamina
  const staminaDrain = p.traits.includes('engine_lungs') ? 14 : 20;
  p.stamina = clamp(p.stamina - staminaDrain, 15, 100);
  p.form = clamp(Math.round(p.form + (result.playerRating - 6.7) * 8 + (won ? 4 : draw ? 0 : -4)), 25, 99);
  p.morale = clamp(p.morale + (won ? 6 : draw ? 1 : -5) + (result.playerGoals > 0 ? 4 : 0), 20, 100);
  p.managerTrust = clamp(p.managerTrust + (result.playerRating >= 7.5 ? 5 : result.playerRating >= 6.8 ? 2 : -3), 10, 100);
  p.fanLove = clamp(p.fanLove + (result.playerGoals * 3 + result.playerAssists * 2 + (won ? 2 : -2)), 10, 100);
  p.reputation = clamp(p.reputation + (result.playerGoals >= 2 ? 3 : isMotm ? 2 : result.competition === 'continental' && won ? 2 : 0.4), 15, 99);
  p.reputation = Math.round(p.reputation * 10) / 10;

  // Skill points milestone
  if (result.playerGoals >= 2 || isMotm) {
    p.skillPoints++;
  }

  // Follower boost!
  const followerGain = Math.round(
    (result.playerGoals * 8500 + result.playerAssists * 5000 + (isMotm ? 14000 : 1800)) *
      (0.7 + p.reputation / 70) *
      (result.competition === 'continental' || result.competition === 'national' ? 1.8 : 1)
  );
  p.followers += followerGain;

  // Bonuses & weekly wages
  const bonuses = getPlayerBonuses(p);
  const goalBonusCash = result.playerGoals * p.contract.goalBonus;
  const netWeekly = p.contract.weeklyWage + bonuses.sponsorIncome + bonuses.weeklyPassive - bonuses.weeklyUpkeep + goalBonusCash;
  p.cash += netWeekly;

  if (goalBonusCash > 0) {
    alerts.push(`مكافأة أهداف: +€${goalBonusCash.toLocaleString()}`);
  }

  // Update league standings for player's league + ALL other leagues!
  if (fixture && fixture.competition === 'league') {
    recordStandingResult(s.standings[club.leagueId], fixture.homeClubId, fixture.awayClubId, result.homeScore, result.awayScore);
  }
  simulateAllWorldLeaguesRound(s, fixture?.competition === 'league' ? club.leagueId : null, club.id);

  // Check cup/continental final trophies immediately!
  if (fixture && fixture.competition === 'cup' && fixture.week === 31 && won) {
    p.trophies.push({ id: uid('tr'), name: `كأس ${league.country}`, season: s.seasonYear, clubName: club.name, type: 'cup' });
    alerts.push(`مبروك! تُوّجت بلقب كأس ${league.country}!`);
  }
  if (fixture && fixture.competition === 'continental' && fixture.week === 29 && won) {
    p.trophies.push({ id: uid('tr'), name: league.continentalCup, season: s.seasonYear, clubName: club.name, type: 'continental' });
    p.reputation = clamp(p.reputation + 8, 15, 99);
    p.followers += 280_000;
    alerts.push(`تاريخي!! فزت بلقب ${league.continentalCup}!`);
  }
  if (fixture && fixture.competition === 'national' && fixture.week === 32 && won) {
    const nation = NATION_MAP[p.nationId];
    p.trophies.push({ id: uid('tr'), name: nation.tournamentName, season: s.seasonYear, clubName: `منتخب ${nation.name}`, type: 'world' });
    p.reputation = clamp(p.reputation + 10, 15, 99);
    p.followers += 450_000;
    alerts.push(`بطل القارة مع منتخب ${nation.name}!`);
  }

  // Update top scorers & Ballon d'Or
  updateLeaderboards(s, result.playerGoals, result.playerAssists);

  // Check season objective
  if (!s.objective.completed) {
    const avg = p.seasonStats.appearances > 0 ? p.seasonStats.ratingsSum / p.seasonStats.appearances : 0;
    if (
      p.seasonStats.goals >= s.objective.targetGoals &&
      p.seasonStats.assists >= s.objective.targetAssists &&
      avg >= s.objective.targetRating - 0.2
    ) {
      s.objective.completed = true;
      p.skillPoints += 2;
      p.managerTrust = clamp(p.managerTrust + 12, 0, 100);
      p.cash += Math.round(p.contract.weeklyWage * 6);
      alerts.push('حققت هدف الموسم! +2 نقاط مهارة ومكافأة مالية!');
    }
  }

  // Reactive social post after match
  s.socialPosts.unshift(generatePostMatchSocialPost(s, result, won, draw, isMotm));
  if (s.socialPosts.length > 40) s.socialPosts = s.socialPosts.slice(0, 40);

  // Advance week & passive recovery
  s.week++;
  p.weeklyTrainingUsed = false;
  p.stamina = clamp(p.stamina + 10 + bonuses.staminaRecovery, 20, 100);
  s.transferWindow = getTransferWindowForWeek(s.week);

  // Injury chance if low stamina
  if (p.injuryWeeks === 0 && p.stamina < 30 && Math.random() * 100 < 14 * (1 - bonuses.injuryShield / 100)) {
    p.injuryWeeks = randInt(1, 3);
    p.injuryName = pick(['شد عضلي خفيف', 'إجهاد في الفخذ', 'التواء بسيط في الكاحل']);
    alerts.push(`إصابة: ${p.injuryName} (${p.injuryWeeks} أسابيع)`);
  }

  // Transfer offers generation
  const shouldGenerateOffer =
    s.transferWindow !== 'closed' || p.hasRequestedTransfer || (p.targetClubIds.length > 0 && Math.random() < 0.35);
  if (shouldGenerateOffer && s.offers.filter((o) => o.status === 'pending').length < 4 && (Math.random() < 0.52 || p.hasRequestedTransfer)) {
    const newOffer = generateTransferOffer(s);
    if (newOffer) {
      s.offers.unshift(newOffer);
      alerts.push(`عرض انتقال جديد من ${CLUB_MAP[newOffer.clubId].name}!`);
      s.socialPosts.unshift(generateTransferRumorPost(s, newOffer));
    }
  }

  // Occasional press conference event
  if (!s.pendingPressEvent && s.week > 2 && s.week < s.totalWeeksPerSeason && Math.random() < 0.24) {
    s.pendingPressEvent = pick(PRESS_EVENTS);
  }

  // Check if season ended!
  if (s.week > s.totalWeeksPerSeason) {
    const summary = finalizeSeason(s);
    s.lastSeasonSummary = summary;
  }

  return { nextState: s, alerts };
}

export function advanceInjuryWeek(state: CareerState): { nextState: CareerState; alerts: string[] } {
  const s: CareerState = JSON.parse(JSON.stringify(state));
  const p = s.player;
  const alerts: string[] = [];

  if (p.injuryWeeks > 0) {
    p.injuryWeeks--;
    if (p.injuryWeeks === 0) {
      p.injuryName = null;
      alerts.push('تعافيت تماماً من الإصابة وأصبحت جاهزاً للملاعب!');
    }
  }

  // Simulate current fixture without player
  const fx = s.fixtures.find((f) => f.week === s.week && !f.played);
  if (fx) {
    const home = CLUB_MAP[fx.homeClubId]?.rating ?? fx.opponentRatingOverride ?? 75;
    const away = CLUB_MAP[fx.awayClubId]?.rating ?? fx.opponentRatingOverride ?? 75;
    fx.played = true;
    fx.homeScore = Math.max(0, Math.round(rand(0, 2.8) + (home - away) * 0.04));
    fx.awayScore = Math.max(0, Math.round(rand(0, 2.6) + (away - home) * 0.04));
    fx.playerPlayed = false;
    if (fx.competition === 'league') {
      recordStandingResult(s.standings[CLUB_MAP[p.contract.clubId].leagueId], fx.homeClubId, fx.awayClubId, fx.homeScore, fx.awayScore);
    }
  }

  simulateAllWorldLeaguesRound(s, null, p.contract.clubId);
  const bonuses = getPlayerBonuses(p);
  p.cash += p.contract.weeklyWage + bonuses.sponsorIncome + bonuses.weeklyPassive - bonuses.weeklyUpkeep;
  p.stamina = clamp(p.stamina + 28 + bonuses.staminaRecovery, 20, 100);
  p.weeklyTrainingUsed = false;
  s.week++;
  s.transferWindow = getTransferWindowForWeek(s.week);

  if (s.week > s.totalWeeksPerSeason) {
    s.lastSeasonSummary = finalizeSeason(s);
  }
  return { nextState: s, alerts };
}

function recordStandingResult(table: LeagueStanding[], homeId: string, awayId: string, hs: number, as: number) {
  if (!table) return;
  const h = table.find((r) => r.clubId === homeId);
  const a = table.find((r) => r.clubId === awayId);
  if (!h || !a) return;
  h.played++;
  a.played++;
  h.gf += hs;
  h.ga += as;
  a.gf += as;
  a.ga += hs;
  if (hs > as) {
    h.won++;
    h.points += 3;
    a.lost++;
  } else if (hs < as) {
    a.won++;
    a.points += 3;
    h.lost++;
  } else {
    h.drawn++;
    a.drawn++;
    h.points++;
    a.points++;
  }
}

function simulateAllWorldLeaguesRound(state: CareerState, skipLeagueId: string | null, playerClubId: string) {
  for (const league of LEAGUES) {
    const table = state.standings[league.id];
    if (!table) continue;
    const pool = table
      .filter((r) => !(league.id === skipLeagueId && r.clubId === playerClubId))
      .map((r) => r.clubId)
      .sort(() => Math.random() - 0.5);

    for (let i = 0; i + 1 < pool.length; i += 2) {
      const c1 = CLUB_MAP[pool[i]];
      const c2 = CLUB_MAP[pool[i + 1]];
      if (!c1 || !c2) continue;
      if (c1.id === playerClubId || c2.id === playerClubId) continue;
      const diff = (c1.rating - c2.rating) * 0.05;
      const hs = Math.max(0, Math.round(rand(0, 2.7) + diff + 0.25));
      const as = Math.max(0, Math.round(rand(0, 2.5) - diff));
      recordStandingResult(table, c1.id, c2.id, hs, as);
    }
  }
}

function updateLeaderboards(state: CareerState, pGoals: number, pAssists: number) {
  for (const scorer of state.topScorers) {
    if (scorer.isPlayer) {
      scorer.goals = state.player.seasonStats.goals;
      scorer.assists = state.player.seasonStats.assists;
    } else {
      if (Math.random() < 0.42) scorer.goals++;
      if (Math.random() < 0.28) scorer.assists++;
    }
  }
  state.topScorers.sort((a, b) => b.goals - a.goals || b.assists - a.assists);
  state.ballonDorRanking = buildBallonDorRanking(state.player);
  void pGoals;
  void pAssists;
}

function generatePostMatchSocialPost(
  state: CareerState,
  result: LiveMatchState,
  won: boolean,
  draw: boolean,
  isMotm: boolean
): SocialPost {
  const p = state.player;
  const author = pick(JOURNALIST_ACCOUNTS);
  let content: string;
  let hashtag = '#مسيرة_نجم';

  if (result.playerGoals >= 3) {
    content = `هاتريك تاريخي!! ${p.name} يمطر الشباك بـ ${result.playerGoals} أهداف ويسرق الأضواء بتقييم خيالي ${result.playerRating.toFixed(1)}/10 في مباراة ${result.homeName} × ${result.awayName}!`;
    hashtag = '#هاتريك_الأسطورة';
  } else if (result.playerGoals === 2) {
    content = `ثنائية نارية من ${p.name}! النجم المتألق يقود فريقه بتقييم ${result.playerRating.toFixed(1)} ويثبت أنه أحد أخطر اللاعبين حالياً.`;
    hashtag = '#رجل_المباراة';
  } else if (result.playerGoals === 1) {
    content = `${p.name} يواصل التسجيل ويهز الشباك أمام ${result.isPlayerHome ? result.awayName : result.homeName}! النهاية: ${result.homeScore}-${result.awayScore}.`;
  } else if (result.playerAssists >= 1) {
    content = `لمسات ساحرة من ${p.name}! صنع ${result.playerAssists} تمريرة حاسمة ونال تقييم ${result.playerRating.toFixed(1)}/10.`;
    hashtag = '#صانع_الألعاب';
  } else if (won && isMotm) {
    content = `أداء متكامل من ${p.name} في فوز كبير (${result.homeScore}-${result.awayScore})! الجماهير تصفق له وقوفاً بعد صافرة النهاية.`;
  } else if (!won && !draw) {
    content = `خسارة صعبة (${result.homeScore}-${result.awayScore})، لكن ${p.name} حاول بكل قوته. كيف تقيّمون أداء الفريق اليوم؟`;
    hashtag = '#التعويض_قادم';
  } else {
    content = `تعادل مثير (${result.homeScore}-${result.awayScore}) بين ${result.homeName} و${result.awayName}. ${p.name} خرج بتقييم ${result.playerRating.toFixed(1)}/10.`;
  }

  const baseLikes = Math.round((p.followers * 0.04 + randInt(300, 1500)) * (result.playerGoals >= 2 ? 2.2 : 1));
  return {
    id: uid('post'),
    authorName: author.name,
    handle: author.handle,
    roleLabel: author.role,
    verified: true,
    avatarInitials: author.initials,
    avatarColor: author.color,
    content,
    hashtag,
    timestampLabel: `الأسبوع ${state.week}`,
    week: state.week,
    likes: baseLikes,
    reposts: Math.round(baseLikes * 0.22),
    likedByMe: false,
    repostedByMe: false,
    replyOptions: [
      {
        id: 'mr1',
        tone: 'متواضع',
        text: 'شكراً لكل الجماهير، النقاط الأهم هي فرحة الفريق.',
        followerDelta: Math.round(2500 + p.reputation * 120),
        fanLoveDelta: 4,
        managerTrustDelta: 3,
        egoDelta: -2,
      },
      {
        id: 'mr2',
        tone: 'واثق',
        text: 'القادم أكبر بكثير… ترقبوا القمة القادمة!',
        followerDelta: Math.round(5200 + p.reputation * 260),
        fanLoveDelta: 5,
        managerTrustDelta: -1,
        egoDelta: 5,
      },
      {
        id: 'mr3',
        tone: 'طريف',
        text: 'الكرة اليوم كانت تسمع الكلام جيداً!',
        followerDelta: Math.round(6400 + p.reputation * 310),
        fanLoveDelta: 7,
        managerTrustDelta: 0,
        egoDelta: 3,
      },
    ],
  };
}

function generateTransferRumorPost(state: CareerState, offer: TransferOffer): SocialPost {
  const club = CLUB_MAP[offer.clubId];
  return {
    id: uid('post'),
    authorName: 'فابريزيو رومانو',
    handle: '@FabrizioRomanoAR',
    roleLabel: 'خبير الانتقالات',
    verified: true,
    avatarInitials: 'FR',
    avatarColor: '#0284C7',
    content: `عاجل | ${club.name} يفتح محادثات رسمية للتعاقد مع ${state.player.name}! ${offer.type === 'loan' ? 'العرض بنظام الإعارة' : `القيمة التقريبية €${offer.transferFee}M`}. القرار الآن بيد اللاعب!`,
    hashtag: '#الميركاتو',
    timestampLabel: `الأسبوع ${state.week}`,
    week: state.week,
    likes: Math.round(state.player.followers * 0.06 + randInt(1200, 4800)),
    reposts: randInt(500, 2600),
    likedByMe: false,
    repostedByMe: false,
  };
}

export function generateTransferOffer(state: CareerState): TransferOffer | null {
  const p = state.player;
  const currentClub = CLUB_MAP[p.contract.clubId];
  const ovr = calculateOVR(p.attributes, p.position);
  const agent = AGENTS.find((a) => a.id === p.agentId) || AGENTS[0];
  const maxRating = agent.unlocksEliteClubs ? 95 : Math.min(89, ovr + 14);

  // Prioritize clubs player expressed interest in!
  let candidates: Club[] = [];
  if (p.targetClubIds.length > 0 && Math.random() < 0.65) {
    candidates = p.targetClubIds
      .map((id) => CLUB_MAP[id])
      .filter((c): c is Club => !!c && c.id !== currentClub.id && c.rating <= maxRating + 4);
  }
  if (candidates.length === 0) {
    candidates = CLUBS.filter(
      (c) =>
        c.id !== currentClub.id &&
        c.rating >= Math.max(63, ovr - 8) &&
        c.rating <= maxRating
    );
  }
  if (candidates.length === 0) return null;

  const target = pick(candidates);
  const marketValM = Math.max(1, Math.round(calculateMarketValue(p) / 1_000_000));
  const isRenewal = Math.random() < 0.16 && !p.hasRequestedTransfer;
  const finalClub = isRenewal ? currentClub : target;
  const isLoan = !isRenewal && p.age <= 22 && Math.random() < 0.22;

  const targetLeague = LEAGUE_MAP[finalClub.leagueId];
  const wage = Math.round(
    expectedWeeklyWage(ovr, targetLeague.reputation) *
      (1 + agent.bonusWagePct / 100) *
      rand(0.95, 1.28) /
      100
  ) * 100;

  return {
    id: uid('off'),
    clubId: finalClub.id,
    type: isRenewal ? 'renewal' : isLoan ? 'loan' : 'transfer',
    transferFee: isRenewal || isLoan ? 0 : Math.round(marketValM * rand(0.9, 1.25)),
    weeklyWage: Math.max(p.contract.weeklyWage + 800, wage),
    years: isLoan ? 1 : randInt(2, 5),
    role: ovr >= finalClub.rating - 1 ? 'star' : ovr >= finalClub.rating - 6 ? 'regular' : 'rotation',
    releaseClause: Math.max(6, Math.round(marketValM * 2.1)),
    goalBonus: Math.max(600, Math.round(wage * 0.14)),
    expiresWeek: state.week + 4,
    patience: 100,
    status: 'pending',
    message: isRenewal
      ? `إدارة ${finalClub.name} تريد مكافأتك بعقد جديد محسن لمواصلة التألق.`
      : isLoan
      ? `${finalClub.name} يطلب استعارتك لموسم واحد مع ضمان دقائق لعب منتظمة.`
      : `نرى فيك القطعة الأساسية لمشروع ${finalClub.name} في المواسم القادمة!`,
  };
}

export function completeTransfer(state: CareerState, offer: TransferOffer): CareerState {
  const s: CareerState = JSON.parse(JSON.stringify(state));
  const p = s.player;
  const newClub = CLUB_MAP[offer.clubId];
  const oldClub = CLUB_MAP[p.contract.clubId];
  const isRenewal = offer.type === 'renewal' || newClub.id === oldClub.id;

  p.contract = {
    clubId: newClub.id,
    weeklyWage: offer.weeklyWage,
    yearsRemaining: offer.years,
    releaseClause: offer.releaseClause,
    role: offer.role,
    goalBonus: offer.goalBonus,
    isLoan: offer.type === 'loan',
    parentClubId: offer.type === 'loan' ? oldClub.id : undefined,
  };
  p.hasRequestedTransfer = false;
  p.targetClubIds = p.targetClubIds.filter((id) => id !== newClub.id);

  // Signing bonus
  const signingBonus = Math.round(offer.weeklyWage * (isRenewal ? 5 : 8));
  p.cash += signingBonus;

  if (!isRenewal) {
    p.managerTrust = 70;
    p.fanLove = 60;
    p.morale = 90;
    p.reputation = clamp(p.reputation + (newClub.reputation > oldClub.reputation ? 7 : 2), 15, 99);
    p.followers += Math.round(newClub.reputation * 1600);
    // Regenerate remaining season fixtures for new club!
    const played = s.fixtures.filter((f) => f.played);
    const future = generateFixturesForSeason(newClub.id, p.nationId).filter((f) => f.week >= s.week);
    s.fixtures = [...played, ...future];
    s.topScorers = buildTopScorers(p, newClub.leagueId);
  } else {
    p.managerTrust = clamp(p.managerTrust + 15, 0, 100);
    p.fanLove = clamp(p.fanLove + 12, 0, 100);
    p.morale = 95;
  }

  s.offers = s.offers.map((o) =>
    o.id === offer.id ? { ...o, status: 'accepted' } : { ...o, status: o.status === 'pending' ? 'rejected' : o.status }
  );

  s.socialPosts.unshift({
    id: uid('post'),
    authorName: 'فابريزيو رومانو',
    handle: '@FabrizioRomanoAR',
    roleLabel: 'خبير الانتقالات',
    verified: true,
    avatarInitials: 'FR',
    avatarColor: '#0284C7',
    content: isRenewal
      ? `رسمياً | ${p.name} يجدد عقده مع ${newClub.name} حتى ${2026 + s.seasonNumber + offer.years - 1}! رسالة وفاء واضحة للجماهير.`
      : `رسمياً — هير وي غو!! ${p.name} يوقع لـ ${newClub.name} قادماً من ${oldClub.name} مقابل €${offer.transferFee}M! صفقة مدوية تهز سوق الانتقالات.`,
    hashtag: isRenewal ? '#تجديد_العقد' : '#هير_وي_غو',
    timestampLabel: `الأسبوع ${s.week}`,
    week: s.week,
    likes: Math.round(p.followers * 0.09 + 4500),
    reposts: randInt(1200, 7500),
    likedByMe: false,
    repostedByMe: false,
  });

  return s;
}

function finalizeSeason(s: CareerState): SeasonEndSummary {
  const p = s.player;
  const club = CLUB_MAP[p.contract.clubId];
  const league = LEAGUE_MAP[club.leagueId];
  const table = sortStandings(s.standings[club.leagueId] || []);
  const posIdx = table.findIndex((r) => r.clubId === club.id);
  const finalPos = posIdx >= 0 ? posIdx + 1 : 4;
  const avgRating = p.seasonStats.appearances > 0 ? p.seasonStats.ratingsSum / p.seasonStats.appearances : 6.8;
  const trophiesThisSeason: string[] = [];

  if (finalPos === 1) {
    const tr: TrophyRecord = {
      id: uid('tr'),
      name: `بطل ${league.name}`,
      season: s.seasonYear,
      clubName: club.name,
      type: 'league',
    };
    p.trophies.push(tr);
    trophiesThisSeason.push(tr.name);
    p.cash += league.prizeMoney * 25_000;
    p.reputation = clamp(p.reputation + 6, 15, 99);
    p.followers += 180_000;
  }

  // Golden Boot check
  const topScorer = s.topScorers[0];
  if (topScorer?.isPlayer && p.seasonStats.goals >= 10) {
    const tr: TrophyRecord = {
      id: uid('tr'),
      name: `الحذاء الذهبي · ${league.country}`,
      season: s.seasonYear,
      clubName: club.name,
      type: 'individual',
    };
    p.trophies.push(tr);
    trophiesThisSeason.push(tr.name);
    p.reputation = clamp(p.reputation + 4, 15, 99);
  }

  // Ballon d'Or check!
  const bd = buildBallonDorRanking(p);
  const bdRank = bd.findIndex((c) => c.isPlayer) + 1;
  if (bdRank === 1 && p.seasonStats.goals + p.seasonStats.assists >= 12) {
    const tr: TrophyRecord = {
      id: uid('tr'),
      name: 'الكرة الذهبية (Ballon d\'Or)',
      season: s.seasonYear,
      clubName: club.name,
      type: 'individual',
    };
    p.trophies.push(tr);
    trophiesThisSeason.push(tr.name);
    p.reputation = 99;
    p.followers += 1_500_000;
    p.cash += 2_000_000;
  }

  const prevOvr = calculateOVR(p.attributes, p.position);
  // Age progression
  p.age++;
  p.contract.yearsRemaining = Math.max(0, p.contract.yearsRemaining - 1);
  p.skillPoints += p.age <= 25 ? 4 : p.age <= 30 ? 2 : 1;

  // Natural growth or decline
  const keys: (keyof PlayerAttributes)[] = ['pace', 'shooting', 'passing', 'dribbling', 'defending', 'physical', 'keeping'];
  for (const k of keys) {
    if (k === 'keeping' && p.position !== 'GK') continue;
    if (p.age <= 24) {
      const growth = avgRating >= 7.3 ? randInt(1, 3) : randInt(0, 2);
      p.attributes[k] = clamp(p.attributes[k] + growth, 30, p.potential);
    } else if (p.age >= 32) {
      const decline = k === 'pace' || k === 'physical' ? randInt(1, 2) : randInt(0, 1);
      p.attributes[k] = clamp(p.attributes[k] - decline, 42, 99);
    }
  }
  const newOvr = calculateOVR(p.attributes, p.position);

  // Record history
  s.history.unshift({
    seasonYear: s.seasonYear,
    age: p.age - 1,
    clubId: club.id,
    clubName: club.name,
    leagueName: league.name,
    appearances: p.seasonStats.appearances,
    goals: p.seasonStats.goals,
    assists: p.seasonStats.assists,
    avgRating: Number(avgRating.toFixed(2)),
    trophiesWon: trophiesThisSeason,
    marketValue: calculateMarketValue(p),
  });

  // National team call-up progression
  if (newOvr >= 72) p.nationalCallup = true;
  if (p.seasonStats.internationalCaps >= 6 || newOvr >= 86) p.isNationalCaptain = true;

  return {
    seasonYear: s.seasonYear,
    finalLeaguePosition: finalPos,
    leagueName: league.name,
    goals: p.seasonStats.goals,
    assists: p.seasonStats.assists,
    appearances: p.seasonStats.appearances,
    avgRating: Number(avgRating.toFixed(2)),
    trophiesWon: trophiesThisSeason,
    ballonDorRank: bdRank,
    newOvr,
    ovrChange: newOvr - prevOvr,
  };
}

export function startNextSeason(state: CareerState): CareerState {
  const s: CareerState = JSON.parse(JSON.stringify(state));
  const p = s.player;
  const club = CLUB_MAP[p.contract.clubId];
  const startYr = 2026 + s.seasonNumber;
  s.seasonNumber++;
  s.seasonYear = `${startYr}/${String(startYr + 1).slice(-2)}`;
  s.week = 1;
  s.transferWindow = 'summer';
  s.lastSeasonSummary = null;
  p.seasonStats = emptyStats();
  p.stamina = 100;
  p.injuryWeeks = 0;
  p.injuryName = null;
  p.weeklyTrainingUsed = false;

  s.standings = buildEmptyStandings();
  s.fixtures = generateFixturesForSeason(club.id, p.nationId);
  s.topScorers = buildTopScorers(p, club.leagueId);
  s.ballonDorRanking = buildBallonDorRanking(p);
  s.objective = {
    title:
      p.position === 'GK'
        ? 'حافظ على متوسط تقييم 7.3+ وقُد الفريق للمنافسة على اللقب'
        : `سجّل ${['ST', 'LW', 'RW'].includes(p.position) ? 18 : 10} هدفاً أو نافس على الكرة الذهبية`,
    targetGoals: ['ST', 'LW', 'RW'].includes(p.position) ? 18 : p.position === 'GK' ? 0 : 10,
    targetAssists: ['CAM', 'LW', 'RW'].includes(p.position) ? 10 : 5,
    targetRating: 7.3,
    completed: false,
  };

  // Fresh summer offer!
  const off = generateTransferOffer(s);
  if (off) s.offers.unshift(off);

  s.socialPosts.unshift({
    id: uid('post'),
    authorName: 'نبض الكرة العاجل',
    handle: '@NabdAlKora',
    roleLabel: 'أخبار رياضية',
    verified: true,
    avatarInitials: 'NK',
    avatarColor: '#10B981',
    content: `موسم جديد ينطلق (${s.seasonYear})! الجماهير تترقب ما سيقدمه ${p.name} مع ${club.name} هذا العام.`,
    hashtag: `#موسم_${startYr}`,
    timestampLabel: 'الآن',
    week: 1,
    likes: Math.round(p.followers * 0.04 + 1000),
    reposts: 420,
    likedByMe: false,
    repostedByMe: false,
  });

  return s;
}

export function calculateLegacyScore(state: CareerState): number {
  const p = state.player;
  return Math.round(
    p.careerStats.goals * 12 +
      p.careerStats.assists * 9 +
      p.careerStats.appearances * 2 +
      p.trophies.length * 140 +
      p.trophies.filter((t) => t.name.includes('الذهبية')).length * 600 +
      p.trophies.filter((t) => t.name.includes('العالم') || t.name.includes('أمم')).length * 300 +
      Math.round(p.followers / 25000)
  );
}
