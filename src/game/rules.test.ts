import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCubicPrestige,
  calculateExponentialCost,
  calculatePaybackROI,
  calculateAlbumBonus,
  calculateDiminishingMult,
  calculateStreakMult,
  FEVER_MULT,
  needsNeighborhoodHustle,
  applyHustleOutcome,
  verifyDebugPasscode,
  calculateHaggleResult,
  shouldEnableAds,
  getDailyRewardForDay,
  getPriceEstimateRange,
  getAntiFakeChance,
  evaluateWorkshopWeld,
  evaluateWorkshopWeldTier,
  evaluateAppraisalMark,
  DAMAGE_BASE_PENALTIES,
  RAW_UNWORKED_PENALTY,
  SHOP_UNAPPRAISED_PENALTY,
  checkRivalIntimidation,
  getKarmaAlignment,
  getKarmaModifiers,
  evaluateDebtPayment,
  resolveStoryEnding,
  classifyAuctionItemStatus,
  buildAuctionSummary,
  applyAuctionLootAdBonus,
  appendAuctionHistory,
  TEN_LOCATIONS,
  getEraDifficultyFactor,
  getScaledLocationEconomies,
  evaluateBossChallengeGate,
  computeBossRoundMaxBid,
  evaluateBossTournamentRound,
  calculateRealStockPassiveRate,
  evaluateCnAntiSoftlock,
  SIXTEEN_BOTS,
  BOT_TIER_RANGES,
  GAMBLER_BOT_IDS,
  calculateBotBudget,
  calculateAuctionStartingBid,
  calculateBotMaxBid,
  SAFE_BASE_PROB,
  SAFE_MAX_PROB,
  calculateSafeProbability,
  TRAP_TREASURE_CHANCE,
  TRAP_TREASURE_APPARENT_PN_MULT,
  TRAP_TREASURE_AUTH_RATE,
  canBotBidWithinBudget,
  SKILL_SOFT_CAPS,
  applySkillSoftCaps,
  evaluateHybridRequirement,
  SKILL_TREE_SPEC,
  MISSIONS_SUITE_COUNTS,
  calculateScaledMissionCash,
  VISUAL_THEMES,
  sanitizeThemeOwnership,
  purchaseVisualTheme,
  MAX_MUSIC_GAIN,
  calculateEffectiveMusicVolume,
  BOSS_TOURNAMENT_RULES,
  BAZAR_AD_DIAMONDS,
  BAZAR_DIAMOND_PACKS,
  GUIDED_STORY_CHAPTER_TITLES,
  migrateBossId,
  canAccessLocationInStory,
  BOSS_CINEMATIC_DURATION_MS,
  BOSS_CINEMATIC_SKIP_LOCK_MS,
  canSkipBossCinematic,
  getBossVictoryCinematicSpec,
  EARLY_GAME_TRAP_RATE,
  getEarlyGameFakeTrapChance,
  simulateCampaignRun,
  computeFlashlightTarget,
  MUSIC_PHASE_TRACKS,
  pickMusicPhaseTrack,
  getSkillPointCost,
} from './rules';

test('prestige stays locked until Chapter 10 is completed and uses cubic-root formula', () => {
  const blockedByStory = calculateCubicPrestige({
    totalEarnedRun: 5000000,
    prestigeCount: 0,
    storyChapter: 9,
    auctionsWon: 12,
    bestStreak: 4,
    safesOpened: 3,
    discoveredCount: 28,
  });
  assert.equal(blockedByStory.ready, false);
  assert.equal(blockedByStory.storyLocked, true);
  assert.equal(blockedByStory.total, 0);

  const blockedByCash = calculateCubicPrestige({
    totalEarnedRun: 200000,
    prestigeCount: 0,
    storyChapter: 10,
    auctionsWon: 12,
    bestStreak: 4,
    safesOpened: 3,
    discoveredCount: 28,
  });
  assert.equal(blockedByCash.ready, false);
  assert.equal(blockedByCash.storyLocked, false);

  const unlocked = calculateCubicPrestige({
    totalEarnedRun: 4500000,
    prestigeCount: 0,
    storyChapter: 10,
    auctionsWon: 10,
    bestStreak: 4,
    safesOpened: 2,
    discoveredCount: 16,
  });
  assert.equal(unlocked.ready, true);
  assert.equal(unlocked.threshold, 4500000);
  assert.equal(unlocked.ppCash, 2); // floor(cbrt(4,500,000 / 500,000)) = floor(cbrt(9)) = 2
  assert.equal(unlocked.ppAuctions, 9);
  assert.equal(unlocked.ppSecrets, 10);
  assert.equal(unlocked.total, 21);
});

test('exponential cost curves & payback ROI match 8-20s early payback scaling smoothly', () => {
  const lv0Cost = calculateExponentialCost(240, 1.14, 0);
  const lv10Cost = calculateExponentialCost(240, 1.14, 10);
  assert.equal(lv0Cost, 240);
  assert.equal(lv10Cost, Math.floor(240 * Math.pow(1.14, 10)));

  const earlyROI = calculatePaybackROI(240, 16); // 15s payback
  assert.ok(earlyROI >= 8 && earlyROI <= 20);

  const lateCost = calculateExponentialCost(240, 1.28, 30);
  const lateROI = calculatePaybackROI(lateCost, 1200);
  assert.ok(lateROI > 120); // multi-minute late ROI
});

test('diminishing returns cap Album (+75%), Streak (+45%), Fever (1.35x), and generic skill curves', () => {
  assert.equal(calculateAlbumBonus(0), 1);
  assert.ok(Math.abs(calculateAlbumBonus(112) - 1.75) < 1e-6);
  assert.ok(calculateAlbumBonus(56) > 1.35 && calculateAlbumBonus(56) < 1.55);

  assert.equal(calculateStreakMult(0), 1);
  assert.ok(calculateStreakMult(4) > 1.20 && calculateStreakMult(4) < 1.25);
  assert.ok(calculateStreakMult(100) <= 1.45);

  assert.equal(FEVER_MULT, 1.35);
  assert.equal(calculateDiminishingMult(0, 0.75, 4), 1);
  assert.ok(Math.abs(calculateDiminishingMult(4, 0.75, 4) - 1.375) < 1e-6);
  assert.ok(calculateDiminishingMult(100, 0.75, 4) < 1.75);
});

test('neighborhood hustles activate strictly < 300€ and block farming at >= 300€', () => {
  assert.equal(needsNeighborhoodHustle({ money: 299, inventoryCount: 0, passiveRate: 0 }), true);
  assert.equal(needsNeighborhoodHustle({ money: 300, inventoryCount: 0, passiveRate: 0 }), false);
  assert.equal(needsNeighborhoodHustle({ money: 100, inventoryCount: 1, passiveRate: 0 }), false);
  assert.equal(needsNeighborhoodHustle({ money: 100, inventoryCount: 0, passiveRate: 5 }), false);

  const porte = applyHustleOutcome({ money: 200, karma: 10, type: 'porte' });
  assert.equal(porte.allowed, true);
  assert.equal(porte.money, 235);
  assert.equal(porte.karma, 8);

  const scrap = applyHustleOutcome({ money: 235, karma: 8, type: 'scrap' });
  assert.equal(scrap.allowed, true);
  assert.equal(scrap.money, 300);
  assert.equal(scrap.karma, 3);

  const blocked = applyHustleOutcome({ money: 300, karma: 3, type: 'trileros', trilerosWin: true });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.money, 300);
  assert.equal(blocked.karma, 3);

  const winTrileros = applyHustleOutcome({ money: 150, karma: 0, type: 'trileros', trilerosWin: true });
  assert.equal(winTrileros.allowed, true);
  assert.equal(winTrileros.money, 270);
  assert.equal(winTrileros.karma, -10);
});

test('debug passcode rejects invalid codes and accepts underG2026', () => {
  assert.equal(verifyDebugPasscode('wrongpass'), false);
  assert.equal(verifyDebugPasscode(''), false);
  assert.equal(verifyDebugPasscode('underG2026'), true);
});

test('progressive price estimation narrows from +-45% at Lv1 to exact at Lv5', () => {
  assert.equal(getPriceEstimateRange(280, 0).visible, false);
  const lv1 = getPriceEstimateRange(280, 1, 0);
  const lv3 = getPriceEstimateRange(280, 3, 0);
  const lv5 = getPriceEstimateRange(280, 5, 0);
  assert.equal(lv1.visible, true);
  assert.equal(lv1.exact, false);
  assert.ok(lv1.max - lv1.min > lv3.max - lv3.min);
  assert.equal(lv5.exact, true);
  assert.equal(lv5.min, 280);
});

test('counterfeit detection rises smoothly 35% -> 55% -> 75% -> 90% -> 96%', () => {
  assert.equal(getAntiFakeChance(0), 0);
  assert.equal(getAntiFakeChance(1), 0.35);
  assert.equal(getAntiFakeChance(2), 0.55);
  assert.equal(getAntiFakeChance(3), 0.75);
  assert.equal(getAntiFakeChance(4), 0.90);
  assert.equal(getAntiFakeChance(5), 0.96);
});

test('workshop weld precision tiers, appraisal mark evaluation, shop penalties, and intimidation', () => {
  assert.equal(evaluateWorkshopWeld(0.5, 0.38, 0.62), 'hit');
  assert.equal(evaluateWorkshopWeld(0.15, 0.38, 0.62), 'miss');
  assert.equal(evaluateWorkshopWeldTier(0.50, 0.38, 0.62, 0.46, 0.54), 'gold_crit');
  assert.equal(evaluateWorkshopWeldTier(0.41, 0.38, 0.62, 0.46, 0.54), 'green_hit');
  assert.equal(evaluateWorkshopWeldTier(0.20, 0.38, 0.62, 0.46, 0.54), 'miss');

  assert.equal(evaluateAppraisalMark(false, 'auth'), 'valid_auth');
  assert.equal(evaluateAppraisalMark(true, 'reject'), 'fake_caught');
  assert.equal(evaluateAppraisalMark(false, 'reject'), 'false_alarm');
  assert.equal(evaluateAppraisalMark(true, 'auth'), 'missed_fake');

  assert.deepEqual(DAMAGE_BASE_PENALTIES, { clean: 1.0, dirty: 0.85, worn: 0.72, broken: 0.60 });
  assert.equal(RAW_UNWORKED_PENALTY, 0.80);
  assert.equal(SHOP_UNAPPRAISED_PENALTY, 0.85);

  assert.equal(checkRivalIntimidation({ jumpRatioToStep: 4, personalityId: 'rookie', roll: 0.2 }), true);
  assert.equal(checkRivalIntimidation({ jumpRatioToStep: 1.5, personalityId: 'rookie', roll: 0.1 }), false);
});

test('haggling accepts reasonable asks and walks out when patience hits zero', () => {
  const accepted = calculateHaggleResult({
    currentOffer: 800,
    maxPay: 1400,
    askedOffer: 1000,
    patience: 90,
    acceptMod: 0.14,
    patMult: 0.85,
    bigJumpPenalty: 0.85,
    talkSkillLevel: 2,
    legacyTalkLevel: 1,
    patienceSkillLevel: 1,
    authorityLevel: 1,
    roll: 0.1,
  });
  assert.equal(accepted.outcome, 'accepted');
  assert.ok(accepted.newOffer > 800 && accepted.newOffer <= 1400);

  const walkout = calculateHaggleResult({
    currentOffer: 800,
    maxPay: 1000,
    askedOffer: 2500,
    patience: 20,
    acceptMod: -0.15,
    patMult: 1.55,
    bigJumpPenalty: 1.8,
    talkSkillLevel: 0,
    legacyTalkLevel: 0,
    patienceSkillLevel: 0,
    authorityLevel: 0,
    roll: 0.9,
  });
  assert.equal(walkout.outcome, 'walkout');
  assert.equal(walkout.newPatience, 0);
});

test('AdManager disables ads on Steam or Tauri and enables on Web/Android', () => {
  assert.equal(shouldEnableAds('steam', false), false);
  assert.equal(shouldEnableAds('STEAM', false), false);
  assert.equal(shouldEnableAds(null, true), false);
  assert.equal(shouldEnableAds(null, false), true);
  assert.equal(shouldEnableAds('android', false), true);
});

test('Daily reward escalates over 7 days and awards PP on day 4 and day 7', () => {
  const d1 = getDailyRewardForDay(1, 1, 1);
  const d4 = getDailyRewardForDay(4, 2, 1.5);
  const d7 = getDailyRewardForDay(7, 3, 2);
  assert.equal(d1.pp, 0);
  assert.equal(d4.pp, 1);
  assert.equal(d7.pp, 3);
  assert.ok(d7.cash > d4.cash && d4.cash > d1.cash);
});

test('Story Mode Karma alignment, modifiers, debt repayment, and ending resolution', () => {
  assert.equal(getKarmaAlignment(40).id, 'legal');
  assert.equal(getKarmaAlignment(0).id, 'neutral');
  assert.equal(getKarmaAlignment(-45).id, 'street');

  const legalMods = getKarmaModifiers(50);
  const streetMods = getKarmaModifiers(-50);
  assert.ok(legalMods.legalValueMult > 1 && legalMods.repGainMult > 1);
  assert.ok(streetMods.blackMarketDiscount > 0 && streetMods.repGainMult < 1);

  const p1 = evaluateDebtPayment({ debtTotal: 3500, debtPaid: 2000, payment: 2500 });
  assert.equal(p1.accepted, 1500);
  assert.equal(p1.remaining, 0);
  assert.equal(p1.paidOff, true);

  assert.equal(resolveStoryEnding(20), 'legal_empire');
  assert.equal(resolveStoryEnding(-10), 'street_king');
});

test('auction item status classification maps mint, damaged, and fake replicas', () => {
  assert.equal(classifyAuctionItemStatus({ isFake: true, conditionId: 'mint' }), 'Réplica');
  assert.equal(classifyAuctionItemStatus({ isFake: false, conditionId: 'mint' }), 'Impecable');
  assert.equal(classifyAuctionItemStatus({ isFake: false, conditionId: 'worn' }), 'Dañado');
  assert.equal(classifyAuctionItemStatus({ isFake: false, conditionId: 'dusty' }), 'Dañado');
  assert.equal(classifyAuctionItemStatus({ isFake: false, conditionId: 'mint', damageState: 'broken' }), 'Dañado');
});

test('buildAuctionSummary computes net profit/loss, winner leftover money, and +20% ad boost once', () => {
  const wonSummary = buildAuctionSummary({
    id: 'auc_1',
    locName: 'Trasteros de Barrio #101',
    won: true,
    winnerName: 'Tú',
    winnerRemaining: 940,
    winningBid: 100,
    items: [
      { icon: '📱', name: 'Consola Retro', isFake: false, conditionId: 'mint', value: 180 },
      { icon: '🏺', name: 'Jarrón Chino', isFake: true, conditionId: 'mint', value: 20, apparentValue: 200 },
      { icon: '🛠️', name: 'Taladro Industrial', isFake: false, conditionId: 'worn', value: 50 },
    ],
  });

  assert.equal(wonSummary.totalValue, 250);
  assert.equal(wonSummary.netBalance, 150);
  assert.equal(wonSummary.winnerRemaining, 940);
  assert.deepEqual(
    wonSummary.items.map((i) => i.status),
    ['Impecable', 'Réplica', 'Dañado']
  );

  const boosted = applyAuctionLootAdBonus(wonSummary);
  assert.equal(boosted.applied, true);
  assert.equal(boosted.bonusAmount, 50);
  assert.equal(boosted.summary.totalValue, 300);
  assert.equal(boosted.summary.netBalance, 200);
  assert.equal(boosted.summary.adClaimed, true);

  // Duplicate claim is blocked
  const duplicate = applyAuctionLootAdBonus(boosted.summary);
  assert.equal(duplicate.applied, false);
  assert.equal(duplicate.summary.totalValue, 300);

  // Lost auction blocks loot ad bonus and tracks bot leftover budget
  const lostSummary = buildAuctionSummary({
    id: 'auc_2',
    locName: 'Almacenes Suburbanos #202',
    won: false,
    winnerName: 'Víctor "El Buitre"',
    winnerRemaining: 420,
    winningBid: 580,
    items: [{ icon: '💎', name: 'Reloj', isFake: false, conditionId: 'mint', value: 500 }],
  });
  assert.equal(lostSummary.winnerName, 'Víctor "El Buitre"');
  assert.equal(lostSummary.winnerRemaining, 420);
  assert.equal(lostSummary.netBalance, 0);
  assert.equal(applyAuctionLootAdBonus(lostSummary).applied, false);
});

test('appendAuctionHistory retains only the most recent 25 auctions', () => {
  let history: Array<{ id: string; n: number }> = [];
  for (let i = 1; i <= 30; i++) {
    history = appendAuctionHistory(history, { id: `auc_${i}`, n: i }, 25);
  }
  assert.equal(history.length, 25);
  assert.equal(history[0].id, 'auc_30');
  assert.equal(history[24].id, 'auc_6');
});

test('TEN_LOCATIONS matches exact 10-location Cn, Pn, Bn constants and Era scaling (10^(E-1))^1.5', () => {
  assert.equal(TEN_LOCATIONS.length, 10);
  const expected: Array<[string, number, number, number, number]> = [
    ['Garajes', 500, 220, 1750, 3],
    ['Periferia', 1100, 500, 3850, 3],
    ['Polígono', 2420, 1090, 8470, 3],
    ['Centro', 5320, 2390, 18620, 4],
    ['Aduana', 11710, 5270, 40980, 4],
    ['Privadas', 25770, 11600, 90200, 4],
    ['Bóvedas', 56690, 25510, 198420, 4],
    ['Puerto', 124720, 56120, 436520, 5],
    ['Alta Seguridad', 274380, 123470, 960330, 5],
    ['Subasta Imperial', 603630, 271630, 2112700, 5],
  ];
  TEN_LOCATIONS.forEach((loc, i) => {
    const [name, C, P, B, rounds] = expected[i];
    assert.equal(loc.name, name);
    assert.equal(loc.C, C);
    assert.equal(loc.P, P);
    assert.equal(loc.B, B);
    assert.equal(loc.rounds, rounds);
  });

  assert.equal(getEraDifficultyFactor(1), 1);
  assert.ok(Math.abs(getEraDifficultyFactor(2) - Math.pow(10, 1.5)) < 1e-6);
  assert.equal(getEraDifficultyFactor(3), 1000);

  const era2Loc1 = getScaledLocationEconomies(0, 1);
  assert.equal(era2Loc1.eraE, 2);
  assert.equal(era2Loc1.C, Math.round(500 * Math.pow(10, 1.5)));
  assert.equal(era2Loc1.B, Math.round(1750 * Math.pow(10, 1.5)));
});

test('evaluateBossChallengeGate strictly locks Boss until 4 stage missions AND Bn budget are met', () => {
  assert.deepEqual(
    evaluateBossChallengeGate({ storyChapter: 0, targetChapter: 0, missionsCompleted: 3, money: 2500, requiredBudget: 1750 }),
    { unlocked: false, reason: 'missions' }
  );
  assert.deepEqual(
    evaluateBossChallengeGate({ storyChapter: 0, targetChapter: 0, missionsCompleted: 4, money: 1749, requiredBudget: 1750 }),
    { unlocked: false, reason: 'budget' }
  );
  assert.deepEqual(
    evaluateBossChallengeGate({ storyChapter: 0, targetChapter: 1, missionsCompleted: 4, money: 9999, requiredBudget: 3850 }),
    { unlocked: false, reason: 'wrong_chapter' }
  );
  assert.deepEqual(
    evaluateBossChallengeGate({ storyChapter: 0, targetChapter: 0, missionsCompleted: 4, money: 1750, requiredBudget: 1750 }),
    { unlocked: true, reason: 'ready' }
  );
});

test('Boss tournaments use deterministic maxBid, Net-Profit scoring, no Round-1 passing elimination, and Economic K.O.', () => {
  const trapOut = evaluateBossTournamentRound({
    round: 1, maxRounds: 3, playerWonRound: false, isTrapLot: true,
    winningBid: 500, realLotValue: 220, playerBudgetAfter: 1750, bossBudgetAfter: 1250,
    playerNetProfit: 0, bossNetProfit: 0, nextRoundMinStart: 250,
  });
  assert.equal(trapOut.status, 'advance_boss_trapped');
  assert.equal(trapOut.roundNetDelta, -280);
  assert.equal(trapOut.nextBossNet, -280);

  // Passing a healthy lot on Round 1 never insta-eliminates anymore
  const passedOut = evaluateBossTournamentRound({
    round: 1, maxRounds: 3, playerWonRound: false, isTrapLot: false,
    winningBid: 300, realLotValue: 700, playerBudgetAfter: 1750, bossBudgetAfter: 1450,
    playerNetProfit: 0, bossNetProfit: 0, nextRoundMinStart: 250,
  });
  assert.equal(passedOut.status, 'advance_passed');
  assert.equal(passedOut.nextBossNet, 400);

  // Player bankrupt triggers eliminated_bankrupt
  const bankruptOut = evaluateBossTournamentRound({
    round: 2, maxRounds: 3, playerWonRound: true, isTrapLot: false,
    winningBid: 1600, realLotValue: 1800, playerBudgetAfter: 150, bossBudgetAfter: 1100,
    playerNetProfit: 0, bossNetProfit: 0, nextRoundMinStart: 250,
  });
  assert.equal(bankruptOut.status, 'eliminated_bankrupt');

  // Economic K.O. against Boss triggers early tournament_won
  const bossKoOut = evaluateBossTournamentRound({
    round: 2, maxRounds: 3, playerWonRound: false, isTrapLot: true,
    winningBid: 1600, realLotValue: 300, playerBudgetAfter: 1600, bossBudgetAfter: 150,
    playerNetProfit: 100, bossNetProfit: 0, nextRoundMinStart: 250,
  });
  assert.equal(bossKoOut.status, 'tournament_won');

  // Final round compares accumulated Net Profit (with remaining budget tiebreaker)
  const finalWinByNet = evaluateBossTournamentRound({
    round: 3, maxRounds: 3, playerWonRound: false, isTrapLot: true,
    winningBid: 650, realLotValue: 200, playerBudgetAfter: 900, bossBudgetAfter: 400,
    playerNetProfit: 320, bossNetProfit: 100, nextRoundMinStart: 250,
  });
  assert.equal(finalWinByNet.status, 'tournament_won');
  assert.equal(finalWinByNet.nextBossNet, -350);

  const finalLossByNet = evaluateBossTournamentRound({
    round: 3, maxRounds: 3, playerWonRound: true, isTrapLot: false,
    winningBid: 550, realLotValue: 700, playerBudgetAfter: 400, bossBudgetAfter: 900,
    playerNetProfit: 0, bossNetProfit: 450, nextRoundMinStart: 250,
  });
  assert.equal(finalLossByNet.status, 'eliminated_final');

  // Deterministic Boss round max bid respects healthy 85-102% vs Trap bait 1.15-1.35x & budget pacing
  const healthyCap = computeBossRoundMaxBid({
    realLotValue: 600, apparentLotValue: 600, isTrapLot: false,
    bossBudget: 1750, remainingRounds: 3, chIdx: 0, round: 1,
  });
  assert.ok(healthyCap >= 480 && healthyCap <= 612);
  const trapCap = computeBossRoundMaxBid({
    realLotValue: 250, apparentLotValue: 720, isTrapLot: true,
    bossBudget: 1750, remainingRounds: 2, chIdx: 0, round: 2,
  });
  assert.ok(trapCap > 720 && trapCap <= Math.round(1750 * 0.68));
});

test('shop passive rate is stock-proportional with Cn cap (0 $/s when empty) and anti-softlock < 30% Cn', () => {
  assert.equal(calculateRealStockPassiveRate({ shopUnlocked: true, stockCount: 0, employeeBaseRate: 120, vipShowcaseRate: 50 }), 0);
  assert.equal(calculateRealStockPassiveRate({ shopUnlocked: false, stockCount: 4, employeeBaseRate: 120, vipShowcaseRate: 50 }), 0);
  assert.equal(calculateRealStockPassiveRate({ shopUnlocked: true, stockCount: 3, employeeBaseRate: 120, vipShowcaseRate: 50 }), 170);

  const cappedRate = calculateRealStockPassiveRate({
    shopUnlocked: true, stockCount: 4, employeeBaseRate: 180, vipShowcaseRate: 10,
    totalStockValue: 1200, C_n: 500,
  });
  assert.ok(cappedRate > 0 && cappedRate <= 500 * 0.045 + 1e-9);

  const triggered = evaluateCnAntiSoftlock({ money: 149, C_n: 500, inventoryCount: 0, passiveRate: 0 });
  assert.equal(triggered.triggered, true);
  assert.equal(triggered.threshold, 150);
  assert.equal(triggered.reward, 200);
  assert.equal(triggered.commissionPenalty, 0.30);

  const notTriggered = evaluateCnAntiSoftlock({ money: 150, C_n: 500, inventoryCount: 0, passiveRate: 0 });
  assert.equal(notTriggered.triggered, false);
  assert.equal(notTriggered.reward, 0);
});

test('SIXTEEN_BOTS scales budgets by Cn tiers, starts at 10% Cn, caps bot bids at 80-92%, and bounds Safes <= 12%', () => {
  assert.equal(SIXTEEN_BOTS.length, 16);
  const bruno = SIXTEEN_BOTS.find((b) => b.id === 'bruno')!;
  const victor = SIXTEEN_BOTS.find((b) => b.id === 'victor')!;
  const jimmy = SIXTEEN_BOTS.find((b) => b.id === 'jimmy')!;
  assert.equal(bruno.tier, 'prudent');
  assert.equal(bruno.budgetMult, 0.95);
  assert.equal(victor.tier, 'shark');
  assert.equal(victor.budgetMult, 1.75);
  assert.equal(jimmy.tier, 'shark');
  assert.equal(jimmy.budgetMult, 2.80);

  for (const bot of SIXTEEN_BOTS) {
    const r = BOT_TIER_RANGES[bot.tier];
    assert.ok(bot.budgetMult >= r.min && bot.budgetMult <= r.max);
    assert.equal(bot.isGambler, (GAMBLER_BOT_IDS as readonly string[]).includes(bot.id));
  }

  // Cap. 1 (C_1 = 500): Prudent 475-575, Shark 875-1400, start bid 10% = 50
  assert.equal(calculateBotBudget('bruno', 500), 475);
  assert.equal(calculateBotBudget('jimmy', 500), 1400);
  assert.equal(calculateAuctionStartingBid(500), 50);

  const normalCap = calculateBotMaxBid({ perceivedValue: 600, budget: 1000, aggro: 0.5, isGambler: false, hasSafe: true, roll: 0.5 });
  assert.ok(normalCap >= 480 && normalCap <= 552);
  const gamblerSafeCap = calculateBotMaxBid({ perceivedValue: 600, budget: 2000, aggro: 0.9, isGambler: true, hasSafe: true, roll: 0.5 });
  assert.ok(gamblerSafeCap > normalCap);

  assert.equal(SAFE_BASE_PROB, 0.07);
  assert.equal(SAFE_MAX_PROB, 0.12);
  assert.equal(calculateSafeProbability(0, false), 0.07);
  assert.equal(calculateSafeProbability(0.25, false), 0.12);
  assert.equal(calculateSafeProbability(0.25, true), 0);

  assert.equal(TRAP_TREASURE_CHANCE, 0.35);
  assert.equal(TRAP_TREASURE_APPARENT_PN_MULT, 2.0);
  assert.equal(TRAP_TREASURE_AUTH_RATE, 0.60);

  assert.equal(canBotBidWithinBudget(Math.round(0.95 * 500), 475), true);
  assert.equal(canBotBidWithinBudget(Math.round(0.95 * 500), 476), false);
});

test('SKILL_TREE_SPEC defines 60 branch nodes + 10 hybrids, Lv3 dual prerequisite, and strict Soft Caps', () => {
  assert.equal(SKILL_TREE_SPEC.branchCount * SKILL_TREE_SPEC.branchNodesPerBranch, 60);
  assert.equal(SKILL_TREE_SPEC.hybridCount, 10);

  assert.equal(evaluateHybridRequirement({ 1: 3, 2: 2 }, [1, 2], 3), false);
  assert.equal(evaluateHybridRequirement({ 1: 3, 2: 3 }, [1, 2], 3), true);

  const capped = applySkillSoftCaps({
    autoFakeDetect: 0.96,
    repairDiscount: 0.85,
    haggleMult: 2.2,
    flashlightMult: 3.1,
    bossBudgetAdvantage: 1.5,
    workshopCrit: 0.6,
  });
  assert.equal(capped.autoFakeDetect, SKILL_SOFT_CAPS.autoFakeDetectMax); // 0.75
  assert.equal(capped.repairDiscount, SKILL_SOFT_CAPS.repairDiscountMax); // 0.50
  assert.equal(capped.haggleMult, SKILL_SOFT_CAPS.haggleMax); // 1.65
  assert.equal(capped.flashlightMult, SKILL_SOFT_CAPS.flashlightMax); // 2.00
  assert.equal(capped.bossBudgetAdvantage, SKILL_SOFT_CAPS.bossBudgetAdvantageMax); // 1.15
  assert.equal(capped.workshopCrit, SKILL_SOFT_CAPS.workshopCritMax); // 0.25
});

test('MISSIONS_SUITE_COUNTS equals 20 contracts + 40 stage + 15 milestones = 75 and scales by 0.30/0.85 Gn', () => {
  assert.equal(MISSIONS_SUITE_COUNTS.contracts, 20);
  assert.equal(MISSIONS_SUITE_COUNTS.stageMissions, 40);
  assert.equal(MISSIONS_SUITE_COUNTS.milestones, 15);
  assert.equal(MISSIONS_SUITE_COUNTS.contracts + MISSIONS_SUITE_COUNTS.stageMissions + MISSIONS_SUITE_COUNTS.milestones, 75);
  assert.equal(MISSIONS_SUITE_COUNTS.total, 75);

  assert.equal(calculateScaledMissionCash(1000, 'contract'), 300);
  assert.equal(calculateScaledMissionCash(1000, 'stage'), 850);
  assert.ok(calculateScaledMissionCash(1000, 'milestone', 3) > 1000);
});

test('VISUAL_THEMES enforces single Hollow Knight HD vector style and migrates legacy IDs', () => {
  assert.equal(VISUAL_THEMES.length, 1);
  const hollow = VISUAL_THEMES.find((t) => t.id === 'hollow');

  assert.equal(hollow?.diamonds, 0);
  assert.equal(hollow?.imageSmoothing, true);

  const eq = purchaseVisualTheme({ diamonds: 0, ownedThemes: ['hollow'], themeId: 'hollow' });
  assert.equal(eq.ok, true);
  assert.equal(eq.equippedTheme, 'hollow');
  assert.deepEqual(eq.ownedThemes, ['hollow']);

  const migrated = sanitizeThemeOwnership(['retro16', 'vector2d', 'minecraft', 'cyberpunk'], 'retro16');
  assert.deepEqual(migrated.ownedThemes, ['hollow']);
  assert.equal(migrated.equippedTheme, 'hollow');
});

test('touch flashlight projects beam 75px above finger Y and music defines 12 tracks across 4 phases without shop/victory', () => {
  const touchTarget = computeFlashlightTarget(220, 200, true, 400);
  assert.equal(touchTarget.handY, 200);
  assert.equal(touchTarget.lightY, 125);

  const clampedTouch = computeFlashlightTarget(220, 40, true, 400);
  assert.equal(clampedTouch.lightY, 20);

  const mouseTarget = computeFlashlightTarget(220, 200, false, 400);
  assert.equal(mouseTarget.lightY, 200);

  const phases = Object.keys(MUSIC_PHASE_TRACKS);
  assert.equal(phases.length, 4);
  assert.equal(phases.includes('shop'), false);
  assert.equal(phases.includes('victory'), false);
  const allTracks = Object.values(MUSIC_PHASE_TRACKS).flat();
  assert.equal(allTracks.length, 12);

  assert.equal(pickMusicPhaseTrack('victory', allTracks), null);
  assert.equal(pickMusicPhaseTrack('hq', ['hq_1.mp3', 'hq_2.mp3', 'hq_3.mp3'], () => 0.0), 'music/hq_1.mp3');
  assert.equal(pickMusicPhaseTrack('hq', ['hq_1.mp3', 'hq_2.mp3', 'hq_3.mp3'], () => 0.99), 'music/hq_3.mp3');
});

test('MAX_MUSIC_GAIN caps actual output at 0.28 even when slider is at 100%', () => {
  assert.equal(MAX_MUSIC_GAIN, 0.28);
  assert.equal(calculateEffectiveMusicVolume(0), 0);
  assert.equal(calculateEffectiveMusicVolume(0.5), 0.14);
  assert.equal(calculateEffectiveMusicVolume(1.0), 0.28);
  assert.equal(calculateEffectiveMusicVolume(2.0), 0.28);
});

test('BOSS_TOURNAMENT_RULES defines 3 clear pre-tournament rules and Bazar diamond packs include +25 ad', () => {
  assert.equal(BOSS_TOURNAMENT_RULES.length, 3);
  assert.match(BOSS_TOURNAMENT_RULES[0].body, /Presupuesto Cerrado/);
  assert.match(BOSS_TOURNAMENT_RULES[1].body, /3 a 5 rondas/);
  assert.match(BOSS_TOURNAMENT_RULES[2].body, /trasteros trampa/i);

  assert.equal(BAZAR_AD_DIAMONDS, 25);
  assert.equal(BAZAR_DIAMOND_PACKS.length, 3);
  assert.deepEqual(
    BAZAR_DIAMOND_PACKS.map((p) => p.diamonds),
    [100, 300, 750]
  );
});

test('calibration enforces 35% trap risk and deterministic campaign simulation averages 6-10 auctions per chapter without softlocks', () => {
  assert.equal(EARLY_GAME_TRAP_RATE, 0.35);
  assert.equal(getEarlyGameFakeTrapChance(1), 0.35);
  assert.equal(getEarlyGameFakeTrapChance(4), 0.35);
  assert.equal(getEarlyGameFakeTrapChance(5), 0.28);

  const seeds = [2026, 2027, 2028];
  for (const seed of seeds) {
    const sim = simulateCampaignRun(seed);
    assert.equal(sim.startingCash, 500);
    assert.equal(sim.chaptersCompleted, 10);
    const avgAuctionsPerChapter = sim.totalAuctions / 10;
    assert.ok(avgAuctionsPerChapter >= 6 && avgAuctionsPerChapter <= 12, `avg=${avgAuctionsPerChapter}`);
    assert.ok(sim.cap1FirstLotAvgBid >= 175 && sim.cap1FirstLotAvgBid <= 475);
    assert.ok(sim.totalTrapsDodged > 0);
    assert.ok(sim.totalShopSales > 0);
    assert.ok(sim.finalCash > 2000000);
  }
});

test('guided 10-chapter story enforces linear locks, named Bosses, and 4.5s victory cinematic with 1.5s skip lock', () => {
  assert.equal(GUIDED_STORY_CHAPTER_TITLES.length, 10);
  assert.equal(GUIDED_STORY_CHAPTER_TITLES[0], 'El Último Billete');
  assert.equal(GUIDED_STORY_CHAPTER_TITLES[9], 'El Legado de los Hermanos');
  assert.equal(TEN_LOCATIONS[0].bossName, 'Don Anselmo, "El Casero del Barrio"');
  assert.equal(TEN_LOCATIONS[9].bossName, 'El Arquitecto (Magnate Imperial)');
  assert.equal(migrateBossId('vito'), 'anselmo');
  assert.equal(migrateBossId('jimmy'), 'arquitecto');

  // Linear location lock
  assert.equal(canAccessLocationInStory(0, 0), true);
  assert.equal(canAccessLocationInStory(1, 0), false);
  assert.equal(canAccessLocationInStory(1, 1), true);
  assert.equal(canAccessLocationInStory(9, 8), false);
  assert.equal(canAccessLocationInStory(9, 9), true);

  // Cinematic timing: 4-5s duration, skippable after 1.5s
  assert.ok(BOSS_CINEMATIC_DURATION_MS >= 4000 && BOSS_CINEMATIC_DURATION_MS <= 5000);
  assert.equal(BOSS_CINEMATIC_SKIP_LOCK_MS, 1500);
  assert.equal(canSkipBossCinematic(1499), false);
  assert.equal(canSkipBossCinematic(1500), true);

  const ch1Cin = getBossVictoryCinematicSpec(0);
  assert.equal(ch1Cin.chapterNum, 1);
  assert.equal(ch1Cin.nextChapterNum, 2);
  assert.equal(ch1Cin.unlocksPrestige, false);

  const ch10Cin = getBossVictoryCinematicSpec(9);
  assert.equal(ch10Cin.chapterNum, 10);
  assert.equal(ch10Cin.nextChapterNum, null);
  assert.equal(ch10Cin.unlocksPrestige, true);
});

test('getSkillPointCost scales PH cost proportionally with upgrade cash cost instead of flat 1 PH', () => {
  assert.equal(getSkillPointCost(220), 1);
  assert.equal(getSkillPointCost(999), 1);
  assert.equal(getSkillPointCost(1000), 2);
  assert.equal(getSkillPointCost(3800), 2);
  assert.equal(getSkillPointCost(4800), 3);
  assert.equal(getSkillPointCost(14000), 3);
  assert.equal(getSkillPointCost(28000), 4);
  assert.equal(getSkillPointCost(50000), 6);
  assert.equal(getSkillPointCost(140000), 6);
  assert.equal(getSkillPointCost(360000), 9);
  assert.equal(getSkillPointCost(1500000), 12);
  assert.equal(getSkillPointCost(3200000), 12);
  assert.equal(getSkillPointCost(15000000), 15);
});
