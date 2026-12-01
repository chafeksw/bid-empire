export interface PrestigeInput {
  totalEarnedRun: number;
  prestigeCount: number;
  storyChapter: number;
  auctionsWon: number;
  bestStreak: number;
  safesOpened: number;
  discoveredCount: number;
}

export interface PrestigeBreakdown {
  ready: boolean;
  storyLocked: boolean;
  threshold: number;
  ppCash: number;
  ppAuctions: number;
  ppSecrets: number;
  total: number;
}

export function getPrestigeThreshold(prestigeCount: number): number {
  return Math.round(4500000 * getEraDifficultyFactor(Math.max(0, prestigeCount) + 1));
}

export function calculateCubicPrestige(input: PrestigeInput): PrestigeBreakdown {
  const storyLocked = (input.storyChapter ?? 0) < 10;
  const threshold = getPrestigeThreshold(input.prestigeCount);
  const ready = !storyLocked && input.totalEarnedRun >= threshold;
  const ppCash = Math.floor(Math.cbrt(Math.max(0, input.totalEarnedRun) / 500000));
  const ppAuctions = Math.floor(input.auctionsWon / 2) + input.bestStreak;
  const ppSecrets = input.safesOpened * 3 + Math.floor(input.discoveredCount / 4);
  if (!ready) {
    return {
      ready: false,
      storyLocked,
      threshold,
      ppCash: 0,
      ppAuctions: 0,
      ppSecrets: 0,
      total: 0,
    };
  }
  return {
    ready: true,
    storyLocked: false,
    threshold,
    ppCash,
    ppAuctions,
    ppSecrets,
    total: Math.max(1, ppCash + ppAuctions + ppSecrets),
  };
}

export function calculateExponentialCost(baseCost: number, rate: number, level: number): number {
  return Math.floor(baseCost * Math.pow(rate, Math.max(0, level)));
}

export function calculatePaybackROI(cost: number, deltaPassivePerSec: number): number {
  if (deltaPassivePerSec <= 0) return Infinity;
  return cost / deltaPassivePerSec;
}

export function calculateDiminishingMult(level: number, maxBonus: number, halfPoint: number): number {
  const lv = Math.max(0, level);
  if (lv <= 0 || maxBonus <= 0) return 1;
  return 1 + maxBonus * (lv / (lv + Math.max(1, halfPoint)));
}

export function calculateAlbumBonus(discoveredCount: number): number {
  const d = Math.max(0, Math.min(112, discoveredCount));
  if (d <= 0) return 1;
  return Number((1 + 0.75 * Math.pow(d / 112, 0.72)).toFixed(4));
}

export function calculateStreakMult(winStreak: number): number {
  const s = Math.max(0, winStreak);
  if (s <= 0) return 1;
  return Number((1 + 0.45 * (s / (s + 4))).toFixed(4));
}

export const FEVER_MULT = 1.35;

export function needsNeighborhoodHustle(params: {
  money: number;
  inventoryCount: number;
  passiveRate: number;
}): boolean {
  return params.money < 300 && params.inventoryCount === 0 && params.passiveRate < 5;
}

export type HustleType = 'porte' | 'scrap' | 'trileros';

export function applyHustleOutcome(params: {
  money: number;
  karma: number;
  type: HustleType;
  trilerosWin?: boolean;
}): {
  allowed: boolean;
  money: number;
  karma: number;
  cashGain: number;
  karmaDelta: number;
} {
  if (params.money >= 300) {
    return {
      allowed: false,
      money: params.money,
      karma: clampKarma(params.karma),
      cashGain: 0,
      karmaDelta: 0,
    };
  }
  let cashGain = 0;
  let karmaDelta = 0;
  if (params.type === 'porte') {
    cashGain = 35;
    karmaDelta = -2;
  } else if (params.type === 'scrap') {
    cashGain = 65;
    karmaDelta = -5;
  } else {
    cashGain = params.trilerosWin ? 120 : 0;
    karmaDelta = -10;
  }
  return {
    allowed: true,
    money: params.money + cashGain,
    karma: clampKarma(params.karma + karmaDelta),
    cashGain,
    karmaDelta,
  };
}

export function verifyDebugPasscode(input: string, expected: string = 'underG2026'): boolean {
  return String(input || '').trim() === expected;
}

export function getPriceMarginForLevel(level: number): number {
  if (level <= 0) return 1;
  if (level === 1) return 0.45;
  if (level === 2) return 0.30;
  if (level === 3) return 0.15;
  if (level === 4) return 0.05;
  return 0.02;
}

export function getPriceEstimateRange(
  apparentValue: number,
  skillLevel: number,
  biasFactor: number = 0
): { visible: boolean; min: number; max: number; exact: boolean } {
  if (skillLevel <= 0) {
    return { visible: false, min: 0, max: 0, exact: false };
  }
  const margin = getPriceMarginForLevel(skillLevel);
  if (skillLevel >= 5) {
    const val = Math.max(1, Math.round(apparentValue * (1 + biasFactor * 0.02)));
    return { visible: true, min: val, max: val, exact: true };
  }
  const shiftedCenter = apparentValue * (1 + biasFactor * margin * 0.35);
  const min = Math.max(1, Math.round(shiftedCenter * (1 - margin)));
  const max = Math.max(min + 1, Math.round(shiftedCenter * (1 + margin)));
  return { visible: true, min, max, exact: false };
}

export function getAntiFakeChance(level: number): number {
  const table = [0, 0.35, 0.55, 0.75, 0.90, 0.96];
  return table[Math.max(0, Math.min(5, Math.floor(level)))];
}

export function evaluateWorkshopWeld(
  needlePos: number,
  zoneStart: number,
  zoneEnd: number
): 'hit' | 'miss' {
  return needlePos >= zoneStart && needlePos <= zoneEnd ? 'hit' : 'miss';
}

export function evaluateWorkshopWeldTier(
  needlePos: number,
  zoneStart: number,
  zoneEnd: number,
  goldStart: number,
  goldEnd: number
): 'gold_crit' | 'green_hit' | 'miss' {
  if (needlePos >= goldStart && needlePos <= goldEnd) return 'gold_crit';
  if (needlePos >= zoneStart && needlePos <= zoneEnd) return 'green_hit';
  return 'miss';
}

export function evaluateAppraisalMark(
  isFakeMark: boolean,
  action: 'auth' | 'reject'
): 'valid_auth' | 'fake_caught' | 'false_alarm' | 'missed_fake' {
  if (action === 'auth') {
    return isFakeMark ? 'missed_fake' : 'valid_auth';
  }
  return isFakeMark ? 'fake_caught' : 'false_alarm';
}

export const DAMAGE_BASE_PENALTIES = {
  clean: 1.0,
  dirty: 0.85,
  worn: 0.72,
  broken: 0.60,
} as const;

export const RAW_UNWORKED_PENALTY = 0.80;
export const SHOP_UNAPPRAISED_PENALTY = 0.85;

export function checkRivalIntimidation(params: {
  jumpRatioToStep: number;
  personalityId: string;
  roll?: number;
}): boolean {
  const { jumpRatioToStep, personalityId, roll = 0.5 } = params;
  if (jumpRatioToStep < 2.2) return false;
  const weaknessMap: Record<string, number> = {
    rookie: 0.62,
    cautious: 0.48,
    bluffer: 0.36,
    collector: 0.16,
    aggressive: 0.08,
  };
  const base = weaknessMap[personalityId] ?? 0.25;
  const boost = Math.min(0.28, (jumpRatioToStep - 2.2) * 0.05);
  return roll < Math.min(0.88, base + boost);
}

export function calculateHaggleResult(params: {
  currentOffer: number;
  maxPay: number;
  askedOffer: number;
  patience: number;
  acceptMod: number;
  patMult: number;
  bigJumpPenalty: number;
  talkSkillLevel: number;
  legacyTalkLevel: number;
  patienceSkillLevel: number;
  authorityLevel: number;
  roll?: number;
}): {
  outcome: 'walkout' | 'capped' | 'accepted' | 'counter' | 'rejected';
  newOffer: number;
  newPatience: number;
} {
  const {
    currentOffer,
    maxPay,
    askedOffer,
    patience,
    acceptMod,
    patMult,
    bigJumpPenalty,
    talkSkillLevel,
    legacyTalkLevel,
    patienceSkillLevel,
    authorityLevel,
    roll = 0.5,
  } = params;

  const talkSkill = talkSkillLevel * 0.07 + legacyTalkLevel * 0.1;
  const patSkill = Math.max(0.35, 1 - patienceSkillLevel * 0.1);
  const jumpPct = (askedOffer - currentOffer) / Math.max(1, currentOffer);
  const basePatLoss =
    (14 + jumpPct * 55 * (jumpPct > 0.2 ? bigJumpPenalty : 1)) * patMult * patSkill;
  const newPatience = Math.max(0, patience - Math.round(basePatLoss));

  if (newPatience <= 0) {
    return { outcome: 'walkout', newOffer: currentOffer, newPatience: 0 };
  }
  if (currentOffer >= maxPay) {
    return { outcome: 'capped', newOffer: currentOffer, newPatience };
  }

  const ratioToMax = askedOffer / Math.max(1, maxPay);
  const acceptChance = Math.max(
    0.12,
    Math.min(0.95, 1.15 - ratioToMax * 0.65 + acceptMod + talkSkill)
  );

  if (askedOffer <= maxPay && roll < acceptChance) {
    const authBoost = 1 + authorityLevel * 0.08;
    const stepUp = (askedOffer - currentOffer) * Math.min(1, 0.72 * authBoost);
    const newOffer = Math.min(maxPay, Math.floor(currentOffer + stepUp));
    return { outcome: 'accepted', newOffer, newPatience };
  }

  if (roll < 0.55 + talkSkill * 0.5) {
    const roomLeft = maxPay - currentOffer;
    const raise = roomLeft * (0.25 + authorityLevel * 0.05);
    const newOffer = Math.min(maxPay, Math.floor(currentOffer + Math.max(1, raise)));
    return { outcome: 'counter', newOffer, newPatience };
  }

  return { outcome: 'rejected', newOffer: currentOffer, newPatience };
}

export function shouldEnableAds(platformParam: string | null, isTauri: boolean): boolean {
  if (isTauri) return false;
  if (platformParam && platformParam.toLowerCase() === 'steam') return false;
  return true;
}

export function getDailyRewardForDay(streakDay: number, level: number, prestigeMult: number): {
  day: number;
  cash: number;
  pp: number;
} {
  const day = ((Math.max(1, streakDay) - 1) % 7) + 1;
  const baseCash = [350, 750, 1500, 3200, 6500, 12000, 25000][day - 1];
  const cash = Math.floor(baseCash * (1 + (Math.max(1, level) - 1) * 0.35) * prestigeMult);
  const pp = day === 7 ? 3 : day === 4 ? 1 : 0;
  return { day, cash, pp };
}

export type KarmaAlignmentId = 'legal' | 'neutral' | 'street';

export function clampKarma(karma: number): number {
  return Math.max(-100, Math.min(100, Math.round(karma)));
}

export function getKarmaAlignment(karma: number): {
  id: KarmaAlignmentId;
  label: string;
  icon: string;
  pct: number;
} {
  const k = clampKarma(karma);
  const pct = Math.round(((k + 100) / 200) * 100);
  if (k >= 15) return { id: 'legal', label: 'Legal', icon: '⚖️', pct };
  if (k <= -15) return { id: 'street', label: 'Callejero', icon: '🕶️', pct };
  return { id: 'neutral', label: 'Equilibrado', icon: '⚖️', pct };
}

export function getKarmaModifiers(karma: number): {
  legalValueMult: number;
  blackMarketDiscount: number;
  repGainMult: number;
} {
  const k = clampKarma(karma);
  const legalValueMult = k > 0 ? 1 + Math.min(0.20, (k / 100) * 0.20) : 1;
  const blackMarketDiscount = k < 0 ? Math.min(0.22, (Math.abs(k) / 100) * 0.22) : 0;
  const repGainMult = k >= 15 ? 1.25 : k <= -15 ? 0.85 : 1;
  return { legalValueMult, blackMarketDiscount, repGainMult };
}

export function evaluateDebtPayment(params: {
  debtTotal: number;
  debtPaid: number;
  payment: number;
}): { accepted: number; newPaid: number; remaining: number; paidOff: boolean } {
  const remainingBefore = Math.max(0, params.debtTotal - params.debtPaid);
  const accepted = Math.max(0, Math.min(remainingBefore, Math.floor(params.payment)));
  const newPaid = params.debtPaid + accepted;
  const remaining = Math.max(0, params.debtTotal - newPaid);
  return { accepted, newPaid, remaining, paidOff: remaining <= 0 };
}

export function resolveStoryEnding(karma: number): 'legal_empire' | 'street_king' {
  return clampKarma(karma) >= 0 ? 'legal_empire' : 'street_king';
}

export type AuctionItemStatusLabel = 'Impecable' | 'Dañado' | 'Réplica';

export function classifyAuctionItemStatus(params: {
  isFake?: boolean;
  conditionId?: string;
  damageState?: string;
}): AuctionItemStatusLabel {
  if (params.isFake) return 'Réplica';
  if (
    params.conditionId === 'worn' ||
    params.conditionId === 'dusty' ||
    params.damageState === 'dirty' ||
    params.damageState === 'worn' ||
    params.damageState === 'broken'
  ) {
    return 'Dañado';
  }
  return 'Impecable';
}

export interface AuctionSummaryItem {
  icon: string;
  name: string;
  status: AuctionItemStatusLabel;
  value: number;
  apparentValue?: number;
  isFake?: boolean;
  isJackpot?: boolean;
}

export interface AuctionSummaryRecord {
  id: string;
  timestamp: number;
  locName: string;
  won: boolean;
  isBossDuel: boolean;
  winnerName: string;
  winnerRemaining: number;
  winningBid: number;
  totalValue: number;
  netBalance: number;
  adClaimed: boolean;
  items: AuctionSummaryItem[];
}

export function buildAuctionSummary(params: {
  id: string;
  timestamp?: number;
  locName: string;
  won: boolean;
  isBossDuel?: boolean;
  winnerName: string;
  winnerRemaining: number;
  winningBid: number;
  items: Array<{
    icon: string;
    name: string;
    isFake?: boolean;
    conditionId?: string;
    damageState?: string;
    value: number;
    apparentValue?: number;
    isJackpot?: boolean;
  }>;
}): AuctionSummaryRecord {
  const mappedItems: AuctionSummaryItem[] = params.items.map((it) => ({
    icon: it.icon || '📦',
    name: it.name,
    status: classifyAuctionItemStatus(it),
    value: Math.max(0, Math.round(it.value)),
    apparentValue: it.apparentValue !== undefined ? Math.max(0, Math.round(it.apparentValue)) : undefined,
    isFake: Boolean(it.isFake),
    isJackpot: Boolean(it.isJackpot),
  }));
  const totalValue = mappedItems.reduce((sum, it) => sum + it.value, 0);
  const winningBid = Math.max(0, Math.round(params.winningBid));
  const netBalance = params.won ? totalValue - winningBid : 0;

  return {
    id: params.id,
    timestamp: params.timestamp ?? Date.now(),
    locName: params.locName,
    won: params.won,
    isBossDuel: Boolean(params.isBossDuel),
    winnerName: params.winnerName,
    winnerRemaining: Math.max(0, Math.round(params.winnerRemaining)),
    winningBid,
    totalValue,
    netBalance,
    adClaimed: false,
    items: mappedItems,
  };
}

export function applyAuctionLootAdBonus(summary: AuctionSummaryRecord): {
  applied: boolean;
  bonusAmount: number;
  summary: AuctionSummaryRecord;
} {
  if (!summary.won || summary.adClaimed) {
    return { applied: false, bonusAmount: 0, summary };
  }
  const boostedItems = summary.items.map((it) => ({
    ...it,
    value: Math.round(it.value * 1.2),
  }));
  const boostedTotal = boostedItems.reduce((sum, it) => sum + it.value, 0);
  const bonusAmount = Math.max(0, boostedTotal - summary.totalValue);
  const nextSummary: AuctionSummaryRecord = {
    ...summary,
    totalValue: boostedTotal,
    netBalance: boostedTotal - summary.winningBid,
    adClaimed: true,
    items: boostedItems,
  };
  return { applied: true, bonusAmount, summary: nextSummary };
}

export function appendAuctionHistory<T extends { id: string }>(
  history: T[],
  entry: T,
  maxEntries: number = 25
): T[] {
  const filtered = history.filter((item) => item.id !== entry.id);
  return [entry, ...filtered].slice(0, Math.max(1, maxEntries));
}

export interface LocationEconomySpec {
  id: number;
  num: number;
  name: string;
  C: number;
  P: number;
  B: number;
  rounds: number;
  bossId: string;
  bossName: string;
  isPort: boolean;
}

export const TEN_LOCATIONS: LocationEconomySpec[] = [
  { id: 0, num: 1,  name: 'Garajes',          C: 500,    P: 220,    B: 1750,    rounds: 3, bossId: 'anselmo',    bossName: 'Don Anselmo, "El Casero del Barrio"', isPort: false },
  { id: 1, num: 2,  name: 'Periferia',        C: 1100,   P: 500,    B: 3850,    rounds: 3, bossId: 'dama_cobre', bossName: 'La Dama del Cobre',                    isPort: false },
  { id: 2, num: 3,  name: 'Polígono',         C: 2420,   P: 1090,   B: 8470,    rounds: 3, bossId: 'brutus',     bossName: 'Brutus, "El Chatarrero Jefe"',         isPort: false },
  { id: 3, num: 4,  name: 'Centro',           C: 5320,   P: 2390,   B: 18620,   rounds: 4, bossId: 'valeria',    bossName: 'Valeria Vance, "La Galerista"',        isPort: false },
  { id: 4, num: 5,  name: 'Aduana',           C: 11710,  P: 5270,   B: 40980,   rounds: 4, bossId: 'garrido',    bossName: 'Inspector Coronel Garrido',            isPort: false },
  { id: 5, num: 6,  name: 'Privadas',         C: 25770,  P: 11600,  B: 90200,   rounds: 4, bossId: 'montemar',   bossName: 'El Conde de Montemar',                 isPort: false },
  { id: 6, num: 7,  name: 'Bóvedas',          C: 56690,  P: 25510,  B: 198420,  rounds: 4, bossId: 'kronos',     bossName: 'Profesor Kronos',                      isPort: false },
  { id: 7, num: 8,  name: 'Puerto',           C: 124720, P: 56120,  B: 436520,  rounds: 5, bossId: 'drake',      bossName: 'Capitana Drake',                       isPort: true },
  { id: 8, num: 9,  name: 'Alta Seguridad',   C: 274380, P: 123470, B: 960330,  rounds: 5, bossId: 'viper',      bossName: 'Viper, "El Broker Fantasma"',          isPort: false },
  { id: 9, num: 10, name: 'Subasta Imperial', C: 603630, P: 271630, B: 2112700, rounds: 5, bossId: 'arquitecto', bossName: 'El Arquitecto (Magnate Imperial)',     isPort: true },
];

export function getEraDifficultyFactor(eraE: number): number {
  const e = Math.max(1, Math.floor(eraE));
  return Math.pow(Math.pow(10, e - 1), 1.5);
}

export function getScaledLocationEconomies(
  locId: number,
  prestigeCount: number
): { C: number; P: number; B: number; eraE: number; factor: number } {
  const base = TEN_LOCATIONS[Math.max(0, Math.min(TEN_LOCATIONS.length - 1, locId))];
  const eraE = Math.max(1, Math.floor(prestigeCount) + 1);
  const factor = getEraDifficultyFactor(eraE);
  return {
    C: Math.round(base.C * factor),
    P: Math.round(base.P * factor),
    B: Math.round(base.B * factor),
    eraE,
    factor,
  };
}

export function evaluateBossChallengeGate(params: {
  storyChapter: number;
  targetChapter: number;
  missionsCompleted: number;
  missionsRequired?: number;
  money: number;
  requiredBudget: number;
}): { unlocked: boolean; reason: 'wrong_chapter' | 'missions' | 'budget' | 'ready' } {
  const reqMissions = params.missionsRequired ?? 4;
  if (params.storyChapter !== params.targetChapter) {
    return { unlocked: false, reason: 'wrong_chapter' };
  }
  if (params.missionsCompleted < reqMissions) {
    return { unlocked: false, reason: 'missions' };
  }
  if (params.money < params.requiredBudget) {
    return { unlocked: false, reason: 'budget' };
  }
  return { unlocked: true, reason: 'ready' };
}

export type BossRoundOutcomeStatus =
  | 'tournament_won'
  | 'advance_win'
  | 'advance_boss_trapped'
  | 'advance_passed'
  | 'eliminated_final'
  | 'eliminated_bankrupt';

export function computeBossRoundMaxBid(params: {
  realLotValue: number;
  apparentLotValue: number;
  isTrapLot: boolean;
  bossBudget: number;
  remainingRounds: number;
  chIdx: number;
  round: number;
}): number {
  const { realLotValue, apparentLotValue, isTrapLot, bossBudget, remainingRounds, chIdx, round } = params;
  const maxSafeSpend = remainingRounds <= 1
    ? bossBudget
    : Math.round(bossBudget * Math.min(0.88, 0.56 + (round - 1) * 0.12));

  if (isTrapLot) {
    // El Boss se deja llevar por el cebo inflado (1.15x - 1.35x del valor aparente) sin pasar de su reserva
    const baitFactor = 1.15 + ((chIdx % 3) * 0.08);
    const baitTarget = Math.round(Math.max(apparentLotValue, realLotValue * 1.45) * baitFactor);
    return Math.max(0, Math.min(bossBudget, maxSafeSpend, baitTarget));
  }

  // Lotes sanos: techo coherente (85% - 102% del valor real según capítulo)
  const valFactor = Math.min(1.02, 0.85 + chIdx * 0.018);
  const healthyTarget = Math.round(realLotValue * valFactor);
  return Math.max(0, Math.min(bossBudget, maxSafeSpend, healthyTarget));
}

export function evaluateBossTournamentRound(params: {
  round: number;
  maxRounds: number;
  playerWonRound: boolean;
  isTrapLot: boolean;
  winningBid: number;
  realLotValue: number;
  playerBudgetAfter: number;
  bossBudgetAfter?: number;
  playerNetProfit?: number;
  bossNetProfit?: number;
  nextRoundMinStart: number;
}): {
  status: BossRoundOutcomeStatus;
  roundNetDelta: number;
  nextPlayerNet: number;
  nextBossNet: number;
} {
  const {
    round,
    maxRounds,
    playerWonRound,
    winningBid,
    realLotValue,
    playerBudgetAfter,
    bossBudgetAfter = 999999,
    playerNetProfit = 0,
    bossNetProfit = 0,
    nextRoundMinStart,
  } = params;

  const isFinal = round >= maxRounds;
  const roundNetDelta = Math.round(realLotValue - winningBid);
  const nextPlayerNet = playerNetProfit + (playerWonRound ? roundNetDelta : 0);
  const nextBossNet = bossNetProfit + (playerWonRound ? 0 : roundNetDelta);

  // K.O. Económico anticipado si dejas al Boss sin fondos para la siguiente ronda
  if (!isFinal && bossBudgetAfter < nextRoundMinStart) {
    return { status: 'tournament_won', roundNetDelta, nextPlayerNet, nextBossNet };
  }

  // Bancarrota propia si ya no puedes cubrir la entrada mínima de la siguiente ronda
  if (!isFinal && playerBudgetAfter < nextRoundMinStart) {
    return { status: 'eliminated_bankrupt', roundNetDelta, nextPlayerNet, nextBossNet };
  }

  if (isFinal) {
    const playerLeadsNet = nextPlayerNet > nextBossNet || (nextPlayerNet === nextBossNet && playerBudgetAfter >= bossBudgetAfter);
    return {
      status: playerLeadsNet ? 'tournament_won' : 'eliminated_final',
      roundNetDelta,
      nextPlayerNet,
      nextBossNet,
    };
  }

  if (playerWonRound) {
    return { status: 'advance_win', roundNetDelta, nextPlayerNet, nextBossNet };
  }

  // Pasar nunca elimina en rondas previas: si el Boss perdió dinero comprando caro/trampa, avanza marcado
  if (roundNetDelta < 0) {
    return { status: 'advance_boss_trapped', roundNetDelta, nextPlayerNet, nextBossNet };
  }

  return { status: 'advance_passed', roundNetDelta, nextPlayerNet, nextBossNet };
}

export function calculateRealStockPassiveRate(params: {
  shopUnlocked: boolean;
  stockCount: number;
  employeeBaseRate: number;
  vipShowcaseRate: number;
  totalStockValue?: number;
  C_n?: number;
}): number {
  if (!params.shopUnlocked || params.stockCount <= 0) return 0;
  const raw = Math.max(0, params.employeeBaseRate + params.vipShowcaseRate);
  if (params.totalStockValue !== undefined && params.C_n !== undefined && params.C_n > 0) {
    const stockProp = params.totalStockValue * 0.0022 + params.vipShowcaseRate;
    const chapterCap = params.C_n * 0.045;
    return Math.min(chapterCap, Math.max(0, Math.min(raw, stockProp)));
  }
  return raw;
}

export function evaluateCnAntiSoftlock(params: {
  money: number;
  C_n: number;
  inventoryCount: number;
  passiveRate: number;
}): { triggered: boolean; threshold: number; reward: number; commissionPenalty: number } {
  const threshold = Math.round(params.C_n * 0.30);
  const reward = Math.round(params.C_n * 0.40);
  const triggered = params.money < threshold && params.inventoryCount === 0 && params.passiveRate <= 0;
  return {
    triggered,
    threshold,
    reward: triggered ? reward : 0,
    commissionPenalty: triggered ? 0.30 : 0,
  };
}

export interface BotRosterProfile {
  id: string;
  name: string;
  archetype: string;
  personalityId: 'cautious' | 'rookie' | 'bluffer' | 'collector' | 'aggressive';
  tier: 'prudent' | 'standard' | 'shark';
  isGambler: boolean;
  budgetMult: number;
  aggro: number;
  avatar: string;
  bidLine: string;
  brokeLine: string;
}

export const BOT_TIER_RANGES = {
  prudent: { min: 0.95, max: 1.15 },
  standard: { min: 1.20, max: 1.55 },
  shark: { min: 1.70, max: 2.80 },
} as const;

export const GAMBLER_BOT_IDS = ['rafa', 'fernan', 'jimmy', 'speed'] as const;

export const SIXTEEN_BOTS: BotRosterProfile[] = [
  { id: 'victor',     name: 'Víctor "El Buitre"',          archetype: 'Oportunista',  personalityId: 'aggressive', tier: 'shark',    isGambler: false, budgetMult: 1.75, aggro: 0.78, avatar: '🕶️', bidLine: '¡Ese lote huele a ganga y es mío!',          brokeLine: '¡Bah! Me quedo seco... volveré a picotear.' },
  { id: 'rafa',       name: 'Rafa "Todo o Nada"',          archetype: 'Temerario',    personalityId: 'bluffer',    tier: 'standard', isGambler: true,  budgetMult: 1.45, aggro: 0.90, avatar: '🔥', bidLine: '¡O me lo llevo hoy o me voy andando!',        brokeLine: 'Me quedé a cero... ¡me la jugué demasiado!' },
  { id: 'bruno',      name: 'Bruno "El Cauto"',            archetype: 'Prudente',     personalityId: 'cautious',   tier: 'prudent',  isGambler: false, budgetMult: 0.95, aggro: 0.42, avatar: '🧐', bidLine: 'Solo entro si los números cuadran.',          brokeLine: 'Hasta aquí llega mi presupuesto. Me retiro.' },
  { id: 'javi',       name: 'Javi "El Picado"',            archetype: 'Impulsivo',    personalityId: 'aggressive', tier: 'standard', isGambler: false, budgetMult: 1.30, aggro: 0.86, avatar: '😤', bidLine: '¿Que subes tú? ¡Pues ahora subo yo!',        brokeLine: '¡Me picaste hasta dejarme sin un dólar!' },
  { id: 'brenda',     name: 'Brenda "La Calculadora"',     archetype: 'Analítica',    personalityId: 'collector',  tier: 'standard', isGambler: false, budgetMult: 1.40, aggro: 0.58, avatar: '🧮', bidLine: 'ROI estimado positivo. Puja ejecutada.',      brokeLine: 'Presupuesto cerrado agotado. Cierro cálculo.' },
  { id: 'don_alvaro', name: 'Don Álvaro "El Excéntrico"',  archetype: 'Aristócrata',  personalityId: 'collector',  tier: 'shark',    isGambler: false, budgetMult: 2.35, aggro: 0.68, avatar: '🎩', bidLine: '¡Qué pieza tan curiosa para mi salón!',       brokeLine: 'Mi contable me prohíbe gastar más hoy.' },
  { id: 'ivan',       name: 'Iván "El Rey del Volumen"',   archetype: 'Mayorista',    personalityId: 'bluffer',    tier: 'standard', isGambler: false, budgetMult: 1.50, aggro: 0.72, avatar: '📦', bidLine: '¡Cuantos más bultos, mejor los revendo!',     brokeLine: 'Sin liquidez para más mercancía. Paso.' },
  { id: 'maria',      name: 'María "La Restauradora"',     archetype: 'Artesana',     personalityId: 'collector',  tier: 'standard', isGambler: false, budgetMult: 1.20, aggro: 0.60, avatar: '🔧', bidLine: 'Un poco de lija y esto vale el doble.',       brokeLine: 'No me alcanza ni para el barniz ya.' },
  { id: 'ruben',      name: 'Rubén "El Chepas"',           archetype: 'Buscavidas',   personalityId: 'rookie',     tier: 'prudent',  isGambler: false, budgetMult: 1.00, aggro: 0.52, avatar: '🧢', bidLine: 'A ver si hoy suena la flauta...',             brokeLine: 'Uff, ya no me queda ni calderilla.' },
  { id: 'ibai',       name: 'Ibai "El Gigante"',           archetype: 'Titán',        personalityId: 'aggressive', tier: 'shark',    isGambler: false, budgetMult: 2.05, aggro: 0.76, avatar: '🐻', bidLine: '¡Esto se queda en mi almacén, chavales!',     brokeLine: 'Me dejasteis tiritando la caja, me bajo.' },
  { id: 'raul',       name: 'Raúl "Abduzcan"',             archetype: 'Impredecible', personalityId: 'bluffer',    tier: 'standard', isGambler: false, budgetMult: 1.25, aggro: 0.82, avatar: '🛸', bidLine: '¡Abduzco ese lote antes que parpadees!',     brokeLine: 'Se me acabó el combustible. Me retiro.' },
  { id: 'fernan',     name: 'Fernan "El Crack"',           archetype: 'Showman',      personalityId: 'bluffer',    tier: 'standard', isGambler: true,  budgetMult: 1.35, aggro: 0.80, avatar: '⚡', bidLine: '¡Como un crack! ¡Mira esta puja!',           brokeLine: '¡Chorizo! Me quedé sin monedas para seguir.' },
  { id: 'german',     name: 'Germán "HolaSoy"',            archetype: 'Carismático',  personalityId: 'cautious',   tier: 'prudent',  isGambler: false, budgetMult: 1.08, aggro: 0.56, avatar: '🎤', bidLine: '¡Hola soy yo, y vengo a por este trastero!',  brokeLine: 'Hasta aquí llegó mi dinero. ¡Chao!' },
  { id: 'jimmy',      name: 'Jimmy "El Millonario"',       archetype: 'Magnate',      personalityId: 'collector',  tier: 'shark',    isGambler: true,  budgetMult: 2.80, aggro: 0.78, avatar: '💸', bidLine: '¿Solo eso? ¡Pon un cero más!',               brokeLine: '¡Increíble! Hasta mi límite se agotó hoy.' },
  { id: 'speed',      name: 'Speed "El Loco"',             archetype: 'Hiperactivo',  personalityId: 'aggressive', tier: 'standard', isGambler: true,  budgetMult: 1.55, aggro: 0.94, avatar: '💥', bidLine: '¡BOOOOM! ¡PUJA RELÁMPAGO!',                  brokeLine: '¡BROOO! ¡NO ME QUEDA NI UN DÓLAR!' },
  { id: 'rich',       name: 'Rich "El Técnico"',           archetype: 'Estratega',    personalityId: 'cautious',   tier: 'prudent',  isGambler: false, budgetMult: 1.15, aggro: 0.54, avatar: '🧪', bidLine: 'Cálculo técnico positivo en este tick.',      brokeLine: 'Recursos agotados. Aborto puja.' },
];

export function calculateBotBudget(botId: string, C_n: number, vipMult: number = 1): number {
  const bot = SIXTEEN_BOTS.find((b) => b.id === botId);
  const mult = bot ? bot.budgetMult : 1.25;
  return Math.max(20, Math.round(mult * C_n * vipMult));
}

export function calculateAuctionStartingBid(C_n: number): number {
  return Math.max(15, Math.round(C_n * 0.10));
}

export function calculateBotMaxBid(params: {
  perceivedValue: number;
  budget: number;
  aggro: number;
  isGambler: boolean;
  hasSafe: boolean;
  roll?: number;
}): number {
  const { perceivedValue, budget, aggro, isGambler, hasSafe, roll = 0.5 } = params;
  // Competitivo entre 80% y 92% de su valoración percibida del lote
  const pct = Math.max(0.80, Math.min(0.92, 0.80 + aggro * 0.08 + roll * 0.04));
  const safeMult = isGambler && hasSafe ? 1.30 : 1.0;
  return Math.max(0, Math.min(budget, Math.round(perceivedValue * pct * safeMult)));
}

export const SAFE_BASE_PROB = 0.07;
export const SAFE_MAX_PROB = 0.12;

export function calculateSafeProbability(skillBonus: number, hadSafeLastLot: boolean): number {
  if (hadSafeLastLot) return 0;
  return Math.max(0, Math.min(SAFE_MAX_PROB, SAFE_BASE_PROB + Math.max(0, skillBonus)));
}

export const TRAP_TREASURE_CHANCE = 0.35;
export const TRAP_TREASURE_APPARENT_PN_MULT = 2.0;
export const TRAP_TREASURE_AUTH_RATE = 0.60;

export function canBotBidWithinBudget(remainingBudget: number, nextBid: number): boolean {
  return nextBid > 0 && nextBid <= remainingBudget;
}

export const SKILL_SOFT_CAPS = {
  autoFakeDetectMax: 0.75,
  repairDiscountMax: 0.50,
  haggleMax: 1.65,
  flashlightMax: 2.00,
  bossBudgetAdvantageMax: 1.15,
  workshopCritMax: 0.25,
} as const;

export function applySkillSoftCaps(raw: {
  autoFakeDetect?: number;
  repairDiscount?: number;
  haggleMult?: number;
  flashlightMult?: number;
  bossBudgetAdvantage?: number;
  workshopCrit?: number;
}) {
  return {
    autoFakeDetect: Math.max(0, Math.min(SKILL_SOFT_CAPS.autoFakeDetectMax, raw.autoFakeDetect ?? 0)),
    repairDiscount: Math.max(0, Math.min(SKILL_SOFT_CAPS.repairDiscountMax, raw.repairDiscount ?? 0)),
    haggleMult: Math.max(1, Math.min(SKILL_SOFT_CAPS.haggleMax, raw.haggleMult ?? 1)),
    flashlightMult: Math.max(1, Math.min(SKILL_SOFT_CAPS.flashlightMax, raw.flashlightMult ?? 1)),
    bossBudgetAdvantage: Math.max(1, Math.min(SKILL_SOFT_CAPS.bossBudgetAdvantageMax, raw.bossBudgetAdvantage ?? 1)),
    workshopCrit: Math.max(0, Math.min(SKILL_SOFT_CAPS.workshopCritMax, raw.workshopCrit ?? 0)),
  };
}

export function evaluateHybridRequirement(
  branchLevels: Record<number, number>,
  dualBranches: [number, number],
  minLevel: number = 3
): boolean {
  const [b1, b2] = dualBranches;
  return (branchLevels[b1] ?? 0) >= minLevel && (branchLevels[b2] ?? 0) >= minLevel;
}

export interface SkillNodeCountSpec {
  branchNodesPerBranch: number;
  branchCount: number;
  hybridCount: number;
}

export const SKILL_TREE_SPEC: SkillNodeCountSpec = {
  branchNodesPerBranch: 12,
  branchCount: 5,
  hybridCount: 10,
};

export interface MissionSuiteCounts {
  contracts: number;
  stageMissions: number;
  milestones: number;
  total: number;
}

export const MISSIONS_SUITE_COUNTS: MissionSuiteCounts = {
  contracts: 20,
  stageMissions: 40,
  milestones: 15,
  total: 75,
};

export function calculateScaledMissionCash(
  G_n: number,
  kind: 'contract' | 'stage' | 'milestone',
  tierIndex: number = 1,
  prestigeMult: number = 1
): number {
  const base = Math.max(1, G_n);
  if (kind === 'contract') return Math.round(base * 0.30 * prestigeMult);
  if (kind === 'stage') return Math.round(base * 0.85 * prestigeMult);
  return Math.round(base * (1.25 + tierIndex * 0.45) * prestigeMult);
}

export interface VisualThemeSpec {
  id: 'hollow';
  name: string;
  diamonds: number;
  imageSmoothing: boolean;
}

export const VISUAL_THEMES: VisualThemeSpec[] = [
  { id: 'hollow', name: 'Crónica de Hallownest (Vectorial HD)', diamonds: 0, imageSmoothing: true },
];

export function sanitizeThemeOwnership(
  _ownedThemes: string[],
  _equippedTheme: string
): { ownedThemes: VisualThemeSpec['id'][]; equippedTheme: VisualThemeSpec['id'] } {
  return { ownedThemes: ['hollow'], equippedTheme: 'hollow' };
}

export function purchaseVisualTheme(params: {
  diamonds: number;
  ownedThemes: string[];
  themeId: VisualThemeSpec['id'];
}): { ok: boolean; diamonds: number; ownedThemes: string[]; equippedTheme: string } {
  const spec = VISUAL_THEMES.find((t) => t.id === params.themeId);
  if (!spec) {
    return { ok: false, diamonds: params.diamonds, ownedThemes: ['hollow'], equippedTheme: 'hollow' };
  }
  return {
    ok: true,
    diamonds: params.diamonds,
    ownedThemes: ['hollow'],
    equippedTheme: 'hollow',
  };
}

export const MAX_MUSIC_GAIN = 0.28;

export function calculateEffectiveMusicVolume(sliderValue: number): number {
  const normalized = Math.max(0, Math.min(1, Number(sliderValue) || 0));
  return Number((normalized * MAX_MUSIC_GAIN).toFixed(4));
}

export interface BossRuleEntry {
  ruleNumber: 1 | 2 | 3;
  title: string;
  body: string;
}

export const BOSS_TOURNAMENT_RULES: BossRuleEntry[] = [
  {
    ruleNumber: 1,
    title: 'Regla 1: Presupuesto Cerrado',
    body: 'Ambos entráis con un Presupuesto Cerrado (Bn = 3.5×Cn). El dinero no se regenera entre rondas.',
  },
  {
    ruleNumber: 2,
    title: 'Regla 2: Balance Neto en 3 a 5 Rondas',
    body: 'Son 3 a 5 rondas por Balance Neto Acumulado (Valor Real - Pagado). Pasar nunca te elimina en Ronda 1.',
  },
  {
    ruleNumber: 3,
    title: 'Regla 3 (La Clave): Lotes Trampa',
    body: 'Usa la linterna para detectar trasteros trampa, súbele el precio y pulsa Pasar para que el Boss caiga en negativo y vacíe su cartera.',
  },
];

export interface DiamondPackSpec {
  id: string;
  diamonds: number;
  priceLabel: string;
  badge?: string;
}

export const BAZAR_AD_DIAMONDS = 25;

export const BAZAR_DIAMOND_PACKS: DiamondPackSpec[] = [
  { id: 'dia_100', diamonds: 100, priceLabel: '1,99 $', badge: 'INICIAL' },
  { id: 'dia_300', diamonds: 300, priceLabel: '4,99 $', badge: 'POPULAR' },
  { id: 'dia_750', diamonds: 750, priceLabel: '9,99 $', badge: 'MEJOR VALOR' },
];

export const EARLY_GAME_TRAP_RATE = 0.35;

export function getEarlyGameFakeTrapChance(chapterNum: number): number {
  return chapterNum <= 4 ? 0.35 : 0.28;
}

export interface ChapterSimSummary {
  chapter: number;
  locName: string;
  auctionsPlayed: number;
  auctionsWon: number;
  trapsDodged: number;
  trapsBought: number;
  hustlesUsed: number;
  shopSales: number;
  bossAttempts: number;
  bossRoundsPlayed: number;
  cashAtBossChallenge: number;
  cashAfterChapter: number;
}

export interface CampaignSimulationReport {
  seed: number;
  startingCash: number;
  finalCash: number;
  chaptersCompleted: number;
  totalAuctions: number;
  totalWins: number;
  totalTrapsDodged: number;
  totalTrapsBought: number;
  totalHustlesUsed: number;
  totalShopSales: number;
  cap1FirstLotAvgBid: number;
  cap1EndCash: number;
  cap3EndCash: number;
  chapters: ChapterSimSummary[];
}

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function simulateCampaignRun(seed: number = 2026): CampaignSimulationReport {
  const rng = createMulberry32(seed);
  let cash = 500;
  let karma = 0;
  let nextSalePenalty = 0;
  let skillMarginBonus = 1.0;
  let inspectAccuracy = 0.65;

  let totalAuctions = 0;
  let totalWins = 0;
  let totalTrapsDodged = 0;
  let totalTrapsBought = 0;
  let totalHustlesUsed = 0;
  let totalShopSales = 0;
  let cap1BidSum = 0;
  let cap1BidCount = 0;
  let cap1EndCash = 0;
  let cap3EndCash = 0;

  const chapters: ChapterSimSummary[] = [];

  for (let chIdx = 0; chIdx < TEN_LOCATIONS.length; chIdx++) {
    const loc = TEN_LOCATIONS[chIdx];
    let auctionsPlayed = 0;
    let auctionsWon = 0;
    let trapsDodged = 0;
    let trapsBought = 0;
    let hustlesUsed = 0;
    let shopSales = 0;
    let inspectedTotal = 0;
    let profitWins = 0;
    let earnedInStage = 0;

    // Objetivos calibrados para 6-10 subastas por capítulo
    const winsReq = 4;
    const minInspectedReq = 16;
    const profitWinsReq = 3;
    const targetEarnedReq = Math.round(loc.C * 5.0);

    let guard = 0;
    while (
      (auctionsWon < winsReq ||
        inspectedTotal < minInspectedReq ||
        profitWins < profitWinsReq ||
        earnedInStage < targetEarnedReq ||
        cash < loc.B) &&
      guard < 35
    ) {
      guard++;

      if (cash < loc.C * 0.30) {
        const bail = Math.round(loc.C * 0.40);
        cash += bail;
        karma = clampKarma(karma - 5);
        nextSalePenalty = 0.30;
        hustlesUsed++;
        totalHustlesUsed++;
      }

      auctionsPlayed++;
      totalAuctions++;
      inspectedTotal += 3;

      // 35% de lotes llevan Tesoro Trampa (60% auténtica / 40% réplica)
      const hasTrapTreasure = rng() < TRAP_TREASURE_CHANCE;
      const isFakeTrap = hasTrapTreasure && rng() >= TRAP_TREASURE_AUTH_RATE;
      const spottedTrap = isFakeTrap && rng() < inspectAccuracy;

      // Bots competitivos pujan al 80%-92% de su valoración desde una salida fija del 10% Cn
      const startBid = calculateAuctionStartingBid(loc.C);
      const botTarget = Math.round(loc.C * (0.76 + rng() * 0.14));
      const winningBid = Math.max(startBid, Math.min(Math.round(cash * 0.85), botTarget));

      if (loc.num === 1) {
        cap1BidSum += winningBid;
        cap1BidCount++;
      }

      if (spottedTrap) {
        trapsDodged++;
        totalTrapsDodged++;
        continue;
      }

      if (cash < winningBid) {
        continue;
      }

      cash -= winningBid;
      auctionsWon++;
      totalWins++;

      let grossShopValue: number;
      if (isFakeTrap) {
        trapsBought++;
        totalTrapsBought++;
        // Pérdida real si compras réplica sin inspeccionar (~0.52x - 0.76x del coste)
        grossShopValue = Math.round(winningBid * (0.52 + rng() * 0.24));
      } else {
        // Lote sano trabajado en Tienda (Taller + Tasación + Regateo manual) -> x1.60 - x2.15 sobre valor en sala
        const rawAuctionVal = loc.C * (1.02 + rng() * 0.24) + (hasTrapTreasure ? loc.P * 1.15 : 0);
        const shopMasteryMult = (loc.num <= 2 ? 1.62 : 1.78) * skillMarginBonus;
        grossShopValue = Math.round(rawAuctionVal * shopMasteryMult);
      }

      if (nextSalePenalty > 0) {
        grossShopValue = Math.round(grossShopValue * (1 - nextSalePenalty));
        nextSalePenalty = 0;
      }

      cash += grossShopValue;
      shopSales++;
      totalShopSales++;
      earnedInStage += grossShopValue;
      if (grossShopValue > winningBid) profitWins++;

      // Inversión gradual con techos decrecientes
      if (cash > loc.C * 1.1 && rng() < 0.40) {
        const invest = Math.round(loc.C * 0.15);
        if (cash - invest >= loc.C * 0.45) {
          cash -= invest;
          skillMarginBonus = calculateDiminishingMult(chIdx + 1, 0.75, 4);
          inspectAccuracy = Math.min(0.92, inspectAccuracy + 0.02);
        }
      }
    }

    const cashAtBossChallenge = cash;

    // Simular Torneo Justo por Ganancia Neta Acumulada (3 a 5 rondas cerradas con Bn)
    let bossAttempts = 0;
    let bossRoundsPlayed = 0;
    let bossDefeated = false;
    while (!bossDefeated && bossAttempts < 4) {
      bossAttempts++;
      let pBud = Math.round(loc.B * 1.05);
      let bBud = loc.B;
      let pNet = 0;
      let bNet = 0;
      const minReserve = Math.max(25, Math.round(loc.C * 0.25));

      for (let r = 1; r <= loc.rounds; r++) {
        bossRoundsPlayed++;
        const isFinal = r === loc.rounds;
        const isTrapRound = !isFinal && (r === 2 || (loc.rounds >= 4 && r === 3));
        const realVal = Math.round(loc.C * (isTrapRound ? 0.36 : 1.15));
        const appVal = isTrapRound ? Math.round(loc.C * 1.35) : realVal;
        const bossCap = computeBossRoundMaxBid({
          realLotValue: realVal,
          apparentLotValue: appVal,
          isTrapLot: isTrapRound,
          bossBudget: bBud,
          remainingRounds: loc.rounds - r + 1,
          chIdx,
          round: r,
        });

        const playerWins = !isTrapRound && pBud >= bossCap && (rng() < 0.78 || isFinal);
        const paid = playerWins
          ? Math.min(pBud, Math.max(calculateAuctionStartingBid(loc.C), Math.round(realVal * 0.78)))
          : Math.min(bBud, Math.max(calculateAuctionStartingBid(loc.C), bossCap));

        if (playerWins) pBud = Math.max(0, pBud - paid);
        else bBud = Math.max(0, bBud - paid);

        const out = evaluateBossTournamentRound({
          round: r,
          maxRounds: loc.rounds,
          playerWonRound: playerWins,
          isTrapLot: isTrapRound,
          winningBid: paid,
          realLotValue: realVal,
          playerBudgetAfter: pBud,
          bossBudgetAfter: bBud,
          playerNetProfit: pNet,
          bossNetProfit: bNet,
          nextRoundMinStart: minReserve,
        });
        pNet = out.nextPlayerNet;
        bNet = out.nextBossNet;

        if (out.status === 'tournament_won') {
          bossDefeated = true;
          break;
        }
        if (out.status === 'eliminated_bankrupt' || out.status === 'eliminated_final') {
          break;
        }
      }
    }

    const chapterReward = Math.round(loc.C * 0.85);
    cash += chapterReward;
    if (loc.num === 1) cap1EndCash = cash;
    if (loc.num === 3) cap3EndCash = cash;

    chapters.push({
      chapter: loc.num,
      locName: loc.name,
      auctionsPlayed,
      auctionsWon,
      trapsDodged,
      trapsBought,
      hustlesUsed,
      shopSales,
      bossAttempts,
      bossRoundsPlayed,
      cashAtBossChallenge,
      cashAfterChapter: cash,
    });
  }

  return {
    seed,
    startingCash: 500,
    finalCash: cash,
    chaptersCompleted: chapters.length,
    totalAuctions,
    totalWins,
    totalTrapsDodged,
    totalTrapsBought,
    totalHustlesUsed,
    totalShopSales,
    cap1FirstLotAvgBid: cap1BidCount > 0 ? Math.round(cap1BidSum / cap1BidCount) : 0,
    cap1EndCash,
    cap3EndCash,
    chapters,
  };
}

export function computeFlashlightTarget(
  x: number,
  y: number,
  isTouch: boolean,
  canvasHeight: number
): { lightX: number; lightY: number; handX: number; handY: number } {
  const clampedHandY = Math.max(0, Math.min(canvasHeight, y));
  const lightY = isTouch ? Math.max(20, clampedHandY - 75) : clampedHandY;
  return {
    lightX: x,
    lightY,
    handX: x,
    handY: clampedHandY,
  };
}

export const MUSIC_PHASE_TRACKS: Record<'hq' | 'auction_inspect' | 'auction_bid' | 'boss_battle', string[]> = {
  hq:              ['hq_1.mp3', 'hq_2.mp3', 'hq_3.mp3'],
  auction_inspect: ['auction_inspect_1.mp3', 'auction_inspect_2.mp3', 'auction_inspect_3.mp3'],
  auction_bid:     ['auction_bid_1.mp3', 'auction_bid_2.mp3', 'auction_bid_3.mp3'],
  boss_battle:     ['boss_battle_1.mp3', 'boss_battle_2.mp3', 'boss_battle_3.mp3'],
};

export function pickMusicPhaseTrack(
  phase: string,
  availableFiles: string[],
  rng: () => number = Math.random
): string | null {
  if (phase === 'victory') return null;
  const candidates = MUSIC_PHASE_TRACKS[phase as keyof typeof MUSIC_PHASE_TRACKS];
  if (!candidates) return null;
  const matches = candidates.filter((f) => availableFiles.includes(f));
  if (matches.length === 0) return null;
  const idx = Math.max(0, Math.min(matches.length - 1, Math.floor(rng() * matches.length)));
  return `music/${matches[idx]}`;
}

export const GUIDED_STORY_CHAPTER_TITLES: readonly string[] = [
  'El Último Billete',
  'Oro Falso en la Periferia',
  'Chatarra con Alma',
  'La Guerra del Escaparate',
  'Mercancía Sin Sello',
  'Solo con Invitación',
  'Reliquias de Sangre',
  'Marea Alta',
  'Código Blindado',
  'El Legado de los Hermanos',
];

export const LEGACY_BOSS_ID_MAP: Record<string, string> = {
  vito: 'anselmo',
  buitre: 'dama_cobre',
  sonia: 'brutus',
  don_alvaro: 'valeria',
  roldan: 'garrido',
  condesa: 'montemar',
  brenda: 'kronos',
  ibai: 'drake',
  rich: 'viper',
  jimmy: 'arquitecto',
};

export function migrateBossId(id: string): string {
  return LEGACY_BOSS_ID_MAP[id] || id;
}

export function canAccessLocationInStory(locId: number, storyChapter: number): boolean {
  const ch = Math.max(0, Math.floor(storyChapter || 0));
  return locId >= 0 && locId <= ch;
}

export const BOSS_CINEMATIC_DURATION_MS = 4500;
export const BOSS_CINEMATIC_SKIP_LOCK_MS = 1500;

export function canSkipBossCinematic(elapsedMs: number): boolean {
  return Number.isFinite(elapsedMs) && elapsedMs >= BOSS_CINEMATIC_SKIP_LOCK_MS;
}

export function getBossVictoryCinematicSpec(chIdx: number): {
  chapterNum: number;
  chapterTitle: string;
  bossId: string;
  bossName: string;
  nextChapterNum: number | null;
  durationMs: number;
  skipUnlockMs: number;
  unlocksPrestige: boolean;
} {
  const idx = Math.max(0, Math.min(TEN_LOCATIONS.length - 1, Math.floor(chIdx || 0)));
  const loc = TEN_LOCATIONS[idx];
  const isFinal = idx === TEN_LOCATIONS.length - 1;
  return {
    chapterNum: loc.num,
    chapterTitle: GUIDED_STORY_CHAPTER_TITLES[idx],
    bossId: loc.bossId,
    bossName: loc.bossName,
    nextChapterNum: isFinal ? null : loc.num + 1,
    durationMs: BOSS_CINEMATIC_DURATION_MS,
    skipUnlockMs: BOSS_CINEMATIC_SKIP_LOCK_MS,
    unlocksPrestige: isFinal,
  };
}

export function getSkillPointCost(cashCost: number): number {
  const c = Number.isFinite(cashCost) ? Math.max(0, cashCost) : 0;
  if (c < 1000) return 1;
  if (c < 4000) return 2;
  if (c < 15000) return 3;
  if (c < 50000) return 4;
  if (c < 200000) return 6;
  if (c < 1000000) return 9;
  const extraTiers = Math.max(1, Math.floor(Math.log10(c / 1e5)));
  return 9 + extraTiers * 3;
}

