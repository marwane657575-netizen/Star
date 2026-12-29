export type Position = 'ST' | 'LW' | 'RW' | 'CAM' | 'CM' | 'CDM' | 'CB' | 'LB' | 'RB' | 'GK';

export type ArchetypeId = 'finisher' | 'magician' | 'maestro' | 'enforcer' | 'rocket' | 'wall';

export type RegionId = 'europe' | 'africa' | 'arab_gulf' | 'south_america' | 'global';

export type CrestPattern = 'solid' | 'stripes' | 'halves' | 'sash' | 'chevron' | 'hoops';

export type GameScreen = 'TITLE' | 'CREATOR' | 'CAREER' | 'RETIRED';

export type CareerTab =
  | 'dashboard'
  | 'matches'
  | 'transfers'
  | 'social'
  | 'training'
  | 'leagues'
  | 'national'
  | 'lifestyle'
  | 'trophies';

export interface PlayerAttributes {
  pace: number;       // السرعة
  shooting: number;   // التسديد
  passing: number;    // التمرير
  dribbling: number;  // المراوغة
  defending: number;  // الدفاع
  physical: number;   // القوة البدنية
  keeping: number;    // الحراسة
}

export interface Nation {
  id: string;
  name: string;
  code: string;
  region: 'africa' | 'europe' | 'south_america' | 'asia' | 'north_america';
  flagColors: [string, string, string];
  strength: number; // 50-95
  tournamentName: string;
}

export interface League {
  id: string;
  name: string;
  country: string;
  region: RegionId;
  tier: 1 | 2;
  reputation: number; // 1-100
  continentalCup: string;
  prizeMoney: number; // € millions for champion
  accentColor: string;
}

export interface Club {
  id: string;
  name: string;
  shortCode: string;
  leagueId: string;
  city: string;
  country: string;
  rating: number; // 50-94
  budget: number; // € millions
  reputation: number; // 1-100
  colors: [string, string];
  crestPattern: CrestPattern;
  rivalId?: string;
}

export interface PlayerTrait {
  id: string;
  name: string;
  description: string;
  costPoints: number;
  category: 'attack' | 'control' | 'defense' | 'mental';
  bonusStat: keyof PlayerAttributes;
  bonusAmount: number;
}

export interface Agent {
  id: string;
  name: string;
  tier: 1 | 2 | 3;
  commission: number; // %
  fee: number; // € one-time hiring cost
  minReputation: number;
  description: string;
  bonusWagePct: number;
  unlocksEliteClubs: boolean;
}

export interface Contract {
  clubId: string;
  weeklyWage: number; // €
  yearsRemaining: number;
  releaseClause: number; // € millions
  role: 'star' | 'regular' | 'rotation' | 'prospect';
  goalBonus: number; // € per goal
  isLoan: boolean;
  parentClubId?: string;
}

export interface SeasonStats {
  appearances: number;
  starts: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  yellowCards: number;
  redCards: number;
  manOfTheMatch: number;
  ratingsSum: number;
  internationalCaps: number;
  internationalGoals: number;
}

export interface SeasonHistoryEntry {
  seasonYear: string;
  age: number;
  clubId: string;
  clubName: string;
  leagueName: string;
  appearances: number;
  goals: number;
  assists: number;
  avgRating: number;
  trophiesWon: string[];
  marketValue: number;
}

export interface Player {
  name: string;
  jerseyNumber: number;
  age: number;
  birthYear: number;
  nationId: string;
  position: Position;
  preferredFoot: 'يمين' | 'يسار' | 'كلتا القدمين';
  archetype: ArchetypeId;
  avatarUrl: string;
  avatarClass: string;
  attributes: PlayerAttributes;
  potential: number;
  form: number;        // 1-100
  morale: number;      // 1-100
  stamina: number;     // 0-100
  managerTrust: number;// 0-100
  fanLove: number;     // 0-100
  reputation: number;  // 1-100
  ego: number;         // 0-100
  injuryWeeks: number;
  injuryName: string | null;
  followers: number;
  cash: number;        // €
  skillPoints: number;
  weeklyTrainingUsed: boolean;
  traits: string[];
  agentId: string;
  contract: Contract;
  seasonStats: SeasonStats;
  careerStats: SeasonStats;
  trophies: TrophyRecord[];
  ownedItems: string[];
  activeSponsorIds: string[];
  targetClubIds: string[]; // Clubs player expressed interest in
  isNationalCaptain: boolean;
  nationalCallup: boolean;
  hasRequestedTransfer: boolean;
}

export interface TrophyRecord {
  id: string;
  name: string;
  season: string;
  clubName: string;
  type: 'league' | 'cup' | 'continental' | 'world' | 'individual';
}

export interface LeagueStanding {
  clubId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
}

export type CompetitionType = 'league' | 'cup' | 'continental' | 'national';

export interface Fixture {
  id: string;
  week: number;
  homeClubId: string;
  awayClubId: string;
  competition: CompetitionType;
  competitionName: string;
  played: boolean;
  homeScore?: number;
  awayScore?: number;
  opponentNameOverride?: string;
  opponentRatingOverride?: number;
  playerPlayed?: boolean;
  playerRating?: number;
  playerGoals?: number;
  playerAssists?: number;
}

export interface MatchChoice {
  id: string;
  label: string;
  description: string;
  risk: 'منخفض' | 'متوسط' | 'مرتفع';
  successChance: number; // 0-99
  attrKey: keyof PlayerAttributes;
  kind: 'shoot' | 'dribble' | 'pass' | 'tackle' | 'save' | 'header';
  isTargetShot?: boolean; // Opens interactive goal target grid
}

export interface MatchMoment {
  id: string;
  minute: number;
  title: string;
  context: string;
  type: 'one_on_one' | 'penalty' | 'free_kick' | 'counter' | 'key_pass' | 'header' | 'defense' | 'gk_save';
  ballStart: { x: number; y: number }; // % on pitch (0-100)
  choices: MatchChoice[];
}

export interface MatchEventLog {
  minute: number;
  text: string;
  type: 'goal' | 'opp_goal' | 'assist' | 'miss' | 'save' | 'card_yellow' | 'card_red' | 'info' | 'injury' | 'motm';
}

export interface LiveMatchState {
  fixtureId: string;
  homeName: string;
  awayName: string;
  homeShort: string;
  awayShort: string;
  homeColors: [string, string];
  awayColors: [string, string];
  homeCrest: CrestPattern;
  awayCrest: CrestPattern;
  isPlayerHome: boolean;
  competitionName: string;
  competition: CompetitionType;
  homeScore: number;
  awayScore: number;
  minute: number;
  speed: 1 | 2;
  status: 'intro' | 'running' | 'moment' | 'target_shot' | 'finished';
  momentsQueue: MatchMoment[];
  activeMoment: MatchMoment | null;
  pendingChoice: MatchChoice | null;
  logs: MatchEventLog[];
  playerGoals: number;
  playerAssists: number;
  playerRating: number;
  playerYellows: number;
  playerRed: boolean;
  stats: {
    possession: number;
    homeShots: number;
    awayShots: number;
    homeOnTarget: number;
    awayOnTarget: number;
    passesCompleted: number;
    tacklesWon: number;
  };
  ballPos: { x: number; y: number };
  lastBanner: { text: string; tone: 'emerald' | 'amber' | 'rose' | 'slate' } | null;
  opponentStrength: number;
  playerTeamStrength: number;
  isDerby: boolean;
}

export interface TransferOffer {
  id: string;
  clubId: string;
  type: 'transfer' | 'loan' | 'renewal';
  transferFee: number; // € millions
  weeklyWage: number;
  years: number;
  role: 'star' | 'regular' | 'rotation' | 'prospect';
  releaseClause: number; // € millions
  goalBonus: number;
  expiresWeek: number;
  message: string;
  patience: number; // 1-100
  status: 'pending' | 'accepted' | 'rejected';
}

export interface SocialReplyOption {
  id: string;
  tone: 'متواضع' | 'واثق' | 'طريف';
  text: string;
  followerDelta: number;
  fanLoveDelta: number;
  managerTrustDelta: number;
  egoDelta: number;
}

export interface SocialPost {
  id: string;
  authorName: string;
  handle: string;
  roleLabel: string;
  verified: boolean;
  avatarInitials: string;
  avatarColor: string;
  content: string;
  hashtag: string;
  timestampLabel: string;
  week: number;
  likes: number;
  reposts: number;
  likedByMe: boolean;
  repostedByMe: boolean;
  replyOptions?: SocialReplyOption[];
  selectedReply?: { tone: string; text: string };
  isMine?: boolean;
}

export interface TrainingProgram {
  id: string;
  name: string;
  description: string;
  primaryAttr: keyof PlayerAttributes;
  secondaryAttr: keyof PlayerAttributes;
  staminaCost: number;
  injuryRiskPct: number;
  iconKey: string;
}

export interface SponsorshipDeal {
  id: string;
  brand: string;
  category: string;
  weeklyPay: number; // €
  signingBonus: number; // €
  minFollowers: number;
  minReputation: number;
  description: string;
  accentColor: string;
}

export interface LifestyleItem {
  id: string;
  name: string;
  category: 'car' | 'home' | 'staff' | 'investment';
  cost: number; // €
  weeklyUpkeep: number; // € (negative = income)
  description: string;
  effectLabel: string;
  bonus?: {
    fanLove?: number;
    morale?: number;
    reputation?: number;
    injuryShield?: number; // % reduction
    trainingBoost?: number; // % boost
    staminaRecovery?: number;
    weeklyPassive?: number;
  };
}

export interface PressEventOption {
  label: string;
  sublabel: string;
  effects: {
    morale?: number;
    managerTrust?: number;
    fanLove?: number;
    ego?: number;
    reputation?: number;
    followers?: number;
    form?: number;
    cash?: number;
  };
  socialHeadline: string;
}

export interface PressEvent {
  id: string;
  title: string;
  source: string;
  prompt: string;
  options: [PressEventOption, PressEventOption, PressEventOption];
}

export interface BallonDorCandidate {
  id: string;
  name: string;
  clubName: string;
  nationName: string;
  goals: number;
  assists: number;
  rating: number;
  trophies: number;
  score: number;
  isPlayer?: boolean;
}

export interface SeasonEndSummary {
  seasonYear: string;
  finalLeaguePosition: number;
  leagueName: string;
  goals: number;
  assists: number;
  appearances: number;
  avgRating: number;
  trophiesWon: string[];
  ballonDorRank: number;
  newOvr: number;
  ovrChange: number;
  promotedMessage?: string;
}

export interface CareerState {
  version: number;
  createdAt: number;
  seasonNumber: number;
  seasonYear: string; // e.g. "2026/27"
  week: number; // 1-38
  totalWeeksPerSeason: number;
  transferWindow: 'summer' | 'winter' | 'closed';
  player: Player;
  standings: Record<string, LeagueStanding[]>; // keyed by leagueId
  fixtures: Fixture[];
  offers: TransferOffer[];
  socialPosts: SocialPost[];
  history: SeasonHistoryEntry[];
  pendingPressEvent: PressEvent | null;
  lastSeasonSummary: SeasonEndSummary | null;
  ballonDorRanking: BallonDorCandidate[];
  topScorers: { name: string; clubId: string; goals: number; assists: number; isPlayer?: boolean }[];
  objective: {
    title: string;
    targetGoals: number;
    targetAssists: number;
    targetRating: number;
    completed: boolean;
  };
  lastPostedWeek: number;
  nationalCupStage?: string;
  continentalCupStage?: string;
  notificationsCount: number;
  newsHeadlines: string[];
}
