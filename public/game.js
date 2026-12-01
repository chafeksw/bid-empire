/* ============================================================================
   GAME.JS - UI XL, MARCOS RPG, ADMANAGER, RETENCION (DIARIA/OBJETIVO/HAPTICA)
   ============================================================================ */

/* ============================================================================
   1. MOTOR BIGNUM Y PARSEO DE SUFIJOS (K, M, B, T, Qa...)
   ============================================================================ */
class BigNum {
  constructor(m = 0, e = 0) {
    if (m instanceof BigNum) { this.m = m.m; this.e = m.e; return; }
    if (typeof m === 'string') { const p = parseBigNum(m); this.m = p.m; this.e = p.e; return; }
    this.m = Number(m) || 0; this.e = Number(e) || 0; this.normalize();
  }
  static fromJSON(o) { return o == null ? new BigNum(0, 0) : (typeof o === 'number' ? new BigNum(o, 0) : new BigNum(o.m || 0, o.e || 0)); }
  normalize() {
    if (!isFinite(this.m) || isNaN(this.m) || this.m === 0) { this.m = 0; this.e = 0; return this; }
    const s = this.m < 0 ? -1 : 1, abs = Math.abs(this.m), l = Math.floor(Math.log10(abs));
    if (l !== 0 && isFinite(l)) { this.m = (abs / Math.pow(10, l)) * s; this.e += l; }
    if (Math.abs(this.m) >= 10) { this.m /= 10; this.e += 1; }
    else if (Math.abs(this.m) < 1 && this.m !== 0) { this.m *= 10; this.e -= 1; }
    return this;
  }
  clone() { return new BigNum(this.m, this.e); }
  cmp(o) {
    const b = o instanceof BigNum ? o : new BigNum(o, 0);
    if (this.m === 0 && b.m === 0) return 0;
    if (this.m >= 0 && b.m < 0) return 1;
    if (this.m < 0 && b.m >= 0) return -1;
    if (this.m === 0) return b.m > 0 ? -1 : 1;
    if (b.m === 0) return this.m > 0 ? 1 : -1;
    const s = this.m > 0 ? 1 : -1;
    if (this.e !== b.e) return (this.e > b.e ? 1 : -1) * s;
    return Math.abs(this.m - b.m) < 1e-12 ? 0 : (this.m > b.m ? 1 : -1);
  }
  gt(b) { return this.cmp(b) > 0; } gte(b) { return this.cmp(b) >= 0; } lt(b) { return this.cmp(b) < 0; } lte(b) { return this.cmp(b) <= 0; }
  add(o) {
    const b = o instanceof BigNum ? o : new BigNum(o, 0);
    if (this.m === 0) return b.clone(); if (b.m === 0) return this.clone();
    const d = this.e - b.e; if (d > 14) return this.clone(); if (d < -14) return b.clone();
    return this.e >= b.e ? new BigNum(this.m + b.m * Math.pow(10, -d), this.e) : new BigNum(this.m * Math.pow(10, d) + b.m, b.e);
  }
  sub(o) { const b = o instanceof BigNum ? o : new BigNum(o, 0); return this.add(new BigNum(-b.m, b.e)); }
  mul(o) { const b = o instanceof BigNum ? o : new BigNum(o, 0); return (this.m === 0 || b.m === 0) ? new BigNum(0, 0) : new BigNum(this.m * b.m, this.e + b.e); }
  div(o) { const b = o instanceof BigNum ? o : new BigNum(o, 0); return (b.m === 0 || this.m === 0) ? new BigNum(0, 0) : new BigNum(this.m / b.m, this.e - b.e); }
  pow(exp) {
    if (exp === 0) return new BigNum(1, 0); if (this.m <= 0) return new BigNum(0, 0);
    const l = (Math.log10(this.m) + this.e) * exp, ne = Math.floor(l);
    return new BigNum(Math.pow(10, l - ne), ne);
  }
  log10() { return this.m <= 0 ? 0 : Math.log10(this.m) + this.e; }
  floor() { return this.e < 0 ? new BigNum(0, 0) : (this.e >= 14 ? this.clone() : new BigNum(Math.floor(this.toNumber()), 0)); }
  toNumber() { return this.e > 307 ? (this.m >= 0 ? 1e307 : -1e307) : (this.e < -307 ? 0 : this.m * Math.pow(10, this.e)); }
  static max(a, b) { const ba = a instanceof BigNum ? a : new BigNum(a, 0), bb = b instanceof BigNum ? b : new BigNum(b, 0); return ba.gte(bb) ? ba : bb; }
  static min(a, b) { const ba = a instanceof BigNum ? a : new BigNum(a, 0), bb = b instanceof BigNum ? b : new BigNum(b, 0); return ba.lte(bb) ? ba : bb; }
}

const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
const SUFFIX_MAP = {};
SUFFIXES.forEach((s, i) => { if (s) SUFFIX_MAP[s.toLowerCase()] = i * 3; });

function parseBigNum(str) {
  if (str == null) return new BigNum(0, 0);
  if (str instanceof BigNum) return str.clone();
  let c = String(str).trim().replace(/[€$]/g, '').replace(/\s+/g, '');
  if (!c) return new BigNum(0, 0);
  if (/^-?\d{1,3}(?:,\d{3})+$/.test(c)) c = c.replace(/,/g, '');
  else if (/^-?\d{1,3}(?:\.\d{3})+$/.test(c)) c = c.replace(/\./g, '');
  else c = c.replace(/,/g, '.');
  const sci = c.match(/^(-?\d+(?:\.\d+)?)[eE]([+-]?\d+)$/);
  if (sci) return new BigNum(parseFloat(sci[1]), parseInt(sci[2], 10));
  const suf = c.match(/^(-?\d+(?:\.\d+)?)([a-zA-Z]+)$/);
  if (suf) { const exp = SUFFIX_MAP[suf[2].toLowerCase()]; if (exp !== undefined) return new BigNum(parseFloat(suf[1]), exp); }
  const n = parseFloat(c);
  return isFinite(n) ? new BigNum(n, 0) : new BigNum(0, 0);
}

function formatNum(val, dec = 2) {
  const bn = val instanceof BigNum ? val : new BigNum(val, 0);
  if (bn.m === 0) return '0';
  if (bn.m < 0) return '-' + formatNum(new BigNum(-bn.m, bn.e), dec);
  const loc = (typeof G !== 'undefined' && G && G.lang === 'es') ? 'es-ES' : 'en-US';
  if (bn.e < 3) return bn.e < 0 ? bn.toNumber().toFixed(2) : Math.round(bn.toNumber()).toLocaleString(loc);
  const tier = Math.floor(bn.e / 3);
  if (tier < SUFFIXES.length) { const sc = bn.m * Math.pow(10, bn.e - tier * 3); return sc.toFixed(sc >= 100 ? 1 : dec).replace(/\.0+$/, '') + SUFFIXES[tier]; }
  return bn.m.toFixed(2) + 'e' + bn.e;
}
function formatMoney(v) {
  const bn = v instanceof BigNum ? v : new BigNum(v, 0);
  if (bn.m < 0) return '-$' + formatNum(new BigNum(-bn.m, bn.e));
  return '$' + formatNum(bn);
}
function formatDollar(v) { return formatMoney(v); }

const I18N = {
  es: {
    orientTitle: 'Gira tu dispositivo en horizontal',
    orientSub: 'Este juego requiere modo horizontal y pantalla completa para ocultar la barra del navegador y verse mucho más grande.',
    orientBtn: '⛶ Pantalla Completa y Horizontal',
    prolKicker: 'CRÓNICA DE LOS HERMANOS · CAPÍTULO 1',
    prolTitle: 'El Último Billete',
    prolCopy: 'Tu hermano mayor <strong>Marcos</strong> vacía sus últimos ahorros sobre la mesa: <strong>$500</strong> y una linterna de mano. Diez zonas de subastas separan vuestro taller de la <strong>Subasta Imperial</strong>, custodiadas por diez Jefes y lotes trampa.',
    prolP1T: '1. Historia y Bosses',
    prolP1D: 'Supera 4 misiones y vence al Jefe de cada zona para desbloquear la siguiente.',
    prolP2T: '2. Ojo Clínico',
    prolP2D: 'Ilumina piezas con tu linterna, evita réplicas trampa y fuerza cajas fuertes.',
    prolP3T: '3. Árbol y VIP',
    prolP3D: 'Invierte en tu Árbol de Habilidades, colecciona 4 Reliquias y cumple Encargos VIP.',
    prolStart: '🔨 Empezar en el HQ',
    lvShort: 'Nv.',
    spShort: 'PH',
    hqOwnerSub: 'Taller · Marcos & Tú',
    hqDefaultName: 'Martillo Dorado',
    hqShelfLabel: 'Tus mejores hallazgos',
    tierGarage: 'Garaje',
    tierWarehouse: 'Local',
    tierEmpire: 'Emporio',
    kpiBought: 'Trasteros comprados',
    kpiProfit: 'Beneficio total',
    kpiBest: 'Mejor trato',
    kpiCol: 'Colección',
    adBonusBtn: 'Anuncio: +{amt}',
    bailoutUrgentBtn: '¡Sin saldo (< {thr})! Ver Anuncio',
    hqFeverBtn: 'Fiebre x1.35',
    hqFeverActive: 'Fiebre {sec}s',
    hqFeverTitle: 'Ver anuncio para ganar +35% durante 5 min',
    outOfCashTitle: 'Sin efectivo suficiente',
    outOfCashDesc: 'Te has quedado sin saldo para esta subasta (necesitas {need}). Mira un anuncio corto para recibir {amt} y seguir jugando.',
    outOfCashBtn: '📺 Ver Anuncio (+{amt})',
    outOfCashCancel: 'Volver',
    goalKicker: 'META',
    capShort: 'Cap.',
    storyBoardBtn: 'Historia',
    goalDoneText: '¡Campaña 10/10 conquistada! Prestigia para pasar a la siguiente Era.',
    goalDescTpl: 'Supera 4 misiones en <strong>{loc}</strong> y reúne <strong>{budget}</strong> para retar a <strong>{boss}</strong>.',
    stageMissionsLbl: 'Misiones',
    bossReadyBtn: '⚔️ Retar a {boss} ({rounds}R)',
    bossLockedBtn: '🔒 {boss}: {done}/4 misiones · {budget}',
    prestigeNowBtn: '⭐ Prestigiar (+{pp} PP)',
    richestKicker: 'MÁS RICOS DE LA CIUDAD',
    youTag: 'Tú',
    hqAuctions: 'SUBASTAS',
    hqCasa: 'CASA',
    hqSkills: 'Árbol',
    hqCollection: 'Colección',
    casaViewTitle: '🏠 Casa de los Hermanos',
    casaRoomHint: 'Toca el Tablón, la Nevera, el Estante, las Cajas o la puerta MARCOS',
    casaBoardBtn: '📌 Tablón',
    casaFridgeBtn: '📋 Nevera',
    casaShelfBtn: '🏆 Reliquias',
    casaBoxesBtn: '📦 Objetos',
    casaMarcosBtn: '🚪 MARCOS',
    casaTutorialBtn: 'Tutorial',
    casaRelicsBtn: 'Reliquias',
    casaPassTitle: 'Pase de Historia · 10 Capítulos',
    casaMissionsTitle: 'Misiones',
    casaNextKicker: 'QUÉ TOCA HACER AHORA',
    casaTierLbl: 'NIVEL',
    casaTierDone: 'COMPLETADO',
    casaTierActive: 'EN CURSO',
    casaTierLocked: 'BLOQUEADO',
    casaGoHunt: '🔨 Ir a Cazar',
    casaGoCasa: '🏠 Ver Pase',
    casaClaimAll: 'Reclamar ({n})',
    casaClaimBtn: 'Reclamar',
    casaClaimedTag: 'RECLAMADA',
    casaFilterActive: 'Activas',
    casaFilterStage: 'Etapa',
    casaFilterContract: 'Contratos',
    casaFilterMilestone: 'Hitos',
    casaFilterAll: 'Todas',
    tlTitle: 'Timeline de Campaña · 10 Bosses',
    tlSub: 'Derrota a los 10 Bosses para ganar · Luego Prestigio ♾️',
    tlWinLbl: 'Victoria + Prestigio Infinito',
    tlBossPrefix: 'Jefe',
    topPrestige: 'Prestigio',
    topPrestigeTitle: 'Prestigio y Tienda de Legado',
    hqGoalRoad: '10 Bosses → Prestigio ♾️',
    toastMissionKicker: '🏆 ¡MISIÓN COMPLETADA!',
    toastMissionBtn: 'Reclamar',
    toastChapterKicker: '🗺️ ¡NUEVO CAPÍTULO!',
    toastChapterWinKicker: '👑 ¡CAMPAÑA COMPLETADA!',
    toastChapterWinTitle: '10/10 Bosses Derrotados · Prestigio ♾️',
    toastChapterWinDetail: 'Ahora puedes Prestigiar para entrar en la siguiente Era con multiplicadores.',
    toastChapterDetail: '{loc} desbloqueado · Jefe: {boss}',
    toastChapterBtn: 'Ver Pase',
    toastBossReadyKicker: '⚔️ ¡BOSS LISTO PARA DUELO!',
    toastBossReadyTitle: 'Retar a {boss} (Cap. {cap}/10)',
    toastBossReadyDetail: '4/4 misiones y caja lista ({budget}).',
    toastBossReadyBtn: 'Desafiar',
    toastSkillHybridKicker: '✨ ¡HÍBRIDA DESBLOQUEADA!',
    toastSkillMaxKicker: '⚡ ¡NODO AL MÁXIMO!',
    toastSkillBranchKicker: '🌿 ¡SINERGIA DE RAMA NV. 3!',
    toastSkillBranchTitle: 'Rama {b} lista para Híbridas',
    toastSkillBranchDetail: 'Combínala con otra rama Nv. 3 para desbloquear nodos híbridos.',
    toastSkillBtn: 'Árbol',
    toastRelicKicker: '🏺 ¡RELIQUIA EN VITRINA!',
    toastRelicBtn: 'Vitrina',
    toastCloseAria: 'Cerrar notificación',
    bossPrepTitle: '⚔️ Próximo Boss · {boss}',
    bossStrengthLbl: 'Fuerza Boss',
    bossPlayerEdgeLbl: 'Tu Preparación',
    bossThreatMod: 'Moderada',
    bossThreatHigh: 'Alta',
    bossThreatElite: 'Élite',
    bossThreatImp: 'Imperial',
    bossTrainBtn: '🗣️ Entrenar Regateo ({cost})',
    bossTrainBtnFree: '🗣️ Entrenar Regateo (Gratis)',
    bossTrainMaxed: '✅ Entrenado al Máximo (5/5)',
    bossTrainEdgeSummary: 'Regateo {lvl}/5 · +{bPct}% Caja · +{rPct}% Tasación · +{gSec}s Martillo',
    bossTrainAllDone: '🏆 Todos los Bosses derrotados · Ventaja base lista para tu siguiente Era',
    haggleModalTitle: '🗣️ Entrenamiento de Regateo',
    haggleModalSub: 'Sparring táctico con Marcos contra el estilo de {boss}',
    haggleCostFree: 'Gratis',
    chkTitle: 'Guía paso a paso',
    chk1: 'Juega tu primera subasta en Garajes',
    chk2: 'Inspecciona 3 bultos con la linterna',
    chk3: 'Gana una subasta con beneficio',
    chk4: 'Mejora 1 habilidad en el Árbol',
    chk5: 'Supera 4 misiones y reta a {boss}',
    chkGo: 'Ir ▶',
    aucSelectorHeading: '¿Dónde cazamos hoy?',
    locHistory: 'Historial',
    startingBid: 'Puja inicial',
    valueLabel: 'Valor',
    raritiesLabel: 'Rarezas',
    rivalsLabel: 'Rivales',
    goBtn: 'Ir',
    unlockReqTitle: 'Cap. {cap} bloqueado',
    unlockReqSub: 'Derrota a {boss}',
    arenaBack: 'Ubicaciones',
    inspectKicker: 'INSPECCIÓN',
    inspectHelp: 'Ilumina el trastero con tu linterna. Pasa sobre un objeto para identificarlo.',
    xrayAdBtn: 'Anuncio: Escáner Rayos X',
    startBidBtn: 'Empezar subasta',
    currentBidKicker: 'PUJA ACTUAL',
    expertOpinionBtn: 'Opinión de experto',
    noBidsYet: 'Sin pujas aún',
    bidCta: 'PUJAR',
    amountPlaceholder: 'Cantidad...',
    passBtn: 'Pasar',
    inspecting: 'Inspeccionando...',
    inRace: 'En la puja',
    passedTxt: 'Se retira',
    frozenTxt: '❄️ Congelado',
    leadsBid: '{name} lidera',
    youLead: '¡Tú lideras!',
    goingOnce: '¡A la una...!',
    goingTwice: '¡A las dos...!',
    lastCall: '¡A las tres!',
    waitingBid: 'Esperando puja...',
    soldToOther: 'Adjudicado a {name} por {bid}',
    soldToYou: '¡Ganado por ti por {bid}!',
    paidLbl: 'Pagado',
    resaleLbl: 'Valor de reventa',
    youMadeLbl: 'Tu ganancia neta',
    otherMadeLbl: '{name} ganó',
    goodNose: 'Buen ojo en esa cámara...',
    toughLot: 'Lote engañoso, vigila las réplicas.',
    niceFlip: '¡Liquidación directa al contado!',
    adLoot20: 'Anuncio: +20% Valor del Botín',
    nextUnit: 'Siguiente trastero',
    backToHq: 'Volver al HQ',
    backToLocs: 'Ubicaciones',
    skillsTitle: 'Árbol de Habilidades',
    treeNext: 'Mejora',
    treeTourBtn: 'Tour',
    treeTourTitle: 'Tour guiado de PH y zonas del Árbol',
    treeTourPrev: '‹ Atrás',
    treeTourNext: 'Siguiente ›',
    treeTourDone: '¡Usar PH! ⚡',
    treeTourFinish: 'Listo',
    inspWarnLowCash: '⚠️ Tu saldo bajará del 30% (si te quedas sin efectivo, mira un Anuncio en HQ)',
    phaseInspect: 'INSPECCIÓN',
    phaseBid: 'PUJA EN VIVO',
    phaseResult: 'REVELADO',
    phasePaused: 'PAUSADO',
    resultTipWin: '¡Lote liquidado al instante! Busca piezas estrella y Encargos VIP para multiplicar tu ganancia.',
    resultTipLose: 'Solo el mejor postor se lleva lo de dentro. ¡Para ganar dinero, compra por debajo del valor real!',
    marcosSpeaker: 'MARCOS · HERMANO MAYOR',
    marcosContinue: 'Continuar 👉',
    marcosPause: '⏸ Pausa táctica',
    cmtFake: '¡Eso huele a réplica!',
    cmtMystery: '¡Ojo a esa caja misteriosa!',
    cmtOverVal: 'Hasta aquí llega mi valoración. Paso.',
    cmtScared: '¡Demasiado alto para mí! Paso.',
    cmtBossClaim: '¡Me lo quedo!',
    cmtBossBroke: '¡Sin saldo para esta ronda!',
    cmtBossTrap: '¡Este lote brilla demasiado! Subo sin dudar.',
    cmtBossCool: 'Valoro este lote con cabeza fría.',
    menuTitle: 'Ayuda y Ajustes',
    menuSub: 'Autoguardado local · Controles de audio, tutorial y documentación.',
    menuGuide: 'Guía y Legal',
    menuGuideBtn: 'ℹ️ Guía y Legal',
    menuTutorial: 'Tutorial Marcos',
    menuFullscreen: 'Pantalla Completa',
    menuSave: 'Guardar',
    menuAdmin: 'Admin (F9)',
    menuReset: 'Reset Total',
    menuClose: 'Cerrar',
    lvlUpToast: '¡NIVEL {lvl}!',
    lvlUpTag: '¡NIVEL {lvl}!',
    lvlUpTip: 'Subiste al <strong>Nivel {lvl}</strong>.<br>Revisa el <strong>Árbol de Habilidades</strong> para hacerte más fuerte.'
  },
  en: {
    orientTitle: 'Rotate your device to landscape',
    orientSub: 'This game requires landscape orientation and fullscreen mode to hide the browser bar and maximize the screen.',
    orientBtn: '⛶ Fullscreen & Landscape',
    prolKicker: 'BROTHERS CHRONICLE · CHAPTER 1',
    prolTitle: 'The Last Banknote',
    prolCopy: 'Your older brother <strong>Marcos</strong> empties his last savings onto the table: <strong>$500</strong> and a hand flashlight. Ten auction districts separate your workshop from the <strong>Imperial Auction</strong>, guarded by ten Bosses and trap lots.',
    prolP1T: '1. Story & Bosses',
    prolP1D: 'Clear 4 stage missions and defeat each zone Boss to unlock the next district.',
    prolP2T: '2. Eagle Eye',
    prolP2D: 'Sweep the unit with your flashlight, spot fake replicas, and crack safes.',
    prolP3T: '3. Skill Tree & VIP',
    prolP3D: 'Invest in your Skill Tree, collect 4 Relics, and fulfill VIP Orders.',
    prolStart: '🔨 Enter HQ',
    lvShort: 'Lv.',
    spShort: 'SP',
    hqOwnerSub: 'Workshop · Co-Founders',
    hqDefaultName: 'Golden Gavel',
    hqShelfLabel: 'Your best finds will be displayed here',
    tierGarage: 'Garage',
    tierWarehouse: 'Warehouse',
    tierEmpire: 'Empire',
    kpiBought: 'Units bought',
    kpiProfit: 'Total profit',
    kpiBest: 'Best deal',
    kpiCol: 'Collection',
    adBonusBtn: 'Ad: +{amt}',
    bailoutUrgentBtn: 'Low cash (< {thr})! Watch Ad',
    hqFeverBtn: 'Fever x1.35',
    hqFeverActive: 'Fever {sec}s',
    hqFeverTitle: 'Watch ad for +35% profit for 5 min',
    outOfCashTitle: 'Not enough cash',
    outOfCashDesc: 'You ran low on funds for this auction (need {need}). Watch a quick ad to claim {amt} and keep playing.',
    outOfCashBtn: '📺 Watch Ad (+{amt})',
    outOfCashCancel: 'Back',
    goalKicker: 'GOAL',
    capShort: 'Ch.',
    storyBoardBtn: 'Story',
    goalDoneText: '10/10 Campaign conquered! Prestige to advance to the next Era.',
    goalDescTpl: 'Finish 4 missions in <strong>{loc}</strong> and save <strong>{budget}</strong> to challenge <strong>{boss}</strong>.',
    stageMissionsLbl: 'Missions',
    bossReadyBtn: '⚔️ Challenge {boss} ({rounds}R)',
    bossLockedBtn: '🔒 {boss}: {done}/4 missions · {budget}',
    prestigeNowBtn: '⭐ Prestige (+{pp} PP)',
    richestKicker: 'RICHEST IN TOWN',
    youTag: 'You',
    hqAuctions: 'AUCTIONS',
    hqCasa: 'HOME',
    hqSkills: 'Skill Tree',
    hqCollection: 'Collection',
    casaViewTitle: '🏠 Brothers\' Home',
    casaRoomHint: 'Click the Board, Fridge, Shelf, Boxes or MARCOS door',
    casaBoardBtn: '📌 Wall Board',
    casaFridgeBtn: '📋 Fridge List',
    casaShelfBtn: '🏆 Relics',
    casaBoxesBtn: '📦 Objects',
    casaMarcosBtn: '🚪 MARCOS',
    casaTutorialBtn: 'Tutorial',
    casaRelicsBtn: 'Relics',
    casaPassTitle: 'Story Pass · 10 Chapters',
    casaMissionsTitle: 'Missions',
    casaNextKicker: 'WHAT TO DO NOW',
    casaTierLbl: 'TIER',
    casaTierDone: 'COMPLETED',
    casaTierActive: 'ACTIVE',
    casaTierLocked: 'LOCKED',
    casaGoHunt: '🔨 Go Hunting',
    casaGoCasa: '🏠 Story Pass',
    casaClaimAll: 'Claim ({n})',
    casaClaimBtn: 'Claim',
    casaClaimedTag: 'CLAIMED',
    casaFilterActive: 'Active',
    casaFilterStage: 'Stage',
    casaFilterContract: 'Contracts',
    casaFilterMilestone: 'Milestones',
    casaFilterAll: 'All',
    tlTitle: 'Campaign Timeline · 10 Bosses',
    tlSub: 'Beat all 10 Bosses to win · Then Endless Prestige ♾️',
    tlWinLbl: 'Victory + Endless Prestige',
    tlBossPrefix: 'Boss',
    topPrestige: 'Prestige',
    topPrestigeTitle: 'Prestige & Legacy Shop',
    hqGoalRoad: '10 Bosses → Prestige ♾️',
    toastMissionKicker: '🏆 MISSION COMPLETE!',
    toastMissionBtn: 'Claim',
    toastChapterKicker: '🗺️ NEW CHAPTER!',
    toastChapterWinKicker: '👑 CAMPAIGN CONQUERED!',
    toastChapterWinTitle: '10/10 Bosses Defeated · Prestige ♾️',
    toastChapterWinDetail: 'Prestige is unlocked to enter the next Era with permanent multipliers.',
    toastChapterDetail: '{loc} unlocked · Boss: {boss}',
    toastChapterBtn: 'Story Pass',
    toastBossReadyKicker: '⚔️ BOSS DUEL READY!',
    toastBossReadyTitle: 'Challenge {boss} (Ch. {cap}/10)',
    toastBossReadyDetail: '4/4 missions & budget ready ({budget}).',
    toastBossReadyBtn: 'Challenge',
    toastSkillHybridKicker: '✨ HYBRID UNLOCKED!',
    toastSkillMaxKicker: '⚡ NODE MAXED!',
    toastSkillBranchKicker: '🌿 BRANCH LV. 3 MILESTONE!',
    toastSkillBranchTitle: 'Branch {b} ready for Hybrids',
    toastSkillBranchDetail: 'Pair it with another Lv. 3 branch to unlock Hybrid nodes.',
    toastSkillBtn: 'Skill Tree',
    toastRelicKicker: '🏺 RELIC EQUIPPED!',
    toastRelicBtn: 'Showcase',
    toastCloseAria: 'Dismiss notification',
    bossPrepTitle: '⚔️ Next Boss · {boss}',
    bossStrengthLbl: 'Boss Power',
    bossPlayerEdgeLbl: 'Your Prep',
    bossThreatMod: 'Moderate',
    bossThreatHigh: 'High',
    bossThreatElite: 'Elite',
    bossThreatImp: 'Imperial',
    bossTrainBtn: '🗣️ Train Haggling ({cost})',
    bossTrainBtnFree: '🗣️ Train Haggling (Free)',
    bossTrainMaxed: '✅ Max Trained (5/5)',
    bossTrainEdgeSummary: 'Haggling {lvl}/5 · +{bPct}% Budget · +{rPct}% Resale · +{gSec}s Gavel',
    bossTrainAllDone: '🏆 All Bosses defeated · Base edge ready for your next Era',
    haggleModalTitle: '🗣️ Haggling Training Drill',
    haggleModalSub: 'Tactical sparring with Marcos vs {boss}',
    haggleCostFree: 'Free',
    chkTitle: 'Guided Steps',
    chk1: 'Play your first auction in Garages',
    chk2: 'Inspect 3 items with your flashlight',
    chk3: 'Win an auction with profit',
    chk4: 'Upgrade 1 Skill Tree node',
    chk5: 'Clear 4 missions & duel {boss}',
    chkGo: 'Go ▶',
    aucSelectorHeading: 'Where are we hunting today?',
    locHistory: 'History',
    startingBid: 'Starting bid',
    valueLabel: 'Value',
    raritiesLabel: 'Rarities',
    rivalsLabel: 'Rivals',
    goBtn: 'Go',
    unlockReqTitle: 'Ch. {cap} required',
    unlockReqSub: 'Defeat {boss}',
    arenaBack: 'Locations',
    inspectKicker: 'INSPECTION',
    inspectHelp: 'Light up the unit with your flashlight. Hover an item to identify it.',
    xrayAdBtn: 'Ad: X-ray scan',
    startBidBtn: 'Start bidding',
    currentBidKicker: 'CURRENT BID',
    expertOpinionBtn: 'Expert opinion',
    noBidsYet: 'No bids yet',
    bidCta: 'BID',
    amountPlaceholder: 'Amount...',
    passBtn: 'Pass',
    inspecting: 'Inspecting...',
    inRace: 'In the race',
    passedTxt: 'Out',
    frozenTxt: '❄️ Frozen',
    leadsBid: '{name} leads',
    youLead: 'You lead!',
    goingOnce: 'Going once...',
    goingTwice: 'Going twice...',
    lastCall: 'Last call!',
    waitingBid: 'Waiting for bid...',
    soldToOther: 'Sold to {name} for {bid}',
    soldToYou: 'Won by You for {bid}!',
    paidLbl: 'Paid',
    resaleLbl: 'Resale value',
    youMadeLbl: 'You made',
    otherMadeLbl: '{name} made',
    goodNose: 'They had a good nose...',
    toughLot: 'Tricky lot — watch for replicas.',
    niceFlip: 'Instant direct cash liquidation!',
    adLoot20: 'Ad: +20% Loot Value',
    nextUnit: 'Next unit',
    backToHq: 'Back to HQ',
    backToLocs: 'Locations',
    skillsTitle: 'Skill Tree',
    treeNext: 'Upgrade',
    treeTourBtn: 'Tour',
    treeTourTitle: 'Guided SP & Skill Tree Zones Tour',
    treeTourPrev: '‹ Back',
    treeTourNext: 'Next ›',
    treeTourDone: 'Spend SP! ⚡',
    treeTourFinish: 'Done',
    inspWarnLowCash: '⚠️ Cash will drop below 30% (watch an Ad in HQ if you run out of funds)',
    phaseInspect: 'INSPECTION',
    phaseBid: 'LIVE BIDDING',
    phaseResult: 'REVEALED',
    phasePaused: 'PAUSED',
    resultTipWin: 'Instant direct payout! Watch for jackpot items and VIP Orders to multiply your profit.',
    resultTipLose: 'Only the winning bidder gets what is inside. To make money, win a unit worth more than what you paid!',
    marcosSpeaker: 'MARCOS · OLDER BROTHER',
    marcosContinue: 'Continue 👉',
    marcosPause: '⏸ Tactical pause',
    cmtFake: 'That smells like a fake!',
    cmtMystery: 'Eyes on that mystery box!',
    cmtOverVal: 'That hits my limit. Passing.',
    cmtScared: 'Way too steep for me! I fold.',
    cmtBossClaim: 'I am taking this lot!',
    cmtBossBroke: 'Out of round funds!',
    cmtBossTrap: 'Looks too shiny to pass — raising!',
    cmtBossCool: 'Calculated bid. Your move.',
    menuTitle: 'Help & Settings',
    menuSub: 'Local auto-save · Audio, tutorial, and legal documentation.',
    menuGuide: 'Guide & Legal',
    menuGuideBtn: 'ℹ️ Guide & Legal',
    menuTutorial: 'Marcos Tutorial',
    menuFullscreen: 'Fullscreen',
    menuSave: 'Save',
    menuAdmin: 'Admin (F9)',
    menuReset: 'Reset Save',
    menuClose: 'Close',
    lvlUpToast: 'LEVEL {lvl}!',
    lvlUpTag: 'LEVEL {lvl}!',
    lvlUpTip: 'You reached <strong>Level {lvl}</strong>.<br>Check the <strong>Skill Tree</strong> to grow stronger.'
  }
};

function t(key, vars = null) {
  const lang = (typeof G !== 'undefined' && G && G.lang === 'en') ? 'en' : 'es';
  let str = (I18N[lang] && I18N[lang][key]) || I18N.es[key] || key;
  if (vars) {
    Object.keys(vars).forEach(k => {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(vars[k]));
    });
  }
  return str;
}

const RANKS_EN = ['Weekend Flipper', 'Garage Scout', 'Bargain Hunter', 'Street Reseller', 'Pawn Shop Owner', 'Respected Appraiser', 'Merchant Magnate', 'Vault King', 'Harbor Shark', 'Bunker Warden', 'Auction Emperor', 'Bid Empire Legend'];
const LOC_NAMES_EN = ['Neighborhood garages', 'Suburban lots', 'Industrial park', 'Uptown district', 'Harbor customs', 'Private VIP', 'Geneva vaults', 'Commercial port', 'High security', 'Imperial Auction'];

function getRankLabel(lvl) {
  const idx = Math.min(RANKS.length - 1, Math.floor((lvl - 1) / 2));
  return (G && G.lang === 'en') ? (RANKS_EN[idx] || RANKS[idx]) : RANKS[idx];
}

function getLocDisplayName(locId) {
  const era = getCurrentEra();
  if (G && G.lang === 'en' && G.prestigeCount === 0) return LOC_NAMES_EN[locId] || era.locNames[locId] || '';
  return (era.locNames && era.locNames[locId]) || (LOCATIONS[locId] ? LOCATIONS[locId].name : '');
}

function setLanguage(lang) {
  if (!G) return;
  const next = lang === 'en' ? 'en' : 'es';
  if (G.lang === next) return;
  if (next === 'en' && G.hqName === 'Martillo Dorado') G.hqName = 'Golden Gavel';
  else if (next === 'es' && G.hqName === 'Golden Gavel') G.hqName = 'Martillo Dorado';
  G.lang = next;
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = next;
  }
  AudioFX.play('click'); Haptics.tap();
  applyStaticTranslations();
  renderHQ();
  if (currentTab === 'casa') renderCasaView();
  if (currentTab === 'auctions' && !AUC.active) renderLocations();
  if (currentTab === 'skills') renderSkillTree();
  if (AUC.active) {
    const p = document.getElementById('arena-phase-pill');
    if (p) p.textContent = AUC.phase === 'inspect' ? t('phaseInspect') : (AUC.phase === 'bid' ? t('phaseBid') : t('phaseResult'));
    if (AUC.phase === 'result' && Array.isArray(G.auctionHistory) && G.auctionHistory.length) {
      renderLastResultInline(G.auctionHistory[0]);
    }
    renderArenaStatic(); updateArenaDynamicUI(); renderNotesStrip();
  }
  renderMarcos();
  updateUI();
  saveGame(true);
}

function applyStaticTranslations() {
  const setTxt = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
  const setHtml = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
  setTxt('ui-orient-title', t('orientTitle'));
  setTxt('ui-orient-sub', t('orientSub'));
  setTxt('ui-orient-btn', t('orientBtn'));
  const fsBtn = document.getElementById('btn-fullscreen');
  if (fsBtn) { fsBtn.setAttribute('title', t('menuFullscreen')); fsBtn.setAttribute('aria-label', t('menuFullscreen')); }
  setTxt('prol-kicker', t('prolKicker'));
  setTxt('prol-title', t('prolTitle'));
  setHtml('prol-copy', t('prolCopy'));
  setTxt('prol-p1-t', t('prolP1T'));
  setTxt('prol-p1-d', t('prolP1D'));
  setTxt('prol-p2-t', t('prolP2T'));
  setTxt('prol-p2-d', t('prolP2D'));
  setTxt('prol-p3-t', t('prolP3T'));
  setTxt('prol-p3-d', t('prolP3D'));
  setTxt('btn-start-expedition', t('prolStart'));
  setTxt('kpi-lbl-bought', t('kpiBought'));
  setTxt('kpi-lbl-profit', t('kpiProfit'));
  setTxt('kpi-lbl-best', t('kpiBest'));
  setTxt('kpi-lbl-col', t('kpiCol'));
  setTxt('lbl-hq-auctions', t('hqAuctions'));
  setTxt('lbl-hq-casa', t('hqCasa'));
  setTxt('lbl-hq-skills', t('hqSkills'));
  setTxt('lbl-hq-collection', t('hqCollection'));
  setTxt('casa-view-title', t('casaViewTitle'));
  setTxt('casa-room-hint', t('casaRoomHint'));
  setTxt('casa-lbl-board', t('casaBoardBtn'));
  setTxt('casa-lbl-fridge', t('casaFridgeBtn'));
  setTxt('casa-lbl-shelf', t('casaShelfBtn'));
  setTxt('casa-lbl-boxes', t('casaBoxesBtn'));
  setTxt('casa-lbl-marcos', t('casaMarcosBtn'));
  setTxt('casa-meta-marcos', t('casaTutorialBtn'));
  setTxt('auc-selector-heading', t('aucSelectorHeading'));
  setTxt('lbl-loc-story', t('storyBoardBtn'));
  setTxt('lbl-loc-history', t('locHistory'));
  setTxt('lbl-arena-back', t('arenaBack'));
  setTxt('lbl-inspect-kicker', t('inspectKicker'));
  setTxt('lbl-inspect-help', t('inspectHelp'));
  setTxt('lbl-xray-ad', t('xrayAdBtn'));
  setTxt('lbl-start-bidding', t('startBidBtn'));
  setTxt('lbl-current-bid-kicker', t('currentBidKicker'));
  setTxt('lbl-expert-opinion', t('expertOpinionBtn'));
  setTxt('lbl-bid-cta', t('bidCta'));
  setTxt('btn-pass-bid', t('passBtn'));
  const customInp = document.getElementById('custom-bid-input');
  if (customInp) customInp.placeholder = t('amountPlaceholder');
  setTxt('skills-view-title', t('skillsTitle'));
  setTxt('lbl-tree-next', t('treeNext'));
  setTxt('lbl-tree-tour', t('treeTourBtn'));
  const btnTour = document.getElementById('btn-tree-tour');
  if (btnTour) btnTour.title = t('treeTourTitle');
  setTxt('insp-liquidity-warn', t('inspWarnLowCash'));
  setTxt('marcos-speaker-name', t('marcosSpeaker'));
  setTxt('marcos-pause-tag', t('marcosPause'));
  setTxt('lbl-top-prestige', t('topPrestige'));
  const btnPres = document.getElementById('btn-top-prestige');
  if (btnPres) btnPres.title = t('topPrestigeTitle');
  const feverBtn = document.getElementById('hq-fever-btn');
  if (feverBtn) feverBtn.title = t('hqFeverTitle');
  const btnMenu = document.getElementById('btn-main-menu');
  if (btnMenu) btnMenu.title = t('menuTitle');
  const btnMute = document.getElementById('btn-mute');
  if (btnMute) btnMute.title = (G && G.lang === 'en') ? 'Sound' : 'Sonido';
}

function escapeHtmlStr(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toRoman(num) {
  if (num <= 0) return '';
  const map = [[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
  let n = num, out = '';
  map.forEach(([v, s]) => { while (n >= v) { out += s; n -= v; } });
  return out;
}

/* ============================================================================
   2. WEB AUDIO RETRO, MUSIC MANAGER, HAPTICS & ADMANAGER
   ============================================================================ */
const AudioFX = {
  ctx: null, muted: false,
  init() {
    if (!this.ctx && !this.muted) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) this.ctx = new AC(); }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  },
  play(type) {
    if (this.muted) return;
    this.init(); if (!this.ctx) return;
    const now = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.connect(g); g.connect(this.ctx.destination);
    const tone = (t, f1, f2, dur, vol = 0.08) => {
      o.type = t; o.frequency.setValueAtTime(f1, now);
      if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + dur);
      g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      o.start(now); o.stop(now + dur);
    };
    if (type === 'click') tone('square', 520, 260, 0.05, 0.07);
    else if (type === 'safeclick') tone('square', 1320, 880, 0.06, 0.11);
    else if (type === 'bid') tone('square', 440, 660, 0.08, 0.09);
    else if (type === 'rival') tone('sawtooth', 300, 210, 0.09, 0.08);
    else if (type === 'gavel') tone('triangle', 150, 50, 0.18, 0.26);
    else if (type === 'shutter') tone('sawtooth', 130, 85, 0.2, 0.09);
    else if (type === 'error') tone('sawtooth', 175, 95, 0.18, 0.11);
    else if (type === 'cash') { o.type = 'square'; o.frequency.setValueAtTime(880, now); o.frequency.setValueAtTime(1320, now + 0.06); g.gain.setValueAtTime(0.12, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.22); o.start(now); o.stop(now + 0.22); }
    else if (type === 'spark') { o.type = 'square'; [1046, 1318, 1568].forEach((f, i) => o.frequency.setValueAtTime(f, now + i * 0.04)); g.gain.setValueAtTime(0.11, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.2); o.start(now); o.stop(now + 0.2); }
    else if (type === 'levelup') { o.type = 'square'; [523, 659, 784, 1046].forEach((f, i) => o.frequency.setValueAtTime(f, now + i * 0.065)); g.gain.setValueAtTime(0.12, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.34); o.start(now); o.stop(now + 0.34); }
  }
};
function syncMuteButtonIcon() {
  const btn = document.getElementById('btn-mute');
  if (btn) btn.textContent = AudioFX.muted ? '🔇' : '🔊';
}
function toggleMute() {
  AudioFX.muted = !AudioFX.muted;
  if (typeof G !== 'undefined' && G) G.soundMuted = AudioFX.muted;
  syncMuteButtonIcon();
  if (AudioFX.muted) {
    MusicManager.stop();
  } else if (MusicManager.enabled) {
    const target = MusicManager.currentName || (typeof AUC !== 'undefined' && AUC && AUC.active ? (AUC.isBossDuel ? 'boss_battle' : (AUC.phase === 'bid' ? 'auction_bid' : 'auction_inspect')) : 'hq');
    MusicManager.currentName = null;
    MusicManager.play(target);
  }
  if (typeof saveGame === 'function' && typeof G !== 'undefined' && G) saveGame(true);
  if (document.getElementById('main-menu-modal') && typeof openMainMenuModal === 'function') openMainMenuModal();
}

const Haptics = {
  vibrate(pattern) {
    if (!G || !G.hapticsEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(pattern); } catch (e) {}
    }
  },
  tap() { this.vibrate(14); },
  bid() { this.vibrate([18, 25, 22]); },
  gavel() { this.vibrate([45, 30, 60]); },
  win() { this.vibrate([35, 30, 35, 30, 90]); },
  fail() { this.vibrate([80, 40, 80]); }
};

const MAX_MUSIC_GAIN = 0.28;

const MusicManager = {
  enabled: true,
  currentName: null,
  volume: 0.45,
  audio: null,
  fadingOut: null,
  fadeTimer: null,
  lastPickedByPhase: {},
  manifestLoaded: false,
  availableFiles: [],
  tracks: {
    hq: ['music/hq_1.mp3', 'music/hq_2.mp3', 'music/hq_3.mp3'],
    auction_inspect: ['music/auction_inspect_1.mp3', 'music/auction_inspect_2.mp3', 'music/auction_inspect_3.mp3'],
    auction_bid: ['music/auction_bid_1.mp3', 'music/auction_bid_2.mp3', 'music/auction_bid_3.mp3'],
    boss_battle: ['music/boss_battle_1.mp3', 'music/boss_battle_2.mp3', 'music/boss_battle_3.mp3']
  },
  getEffectiveVolume() {
    const clampedSlider = Math.max(0, Math.min(1, Number(this.volume) || 0));
    return Math.min(MAX_MUSIC_GAIN, clampedSlider * MAX_MUSIC_GAIN);
  },
  ensureManifest() {
    if (this.manifestLoaded || typeof fetch !== 'function') return Promise.resolve();
    this.manifestLoaded = true;
    return fetch('music/tracks.json')
      .then(r => (r.ok ? r.json() : { available: [] }))
      .then(data => {
        if (data && Array.isArray(data.available)) {
          this.availableFiles = data.available.filter(f => typeof f === 'string' && f.trim().length > 0);
        }
      })
      .catch(() => { this.availableFiles = []; });
  },
  pickAvailableSrc(trackName) {
    if (trackName === 'victory') return null;
    if (!this.availableFiles.length) return null;
    const phaseList = this.tracks[trackName] || this.tracks.hq;
    const exactMatches = phaseList.filter(p => this.availableFiles.includes(p.replace(/^music\//, '')));
    const prefixMatches = exactMatches.length
      ? exactMatches
      : this.availableFiles
          .filter(f => f.toLowerCase().startsWith(trackName.toLowerCase()))
          .map(f => (f.startsWith('music/') ? f : `music/${f}`));
    const matches = prefixMatches.length
      ? prefixMatches
      : this.availableFiles.map(f => (f.startsWith('music/') ? f : `music/${f}`));
    if (!matches.length) return null;
    if (matches.length === 1) return matches[0];
    const prev = this.lastPickedByPhase[trackName];
    const pool = prev && matches.length > 1 ? matches.filter(m => m !== prev) : matches;
    const pick = pool[Math.floor(Math.random() * pool.length)] || matches[0];
    this.lastPickedByPhase[trackName] = pick;
    return pick;
  },
  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val) || 0));
    if (typeof G !== 'undefined' && G) G.musicVolume = this.volume;
    if (this.audio) this.audio.volume = this.getEffectiveVolume();
  },
  play(trackName = 'hq', bossMode = false) {
    if (trackName === 'victory') return;
    const resolved = bossMode ? 'boss_battle' : (trackName === 'lobby' ? 'hq' : (trackName === 'auction' ? 'auction_bid' : trackName));
    if (!this.tracks[resolved]) return;
    if (this.currentName === resolved && this.audio && this.enabled && !AudioFX.muted) return;
    this.currentName = resolved;
    if (!this.enabled || AudioFX.muted) return;
    this.ensureManifest().then(() => {
      if (!this.enabled || AudioFX.muted || this.currentName !== resolved) return;
      const src = this.pickAvailableSrc(resolved);
      if (!src) {
        this.stop();
        return;
      }
      try {
        if (this.fadeTimer) { clearInterval(this.fadeTimer); this.fadeTimer = null; }
        if (this.fadingOut) { try { this.fadingOut.pause(); } catch (e) {} this.fadingOut = null; }
        const prev = this.audio;
        const el = new Audio(src);
        el.loop = true;
        el.volume = 0.015;
        el.onerror = () => { if (this.audio === el) this.audio = null; };
        el.play().catch(() => {});
        this.audio = el;
        this.fadingOut = prev;
        let step = 0;
        this.fadeTimer = setInterval(() => {
          step++;
          const k = Math.min(1, step / 10);
          const targetVol = this.getEffectiveVolume();
          if (this.audio === el) el.volume = Math.min(MAX_MUSIC_GAIN, targetVol * k);
          if (this.fadingOut) this.fadingOut.volume = Math.max(0, Math.min(MAX_MUSIC_GAIN, targetVol * (1 - k)));
          if (k >= 1) {
            clearInterval(this.fadeTimer); this.fadeTimer = null;
            if (this.fadingOut) { try { this.fadingOut.pause(); } catch (e) {} this.fadingOut = null; }
          }
        }, 55);
      } catch (e) { this.stop(); }
    });
  },
  stop() {
    if (this.fadeTimer) { clearInterval(this.fadeTimer); this.fadeTimer = null; }
    if (this.fadingOut) { try { this.fadingOut.pause(); } catch (e) {} this.fadingOut = null; }
    if (this.audio) { try { this.audio.pause(); } catch (e) {} this.audio = null; }
  },
  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled && AudioFX.muted) {
      AudioFX.muted = false;
      if (typeof G !== 'undefined' && G) G.soundMuted = false;
      syncMuteButtonIcon();
    }
    if (typeof G !== 'undefined' && G) G.musicEnabled = this.enabled;
    if (this.enabled) {
      const target = this.currentName || (typeof AUC !== 'undefined' && AUC && AUC.active ? (AUC.isBossDuel ? 'boss_battle' : (AUC.phase === 'bid' ? 'auction_bid' : 'auction_inspect')) : 'hq');
      this.currentName = null;
      this.play(target);
    } else {
      this.stop();
    }
    AudioFX.play('click');
    if (typeof saveGame === 'function' && typeof G !== 'undefined' && G) saveGame(true);
    if (document.getElementById('main-menu-modal') && typeof openMainMenuModal === 'function') openMainMenuModal();
  }
};
if (typeof window !== 'undefined' && window.addEventListener) {
  const unlockGameAudio = () => {
    AudioFX.init();
    if (MusicManager.enabled && !AudioFX.muted && !MusicManager.audio) {
      const target = MusicManager.currentName || 'hq';
      MusicManager.currentName = null;
      MusicManager.play(target);
    }
  };
  window.addEventListener('pointerdown', unlockGameAudio, { once: true, passive: true });
  window.addEventListener('keydown', unlockGameAudio, { once: true, passive: true });
}

function isMobileDevice() {
  if (typeof window === 'undefined') return false;
  const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const touchPts = typeof navigator !== 'undefined' && Number(navigator.maxTouchPoints || 0) > 0;
  const mobileUa = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent || '');
  const minDim = Math.min(window.innerWidth || 9999, window.innerHeight || 9999);
  return Boolean(coarse || mobileUa || (touchPts && minDim <= 900) || minDim <= 500);
}

function isFullscreenActive() {
  if (typeof document === 'undefined') return false;
  return Boolean(
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement
  );
}

function isStandalonePWA() {
  if (typeof window === 'undefined') return false;
  const dm = typeof window.matchMedia === 'function' && (window.matchMedia('(display-mode: fullscreen)').matches || window.matchMedia('(display-mode: standalone)').matches);
  return Boolean(dm || (typeof navigator !== 'undefined' && navigator.standalone));
}

function syncMobileViewportState() {
  if (typeof document !== 'undefined' && document.body) {
    const fs = isFullscreenActive();
    document.body.classList.toggle('is-fullscreen', fs);
    const mobile = isMobileDevice();
    document.body.classList.toggle('is-mobile-device', mobile);
    const w = window.innerWidth || 0;
    const h = window.innerHeight || 0;
    const portrait = h > w && (mobile || w <= 960);
    document.body.classList.toggle('mobile-portrait-locked', portrait);
  }
  updateStageScale();
}

var stageScale = 1;
function updateStageScale() {
  stageScale = 1;
  if (typeof resizeCanvas === 'function' && typeof AUC !== 'undefined' && AUC && AUC.active) {
    resizeCanvas();
  }
  if (typeof currentTab !== 'undefined' && currentTab === 'casa' && typeof drawCasaRoomCanvasNow === 'function') {
    drawCasaRoomCanvasNow();
  }
  if (typeof currentTab !== 'undefined' && currentTab === 'hq' && typeof drawHqRoomScene === 'function' && typeof document !== 'undefined') {
    const rcv = document.getElementById('hq-room-canvas');
    if (rcv && typeof G !== 'undefined' && G) {
      drawHqRoomScene(rcv, {
        time: performance.now() / 1000,
        eraId: getEraCanvasId(),
        relics: G.relics || [],
        shelfLabel: t('hqShelfLabel')
      });
    }
  }
}

function requestFullscreenAndLandscape() {
  try {
    const docEl = typeof document !== 'undefined' ? document.documentElement : null;
    const reqFs = docEl && (docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.mozRequestFullScreen || docEl.msRequestFullscreen);
    const lockLandscape = () => {
      try {
        if (typeof screen !== 'undefined' && screen.orientation && typeof screen.orientation.lock === 'function') {
          screen.orientation.lock('landscape').catch(() => {
            screen.orientation.lock('landscape-primary').catch(() => {});
          });
        }
      } catch (e) {}
      try { if (typeof window !== 'undefined' && window.scrollTo) window.scrollTo(0, 1); } catch (e) {}
      setTimeout(syncMobileViewportState, 90);
    };
    if (reqFs) {
      let res = null;
      try {
        res = reqFs.call(docEl, { navigationUI: 'hide' });
      } catch (e) {
        res = reqFs.call(docEl);
      }
      if (res && typeof res.then === 'function') {
        res.then(lockLandscape).catch(lockLandscape);
      } else {
        lockLandscape();
      }
    } else {
      lockLandscape();
    }
  } catch (e) {}
}

function toggleFullscreenLandscape() {
  if (isFullscreenActive()) {
    try {
      const exitFs = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
      if (exitFs) {
        const res = exitFs.call(document);
        if (res && typeof res.then === 'function') res.then(syncMobileViewportState).catch(syncMobileViewportState);
      }
    } catch (e) {}
    return;
  }
  requestFullscreenAndLandscape();
}

let MOBILE_FS_LAST_ATTEMPT = 0;
if (typeof window !== 'undefined' && window.addEventListener) {
  const tryAutoMobileFullscreen = () => {
    if (!isMobileDevice() || isFullscreenActive() || isStandalonePWA()) return;
    const now = Date.now();
    if (now - MOBILE_FS_LAST_ATTEMPT < 4000) return;
    MOBILE_FS_LAST_ATTEMPT = now;
    requestFullscreenAndLandscape();
  };
  window.addEventListener('pointerdown', tryAutoMobileFullscreen, { passive: true });
  window.addEventListener('touchend', tryAutoMobileFullscreen, { passive: true });
  window.addEventListener('resize', syncMobileViewportState);
  window.addEventListener('orientationchange', () => setTimeout(syncMobileViewportState, 90));
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('fullscreenchange', syncMobileViewportState);
    document.addEventListener('webkitfullscreenchange', syncMobileViewportState);
  }
}

/* ============================================================================
   ADMANAGER - ANUNCIOS BONIFICADOS MULTI-PLATAFORMA (ADSENSE / POKI / CG / MOCK)
   ============================================================================ */
const AdManager = {
  simInterval: null,
  onCancel: null,
  _mockResolve: null,
  _pausedMusicForAd: false,
  _prevMutedForAd: null,
  isEnabled() {
    if (typeof window === 'undefined') return false;
    if (window.__TAURI__) return false;
    if (window.BID_EMPIRE_PLATFORM === 'steam') return false;
    try {
      const p = new URLSearchParams(window.location.search).get('platform');
      if (p && p.toLowerCase() === 'steam') return false;
    } catch (e) {}
    return true;
  },
  getProvider() {
    if (typeof window !== 'undefined' && window.BidEmpireAdBridge && window.BidEmpireAdBridge.provider) {
      return window.BidEmpireAdBridge.provider;
    }
    return 'mock';
  },
  syncVisibility() {
    const enabled = this.isEnabled();
    document.querySelectorAll('.ad-slot').forEach(el => {
      el.style.display = enabled ? '' : 'none';
    });
  },
  _pauseAudioForAd() {
    this._prevMutedForAd = AudioFX.muted;
    AudioFX.muted = true;
    this._pausedMusicForAd = false;
    if (typeof MusicManager !== 'undefined' && MusicManager.audioEl && !MusicManager.audioEl.paused) {
      try {
        MusicManager.audioEl.pause();
        this._pausedMusicForAd = true;
      } catch (e) {}
    }
  },
  _resumeAudioAfterAd() {
    if (this._prevMutedForAd !== null) {
      AudioFX.muted = this._prevMutedForAd;
      this._prevMutedForAd = null;
    }
    if (this._pausedMusicForAd && typeof MusicManager !== 'undefined' && MusicManager.enabled && !AudioFX.muted && MusicManager.audioEl) {
      try {
        const p = MusicManager.audioEl.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (e) {}
    }
    this._pausedMusicForAd = false;
  },
  _getTitle(placement) {
    const isEn = typeof G !== 'undefined' && G && G.lang === 'en';
    const titles = {
      fever: isEn ? '📺 Profit Fever x1.35 (5 min)' : '📺 Fiebre de Ganancias x1.35 (5 min)',
      cash: isEn ? '📺 HQ Sponsorship Cash Bonus' : '📺 Patrocinio de Efectivo HQ',
      hq_cash_ad: isEn ? '📺 HQ Sponsorship Cash Bonus' : '📺 Patrocinio de Efectivo HQ',
      rescue_ad: isEn ? '📺 Urgent Cash Rescue Ad' : '📺 Anuncio de Rescate de Efectivo',
      safe_retry: isEn ? '📺 Safe Second Chance' : '📺 Segunda Oportunidad en Caja Fuerte',
      vip_client: isEn ? '📺 Summon VIP Client' : '📺 Invocar Cliente Millonario VIP',
      xray_scan: isEn ? '🩻 X-Ray Scanner' : '🩻 Escáner de Rayos X',
      expert_opinion: isEn ? '🧠 Expert Opinion' : '🧠 Opinión de Experto',
      bonus_20: isEn ? '📺 +20% Loot Value' : '📺 +20% Valor del Botín',
      auction_loot_20: isEn ? '📺 +20% Loot Value' : '📺 +20% Valor del Botín'
    };
    return titles[placement] || (isEn ? '📺 Rewarded Ad' : '📺 Recompensa Bonificada');
  },
  _runMockModal(placement, totalMs = 1500) {
    return new Promise(resolve => {
      const isEn = typeof G !== 'undefined' && G && G.lang === 'en';
      const title = this._getTitle(placement);
      if (this.simInterval) { clearInterval(this.simInterval); this.simInterval = null; }
      if (this._mockResolve) { this._mockResolve(false); this._mockResolve = null; }
      this._mockResolve = resolve;

      const initSec = (totalMs / 1000).toFixed(1).replace(/\.0$/, '');
      openModal(`
        <div style="text-align:center;">
          <div class="tag tag-relic" style="margin-bottom:8px;">${isEn ? 'REWARDED SPONSOR' : 'PATROCINIO BONIFICADO'}</div>
          <h2 style="margin:4px 0;">${title}</h2>
          <p class="muted" id="ad-sim-status">${isEn ? 'Unlocking reward... Wait' : 'Desbloqueando recompensa... Espera'} <strong id="ad-sim-sec" class="txt-gold">${initSec}</strong>s</p>
          <div class="progress-wrap" style="margin:14px 0;"><div class="progress-fill full-glow" id="ad-sim-bar" style="width:0%;color:var(--gold);background:var(--gold);"></div></div>
          <button class="btn btn-sm" onclick="AdManager.cancel()">${isEn ? 'Cancel' : 'Cancelar'}</button>
        </div>
      `);

      let elapsed = 0;
      this.simInterval = setInterval(() => {
        elapsed += 100;
        const pct = Math.min(100, (elapsed / totalMs) * 100);
        const rem = Math.max(0, (totalMs - elapsed) / 1000);
        const bar = document.getElementById('ad-sim-bar');
        const sec = document.getElementById('ad-sim-sec');
        if (bar) bar.style.width = pct + '%';
        if (sec) sec.textContent = rem > 0 ? rem.toFixed(1).replace(/\.0$/, '') : '0';
        if (elapsed >= totalMs) {
          clearInterval(this.simInterval);
          this.simInterval = null;
          closeModal();
          const done = this._mockResolve;
          this._mockResolve = null;
          if (done) done(true);
        }
      }, 100);
    });
  },
  async watch(placement, onReward, onCancel = null) {
    if (!this.isEnabled()) return;
    Haptics.tap();
    AudioFX.play('click');
    this.onCancel = typeof onCancel === 'function' ? onCancel : null;

    let rewarded = false;
    const bridge = typeof window !== 'undefined' ? window.BidEmpireAdBridge : null;
    if (bridge && typeof bridge.requestRewarded === 'function') {
      try {
        const res = await bridge.requestRewarded(placement, {
          pauseAudio: () => this._pauseAudioForAd(),
          resumeAudio: () => this._resumeAudioAfterAd(),
          runMockWait: (p, ms) => this._runMockModal(p, ms)
        });
        rewarded = Boolean(res && res.rewarded);
      } catch (e) {
        rewarded = false;
      }
    } else {
      rewarded = await this._runMockModal(placement, 1500);
    }

    this._resumeAudioAfterAd();
    const cancelCb = this.onCancel;
    this.onCancel = null;

    if (rewarded) {
      Haptics.win();
      AudioFX.play('levelup');
      if (typeof onReward === 'function') onReward();
    } else if (typeof cancelCb === 'function') {
      cancelCb();
    }
  },
  cancel() {
    if (this.simInterval) { clearInterval(this.simInterval); this.simInterval = null; }
    const cancelCb = this.onCancel;
    this.onCancel = null;
    closeModal();
    if (this._mockResolve) {
      const done = this._mockResolve;
      this._mockResolve = null;
      done(false);
    } else if (typeof cancelCb === 'function') {
      cancelCb();
    }
  }
};

function activateFeverAd() {
  const isEn = G && G.lang === 'en';
  if (G.feverTimer > 15) {
    showFloat(window.innerWidth / 2, 120, isEn ? `Fever x1.35 already active (${Math.ceil(G.feverTimer)}s)!` : `¡Fiebre x1.35 ya activa (${Math.ceil(G.feverTimer)}s)!`, '#facc15');
    return;
  }
  AdManager.watch('fever', () => {
    G.feverTimer = 300;
    spawnMoneyRain(50);
    showFloat(window.innerWidth / 2, 110, isEn ? '🔥 FEVER x1.35 ACTIVE 5 MIN!' : '🔥 ¡FIEBRE x1.35 ACTIVA 5 MIN!', '#facc15');
    renderHQ();
    if (currentTab === 'casa') renderCasaView();
    updateUI();
  });
}

function triggerScreenShake() {
  const app = document.getElementById('app');
  if (!app) return;
  app.classList.remove('screen-shake');
  void app.offsetWidth;
  app.classList.add('screen-shake');
  setTimeout(() => app.classList.remove('screen-shake'), 450);
}

/* ============================================================================
   3. DATOS: 112 OBJETOS, ARQUETIPOS CONVERSACIONALES, LEGADO Y ÁRBOL 5 RAMAS (40 NODOS)
   ============================================================================ */
const CATEGORIES = {
  electronics: { id: 'electronics', name: 'Electrónica',    icon: '📱', color: '#38bdf8', mult: 1.15 },
  antiques:    { id: 'antiques',    name: 'Antigüedades',   icon: '🏺', color: '#f59e0b', mult: 1.20 },
  tools:       { id: 'tools',       name: 'Herramientas',   icon: '🛠️', color: '#94a3b8', mult: 0.95 },
  toys:        { id: 'toys',        name: 'Juguetes Retro', icon: '🕹️', color: '#f472b6', mult: 1.10 },
  art:         { id: 'art',         name: 'Arte',           icon: '🖼️', color: '#a855f7', mult: 1.28 },
  luxury:      { id: 'luxury',      name: 'Lujo',           icon: '💎', color: '#facc15', mult: 1.40 }
};

const ITEM_CATALOG = [
  // ELECTRÓNICA (19)
  { key: 'gpu', name: 'Tarjeta Gráfica RTX', cat: 'electronics' }, { key: 'handheld', name: 'Consola Portátil', cat: 'electronics' },
  { key: 'camera', name: 'Cámara Réflex Pro', cat: 'electronics' }, { key: 'synth', name: 'Sintetizador Retro', cat: 'electronics' },
  { key: 'monitor', name: 'Monitor Ultrawide', cat: 'electronics' }, { key: 'server', name: 'Servidor Rack', cat: 'electronics' },
  { key: 'turntable', name: 'Tocadiscos Vinilo', cat: 'electronics' }, { key: 'drone', name: 'Dron Pro', cat: 'electronics' },
  { key: 'vr_headset', name: 'Visor VR OLED', cat: 'electronics' }, { key: 'smartwatch', name: 'Smartwatch Titanio', cat: 'electronics' },
  { key: 'crt_tv', name: 'Televisor CRT Retro', cat: 'electronics' }, { key: 'walkman', name: 'Walkman Clásico', cat: 'electronics' },
  { key: 'oscilloscope', name: 'Osciloscopio Lab', cat: 'electronics' }, { key: 'mixer', name: 'Mesa DJ 4 Canales', cat: 'electronics' },
  { key: 'projector', name: 'Proyector 4K Cine', cat: 'electronics' }, { key: 'amp_tube', name: 'Amplificador Válvulas', cat: 'electronics' },
  { key: 'ebook', name: 'Lector E-Ink Pro', cat: 'electronics' }, { key: 'modem_retro', name: 'Módem 56K Clásico', cat: 'electronics' },
  { key: 'thermal_cam', name: 'Cámara Térmica', cat: 'electronics' },

  // ANTIGÜEDADES (19)
  { key: 'amphora', name: 'Ánfora Griega', cat: 'antiques' }, { key: 'sword', name: 'Espada Ceremonial', cat: 'antiques' },
  { key: 'compass', name: 'Brújula Naval', cat: 'antiques' }, { key: 'pocketwatch', name: 'Reloj Bolsillo 1890', cat: 'antiques' },
  { key: 'armor', name: 'Armadura Medieval', cat: 'antiques' }, { key: 'pendulum', name: 'Reloj de Péndulo', cat: 'antiques' },
  { key: 'coin', name: 'Moneda Romana', cat: 'antiques' }, { key: 'katana', name: 'Katana Antigua', cat: 'antiques' },
  { key: 'gramophone', name: 'Gramófono 1920', cat: 'antiques' }, { key: 'sextant', name: 'Sextante Marino', cat: 'antiques' },
  { key: 'chalice', name: 'Cáliz Dorado', cat: 'antiques' }, { key: 'typewriter', name: 'Máquina Escribir 1930', cat: 'antiques' },
  { key: 'lantern', name: 'Farol Ferroviario', cat: 'antiques' }, { key: 'hourglass', name: 'Reloj Arena Bronce', cat: 'antiques' },
  { key: 'shield', name: 'Escudo Heráldico', cat: 'antiques' }, { key: 'telegraph', name: 'Telégrafo Morse', cat: 'antiques' },
  { key: 'scroll', name: 'Pergamino Sellado', cat: 'antiques' }, { key: 'key_ornate', name: 'Llave Maestra Antigua', cat: 'antiques' },
  { key: 'spyglass', name: 'Catalejo de Latón', cat: 'antiques' },

  // HERRAMIENTAS (19)
  { key: 'drill', name: 'Taladro Eléctrico', cat: 'tools' }, { key: 'toolbox', name: 'Caja Mecánica Pro', cat: 'tools' },
  { key: 'laser', name: 'Nivel Láser', cat: 'tools' }, { key: 'saw', name: 'Sierra Circular', cat: 'tools' },
  { key: 'welder', name: 'Soldador Industrial', cat: 'tools' }, { key: 'generator', name: 'Generador Eléctrico', cat: 'tools' },
  { key: 'compressor', name: 'Compresor Aire', cat: 'tools' }, { key: 'wrenches', name: 'Llaves Dinamométricas', cat: 'tools' },
  { key: 'multimeter', name: 'Multímetro Digital', cat: 'tools' }, { key: 'jackhammer', name: 'Martillo Neumático', cat: 'tools' },
  { key: 'chainsaw', name: 'Motosierra Pro', cat: 'tools' }, { key: 'grinder', name: 'Amoladora Angular', cat: 'tools' },
  { key: 'caliper', name: 'Pie de Rey Digital', cat: 'tools' }, { key: 'soldering_iron', name: 'Estación Soldadura', cat: 'tools' },
  { key: 'torch', name: 'Soplete Oxicorte', cat: 'tools' }, { key: 'hydraulic_jack', name: 'Gato Hidráulico 10T', cat: 'tools' },
  { key: 'torque_gun', name: 'Pistola Impacto Pro', cat: 'tools' }, { key: 'bench_vice', name: 'Tornillo de Banco', cat: 'tools' },
  { key: 'helmet_weld', name: 'Careta Soldar Auto', cat: 'tools' },

  // JUGUETES RETRO (19)
  { key: 'robot', name: 'Robot Retro', cat: 'toys' }, { key: 'cartridge', name: 'Cartucho Dorado', cat: 'toys' },
  { key: 'train', name: 'Tren a Escala', cat: 'toys' }, { key: 'card', name: 'Carta Holográfica', cat: 'toys' },
  { key: 'arcade', name: 'Máquina Arcade Mini', cat: 'toys' }, { key: 'plush', name: 'Peluche Ed. Limitada', cat: 'toys' },
  { key: 'nes', name: 'Consola NES Clásica', cat: 'toys' }, { key: 'lego', name: 'Set Lego Sellado', cat: 'toys' },
  { key: 'tamagotchi', name: 'Mascota Virtual 97', cat: 'toys' }, { key: 'yoyo_gold', name: 'Yo-Yo Oro Colección', cat: 'toys' },
  { key: 'pinball', name: 'Mini Pinball Arcade', cat: 'toys' }, { key: 'figurine', name: 'Figura Acción Sellada', cat: 'toys' },
  { key: 'rc_car', name: 'Coche RC Nitro', cat: 'toys' }, { key: 'rubik_metal', name: 'Cubo Aleación Metal', cat: 'toys' },
  { key: 'boardgame', name: 'Juego Mesa 1ª Ed.', cat: 'toys' }, { key: 'gameboy', name: 'Portátil Mono 1989', cat: 'toys' },
  { key: 'slot_car', name: 'Circuito Slot Clásico', cat: 'toys' }, { key: 'marbles', name: 'Canicas Ojo de Gato', cat: 'toys' },
  { key: 'rocket_toy', name: 'Cohete Hojalata 60s', cat: 'toys' },

  // ARTE (18)
  { key: 'painting', name: 'Cuadro Enmarcado', cat: 'art' }, { key: 'sculpture', name: 'Escultura Bronce', cat: 'art' },
  { key: 'vase', name: 'Jarrón Imperial', cat: 'art' }, { key: 'bust', name: 'Busto de Mármol', cat: 'art' },
  { key: 'goldstatue', name: 'Estatua de Oro', cat: 'art' }, { key: 'canvas', name: 'Lienzo Abstracto', cat: 'art' },
  { key: 'violin', name: 'Violín Stradivarius', cat: 'art' }, { key: 'mask', name: 'Máscara Tribal', cat: 'art' },
  { key: 'stained_glass', name: 'Vidriera Art Déco', cat: 'art' }, { key: 'tapestry', name: 'Tapiz Flamenco', cat: 'art' },
  { key: 'porcelain_doll', name: 'Muñeca Porcelana 1900', cat: 'art' }, { key: 'totem', name: 'Tótem Tallado', cat: 'art' },
  { key: 'origami_gold', name: 'Grulla Pan de Oro', cat: 'art' }, { key: 'lithograph', name: 'Litografía Numerada', cat: 'art' },
  { key: 'harp', name: 'Arpa Clásica Tallada', cat: 'art' }, { key: 'mosaic', name: 'Mosaico Bizantino', cat: 'art' },
  { key: 'calligraphy', name: 'Caligrafía Antigua', cat: 'art' }, { key: 'crystal_orb', name: 'Esfera Cuarzo Tallado', cat: 'art' },

  // LUJO (18)
  { key: 'ring', name: 'Anillo Diamante', cat: 'luxury' }, { key: 'ingot', name: 'Lingote de Oro', cat: 'luxury' },
  { key: 'bag', name: 'Bolso de Diseñador', cat: 'luxury' }, { key: 'chronograph', name: 'Cronógrafo Suizo', cat: 'luxury' },
  { key: 'crown', name: 'Corona de Rubíes', cat: 'luxury' }, { key: 'briefcase', name: 'Maletín Diamantes', cat: 'luxury' },
  { key: 'necklace', name: 'Collar Esmeraldas', cat: 'luxury' }, { key: 'trophy', name: 'Trofeo Platino', cat: 'luxury' },
  { key: 'perfume', name: 'Perfume Cristal Baccarat', cat: 'luxury' }, { key: 'sunglasses', name: 'Gafas Oro Firma', cat: 'luxury' },
  { key: 'diamond', name: 'Diamante Talla Princesa', cat: 'luxury' }, { key: 'cufflinks', name: 'Gemelos de Platino', cat: 'luxury' },
  { key: 'fountain_pen', name: 'Estilográfica de Oro', cat: 'luxury' }, { key: 'caviar_tin', name: 'Lata Caviar Beluga', cat: 'luxury' },
  { key: 'ruby_brooch', name: 'Broche Rubíes Imperial', cat: 'luxury' }, { key: 'wine_1945', name: 'Vino Reserva 1945', cat: 'luxury' },
  { key: 'safe_mini', name: 'Joyero Blindado VIP', cat: 'luxury' }, { key: 'sapphire_tiara', name: 'Tiara de Zafiros', cat: 'luxury' }
];

const ITEM_CONDITIONS = [
  { id: 'mint', label: 'Impecable', icon: '✨', mult: 1.20, color: '#10b981' },
  { id: 'dusty', label: 'Polvoriento', icon: '💨', mult: 1.00, color: '#facc15' },
  { id: 'worn', label: 'Dañado', icon: '🔧', mult: 0.80, color: '#f97316' }
];

const RELIC_POOL = [
  { id: 'rel_gpu', name: 'Chip Dorado Alpha', icon: '💽', cat: 'electronics', bonusText: '+20% Electrónica', type: 'cat_electronics', val: 0.20 },
  { id: 'rel_crown', name: 'Sello Imperial', icon: '👑', cat: 'antiques', bonusText: '+20% Antigüedades', type: 'cat_antiques', val: 0.20 },
  { id: 'rel_watch', name: 'Cronómetro Real', icon: '⌚', cat: 'luxury', bonusText: '+35% Encargos VIP', type: 'vip_order', val: 0.35 },
  { id: 'rel_cart', name: 'Cartucho Prototipo', icon: '👾', cat: 'toys', bonusText: '+20% Juguetes Retro', type: 'cat_toys', val: 0.20 },
  { id: 'rel_brush', name: 'Pincel del Maestro', icon: '🖌️', cat: 'art', bonusText: '+18% Valor Global', type: 'global', val: 0.18 },
  { id: 'rel_wrench', name: 'Llave Maestra', icon: '🔧', cat: 'tools', bonusText: '+20% Herramientas', type: 'cat_tools', val: 0.20 }
];

const ERAS = [
  { id: 0, name: 'Era 1: Ascenso Clandestino', accent: '#facc15', glow1: 'rgba(250,204,21,0.14)', glow2: 'rgba(56,189,248,0.12)',
    hqTitles: ['Fase 1: El Buscavidas Clandestino', 'Fase 2: La Casa de Empeños', 'Fase 3: Magnate Imperial'],
    locNames: ['Garajes', 'Periferia', 'Polígono', 'Centro', 'Aduana', 'Privadas', 'Bóvedas', 'Puerto', 'Alta Seguridad', 'Subasta Imperial'],
    locIcons: ['🚪', '🏚️', '🏭', '🏙️', '🛃', '🏰', '🏦', '🚢', '🛡️', '👑'] },
  { id: 1, name: 'Era 2: Cyberpunk Tech', accent: '#22d3ee', glow1: 'rgba(34,211,238,0.16)', glow2: 'rgba(244,114,182,0.14)',
    hqTitles: ['Fase 1: Hacker de Subsuelo', 'Fase 2: Bazar de Implantes', 'Fase 3: Señor Orbital'],
    locNames: ['Garajes Ciber', 'Periferia Neón', 'Polígono Droide', 'Centro Corp', 'Aduana Orbital', 'Privadas Tech', 'Bóvedas Cuánticas', 'Puerto Cromo', 'Alta Seguridad IA', 'Subasta Imperial'],
    locIcons: ['💾', '🖥️', '🤖', '🏙️', '🛃', '⚛️', '🔐', '🛸', '🧠', '👑'] },
  { id: 2, name: 'Era 3: Neo-Imperio', accent: '#fbbf24', glow1: 'rgba(251,191,36,0.16)', glow2: 'rgba(168,85,247,0.15)',
    hqTitles: ['Fase 1: Buscador de Criptas', 'Fase 2: Casa Real', 'Fase 3: Almirante del Tesoro'],
    locNames: ['Garajes Reales', 'Periferia Noble', 'Polígono Forja', 'Centro Palacio', 'Aduana Ducal', 'Privadas Corona', 'Bóvedas Oro', 'Puerto Armada', 'Alta Seguridad Real', 'Subasta Imperial'],
    locIcons: ['🕯️', '⚱️', '⚒️', '🏰', '🛃', '👑', '🗝️', '⛵', '🛡️', '🏴‍☠️'] },
  { id: 3, name: 'Era 4: Era Galáctica', accent: '#c084fc', glow1: 'rgba(192,132,252,0.16)', glow2: 'rgba(52,211,153,0.14)',
    hqTitles: ['Fase 1: Chatarrero Espacial', 'Fase 2: Emporio Estelar', 'Fase 3: Emperador Galáctico'],
    locNames: ['Garajes Asteroide', 'Periferia Lunar', 'Polígono Orbital', 'Centro Estelar', 'Aduana Warp', 'Privadas Nebulosa', 'Bóvedas Pulsar', 'Puerto Estelar', 'Alta Seguridad Omega', 'Subasta Imperial'],
    locIcons: ['☄️', '🌑', '🛰️', '🌌', '🛃', '🕳️', '⚡', '🚀', '🛡️', '👑'] }
];

const TEN_LOC_BASE = [
  { id: 0, num: 1,  name: 'Garajes',          C: 500,    P: 220,    B: 1750,    rounds: 3, itemsCount: [4, 5], isPort: false, fleetMult: 1, desc: 'Primeros trasteros de barrio (C₁=500$). Ideal para aprender sin miedo.' },
  { id: 1, num: 2,  name: 'Periferia',        C: 1100,   P: 500,    B: 3850,    rounds: 3, itemsCount: [5, 6], isPort: false, fleetMult: 1, desc: 'Almacenes suburbanos con primeras piezas estrella (C₂=1.100$).' },
  { id: 2, num: 3,  name: 'Polígono',         C: 2420,   P: 1090,   B: 8470,    rounds: 3, itemsCount: [5, 7], isPort: false, fleetMult: 1, desc: 'Stock industrial, herramientas y trampas de réplica (C₃=2.420$).' },
  { id: 3, num: 4,  name: 'Centro',           C: 5320,   P: 2390,   B: 18620,   rounds: 4, itemsCount: [5, 8], isPort: false, fleetMult: 1, desc: 'Salas céntricas de antigüedades y relojería fina (C₄=5.320$).' },
  { id: 4, num: 5,  name: 'Aduana',           C: 11710,  P: 5270,   B: 40980,   rounds: 4, itemsCount: [6, 8], isPort: false, fleetMult: 1, desc: 'Contenedores retenidos con lotes de importación (C₅=11.710$).' },
  { id: 5, num: 6,  name: 'Privadas',         C: 25770,  P: 11600,  B: 90200,   rounds: 4, itemsCount: [6, 9], isPort: false, fleetMult: 1, desc: 'Subastas privadas VIP de lujo y alta colección (C₆=25.770$).' },
  { id: 6, num: 7,  name: 'Bóvedas',          C: 56690,  P: 25510,  B: 198420,  rounds: 4, itemsCount: [7, 9], isPort: false, fleetMult: 1, desc: 'Cajas de seguridad bancarias con reliquias únicas (C₇=56.690$).' },
  { id: 7, num: 8,  name: 'Puerto',           C: 124720, P: 56120,  B: 436520,  rounds: 5, itemsCount: [7,10], isPort: true,  fleetMult: 1, desc: 'Muelles comerciales y cargamentos de flota VIP (C₈=124.720$).' },
  { id: 8, num: 9,  name: 'Alta Seguridad',   C: 274380, P: 123470, B: 960330,  rounds: 5, itemsCount: [8,10], isPort: false, fleetMult: 1, desc: 'Búnkeres acorazados de máxima exigencia técnica (C₉=274.380$).' },
  { id: 9, num: 10, name: 'Subasta Imperial', C: 603630, P: 271630, B: 2112700, rounds: 5, itemsCount: [8,11], isPort: true,  fleetMult: 2, desc: 'Gran final del mundo por flotas y tesoros imperiales (C₁₀=603.630$).' }
];

const LOCATIONS = TEN_LOC_BASE.map(l => ({
  ...l,
  reqAucLvl: l.num,
  reqEarned: 0,
  valRange: [Math.round(l.C * 0.92), Math.round(l.C * 1.68)],
  startRange: [Math.round(l.C * 0.28), Math.round(l.C * 0.42)],
  bidStep: Math.max(10, Math.round(l.C * 0.06))
}));

const RANKS = ['Buscavidas Novato', 'Ojeador de Garajes', 'Cazagangas', 'Negociante Urbano', 'Dueño de Empeños', 'Tasador Respetado', 'Magnate de Aduana', 'Rey de Bóvedas', 'Tiburón Portuario', 'Guardián de Búnker', 'Emperador de Subastas', 'Leyenda 16-Bit'];
const RIVAL_PERSONALITIES = [
  { id: 'cautious', label: 'Prudente', mult: 0.90, aggro: 0.42, color: '#38bdf8' },
  { id: 'rookie', label: 'Buscavidas', mult: 0.85, aggro: 0.50, color: '#94a3b8' },
  { id: 'bluffer', label: 'Farolero', mult: 1.30, aggro: 0.82, color: '#f59e0b' },
  { id: 'collector', label: 'Coleccionista', mult: 1.65, aggro: 0.65, color: '#a855f7' },
  { id: 'aggressive', label: 'Agresivo', mult: 1.50, aggro: 0.84, color: '#ef4444' }
];

const BOT_ROSTER = [
  { id: 'victor',     name: 'Víctor "El Buitre"',         archetype: 'Oportunista',  personalityId: 'aggressive', tier: 'shark',    isGambler: false, budgetMult: 1.75, aggro: 0.78, avatar: '🕶️', bidLine: '¡Ese lote huele a ganga y es mío!',          bidLineEn: 'That unit smells like profit—mine!',       brokeLine: '¡Bah! Me quedo seco... volveré a picotear.', brokeLineEn: 'Tapping out dry... see you next lot.' },
  { id: 'rafa',       name: 'Rafa "Todo o Nada"',         archetype: 'Temerario',    personalityId: 'bluffer',    tier: 'standard', isGambler: true,  budgetMult: 1.45, aggro: 0.90, avatar: '🔥', bidLine: '¡O me lo llevo hoy o me voy andando!',        bidLineEn: 'Taking this home or walking out broke!',   brokeLine: 'Me quedé a cero... ¡me la jugué demasiado!', brokeLineEn: 'Zero left... pushed my luck too far!' },
  { id: 'bruno',      name: 'Bruno "El Cauto"',           archetype: 'Prudente',     personalityId: 'cautious',   tier: 'prudent',  isGambler: false, budgetMult: 0.95, aggro: 0.42, avatar: '🧐', bidLine: 'Solo entro si los números cuadran.',          bidLineEn: 'Only bidding while the numbers add up.',   brokeLine: 'Hasta aquí llega mi presupuesto. Me retiro.', brokeLineEn: 'Budget ceiling reached. Stepping back.' },
  { id: 'javi',       name: 'Javi "El Picado"',           archetype: 'Impulsivo',    personalityId: 'aggressive', tier: 'standard', isGambler: false, budgetMult: 1.30, aggro: 0.86, avatar: '😤', bidLine: '¿Que subes tú? ¡Pues ahora subo yo!',        bidLineEn: 'You raise? Watch me raise right back!',   brokeLine: '¡Me picaste hasta dejarme sin un dólar!',   brokeLineEn: 'You baited me down to my last buck!' },
  { id: 'brenda',     name: 'Brenda "La Calculadora"',    archetype: 'Analítica',    personalityId: 'collector',  tier: 'standard', isGambler: false, budgetMult: 1.40, aggro: 0.58, avatar: '🧮', bidLine: 'ROI estimado positivo. Puja ejecutada.',      bidLineEn: 'Positive expected ROI. Bid locked in.',    brokeLine: 'Presupuesto cerrado agotado. Cierro cálculo.', brokeLineEn: 'Allocated capital spent. Closing model.' },
  { id: 'don_alvaro', name: 'Don Álvaro "El Excéntrico"', archetype: 'Aristócrata',  personalityId: 'collector',  tier: 'shark',    isGambler: false, budgetMult: 2.35, aggro: 0.68, avatar: '🎩', bidLine: '¡Qué pieza tan curiosa para mi salón!',       bidLineEn: 'A marvelous piece for my gallery!',        brokeLine: 'Mi contable me prohíbe gastar más hoy.',     brokeLineEn: 'My accountant forbids another cent today.' },
  { id: 'ivan',       name: 'Iván "El Rey del Volumen"',  archetype: 'Mayorista',    personalityId: 'bluffer',    tier: 'standard', isGambler: false, budgetMult: 1.50, aggro: 0.72, avatar: '📦', bidLine: '¡Cuantos más bultos, mejor los revendo!',     bidLineEn: 'More crates means faster resale volume!',  brokeLine: 'Sin liquidez para más mercancía. Paso.',     brokeLineEn: 'Out of liquidity for stock. Passing.' },
  { id: 'maria',      name: 'María "La Restauradora"',    archetype: 'Artesana',     personalityId: 'collector',  tier: 'standard', isGambler: false, budgetMult: 1.20, aggro: 0.60, avatar: '🔧', bidLine: 'Un poco de lija y esto vale el doble.',       bidLineEn: 'A little polish and this doubles in value.', brokeLine: 'No me alcanza ni para el barniz ya.',       brokeLineEn: 'Not even enough left for varnish.' },
  { id: 'ruben',      name: 'Rubén "El Chepas"',          archetype: 'Buscavidas',   personalityId: 'rookie',     tier: 'prudent',  isGambler: false, budgetMult: 1.00, aggro: 0.52, avatar: '🧢', bidLine: 'A ver si hoy suena la flauta...',             bidLineEn: 'Maybe today my luck finally turns...',     brokeLine: 'Uff, ya no me queda ni calderilla.',        brokeLineEn: 'Whew, not even spare change left.' },
  { id: 'ibai',       name: 'Ibai "El Gigante"',          archetype: 'Titán',        personalityId: 'aggressive', tier: 'shark',    isGambler: false, budgetMult: 2.05, aggro: 0.76, avatar: '🐻', bidLine: '¡Esto se queda en mi almacén, chavales!',     bidLineEn: 'This whole unit is coming to my warehouse!', brokeLine: 'Me dejasteis tiritando la caja, me bajo.',  brokeLineEn: 'You guys cleaned out my wallet, I fold.' },
  { id: 'raul',       name: 'Raúl "Abduzcan"',            archetype: 'Impredecible', personalityId: 'bluffer',    tier: 'standard', isGambler: false, budgetMult: 1.25, aggro: 0.82, avatar: '🛸', bidLine: '¡Abduzco ese lote antes que parpadees!',     bidLineEn: 'Abducting this lot before you blink!',     brokeLine: 'Se me acabó el combustible. Me retiro.',     brokeLineEn: 'Fuel tank is empty. Signing off.' },
  { id: 'fernan',     name: 'Fernan "El Crack"',          archetype: 'Showman',      personalityId: 'bluffer',    tier: 'standard', isGambler: true,  budgetMult: 1.35, aggro: 0.80, avatar: '⚡', bidLine: '¡Como un crack! ¡Mira esta puja!',           bidLineEn: 'Like a pro! Watch this bid!',              brokeLine: '¡Chorizo! Me quedé sin monedas para seguir.', brokeLineEn: 'Busted! No coins left to stay in.' },
  { id: 'german',     name: 'Germán "HolaSoy"',           archetype: 'Carismático',  personalityId: 'cautious',   tier: 'prudent',  isGambler: false, budgetMult: 1.08, aggro: 0.56, avatar: '🎤', bidLine: '¡Hola soy yo, y vengo a por este trastero!',  bidLineEn: 'Hey there—I am here to claim this unit!',  brokeLine: 'Hasta aquí llegó mi dinero. ¡Chao!',        brokeLineEn: 'My cash ends right here. Catch ya!' },
  { id: 'jimmy',      name: 'Jimmy "El Millonario"',      archetype: 'Magnate',      personalityId: 'collector',  tier: 'shark',    isGambler: true,  budgetMult: 2.80, aggro: 0.78, avatar: '💸', bidLine: '¿Solo eso? ¡Pon un cero más!',               bidLineEn: 'Just that much? Add another zero!',        brokeLine: '¡Increíble! Hasta mi límite se agotó hoy.',  brokeLineEn: 'Unbelievable! Even my cap ran dry.' },
  { id: 'speed',      name: 'Speed "El Loco"',            archetype: 'Hiperactivo',  personalityId: 'aggressive', tier: 'standard', isGambler: true,  budgetMult: 1.55, aggro: 0.94, avatar: '💥', bidLine: '¡BOOOOM! ¡PUJA RELÁMPAGO!',                  bidLineEn: 'BOOOOM! LIGHTNING BID!',                   brokeLine: '¡BROOO! ¡NO ME QUEDA NI UN DÓLAR!',        brokeLineEn: 'BROOO! ZERO DOLLARS LEFT!' },
  { id: 'rich',       name: 'Rich "El Técnico"',          archetype: 'Estratega',    personalityId: 'cautious',   tier: 'prudent',  isGambler: false, budgetMult: 1.15, aggro: 0.54, avatar: '🧪', bidLine: 'Cálculo técnico positivo en este tick.',      bidLineEn: 'Technical tick confirms positive edge.',   brokeLine: 'Recursos agotados. Aborto puja.',           brokeLineEn: 'Resources depleted. Aborting bid.' }
];

const ROOM_EVENTS = [
  { id: 'blackout', icon: '⚡', name: 'Apagón en la Cámara', desc: 'Linterna parpadea • Valor x1.5', valMult: 1.5 },
  { id: 'vip', icon: '🎩', name: 'Coleccionista VIP', desc: 'Rival +25% caja • +50% XP y Reliquia', valMult: 1.0 },
  { id: 'police', icon: '🚨', name: 'Martillo Relámpago', desc: 'Puja Rápida • Martillo 2.8s', valMult: 1.0 },
  { id: 'goldrush', icon: '🔥', name: 'Fiebre del Oro', desc: 'Lote lleno de Raros y Épicos', valMult: 1.2 }
];

function getScaledContractReward(mult = 0.03) {
  return Math.max(10, Math.round(getActiveCn() * mult));
}

function build75Missions() {
  const list = [];

  // BLOQUE 1: 20 CONTRATOS RÁPIDOS (dinero simbólico ~0.03 * Cn + PH y XP, 0 diamantes)
  const contractSpecs = [
    { id: 'c_01', title: 'Primera Ganga', desc: 'Gana 1 subasta', cur: () => G.stats.auctionsWon, target: 1, ph: 1, xp: 45 },
    { id: 'c_02', title: 'Ojo Despierto', desc: 'Participa en 2 subastas', cur: () => G.stats.auctionsPlayed, target: 2, ph: 1, xp: 50 },
    { id: 'c_03', title: 'Cazador de Bultos', desc: 'Gana 3 subastas', cur: () => G.stats.auctionsWon, target: 3, ph: 1, xp: 65 },
    { id: 'c_04', title: 'Martillo Caliente', desc: 'Gana 5 subastas', cur: () => G.stats.auctionsWon, target: 5, ph: 1, xp: 80 },
    { id: 'c_05', title: 'Linterna Incansable', desc: 'Revela 10 objetos distintos', cur: () => G.discoveredItems.length, target: 10, ph: 1, xp: 70 },
    { id: 'c_06', title: 'Racha Inicial', desc: 'Alcanza Racha x2 de victorias', cur: () => G.bestStreak, target: 2, ph: 1, xp: 65 },
    { id: 'c_07', title: 'Primer Cerrajero', desc: 'Abre 1 Caja Fuerte (0 fallos)', cur: () => G.stats.safesOpened, target: 1, ph: 1, xp: 95 },
    { id: 'c_08', title: 'Lupa de Inspector', desc: 'Detecta 1 réplica fraudulenta', cur: () => G.stats.fakesCaught || 0, target: 1, ph: 1, xp: 75 },
    { id: 'c_09', title: 'Primer Encargo VIP', desc: 'Completa 1 Encargo VIP en subasta', cur: () => G.stats.vipOrdersCompleted || 0, target: 1, ph: 1, xp: 85 },
    { id: 'c_10', title: 'Ojo de Tasador', desc: 'Ilumina 15 bultos con linterna', cur: () => G.stats.itemsInspected || 0, target: 15, ph: 1, xp: 100 },
    { id: 'c_11', title: 'Escáner Preciso', desc: 'Escanea 8 piezas hasta ver su estado', cur: () => G.stats.itemsScanned || 0, target: 8, ph: 1, xp: 105 },
    { id: 'c_12', title: 'Compra Rentable', desc: 'Gana 3 subastas con beneficio neto', cur: () => G.stats.profitAuctions || 0, target: 3, ph: 1, xp: 110 },
    { id: 'c_13', title: 'Lote Limpio', desc: 'Gana 2 lotes sin caer en réplicas', cur: () => G.stats.perfectLots || 0, target: 2, ph: 1, xp: 105 },
    { id: 'c_14', title: 'Subastador Habitual', desc: 'Gana 10 subastas', cur: () => G.stats.auctionsWon, target: 10, ph: 1, xp: 130 },
    { id: 'c_15', title: 'Socio de Magnates', desc: 'Completa 3 Encargos VIP', cur: () => G.stats.vipOrdersCompleted || 0, target: 3, ph: 1, xp: 150 },
    { id: 'c_16', title: 'Maestro del Haz', desc: 'Ilumina 45 bultos en cámaras', cur: () => G.stats.itemsInspected || 0, target: 45, ph: 1, xp: 155 },
    { id: 'c_17', title: 'Cazafalsificaciones', desc: 'Detecta 4 réplicas fraudulentas', cur: () => G.stats.fakesCaught || 0, target: 4, ph: 1, xp: 160 },
    { id: 'c_18', title: 'Cazador de Margen', desc: 'Gana 8 subastas con beneficio neto', cur: () => G.stats.profitAuctions || 0, target: 8, ph: 1, xp: 170 },
    { id: 'c_19', title: 'Maestro Cerrajero', desc: 'Abre 3 Cajas Fuertes', cur: () => G.stats.safesOpened, target: 3, ph: 2, xp: 185 },
    { id: 'c_20', title: 'Veterano de Trasteros', desc: 'Gana 20 subastas', cur: () => G.stats.auctionsWon, target: 20, ph: 2, xp: 220 }
  ];
  contractSpecs.forEach((c, idx) => {
    list.push({
      id: c.id, kind: 'contract', kindLabel: 'Contrato Rápido', order: idx + 1,
      title: c.title, desc: c.desc,
      prog: () => [Math.min(c.target, c.cur()), c.target],
      check: () => c.cur() >= c.target,
      getCash: () => getScaledContractReward(0.03),
      diamonds: 0, skillPoints: c.ph, xp: c.xp
    });
  });

  // BLOQUE 2: 40 MISIONES DE ETAPA (4 FIJAS x 10 UBICACIONES, simbólico 0.04 * Cn + PH + XP)
  TEN_LOC_BASE.forEach((loc, chIdx) => {
    const targetEarned = Math.round(loc.C * 5.0);
    const stageSpecs = [
      { key: 'wins', title: `Etapa ${loc.num}: ${loc.name} I`, desc: `Gana 4 lotes en ${loc.name}`, target: 4, cur: sp => sp.wins || 0 },
      { key: 'insp', title: `Etapa ${loc.num}: ${loc.name} II`, desc: `Inspecciona 16 bultos en ${loc.name}`, target: 16, cur: sp => sp.inspected || 0 },
      { key: 'prof', title: `Etapa ${loc.num}: ${loc.name} III`, desc: `3 compras rentables en ${loc.name}`, target: 3, cur: sp => sp.profitWins || 0 },
      { key: 'earn', title: `Etapa ${loc.num}: ${loc.name} IV`, desc: `Genera ${formatMoney(targetEarned)} en ${loc.name}`, target: targetEarned, cur: sp => Math.round(sp.earned || 0) }
    ];
    stageSpecs.forEach((s, sIdx) => {
      list.push({
        id: `st_${chIdx}_${sIdx}`, kind: 'stage', kindLabel: `Etapa ${loc.num} (${loc.name})`, locId: chIdx,
        order: 20 + chIdx * 4 + sIdx + 1,
        title: s.title, desc: s.desc,
        prog: () => {
          const sp = (G && G.story && G.story.stageProgress && G.story.stageProgress[chIdx]) || {};
          return [Math.min(s.target, s.cur(sp)), s.target];
        },
        check: () => {
          const sp = (G && G.story && G.story.stageProgress && G.story.stageProgress[chIdx]) || {};
          return s.cur(sp) >= s.target;
        },
        getCash: () => Math.max(15, Math.round(getLocEconomy(chIdx).C * 0.04)),
        diamonds: 0, skillPoints: 1, xp: 75 + chIdx * 45
      });
    });
  });

  // BLOQUE 3: 15 HITOS DE ENCICLOPEDIA (112) Y CARRERA (simbólico + PH + XP)
  const milestoneSpecs = [
    { id: 'ms_01', title: 'Primeros Pasos del Álbum', desc: 'Descubre 5 objetos en el Álbum', cur: () => G.discoveredItems.length, target: 5, mult: 0.04, ph: 1, xp: 75 },
    { id: 'ms_02', title: 'Ojo Coleccionista', desc: 'Descubre 15 objetos en el Álbum', cur: () => G.discoveredItems.length, target: 15, mult: 0.04, ph: 1, xp: 120 },
    { id: 'ms_03', title: 'En Llamas', desc: 'Alcanza Racha x3 de victorias', cur: () => G.bestStreak, target: 3, mult: 0.04, ph: 1, xp: 140 },
    { id: 'ms_04', title: 'Vitrina de Reliquias', desc: 'Equipa 1 Reliquia en tu Vitrina del HQ', cur: () => G.relics.filter(Boolean).length, target: 1, mult: 0.05, ph: 2, xp: 240 },
    { id: 'ms_05', title: 'Museo Emergente', desc: 'Descubre 30 objetos en el Álbum', cur: () => G.discoveredItems.length, target: 30, mult: 0.05, ph: 1, xp: 260 },
    { id: 'ms_06', title: 'Imparable x5', desc: 'Alcanza Racha x5 de victorias', cur: () => G.bestStreak, target: 5, mult: 0.05, ph: 2, xp: 300 },
    { id: 'ms_07', title: 'Archivo Histórico', desc: 'Descubre 50 objetos en el Álbum', cur: () => G.discoveredItems.length, target: 50, mult: 0.05, ph: 2, xp: 420 },
    { id: 'ms_08', title: 'Rey de la Lupa', desc: 'Detecta 10 réplicas fraudulentas', cur: () => G.stats.fakesCaught || 0, target: 10, mult: 0.05, ph: 2, xp: 380 },
    { id: 'ms_09', title: 'Desvalijador de Bóvedas', desc: 'Abre 5 Cajas Fuertes', cur: () => G.stats.safesOpened, target: 5, mult: 0.06, ph: 2, xp: 450 },
    { id: 'ms_10', title: 'Catálogo Avanzado', desc: 'Descubre 75 objetos en el Álbum', cur: () => G.discoveredItems.length, target: 75, mult: 0.06, ph: 2, xp: 680 },
    { id: 'ms_11', title: 'Almirante de Puerto', desc: 'Gana 1 lote en Puerto o Imperial', cur: () => G.stats.shipsWon || 0, target: 1, mult: 0.06, ph: 2, xp: 750 },
    { id: 'ms_12', title: 'Casi Completo', desc: 'Descubre 95 objetos en el Álbum', cur: () => G.discoveredItems.length, target: 95, mult: 0.07, ph: 2, xp: 1050 },
    { id: 'ms_13', title: 'Señor de Subastas', desc: 'Gana 50 subastas en tu carrera', cur: () => G.stats.auctionsWon, target: 50, mult: 0.07, ph: 3, xp: 1200 },
    { id: 'ms_14', title: 'Vencedor Imperial', desc: 'Completa los 10 Capítulos de Historia', cur: () => (G.story ? G.story.chapter : 0), target: 10, mult: 0.08, ph: 3, xp: 2000 },
    { id: 'ms_15', title: 'Enciclopedia Total', desc: 'Descubre los 112 objetos del Álbum', cur: () => G.discoveredItems.length, target: 112, mult: 0.08, ph: 3, xp: 2800 }
  ];
  milestoneSpecs.forEach((m, idx) => {
    list.push({
      id: m.id, kind: 'milestone', kindLabel: 'Enciclopedia / Carrera', order: 60 + idx + 1,
      title: m.title, desc: m.desc,
      prog: () => [Math.min(m.target, m.cur()), m.target],
      check: () => m.cur() >= m.target,
      getCash: () => Math.max(15, Math.round(getActiveCn() * m.mult)),
      diamonds: 0, skillPoints: m.ph, xp: m.xp
    });
  });

  return list;
}
const MISSIONS_DEF = build75Missions();

const LEGACY_BOSS_ID_MAP = {
  vito: 'anselmo',
  buitre: 'dama_cobre',
  sonia: 'brutus',
  don_alvaro: 'valeria',
  roldan: 'garrido',
  condesa: 'montemar',
  brenda: 'kronos',
  ibai: 'drake',
  rich: 'viper',
  jimmy: 'arquitecto'
};
function migrateBossIdClient(id) {
  return LEGACY_BOSS_ID_MAP[id] || id;
}

const STORY_CHAPTER_DEFS = [
  {
    id: 0, num: 1, locId: 0, locName: 'Garajes',
    title: 'Cap. 1: El Último Billete', shortTitle: 'El Último Billete',
    subtitle: 'Completa las 4 misiones de Garajes y reúne 1.750 $ para desafiar a Don Anselmo en torneo de 3 rondas.',
    marcosIntro: '¡Bienvenido a <strong>Garajes (Cap. 1/10)</strong>! Solo tenemos <strong>500 $</strong>. Si perdemos esto, cerramos antes de empezar. Usa la linterna y no compres a ciegas: completa las 4 misiones y junta <strong>1.750 $</strong> para retar a <strong>Don Anselmo</strong>.',
    victoryMarcos: '"¡Bien jugado, hermano! Don Anselmo pensó que caeríamos con 500 $. Mira ese albarán: apunta directo a la Periferia."',
    bossId: 'anselmo', bossShort: 'Don Anselmo', bossName: 'Don Anselmo, "El Casero del Barrio"', bossTitle: 'Casero del Barrio',
    bossRule: 'Torneo justo 3 rondas por Balance Neto • Pasar NO elimina: deja que Don Anselmo pague de más en lotes trampa.',
    duelGavelMax: 4.3, duelFakes: 1, duelFlicker: false,
    clueId: 'clue_1', clueTitle: 'Pagaré de Don Anselmo', clueDesc: 'Un albarán firmado señala hacia Periferia: La Dama del Cobre domina las subastas de la zona.',
    rewardCash: 450, rewardXp: 90,
    decision: {
      speakerId: 'anselmo', speakerLabel: '🎩 DON ANSELMO • CASERO', tag: 'DECISIÓN MORAL • CAP. 1',
      text: '"Me sorprendiste, chaval. Si guardas silencio sobre mis trasteros sin contrato, te paso un sobre por lo bajo para la Periferia."',
      options: [
        { label: '⚖️ Legal: Rechazar dinero sucio', sub: '+20 Karma • +60 XP • +Honor', karma: 20, apply: () => { addXP(60); } },
        { label: '🕶️ Callejero: Aceptar sobre (+250 $)', sub: '-20 Karma • +250 $ sin declarar', karma: -20, apply: () => { addMoney(new BigNum(Math.round(250 * getEraDifficultyFactor()), 0), false, true); } }
      ]
    }
  },
  {
    id: 1, num: 2, locId: 1, locName: 'Periferia',
    title: 'Cap. 2: Oro Falso en la Periferia', shortTitle: 'Oro Falso en la Periferia',
    subtitle: 'Completa las 4 misiones de Periferia y reúne 3.850 $ para vencer a La Dama del Cobre (3 rondas).',
    marcosIntro: '¡Entramos en <strong>Periferia (Cap. 2/10)</strong>! Aquí el que no comprueba la firma, acaba arruinado. Vigila las réplicas con tu linterna y junta <strong>3.850 $</strong> tras las 4 misiones para tumbar a <strong>La Dama del Cobre</strong>.',
    victoryMarcos: '"¡Le diste una buena lección! Sus piezas bañadas en cobre no engañaron tu ojo clínico. Rumbo al Polígono."',
    bossId: 'dama_cobre', bossShort: 'Dama del Cobre', bossName: 'La Dama del Cobre', bossTitle: 'Falsificadora de Metales',
    bossRule: 'Torneo cerrado 3 rondas • Cuela lotes de oro falso y réplicas camufladas en rondas intermedias.',
    duelGavelMax: 4.1, duelFakes: 2, duelFlicker: false,
    clueId: 'clue_2', clueTitle: 'Aleación de Cobre Dorado', clueDesc: 'Los lingotes falsos salen de una nave industrial controlada por Brutus en el Polígono.',
    rewardCash: 1000, rewardXp: 150,
    decision: {
      speakerId: 'dama_cobre', speakerLabel: '🕶️ LA DAMA DEL COBRE', tag: 'DECISIÓN MORAL • CAP. 2',
      text: '"Tienes buen ojo. ¿Me devuelves mis cajas marcadas para maquillar mi inventario o las denuncias al registro?"',
      options: [
        { label: '⚖️ Legal: Denunciar lotes falsos', sub: '+20 Karma • +100 XP • +Honor', karma: 20, apply: () => { addXP(100); } },
        { label: '🕶️ Callejero: Vender lote devuelto (+550 $)', sub: '-20 Karma • +550 $ rápidos', karma: -20, apply: () => { addMoney(new BigNum(Math.round(550 * getEraDifficultyFactor()), 0), false, true); } }
      ]
    }
  },
  {
    id: 2, num: 3, locId: 2, locName: 'Polígono',
    title: 'Cap. 3: Chatarra con Alma', shortTitle: 'Chatarra con Alma',
    subtitle: 'Completa las 4 misiones de Polígono y reúne 8.470 $ para derrotar a Brutus (3 rondas).',
    marcosIntro: '¡Ya pisamos el <strong>Polígono (Cap. 3/10)</strong>! Brutus esconde maquinaria valiosa entre chatarra rota y parpadeos de luz. Completa las 4 misiones y ahorra <strong>8.470 $</strong> para aplastarlo.',
    victoryMarcos: '"¡Brutus cayó con su propio hierro! Las anotaciones del circuito confirman que las obras auténticas saltan al Centro."',
    bossId: 'brutus', bossShort: 'Brutus', bossName: 'Brutus, "El Chatarrero Jefe"', bossTitle: 'Chatarrero Jefe del Polígono',
    bossRule: 'Torneo cerrado 3 rondas • Parpadeo de luz industrial + lotes de chatarra trampa.',
    duelGavelMax: 3.9, duelFakes: 3, duelFlicker: true,
    clueId: 'clue_3', clueTitle: 'Contrato de Fundición', clueDesc: 'El circuito de restauración apunta al Centro: Valeria Vance acapara los certificados de lujo.',
    rewardCash: 2200, rewardXp: 230,
    decision: {
      speakerId: 'brutus', speakerLabel: '🔧 BRUTUS • CHATARRERO JEFE', tag: 'DECISIÓN MORAL • CAP. 3',
      text: '"Has ganado la nave. ¿Entregas las piezas industriales al gremio o las fundes conmigo en el mercado paralelo?"',
      options: [
        { label: '⚖️ Legal: Entregar registro al Gremio', sub: '+20 Karma • +800 $ • +Honor', karma: 20, apply: () => { addMoney(new BigNum(Math.round(800 * getEraDifficultyFactor()), 0), true, true); } },
        { label: '🕶️ Callejero: Fundir carga en negro', sub: '-20 Karma • +1.600 $ sin declarar', karma: -20, apply: () => { addMoney(new BigNum(Math.round(1600 * getEraDifficultyFactor()), 0), false, true); } }
      ]
    }
  },
  {
    id: 3, num: 4, locId: 3, locName: 'Centro',
    title: 'Cap. 4: La Guerra del Escaparate', shortTitle: 'La Guerra del Escaparate',
    subtitle: 'Completa las 4 misiones de Centro y reúne 18.620 $ para retar a Valeria Vance (4 rondas).',
    marcosIntro: '¡Llegamos al <strong>Centro (Cap. 4/10)</strong>! Desde aquí los torneos son a <strong>4 rondas cerradas</strong>. Valeria Vance exige certificados y puja con presión elitista. Prepara <strong>18.620 $</strong>.',
    victoryMarcos: '"¡Valeria Vance sin palabras en su propio escaparate! Su factura aduanera nos abre la pista hacia Aduana."',
    bossId: 'valeria', bossShort: 'Valeria Vance', bossName: 'Valeria Vance, "La Galerista"', bossTitle: 'Galerista de Élite',
    bossRule: 'Torneo cerrado 4 rondas • Pujas elitistas agresivas; deja que queme su caja en lotes trampa.',
    duelGavelMax: 3.8, duelFakes: 2, duelFlicker: false,
    clueId: 'clue_4', clueTitle: 'Certificado de Galería Central', clueDesc: 'Un sello aduanero conecta las piezas robadas de tu padre con el Inspector Coronel Garrido.',
    rewardCash: 4800, rewardXp: 340,
    decision: {
      speakerId: 'valeria', speakerLabel: '🖼️ VALERIA VANCE • GALERISTA', tag: 'DECISIÓN MORAL • CAP. 4',
      text: '"Impecable duelo. ¿Prefieres una carta oficial de mérito para el gremio o un cheque al portador sin rastro?"',
      options: [
        { label: '⚖️ Legal: Carta oficial de mérito', sub: '+20 Karma • +160 XP • +Honor', karma: 20, apply: () => { addXP(160); } },
        { label: '🕶️ Callejero: Cheque al portador (+3.200 $)', sub: '-20 Karma • +3.200 $ sin declarar', karma: -20, apply: () => { addMoney(new BigNum(Math.round(3200 * getEraDifficultyFactor()), 0), false, true); } }
      ]
    }
  },
  {
    id: 4, num: 5, locId: 4, locName: 'Aduana',
    title: 'Cap. 5: Mercancía Sin Sello', shortTitle: 'Mercancía Sin Sello',
    subtitle: 'Completa las 4 misiones de Aduana y reúne 40.980 $ para derrotar al Inspector Coronel Garrido (4 rondas).',
    marcosIntro: '¡Ya estamos en <strong>Aduana (Cap. 5/10)</strong>! Un paso en falso aquí y perdemos nuestra credibilidad. El <strong>Coronel Garrido</strong> retiene contenedores con Caja Fuerte. Reúne <strong>40.980 $</strong>.',
    victoryMarcos: '"¡Carga liberada! Garrido no pudo frenar nuestro martillo. Las invitaciones privadas apuntan al Conde de Montemar."',
    bossId: 'garrido', bossShort: 'Coronel Garrido', bossName: 'Inspector Coronel Garrido', bossTitle: 'Inspector de Aduanas',
    bossRule: 'Torneo cerrado 4 rondas • Martillo rápido (3.5s) y Caja Fuerte blindada en la ronda final.',
    duelGavelMax: 3.5, duelFakes: 2, duelFlicker: true,
    clueId: 'clue_5', clueTitle: 'Manifiesto Aduanero Sellado', clueDesc: 'Garrido desvía reliquias hacia las subastas Privadas del Conde de Montemar.',
    rewardCash: 10500, rewardXp: 480,
    decision: {
      speakerId: 'garrido', speakerLabel: '⚓ INSPECTOR CORONEL GARRIDO', tag: 'DECISIÓN MORAL • CAP. 5',
      text: '"Has forzado mi muelle. ¿Liquidas el arancel oficial para limpiar el expediente o sobornas al turno nocturno?"',
      options: [
        { label: '⚖️ Legal: Liquidar arancel oficial', sub: '+20 Karma • +250 XP • +Honor', karma: 20, apply: () => { addXP(250); } },
        { label: '🕶️ Callejero: Vender carga retenida (+7.500 $)', sub: '-20 Karma • +7.500 $ sin declarar', karma: -20, apply: () => { addMoney(new BigNum(Math.round(7500 * getEraDifficultyFactor()), 0), false, true); } }
      ]
    }
  },
  {
    id: 5, num: 6, locId: 5, locName: 'Privadas',
    title: 'Cap. 6: Solo con Invitación', shortTitle: 'Solo con Invitación',
    subtitle: 'Completa las 4 misiones de Privadas y reúne 90.200 $ para vencer al Conde de Montemar (4 rondas).',
    marcosIntro: '¡Salas <strong>Privadas (Cap. 6/10)</strong>! El <strong>Conde de Montemar</strong> lanza faroles carísimos para intimidar. Cumple las 4 misiones y junta <strong>90.200 $</strong>.',
    victoryMarcos: '"¡Farol destrozado! El Conde suelta la llave de las Bóvedas Blindadas donde nos espera el Profesor Kronos."',
    bossId: 'montemar', bossShort: 'Conde Montemar', bossName: 'El Conde de Montemar', bossTitle: 'Anfitrión Aristócrata VIP',
    bossRule: 'Torneo cerrado 4 rondas • Faroles agresivos de alta gama y engaños aristocráticos.',
    duelGavelMax: 3.5, duelFakes: 2, duelFlicker: false,
    clueId: 'clue_6', clueTitle: 'Llave de Bóveda Privada', clueDesc: 'El Conde confiesa que el inventario maestro pasó a las Bóvedas del Profesor Kronos.',
    rewardCash: 23000, rewardXp: 680,
    decision: {
      speakerId: 'montemar', speakerLabel: '👑 EL CONDE DE MONTEMAR', tag: 'DECISIÓN MORAL • CAP. 6',
      text: '"La prensa ronda la gala. ¿Publicas el nombre real de tu padre o aceptas mi silencio dorado?"',
      options: [
        { label: '⚖️ Legal: Restituir el honor paterno', sub: '+20 Karma • +8.000 $ • +Honor', karma: 20, apply: () => { addMoney(new BigNum(Math.round(8000 * getEraDifficultyFactor()), 0), true, true); } },
        { label: '🕶️ Callejero: Pactar silencio dorado (+18.000 $)', sub: '-20 Karma • +18.000 $ en negro', karma: -20, apply: () => { addMoney(new BigNum(Math.round(18000 * getEraDifficultyFactor()), 0), false, true); } }
      ]
    }
  },
  {
    id: 6, num: 7, locId: 6, locName: 'Bóvedas',
    title: 'Cap. 7: Reliquias de Sangre', shortTitle: 'Reliquias de Sangre',
    subtitle: 'Completa las 4 misiones de Bóvedas y reúne 198.420 $ para superar al Profesor Kronos (4 rondas).',
    marcosIntro: '¡Entramos en <strong>Bóvedas (Cap. 7/10)</strong>! Ya no somos dos chavales improvisando, somos profesionales. El <strong>Profesor Kronos</strong> calcula cada centavo. Reúne <strong>198.420 $</strong>.',
    victoryMarcos: '"¡Ni el Profesor Kronos pudo prever tu estrategia! Sus coordenadas apuntan directo a los cargueros del Puerto."',
    bossId: 'kronos', bossShort: 'Prof. Kronos', bossName: 'Profesor Kronos', bossTitle: 'Tasador de Bóvedas',
    bossRule: 'Torneo cerrado 4 rondas • Precisión milimétrica en cada puja por reliquias históricas.',
    duelGavelMax: 3.4, duelFakes: 2, duelFlicker: false,
    clueId: 'clue_7', clueTitle: 'Códice de Bóvedas', clueDesc: 'Las escrituras maestras embarcaron rumbo al Puerto bajo mando de la Capitana Drake.',
    rewardCash: 50000, rewardXp: 950,
    decision: {
      speakerId: 'kronos', speakerLabel: '🕰️ PROFESOR KRONOS', tag: 'DECISIÓN MORAL • CAP. 7',
      text: '"Mis cálculos fallaron contigo. ¿Auditas conmigo el archivo del gremio o desvías la comisión sobrante?"',
      options: [
        { label: '⚖️ Legal: Auditoría transparente', sub: '+20 Karma • +400 XP • +Honor', karma: 20, apply: () => { addXP(400); } },
        { label: '🕶️ Callejero: Desviar comisión (+35.000 $)', sub: '-20 Karma • +35.000 $', karma: -20, apply: () => { addMoney(new BigNum(Math.round(35000 * getEraDifficultyFactor()), 0), false, true); } }
      ]
    }
  },
  {
    id: 7, num: 8, locId: 7, locName: 'Puerto',
    title: 'Cap. 8: Marea Alta', shortTitle: 'Marea Alta',
    subtitle: 'Completa las 4 misiones de Puerto y reúne 436.520 $ para vencer a la Capitana Drake (5 rondas).',
    marcosIntro: '¡A cubiertas en el <strong>Puerto (Cap. 8/10)</strong>! Desde aquí los torneos son a <strong>5 rondas cerradas</strong>. Diferencia contenedores dañados por la humedad de tesoros intactos y junta <strong>436.520 $</strong>.',
    victoryMarcos: '"¡Capitana Drake derrotada en su propio muelle! Su carta de navegación abre las puertas de Alta Seguridad."',
    bossId: 'drake', bossShort: 'Cap. Drake', bossName: 'Capitana Drake', bossTitle: 'Capitana del Puerto',
    bossRule: 'Torneo cerrado 5 rondas • Contenedores marinos con humedad vs joyas intactas.',
    duelGavelMax: 3.4, duelFakes: 2, duelFlicker: false,
    clueId: 'clue_8', clueTitle: 'Carta de Navegación', clueDesc: 'El Reloj Maestro fue trasladado al búnker de Alta Seguridad custodiado por Viper.',
    rewardCash: 110000, rewardXp: 1300,
    decision: null
  },
  {
    id: 8, num: 9, locId: 8, locName: 'Alta Seguridad',
    title: 'Cap. 9: Código Blindado', shortTitle: 'Código Blindado',
    subtitle: 'Completa las 4 misiones de Alta Seguridad y reúne 960.330 $ para derrotar a Viper (5 rondas).',
    marcosIntro: '¡Penúltimo paso: <strong>Alta Seguridad (Cap. 9/10)</strong>! <strong>Viper</strong> sabotea la iluminación y opera con cifras astronómicas. Reúne <strong>960.330 $</strong> para el torneo de 5 rondas.',
    victoryMarcos: '"¡Búnker hackeado con maestría! Viper cayó en nuestras trampas. Solo queda El Arquitecto en la Subasta Imperial."',
    bossId: 'viper', bossShort: 'Viper', bossName: 'Viper, "El Broker Fantasma"', bossTitle: 'Broker de Alta Seguridad',
    bossRule: 'Torneo cerrado 5 rondas • Sabotaje eléctrico + trasteros acorazados de alta seguridad.',
    duelGavelMax: 3.3, duelFakes: 3, duelFlicker: true,
    clueId: 'clue_9', clueTitle: 'Código de Cámara Imperial', clueDesc: 'Solo queda el duelo definitivo: la Subasta Imperial contra El Arquitecto.',
    rewardCash: 240000, rewardXp: 1800,
    decision: null
  },
  {
    id: 9, num: 10, locId: 9, locName: 'Subasta Imperial',
    title: 'Cap. 10: El Legado de los Hermanos', shortTitle: 'El Legado de los Hermanos',
    subtitle: 'Completa las 4 misiones de Subasta Imperial y reúne 2.112.700 $ para vencer a El Arquitecto (5 rondas) y desbloquear tu Legado.',
    marcosIntro: '¡La gran final: <strong>Subasta Imperial (Cap. 10/10)</strong>! Pase lo que pase ahí dentro, ya hemos hecho historia. Vamos a reclamar nuestro imperio contra <strong>El Arquitecto</strong> con <strong>2.112.700 $</strong>.',
    victoryMarcos: '"¡LO LOGRAMOS, HERMANO! El Arquitecto ha caído, el honor de nuestro padre vuelve a brillar y el Legado Comercial es nuestro."',
    bossId: 'arquitecto', bossShort: 'El Arquitecto', bossName: 'El Arquitecto (Magnate Imperial)', bossTitle: 'Magnate Imperial',
    bossRule: 'Torneo cerrado FINAL 5 rondas • Trofeo Legado Comercial, Reloj Maestro y llave del Prestigio.',
    duelGavelMax: 3.2, duelFakes: 2, duelFlicker: false,
    clueId: 'clue_10', clueTitle: 'El Legado Comercial', clueDesc: '¡Imperio completado! Desbloqueado el Prestigio para iniciar la Era II.',
    rewardCash: 550000, rewardXp: 3000,
    decision: {
      speakerId: 'marcos', speakerLabel: '🧢 MARCOS • GRAN FINAL', tag: 'DECISIÓN FINAL • CAP. 10',
      text: '"¡Venciste a El Arquitecto en la Subasta Imperial, hermano! Con el Legado Comercial y el Reloj Maestro de vuelta, ¿qué sello llevará nuestra dinastía?"',
      options: [
        { label: '⚖️ Legal: Gremio Imperial Certificado', sub: '+25 Karma • +500 XP • Final Legal ⚖️', karma: 25, apply: () => { addXP(500); } },
        { label: '🕶️ Callejero: Sindicato Supremo UnderG', sub: '-25 Karma • +50.000 $ • Final Callejero 🕶️', karma: -25, apply: () => { addMoney(new BigNum(Math.round(50000 * getEraDifficultyFactor()), 0), false, true); } }
      ]
    }
  }
];
const STORY_DATA = STORY_CHAPTER_DEFS;
const STORY_CHAPTERS = STORY_DATA;

const LEGACY_UPGRADES = [
  { id: 'leg_cash', icon: '💰', title: 'Capital Heredado', titleEn: 'Inherited Capital', desc: 'Empiezas cada nueva run con dinero extra (+1.500 $ * 2^nv).', descEn: 'Start every new Era run with bonus cash (+$1,500 × 2^lv).', maxLvl: 10, baseCost: 2, costMult: 2,
    effectText: l => G && G.lang === 'en' ? (l === 0 ? '+$0 starting' : `+${formatMoney(1500 * Math.pow(2, l - 1))} starting`) : (l === 0 ? '+0 $ inicial' : `+${formatMoney(1500 * Math.pow(2, l - 1))} inicial`) },
  { id: 'leg_mult', icon: '⚡', title: 'Instinto Veterano', titleEn: 'Veteran Instinct', desc: '+25% permanente a todas las liquidaciones en subasta.', descEn: 'Permanent +25% boost to all auction payouts.', maxLvl: 20, baseCost: 3, costMult: 2,
    effectText: l => G && G.lang === 'en' ? `+${l * 25}% Global Payout` : `+${l * 25}% Liquidación Global` },
  { id: 'leg_light', icon: '🔦', title: 'Linterna Maestro', titleEn: 'Master Flashlight', desc: '+20% radio de luz y +1.5s tiempo de inspección desde el inicio.', descEn: '+20% beam radius and +1.5s inspection time from the start.', maxLvl: 5, baseCost: 2, costMult: 2,
    effectText: l => G && G.lang === 'en' ? `+${l * 20}% Light & +${(l * 1.5).toFixed(1)}s` : `+${l * 20}% Luz & +${(l * 1.5).toFixed(1)}s` },
  { id: 'leg_talk', icon: '💎', title: 'Cazador de Encargos', titleEn: 'VIP Order Hunter', desc: '+15% permanente en el multiplicador de Encargos VIP.', descEn: 'Permanent +15% bonus to VIP Order multipliers.', maxLvl: 6, baseCost: 3, costMult: 2,
    effectText: l => G && G.lang === 'en' ? `+${l * 15}% VIP Order Bonus` : `+${l * 15}% Bonus Encargo VIP` },
  { id: 'leg_shop_disc', icon: '🏆', title: 'Custodio de Reliquias', titleEn: 'Relic Custodian', desc: '+10% permanente al valor de liquidación de Reliquias.', descEn: 'Permanent +10% to Relic payout value.', maxLvl: 4, baseCost: 4, costMult: 2,
    effectText: l => G && G.lang === 'en' ? `+${l * 10}% Relic Value` : `+${l * 10}% Valor Reliquias` }
];

const SKILL_SOFT_CAPS = {
  autoFakeDetectMax: 0.75,
  repairDiscountMax: 0.50,
  haggleMax: 1.65,
  flashlightMax: 2.00,
  bossBudgetAdvantageMax: 1.15,
  workshopCritMax: 0.25
};

const SKILL_NODES = [
  { id: 'core', x: 1900, y: 1400, branchNum: 0, branch: 'Núcleo Central', ico: '⚡', title: 'Instinto del Buscavidas', desc: 'Aumenta tus márgenes de reventa con techo decreciente (+75% máx) sin encarecer trasteros.', maxLvl: 9999, baseCost: 220, costMult: 1.15, req: [], effectText: l => `x${getDiminishingMult(l, 0.75, 6).toFixed(2)} Margen (Tope x1.75)` },

  // RAMA 1 (NORTE • 12 NODOS): OJO CLÍNICO Y LINTERNA
  { id: 'insp_time', x: 1900, y: 1240, branchNum: 1, branch: '1 • Ojo Clínico y Linterna', ico: '⏱️', title: 'Ojo Clínico', desc: '+1.0s extra de batería base de inspección por nivel.', maxLvl: 12, baseCost: 240, costMult: 1.24, req: ['core'], effectText: l => `+${l}s Batería Base` },
  { id: 'insp_light', x: 1900, y: 1090, branchNum: 1, branch: '1 • Ojo Clínico y Linterna', ico: '🔦', title: 'Linterna Táctica', desc: 'Aumenta el radio de luz en el trastero (+15%/nv, Soft Cap 200%).', maxLvl: 10, baseCost: 340, costMult: 1.25, req: ['insp_time'], effectText: l => `+${l * 15}% Radio` },
  { id: 'focus_beam', x: 1740, y: 1140, branchNum: 1, branch: '1 • Ojo Clínico y Linterna', ico: '🔆', title: 'Haz Concentrado', desc: '+30% velocidad de escaneo con la linterna por nivel.', maxLvl: 6, baseCost: 300, costMult: 1.24, req: ['insp_time'], effectText: l => `+${l * 30}% Escaneo` },
  { id: 'battery_pack', x: 2060, y: 1140, branchNum: 1, branch: '1 • Ojo Clínico y Linterna', ico: '🔋', title: 'Batería de Litio XL', desc: 'Aumenta +2.5s la duración de tu batería de inspección.', maxLvl: 8, baseCost: 340, costMult: 1.25, req: ['insp_light'], effectText: l => `+${(l * 2.5).toFixed(1)}s Batería` },
  { id: 'cat_labels', x: 1740, y: 980, branchNum: 1, branch: '1 • Ojo Clínico y Linterna', ico: '🏷️', title: 'Etiquetas de Categoría', desc: 'Muestra nombre y color de categoría al iluminar.', maxLvl: 1, baseCost: 260, costMult: 1, req: ['insp_light'], effectText: l => l > 0 ? 'Categorías Visibles' : 'Solo Dibujo' },
  { id: 'price_tags', x: 2060, y: 980, branchNum: 1, branch: '1 • Ojo Clínico y Linterna', ico: '💲', title: 'Ojo de Tasador (5 Nv)', desc: 'Nv1: ±45%. Nv2-4: ±30%/±15%/±5%. Nv5: exacto al 98%.', maxLvl: 5, baseCost: 420, costMult: 1.28, req: ['insp_light'], effectText: l => l === 0 ? 'Sin precios' : (l >= 5 ? '98% Precisión' : `Margen ±${[0,45,30,15,5,2][l]}%`) },
  { id: 'anti_fake', x: 1740, y: 820, branchNum: 1, branch: '1 • Ojo Clínico y Linterna', ico: '🕵️', title: 'Detector de Réplicas', desc: 'Detección automática de réplicas al iluminar (+12%/nv, Soft Cap 75%).', maxLvl: 5, baseCost: 650, costMult: 1.28, req: ['price_tags'], effectText: l => `${Math.min(75, l * 12)}% Detección` },
  { id: 'uv_spectrum', x: 1580, y: 820, branchNum: 1, branch: '1 • Ojo Clínico y Linterna', ico: '🟣', title: 'Espectro UV Forense', desc: '+8%/nv auto-detección de réplicas (comparte Soft Cap 75%).', maxLvl: 4, baseCost: 1400, costMult: 1.28, req: ['anti_fake'], effectText: l => `+${l * 8}% UV (Cap 75%)` },
  { id: 'insp_xray', x: 1900, y: 820, branchNum: 1, branch: '1 • Ojo Clínico y Linterna', ico: '🩻', title: 'Gafas de Rayos X', desc: 'Nv1: Rareza real. Nv2: Valor estimado preciso en tiempo real.', maxLvl: 2, baseCost: 2600, costMult: 1.30, req: ['price_tags'], effectText: l => l === 0 ? 'Inactivo' : (l === 1 ? 'Ver Rareza' : 'Valor Exacto') },
  { id: 'thermal_pulse', x: 2060, y: 740, branchNum: 1, branch: '1 • Ojo Clínico y Linterna', ico: '🌡️', title: 'Pulso Térmico', desc: '+10%/nv radio de linterna adicional (Soft Cap 200%).', maxLvl: 5, baseCost: 3400, costMult: 1.26, req: ['insp_xray'], effectText: l => `+${l * 10}% Haz (Cap 200%)` },
  { id: 'det_jackpot', x: 1900, y: 650, branchNum: 1, branch: '1 • Ojo Clínico y Linterna', ico: '📡', title: 'Detector Jackpots y Cajas', desc: 'Aumenta Jackpots/Cajas Fuertes (tope 12%) y activa pulso radar.', maxLvl: 5, baseCost: 5200, costMult: 1.28, req: ['insp_xray'], effectText: l => `+${l * 2}% Jackpot & Radar` },
  { id: 'master_appraiser_eye', x: 1900, y: 490, branchNum: 1, branch: '1 • Ojo Clínico y Linterna', ico: '👁️‍🗨️', title: 'Vista de Maestro Tasador', desc: '+4%/nv margen permanente en lotes inspeccionados.', maxLvl: 10, baseCost: 14000, costMult: 1.24, req: ['det_jackpot'], effectText: l => `+${l * 4}% Valor Lote` },

  // RAMA 2 (ESTE • 12 NODOS): MERCADO Y LIQUIDACIÓN DIRECTA
  { id: 'neg_talk', x: 2100, y: 1400, branchNum: 2, branch: '2 • Mercado y Liquidación', ico: '💵', title: 'Liquidación Rápida', desc: '+3%/nv margen extra directo al cobrar lotes ganados.', maxLvl: 10, baseCost: 450, costMult: 1.24, req: ['core'], effectText: l => `+${l * 3}% Liquidación` },
  { id: 'neg_patience', x: 2270, y: 1400, branchNum: 2, branch: '2 • Mercado y Liquidación', ico: '⏳', title: 'Tasación Sin Prisas', desc: '+2%/nv bonus directo en piezas Impecables.', maxLvl: 8, baseCost: 1100, costMult: 1.25, req: ['neg_talk'], effectText: l => `+${l * 2}% Impecables` },
  { id: 'neg_authority', x: 2440, y: 1400, branchNum: 2, branch: '2 • Mercado y Liquidación', ico: '💼', title: 'Autoridad de Tasador', desc: '+4%/nv margen en subastas ganadas con beneficio neto.', maxLvl: 5, baseCost: 3800, costMult: 1.28, req: ['neg_patience'], effectText: l => `+${l * 4}% Margen Neto` },
  { id: 'haggle_ceiling', x: 2610, y: 1400, branchNum: 2, branch: '2 • Mercado y Liquidación', ico: '📈', title: 'Techo de Subasta', desc: '+3%/nv multiplicador de cobro directo (Soft Cap +24%).', maxLvl: 6, baseCost: 7500, costMult: 1.26, req: ['neg_authority'], effectText: l => `+${Math.min(24, l * 3)}% Tope Cobro` },
  { id: 'neg_pocket', x: 2780, y: 1400, branchNum: 2, branch: '2 • Mercado y Liquidación', ico: '👁️', title: 'Ojo de Comprador', desc: '+10% bonus fijo en Encargos VIP y lotes estrella.', maxLvl: 1, baseCost: 14000, costMult: 1, req: ['haggle_ceiling'], effectText: l => l > 0 ? '+10% Activo' : 'Bloqueado' },
  { id: 'cat_hub', x: 2220, y: 1230, branchNum: 2, branch: '2 • Mercado y Liquidación', ico: '📦', title: 'Conocimiento Mercado', desc: 'Aumenta margen de liquidación con techo decreciente (+45% máx).', maxLvl: 9999, baseCost: 380, costMult: 1.14, req: ['neg_talk'], effectText: l => `x${getDiminishingMult(l, 0.45, 5).toFixed(2)} Margen (Tope x1.45)` },
  { id: 'cat_tools', x: 2390, y: 1230, branchNum: 2, branch: '2 • Mercado y Liquidación', ico: '🛠️', title: 'Ferretería Pro', desc: '+10% por nivel al valor de Herramientas.', maxLvl: 9999, baseCost: 600, costMult: 1.13, req: ['cat_hub'], effectText: l => `x${formatNum(new BigNum(1.10, 0).pow(l))}` },
  { id: 'cat_toys', x: 2390, y: 1070, branchNum: 2, branch: '2 • Mercado y Liquidación', ico: '🕹️', title: 'Nostalgia Retro', desc: '+10% por nivel al valor de Juguetes Retro.', maxLvl: 9999, baseCost: 950, costMult: 1.13, req: ['cat_tools'], effectText: l => `x${formatNum(new BigNum(1.10, 0).pow(l))}` },
  { id: 'cat_elec', x: 2560, y: 1230, branchNum: 2, branch: '2 • Mercado y Liquidación', ico: '📱', title: 'Silicio Dorado', desc: '+11% por nivel al valor de Electrónica.', maxLvl: 9999, baseCost: 1600, costMult: 1.13, req: ['cat_tools'], effectText: l => `x${formatNum(new BigNum(1.11, 0).pow(l))}` },
  { id: 'cat_antiq', x: 2560, y: 1070, branchNum: 2, branch: '2 • Mercado y Liquidación', ico: '🏺', title: 'Historiador', desc: '+11% por nivel al valor de Antigüedades.', maxLvl: 9999, baseCost: 3200, costMult: 1.14, req: ['cat_toys'], effectText: l => `x${formatNum(new BigNum(1.11, 0).pow(l))}` },
  { id: 'cat_art', x: 2740, y: 1150, branchNum: 2, branch: '2 • Mercado y Liquidación', ico: '🖼️', title: 'Marchante de Arte', desc: '+12% por nivel al valor de Arte.', maxLvl: 9999, baseCost: 7500, costMult: 1.14, req: ['cat_elec'], effectText: l => `x${formatNum(new BigNum(1.12, 0).pow(l))}` },
  { id: 'cat_luxury', x: 2920, y: 1150, branchNum: 2, branch: '2 • Mercado y Liquidación', ico: '💎', title: 'Alta Joyería', desc: '+13% por nivel al valor de Lujo.', maxLvl: 9999, baseCost: 18000, costMult: 1.15, req: ['cat_art'], effectText: l => `x${formatNum(new BigNum(1.13, 0).pow(l))}` },

  // RAMA 3 (SUR-OESTE • 12 NODOS): TASACIÓN Y RELIQUIAS
  { id: 'shop_cap', x: 1740, y: 1580, branchNum: 3, branch: '3 • Tasación y Reliquias', ico: '💎', title: 'Sello de Autenticidad', desc: '+2%/nv bonus directo al liquidar lotes sin réplicas.', maxLvl: 25, baseCost: 1800, costMult: 1.24, req: ['core'], effectText: l => `+${l * 2}% Lotes Limpios` },
  { id: 'emp_rep_spd', x: 1600, y: 1730, branchNum: 3, branch: '3 • Tasación y Reliquias', ico: '⚡', title: 'Escaneo Exprés', desc: 'Acelera +12%/nv el escaneo con linterna en sala.', maxLvl: 12, baseCost: 3200, costMult: 1.24, req: ['shop_cap'], effectText: l => `+${l * 12}% Vel. Escaneo` },
  { id: 'repair_discount', x: 1760, y: 1740, branchNum: 3, branch: '3 • Tasación y Reliquias', ico: '🪙', title: 'Comisión Reducida', desc: 'Reduce penalización de piezas dañadas (-8%/nv, Soft Cap 50%).', maxLvl: 7, baseCost: 3600, costMult: 1.25, req: ['shop_cap'], effectText: l => `-${Math.min(50, l * 8)}% Desgaste` },
  { id: 'weld_zone', x: 1430, y: 1740, branchNum: 3, branch: '3 • Tasación y Reliquias', ico: '🎯', title: 'Pulso de Cerrajero', desc: '+0.10x multiplicador extra al abrir Cajas Fuertes.', maxLvl: 6, baseCost: 4600, costMult: 1.25, req: ['emp_rep_spd'], effectText: l => `+${(l * 0.10).toFixed(2)}x Cajas` },
  { id: 'sonic_bath', x: 1430, y: 1900, branchNum: 3, branch: '3 • Tasación y Reliquias', ico: '🫧', title: 'Limpieza Instantánea', desc: '+3%/nv valor en piezas Polvorientas y Dañadas.', maxLvl: 5, baseCost: 6200, costMult: 1.24, req: ['weld_zone'], effectText: l => `+${l * 3}% Estado` },
  { id: 'emp_rep_mult', x: 1600, y: 1900, branchNum: 3, branch: '3 • Tasación y Reliquias', ico: '🔧', title: 'Valoración Experta', desc: 'Bono permanente a liquidaciones directas (+4%/nv).', maxLvl: 9999, baseCost: 12000, costMult: 1.14, req: ['emp_rep_spd'], effectText: l => `+${l * 4}% Liquidado` },
  { id: 'parts_saver', x: 1760, y: 1900, branchNum: 3, branch: '3 • Tasación y Reliquias', ico: '🪛', title: 'Conservación Abisal', desc: '+4%/nv adicional en piezas Raras y Épicas.', maxLvl: 8, baseCost: 9200, costMult: 1.26, req: ['repair_discount'], effectText: l => `+${l * 4}% Raras/Épicas` },
  { id: 'workshop_crit', x: 1430, y: 2060, branchNum: 3, branch: '3 • Tasación y Reliquias', ico: '💥', title: 'Tasación Crítica', desc: 'Probabilidad de Crítico x1.5 al liquidar lotes (+4%/nv, Soft Cap 25%).', maxLvl: 7, baseCost: 15000, costMult: 1.26, req: ['sonic_bath'], effectText: l => `${Math.min(25, l * 4)}% Crítico Lote` },
  { id: 'uv_seal_scanner', x: 1600, y: 2060, branchNum: 3, branch: '3 • Tasación y Reliquias', ico: '🔬', title: 'Lupa de Precisión', desc: '+4%/nv detección de réplicas y +5% valor Reliquias.', maxLvl: 5, baseCost: 22000, costMult: 1.25, req: ['emp_rep_mult'], effectText: l => `+${l * 4}% UV & Reliquias` },
  { id: 'polish_varnish', x: 1760, y: 2060, branchNum: 3, branch: '3 • Tasación y Reliquias', ico: '✨', title: 'Brillo de Vitrina', desc: '+6%/nv efectividad de tus Reliquias equipadas.', maxLvl: 8, baseCost: 28000, costMult: 1.24, req: ['parts_saver'], effectText: l => `+${l * 6}% Reliquias` },
  { id: 'emp_app_mult', x: 1600, y: 2210, branchNum: 3, branch: '3 • Tasación y Reliquias', ico: '🔍', title: 'Certificado Imperial', desc: 'Bono extra permanente al liquidar lotes (+5%/nv).', maxLvl: 9999, baseCost: 45000, costMult: 1.15, req: ['uv_seal_scanner'], effectText: l => `+${l * 5}% Certificado` },
  { id: 'master_workbench', x: 1600, y: 2360, branchNum: 3, branch: '3 • Tasación y Reliquias', ico: '⚒️', title: 'Sello Legendario', desc: '+6%/nv valor final en todos los trasteros ganados.', maxLvl: 10, baseCost: 85000, costMult: 1.25, req: ['emp_app_mult'], effectText: l => `+${l * 6}% Maestría` },

  // RAMA 4 (OESTE • 12 NODOS): TÁCTICA DE SUBASTA
  { id: 'act_cd', x: 1690, y: 1400, branchNum: 4, branch: '4 • Táctica de Subasta', ico: '⚡', title: 'Reflejos Rápidos', desc: 'Abre habilidades activas y reduce cooldowns (-4%/nv).', maxLvl: 15, baseCost: 380, costMult: 1.24, req: ['core'], effectText: l => `-${Math.min(60, l * 4)}% CD` },
  { id: 'body_language', x: 1690, y: 1540, branchNum: 4, branch: '4 • Táctica de Subasta', ico: '👁️', title: 'Leer Lenguaje Corporal', desc: 'Revela la personalidad real de los rivales en sala.', maxLvl: 1, baseCost: 320, costMult: 1, req: ['act_cd'], effectText: l => l > 0 ? 'Visible' : 'Oculto (???)' },
  { id: 'mental_accounting', x: 1520, y: 1560, branchNum: 4, branch: '4 • Táctica de Subasta', ico: '🧮', title: 'Contabilidad Mental', desc: 'Muestra en sala el presupuesto cerrado restante de cada bot.', maxLvl: 1, baseCost: 480, costMult: 1, req: ['body_language'], effectText: l => l > 0 ? 'Presupuesto Bots Visible' : 'Presupuesto ???' },
  { id: 'skill_scanner', x: 1510, y: 1400, branchNum: 4, branch: '4 • Táctica de Subasta', ico: '📡', title: 'Desbloq: Escáner Térmico', desc: 'Perita e ilumina todos los objetos visibles de golpe.', maxLvl: 1, baseCost: 650, costMult: 1, req: ['act_cd'], effectText: l => l > 0 ? 'Desbloqueada' : 'Bloqueada' },
  { id: 'skill_sabotage', x: 1330, y: 1290, branchNum: 4, branch: '4 • Táctica de Subasta', ico: '❄️', title: 'Desbloq: Sabotaje', desc: 'Congela a los rivales durante 3 segundos.', maxLvl: 1, baseCost: 1400, costMult: 1, req: ['skill_scanner'], effectText: l => l > 0 ? 'Desbloqueada' : 'Bloqueada' },
  { id: 'skill_hype', x: 1330, y: 1510, branchNum: 4, branch: '4 • Táctica de Subasta', ico: '📈', title: 'Desbloq: Inflar Valor', desc: 'Multiplica el valor de un objeto detectado en sala.', maxLvl: 1, baseCost: 1000, costMult: 1, req: ['skill_scanner'], effectText: l => l > 0 ? 'Desbloqueada' : 'Bloqueada' },
  { id: 'act_hype', x: 1140, y: 1510, branchNum: 4, branch: '4 • Táctica de Subasta', ico: '🔥', title: 'Manipulación Viral', desc: 'Potencia el multiplicador de Inflar Valor (+1.1x/nv).', maxLvl: 9999, baseCost: 2200, costMult: 1.15, req: ['skill_hype'], effectText: l => `x${formatNum(new BigNum(2 + l * 1.1, 0))}` },
  { id: 'skill_kick', x: 1140, y: 1290, branchNum: 4, branch: '4 • Táctica de Subasta', ico: '🚨', title: 'Desbloq: Expulsar Rival', desc: 'Echa de la sala al rival con mayor presupuesto.', maxLvl: 1, baseCost: 2500, costMult: 1, req: ['skill_sabotage'], effectText: l => l > 0 ? 'Desbloqueada' : 'Bloqueada' },
  { id: 'act_snitch', x: 950, y: 1290, branchNum: 4, branch: '4 • Táctica de Subasta', ico: '⏱️', title: 'Chivatazo VIP', desc: '+0.5s extra a la duración de Sabotaje por nivel.', maxLvl: 10, baseCost: 3600, costMult: 1.26, req: ['skill_kick'], effectText: l => `+${(l * 0.5).toFixed(1)}s` },
  { id: 'intimidate_aura', x: 1140, y: 1140, branchNum: 4, branch: '4 • Táctica de Subasta', ico: '💥', title: 'Presión Psicológica', desc: '+4%/nv probabilidad de intimidar rivales con contraofertas.', maxLvl: 8, baseCost: 4200, costMult: 1.25, req: ['skill_kick'], effectText: l => `+${l * 4}% Intimidación` },
  { id: 'gavel_nerves', x: 950, y: 1450, branchNum: 4, branch: '4 • Táctica de Subasta', ico: '🔨', title: 'Nervios de Acero', desc: '+0.15s tiempo de martillo al ir ganando y +3%/nv intimidación.', maxLvl: 6, baseCost: 5800, costMult: 1.25, req: ['act_hype'], effectText: l => `+${(l * 0.15).toFixed(2)}s Martillo` },
  { id: 'boss_war_chest', x: 770, y: 1290, branchNum: 4, branch: '4 • Táctica de Subasta', ico: '⚔️', title: 'Fondo de Guerra vs Jefes', desc: '+3%/nv ventaja presupuestaria en Duelos 1v1 contra Jefes (Soft Cap 115%).', maxLvl: 5, baseCost: 9500, costMult: 1.30, req: ['act_snitch'], effectText: l => `${Math.min(115, 100 + l * 3)}% Caja vs Jefe` },

  // RAMA 5 (SUR-ESTE • 12 NODOS): PUERTOS, VIP Y LOGÍSTICA
  { id: 'emp_spd', x: 2070, y: 1580, branchNum: 5, branch: '5 • Puertos y Encargos VIP', ico: '⚙️', title: 'Gestión Ágil', desc: '+5%/nv velocidad de liquidación y bonos de contrato.', maxLvl: 25, baseCost: 5200, costMult: 1.24, req: ['core'], effectText: l => `+${l * 5}% Contratos` },
  { id: 'customs_pass', x: 2230, y: 1580, branchNum: 5, branch: '5 • Puertos y Encargos VIP', ico: '🛂', title: 'Licencia Aduanera', desc: '+3%/nv valor en lotes ganados de Aduana a Imperial.', maxLvl: 6, baseCost: 8500, costMult: 1.24, req: ['emp_spd'], effectText: l => `+${l * 3}% Alto Nivel` },
  { id: 'rent_slots', x: 2070, y: 1740, branchNum: 5, branch: '5 • Puertos y Encargos VIP', ico: '💎', title: 'Vitrina Real', desc: '+6%/nv efectividad de todas tus Reliquias.', maxLvl: 9999, baseCost: 35000, costMult: 1.15, req: ['emp_spd'], effectText: l => `+${l * 6}% Reliquias` },
  { id: 'vip_freq', x: 2250, y: 1740, branchNum: 5, branch: '5 • Puertos y Encargos VIP', ico: '🎩', title: 'Red de Magnates VIP', desc: 'Sube el multiplicador de Encargos VIP (+0.25x/nv).', maxLvl: 8, baseCost: 28000, costMult: 1.26, req: ['emp_spd'], effectText: l => `Encargo VIP x${(3 + l * 0.25).toFixed(2)}` },
  { id: 'vip_curator', x: 2070, y: 1900, branchNum: 5, branch: '5 • Puertos y Encargos VIP', ico: '🏛️', title: 'Comisario de Vitrina', desc: '+8%/nv cobro extra al liquidar o vender Reliquias.', maxLvl: 10, baseCost: 65000, costMult: 1.22, req: ['rent_slots'], effectText: l => `+${l * 8}% Reliquias` },
  { id: 'global_broker', x: 2420, y: 1740, branchNum: 5, branch: '5 • Puertos y Encargos VIP', ico: '🌐', title: 'Bróker de Red', desc: '+5%/nv valor en todos los Encargos VIP y lotes.', maxLvl: 10, baseCost: 72000, costMult: 1.22, req: ['vip_freq'], effectText: l => `+${l * 5}% Bróker` },
  { id: 'freight_insurance', x: 2420, y: 1580, branchNum: 5, branch: '5 • Puertos y Encargos VIP', ico: '🛡️', title: 'Seguro de Carga', desc: 'Recupera +15%/nv del valor residual de réplicas.', maxLvl: 5, baseCost: 48000, costMult: 1.25, req: ['customs_pass'], effectText: l => `+${l * 15}% Residual` },
  { id: 'dock_cranes', x: 2250, y: 1900, branchNum: 5, branch: '5 • Puertos y Encargos VIP', ico: '🏗️', title: 'Grúas Portuarias', desc: '+8%/nv valor de lotes en Puerto y Subasta Imperial.', maxLvl: 12, baseCost: 140000, costMult: 1.22, req: ['rent_slots'], effectText: l => `+${l * 8}% Puerto` },
  { id: 'ship_cap', x: 2250, y: 2060, branchNum: 5, branch: '5 • Puertos y Encargos VIP', ico: '🚢', title: 'Logística Portuaria', desc: 'Contenedores por Barco (2 → 100 contenedores).', maxLvl: 49, baseCost: 360000, costMult: 1.24, req: ['dock_cranes'], effectText: l => `${Math.min(100, 2 + l * 2)} Cont.` },
  { id: 'container_radar', x: 2430, y: 2060, branchNum: 5, branch: '5 • Puertos y Encargos VIP', ico: '🧭', title: 'Radar de Flota', desc: '+2%/nv probabilidad de Reliquia en lotes altos.', maxLvl: 5, baseCost: 620000, costMult: 1.26, req: ['ship_cap'], effectText: l => `+${l * 2}% Reliquias` },
  { id: 'ship_tier', x: 2250, y: 2220, branchNum: 5, branch: '5 • Puertos y Encargos VIP', ico: '⚓', title: 'Rutas Transoceánicas', desc: 'Escala valor de Barcos Cargueros (+15%/nv).', maxLvl: 9999, baseCost: 1.5e6, costMult: 1.15, req: ['ship_cap'], effectText: l => `x${formatNum(new BigNum(1.15, 0).pow(l))} Barcos` },
  { id: 'imperial_fleet', x: 2430, y: 2220, branchNum: 5, branch: '5 • Puertos y Encargos VIP', ico: '👑', title: 'Flota Imperial', desc: '+20%/nv margen global portuario para la Era Imperial.', maxLvl: 20, baseCost: 3.2e6, costMult: 1.20, req: ['ship_tier'], effectText: l => `+${l * 20}% Flota Imperial` },

  // 10 MEJORAS HÍBRIDAS (DESBLOQUEO DUAL: NIVEL >= 3 EN AMBAS RAMAS)
  { id: 'hyb_1_2', hybrid: true, dualBranches: [1, 2], reqBranchLvl: 3, x: 2150, y: 1020, branchNum: 0, branch: '✨ Híbrida (Rama 1 + Rama 2)', ico: '💠', title: 'Tasador Persuasivo', desc: 'HÍBRIDA (Nv≥3 en Ojo Clínico y Mercado): +5%/nv margen directo de lote.', maxLvl: 5, baseCost: 4800, costMult: 1.35, req: ['price_tags', 'cat_hub'], effectText: l => `+${l * 5}% Lote` },
  { id: 'hyb_1_3', hybrid: true, dualBranches: [1, 3], reqBranchLvl: 3, x: 1620, y: 1210, branchNum: 0, branch: '✨ Híbrida (Rama 1 + Rama 3)', ico: '⚗️', title: 'Cirugía de Reliquias', desc: 'HÍBRIDA (Nv≥3 en Ojo Clínico y Tasación): +6%/nv valor en piezas raras y reliquias.', maxLvl: 5, baseCost: 6200, costMult: 1.35, req: ['focus_beam', 'shop_cap'], effectText: l => `+${l * 6}% Reliquias Pro` },
  { id: 'hyb_1_4', hybrid: true, dualBranches: [1, 4], reqBranchLvl: 3, x: 1520, y: 1090, branchNum: 0, branch: '✨ Híbrida (Rama 1 + Rama 4)', ico: '🧿', title: 'Mirada Rayos Láser', desc: 'HÍBRIDA (Nv≥3 en Ojo Clínico y Táctica): +0.6s Escáner y +5%/nv detección réplicas (Soft Cap 75%).', maxLvl: 5, baseCost: 5400, costMult: 1.35, req: ['cat_labels', 'skill_sabotage'], effectText: l => `+${(l * 0.6).toFixed(1)}s Escáner & +${l * 5}% UV` },
  { id: 'hyb_1_5', hybrid: true, dualBranches: [1, 5], reqBranchLvl: 3, x: 2220, y: 1490, branchNum: 0, branch: '✨ Híbrida (Rama 1 + Rama 5)', ico: '🛰️', title: 'Inspector Aduanero', desc: 'HÍBRIDA (Nv≥3 en Ojo Clínico y Logística): +1.5% prob. Caja Fuerte (máx 12%) y +10%/nv valor en Puerto.', maxLvl: 5, baseCost: 14000, costMult: 1.35, req: ['battery_pack', 'customs_pass'], effectText: l => `+${(l * 1.5).toFixed(1)}% Caja & +${l * 10}% Puerto` },
  { id: 'hyb_2_3', hybrid: true, dualBranches: [2, 3], reqBranchLvl: 3, x: 1930, y: 1690, branchNum: 0, branch: '✨ Híbrida (Rama 2 + Rama 3)', ico: '📜', title: 'Sello de Calidad', desc: 'HÍBRIDA (Nv≥3 en Mercado y Tasación): +4%/nv liquidación limpia.', maxLvl: 5, baseCost: 8500, costMult: 1.35, req: ['neg_talk', 'repair_discount'], effectText: l => `+${l * 4}% Liquidación` },
  { id: 'hyb_2_4', hybrid: true, dualBranches: [2, 4], reqBranchLvl: 3, x: 1900, y: 1550, branchNum: 0, branch: '✨ Híbrida (Rama 2 + Rama 4)', ico: '🃏', title: 'Póker de Sala', desc: 'HÍBRIDA (Nv≥3 en Mercado y Táctica): +5%/nv intimidación en sala y +4%/nv margen venta.', maxLvl: 5, baseCost: 7200, costMult: 1.35, req: ['neg_talk', 'body_language'], effectText: l => `+${l * 5}% Intimid. & +${l * 4}% Margen` },
  { id: 'hyb_2_5', hybrid: true, dualBranches: [2, 5], reqBranchLvl: 3, x: 2420, y: 1500, branchNum: 0, branch: '✨ Híbrida (Rama 2 + Rama 5)', ico: '💼', title: 'Emporio VIP', desc: 'HÍBRIDA (Nv≥3 en Mercado y Logística): +0.20x Encargo VIP y +5%/nv valor global.', maxLvl: 5, baseCost: 24000, costMult: 1.35, req: ['neg_authority', 'customs_pass'], effectText: l => `+${(l * 0.20).toFixed(2)}x VIP & +${l * 5}% Global` },
  { id: 'hyb_3_4', hybrid: true, dualBranches: [3, 4], reqBranchLvl: 3, x: 1360, y: 1660, branchNum: 0, branch: '✨ Híbrida (Rama 3 + Rama 4)', ico: '⚡', title: 'Sabotaje Mecánico', desc: 'HÍBRIDA (Nv≥3 en Tasación y Táctica): +0.4s Sabotaje y +3%/nv Crítico de Lote.', maxLvl: 5, baseCost: 11000, costMult: 1.35, req: ['weld_zone', 'skill_hype'], effectText: l => `+${(l * 0.4).toFixed(1)}s Sab. & +${l * 3}% Crít.` },
  { id: 'hyb_3_5', hybrid: true, dualBranches: [3, 5], reqBranchLvl: 3, x: 1900, y: 1960, branchNum: 0, branch: '✨ Híbrida (Rama 3 + Rama 5)', ico: '🏗️', title: 'Astillero Privado', desc: 'HÍBRIDA (Nv≥3 en Tasación y Logística): +12%/nv valor en barcos portuarios.', maxLvl: 5, baseCost: 32000, costMult: 1.35, req: ['parts_saver', 'vip_curator'], effectText: l => `+${l * 12}% Barcos` },
  { id: 'hyb_4_5', hybrid: true, dualBranches: [4, 5], reqBranchLvl: 3, x: 1760, y: 1270, branchNum: 0, branch: '✨ Híbrida (Rama 4 + Rama 5)', ico: '🛡️', title: 'Flota de Choque', desc: 'HÍBRIDA (Nv≥3 en Táctica y Logística): +2%/nv caja extra vs Jefes (Soft Cap 115%) y -3%/nv cooldowns.', maxLvl: 5, baseCost: 19000, costMult: 1.35, req: ['act_cd', 'emp_spd'], effectText: l => `+${l * 2}% Caja Jefe & -${l * 3}% CD` }
];

/* ============================================================================
   4. ESTADO, LEGADO, RETENCIÓN Y MULTIPLICADORES
   ============================================================================ */
var G = null;

function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function createVipOrder() {
  const entry = ITEM_CATALOG[Math.floor(Math.random() * ITEM_CATALOG.length)];
  const cls = [{ name: 'Sr. Castellanos', avatar: '🎩' }, { name: 'Doña Valeria', avatar: '💎' }, { name: 'Vance', avatar: '🕶️' }, { name: 'Duquesa Sofía', avatar: '👑' }];
  const cl = cls[Math.floor(Math.random() * cls.length)];
  return { itemKey: entry.key, itemName: entry.name, cat: entry.cat, clientName: cl.name, clientAvatar: cl.avatar };
}

function createEmptyStageProgress() {
  return Array.from({ length: 10 }, () => ({ wins: 0, inspected: 0, profitWins: 0, earned: 0 }));
}

function mapAvatarSkin(skinId) {
  const m = { tactical: 'shadow', tycoon: 'gold', founder_pvp: 'neon' };
  return m[skinId] || skinId || 'classic';
}

function getFlashlightStyle(skinId) {
  const styles = {
    oxidada: { radiusMult: 1.0, uvReveal: false, tint: 'rgba(254, 240, 138, 0.12)', ring: 'rgba(250, 204, 21, 0.55)' },
    led:     { radiusMult: 1.12, uvReveal: false, tint: 'rgba(186, 230, 253, 0.16)', ring: 'rgba(186, 230, 253, 0.72)' },
    uv:      { radiusMult: 1.04, uvReveal: true,  tint: 'rgba(168, 85, 247, 0.18)', ring: 'rgba(192, 132, 252, 0.78)' },
    gold:    { radiusMult: 1.25, uvReveal: true,  tint: 'rgba(253, 224, 71, 0.18)', ring: 'rgba(250, 204, 21, 0.85)' }
  };
  return styles[skinId] || styles.oxidada;
}

function createDefaultState() {
  return {
    lang: 'es',
    hqName: 'Martillo Dorado',
    money: new BigNum(500, 0), totalEarnedRun: new BigNum(0, 0), totalEarnedAll: new BigNum(0, 0),
    diamonds: 0, skillPoints: 0,
    xp: 0, level: 1, auctionLevel: 1,
    prestigeCount: 0, legacyPoints: 0, legacyUpgrades: {}, skills: {},
    relics: [null, null, null, null], discoveredItems: [], claimedMissions: [], notifiedMissions: [],
    notifiedMilestones: [], notifiedSkills: [],
    vipOrder: createVipOrder(), vipRefreshCd: 0, winStreak: 0, bestStreak: 0,
    stats: {
      auctionsWon: 0, auctionsPlayed: 0, shipsWon: 0, safesOpened: 0, fakesCaught: 0,
      vipOrdersCompleted: 0, itemsInspected: 0, itemsScanned: 0, profitAuctions: 0, perfectLots: 0,
      totalNetProfit: 0, bestDeal: 0
    },
    activeCooldowns: { kick: 0, hype: 0, sabotage: 0, scanner: 0 },
    tutorialStep: 0, tutorialDismissed: false, seenTips: {}, seenPrologue: false,
    storyStep: 0,
    story: {
      chapter: 0,
      karma: 0,
      decisionsMade: {},
      cluesFound: [],
      bossesDefeated: [],
      seenIntros: {},
      stageProgress: createEmptyStageProgress(),
      endingId: null,
      freeMode: false
    },
    haggleTraining: { chapter: 0, level: 0, drillsWon: 0 },
    ownedSkins: { flashlight: ['oxidada'], avatar: ['classic'] },
    equippedSkins: { flashlight: 'oxidada', avatar: 'classic' },
    ownedThemes: ['hollow'],
    equippedTheme: 'hollow',
    pvpBetaOptIn: false,
    earlyAccessPermits: [],
    feverTimer: 0,
    dailyStreak: 0,
    lastDailyDate: '',
    hapticsEnabled: true,
    soundMuted: false,
    musicEnabled: true,
    musicVolume: 0.45,
    nextSaleCommissionPenalty: 0,
    lastAuctionHadSafe: false,
    auctionHistory: []
  };
}

function saveGame(silent = false) {
  try {
    localStorage.setItem('bid_empire_pixel_v4', JSON.stringify(G));
    if (!silent) showFloat(window.innerWidth / 2, 78, (G && G.lang === 'en') ? 'Game Saved!' : '¡Partida Guardada!', '#10b981');
  } catch (e) {}
}

function loadGame() {
  const raw = localStorage.getItem('bid_empire_pixel_v4');
  let autostart = false;
  try { autostart = new URLSearchParams(window.location.search).get('autostart') === '1'; } catch (e) {}
  if (!raw) {
    G = createDefaultState();
    if (autostart) { G.tutorialDismissed = true; G.tutorialStep = 4; G.seenPrologue = true; }
    return;
  }
  try {
    const d = JSON.parse(raw), def = createDefaultState();
    G = Object.assign(def, d);
    G.lang = d.lang === 'en' ? 'en' : 'es';
    G.hqName = typeof d.hqName === 'string' && d.hqName.trim() ? d.hqName.trim() : (G.lang === 'en' ? 'Golden Gavel' : 'Martillo Dorado');
    G.money = BigNum.fromJSON(d.money); G.totalEarnedRun = BigNum.fromJSON(d.totalEarnedRun); G.totalEarnedAll = BigNum.fromJSON(d.totalEarnedAll);
    if (typeof G.diamonds !== 'number') G.diamonds = 0;
    if (typeof G.skillPoints !== 'number') G.skillPoints = 0;
    if (!G.legacyUpgrades) G.legacyUpgrades = {};
    if (!Array.isArray(G.discoveredItems)) G.discoveredItems = [];
    if (!Array.isArray(G.claimedMissions)) G.claimedMissions = [];
    if (!Array.isArray(G.notifiedMissions)) G.notifiedMissions = [...G.claimedMissions];
    if (!Array.isArray(G.notifiedMilestones)) G.notifiedMilestones = [];
    if (!Array.isArray(G.notifiedSkills)) G.notifiedSkills = [];
    if (!G.seenTips) G.seenTips = {};
    if (!G.vipOrder) G.vipOrder = createVipOrder();
    G.stats = Object.assign({}, def.stats, d.stats || {});
    if (typeof G.storyStep !== 'number') G.storyStep = 0;
    G.story = Object.assign(def.story, d.story || {});
    if (!Array.isArray(G.story.cluesFound)) G.story.cluesFound = [];
    if (!Array.isArray(G.story.bossesDefeated)) G.story.bossesDefeated = [];
    G.story.bossesDefeated = Array.from(new Set(G.story.bossesDefeated.map(migrateBossIdClient)));
    if (!G.story.decisionsMade) G.story.decisionsMade = {};
    if (!G.story.seenIntros) G.story.seenIntros = {};
    const emptySp = createEmptyStageProgress();
    if (!Array.isArray(G.story.stageProgress)) G.story.stageProgress = emptySp;
    else {
      G.story.stageProgress = emptySp.map((base, idx) => Object.assign({}, base, G.story.stageProgress[idx] || {}));
    }
    G.storyStep = G.story.chapter;
    if (!G.haggleTraining || typeof G.haggleTraining !== 'object') {
      G.haggleTraining = { chapter: G.story.chapter || 0, level: 0, drillsWon: 0 };
    } else {
      G.haggleTraining = {
        chapter: Number(G.haggleTraining.chapter) || 0,
        level: Math.max(0, Math.min(5, Number(G.haggleTraining.level) || 0)),
        drillsWon: Math.max(0, Number(G.haggleTraining.drillsWon) || 0)
      };
    }
    G.ownedSkins = { flashlight: ['oxidada'], avatar: ['classic'] };
    G.equippedSkins = { flashlight: 'oxidada', avatar: 'classic' };
    G.ownedThemes = ['hollow'];
    G.equippedTheme = 'hollow';
    if (!Array.isArray(G.earlyAccessPermits)) G.earlyAccessPermits = [];
    if (typeof G.pvpBetaOptIn !== 'boolean') G.pvpBetaOptIn = false;
    if (typeof G.feverTimer !== 'number') G.feverTimer = 0;
    if (typeof G.dailyStreak !== 'number') G.dailyStreak = 0;
    if (typeof G.lastDailyDate !== 'string') G.lastDailyDate = '';
    if (typeof G.hapticsEnabled !== 'boolean') G.hapticsEnabled = true;
    if (typeof G.soundMuted !== 'boolean') G.soundMuted = false;
    if (typeof G.musicEnabled !== 'boolean') G.musicEnabled = true;
    if (typeof G.musicVolume !== 'number' || isNaN(G.musicVolume)) G.musicVolume = 0.45;
    AudioFX.muted = G.soundMuted;
    MusicManager.enabled = G.musicEnabled;
    MusicManager.setVolume(G.musicVolume);
    syncMuteButtonIcon();
    G.nextSaleCommissionPenalty = 0;
    if (typeof G.lastAuctionHadSafe !== 'boolean') G.lastAuctionHadSafe = false;
    if (!Array.isArray(G.auctionHistory)) G.auctionHistory = [];
    G.auctionHistory = G.auctionHistory.slice(0, 25);
    if (typeof G.stats.totalNetProfit !== 'number') {
      G.stats.totalNetProfit = G.auctionHistory.reduce((acc, h) => acc + (h && h.won ? BigNum.fromJSON(h.netBalance).toNumber() : 0), 0);
    }
    if (typeof G.stats.bestDeal !== 'number') {
      G.stats.bestDeal = G.auctionHistory.reduce((mx, h) => h && h.won ? Math.max(mx, BigNum.fromJSON(h.netBalance).toNumber()) : mx, 0);
    }
    if (typeof G.seenPrologue !== 'boolean') {
      G.seenPrologue = Boolean((d.stats && d.stats.auctionsPlayed > 0) || (d.story && (d.story.chapter || 0) > 0));
    }
    if (autostart) { G.tutorialDismissed = true; G.seenPrologue = true; }
    if (Array.isArray(d.inventory) && d.inventory.length > 0) {
      let legacyLiq = new BigNum(0, 0);
      d.inventory.forEach(it => {
        legacyLiq = legacyLiq.add(BigNum.fromJSON(it && it.baseValue ? it.baseValue : 0));
      });
      if (legacyLiq.gt(0)) G.money = G.money.add(legacyLiq.floor());
    }
    delete G.inventory;
    delete G.zones;
    delete G.shopUnlocked;
    delete G.reputation;
    delete G.suspicion;
  } catch (e) { G = createDefaultState(); }
}

function getCurrentEra() { return ERAS[G.prestigeCount % ERAS.length]; }
function getEraCanvasId() { return `era${((G ? G.prestigeCount : 0) % ERAS.length) + 1}`; }
function applyVisualTheme() {
  if (typeof window !== 'undefined') window.ACTIVE_VISUAL_THEME = 'hollow';
  if (typeof document !== 'undefined' && document.body) document.body.dataset.theme = 'empire';
  if (typeof ctx !== 'undefined' && ctx && typeof setVectorMode === 'function') setVectorMode(ctx);
  if (typeof darkCtx !== 'undefined' && darkCtx && typeof setVectorMode === 'function') setVectorMode(darkCtx);
  if (currentTab === 'hq' && typeof document !== 'undefined') {
    const rcv = document.getElementById('hq-room-canvas');
    if (rcv && typeof drawHqRoomScene === 'function') {
      drawHqRoomScene(rcv, { time: performance.now() / 1000, eraId: getEraCanvasId(), relics: G ? G.relics : [], shelfLabel: t('hqShelfLabel') });
    }
  } else if (AUC && AUC.active && typeof drawWarehouseCanvas === 'function') {
    drawWarehouseCanvas();
  }
}
function applyEraTheme() {
  const e = getCurrentEra(), r = document.documentElement.style;
  r.setProperty('--era-glow-1', e.glow1); r.setProperty('--era-glow-2', e.glow2); r.setProperty('--era-accent', e.accent);
  applyVisualTheme();
}
function getKarmaAlignment() {
  const k = Math.max(-100, Math.min(100, Math.round((G && G.story ? G.story.karma : 0) || 0)));
  const pct = Math.round(((k + 100) / 200) * 100);
  if (k >= 15) return { id: 'legal', label: 'Legal', icon: '⚖️', k, pct };
  if (k <= -15) return { id: 'street', label: 'Callejero', icon: '🕶️', k, pct };
  return { id: 'neutral', label: 'Neutral', icon: '⚖️', k, pct };
}
function getKarmaValueMult() {
  const k = (G && G.story ? G.story.karma : 0) || 0;
  return k > 0 ? 1 + Math.min(0.20, (k / 100) * 0.20) : 1;
}
function getKarmaBlackMarketDiscount() {
  const k = (G && G.story ? G.story.karma : 0) || 0;
  return k < 0 ? Math.min(0.22, (Math.abs(k) / 100) * 0.22) : 0;
}
function getEraNumber() {
  return (G && typeof G.prestigeCount === 'number' ? G.prestigeCount : 0) + 1;
}
function getEraDifficultyFactor(eraNum = getEraNumber()) {
  const e = Math.max(1, Math.floor(eraNum || 1));
  return Math.pow(Math.pow(10, e - 1), 1.5);
}
function getLocEconomy(locId) {
  const idx = Math.max(0, Math.min(TEN_LOC_BASE.length - 1, Number(locId) || 0));
  const base = TEN_LOC_BASE[idx];
  const factor = getEraDifficultyFactor();
  return {
    ...base,
    factor,
    C: Math.round(base.C * factor),
    P: Math.round(base.P * factor),
    B: Math.round(base.B * factor)
  };
}
function getActiveCn() {
  const chIdx = G && G.story ? Math.min(9, Math.max(0, G.story.chapter || 0)) : 0;
  return getLocEconomy(chIdx).C;
}
function getBailoutSpec() {
  const C = getActiveCn();
  const threshold = Math.round(C * 0.30);
  const reward = Math.round(C * 0.40);
  const trileroReward = Math.round(C * 0.60);
  return { C, threshold, reward, trileroReward, commissionPenalty: 0.30 };
}
function getSkillLvl(id) { return G.skills[id] || 0; }
function getLegacyLvl(id) { return G.legacyUpgrades[id] || 0; }
function getSkillCost(n, l = getSkillLvl(n.id)) { return new BigNum(n.baseCost, 0).mul(new BigNum(n.costMult, 0).pow(l)).floor(); }
function getSkillSpCostFromCostBN(costBN) {
  if (!costBN) return 1;
  const num = typeof costBN.toNumber === 'function' ? costBN.toNumber() : Number(costBN);
  if (!Number.isFinite(num)) {
    const exp = Number(costBN.exp || 0);
    return 9 + Math.max(1, exp - 5) * 3;
  }
  if (num < 1000) return 1;
  if (num < 4000) return 2;
  if (num < 15000) return 3;
  if (num < 50000) return 4;
  if (num < 200000) return 6;
  if (num < 1000000) return 9;
  const extraTiers = Math.max(1, Math.floor(Math.log10(num / 1e5)));
  return 9 + extraTiers * 3;
}
function getSkillSpCost(n, l = getSkillLvl(n.id)) { return getSkillSpCostFromCostBN(getSkillCost(n, l)); }
function getLegacyCost(up, l = getLegacyLvl(up.id)) { return Math.floor(up.baseCost * Math.pow(up.costMult, l)); }
function getRelicEffectivenessMult() {
  return 1 + getSkillLvl('polish_varnish') * 0.06 + getSkillLvl('rent_slots') * 0.06 + getLegacyLvl('leg_shop_disc') * 0.10;
}
function getVipOrderMultiplier() {
  const relEff = getRelicEffectivenessMult();
  let relVip = 0;
  if (G && Array.isArray(G.relics)) {
    G.relics.forEach(r => { if (r && r.type === 'vip_order') relVip += r.val * relEff; });
  }
  return 3 + getSkillLvl('vip_freq') * 0.25 + getSkillLvl('hyb_2_5') * 0.20 + getLegacyLvl('leg_talk') * 0.15 + getSkillLvl('global_broker') * 0.05 + (getSkillLvl('neg_pocket') > 0 ? 0.10 : 0) + relVip;
}
function getPrestigeMult() { return 1 + getLegacyLvl('leg_mult') * 0.25; }
function getDiminishingMult(level, maxBonus, halfPoint) {
  const lv = Math.max(0, Number(level) || 0);
  if (lv <= 0 || maxBonus <= 0) return 1;
  return 1 + maxBonus * (lv / (lv + Math.max(1, halfPoint)));
}
function getAlbumMult() {
  const d = Math.max(0, Math.min(112, G.discoveredItems.length));
  return d <= 0 ? 1 : (1 + 0.75 * Math.pow(d / 112, 0.72));
}
function getStreakMult() {
  const s = Math.max(0, G.winStreak || 0);
  return s <= 0 ? 1 : (1 + 0.45 * (s / (s + 4)));
}
function getFeverMult() { return G.feverTimer > 0 ? 1.35 : 1; }

// Desacoplado: las mejoras del árbol, álbum y rachas usan curvas con techo decreciente
function getSoftCappedStats() {
  const rawFake = getSkillLvl('anti_fake') * 0.12 + getSkillLvl('uv_spectrum') * 0.08 + getSkillLvl('hyb_1_4') * 0.05 + getSkillLvl('uv_seal_scanner') * 0.04;
  const rawDisc = getSkillLvl('repair_discount') * 0.08;
  const rawHaggle = 1.35 + getSkillLvl('haggle_ceiling') * 0.06 + getSkillLvl('hyb_2_3') * 0.06;
  const rawFlash = 1 + getSkillLvl('insp_light') * 0.15 + getSkillLvl('thermal_pulse') * 0.10 + getLegacyLvl('leg_light') * 0.20;
  const rawBoss = 1 + getSkillLvl('boss_war_chest') * 0.03 + getSkillLvl('hyb_4_5') * 0.02;
  const rawCrit = getSkillLvl('workshop_crit') * 0.04 + getSkillLvl('hyb_3_4') * 0.03;
  return {
    autoFakeDetect: Math.max(0, Math.min(SKILL_SOFT_CAPS.autoFakeDetectMax, rawFake)),
    repairDiscount: Math.max(0, Math.min(SKILL_SOFT_CAPS.repairDiscountMax, rawDisc)),
    haggleMult: Math.max(1, Math.min(SKILL_SOFT_CAPS.haggleMax, rawHaggle)),
    flashlightMult: Math.max(1, Math.min(SKILL_SOFT_CAPS.flashlightMax, rawFlash)),
    bossBudgetAdvantage: Math.max(1, Math.min(SKILL_SOFT_CAPS.bossBudgetAdvantageMax, rawBoss)),
    workshopCrit: Math.max(0, Math.min(SKILL_SOFT_CAPS.workshopCritMax, rawCrit))
  };
}
function getSaleMarginMult() {
  const coreM = getDiminishingMult(getSkillLvl('core'), 0.75, 6);
  const hubM = getDiminishingMult(getSkillLvl('cat_hub'), 0.45, 5);
  let m = new BigNum(coreM, 0).mul(hubM).mul(getPrestigeMult()).mul(getAlbumMult()).mul(getFeverMult()).mul(getKarmaValueMult());
  const directBonus = 1
    + getSkillLvl('neg_talk') * 0.03
    + getSkillLvl('neg_authority') * 0.04
    + Math.min(0.24, getSkillLvl('haggle_ceiling') * 0.03)
    + getSkillLvl('emp_rep_mult') * 0.04
    + getSkillLvl('emp_app_mult') * 0.05
    + getSkillLvl('master_workbench') * 0.06
    + getSkillLvl('master_appraiser_eye') * 0.04
    + getSkillLvl('hyb_1_2') * 0.05
    + getSkillLvl('hyb_2_3') * 0.04
    + getSkillLvl('hyb_2_4') * 0.04
    + getSkillLvl('hyb_2_5') * 0.05;
  m = m.mul(directBonus);
  const relEff = getRelicEffectivenessMult();
  let rg = 0; G.relics.forEach(r => { if (r && r.type === 'global') rg += r.val * relEff; });
  return m.mul(1 + rg);
}
function getGlobalMult() { return getSaleMarginMult(); }
function getCategoryMult(catId) {
  const map = { tools: 'cat_tools', toys: 'cat_toys', electronics: 'cat_elec', antiques: 'cat_antiq', art: 'cat_art', luxury: 'cat_luxury' };
  const rates = { tools: 1.10, toys: 1.10, electronics: 1.11, antiques: 1.11, art: 1.12, luxury: 1.13 };
  let m = new BigNum(rates[catId], 0).pow(getSkillLvl(map[catId]));
  const relEff = getRelicEffectivenessMult();
  G.relics.forEach(r => { if (r && r.type === 'cat_' + catId) m = m.mul(1 + r.val * relEff); });
  return m;
}
function isPortUnlocked() { return (G && G.story ? (G.story.chapter || 0) : 0) >= 7; }
function getShipContainerCount() { return Math.min(100, 2 + getSkillLvl('ship_cap') * 2); }
function getShipValueMult() { return new BigNum(1.15, 0).pow(getSkillLvl('ship_tier')).mul(1 + getSkillLvl('dock_cranes') * 0.08 + getSkillLvl('hyb_1_5') * 0.10 + getSkillLvl('imperial_fleet') * 0.20 + getSkillLvl('hyb_3_5') * 0.14); }
function getMinEntryCost() { return new BigNum(Math.round(getActiveCn() * 0.28), 0).floor(); }

function getHqAdCashBonus() {
  return new BigNum(Math.max(250, Math.round(getActiveCn() * 0.65)), 0).mul(getPrestigeMult()).floor();
}

function needsBailout() {
  const spec = getBailoutSpec();
  const activeBailout = G.money.lt(spec.threshold);
  if (activeBailout && G.seenTips && !G.seenTips.low_cash_300 && !isTutorialPaused()) {
    const isEn = G && G.lang === 'en';
    const rescueAmt = formatMoney(getHqAdCashBonus());
    triggerDynamicTip(
      'low_cash_300',
      isEn ? `📺 LOW CASH (< ${formatMoney(spec.threshold)})` : `📺 SALDO BAJO (< ${formatMoney(spec.threshold)})`,
      isEn
        ? `Your funds dropped below <strong>30% of this stage (${formatMoney(spec.threshold)})</strong>. Watch the <strong>Ad</strong> at HQ to receive <strong>+${rescueAmt}</strong> immediately.`
        : `Tus fondos bajaron del <strong>30% de la etapa (${formatMoney(spec.threshold)})</strong>. Mira el <strong>Anuncio</strong> en el HQ para recibir <strong>+${rescueAmt}</strong> al instante.`
    );
  }
  return activeBailout;
}

function openOutOfCashAdModal(neededBN = null, onSuccess = null) {
  const bonus = getHqAdCashBonus();
  const needTxt = formatMoney(neededBN || getMinEntryCost());
  const amtTxt = formatMoney(bonus);
  AudioFX.play('click'); Haptics.tap();
  openModal(`
    <div id="out-of-cash-modal" style="text-align:center;">
      <div style="font-size:40px;margin-bottom:4px;">📺</div>
      <h2 style="margin:0 0 6px;color:var(--gold);">${t('outOfCashTitle')}</h2>
      <p class="muted" style="margin:0 0 14px;">${t('outOfCashDesc', { need: needTxt, amt: amtTxt })}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn btn-gold flex-1" id="btn-rescue-watch-ad">${t('outOfCashBtn', { amt: amtTxt })}</button>
        <button class="btn flex-1" onclick="closeModal()">${t('outOfCashCancel')}</button>
      </div>
    </div>
  `);
  const btn = document.getElementById('btn-rescue-watch-ad');
  if (btn) {
    btn.onclick = () => {
      AdManager.watch('rescue_ad', () => {
        addMoney(bonus, false, true);
        spawnMoneyRain(36);
        showFloat(window.innerWidth / 2, 115, `📺 +${formatMoney(bonus)}!`, '#10d88b');
        saveGame(true);
        renderHQ();
        if (currentTab === 'auctions' && !AUC.active) renderLocations();
        updateUI();
        if (typeof onSuccess === 'function' && G.money.gte(neededBN || 0)) {
          onSuccess();
        }
      });
    };
  }
}

function getStageMissions(chIdx) {
  const idx = Math.max(0, Math.min(9, Number(chIdx) || 0));
  const locName = getLocDisplayName(idx);
  const econ = getLocEconomy(idx);
  const sp = (G && G.story && G.story.stageProgress && G.story.stageProgress[idx])
    ? G.story.stageProgress[idx]
    : { wins: 0, inspected: 0, profitWins: 0, earned: 0 };
  const targetEarned = Math.round(econ.C * 5.0);
  const isEn = G && G.lang === 'en';
  return [
    { id: 'wins', title: isEn ? `Win 4 lots in ${locName}` : `Gana 4 lotes en ${locName}`, cur: Math.min(4, sp.wins || 0), target: 4, done: (sp.wins || 0) >= 4 },
    { id: 'insp', title: isEn ? `Inspect 16 items in ${locName}` : `Inspecciona 16 bultos en ${locName}`, cur: Math.min(16, sp.inspected || 0), target: 16, done: (sp.inspected || 0) >= 16 },
    { id: 'prof', title: isEn ? `3 profitable wins in ${locName}` : `3 compras rentables en ${locName}`, cur: Math.min(3, sp.profitWins || 0), target: 3, done: (sp.profitWins || 0) >= 3 },
    { id: 'earn', title: isEn ? `Earn ${formatMoney(targetEarned)} in stage` : `Genera ${formatMoney(targetEarned)} en etapa`, cur: Math.min(targetEarned, Math.round(sp.earned || 0)), target: targetEarned, done: (sp.earned || 0) >= targetEarned }
  ];
}

function getBossChallengeGate(chIdx = (G && G.story ? G.story.chapter : 0)) {
  const idx = Math.max(0, Math.min(9, Number(chIdx) || 0));
  const econ = getLocEconomy(idx);
  const missions = getStageMissions(idx);
  const missionsCompleted = missions.filter(m => m.done).length;
  const missionsOk = missionsCompleted >= 4;
  const requiredBudget = econ.B;
  const budgetOk = G ? G.money.gte(requiredBudget) : false;
  const currentCh = G && G.story ? (G.story.chapter || 0) : 0;
  const alreadyDefeated = idx < currentCh;
  const isCurrentChapter = idx === currentCh && currentCh < STORY_DATA.length;
  const canChallenge = isCurrentChapter && missionsOk && budgetOk;
  return {
    chIdx: idx,
    econ,
    missions,
    missionsCompleted,
    missionsTotal: 4,
    missionsOk,
    requiredBudget,
    budgetOk,
    alreadyDefeated,
    isCurrentChapter,
    canChallenge
  };
}

function recordStageAuctionProgress({ locId, won, inspectedCount, profitPos, earnedVal }) {
  if (!G || !G.story || !Array.isArray(G.story.stageProgress)) return;
  const idx = Math.max(0, Math.min(9, Number(locId) || 0));
  const sp = G.story.stageProgress[idx];
  if (!sp) return;
  if (inspectedCount > 0) sp.inspected = (sp.inspected || 0) + inspectedCount;
  if (won) {
    sp.wins = (sp.wins || 0) + 1;
    if (profitPos) sp.profitWins = (sp.profitWins || 0) + 1;
    if (earnedVal > 0) sp.earned = (sp.earned || 0) + earnedVal;
  }
}

function maybeTriggerStageIntroMarcos(chIdx) {
  if (!G || !G.story || chIdx < 0 || chIdx >= STORY_DATA.length) return;
  if (!G.story.seenIntros) G.story.seenIntros = {};
  const key = `ch_${chIdx}_era_${G.prestigeCount}`;
  if (G.story.seenIntros[key]) return;
  const ch = STORY_DATA[chIdx];
  if (!ch) return;
  G.story.seenIntros[key] = true;
  const econ = getLocEconomy(chIdx);
  const msg = chIdx === 0
    ? ch.marcosIntro
    : `¡Desbloqueaste <strong>${econ.name} (Cap. ${ch.num}/10)</strong>! Trasteros de <strong>${formatMoney(econ.C)}</strong>. Completa las <strong>4 misiones</strong> y junta <strong>${formatMoney(econ.B)}</strong> para retar a <strong>${ch.bossName}</strong> (${econ.rounds} rondas).`;
  triggerDynamicTip(`intro_${key}`, `🧢 MARCOS • CAP. ${ch.num}/10`, msg);
}

// OBJETIVO RÁPIDO SIEMPRE VISIBLE (MICRO-MECÁNICA DE RETENCIÓN #2)
function getQuickObjective() {
  const en = G.lang === 'en';
  const nextM = (typeof getActiveThreeMissions === 'function' ? getActiveThreeMissions()[0] : null) || MISSIONS_DEF.find(m => !G.claimedMissions.includes(m.id));
  if (nextM) {
    const [cur, max] = nextM.prog();
    const cashVal = typeof nextM.getCash === 'function' ? nextM.getCash() : (nextM.cash || 0);
    return {
      title: `${nextM.title}: ${nextM.desc} (${Math.min(cur, max)}/${max})`,
      pct: Math.min(100, (cur / Math.max(1, max)) * 100),
      ready: nextM.check(),
      btnTxt: `${en ? 'Claim' : 'Reclamar'} ${formatMoney(new BigNum(cashVal, 0).mul(getPrestigeMult()))}`,
      action: () => claimMission(nextM.id)
    };
  }
  const pb = getPrestigeBreakdown();
  if (pb.storyLocked) {
    const curCh = G && G.story ? (G.story.chapter || 0) : 0;
    const gate = getBossChallengeGate(Math.min(9, curCh));
    return {
      title: en
        ? `Ch. ${Math.min(10, curCh + 1)}/10 (${gate.econ.name}): ${gate.missionsCompleted}/4 missions • Cash ${formatMoney(G.money)}/${formatMoney(gate.requiredBudget)}`
        : `Cap. ${Math.min(10, curCh + 1)}/10 (${gate.econ.name}): ${gate.missionsCompleted}/4 misiones • Caja ${formatMoney(G.money)}/${formatMoney(gate.requiredBudget)}`,
      pct: Math.min(99, Math.round((curCh / 10) * 100)),
      ready: gate.canChallenge,
      btnTxt: gate.canChallenge ? (en ? '⚔️ Challenge Boss' : '⚔️ Retar Jefe') : (en ? 'Story Journal' : 'Tablón Historia'),
      action: () => gate.canChallenge ? startBossDuel(gate.chIdx) : openStoryBoardModal()
    };
  }
  return {
    title: en
      ? `Era ${getEraNumber()} Goal: Reach ${formatMoney(pb.thresh)} earned`
      : `Objetivo Era ${getEraNumber()}: Alcanza ${formatMoney(pb.thresh)} ganados`,
    pct: pb.ready ? 100 : Math.min(99, (G.totalEarnedRun.toNumber() / pb.thresh.toNumber()) * 100),
    ready: pb.ready,
    btnTxt: `${en ? 'Prestige' : 'Prestigiar'} (+${pb.total} PP)`,
    action: () => openPrestigeModal()
  };
}

// CÁLCULO DE PUNTOS DE PRESTIGIO (PP) POR RAÍZ CÚBICA + BLOQUEO CAP. 10
function getPrestigeThreshold() {
  return new BigNum(4500000, 0).mul(getEraDifficultyFactor());
}
function getPrestigeBreakdown() {
  const thresh = getPrestigeThreshold();
  const storyLocked = !G.story || (G.story.chapter || 0) < 10;
  const ready = !storyLocked && G.totalEarnedRun.gte(thresh);
  const ppCash = ready ? Math.floor(Math.cbrt(Math.max(0, G.totalEarnedRun.toNumber()) / 500000)) : 0;
  const ppAuctions = ready ? (Math.floor(G.stats.auctionsWon / 2) + G.bestStreak) : 0;
  const ppSecrets = ready ? (G.stats.safesOpened * 3 + Math.floor(G.discoveredItems.length / 4)) : 0;
  const total = ready ? Math.max(1, ppCash + ppAuctions + ppSecrets) : 0;
  return { ready, storyLocked, thresh, ppCash, ppAuctions, ppSecrets, total };
}

let lastMoneyPulse = 0;
function triggerMoneyPulse() {
  const now = performance.now(); if (now - lastMoneyPulse < 240) return; lastMoneyPulse = now;
  const b = document.getElementById('ui-money-box'); if (b) { b.classList.add('money-pop'); setTimeout(() => b.classList.remove('money-pop'), 240); }
}
function addMoney(bn, fromSale = true, pulse = true) {
  const amt = bn instanceof BigNum ? bn.clone() : new BigNum(bn, 0);
  G.money = G.money.add(amt);
  if (pulse && amt.gt(0)) triggerMoneyPulse();
  if (fromSale && amt.gt(0)) {
    G.totalEarnedRun = G.totalEarnedRun.add(amt); G.totalEarnedAll = G.totalEarnedAll.add(amt);
  }
  checkAuctionLevelUnlocks();
  return amt;
}
function getXpRequiredForLevel(lvl) {
  return Math.floor(300 * Math.pow(1.52, Math.max(0, (lvl || 1) - 1)));
}
function addXP(amt) {
  G.xp += Math.max(0, Math.round(amt || 0));
  let req = getXpRequiredForLevel(G.level), lvl = false;
  while (G.xp >= req) { G.xp -= req; G.level++; req = getXpRequiredForLevel(G.level); lvl = true; }
  if (lvl) {
    AudioFX.play('levelup'); Haptics.win(); showFloat(window.innerWidth / 2, 100, t('lvlUpToast', { lvl: G.level }), '#facc15'); spawnMoneyRain(40);
    checkAuctionLevelUnlocks();
    triggerDynamicTip(`lvl_${G.level}`, t('lvlUpTag', { lvl: G.level }), t('lvlUpTip', { lvl: G.level }));
  }
}
function checkAuctionLevelUnlocks() {
  const ch = G && G.story ? (G.story.chapter || 0) : 0;
  G.auctionLevel = Math.min(10, Math.max(1, ch + 1));
}

/* ============================================================================
   5. TUTORIAL DE MARCOS ESTILO RPG (#marcos-rpg-overlay) + GUÍA VISUAL
   ============================================================================ */
let dynamicTip = null;
let activeDecision = null;
const MARCOS_STEPS = [
  { tag: 'PASO 1 / 4 • LLAVES Y MODO HISTORIA', tagEn: 'STEP 1 / 4 • KEYS & STORY MODE',
    spotlight: '#btn-hq-go-auctions', btn: '¡TOMAR LLAVES! 🔑', btnEn: 'TAKE KEYS! 🔑',
    text: '¡Despierta! Toma las <strong>llaves de la furgoneta</strong> y estos <strong>$500</strong>. Tienes tu checklist arriba y vuestra habitación en <strong>CASA</strong> (tablón, nevera, estante, cajas y mi puerta). ¡Pulsa <strong>SUBASTAS</strong> para empezar!',
    textEn: 'Wake up! Take the <strong>van keys</strong> and these <strong>$500</strong>. Your checklist is above and your cozy room is in <strong>HOME</strong> (board, fridge, shelf, boxes & my door). Click <strong>AUCTIONS</strong> to begin!',
    action: () => { switchTab('auctions'); G.tutorialStep = 1; renderMarcos(); } },
  { tag: 'PASO 2 / 4 • ELIGE TRASERO', tagEn: 'STEP 2 / 4 • CHOOSE UNIT',
    spotlight: '#locations-grid .loc-card:first-child .btn-loc-go', btn: '¡VAMOS! 👉', btnEn: 'LET\'S GO! 👉',
    text: 'Entra en <strong>Garajes</strong> (~$500 de valor medio). <br>Supera sus 4 misiones y vence a <strong>Don Anselmo</strong> para abrir el siguiente capítulo en el Pase de Historia.',
    textEn: 'Enter <strong>Neighborhood Garages</strong> (~$500 avg value).<br>Clear its 4 missions and defeat <strong>Don Anselmo</strong> to unlock the next Story Pass tier.',
    action: () => { G.tutorialStep = 2; renderMarcos(); } },
  { tag: 'PASO 3 / 4 • LINTERNA Y OBJETOS', tagEn: 'STEP 3 / 4 • FLASHLIGHT & ITEMS',
    spotlight: '#canvas-wrap', btn: '¡A INSPECCIONAR! 🔦', btnEn: 'INSPECT NOW! 🔦',
    text: 'La puja <strong>NO empieza sola</strong>. Barre el trastero con tu linterna para ver los objetos grandes, detectar cajas misteriosas y pulsar <strong>Empezar subasta ▶</strong>.',
    textEn: 'Bidding <strong>does NOT auto-start</strong>. Sweep the unit with your flashlight to inspect items, spot mystery boxes, and click <strong>Start bidding ▶</strong>.',
    action: () => { G.tutorialStep = 3; renderMarcos(); } },
  { tag: 'PASO 4 / 4 • PUJA Y CONTRAGOLPE', tagEn: 'STEP 4 / 4 • TACTICAL BIDDING',
    spotlight: '.arena-bidding-actions', btn: '¡A PUJAR! 🔨', btnEn: 'START BIDDING! 🔨',
    text: 'Tienes <strong>5.5s por martillazo</strong>. Puja por debajo del valor estimado para obtener ganancia neta al instante e invierte luego en <strong>Árbol</strong> y <strong>CASA</strong>.',
    textEn: 'You have <strong>5.5s per gavel call</strong>. Win units below resale value for instant profit, then upgrade in <strong>Skill Tree</strong> and claim missions in <strong>HOME</strong>.',
    action: () => { G.tutorialStep = 4; renderMarcos(); } }
];

function restartMarcosTutorial() {
  if (!G) return;
  G.tutorialDismissed = false;
  G.tutorialStep = 0;
  dynamicTip = null;
  activeDecision = null;
  AudioFX.play('click'); Haptics.tap();
  switchTab('hq');
  renderMarcos();
}

function triggerDynamicTip(key, tag, text, spotlight = null, action = null) {
  if (G.seenTips[key]) return;
  G.seenTips[key] = true; dynamicTip = { tag, text, spotlight, btn: '¡ENTENDIDO! 👉', action }; renderMarcos();
}

function triggerStoryDecision(chIdx) {
  const ch = STORY_DATA[chIdx];
  if (!ch || !ch.decision) return false;
  activeDecision = { chIdx, ...ch.decision };
  renderMarcos();
  return true;
}

function maybeTriggerChapterDecision(chIdx) {
  const ch = STORY_DATA[chIdx];
  if (!ch || !ch.decision) return false;
  if (G.story && G.story.decisionsMade && G.story.decisionsMade[chIdx] !== undefined) return false;
  return triggerStoryDecision(chIdx);
}

function chooseStoryDecision(optIdx) {
  if (!activeDecision) return;
  const opt = activeDecision.options && activeDecision.options[optIdx];
  if (!opt) return;
  const chIdx = activeDecision.chIdx;
  G.story.karma = Math.max(-100, Math.min(100, Math.round((G.story.karma || 0) + (opt.karma || 0))));
  if (!G.story.decisionsMade) G.story.decisionsMade = {};
  G.story.decisionsMade[chIdx] = optIdx;
  if (typeof opt.apply === 'function') opt.apply();
  activeDecision = null;
  AudioFX.play(opt.karma >= 0 ? 'levelup' : 'bid');
  Haptics.win();
  showFloat(window.innerWidth / 2, 115, `${opt.karma >= 0 ? '⚖️ +' : '🕶️ '}${opt.karma} Karma`, opt.karma >= 0 ? '#10b981' : '#f87171');
  saveGame(true);
  renderMarcos();
  renderHQ();
  updateUI();
  if (chIdx === 9) {
    G.story.endingId = (G.story.karma || 0) >= 0 ? 'legal_empire' : 'street_king';
    PENDING_STAGE_INTRO_CH = null;
    saveGame(true);
    setTimeout(() => openStoryEndingModal(G.story.endingId), 140);
    return;
  }
  if (PENDING_STAGE_INTRO_CH !== null) {
    const nextCh = PENDING_STAGE_INTRO_CH;
    PENDING_STAGE_INTRO_CH = null;
    setTimeout(() => maybeTriggerStageIntroMarcos(nextCh), 120);
  }
}

function isTutorialPaused() {
  if (activeDecision || dynamicTip) return true;
  return !G.tutorialDismissed && G.tutorialStep < MARCOS_STEPS.length && (G.tutorialStep === 0 || (G.tutorialStep === 2 && AUC.active && AUC.phase === 'inspect') || (G.tutorialStep === 3 && AUC.active && AUC.phase === 'bid'));
}

function updateSpotlight() {
  const ring = document.getElementById('spotlight-ring'), arrow = document.getElementById('spotlight-arrow');
  const box = document.getElementById('marcos-rpg-overlay');
  if (!box || !box.classList.contains('visible') || activeDecision) {
    if (ring) ring.style.display = 'none';
    if (arrow) arrow.style.display = 'none';
    return;
  }
  const cur = dynamicTip || MARCOS_STEPS[G.tutorialStep];
  const t = cur && cur.spotlight ? document.querySelector(cur.spotlight) : null;
  if (!t || t.offsetParent === null) {
    ring.style.display = 'none'; arrow.style.display = 'none'; return;
  }
  const r = t.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) {
    ring.style.display = 'none'; arrow.style.display = 'none'; return;
  }
  ring.style.display = 'block';
  ring.style.left = (r.left - 4) + 'px';
  ring.style.top = (r.top - 4) + 'px';
  ring.style.width = (r.width + 8) + 'px';
  ring.style.height = (r.height + 8) + 'px';
  arrow.style.display = 'block';
  arrow.style.left = (r.left + r.width / 2) + 'px';
  arrow.style.top = Math.max(8, r.top - 44) + 'px';
}

function updateGuidePointer() {
  const ptr = document.getElementById('guide-pointer');
  if (!ptr) return;
  const rpg = document.getElementById('marcos-rpg-overlay');
  const pro = document.getElementById('prologue-overlay');
  if ((rpg && rpg.classList.contains('visible')) || (pro && pro.classList.contains('open')) || document.getElementById('modal-backdrop').classList.contains('open')) {
    ptr.style.display = 'none'; return;
  }
  let target = null;
  if (currentTab === 'hq') {
    target = document.getElementById('btn-hq-go-auctions');
  } else if (currentTab === 'auctions' && !AUC.active) {
    target = document.querySelector('#locations-grid .loc-card:not(.locked) .btn-loc-go');
  }
  if (!target || target.offsetParent === null || target.disabled) { ptr.style.display = 'none'; return; }
  const r = target.getBoundingClientRect();
  if (r.width === 0 || r.height === 0 || r.bottom < 40 || r.top > window.innerHeight - 20) {
    ptr.style.display = 'none'; return;
  }
  ptr.style.display = 'block';
  ptr.style.left = (r.left + r.width / 2) + 'px';
  ptr.style.top = Math.max(8, r.top - 32) + 'px';
}
window.addEventListener('scroll', updateGuidePointer, { passive: true });

function renderMarcos() {
  const box = document.getElementById('marcos-rpg-overlay');
  if (!box) return;
  let cur = activeDecision || dynamicTip;
  if (!cur && !G.tutorialDismissed && G.tutorialStep < MARCOS_STEPS.length) {
    if (G.tutorialStep === 0 || G.tutorialStep === 1 || (G.tutorialStep === 2 && AUC.active && AUC.phase === 'inspect') || (G.tutorialStep === 3 && AUC.active && AUC.phase === 'bid')) {
      cur = MARCOS_STEPS[G.tutorialStep];
    }
  }
  if (document.body) {
    document.body.dataset.state = cur ? 'tutorial' : (AUC.active ? 'auction' : 'playing');
  }
  if (!cur) { box.classList.remove('visible'); updateSpotlight(); return; }

  const spNameEl = document.getElementById('marcos-speaker-name');
  const spMottoEl = document.getElementById('marcos-role-motto');
  const dismissEl = document.getElementById('btn-marcos-dismiss');
  const choicesEl = document.getElementById('rpg-choices-row');
  const nextEl = document.getElementById('btn-marcos-next');

  const BOSS_MOTTO = {
    anselmo: 'Casero de Garajes • Torneo 3 rondas',
    dama_cobre: 'Falsificadora de Periferia • Torneo 3 rondas',
    brutus: 'Chatarrero Jefe del Polígono • Torneo 3 rondas',
    valeria: 'Galerista del Centro • Torneo 4 rondas',
    garrido: 'Coronel de Aduana • Torneo 4 rondas',
    montemar: 'Conde de Privadas • Torneo 4 rondas',
    kronos: 'Profesor de Bóvedas • Torneo 4 rondas',
    drake: 'Capitana del Puerto • Torneo 5 rondas',
    viper: 'Broker de Alta Seguridad • Torneo 5 rondas',
    arquitecto: 'El Arquitecto • Torneo FINAL 5 rondas',
    marcos: 'Hermano Mayor • De 500 $ iniciales a la Subasta Imperial'
  };
  if (spNameEl) spNameEl.textContent = activeDecision ? activeDecision.speakerLabel : '🧢 MARCOS • HERMANO MAYOR';
  if (spMottoEl) {
    const spId = activeDecision ? activeDecision.speakerId : 'marcos';
    spMottoEl.textContent = BOSS_MOTTO[spId] || BOSS_MOTTO.marcos;
  }
  if (dismissEl) dismissEl.style.display = activeDecision ? 'none' : 'inline-flex';

  const isEn = G && G.lang === 'en';
  document.getElementById('marcos-step-tag').textContent = (isEn && cur.tagEn) ? cur.tagEn : cur.tag;
  document.getElementById('marcos-text').innerHTML = (isEn && cur.textEn) ? cur.textEn : cur.text;
  document.getElementById('marcos-pause-tag').style.display = isTutorialPaused() ? 'inline-flex' : 'none';

  if (activeDecision && choicesEl && nextEl) {
    nextEl.style.display = 'none';
    choicesEl.style.display = 'grid';
    choicesEl.innerHTML = activeDecision.options.map((opt, idx) => `
      <button class="btn ${opt.karma >= 0 ? 'btn-emerald' : 'btn-coral'} rpg-choice-btn" onclick="chooseStoryDecision(${idx})">
        <strong>${opt.label}</strong>
        <span style="font-size:12px;opacity:0.9;">${opt.sub}</span>
      </button>
    `).join('');
  } else if (choicesEl && nextEl) {
    choicesEl.style.display = 'none';
    choicesEl.innerHTML = '';
    nextEl.style.display = 'inline-flex';
    nextEl.textContent = (isEn && cur.btnEn) ? cur.btnEn : (cur.btn || t('marcosContinue'));
  }

  box.classList.add('visible');
  drawPortrait(document.getElementById('marcos-portrait'), performance.now() / 1000, activeDecision ? activeDecision.speakerId : 'marcos', mapAvatarSkin(G.equippedSkins.avatar));
  setTimeout(updateSpotlight, 35);
}

function advanceMarcos() {
  if (activeDecision) return;
  AudioFX.play('click'); Haptics.tap();
  if (dynamicTip) { const act = dynamicTip.action; dynamicTip = null; renderMarcos(); if (act) act(); return; }
  const s = MARCOS_STEPS[G.tutorialStep]; if (s && s.action) s.action();
}
function dismissMarcos() {
  if (activeDecision) return;
  Haptics.tap();
  if (dynamicTip) { dynamicTip = null; renderMarcos(); return; }
  G.tutorialDismissed = true; renderMarcos();
}

/* ============================================================================
   6. LLUVIA DE MONEDAS/BILLETES PIXELADOS, FLOTANTES, MODALES, HQ Y ÁLBUM
   ============================================================================ */
const confCanvas = document.getElementById('confetti-canvas'), confCtx = confCanvas.getContext('2d');
let confettiParticles = [];
function resizeConfetti() { confCanvas.width = window.innerWidth; confCanvas.height = window.innerHeight; }
window.addEventListener('resize', resizeConfetti); resizeConfetti();

function spawnMoneyRain(count = 45) {
  for (let i = 0; i < count; i++) {
    const isBill = i % 2 === 0;
    confettiParticles.push({
      x: window.innerWidth * (0.1 + Math.random() * 0.8),
      y: window.innerHeight * (0.12 + Math.random() * 0.2),
      vx: (Math.random() - 0.5) * 420,
      vy: -140 - Math.random() * 280,
      gravity: 500 + Math.random() * 180,
      size: isBill ? 12 : 9,
      kind: isBill ? 'bill' : 'coin',
      color: isBill ? '#10b981' : '#facc15',
      life: 2.0 + Math.random()
    });
  }
}
function spawnConfettiBurst(count = 55) { spawnMoneyRain(count); }

function stepConfetti(dt) {
  if (!confettiParticles.length) { confCtx.clearRect(0, 0, confCanvas.width, confCanvas.height); return; }
  confCtx.clearRect(0, 0, confCanvas.width, confCanvas.height);
  if (typeof setVectorMode === 'function') setVectorMode(confCtx);
  for (let i = confettiParticles.length - 1; i >= 0; i--) {
    const p = confettiParticles[i]; p.life -= dt;
    if (p.life <= 0 || p.y > confCanvas.height + 40) { confettiParticles.splice(i, 1); continue; }
    p.vy += p.gravity * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.kind === 'bill') {
      vRoundRect(confCtx, p.x, p.y, 15, 9, 2.5, '#10b981', '#05070b', 1.4);
      vCircle(confCtx, p.x + 7.5, p.y + 4.5, 2.2, '#a7f3d0', null, 0);
    } else {
      vCircle(confCtx, p.x + 5, p.y + 5, 5, '#eab308', '#05070b', 1.4);
      vCircle(confCtx, p.x + 4, p.y + 4, 1.8, '#fef08a', null, 0);
    }
  }
}

var currentTab = 'hq';
function switchTab(tab) {
  currentTab = (tab === 'shop' || tab === 'bazar') ? 'hq' : tab;
  if (currentTab !== 'skills' && typeof endSkillTreeTour === 'function') endSkillTreeTour(false);
  AudioFX.play('click'); Haptics.tap();
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.toggle('active', p.id === 'tab-' + currentTab));
  if (currentTab === 'skills') {
    renderSkillTree();
    requestAnimationFrame(() => {
      if (SKILL_TREE_TOUR && SKILL_TREE_TOUR.active) goToSkillTreeTourStep(SKILL_TREE_TOUR.stepIdx || 0);
      else centerTree(1900, 1400);
    });
    MusicManager.play('hq');
  } else if (currentTab === 'auctions') {
    if (!AUC.active) { renderLocations(); MusicManager.play('hq'); }
    else { resizeCanvas(); MusicManager.play(AUC.isBossDuel ? 'boss_battle' : (AUC.phase === 'bid' ? 'auction_bid' : 'auction_inspect')); }
  } else if (currentTab === 'casa') {
    renderCasaView();
    MusicManager.play('hq');
  } else if (currentTab === 'hq') {
    renderHQ();
    MusicManager.play('hq');
  }
  setTimeout(() => { updateSpotlight(); updateGuidePointer(); }, 50);
}
function showFloat(x, y, text, color = '#facc15') {
  const safeX = Math.max(130, Math.min((window.innerWidth || 1280) - 165, x));
  const safeY = Math.max(55, Math.min((window.innerHeight || 720) - 45, y));
  const el = document.createElement('div'); el.className = 'float-txt'; el.style.left = safeX + 'px'; el.style.top = safeY + 'px'; el.style.color = color; el.textContent = text;
  document.getElementById('float-layer').appendChild(el); setTimeout(() => el.remove(), 1150);
}
function openModal(html) { document.getElementById('modal-box').innerHTML = html; document.getElementById('modal-backdrop').classList.add('open'); }
function closeModal() {
  document.getElementById('modal-backdrop').classList.remove('open');
  const mb = document.getElementById('modal-box');
  if (mb) mb.innerHTML = '';
}
document.getElementById('modal-backdrop').addEventListener('click', (e) => {
  if (e.target.id === 'modal-backdrop' && !LOCKPICK.active && !AdManager.simInterval && !BOSS_CINEMATIC.active) {
    if (document.getElementById('post-auction-summary-modal')) continueFromPostAuctionModal();
    else closeModal();
  }
});

function getAlbumItemEstValue(item) {
  if (!item) return 0;
  const catMult = (CATEGORIES[item.cat] && CATEGORIES[item.cat].mult) || 1;
  const base = Math.max(15, getActiveCn() * 0.24 * catMult);
  const albumMult = typeof getAlbumMult === 'function' ? getAlbumMult() : 1;
  const presMult = typeof getPrestigeMult === 'function' ? Number(getPrestigeMult()) || 1 : 1;
  return Math.round(base * albumMult * presMult);
}

let CURRENT_ALBUM_FILTER = 'all';
function openAlbumModal(filterCat = CURRENT_ALBUM_FILTER) {
  CURRENT_ALBUM_FILTER = filterCat || 'all';
  AudioFX.play('click'); Haptics.tap();
  const isEn = G && G.lang === 'en';
  const count = G.discoveredItems.length, total = ITEM_CATALOG.length;
  const bonusPct = ((getAlbumMult() - 1) * 100).toFixed(1).replace(/\.0$/, '');
  const catNamesEn = {
    electronics: 'Electronics',
    antiques: 'Antiques',
    tools: 'Tools',
    toys: 'Retro Toys',
    art: 'Art',
    luxury: 'Luxury'
  };
  let items = ITEM_CATALOG;
  if (CURRENT_ALBUM_FILTER === 'found') {
    items = ITEM_CATALOG.filter(it => G.discoveredItems.includes(it.key));
  } else if (CURRENT_ALBUM_FILTER !== 'all' && CATEGORIES[CURRENT_ALBUM_FILTER]) {
    items = ITEM_CATALOG.filter(it => it.cat === CURRENT_ALBUM_FILTER);
  }
  const catFilters = Object.keys(CATEGORIES).map(k => {
    const c = CATEGORIES[k];
    const lbl = isEn ? catNamesEn[k] : c.name;
    return `<button class="btn btn-sm ${CURRENT_ALBUM_FILTER === k ? 'btn-gold' : ''}" onclick="openAlbumModal('${k}')">${c.icon} ${lbl}</button>`;
  }).join('');

  openModal(`
    <div id="album-modal">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div>
          <h2 style="margin:0;color:var(--gold);">📦 ${isEn ? 'Objects & Appraisal Album' : 'Álbum de Objetos y Valores'}</h2>
          <div class="muted">${isEn ? 'Scales with diminishing returns up to +75% sale margin across all 112 items.' : 'Escala hasta +75% de margen de venta al reunir los 112 objetos.'}</div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <span class="tag tag-relic">${count}/${total} (+${bonusPct}%)</span>
          <button class="btn btn-sm" onclick="closeModal()" aria-label="${isEn ? 'Close' : 'Cerrar'}">✕</button>
        </div>
      </div>
      <div class="album-filter-row">
        <button class="btn btn-sm ${CURRENT_ALBUM_FILTER === 'all' ? 'btn-gold' : ''}" onclick="openAlbumModal('all')">${isEn ? 'All' : 'Todos'} (${total})</button>
        <button class="btn btn-sm ${CURRENT_ALBUM_FILTER === 'found' ? 'btn-gold' : ''}" onclick="openAlbumModal('found')">✅ ${isEn ? 'Found' : 'Encontrados'} (${count})</button>
        ${catFilters}
      </div>
      ${items.length === 0
        ? `<div class="card" style="text-align:center;margin-top:10px;padding:24px;"><div style="font-size:28px;">📦</div><div style="font-weight:700;margin-top:6px;">${isEn ? 'No objects discovered in this filter yet' : 'Aún no has descubierto objetos en este filtro'}</div><div class="muted">${isEn ? 'Win storage auctions to fill your boxes!' : '¡Gana subastas de trasteros para llenar tus cajas!'}</div></div>`
        : `<div class="album-grid" style="margin-top:10px;">${items.map(it => {
            const found = G.discoveredItems.includes(it.key), cat = CATEGORIES[it.cat];
            const catLabel = isEn ? catNamesEn[it.cat] : cat.name;
            const estVal = found ? getAlbumItemEstValue(it) : 0;
            return `<div class="album-card ${found ? 'discovered' : 'undiscovered'}">
              <canvas class="album-thumb" data-key="${it.key}" width="64" height="54"></canvas>
              <div class="album-item-name">${found ? escapeHtmlStr(it.name) : '???'}</div>
              <div class="album-item-cat" style="color:${cat.color};">${found ? escapeHtmlStr(catLabel) : (isEn ? 'Hidden' : 'Oculto')}</div>
              ${found ? `<div class="album-item-val mono">${isEn ? 'Est.' : 'Valor'} ${formatMoney(estVal)}</div>` : ''}
            </div>`;
          }).join('')}</div>`}
      <button class="btn btn-gold btn-lg" style="width:100%;margin-top:10px;" onclick="closeModal()">${isEn ? 'Close' : 'Cerrar'}</button>
    </div>
  `);
  document.querySelectorAll('.album-thumb').forEach(cv => drawItemIllustration(cv.getContext('2d'), cv.dataset.key, 32, 27, 26, 0, null, false));
}

function getMissionCashBN(m) {
  const base = typeof m.getCash === 'function' ? m.getCash() : (m.cash || 0);
  return new BigNum(base, 0).mul(getPrestigeMult());
}

function getActiveThreeMissions() {
  if (!G) return [];
  const unclaimed = MISSIONS_DEF.filter(m => !G.claimedMissions.includes(m.id));
  const picked = [];
  const addUnique = (m) => {
    if (m && picked.length < 3 && !picked.some(x => x.id === m.id)) picked.push(m);
  };
  unclaimed.filter(m => m.check()).forEach(addUnique);
  const curCh = G.story ? Math.min(9, Math.max(0, G.story.chapter || 0)) : 0;
  addUnique(unclaimed.find(m => m.kind === 'contract'));
  addUnique(unclaimed.find(m => m.kind === 'stage' && m.locId === curCh) || unclaimed.find(m => m.kind === 'stage'));
  addUnique(unclaimed.find(m => m.kind === 'milestone'));
  unclaimed.forEach(addUnique);
  return picked.slice(0, 3);
}

function dismissGameToast(card) {
  if (!card || !card.parentNode || card.dataset.closing === '1') return;
  card.dataset.closing = '1';
  card.classList.add('toast-closing');
  setTimeout(() => { if (card && card.parentNode) card.remove(); }, 230);
}

function pushGameToast({ key = '', kind = 'mission', missionId = '', kicker = '', title = '', detail = '', actionLabel = '', onAction = null, duration = 4800 } = {}) {
  if (typeof document === 'undefined') return null;
  const layer = document.getElementById('mission-toast-layer');
  if (!layer) return null;
  const toastKey = key || `${kind}:${title}`;
  if (Array.from(layer.children).some(el => el.dataset && el.dataset.toastKey === toastKey && el.dataset.closing !== '1')) {
    return null;
  }
  while (layer.children.length >= 3) {
    layer.firstElementChild.remove();
  }
  const card = document.createElement('div');
  const safeKind = ['chapter', 'boss', 'skill', 'relic', 'mission'].includes(kind) ? kind : 'mission';
  card.className = `game-toast-card toast-${safeKind}`;
  card.dataset.toastKey = toastKey;
  if (missionId) card.dataset.toastMission = missionId;

  const body = document.createElement('div');
  body.className = 'toast-body';

  const kickerEl = document.createElement('div');
  kickerEl.className = 'toast-kicker';
  kickerEl.textContent = kicker;
  body.appendChild(kickerEl);

  const titleEl = document.createElement('div');
  titleEl.className = 'toast-title';
  titleEl.textContent = title;
  body.appendChild(titleEl);

  if (detail) {
    const detailEl = document.createElement('div');
    detailEl.className = 'toast-detail';
    detailEl.textContent = detail;
    body.appendChild(detailEl);
  }
  card.appendChild(body);

  const actions = document.createElement('div');
  actions.className = 'toast-actions';
  if (actionLabel && typeof onAction === 'function') {
    const actBtn = document.createElement('button');
    actBtn.type = 'button';
    actBtn.className = `btn btn-sm ${safeKind === 'mission' ? 'btn-emerald' : 'btn-gold'}`;
    actBtn.textContent = actionLabel;
    actBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      onAction(ev, card);
      dismissGameToast(card);
    });
    actions.appendChild(actBtn);
  }
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'toast-close-btn';
  closeBtn.setAttribute('aria-label', t('toastCloseAria'));
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    dismissGameToast(card);
  });
  actions.appendChild(closeBtn);
  card.appendChild(actions);

  layer.appendChild(card);
  const ttl = Math.max(2000, Number(duration) || 4800);
  setTimeout(() => dismissGameToast(card), ttl);
  return card;
}

function checkBossReadyToast() {
  if (!G || !G.story || typeof document === 'undefined') return;
  const curCh = G.story.chapter || 0;
  if (curCh >= STORY_DATA.length) return;
  const gate = getBossChallengeGate(curCh);
  if (!gate || !gate.canChallenge) return;
  if (!Array.isArray(G.notifiedMilestones)) G.notifiedMilestones = [];
  const key = `boss_ready_${curCh}_era_${G.prestigeCount || 0}`;
  if (G.notifiedMilestones.includes(key)) return;
  G.notifiedMilestones.push(key);
  const ch = STORY_DATA[curCh];
  if (!ch) return;
  AudioFX.play('levelup');
  Haptics.win();
  pushGameToast({
    key,
    kind: 'boss',
    kicker: t('toastBossReadyKicker'),
    title: t('toastBossReadyTitle', { boss: ch.bossName, cap: ch.num }),
    detail: t('toastBossReadyDetail', { budget: formatMoney(gate.requiredBudget) }),
    actionLabel: t('toastBossReadyBtn'),
    onAction: () => {
      if (typeof AUC !== 'undefined' && AUC.active) { switchTab('casa'); return; }
      startBossDuel(curCh);
    },
    duration: 5600
  });
}

function notifyChapterUnlock(newChapter) {
  if (!G || typeof document === 'undefined') return;
  if (!Array.isArray(G.notifiedMilestones)) G.notifiedMilestones = [];
  const key = `chap_unlock_${newChapter}_era_${G.prestigeCount || 0}`;
  if (G.notifiedMilestones.includes(key)) return;
  G.notifiedMilestones.push(key);
  if (newChapter >= STORY_DATA.length) {
    pushGameToast({
      key,
      kind: 'chapter',
      kicker: t('toastChapterWinKicker'),
      title: t('toastChapterWinTitle'),
      detail: t('toastChapterWinDetail'),
      actionLabel: t('topPrestige'),
      onAction: () => openPrestigeModal(),
      duration: 6200
    });
    return;
  }
  const ch = STORY_DATA[newChapter];
  const econ = getLocEconomy(newChapter);
  if (!ch || !econ) return;
  pushGameToast({
    key,
    kind: 'chapter',
    kicker: t('toastChapterKicker'),
    title: `${t('capShort')} ${ch.num}/10 · ${econ.name}`,
    detail: t('toastChapterDetail', { loc: econ.name, boss: ch.bossName }),
    actionLabel: t('toastChapterBtn'),
    onAction: () => {
      if (typeof AUC !== 'undefined' && AUC.active) abandonAuction();
      switchTab('casa');
    },
    duration: 5600
  });
}

function notifyRelicToast(rel) {
  if (!G || !rel || typeof document === 'undefined') return;
  pushGameToast({
    key: `relic_${rel.id || rel.name}_${Date.now()}`,
    kind: 'relic',
    kicker: t('toastRelicKicker'),
    title: `${rel.icon || '🏺'} ${rel.name}`,
    detail: rel.bonusText || '',
    actionLabel: t('toastRelicBtn'),
    onAction: () => openRelicsModal(),
    duration: 5200
  });
}

function notifySkillUpgradeToast(node, prevLvl, nextLvl, prevBranchInvestments = {}) {
  if (!G || !node || typeof document === 'undefined') return;
  if (!Array.isArray(G.notifiedSkills)) G.notifiedSkills = [];
  let fired = false;

  if (node.hybrid && prevLvl === 0) {
    const key = node.id.startsWith('hyb_') ? node.id : `hyb_${node.id}`;
    if (!G.notifiedSkills.includes(key)) {
      G.notifiedSkills.push(key);
      fired = true;
      pushGameToast({
        key,
        kind: 'skill',
        kicker: t('toastSkillHybridKicker'),
        title: `${node.ico} ${node.title}`,
        detail: node.effectText ? node.effectText(nextLvl) : node.desc,
        actionLabel: t('toastSkillBtn'),
        onAction: () => switchTab('skills'),
        duration: 5200
      });
    }
  } else if (node.maxLvl < 9999 && nextLvl >= node.maxLvl) {
    const key = `max_${node.id}`;
    if (!G.notifiedSkills.includes(key)) {
      G.notifiedSkills.push(key);
      fired = true;
      pushGameToast({
        key,
        kind: 'skill',
        kicker: t('toastSkillMaxKicker'),
        title: `${node.ico} ${node.title} (${nextLvl}/${node.maxLvl})`,
        detail: node.effectText ? node.effectText(nextLvl) : node.desc,
        actionLabel: t('toastSkillBtn'),
        onAction: () => switchTab('skills'),
        duration: 4800
      });
    }
  }

  if (node.branchNum >= 1 && node.branchNum <= 5) {
    const prevInv = Number(prevBranchInvestments[node.branchNum] || 0);
    const curInv = getBranchInvestment(node.branchNum);
    const key = `branch3_${node.branchNum}`;
    if (prevInv < 3 && curInv >= 3 && !G.notifiedSkills.includes(key)) {
      G.notifiedSkills.push(key);
      if (!fired) {
        pushGameToast({
          key,
          kind: 'skill',
          kicker: t('toastSkillBranchKicker'),
          title: t('toastSkillBranchTitle', { b: node.branchNum }),
          detail: t('toastSkillBranchDetail'),
          actionLabel: t('toastSkillBtn'),
          onAction: () => switchTab('skills'),
          duration: 5200
        });
      }
    }
  }
}

function checkMissionCompletionsToast() {
  if (!G || typeof document === 'undefined') return;
  if (!Array.isArray(G.notifiedMissions)) G.notifiedMissions = [...G.claimedMissions];
  const newlyReady = MISSIONS_DEF.filter(m =>
    !G.claimedMissions.includes(m.id) && !G.notifiedMissions.includes(m.id) && m.check()
  );
  if (newlyReady.length) {
    let playedSfx = false;
    newlyReady.forEach(m => {
      G.notifiedMissions.push(m.id);
      if (!playedSfx) { AudioFX.play('levelup'); Haptics.win(); playedSfx = true; }
      const rew = getMissionCashBN(m);
      const detail = `+${formatMoney(rew)}${m.skillPoints ? ` • +${m.skillPoints} ${t('spShort')}` : ''}${m.xp ? ` • +${m.xp} XP` : ''}`;
      pushGameToast({
        key: `mission:${m.id}`,
        kind: 'mission',
        missionId: m.id,
        kicker: t('toastMissionKicker'),
        title: m.title,
        detail,
        actionLabel: t('toastMissionBtn'),
        onAction: (ev) => claimMission(m.id, ev),
        duration: 4600
      });
    });
  }
  checkBossReadyToast();
}

let CURRENT_MISSIONS_FILTER = 'active';
function openMissionsModal(filter = CURRENT_MISSIONS_FILTER) {
  CURRENT_MISSIONS_FILTER = filter || 'active';
  AudioFX.play('click'); Haptics.tap();
  const isEn = G && G.lang === 'en';
  const claimedCount = G.claimedMissions.length;
  const readyMissions = MISSIONS_DEF.filter(m => !G.claimedMissions.includes(m.id) && m.check());
  let list = MISSIONS_DEF;
  if (CURRENT_MISSIONS_FILTER === 'active') {
    const activeIds = new Set(getActiveThreeMissions().map(m => m.id));
    list = [
      ...readyMissions,
      ...MISSIONS_DEF.filter(m => activeIds.has(m.id) && !readyMissions.some(r => r.id === m.id)),
      ...MISSIONS_DEF.filter(m => !G.claimedMissions.includes(m.id) && !activeIds.has(m.id) && !m.check())
    ];
  } else if (CURRENT_MISSIONS_FILTER === 'contract') {
    list = MISSIONS_DEF.filter(m => m.kind === 'contract');
  } else if (CURRENT_MISSIONS_FILTER === 'stage') {
    list = MISSIONS_DEF.filter(m => m.kind === 'stage');
  } else if (CURRENT_MISSIONS_FILTER === 'milestone') {
    list = MISSIONS_DEF.filter(m => m.kind === 'milestone');
  }

  openModal(`
    <div id="missions-modal">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <div>
          <h2 style="margin:0;color:var(--gold);">📋 ${isEn ? 'Fridge Checklist · 75 Missions' : 'Lista de la Nevera · 75 Misiones'}</h2>
          <div class="muted">${isEn
            ? `20 Contracts · 40 Stage · 15 Milestones — Grants ${t('spShort')}, XP & symbolic cash`
            : `20 Contratos · 40 Etapas (10 zonas) · 15 Hitos — Premian ${t('spShort')}, XP y efectivo simbólico`}</div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <span class="tag tag-rare">${claimedCount} / 75</span>
          ${readyMissions.length > 0 ? `<button class="btn btn-emerald btn-sm" onclick="claimAllReadyMissions()">✅ ${t('casaClaimAll', { n: readyMissions.length })}</button>` : ''}
          <button class="btn btn-sm" onclick="closeModal()" aria-label="${isEn ? 'Close' : 'Cerrar'}">✕</button>
        </div>
      </div>
      <div class="missions-filter-tabs">
        <button class="btn btn-sm ${CURRENT_MISSIONS_FILTER === 'active' ? 'btn-gold' : ''}" onclick="openMissionsModal('active')">🔥 ${t('casaFilterActive')} (${readyMissions.length})</button>
        <button class="btn btn-sm ${CURRENT_MISSIONS_FILTER === 'contract' ? 'btn-gold' : ''}" onclick="openMissionsModal('contract')">⚡ ${t('casaFilterContract')} (20)</button>
        <button class="btn btn-sm ${CURRENT_MISSIONS_FILTER === 'stage' ? 'btn-gold' : ''}" onclick="openMissionsModal('stage')">🗺️ ${t('casaFilterStage')} (40)</button>
        <button class="btn btn-sm ${CURRENT_MISSIONS_FILTER === 'milestone' ? 'btn-gold' : ''}" onclick="openMissionsModal('milestone')">📖 ${t('casaFilterMilestone')} (15)</button>
        <button class="btn btn-sm ${CURRENT_MISSIONS_FILTER === 'all' ? 'btn-gold' : ''}" onclick="openMissionsModal('all')">📋 ${t('casaFilterAll')} (75)</button>
      </div>
      <div class="missions-list-scroll">
        ${list.map(m => {
          const claimed = G.claimedMissions.includes(m.id);
          const done = !claimed && m.check();
          const [cur, max] = m.prog();
          const rew = getMissionCashBN(m);
          return `<div class="mission-row ${done ? 'ready' : ''}" style="${claimed ? 'opacity:0.6;' : ''}">
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span class="muted mono" style="font-size:10.5px;">${escapeHtmlStr(m.kindLabel)}</span>
                <span class="muted">·</span>
                <strong style="font-size:13px;">${escapeHtmlStr(m.title)}</strong>
                <span class="muted mono" style="font-size:11px;">(${cur}/${max})</span>
              </div>
              <div class="muted" style="font-size:12px;">${escapeHtmlStr(m.desc)}</div>
              <div style="font-size:11px;color:#a7f3d0;font-weight:700;">⚡ +${m.skillPoints || 0} ${t('spShort')} · ✨ +${m.xp || 0} XP · 💵 ${formatMoney(rew)}</div>
            </div>
            ${claimed
              ? `<span class="tag tag-rare">✅ ${t('casaClaimedTag')}</span>`
              : `<button class="btn ${done ? 'btn-emerald' : 'btn-sm'}" ${done ? '' : 'disabled'} onclick="claimMission('${m.id}', event)">${done ? t('casaClaimBtn') : `${cur}/${max}`}</button>`}
          </div>`;
        }).join('')}
      </div>
      <button class="btn btn-gold btn-lg" style="width:100%;" onclick="closeModal()">${t('menuClose')}</button>
    </div>
  `);
}

function maybeStartFirstMissionSkillTour() {
  if (!G || (G.skillPoints || 0) <= 0) return false;
  if (!G.seenTips) G.seenTips = {};
  if (G.seenTips.skill_tree_tour) return false;
  G.seenTips.skill_tree_tour = true;
  saveGame(true);
  if (typeof closeModal === 'function') closeModal();
  if (typeof startSkillTreeTour === 'function') startSkillTreeTour(true);
  return true;
}

function claimAllReadyMissions() {
  const ready = MISSIONS_DEF.filter(m => !G.claimedMissions.includes(m.id) && m.check());
  if (!ready.length) return;
  let totalCash = new BigNum(0, 0), totalPh = 0;
  ready.forEach(m => {
    G.claimedMissions.push(m.id);
    if (!G.notifiedMissions.includes(m.id)) G.notifiedMissions.push(m.id);
    const rew = getMissionCashBN(m);
    addMoney(rew, true, false);
    totalCash = totalCash.add(rew);
    totalPh += (m.skillPoints || 0);
    addXP(m.xp || 50);
    const toast = document.querySelector(`[data-toast-mission="${m.id}"]`);
    if (toast) toast.remove();
  });
  G.skillPoints = (G.skillPoints || 0) + totalPh;
  AudioFX.play('levelup'); Haptics.win(); spawnMoneyRain(65); triggerScreenShake();
  showFloat(window.innerWidth / 2, 110, `🏆 +${totalPh} ${t('spShort')} • +${formatMoney(totalCash)}`, '#10b981');
  saveGame(true);
  renderHQ();
  if (currentTab === 'casa') renderCasaView();
  if (currentTab === 'skills') renderSkillTree();
  if (document.getElementById('missions-modal')) openMissionsModal(CURRENT_MISSIONS_FILTER);
  updateUI();
  maybeStartFirstMissionSkillTour();
}

function claimMission(id, e) {
  const m = MISSIONS_DEF.find(x => x.id === id); if (!m || G.claimedMissions.includes(id) || !m.check()) return;
  G.claimedMissions.push(id);
  if (!Array.isArray(G.notifiedMissions)) G.notifiedMissions = [];
  if (!G.notifiedMissions.includes(id)) G.notifiedMissions.push(id);
  const rew = getMissionCashBN(m);
  const ph = m.skillPoints || 0;
  addMoney(rew, true, true);
  if (ph > 0) G.skillPoints = (G.skillPoints || 0) + ph;
  addXP(m.xp || 50);
  AudioFX.play('levelup'); Haptics.win(); spawnMoneyRain(40); triggerScreenShake();
  const toastEl = document.querySelector(`[data-toast-mission="${id}"]`);
  if (toastEl) toastEl.remove();
  const floatTxt = `${ph ? `+${ph}${t('spShort')} • ` : ''}+${formatMoney(rew)}`;
  if (e && e.target) { const r = e.target.getBoundingClientRect(); showFloat(r.left + r.width / 2, r.top, floatTxt, '#10b981'); }
  else showFloat(window.innerWidth / 2, 115, floatTxt, '#10b981');
  saveGame(true);
  renderHQ();
  if (currentTab === 'casa') renderCasaView();
  if (currentTab === 'skills') renderSkillTree();
  if (document.getElementById('missions-modal')) openMissionsModal(CURRENT_MISSIONS_FILTER);
  updateUI();
  maybeStartFirstMissionSkillTour();
}

let selectedStoryChapter = null;

function selectStoryChapter(idx) {
  const curCh = G && G.story ? (G.story.chapter || 0) : 0;
  if (idx > curCh) {
    AudioFX.play('error'); Haptics.fail();
    showFloat(window.innerWidth / 2, 120, `🔒 Vence primero al Jefe del Cap. ${idx}`, '#ef4444');
    return;
  }
  selectedStoryChapter = idx;
  AudioFX.play('click'); Haptics.tap();
  renderHQ();
}

function maybeShowPrologue() {
  const ov = document.getElementById('prologue-overlay');
  if (!ov) return;
  const shouldOpen = G && !G.seenPrologue;
  ov.classList.toggle('open', shouldOpen);
  if (shouldOpen) {
    const pcv = document.getElementById('prologue-canvas');
    if (pcv && typeof drawPrologueScene === 'function') drawPrologueScene(pcv, performance.now() / 1000);
  }
}

function closePrologue() {
  if (G) G.seenPrologue = true;
  const ov = document.getElementById('prologue-overlay');
  if (ov) ov.classList.remove('open');
  AudioFX.play('levelup'); Haptics.win();
  if (isMobileDevice()) requestFullscreenAndLandscape();
  saveGame(true);
  renderHQ();
  renderMarcos();
  updateUI();
}

function renameHQ() {
  AudioFX.play('click'); Haptics.tap();
  openModal(`
    <div>
      <h2 style="margin:0 0 6px;color:var(--gold);">🏷️ ${G.lang === 'en' ? 'Rename your HQ' : 'Renombrar tu HQ'}</h2>
      <p class="muted">${G.lang === 'en' ? 'Choose a name for your auction empire headquarters.' : 'Elige un nombre para la sede de tu imperio de subastas.'}</p>
      <input type="text" maxlength="24" class="bid-custom-input" id="rename-hq-input" style="width:100%;margin:10px 0;" value="${escapeHtmlStr(G.hqName || t('hqDefaultName'))}" onkeydown="if(event.key==='Enter')submitRenameHQ()" />
      <div style="display:flex;gap:8px;">
        <button class="btn flex-1" onclick="closeModal()">${G.lang === 'en' ? 'Cancel' : 'Cancelar'}</button>
        <button class="btn btn-gold flex-1" onclick="submitRenameHQ()">${G.lang === 'en' ? 'Save' : 'Guardar'}</button>
      </div>
    </div>
  `);
  setTimeout(() => { const inp = document.getElementById('rename-hq-input'); if (inp) { inp.focus(); inp.select(); } }, 30);
}

function submitRenameHQ() {
  const inp = document.getElementById('rename-hq-input');
  const val = inp ? inp.value.trim().slice(0, 24) : '';
  if (val) G.hqName = val;
  closeModal();
  AudioFX.play('levelup'); Haptics.win();
  saveGame(true);
  renderHQ();
  updateUI();
}

function handleHqTopAction() {
  const bail = needsBailout();
  const bonus = getHqAdCashBonus();
  AdManager.watch(bail ? 'rescue_ad' : 'hq_cash_ad', () => {
    addMoney(bonus, false, true);
    spawnMoneyRain(36);
    showFloat(window.innerWidth / 2, 115, `📺 +${formatMoney(bonus)}!`, '#10d88b');
    saveGame(true);
    renderHQ();
    if (currentTab === 'auctions' && !AUC.active) renderLocations();
    updateUI();
  });
}

function openRelicsModal() {
  AudioFX.play('click'); Haptics.tap();
  const isEn = G && G.lang === 'en';
  const equippedCount = (G.relics || []).filter(Boolean).length;
  openModal(`
    <div id="relics-modal">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;">
        <div>
          <h2 style="margin:0;color:var(--gold);">🏆 ${isEn ? 'Relics Shelf' : 'Estante de Reliquias'} (${equippedCount}/4)</h2>
          <div class="muted">${isEn ? 'Equipped relics sit on your home shelf and grant permanent passive bonuses. Liquidate anytime for cash.' : 'Las reliquias equipadas lucen en tu estante y otorgan bonos pasivos continuos. Puedes liquidarlas al contado.'}</div>
        </div>
        <button class="btn btn-sm" onclick="closeModal()" aria-label="${isEn ? 'Close' : 'Cerrar'}">✕</button>
      </div>
      <div class="grid-2" style="margin-bottom:12px;">
        ${G.relics.map((r, i) => {
          if (!r) return `<div class="relic-slot"><div style="font-size:22px;opacity:0.35;">🏆</div><div class="muted">${isEn ? 'Empty Shelf Slot' : 'Estante Vacío'} #${i + 1}</div><div class="muted" style="font-size:11px;">${isEn ? 'Find rare relics inside auction safes' : 'Encuentra reliquias en cajas fuertes'}</div></div>`;
          return `<div class="relic-slot filled"><div style="font-size:26px;">${r.icon}</div><div style="font-weight:700;font-size:13px;">${escapeHtmlStr(r.name)}</div><div class="tag tag-relic">${escapeHtmlStr(r.bonusText)}</div><button class="btn btn-sm" onclick="removeRelic(${i}); closeModal(); openRelicsModal();">${isEn ? 'Liquidate' : 'Liquidar'}</button></div>`;
        }).join('')}
      </div>
      <button class="btn btn-gold btn-lg" style="width:100%;" onclick="closeModal()">${isEn ? 'Close' : 'Cerrar'}</button>
    </div>
  `);
}

function getRichestStandings() {
  const cn = getActiveCn();
  const entries = BOT_ROSTER.map(b => ({
    id: b.id,
    name: b.name,
    cash: Math.round(b.budgetMult * Math.max(1750, cn * 2.4)),
    isMe: false
  }));
  entries.push({
    id: 'player',
    name: `${t('youTag')} · ${G.hqName || t('hqDefaultName')}`,
    cash: Math.max(0, Math.round(G.money.toNumber())),
    isMe: true
  });
  entries.sort((a, b) => b.cash - a.cash);
  const myIndex = entries.findIndex(e => e.isMe);
  const total = entries.length;
  let start = Math.max(0, myIndex - 2);
  if (start + 3 > total) start = Math.max(0, total - 3);
  return {
    myRank: myIndex + 1,
    total,
    visible: entries.slice(start, start + 3).map((e, i) => ({ ...e, rank: start + i + 1 }))
  };
}

function renderHQ() {
  const curCh = G && G.story ? (G.story.chapter || 0) : 0;
  const selCh = Math.min(9, curCh);
  const rcv = document.getElementById('hq-room-canvas');
  if (rcv && typeof drawHqRoomScene === 'function') {
    drawHqRoomScene(rcv, {
      time: performance.now() / 1000,
      eraId: getEraCanvasId(),
      relics: G ? G.relics : [],
      shelfLabel: t('hqShelfLabel')
    });
  }

  const hqName = G.hqName || t('hqDefaultName');
  const ownSub = document.getElementById('hq-owner-sub');
  if (ownSub) ownSub.textContent = t('hqOwnerSub');
  const hqTitle = document.getElementById('hq-name-title');
  if (hqTitle) hqTitle.textContent = hqName;
  const renPill = document.getElementById('hq-rename-pill');
  if (renPill) renPill.textContent = hqName;
  const tierPill = document.getElementById('hq-tier-pill');
  if (tierPill) {
    tierPill.textContent = isPortUnlocked() ? t('tierEmpire') : (curCh >= 3 ? t('tierWarehouse') : t('tierGarage'));
  }

  const relOverlay = document.getElementById('hq-relics-overlay');
  if (relOverlay) {
    const equipped = (G.relics || []).map((r, i) => r ? { r, i } : null).filter(Boolean);
    relOverlay.innerHTML = equipped.map(({ r }) =>
      `<button class="hq-relic-badge" onclick="openRelicsModal()" title="${escapeHtmlStr(r.name)} (${escapeHtmlStr(r.bonusText)})">${r.icon}</button>`
    ).join('');
  }

  // 4 KPI Cards
  const kpiBought = document.getElementById('kpi-val-bought');
  if (kpiBought) kpiBought.textContent = String(G.stats.auctionsWon || 0);
  const netProfit = Math.round(G.stats.totalNetProfit || 0);
  const kpiProfit = document.getElementById('kpi-val-profit');
  if (kpiProfit) {
    kpiProfit.textContent = formatSignedDollar(netProfit).replace(/^\+/, '');
    if (netProfit > 0) kpiProfit.textContent = formatMoney(netProfit);
    kpiProfit.className = `kpi-value mono ${netProfit > 0 ? 'txt-emerald' : (netProfit < 0 ? 'txt-coral' : '')}`;
  }
  const bestDeal = Math.round(G.stats.bestDeal || 0);
  const kpiBest = document.getElementById('kpi-val-best');
  if (kpiBest) kpiBest.textContent = bestDeal > 0 ? formatMoney(bestDeal) : '—';
  const kpiCol = document.getElementById('kpi-val-col');
  if (kpiCol) kpiCol.textContent = `${G.discoveredItems.length}/${ITEM_CATALOG.length}`;

  // Top action buttons (Rescue/Bonus Ad + Fever x1.35 side-by-side)
  const topBtn = document.getElementById('hq-top-action-btn');
  if (topBtn) {
    const bail = needsBailout();
    topBtn.classList.toggle('bailout-urgent', bail);
    if (bail) {
      topBtn.textContent = `📺 ${t('bailoutUrgentBtn', { thr: formatMoney(getBailoutSpec().threshold) })}`;
    } else {
      topBtn.textContent = `📺 ${t('adBonusBtn', { amt: formatMoney(getHqAdCashBonus()) })}`;
    }
  }
  const feverBtn = document.getElementById('hq-fever-btn');
  if (feverBtn) {
    const active = G && G.feverTimer > 0;
    feverBtn.classList.toggle('active-fever', active);
    feverBtn.title = t('hqFeverTitle');
    feverBtn.textContent = active
      ? `🔥 ${t('hqFeverActive', { sec: Math.ceil(G.feverTimer) })}`
      : `⚡ ${t('hqFeverBtn')}`;
  }

  // Goal & Guided Story Checklist Card (Segundo 0)
  const goalCard = document.getElementById('hq-goal-card');
  if (goalCard) {
    const allDone = curCh >= STORY_DATA.length;
    const ch = STORY_DATA[selCh];
    const gate = getBossChallengeGate(selCh);
    const clues = G.story ? G.story.cluesFound.length : 0;
    const vo = G.vipOrder || (G.vipOrder = createVipOrder());
    const vipMult = getVipOrderMultiplier();
    const vipMultTxt = vipMult % 1 === 0 ? vipMult : vipMult.toFixed(2);
    const pb = getPrestigeBreakdown();

    const hasUpgradedSkill = Object.values(G.skills || {}).some(v => Number(v) > 0);
    const checklist = [
      { id: 'c1', done: (G.stats.auctionsPlayed || 0) >= 1, label: t('chk1'), act: "switchTab('auctions')" },
      { id: 'c2', done: (G.stats.itemsInspected || 0) >= 3, label: t('chk2'), act: "switchTab('auctions')" },
      { id: 'c3', done: (G.stats.profitAuctions || 0) >= 1, label: t('chk3'), act: "switchTab('auctions')" },
      { id: 'c4', done: hasUpgradedSkill, label: t('chk4'), act: "switchTab('skills')" },
      { id: 'c5', done: allDone || gate.canChallenge, label: t('chk5', { boss: escapeHtmlStr(ch.bossShort) }), act: gate.canChallenge ? `startBossDuel(${selCh})` : "switchTab('casa')" }
    ];
    let firstPendingIdx = checklist.findIndex(item => !item.done);
    if (firstPendingIdx === -1) firstPendingIdx = checklist.length - 1;
    const visibleSteps = checklist.slice(Math.max(0, Math.min(firstPendingIdx, checklist.length - 3)), Math.max(3, Math.min(checklist.length, firstPendingIdx + 3)));

    goalCard.innerHTML = `
      <div class="goal-head-row">
        <span class="card-micro-kicker">${t('goalKicker')} · ${t('capShort')} ${Math.min(10, curCh + 1)}/10 · ${t('hqGoalRoad')}</span>
        <div class="inline-actions">
          <button class="goal-story-link" onclick="switchTab('casa')">🏠 ${t('hqCasa')} (${curCh}/10)</button>
        </div>
      </div>
      <div class="hq-checklist">
        ${visibleSteps.map(st => {
          const isCur = !st.done && checklist[firstPendingIdx] && checklist[firstPendingIdx].id === st.id;
          return `<div class="hq-check-row ${st.done ? 'done' : (isCur ? 'current' : '')}">
            <div class="hq-check-left">
              <span>${st.done ? '✅' : (isCur ? '👉' : '⬜')}</span>
              <span style="overflow:hidden;text-overflow:ellipsis;">${st.label}</span>
            </div>
            ${isCur ? `<button class="hq-check-go" onclick="${st.act}">${t('chkGo')}</button>` : ''}
          </div>`;
        }).join('')}
      </div>
      ${allDone ? `<div class="goal-text">${t('goalDoneText')}</div>` : `
        <div class="goal-dots-row">
          <span>${escapeHtmlStr(getLocDisplayName(selCh))} · ${t('stageMissionsLbl')}: <strong>${gate.missionsCompleted}/4</strong></span>
          <div class="goal-dots">${gate.missions.map(m => `<span class="goal-dot ${m.done ? 'done' : ''}"></span>`).join('')}</div>
        </div>
      `}
      <div class="vip-inline-row">
        <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">💎 VIP: <strong class="txt-gold">${escapeHtmlStr(vo.itemName)}</strong> (x${vipMultTxt})</span>
        <button class="vip-reroll-mini" id="btn-vip-reroll" ${G.vipRefreshCd > 0 ? 'disabled' : ''} onclick="refreshVipOrder()">${G.vipRefreshCd > 0 ? `${G.vipRefreshCd.toFixed(0)}s` : '🔄'}</button>
      </div>
      ${allDone
        ? `<button class="goal-boss-btn" onclick="openPrestigeModal()">${t('prestigeNowBtn', { pp: pb.total })}</button>`
        : `<button class="goal-boss-btn" ${gate.canChallenge ? `onclick="startBossDuel(${selCh})"` : `onclick="switchTab('casa')"`}>${
            gate.canChallenge
              ? t('bossReadyBtn', { boss: escapeHtmlStr(ch.bossShort), rounds: gate.econ.rounds })
              : t('bossLockedBtn', { boss: escapeHtmlStr(ch.bossShort), done: gate.missionsCompleted, budget: formatMoney(gate.requiredBudget) })
          }</button>`}
    `;
  }

  // Richest in town Card
  const richestCard = document.getElementById('hq-richest-card');
  if (richestCard) {
    const st = getRichestStandings();
    richestCard.innerHTML = `
      <div class="richest-head">
        <span class="card-micro-kicker">${t('richestKicker')} · #${st.myRank}/${st.total}</span>
      </div>
      <div class="richest-list">
        ${st.visible.map(r => `
          <div class="richest-row ${r.isMe ? 'is-me' : ''}">
            <div class="richest-left">
              <span class="richest-rank">#${r.rank}</span>
              <canvas class="loc-rival-dot-cv richest-avatar-cv" data-seed="${r.id}" width="24" height="24"></canvas>
              <span class="richest-name">${escapeHtmlStr(r.name)}</span>
            </div>
            <span class="richest-cash">${formatMoney(r.cash)}</span>
          </div>
        `).join('')}
      </div>
    `;
    richestCard.querySelectorAll('.richest-avatar-cv').forEach(cv => {
      if (typeof drawHumanPortrait === 'function') drawHumanPortrait(cv, cv.dataset.seed, false);
    });
  }

  AdManager.syncVisibility();
}

let CASA_HOVER_SPOT = null;
function setCasaHoverSpot(spot) {
  CASA_HOVER_SPOT = spot || null;
  if (currentTab === 'casa') drawCasaRoomCanvasNow();
}

function drawCasaRoomCanvasNow(nowSec = performance.now() / 1000) {
  const cv = document.getElementById('casa-room-canvas');
  if (!cv || typeof drawCasaRoomScene !== 'function' || !G) return;
  const curCh = G.story ? (G.story.chapter || 0) : 0;
  const selCh = Math.min(9, curCh);
  const allDone = curCh >= STORY_DATA.length;
  const gate = !allDone ? getBossChallengeGate(selCh) : { canChallenge: false };
  const readyCount = MISSIONS_DEF.filter(m => !G.claimedMissions.includes(m.id) && m.check()).length;
  drawCasaRoomScene(cv, {
    time: nowSec,
    hoveredSpot: CASA_HOVER_SPOT,
    discoveredCount: G.discoveredItems ? G.discoveredItems.length : 0,
    relics: G.relics || [],
    readyMissions: readyCount,
    cluesCount: G.story ? G.story.cluesFound.length : 0,
    chapterNum: Math.min(10, curCh + 1),
    bossReady: !!gate.canChallenge,
    isEn: G.lang === 'en'
  });
}

function setCasaMissionFilter(filter) {
  CURRENT_MISSIONS_FILTER = filter || 'active';
  AudioFX.play('click'); Haptics.tap();
  if (document.getElementById('missions-modal')) openMissionsModal(CURRENT_MISSIONS_FILTER);
}

let selectedTimelineChapter = null;

function focusTimelineChapter(idx) {
  AudioFX.play('click'); Haptics.tap();
  if (idx >= STORY_DATA.length) {
    openPrestigeModal();
    return;
  }
  selectedTimelineChapter = idx;
  openStoryBoardModal();
}

function renderCasaView() {
  if (!G) return;
  const isEn = G.lang === 'en';
  const curCh = G.story ? (G.story.chapter || 0) : 0;
  const selCh = Math.min(9, curCh);
  const allDone = curCh >= STORY_DATA.length;
  const gate = !allDone ? getBossChallengeGate(selCh) : { canChallenge: false };
  const readyCount = MISSIONS_DEF.filter(m => !G.claimedMissions.includes(m.id) && m.check()).length;
  const claimedCount = G.claimedMissions ? G.claimedMissions.length : 0;
  const relicsCount = (G.relics || []).filter(Boolean).length;
  const discoveredCount = G.discoveredItems ? G.discoveredItems.length : 0;

  const metaBoard = document.getElementById('casa-meta-board');
  if (metaBoard) {
    metaBoard.textContent = allDone
      ? `10/10 · ${isEn ? 'Complete' : 'Completa'}`
      : (gate.canChallenge ? `⚔️ ${isEn ? 'Boss Ready' : 'Boss Listo'}` : `${t('capShort')} ${curCh + 1}/10`);
  }
  const metaFridge = document.getElementById('casa-meta-fridge');
  if (metaFridge) {
    metaFridge.textContent = readyCount > 0
      ? `${readyCount} ${isEn ? 'ready' : 'listas'} · ${claimedCount}/75`
      : `${claimedCount}/75`;
  }
  const metaShelf = document.getElementById('casa-meta-shelf');
  if (metaShelf) metaShelf.textContent = `${relicsCount}/4`;

  const metaBoxes = document.getElementById('casa-meta-boxes');
  if (metaBoxes) metaBoxes.textContent = `${discoveredCount}/112`;

  const metaMarcos = document.getElementById('casa-meta-marcos');
  if (metaMarcos) metaMarcos.textContent = t('casaTutorialBtn');

  const spotBoard = document.getElementById('casa-spot-board');
  if (spotBoard) spotBoard.classList.toggle('spot-alert', !!gate.canChallenge);

  const spotFridge = document.getElementById('casa-spot-fridge');
  if (spotFridge) spotFridge.classList.toggle('spot-alert', readyCount > 0);

  drawCasaRoomCanvasNow();
}

function getHaggleTrainingState(chIdx = (G && G.story ? (G.story.chapter || 0) : 0)) {
  const idx = Math.max(0, Math.min(9, Number(chIdx) || 0));
  const econ = getLocEconomy(idx);
  const raw = G && G.haggleTraining ? G.haggleTraining : { chapter: idx, level: 0, drillsWon: 0 };
  const level = raw.chapter === idx ? Math.max(0, Math.min(5, Number(raw.level) || 0)) : 0;
  const maxLevel = 5;
  const cost = level === 0 ? 0 : Math.max(25, Math.round(econ.C * (0.05 + level * 0.015)));
  return {
    chapter: idx,
    level,
    maxLevel,
    cost,
    budgetPct: level * 3,
    resalePct: level * 4,
    gavelBonusSec: Number((level * 0.20).toFixed(1))
  };
}

function getTotalBossBudgetMult(chIdx) {
  const treeMult = getSoftCappedStats().bossBudgetAdvantage;
  const train = getHaggleTrainingState(chIdx);
  return treeMult + (train.budgetPct / 100);
}

function getBossStrengthProfile(chIdx = (G && G.story ? (G.story.chapter || 0) : 0)) {
  const idx = Math.max(0, Math.min(9, Number(chIdx) || 0));
  const ch = STORY_DATA[idx] || STORY_DATA[0];
  const econ = getLocEconomy(idx);
  const train = getHaggleTrainingState(idx);
  const treeMult = getSoftCappedStats().bossBudgetAdvantage;
  const totalBudgetMult = treeMult + (train.budgetPct / 100);
  const bossPower = Math.min(100, Math.round(32 + idx * 6.4 + (ch.duelFakes || 1) * 2.5 + (ch.duelFlicker ? 4 : 0)));
  const totalBudgetPct = Math.round((totalBudgetMult - 1) * 100);
  const playerPower = Math.min(100, Math.round(bossPower * (0.86 + totalBudgetPct * 0.012 + train.resalePct * 0.008)));
  const threatLabel = idx >= 8 ? t('bossThreatImp') : (idx >= 5 ? t('bossThreatElite') : (idx >= 2 ? t('bossThreatHigh') : t('bossThreatMod')));
  return {
    chIdx: idx,
    bossName: ch.bossName,
    bossShort: ch.bossShort,
    bossRule: ch.bossRule,
    rounds: econ.rounds,
    fakes: ch.duelFakes || 1,
    bossBudget: econ.B,
    playerBudget: Math.round(econ.B * totalBudgetMult),
    bossPower,
    playerPower,
    totalBudgetPct,
    threatLabel,
    training: train
  };
}

function buildHaggleDrillScenario(chIdx, level) {
  const isEn = G && G.lang === 'en';
  const ch = STORY_DATA[chIdx] || STORY_DATA[0];
  const econ = getLocEconomy(chIdx);
  const variant = (chIdx + level) % 3;
  const scenarios = [
    {
      prompt: isEn
        ? `${ch.bossShort} smirks over a shiny vault in Round 2 (known Trap Round). "Looks like a jackpot—let's run it up!" What is your haggling read?`
        : `${ch.bossShort} sonríe frente a un lote brillante en Ronda 2 (ronda trampa). "¡Parece un tesoro seguro, sube si te atreves!" ¿Cómo reaccionas?`,
      options: [
        {
          title: isEn ? '🎯 Bait once with flashlight check, then Pass' : '🎯 Comprobar con linterna, subirle una puja y Pasar',
          sub: isEn ? 'Force the Boss to burn closed budget on a fake lot.' : 'Obligas al Boss a quemar su presupuesto cerrado en un lote trampa.',
          ok: true,
          fb: isEn ? 'Spot on! Making the Boss overpay on traps flips Net Profit in your favor.' : '¡Lectura perfecta! Hacer que el Boss pague de más en trampas te da la delantera en Balance Neto.'
        },
        {
          title: isEn ? '💸 Bid 75% of your duel cash immediately' : '💸 Pujar el 75% de tu presupuesto nada más abrir',
          sub: isEn ? 'Out-muscle the Boss without inspecting.' : 'Intentar intimidar al Boss a ciegas sin usar la linterna.',
          ok: false,
          fb: isEn ? 'Marcos: Careless! Overpaying on unverified lots drains your closed tournament budget.' : 'Marcos: ¡Error! Pujar a ciegas en rondas intermedias te hace caer en sus lotes trampa.'
        },
        {
          title: isEn ? '💤 Pass immediately before inspecting anything' : '💤 Pasar al instante sin iluminar ningún objeto',
          sub: isEn ? 'Save 100% cash and let the Boss take it at starting bid.' : 'Dejar que el Boss se lo lleve por la puja mínima sin verificar si era auténtico.',
          ok: false,
          fb: isEn ? 'Marcos: If the lot turns out real, the Boss scores cheap Net Profit! Always sweep first.' : 'Marcos: Si el lote resulta bueno, le regalas ganancia neta barata al Boss. ¡Ilumina siempre primero!'
        }
      ]
    },
    {
      prompt: isEn
        ? `Final Round vs ${ch.bossShort} (${econ.rounds}R). The gavel timer is tight (${(ch.duelGavelMax || 3.8).toFixed(1)}s). How do you close the deal?`
        : `Ronda Final contra ${ch.bossShort} (${econ.rounds}R). El martillo cae rápido (${(ch.duelGavelMax || 3.8).toFixed(1)}s). ¿Cómo rematas la puja?`,
      options: [
        {
          title: isEn ? '⏱️ Pace min-bids just under real value & watch gavel' : '⏱️ Marcar pujas mínimas medidas por debajo del valor real',
          sub: isEn ? 'Keep Net Profit positive while pressuring their remaining cash.' : 'Mantienes tu Balance Neto en positivo mientras exprimes su caja restante.',
          ok: true,
          fb: isEn ? 'Sharp discipline! Controlled increments squeeze every dollar of margin.' : '¡Templanza de maestro! Ajustar tus pujas al valor real maximiza tu Balance Neto.'
        },
        {
          title: isEn ? '🔥 Smash custom all-in bid well above lot value' : '🔥 Meter puja personalizada muy por encima del valor del lote',
          sub: isEn ? 'Win the round at any cost.' : 'Ganar la ronda a cualquier precio aunque dé pérdida.',
          ok: false,
          fb: isEn ? 'Marcos: Winning a round with negative Net Profit helps the Boss win the tiebreaker!' : 'Marcos: ¡Cuidado! Ganar una ronda perdiendo dinero empeora tu Balance Neto final.'
        },
        {
          title: isEn ? '🚪 Walk away even with big cash lead on a clean lot' : '🚪 Retirarte en un lote limpio teniendo ventaja de caja',
          sub: isEn ? 'Give up the final high-value items.' : 'Ceder gratis las piezas estrella de la ronda final.',
          ok: false,
          fb: isEn ? 'Marcos: In the final round you must convert your budget edge into real Net Profit!' : 'Marcos: ¡En la ronda final debes aprovechar tu ventaja de presupuesto en lotes limpios!'
        }
      ]
    },
    {
      prompt: isEn
        ? `Across ${econ.rounds} closed rounds, ${ch.bossShort} tries to push prices up early. How do you protect your duel edge?`
        : `Durante las ${econ.rounds} rondas cerradas, ${ch.bossShort} intenta inflar la puja desde el inicio. ¿Cuál es tu plan?`,
      options: [
        {
          title: isEn ? '🧮 Track Net Profit & save cash for clean high-margin lots' : '🧮 Calcular Balance Neto y reservar caja para lotes limpios',
          sub: isEn ? 'Let rivals bleed cash on mediocre lots.' : 'Dejas que el Boss gaste presupuesto en lotes mediocres y golpeas en los buenos.',
          ok: true,
          fb: isEn ? 'Master negotiator! Capital conservation wins multi-round Boss tournaments.' : '¡Negociación clínica! Guardar capital para lotes rentables decide el torneo.'
        },
        {
          title: isEn ? '🎲 Match every bid blindly to show dominance' : '🎲 Igualar cada puja a ciegas para demostrar fuerza',
          sub: isEn ? 'Never let the Boss lead a single second.' : 'No dejar que el Boss lidere ni una sola puja.',
          ok: false,
          fb: isEn ? 'Marcos: Ego bidding bankrupts you before the final round!' : 'Marcos: ¡Pujar por orgullo te deja sin reserva para las últimas rondas!'
        },
        {
          title: isEn ? '🔦 Skip scanning condition tags during inspection' : '🔦 Ignorar el estado de las piezas al inspeccionar',
          sub: isEn ? 'Mint and Damaged look the same anyway.' : 'Pensar que Impecable y Dañado valen lo mismo.',
          ok: false,
          fb: isEn ? 'Marcos: Condition shifts item value by ±20%! Knowing exact quality protects every bid.' : 'Marcos: ¡El estado cambia el valor un ±20%! Detectar calidad exacta marca la diferencia.'
        }
      ]
    }
  ];
  const base = scenarios[variant];
  const shift = (chIdx + level) % 3;
  const rotated = base.options.map((_, i) => base.options[(i + shift) % 3]);
  return { prompt: base.prompt, options: rotated };
}

let LAST_HAGGLE_FEEDBACK = null;
let HAGGLE_RETURN_TO_BOARD = false;
function openHaggleTrainingModal(chIdx = (G && G.story ? (G.story.chapter || 0) : 0), feedback = null, returnToBoard = HAGGLE_RETURN_TO_BOARD) {
  LAST_HAGGLE_FEEDBACK = feedback;
  HAGGLE_RETURN_TO_BOARD = !!returnToBoard;
  const prof = getBossStrengthProfile(chIdx);
  const tr = prof.training;
  const isEn = G && G.lang === 'en';
  const scenario = buildHaggleDrillScenario(chIdx, tr.level);
  const costLabel = tr.cost <= 0 ? t('haggleCostFree') : formatMoney(tr.cost);
  const canAfford = tr.cost <= 0 || G.money.gte(tr.cost);
  const closeOrBackFn = HAGGLE_RETURN_TO_BOARD ? 'openStoryBoardModal()' : 'closeModal()';
  const closeOrBackLbl = HAGGLE_RETURN_TO_BOARD ? (isEn ? '‹ Back to Board' : '‹ Volver al Tablón') : t('menuClose');

  AudioFX.play('click'); Haptics.tap();
  openModal(`
    <div class="haggle-drill-box" data-testid="haggle-training-modal">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <h2 style="margin:0;color:var(--gold);">${t('haggleModalTitle')}</h2>
          <div class="muted">${t('haggleModalSub', { boss: escapeHtmlStr(prof.bossShort) })}</div>
        </div>
        <button class="btn btn-sm" onclick="${closeOrBackFn}">✕</button>
      </div>

      <div class="haggle-drill-stats">
        <div class="haggle-stat-cell">
          <span>${isEn ? 'Training Lv.' : 'Nivel Entreno'}</span>
          <strong class="txt-gold">${tr.level} / ${tr.maxLevel}</strong>
        </div>
        <div class="haggle-stat-cell">
          <span>${isEn ? 'Duel Budget Edge' : 'Ventaja Caja'}</span>
          <strong class="txt-emerald">+${prof.totalBudgetPct}%</strong>
        </div>
        <div class="haggle-stat-cell">
          <span>${isEn ? 'Boss Appraisal' : 'Tasación Boss'}</span>
          <strong class="txt-cyan">+${tr.resalePct}% · +${tr.gavelBonusSec.toFixed(1)}s</strong>
        </div>
      </div>

      <div class="boss-rule-card">
        <strong style="color:var(--gold);">${escapeHtmlStr(prof.bossName)}</strong>
        <div class="muted" style="margin-top:2px;">${escapeHtmlStr(prof.bossRule)}</div>
      </div>

      <div class="boss-rule-card" style="border-color:rgba(56,189,248,0.45);">
        <strong>🧢 Marcos:</strong>
        <div style="margin-top:4px;font-size:13px;line-height:1.45;">${escapeHtmlStr(scenario.prompt)}</div>
      </div>

      ${feedback ? `<div class="haggle-drill-feedback ${feedback.ok ? 'ok' : 'warn'}">${escapeHtmlStr(feedback.msg)}</div>` : ''}

      ${tr.level >= tr.maxLevel
        ? `<button class="btn btn-emerald btn-lg" onclick="${closeOrBackFn}">${HAGGLE_RETURN_TO_BOARD ? closeOrBackLbl : t('bossTrainMaxed')}</button>`
        : `<div class="haggle-options-list">
            ${scenario.options.map((opt, idx) => `
              <button class="haggle-opt-btn" ${canAfford ? '' : 'disabled'} onclick="submitHaggleTrainingChoice(${chIdx}, ${idx})">
                <strong>${escapeHtmlStr(opt.title)}</strong>
                <span>${escapeHtmlStr(opt.sub)}</span>
              </button>
            `).join('')}
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;">
            <span class="muted">${isEn ? 'Session fee' : 'Coste de sesión'}: <strong class="${canAfford ? 'txt-gold' : 'txt-coral'}">${costLabel}</strong></span>
            <button class="btn btn-sm" onclick="${closeOrBackFn}">${closeOrBackLbl}</button>
          </div>`}
    </div>
  `);
}

function submitHaggleTrainingChoice(chIdx, optIdx) {
  const prof = getBossStrengthProfile(chIdx);
  const tr = prof.training;
  if (tr.level >= tr.maxLevel) return;
  if (tr.cost > 0 && G.money.lt(tr.cost)) {
    AudioFX.play('error'); Haptics.fail();
    showFloat(window.innerWidth / 2, 120, `Necesitas ${formatMoney(tr.cost)}`, '#ef4444');
    return;
  }
  const scenario = buildHaggleDrillScenario(chIdx, tr.level);
  const picked = scenario.options[optIdx];
  if (!picked) return;

  if (!picked.ok) {
    AudioFX.play('error'); Haptics.fail();
    openHaggleTrainingModal(chIdx, { ok: false, msg: picked.fb });
    return;
  }

  if (tr.cost > 0) G.money = G.money.sub(new BigNum(tr.cost, 0));
  const nextLvl = Math.min(5, tr.level + 1);
  G.haggleTraining = {
    chapter: prof.chIdx,
    level: nextLvl,
    drillsWon: ((G.haggleTraining && G.haggleTraining.drillsWon) || 0) + 1
  };
  AudioFX.play('levelup'); Haptics.win();
  showFloat(window.innerWidth / 2, 110, `🗣️ ${nextLvl}/5 · +3% Caja · +4% Tasación`, '#10b981');
  saveGame(true);
  renderHQ();
  if (currentTab === 'casa') renderCasaView();
  updateUI();
  openHaggleTrainingModal(chIdx, { ok: true, msg: picked.fb });
}

function openStoryEndingModal(endingId) {
  const isLegal = endingId === 'legal_empire';
  const en = G.lang === 'en';
  openModal(`
    <div style="text-align:center;">
      <div style="font-size:48px;">${isLegal ? '⚖️🏛️' : '🕶️👑'}</div>
      <span class="tag ${isLegal ? 'tag-rare' : 'tag-fake'}">${en ? 'CAMPAIGN 10/10 COMPLETE' : 'CAMPAÑA 10/10 COMPLETADA'} (${isLegal ? (en ? 'LEGAL KARMA' : 'KARMA LEGAL') : (en ? 'STREET KARMA' : 'KARMA CALLEJERO')})</span>
      <h2 style="margin:8px 0 6px;color:${isLegal ? 'var(--emerald)' : 'var(--gold)'};">
        ${isLegal ? (en ? 'The UnderG Certified Empire' : 'El Imperio Certificado UnderG') : (en ? 'King of the UnderG Syndicate' : 'El Rey del Sindicato UnderG')}
      </h2>
      <p class="muted" style="line-height:1.55;">
        ${isLegal
          ? (en ? 'You defeated The Architect in the Imperial Auction, clearing your father\'s name with the Trade Legacy and Master Watch on the podium.' : 'Has derrotado a El Arquitecto en la Subasta Imperial limpiando el honor de tu padre con el Legado Comercial y el Reloj Maestro sobre el estrado.')
          : (en ? 'From $500 in Garages to defeating The Architect at the Imperial Auction, the entire underground circuit answers to your gavel.' : 'Desde 500 $ en Garajes hasta derrotar a El Arquitecto en la Subasta Imperial, todo el circuito clandestino obedece tu martillo.')}
      </p>
      <div class="card" style="background:#111421;margin:10px 0;">
        <div class="stat-row"><span>${en ? '🏆 Trophy Unlocked' : '🏆 Trofeo Desbloqueado'}</span><strong class="txt-gold">${en ? 'Trade Legacy' : 'Legado Comercial'}</strong></div>
        <div class="stat-row"><span>${en ? '⌚ Imperial Relic' : '⌚ Reliquia Imperial'}</span><strong class="txt-gold">${en ? 'Father\'s Master Watch' : 'Reloj Maestro del Padre'}</strong></div>
        <div class="stat-row"><span>${en ? '⭐ Era Prestige' : '⭐ Prestigio de Era'}</span><strong class="txt-purple">${en ? 'UNLOCKED!' : '¡DESBLOQUEADO!'}</strong></div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn btn-purple flex-1" onclick="openStoryBoardModal()">${en ? '🕵️ View Journal (10/10)' : '🕵️ Ver Tablón (10/10)'}</button>
        <button class="btn btn-gold flex-1" onclick="closeModal(); openPrestigeModal();">${en ? '⭐ Go to Prestige' : '⭐ Ir a Prestigio'}</button>
      </div>
    </div>
  `);
}

function launchCurrentBossDuel() {
  const chIdx = Math.min(STORY_DATA.length - 1, G.story.chapter);
  const gate = getBossChallengeGate(chIdx);
  if (!gate.canChallenge) {
    AudioFX.play('error'); Haptics.fail();
    showFloat(window.innerWidth / 2, 120, `🔒 Completa 4/4 misiones y reúne ${formatMoney(gate.requiredBudget)}`, '#ef4444');
    return;
  }
  closeModal();
  startBossDuel(chIdx);
}

function openStoryBoardModal() {
  HAGGLE_RETURN_TO_BOARD = false;
  AudioFX.play('click'); Haptics.tap();
  const en = G && G.lang === 'en';
  const chIdx = Math.min(STORY_DATA.length - 1, G.story.chapter);
  const ch = STORY_DATA[chIdx];
  const allDone = G.story.chapter >= STORY_DATA.length;
  const karma = getKarmaAlignment();
  const valBonus = Math.round((getKarmaValueMult() - 1) * 100);
  const bmDisc = Math.round(getKarmaBlackMarketDiscount() * 100);

  const prepProfile = getBossStrengthProfile(chIdx);
  const prepCostTxt = prepProfile.training.cost <= 0 ? t('haggleCostFree') : formatMoney(prepProfile.training.cost);
  const trainBtnHtml = allDone
    ? ''
    : (prepProfile.training.level >= prepProfile.training.maxLevel
        ? `<button class="btn btn-emerald btn-sm" disabled>${t('bossTrainMaxed')}</button>`
        : `<button class="btn btn-gold btn-sm" onclick="openHaggleTrainingModal(${chIdx}, null, true)">${prepProfile.training.cost <= 0 ? t('bossTrainBtnFree') : t('bossTrainBtn', { cost: prepCostTxt })}</button>`);

  const bossPrepHtml = allDone
    ? `<div class="casa-boss-prep-card"><div class="boss-prep-edge-txt">${t('bossTrainAllDone')}</div></div>`
    : `<div class="casa-boss-prep-card" data-testid="casa-boss-prep">
        <div class="boss-prep-head">
          <span class="boss-prep-title">${t('bossPrepTitle', { boss: escapeHtmlStr(prepProfile.bossShort) })}</span>
          <span class="boss-prep-threat ${prepProfile.totalBudgetPct > 0 ? 'edged' : ''}">${escapeHtmlStr(prepProfile.threatLabel)} · ${prepProfile.bossPower}/100</span>
        </div>
        <div class="boss-power-meters">
          <div class="boss-meter-col">
            <div class="boss-meter-lbl"><span>${t('bossStrengthLbl')}</span><strong>${formatMoney(prepProfile.bossBudget)} · ${prepProfile.rounds}R</strong></div>
            <div class="boss-meter-track"><div class="boss-meter-fill boss-fill" style="width:${prepProfile.bossPower}%;"></div></div>
          </div>
          <div class="boss-meter-col">
            <div class="boss-meter-lbl"><span>${t('bossPlayerEdgeLbl')}</span><strong>${formatMoney(prepProfile.playerBudget)} (+${prepProfile.totalBudgetPct}%)</strong></div>
            <div class="boss-meter-track"><div class="boss-meter-fill player-fill" style="width:${prepProfile.playerPower}%;"></div></div>
          </div>
        </div>
        <div class="boss-prep-foot">
          <span class="boss-prep-edge-txt">${t('bossTrainEdgeSummary', { lvl: prepProfile.training.level, bPct: prepProfile.training.budgetPct, rPct: prepProfile.training.resalePct, gSec: prepProfile.training.gavelBonusSec.toFixed(1) })}</span>
          ${trainBtnHtml}
        </div>
      </div>`;

  let chapterActionsHtml = '';
  if (!allDone) {
    const gate = getBossChallengeGate(chIdx);
    const decisionPending = ch.decision && (!G.story.decisionsMade || G.story.decisionsMade[ch.id] === undefined) && gate.alreadyDefeated;
    chapterActionsHtml = `
      <div class="card" style="background:#121524;border-color:var(--gold);">
        <div class="card-header">
          <span class="card-title">📌 ${en ? 'Ch.' : 'Cap.'} ${ch.num}/10: ${gate.econ.name}</span>
          <span class="tag ${gate.canChallenge ? 'tag-relic' : 'tag-epic'}">${gate.canChallenge ? (en ? `⚔️ BOSS READY (${gate.econ.rounds} Rounds)` : `⚔️ JEFE LISTO (${gate.econ.rounds} Rondas)`) : `🔒 ${gate.missionsCompleted}/4 ${en ? 'Missions' : 'Misiones'}`}</span>
        </div>
        <div class="muted">${ch.subtitle}</div>
        <div class="stage-missions-grid">
          ${gate.missions.map(m => `<div class="stage-mission-pill ${m.done ? 'done' : ''}"><span>${m.done ? '✅' : '⏳'} ${m.title}</span><strong>${m.cur}/${m.target}</strong></div>`).join('')}
        </div>
        <div class="stat-row" style="margin-top:6px;">
          <span>💼 ${en ? `Boss Tournament Budget (${gate.econ.rounds} rounds):` : `Presupuesto Torneo Jefe (${gate.econ.rounds} rondas):`}</span>
          <strong class="${gate.budgetOk ? 'txt-emerald' : 'txt-gold'}">${formatMoney(G.money)} / ${formatMoney(gate.requiredBudget)}</strong>
        </div>
        ${decisionPending ? `<button class="btn btn-purple btn-sm" style="margin-top:4px;" onclick="closeModal(); triggerStoryDecision(${ch.id})">⚖️ ${en ? `Moral Choice Ch. ${ch.num}` : `Decisión Moral Cap. ${ch.num}`}</button>` : ''}
        <button class="btn ${gate.canChallenge ? 'boss-duel-btn' : ''} btn-lg" style="margin-top:6px;" ${gate.canChallenge ? '' : 'disabled'} onclick="launchCurrentBossDuel()">
          ${gate.canChallenge
            ? (en ? `⚔️ CHALLENGE ${ch.bossName.toUpperCase()} (${gate.econ.rounds} ROUNDS • ${formatMoney(gate.requiredBudget)})` : `⚔️ DESAFIAR A ${ch.bossName.toUpperCase()} (${gate.econ.rounds} RONDAS • ${formatMoney(gate.requiredBudget)})`)
            : (en ? `🔒 BOSS LOCKED (${gate.missionsCompleted}/4 Missions • ${formatMoney(gate.requiredBudget)} cash)` : `🔒 JEFE BLOQUEADO (${gate.missionsCompleted}/4 Misiones • ${formatMoney(gate.requiredBudget)} en caja)`)}
        </button>
      </div>
      ${bossPrepHtml}
    `;
  } else {
    chapterActionsHtml = `
      <div class="card" style="background:#0f261e;border-color:var(--emerald);">
        <div class="card-title">🏆 ${en ? 'Campaign 10/10 Complete' : 'Campaña 10/10 Completada'} (${G.story.endingId === 'legal_empire' ? (en ? 'Legal Ending ⚖️' : 'Final Legal ⚖️') : (en ? 'Street Ending 🕶️' : 'Final Callejero 🕶️')})</div>
        <div class="muted">${en ? 'You defeated all 10 Bosses up to Imperial Auction. Prestige to start the next Era!' : 'Has vencido a los 10 Jefes hasta Subasta Imperial. ¡Prestigia para iniciar la siguiente Era!'}</div>
      </div>
      ${bossPrepHtml}
    `;
  }

  openModal(`
    <div id="story-board-modal">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <div>
          <h2 style="margin:0;color:var(--gold);">🕵️ ${en ? 'UnderG 10-Chapter Campaign' : 'Campaña 10 Capítulos UnderG'}</h2>
          <div class="muted">${en ? 'Clear 4 missions and save 3.5×Cₙ at each location to challenge its Boss (3 to 5 closed rounds).' : 'Supera 4 misiones y reúne 3.5×Cₙ en cada ubicación para retar a su Boss (3 a 5 rondas cerradas).'}</div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <span class="tag tag-epic">${Math.min(G.story.chapter, STORY_DATA.length)} / 10 ${en ? 'Ch.' : 'Cap.'}</span>
          <button class="btn btn-sm" onclick="closeModal()" aria-label="${en ? 'Close board' : 'Cerrar tablón'}">✕</button>
        </div>
      </div>

      <div class="karma-meter-card">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:700;gap:6px;flex-wrap:wrap;">
          <span style="color:#fca5a5;">🕶️ ${en ? 'Street (-100)' : 'Callejero (-100)'}</span>
          <span class="txt-gold">${karma.icon} Karma: ${karma.k > 0 ? '+' + karma.k : karma.k} (${karma.label})</span>
          <span style="color:#6ee7b7;">⚖️ Legal (+100)</span>
        </div>
        <div class="karma-track"><div class="karma-marker" style="left:${karma.pct}%;"></div></div>
        <div class="muted" style="font-size:12px;">
          ${en ? 'Current effect:' : 'Efecto actual:'} ${valBonus > 0 ? `<strong class="txt-emerald">+${valBonus}% ${en ? 'Appraisal & Lot Value (Legal)' : 'Valor en Tasación/Lotes (Legal)'}</strong>` : (bmDisc > 0 ? `<strong class="txt-coral">-${bmDisc}% ${en ? 'Training Cost (Street)' : 'Coste en Entreno (Callejero)'}</strong>` : (en ? 'Balanced (make moral choices to unlock bonuses)' : 'Equilibrado (toma decisiones morales para activar bonos)'))}
        </div>
      </div>

      ${chapterActionsHtml}

      <div class="corkboard-wrap">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="color:#fef3c7;font-family:var(--font-display);font-size:13px;">📌 ${G.lang === 'en' ? 'PINNED CLUES' : 'PISTAS CLAVADAS'} (${G.story.cluesFound.length} / 10)</strong>
          <span class="tag tag-relic">${G.story.bossesDefeated.length} / 10 ${G.lang === 'en' ? 'Bosses' : 'Jefes'}</span>
        </div>
        <div class="clues-cork-grid">
          ${STORY_DATA.map(s => {
            const unlocked = G.story.cluesFound.includes(s.clueId);
            return `<div class="clue-pin-card ${unlocked ? '' : 'locked-clue'}">
              <div class="cork-pin"></div>
              <div style="font-size:12px;font-weight:700;opacity:0.8;">${G.lang === 'en' ? 'CLUE' : 'PISTA'} #${s.num} • ${unlocked ? (s.bossShort || s.bossName) : (G.lang === 'en' ? 'CH. ' : 'CAP. ') + s.num}</div>
              <div style="font-weight:700;font-size:14px;">${unlocked ? escapeHtmlStr(s.clueTitle) : (G.lang === 'en' ? '??? (Sealed file)' : '??? (Caso sellado)')}</div>
              <div style="font-size:12px;line-height:1.35;">${unlocked ? escapeHtmlStr(s.clueDesc) : (G.lang === 'en' ? `Defeat Ch. ${s.num} Boss to pin this clue.` : `Derrota al Boss del Cap. ${s.num} para clavar esta prueba.`)}</div>
            </div>`;
          }).join('')}
        </div>
      </div>

      <div class="stack-sm">
        ${STORY_DATA.map(s => {
          const done = s.id < G.story.chapter, active = s.id === G.story.chapter;
          const econ = getLocEconomy(s.id);
          return `<div class="story-chapter-card ${done ? 'done-ch' : (active ? 'active-ch' : '')}">
            <div style="flex:1;min-width:190px;">
              <div style="font-weight:700;font-size:14px;">${done ? '✅' : (active ? '🔥' : '🔒')} ${escapeHtmlStr(getLocDisplayName(s.id))} (C=${formatMoney(econ.C)})</div>
              <div class="muted" style="font-size:12px;">${G.lang === 'en' ? 'Boss' : 'Jefe'}: ${escapeHtmlStr(s.bossName)} • ${econ.rounds} ${G.lang === 'en' ? 'rounds' : 'rondas'} (${formatMoney(econ.B)})</div>
            </div>
            <span class="tag ${done ? 'tag-rare' : (active ? 'tag-relic' : 'tag-common')}">${done ? t('casaTierDone') : (active ? t('casaTierActive') : t('casaTierLocked'))}</span>
          </div>`;
        }).join('')}
      </div>

      <button class="btn btn-gold btn-lg" style="width:100%;" onclick="closeModal()">${t('menuClose')}</button>
    </div>
  `);
}
const openStoryModal = openStoryBoardModal;

function removeRelic(idx) {
  const rel = G.relics[idx]; if (!rel) return;
  G.relics[idx] = null;
  const relMult = getRelicEffectivenessMult();
  const baseAmt = Math.round(Math.max(getActiveCn() * 1.4, 2500 * getEraDifficultyFactor()) * relMult);
  const payout = new BigNum(baseAmt, 0).mul(getSaleMarginMult()).floor();
  const earned = addMoney(payout, true, true);
  AudioFX.play('cash'); Haptics.win(); spawnMoneyRain(24);
  showFloat(window.innerWidth / 2, 120, `🏆 ${rel.name} liquidada: +${formatMoney(earned)}`, '#eab308');
  saveGame(true);
  renderHQ(); updateUI();
}

/* ============================================================================
   7. SUBASTAS, CAJA FUERTE SIN TIEMPO (+ AD RETRY), 16 BOTS Y TORNEOS DE BOSS
   ============================================================================ */
var AUC = {
  active: false, loc: null, currentLotName: '', phase: 'inspect', inspectTimer: 0, inspectMax: 9, battery: 9, batteryMax: 9,
  items: [], pointer: { x: -500, y: -500, active: false }, scannerTimer: 0, sabotageTimer: 0, hypeUsed: false,
  xrayAdUsed: false, expertAdUsed: false, lastOutcomeWon: false,
  rivals: [], currentBid: new BigNum(0, 0), bidStep: new BigNum(0, 0), leader: null,
  gavelTimer: 0, gavelMax: 5.5, playerFolded: false, isShip: false, containers: 1, botTick: 0,
  shutterPos: 0.42, shutterTarget: 0.42, lastCustomMin: '', sparks: [], lastGavelStage: -1, lastImpactTime: -10,
  event: null, hasSafe: false, safePos: { nx: 0.78, ny: 0.70 }, safeMult: 2, safeRetried: false, time: 0, estMidVal: new BigNum(300, 0), activeScanTarget: null,
  hoveredItem: null, hoveredSafe: false,
  isBossDuel: false, bossChapter: -1, bossId: null, bossFlicker: false, isStoryNightDock: false,
  duel: null
};
let LAST_AUCTION_SUMMARY = null;
let PENDING_BOSS_DECISION_CH = null;
let PENDING_STAGE_INTRO_CH = null;

const LOC_PREVIEW_KEYS = [
  ['crt_tv', 'walkman', 'drill', 'toolbox'],
  ['nes', 'handheld', 'rc_car', 'robot'],
  ['welder', 'generator', 'chainsaw', 'jackhammer'],
  ['pocketwatch', 'painting', 'vase', 'violin'],
  ['compass', 'sextant', 'gramophone', 'spyglass'],
  ['chronograph', 'ring', 'bag', 'perfume'],
  ['ingot', 'chalice', 'crown', 'goldstatue'],
  ['amphora', 'katana', 'spyglass', 'armor'],
  ['server', 'thermal_cam', 'safe_mini', 'diamond'],
  ['sapphire_tiara', 'ruby_brooch', 'trophy', 'briefcase']
];

function scrollLocationsCarousel(dir) {
  const el = document.getElementById('locations-grid');
  if (!el) return;
  el.scrollBy({ left: (Number(dir) || 1) * 488, behavior: 'smooth' });
  AudioFX.play('click');
}

function renderLocations() {
  checkAuctionLevelUnlocks();
  const era = getCurrentEra();
  const curChapter = G && G.story ? (G.story.chapter || 0) : 0;
  const grid = document.getElementById('locations-grid');
  if (!grid) return;

  grid.innerHTML = LOCATIONS.map(loc => {
    const locName = getLocDisplayName(loc.id);
    const econ = getLocEconomy(loc.id);
    const ch = STORY_DATA[loc.id];
    const unlocked = loc.id <= curChapter;
    const gate = getBossChallengeGate(loc.id);
    const estStart = new BigNum(Math.max(15, Math.round(econ.C * 0.10)), 0).floor();
    const valLo = new BigNum(Math.round(econ.C * 0.92), 0).floor();
    const valHi = new BigNum(Math.round(econ.C * 1.68), 0).floor();
    const prevBossName = loc.id > 0 && STORY_DATA[loc.id - 1] ? STORY_DATA[loc.id - 1].bossShort : '';
    const bossCleared = loc.id < curChapter;
    const previewKeys = LOC_PREVIEW_KEYS[loc.id] || LOC_PREVIEW_KEYS[0];
    const starsOn = Math.min(5, Math.max(1, Math.ceil(loc.num / 2)));
    const rivalSample = [0, 1, 2, 3, 4].map(off => BOT_ROSTER[(loc.id * 3 + off) % BOT_ROSTER.length]);

    let bossActionHtml = '';
    if (unlocked && ch) {
      if (bossCleared) {
        bossActionHtml = `<button class="btn-loc-boss" disabled>✅ ${escapeHtmlStr(ch.bossShort)}</button>`;
      } else {
        bossActionHtml = `<button class="btn-loc-boss ${gate.canChallenge ? 'ready' : ''}" ${gate.canChallenge ? '' : 'disabled'} onclick="startBossDuel(${loc.id})">
          ${gate.canChallenge
            ? t('bossReadyBtn', { boss: escapeHtmlStr(ch.bossShort), rounds: econ.rounds })
            : t('bossLockedBtn', { boss: escapeHtmlStr(ch.bossShort), done: gate.missionsCompleted, budget: formatMoney(econ.B) })}
        </button>`;
      }
    }

    return `<div class="loc-card ${unlocked ? '' : 'locked'}">
      <div class="loc-thumb-wrap">
        <canvas class="loc-thumb-canvas" data-loc-id="${loc.id}" width="226" height="148"></canvas>
      </div>
      <div class="loc-card-body">
        <h3 class="loc-card-title">${escapeHtmlStr(locName)}</h3>
        <div class="loc-stat-line"><span>${t('startingBid')}</span><strong>${formatMoney(estStart)}</strong></div>
        <div class="loc-stat-line"><span>${t('valueLabel')}</span><strong>${formatMoney(valLo)} – ${formatMoney(valHi)}</strong></div>
        <div class="loc-items-tray">
          ${previewKeys.map(k => `<canvas class="loc-mini-item-cv" data-key="${k}" width="38" height="34"></canvas>`).join('')}
        </div>
        <div class="loc-stars-row">
          <span class="muted">${t('raritiesLabel')}</span>
          <div class="loc-stars">${[1, 2, 3, 4, 5].map(s => `<span class="${s <= starsOn ? 'on' : ''}">★</span>`).join('')}</div>
        </div>
        <div class="loc-rivals-row">
          <span class="muted" style="font-size:12px;">${t('rivalsLabel')}</span>
          <div class="loc-rivals-avatars">
            ${rivalSample.map(rb => `<canvas class="loc-rival-dot-cv" data-seed="${rb.id}" width="24" height="24"></canvas>`).join('')}
          </div>
        </div>
        <div class="loc-actions-stack">
          <button class="btn-loc-go" ${unlocked ? `onclick="startAuction(${loc.id})"` : 'disabled'}>${t('goBtn')}</button>
          ${bossActionHtml}
        </div>
      </div>
      ${unlocked ? '' : `
        <div class="loc-lock-overlay">
          <div class="loc-lock-icon">🔒</div>
          <div class="loc-lock-title">${t('unlockReqTitle', { cap: loc.num })}</div>
          <div class="loc-lock-sub">${t('unlockReqSub', { boss: escapeHtmlStr(prevBossName || 'Boss') })}</div>
        </div>
      `}
    </div>`;
  }).join('');

  const eraId = getEraCanvasId();
  grid.querySelectorAll('.loc-thumb-canvas').forEach(cv => {
    if (typeof drawLocationThumbnail === 'function') drawLocationThumbnail(cv, Number(cv.dataset.locId) || 0, eraId);
  });
  grid.querySelectorAll('.loc-mini-item-cv').forEach(cv => {
    if (typeof drawItemIllustration === 'function') drawItemIllustration(cv.getContext('2d'), cv.dataset.key, 19, 17, 25, 0, null, false);
  });
  grid.querySelectorAll('.loc-rival-dot-cv').forEach(cv => {
    if (typeof drawHumanPortrait === 'function') drawHumanPortrait(cv, cv.dataset.seed, false);
  });

  AdManager.syncVisibility();
}

function generateWarehouseItems(loc, containersCount, ev, forcedEcon = null) {
  const econ = forcedEcon || getLocEconomy(loc.id);
  const count = loc.itemsCount[0] + Math.floor(Math.random() * (loc.itemsCount[1] - loc.itemsCount[0] + 1));
  const items = [];
  const isTrap = Boolean(loc.isTrapLot);
  const isBossRound = Boolean(loc.isBossRound);
  const lotScale = new BigNum(1, 0).mul(ev ? ev.valMult : 1);
  const saleScale = lotScale.mul(getSaleMarginMult());
  const rawLotMid = econ.C * (isTrap ? 0.34 : (0.98 + Math.random() * 0.28));
  const rawItems = []; let weightSum = 0;

  const detBonus = getSkillLvl('det_jackpot') * 0.015;
  const hasJackpot = !isTrap && Math.random() < (0.03 + detBonus);
  const jackpotIdx = hasJackpot ? Math.floor(Math.random() * count) : -1;

  // 35% de lotes normales incluyen un Tesoro Trampa (2.0 x Pn aparente: 60% real / 40% réplica)
  const hasTrapTreasure = !isTrap && !isBossRound && count >= 2 && Math.random() < 0.35;
  let trapTreasureIdx = -1;
  if (hasTrapTreasure) {
    const candidates = Array.from({ length: count }, (_, idx) => idx).filter(idx => idx !== jackpotIdx);
    trapTreasureIdx = candidates.length ? candidates[Math.floor(Math.random() * candidates.length)] : -1;
  }

  for (let i = 0; i < count; i++) {
    const entry = ITEM_CATALOG[Math.floor(Math.random() * ITEM_CATALOG.length)], cat = CATEGORIES[entry.cat];
    const cond = ITEM_CONDITIONS[Math.floor(Math.random() * ITEM_CONDITIONS.length)], r = Math.random();
    let rarity = 'common', rMult = 1; const isGR = ev && ev.id === 'goldrush';
    if ((r > 0.975 || (isGR && r > 0.90)) && econ.num >= 2) { rarity = 'relic'; rMult = 2.4; }
    else if ((r > 0.85 || (isGR && r > 0.62)) && econ.num >= 2) { rarity = 'epic'; rMult = 1.75; }
    else if (r > 0.66 || isGR) { rarity = 'rare'; rMult = 1.32; }
    const w = cat.mult * rMult * cond.mult * (0.72 + Math.random() * 0.56); weightSum += w; rawItems.push({ entry, cat, cond, rarity, w });
  }

  rawItems.forEach((rw, i) => {
    const isJackpot = i === jackpotIdx;
    const isTrapTreasure = i === trapTreasureIdx;
    const isMystery = !isJackpot && !isTrapTreasure && !isTrap && Math.random() < 0.30;
    const shareVal = (rw.w / weightSum) * rawLotMid;
    let rawLotVal = new BigNum(shareVal, 0).mul(lotScale);
    let val = new BigNum(shareVal, 0).mul(saleScale).mul(getCategoryMult(rw.cat.id));
    let isFake = false;
    let apparentValue = val.clone();

    if (isJackpot) {
      const jpVal = econ.C * (2.6 + Math.random() * 1.4);
      rawLotVal = new BigNum(jpVal, 0).mul(lotScale);
      val = new BigNum(jpVal, 0).mul(saleScale);
      apparentValue = val.clone();
      rw.rarity = 'relic';
    } else if (isTrapTreasure) {
      const trapAppRaw = econ.P * 2.0 * (0.94 + Math.random() * 0.14);
      apparentValue = new BigNum(Math.round(trapAppRaw), 0).mul(lotScale);
      const isAuthenticTrap = Math.random() < 0.60;
      rw.rarity = rw.rarity === 'common' ? 'rare' : rw.rarity;
      if (isAuthenticTrap) {
        rawLotVal = new BigNum(Math.round(trapAppRaw * (0.86 + Math.random() * 0.16)), 0).mul(lotScale);
        val = new BigNum(Math.round(trapAppRaw * (0.90 + Math.random() * 0.14)), 0).mul(saleScale).mul(getCategoryMult(rw.cat.id));
      } else {
        isFake = true;
        const fakeFloor = new BigNum(Math.max(20, Math.round(econ.C * 0.05)), 0);
        rawLotVal = BigNum.min(apparentValue.mul(0.14), BigNum.max(fakeFloor, apparentValue.mul(0.09))).floor();
        val = BigNum.min(apparentValue.mul(0.14), BigNum.max(fakeFloor, apparentValue.mul(0.09))).floor();
      }
    } else {
      const baseFakeTrigger = econ.num <= 4 ? 0.24 : 0.18;
      isFake = !isMystery && (rw.rarity !== 'common' || Math.random() < 0.22) && Math.random() < baseFakeTrigger;
      apparentValue = isTrap ? val.mul(3.4).floor() : val.clone();
      if (isFake) {
        const fakeFloor = new BigNum(Math.max(20, Math.round(econ.C * 0.05)), 0);
        rawLotVal = BigNum.min(rawLotVal.mul(0.14), BigNum.max(fakeFloor, rawLotVal.mul(0.09))).floor();
        val = BigNum.min(apparentValue.mul(0.14), BigNum.max(fakeFloor, apparentValue.mul(0.09))).floor();
      }
    }

    const cols = Math.min(4, Math.max(2, Math.ceil(Math.sqrt(count)))), col = i % cols, row = Math.floor(i / cols), totalRows = Math.max(1, Math.ceil(count / cols));
    const nx = Math.min(0.83, Math.max(0.17, 0.19 + ((col + 0.5) / cols) * 0.62 + (Math.random() - 0.5) * 0.04));
    const ny = Math.min(0.76, Math.max(0.54, 0.55 + ((row + 0.5) / totalRows) * 0.20 + (Math.random() - 0.5) * 0.025));
    items.push({
      id: i, key: rw.entry.key, name: rw.entry.name, catId: rw.cat.id, cat: rw.cat, condition: rw.cond, rarity: rw.rarity,
      isMystery, isJackpot, isTrapTreasure, isFake, fakeDetected: false, fakeRolled: false, storyFakeCounted: false, apparentValue, rawLotVal,
      biasFactor: (Math.random() - 0.5) * 1.4,
      nx, ny, value: val, revealed: false, scanProgress: 0, scanned: false, hyped: 1,
      relicData: rw.rarity === 'relic' && !isFake ? RELIC_POOL[Math.floor(Math.random() * RELIC_POOL.length)] : null
    });
  });

  // Separar ligeramente objetos grandes para evitar solapamiento visual
  for (let pass = 0; pass < 3; pass++) {
    for (let a = 0; a < items.length; a++) {
      for (let b = a + 1; b < items.length; b++) {
        const dx = items[b].nx - items[a].nx;
        const dy = items[b].ny - items[a].ny;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.13) {
          const push = (0.13 - dist) * 0.5;
          const ang = dist > 0.001 ? Math.atan2(dy, dx) : (a * 1.3);
          items[a].nx = Math.min(0.83, Math.max(0.17, items[a].nx - Math.cos(ang) * push));
          items[b].nx = Math.min(0.83, Math.max(0.17, items[b].nx + Math.cos(ang) * push));
          items[a].ny = Math.min(0.76, Math.max(0.54, items[a].ny - Math.sin(ang) * push * 0.45));
          items[b].ny = Math.min(0.76, Math.max(0.54, items[b].ny + Math.sin(ang) * push * 0.45));
        }
      }
    }
  }

  if (loc && loc.forcedFakes > 0) {
    let forced = 0;
    for (let i = 0; i < items.length && forced < loc.forcedFakes; i++) {
      const it = items[i];
      if (!it.isJackpot && !it.isMystery && !it.isFake) {
        it.isFake = true;
        it.relicData = null;
        it.apparentValue = it.value.mul(isTrap ? 3.2 : 1).floor();
        const fakeFloor = new BigNum(Math.max(20, Math.round(econ.C * 0.05)), 0);
        it.rawLotVal = BigNum.min(it.rawLotVal.mul(0.14), BigNum.max(fakeFloor, it.rawLotVal.mul(0.09))).floor();
        it.value = BigNum.min(it.apparentValue.mul(0.14), BigNum.max(fakeFloor, it.apparentValue.mul(0.09))).floor();
        forced++;
      }
    }
  }
  return items;
}

function getRivalLine(rival, type) {
  const isEn = typeof G !== 'undefined' && G && G.lang === 'en';
  if (!rival) return '';
  if (type === 'broke') return isEn ? (rival.brokeLineEn || rival.brokeLine || t('cmtBossBroke')) : (rival.brokeLine || t('cmtBossBroke'));
  return isEn ? (rival.bidLineEn || rival.bidLine || '') : (rival.bidLine || '');
}

function setRivalSpeech(rival, text, kind = 'bid', duration = 3.8) {
  if (!rival || !text) return;
  const nowT = (typeof AUC !== 'undefined' && AUC && typeof AUC.time === 'number') ? AUC.time : 0;
  const dur = Math.max(3.5, Number(duration) || 3.8);
  rival.lastMsg = text;
  rival.speechText = text;
  rival.speechKind = kind;
  rival.speechUntil = nowT + dur;
  rival.speechAt = nowT + Math.random() * 0.001;
  if (typeof AUC !== 'undefined' && AUC && AUC.active && typeof renderArenaStatic === 'function') {
    renderArenaStatic();
  }
}

function generateRandomRivals(loc, econ, ev, lotCtx = {}) {
  const pool = [...BOT_ROSTER].sort(() => Math.random() - 0.5).slice(0, 4);
  const persMap = {};
  RIVAL_PERSONALITIES.forEach(p => { persMap[p.id] = p; });
  const lotItems = Array.isArray(lotCtx.items) ? lotCtx.items : [];
  const realSum = lotItems.reduce((acc, it) => acc + it.rawLotVal.toNumber(), 0);
  const appSum = lotItems.reduce((acc, it) => acc + (it.apparentValue ? it.apparentValue.toNumber() : it.rawLotVal.toNumber()), 0);
  const hasSafe = Boolean(lotCtx.hasSafe);

  return pool.map((bot, idx) => {
    const basePers = persMap[bot.personalityId] || RIVAL_PERSONALITIES[0];
    const vipBonus = (ev && ev.id === 'vip' && idx === 0) ? 1.25 : 1;
    const budgetAmt = Math.max(20, Math.round(bot.budgetMult * econ.C * vipBonus));
    const perceivedBase = (econ.num <= 4 || bot.tier === 'standard')
      ? appSum
      : (realSum * 0.65 + appSum * 0.35);
    const pct = Math.max(0.80, Math.min(0.92, 0.80 + bot.aggro * 0.08 + Math.random() * 0.04));
    const safeMult = (bot.isGambler && hasSafe) ? 1.30 : 1.0;
    const maxBidAmt = Math.max(15, Math.min(budgetAmt, Math.round(Math.max(econ.C * 0.72, perceivedBase) * pct * safeMult)));
    return {
      idx,
      botId: bot.id,
      name: bot.name,
      avatar: bot.avatar,
      archetype: bot.archetype,
      tier: bot.tier,
      isGambler: Boolean(bot.isGambler),
      bidLine: bot.bidLine,
      bidLineEn: bot.bidLineEn,
      brokeLine: bot.brokeLine,
      brokeLineEn: bot.brokeLineEn,
      personality: { ...basePers, label: bot.archetype, aggro: bot.aggro, mult: bot.budgetMult },
      budget: new BigNum(budgetAmt, 0),
      initialBudget: new BigNum(budgetAmt, 0),
      maxBid: new BigNum(maxBidAmt, 0),
      out: false,
      lastMsg: '',
      speechText: '',
      speechKind: 'bid',
      speechUntil: 0,
      speechAt: 0,
      isVip: Boolean(ev && ev.id === 'vip' && idx === 0),
      isBoss: bot.tier === 'shark',
      bidAnim: 0
    };
  });
}

function startAuction(locId) {
  const curChapter = G && G.story ? (G.story.chapter || 0) : 0;
  const loc = LOCATIONS[locId];
  if (!loc) return;
  if (loc.id > curChapter) {
    AudioFX.play('error'); Haptics.fail();
    showFloat(window.innerWidth / 2, 120, `🔒 Derrota primero al Jefe del Cap. ${loc.id}`, '#ef4444');
    return;
  }
  const era = getCurrentEra(), locName = era.locNames[loc.id] || loc.name, containers = loc.isPort ? getShipContainerCount() : 1;
  const econ = getLocEconomy(loc.id);
  const startBidBase = new BigNum(Math.max(15, Math.round(econ.C * 0.10)), 0).floor();
  const bidStepBase = new BigNum(Math.max(10, Math.round(econ.C * 0.05)), 0).floor();
  if (G.money.lt(startBidBase)) {
    AudioFX.play('error'); Haptics.fail();
    if (AdManager.isEnabled()) {
      openOutOfCashAdModal(startBidBase, () => startAuction(locId));
    } else {
      showFloat(window.innerWidth / 2, 120, `Necesitas ${formatMoney(startBidBase)}`, '#ef4444');
    }
    return;
  }

  AudioFX.play('click'); Haptics.tap(); G.stats.auctionsPlayed++; MusicManager.play('auction_inspect', false);
  if (typeof window !== 'undefined' && window.BidEmpireAdBridge && window.BidEmpireAdBridge.gameplayStart) {
    window.BidEmpireAdBridge.gameplayStart();
  }
  const ev = Math.random() < 0.42 ? ROOM_EVENTS[Math.floor(Math.random() * ROOM_EVENTS.length)] : null;
  const hadSafeLast = Boolean(G.lastAuctionHadSafe);
  const safeProb = hadSafeLast ? 0 : Math.min(0.12, 0.07 + getSkillLvl('det_jackpot') * 0.015 + getSkillLvl('hyb_1_5') * 0.01);
  const hasSafe = Math.random() < safeProb;
  G.lastAuctionHadSafe = hasSafe;

  AUC.active = true; AUC.loc = loc; AUC.isShip = loc.isPort; AUC.containers = containers;
  AUC.isBossDuel = false; AUC.bossChapter = -1; AUC.bossId = null; AUC.bossFlicker = false; AUC.isStoryNightDock = false;
  AUC.duel = null;
  AUC.phase = 'inspect';
  AUC.batteryMax = 9 + getSkillLvl('insp_time') + getSkillLvl('battery_pack') * 2.5 + getLegacyLvl('leg_light') * 1.5;
  AUC.battery = AUC.batteryMax;
  AUC.inspectMax = AUC.batteryMax; AUC.inspectTimer = AUC.batteryMax;
  AUC.event = ev; AUC.hasSafe = hasSafe; AUC.safePos = { nx: 0.78, ny: 0.70 }; AUC.safeMult = Number((1.5 + Math.random() * 0.6).toFixed(2)); AUC.safeRetried = false;
  AUC.items = generateWarehouseItems(loc, containers, ev, econ);
  AUC.pointer = { x: -500, y: -500, handX: -500, handY: -500, isTouch: false, active: false };
  AUC.scannerTimer = 0; AUC.sabotageTimer = 0; AUC.hypeUsed = false; AUC.xrayAdUsed = false; AUC.expertAdUsed = false; AUC.lastOutcomeWon = false;
  AUC.currentBid = startBidBase; AUC.bidStep = BigNum.max(5, bidStepBase); AUC.leader = null;
  AUC.gavelTimer = 0; AUC.gavelMax = ((ev && ev.id === 'police') ? 2.75 : 5.5) + getSkillLvl('gavel_nerves') * 0.15; AUC.playerFolded = false; AUC.botTick = 0.65;
  AUC.shutterPos = 0.42; AUC.shutterTarget = 0.42; AUC.lastCustomMin = ''; AUC.sparks = []; AUC.lastGavelStage = -1; AUC.lastImpactTime = -10; AUC.activeScanTarget = null;
  AUC.estMidVal = new BigNum(econ.C, 0);
  AUC.rivals = generateRandomRivals(loc, econ, ev, { items: AUC.items, hasSafe }).slice(0, 3);

  document.getElementById('auction-selector').style.display = 'none';
  const arenaEl = document.getElementById('auction-arena');
  arenaEl.classList.add('active'); arenaEl.classList.remove('boss-arena-active');
  document.getElementById('arena-inspect-card').style.display = 'block';
  document.getElementById('arena-inspect-actions').style.display = 'flex';
  document.getElementById('arena-bid-card').style.display = 'none';
  document.getElementById('arena-bidding-ui').style.display = 'none';
  document.getElementById('arena-rivals-wrap').style.display = 'flex';
  document.getElementById('arena-result-ui').style.display = 'none';
  const duelBar = document.getElementById('arena-duel-bar');
  if (duelBar) duelBar.style.display = 'none';

  const unitLetter = String.fromCharCode(65 + (loc.id % 6));
  const unitNum = 10 + Math.floor(Math.random() * 89);
  const lotLabel = loc.isPort
    ? `${locName} (${containers}C)`
    : `${G.lang === 'en' ? 'Unit' : 'Unidad'} ${unitLetter}-${unitNum}`;
  AUC.currentLotName = lotLabel;

  const evBanner = document.getElementById('arena-event-banner');
  if (ev) {
    evBanner.classList.add('active');
    evBanner.innerHTML = `<span>${ev.icon} <strong>${ev.name}:</strong> ${ev.desc}${hasSafe ? ' • 🔒' : ''}</span>`;
    AudioFX.play('spark');
  } else if (hasSafe) {
    evBanner.classList.add('active');
    evBanner.innerHTML = `<span>🔒 <strong>${G.lang === 'en' ? 'Armored Safe inside!' : '¡Caja Fuerte blindada dentro!'}</strong></span>`;
  } else {
    evBanner.classList.remove('active');
  }

  const cntNum = document.getElementById('inspect-countdown-num');
  if (cntNum) cntNum.textContent = String(Math.ceil(AUC.battery));
  const bBar = document.getElementById('inspect-battery-bar');
  if (bBar) { bBar.style.width = '100%'; bBar.style.background = ''; }
  const ph = document.getElementById('arena-phase-pill');
  if (ph) { ph.className = 'phase-pill phase-inspect'; ph.textContent = t('phaseInspect'); }
  document.getElementById('canvas-hand-hint').classList.add('visible');

  if ((G.tutorialStep === 1 || G.tutorialStep === 2) && !G.tutorialDismissed) { G.tutorialStep = 2; renderMarcos(); }
  requestAnimationFrame(() => { resizeCanvas(); renderArenaStatic(); renderNotesStrip(); updateArenaDynamicUI(); updateSpotlight(); });
}

function computeBossRoundMaxBidClient({ realLotValue, apparentLotValue, isTrapLot, bossBudget, remainingRounds, chIdx, round }) {
  const maxSafeSpend = remainingRounds <= 1
    ? bossBudget
    : Math.round(bossBudget * Math.min(0.88, 0.56 + (round - 1) * 0.12));
  if (isTrapLot) {
    const baitFactor = 1.15 + ((chIdx % 3) * 0.08);
    const baitTarget = Math.round(Math.max(apparentLotValue, realLotValue * 1.45) * baitFactor);
    return Math.max(0, Math.min(bossBudget, maxSafeSpend, baitTarget));
  }
  const valFactor = Math.min(1.02, 0.85 + chIdx * 0.018);
  const healthyTarget = Math.round(realLotValue * valFactor);
  return Math.max(0, Math.min(bossBudget, maxSafeSpend, healthyTarget));
}

function formatSignedDollar(n) {
  const v = Math.round(Number(n) || 0);
  return `${v >= 0 ? '+' : '-'}${formatMoney(Math.abs(v))}`;
}

function renderBossDuelBar() {
  const bar = document.getElementById('arena-duel-bar');
  if (!bar) return;
  if (!AUC.active || !AUC.isBossDuel || !AUC.duel) {
    bar.style.display = 'none';
    return;
  }
  const d = AUC.duel;
  const ch = STORY_DATA[d.chIdx];
  const pMax = Math.max(1, d.playerInitialBudget || d.initialBudget || 1);
  const bMax = Math.max(1, d.initialBudget || 1);
  const pPct = Math.max(0, Math.min(100, Math.round((d.playerBudget / pMax) * 100)));
  const bPct = Math.max(0, Math.min(100, Math.round((d.bossBudget / bMax) * 100)));
  const pNet = d.playerNetProfit || 0;
  const bNet = d.bossNetProfit || 0;
  bar.style.display = 'grid';
  bar.innerHTML = `
    <div class="duel-budget-side">
      <div class="duel-budget-head">
        <span>🧑 Tú (Neto: <strong class="${pNet >= 0 ? 'txt-emerald' : 'txt-coral'}">${formatSignedDollar(pNet)}</strong>)</span>
        <strong class="txt-gold">${formatMoney(d.playerBudget)}</strong>
      </div>
      <div class="duel-budget-track">
        <div class="duel-budget-fill player-fill" style="width:${pPct}%"></div>
      </div>
    </div>
    <div class="duel-center-score">
      <div class="duel-round-pill">⚔️ RONDA ${d.round}/${d.totalRounds}</div>
      <div class="duel-score-pill">Ganancia Neta • Lotes ${d.playerWins}-${d.bossWins}</div>
      ${d.bossTrapsBought > 0 ? `<div class="txt-cyan" style="font-size:10px;">🪤 Boss Trampa: ${d.bossTrapsBought}</div>` : ''}
    </div>
    <div class="duel-budget-side boss-side">
      <div class="duel-budget-head">
        <span>👑 ${ch ? ch.bossShort : 'Jefe'} (Neto: <strong class="${bNet >= 0 ? 'txt-emerald' : 'txt-coral'}">${formatSignedDollar(bNet)}</strong>)</span>
        <strong class="txt-gold">${formatMoney(d.bossBudget)}</strong>
      </div>
      <div class="duel-budget-track">
        <div class="duel-budget-fill boss-fill" style="width:${bPct}%"></div>
      </div>
    </div>
  `;
}

function openBossPreTournamentModal(chIdx) {
  const ch = STORY_DATA[chIdx];
  const gate = getBossChallengeGate(chIdx);
  if (!ch || !ch.bossId || !gate.canChallenge) {
    AudioFX.play('error'); Haptics.fail();
    const msg = (G && G.lang === 'en')
      ? `🔒 Complete 4/4 missions and save ${formatMoney(gate.requiredBudget)}`
      : `🔒 Completa 4/4 misiones y reúne ${formatMoney(gate.requiredBudget)}`;
    showFloat(window.innerWidth / 2, 120, msg, '#ef4444');
    return;
  }
  const isEn = G && G.lang === 'en';
  const bossAdv = getTotalBossBudgetMult(chIdx);
  const playerDuelBudget = Math.round(gate.econ.B * bossAdv);
  AudioFX.play('click'); Haptics.tap();
  openModal(`
    <div class="boss-rules-modal" data-testid="boss-rules-modal">
      <div class="boss-rules-hero">
        <div style="font-size:36px;">⚔️</div>
        <div>
          <span class="tag tag-relic">${isEn ? `CH. ${ch.num}/10 • ${gate.econ.rounds} NET-PROFIT ROUNDS` : `CAP. ${ch.num}/10 • ${gate.econ.rounds} RONDAS POR GANANCIA NETA`}</span>
          <h2 style="margin:4px 0 2px;color:var(--gold);">${isEn ? 'Duel vs' : 'Torneo vs'} ${ch.bossName}</h2>
          <div class="muted">${ch.bossRule}</div>
        </div>
      </div>

      <div class="card" style="background:#111524;padding:10px;">
        <div style="font-weight:800;color:var(--cyan);margin-bottom:4px;">🧢 ${isEn ? 'MARCOS — FAIR & TRANSPARENT RULES:' : 'MARCOS — REGLAS JUSTAS Y TRANSPARENTES:'}</div>
        <div class="boss-rules-list">
          <div class="boss-rule-card">
            <strong>${isEn ? `Rule 1 — Closed Budget (${formatMoney(playerDuelBudget)})` : `Regla 1 — Presupuesto Cerrado (${formatMoney(playerDuelBudget)})`}</strong>
            <div class="muted">${isEn ? `Both start with a fixed budget. Cash <strong>does not refill</strong> across the ${gate.econ.rounds} rounds.` : `Ambos entráis con caja cerrada. El dinero <strong>no se regenera</strong> entre las ${gate.econ.rounds} rondas.`}</div>
          </div>
          <div class="boss-rule-card">
            <strong>${isEn ? 'Rule 2 — Highest Net Profit Wins (Real Value - Paid)' : 'Regla 2 — Gana quien sume más Ganancia Neta (Valor Real - Pagado)'}</strong>
            <div class="muted">${isEn ? '<strong>Passing never eliminates you in Round 1.</strong> Each lot adds (or subtracts if overpriced) to the buyer\'s net score.' : '<strong>Pasar nunca te elimina en Ronda 1.</strong> Cada lote suma (o resta si es caro) al marcador neto de quien lo compra.'}</div>
          </div>
          <div class="boss-rule-card rule-key">
            <strong style="color:var(--gold);">${isEn ? 'Rule 3 (Key) — Trap Units' : 'Regla 3 (La Clave) — Trasteros Trampa'}</strong>
            <div class="muted">${isEn ? 'Spot trap lots with your flashlight, <strong>bid up the Boss and hit Pass</strong>: the Boss falls negative and drains cash early.' : 'Detecta trasteros trampa con la linterna, <strong>súbele el precio al Boss y pulsa Pasar</strong>: el Boss caerá en negativo y quemará su caja antes del final.'}</div>
          </div>
        </div>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn btn-gold btn-lg flex-1" id="btn-confirm-boss-start" onclick="closeModal(); startBossDuel(${chIdx}, true);">⚔️ ${isEn ? 'START TOURNAMENT!' : '¡EMPEZAR TORNEO!'}</button>
        <button class="btn flex-1" onclick="closeModal()">${isEn ? 'Back' : 'Volver'}</button>
      </div>
    </div>
  `);
}

function startBossDuel(chIdx, skipRulesModal = false) {
  const ch = STORY_DATA[chIdx];
  const gate = getBossChallengeGate(chIdx);
  if (!ch || !ch.bossId || !gate.canChallenge) {
    AudioFX.play('error'); Haptics.fail();
    const msg = (G && G.lang === 'en')
      ? `🔒 Complete 4/4 missions and save ${formatMoney(gate.requiredBudget)}`
      : `🔒 Completa 4/4 misiones y reúne ${formatMoney(gate.requiredBudget)}`;
    showFloat(window.innerWidth / 2, 120, msg, '#ef4444');
    return;
  }
  if (!skipRulesModal) {
    openBossPreTournamentModal(chIdx);
    return;
  }

  if (currentTab !== 'auctions') switchTab('auctions');
  AudioFX.play('gavel'); Haptics.bid(); G.stats.auctionsPlayed++; MusicManager.play('boss_battle', true);

  const bossAdv = getTotalBossBudgetMult(chIdx);
  const playerDuelBudget = Math.round(gate.econ.B * bossAdv);
  AUC.duel = {
    chIdx,
    round: 1,
    totalRounds: gate.econ.rounds,
    playerBudget: playerDuelBudget,
    playerInitialBudget: playerDuelBudget,
    bossBudget: gate.econ.B,
    initialBudget: gate.econ.B,
    minNextReserve: Math.max(25, Math.round(gate.econ.C * 0.10)),
    playerNetProfit: 0,
    bossNetProfit: 0,
    playerWins: 0,
    bossWins: 0,
    bossTrapsBought: 0,
    lastRoundExplanation: '',
    results: []
  };
  startBossTournamentRound();
}

function startBossTournamentRound() {
  const d = AUC.duel;
  if (!d) return;
  if (typeof window !== 'undefined' && window.BidEmpireAdBridge && window.BidEmpireAdBridge.gameplayStart) {
    window.BidEmpireAdBridge.gameplayStart();
  }
  const ch = STORY_DATA[d.chIdx];
  const econ = getLocEconomy(d.chIdx);
  const baseLoc = LOCATIONS[ch.locId] || LOCATIONS[0];
  const isFinalRound = d.round === d.totalRounds;
  const isTrapRound = !isFinalRound && ((d.round === 2) || (d.totalRounds >= 4 && d.round === 3));
  const roundStartCost = Math.min(d.playerBudget, Math.max(15, Math.round(econ.C * 0.10)));
  const roundStep = Math.max(10, Math.round(econ.C * 0.06));

  const storyLoc = {
    ...baseLoc,
    isPort: false,
    fleetMult: 1,
    isBossRound: true,
    isTrapLot: isTrapRound,
    forcedFakes: isTrapRound ? 3 : (ch.duelFakes || 1)
  };

  AUC.active = true; AUC.loc = storyLoc; AUC.isShip = false; AUC.containers = 1;
  AUC.isBossDuel = true; AUC.bossChapter = d.chIdx; AUC.bossId = ch.bossId;
  AUC.bossFlicker = Boolean(ch.duelFlicker); AUC.isStoryNightDock = false;
  AUC.phase = 'inspect';
  AUC.batteryMax = 10 + getSkillLvl('insp_time') + getSkillLvl('battery_pack') * 2.5 + getLegacyLvl('leg_light') * 1.5;
  AUC.battery = AUC.batteryMax; AUC.inspectMax = AUC.batteryMax; AUC.inspectTimer = AUC.batteryMax;
  AUC.event = null;
  AUC.hasSafe = (ch.bossId === 'garrido' || d.chIdx === 4) && isFinalRound;
  AUC.safePos = { nx: 0.78, ny: 0.70 }; AUC.safeMult = 2.0; AUC.safeRetried = false;
  AUC.items = generateWarehouseItems(storyLoc, 1, null, econ);
  AUC.pointer = { x: -500, y: -500, handX: -500, handY: -500, isTouch: false, active: false };
  AUC.scannerTimer = 0; AUC.sabotageTimer = 0; AUC.hypeUsed = false; AUC.xrayAdUsed = false; AUC.expertAdUsed = false; AUC.lastOutcomeWon = false;
  AUC.currentBid = new BigNum(roundStartCost, 0);
  AUC.bidStep = new BigNum(roundStep, 0);
  AUC.leader = null;
  const duelTrain = getHaggleTrainingState(d.chIdx);
  AUC.gavelTimer = 0; AUC.gavelMax = (ch.duelGavelMax || 3.8) + duelTrain.gavelBonusSec; AUC.playerFolded = false; AUC.botTick = 0.60;
  AUC.shutterPos = 0.42; AUC.shutterTarget = 0.42; AUC.lastCustomMin = ''; AUC.sparks = []; AUC.lastGavelStage = -1; AUC.lastImpactTime = -10; AUC.activeScanTarget = null; AUC.hoveredItem = null; AUC.hoveredSafe = false;
  AUC.estMidVal = new BigNum(econ.C, 0);

  const realLotVal = Math.round(AUC.items.reduce((acc, it) => acc + it.value.toNumber(), 0));
  const apparentLotVal = Math.round(AUC.items.reduce((acc, it) => acc + (it.apparentValue ? it.apparentValue.toNumber() : it.value.toNumber()), 0));
  const bossMaxCap = computeBossRoundMaxBidClient({
    realLotValue: realLotVal,
    apparentLotValue: apparentLotVal,
    isTrapLot: isTrapRound,
    bossBudget: d.bossBudget,
    remainingRounds: d.totalRounds - d.round + 1,
    chIdx: d.chIdx,
    round: d.round
  });

  AUC.rivals = [{
    idx: 0,
    botId: ch.bossId,
    name: ch.bossName,
    avatar: '👑',
    bossId: ch.bossId,
    archetype: ch.bossTitle,
    tier: 'boss',
    isGambler: false,
    bidLine: isTrapRound ? I18N.es.cmtBossTrap : I18N.es.cmtBossCool,
    bidLineEn: isTrapRound ? I18N.en.cmtBossTrap : I18N.en.cmtBossCool,
    brokeLine: I18N.es.cmtBossBroke,
    brokeLineEn: I18N.en.cmtBossBroke,
    personality: { id: 'aggressive', label: ch.bossTitle, mult: 1.5, aggro: isTrapRound ? 0.94 : 0.86, color: '#facc15' },
    budget: new BigNum(d.bossBudget, 0),
    initialBudget: new BigNum(d.initialBudget, 0),
    maxBid: new BigNum(Math.max(roundStartCost, bossMaxCap), 0),
    out: false,
    lastMsg: `Caja: ${formatMoney(d.bossBudget)}`,
    speechText: '',
    speechKind: 'bid',
    speechUntil: 0,
    speechAt: 0,
    isVip: ch.bossId === 'montemar' || d.chIdx === 5,
    isBoss: true,
    bidAnim: 0
  }];

  document.getElementById('auction-selector').style.display = 'none';
  const arenaEl = document.getElementById('auction-arena');
  arenaEl.classList.add('active', 'boss-arena-active');
  document.getElementById('arena-inspect-card').style.display = 'block';
  document.getElementById('arena-inspect-actions').style.display = 'flex';
  document.getElementById('arena-bid-card').style.display = 'none';
  document.getElementById('arena-bidding-ui').style.display = 'none';
  document.getElementById('arena-rivals-wrap').style.display = 'flex';
  document.getElementById('arena-result-ui').style.display = 'none';

  const lotLabel = `⚔️ ${ch.bossShort} · R${d.round}/${d.totalRounds}`;
  AUC.currentLotName = lotLabel;

  const evBanner = document.getElementById('arena-event-banner');
  evBanner.classList.add('active');
  evBanner.innerHTML = isTrapRound
    ? `<span>🪤 <strong>R${d.round}/${d.totalRounds}:</strong> ¡Lote sospechoso! Infla el precio y pasa si es trampa.</span>`
    : `<span>⚔️ <strong>TORNEO (${d.round}/${d.totalRounds}):</strong> ${ch.bossShort}</span>`;

  const cntNum = document.getElementById('inspect-countdown-num');
  if (cntNum) cntNum.textContent = String(Math.ceil(AUC.battery));
  const bBar = document.getElementById('inspect-battery-bar');
  if (bBar) { bBar.style.width = '100%'; bBar.style.background = ''; }
  const ph = document.getElementById('arena-phase-pill');
  if (ph) { ph.className = 'phase-pill phase-inspect'; ph.textContent = t('phaseInspect'); }
  document.getElementById('canvas-hand-hint').classList.add('visible');

  renderBossDuelBar();
  requestAnimationFrame(() => { resizeCanvas(); renderArenaStatic(); renderNotesStrip(); updateArenaDynamicUI(); updateSpotlight(); });
}

function skipInspection() { if (AUC.active && AUC.phase === 'inspect') beginBiddingPhase(); }
function beginBiddingPhase() {
  AUC.phase = 'bid'; AUC.inspectTimer = 0; AUC.shutterTarget = 1; AUC.gavelTimer = 0; AUC.lastGavelStage = -1;
  AUC.rivals.forEach(r => { if (!r.out) r.lastMsg = t('inRace'); });
  MusicManager.play(AUC.isBossDuel ? 'boss_battle' : 'auction_bid', AUC.isBossDuel);
  AudioFX.play('shutter');
  document.getElementById('canvas-hand-hint').classList.remove('visible');
  document.getElementById('arena-inspect-card').style.display = 'none';
  document.getElementById('arena-inspect-actions').style.display = 'none';
  document.getElementById('arena-bid-card').style.display = 'block';
  document.getElementById('arena-bidding-ui').style.display = 'flex';
  document.getElementById('arena-rivals-wrap').style.display = 'flex';
  document.getElementById('arena-result-ui').style.display = 'none';
  const ph = document.getElementById('arena-phase-pill');
  if (ph) { ph.className = 'phase-pill phase-bid'; ph.textContent = t('phaseBid'); }
  if ((G.tutorialStep === 2 || G.tutorialStep === 3) && !G.tutorialDismissed) { G.tutorialStep = 3; renderMarcos(); }
  renderArenaStatic(); updateArenaDynamicUI(); updateSpotlight();
}

function watchXrayAd() {
  if (!AUC.active || AUC.phase !== 'inspect' || AUC.xrayAdUsed) return;
  AdManager.watch('xray_scan', () => {
    if (!AUC.active) return;
    AUC.xrayAdUsed = true;
    AUC.scannerTimer = 5.0;
    AUC.items.forEach(it => {
      if (!it.revealed) { it.revealed = true; G.stats.itemsInspected = (G.stats.itemsInspected || 0) + 1; }
      if (!it.isMystery && !it.scanned) { it.scanned = true; G.stats.itemsScanned = (G.stats.itemsScanned || 0) + 1; }
      evaluateFakeReveal(it);
    });
    AudioFX.play('spark'); Haptics.win();
    renderNotesStrip(); renderArenaStatic(); updateArenaDynamicUI();
    showFloat(window.innerWidth * 0.4, 130, '🩻 Rayos X: ¡Lote iluminado!', '#38bdf8');
  });
}

function watchExpertOpinionAd() {
  if (!AUC.active || AUC.phase !== 'bid' || AUC.expertAdUsed) return;
  AdManager.watch('expert_opinion', () => {
    if (!AUC.active) return;
    AUC.expertAdUsed = true;
    const realSum = AUC.items.reduce((acc, it) => acc.add(it.value), new BigNum(0, 0));
    const hasFake = AUC.items.some(it => it.isFake);
    const lo = realSum.mul(0.88).floor(), hi = realSum.mul(1.12).floor();
    const msg = hasFake
      ? `🧠 Experto: ~${formatMoney(lo)}–${formatMoney(hi)} (⚠️ ¡hay réplica!)`
      : `🧠 Experto: ~${formatMoney(lo)}–${formatMoney(hi)} (✅ lote limpio)`;
    AudioFX.play('spark'); Haptics.win();
    showFloat(window.innerWidth * 0.65, 130, msg, '#facc15');
    updateArenaDynamicUI();
  });
}

function getStepScalar(mult = 1) {
  if (!AUC.active || !AUC.bidStep) return 10 * mult;
  return Math.max(5, Math.round(AUC.bidStep.toNumber() * mult));
}

function abandonAuction() {
  if (AUC.phase === 'bid' && AUC.leader === 'player') { showFloat(window.innerWidth / 2, 120, '¡Vas ganando! Espera al martillo.', '#ef4444'); return; }
  AUC.active = false; AUC.isBossDuel = false; AUC.bossId = null; AUC.isStoryNightDock = false; AUC.duel = null;
  if (typeof window !== 'undefined' && window.BidEmpireAdBridge && window.BidEmpireAdBridge.gameplayStop) {
    window.BidEmpireAdBridge.gameplayStop();
  }
  const duelBar = document.getElementById('arena-duel-bar');
  if (duelBar) duelBar.style.display = 'none';
  MusicManager.play('hq');
  const arenaEl = document.getElementById('auction-arena');
  arenaEl.classList.remove('active', 'boss-arena-active');
  document.getElementById('auction-selector').style.display = 'flex';
  renderLocations(); updateSpotlight(); renderMarcos();
}
function setAuctioneerSpeech(t, shout = false) {
  const el = document.getElementById('auctioneer-speech'), av = document.getElementById('auctioneer-avatar');
  if (el) el.textContent = t;
  if (av && shout) { av.classList.add('shout'); setTimeout(() => av.classList.remove('shout'), 250); }
}
function renderNotesStrip() {
  const strip = document.getElementById('arena-notes-strip'); if (!strip || !AUC.active) return;
  strip.innerHTML = `<span class="muted" style="font-weight:700;white-space:nowrap;">🧠 Libreta:</span>` +
    AUC.items.map(it => {
      if (!it.revealed) return `<div class="note-slot" title="No iluminado">❓</div>`;
      if (it.isMystery) return `<div class="note-slot seen" title="Caja Misteriosa sellada">📦</div>`;
      const warn = it.isFake && it.fakeDetected;
      return `<div class="note-slot seen ${it.scanned ? 'scanned' : ''} ${warn ? 'fake-warn' : ''}" title="${it.name}${warn ? ' (Posible réplica)' : ''}">${warn ? '<span class="note-cond-badge">⚠️</span>' : (it.scanned ? `<span class="note-cond-badge">${it.condition.icon}</span>` : '')}<canvas class="note-cv" data-key="${it.key}" width="42" height="38"></canvas></div>`;
    }).join('');
  strip.querySelectorAll('.note-cv').forEach(cv => drawItemIllustration(cv.getContext('2d'), cv.dataset.key, 21, 19, 17, 0, null, false));
}

const canvas = document.getElementById('warehouse-canvas'), ctx = canvas.getContext('2d');
const darkCanvas = document.createElement('canvas'), darkCtx = darkCanvas.getContext('2d');
let canvasLogicalW = 0, canvasLogicalH = 0;

function resizeCanvas() {
  const wrap = document.getElementById('canvas-wrap'); if (!wrap) return;
  const w = wrap.clientWidth || Math.round(wrap.getBoundingClientRect().width / Math.max(0.1, stageScale));
  const h = wrap.clientHeight || Math.round(wrap.getBoundingClientRect().height / Math.max(0.1, stageScale));
  if (w > 0 && h > 0) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvasLogicalW = Math.round(w); canvasLogicalH = Math.round(h);
    canvas.width = Math.round(canvasLogicalW * dpr);
    canvas.height = Math.round(canvasLogicalH * dpr);
    darkCanvas.width = Math.round(canvasLogicalW * dpr);
    darkCanvas.height = Math.round(canvasLogicalH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    darkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (typeof setVectorMode === 'function') {
      setVectorMode(ctx);
      setVectorMode(darkCtx);
    }
    if (typeof AUC !== 'undefined' && AUC.active && typeof drawWarehouseCanvas === 'function') {
      drawWarehouseCanvas();
    }
  }
}
if (window.ResizeObserver) {
  const ro = new ResizeObserver(() => {
    if (AUC.active) resizeCanvas();
    if (currentTab === 'hq') updateStageScale();
  });
  const cw = document.getElementById('canvas-wrap');
  if (cw) ro.observe(cw);
  const hqCard = document.querySelector('.hq-room-card');
  if (hqCard) ro.observe(hqCard);
}
window.addEventListener('resize', () => { updateStageScale(); updateSpotlight(); updateGuidePointer(); });

function getFlashlightRadius() {
  const fl = getFlashlightStyle(G.equippedSkins.flashlight);
  const rawRad = 78 * fl.radiusMult * getSoftCappedStats().flashlightMult;
  return Math.min(78 * SKILL_SOFT_CAPS.flashlightMax, rawRad);
}
function getAntiFakeRate() {
  return getSoftCappedStats().autoFakeDetect;
}
function trackCap3FakeProgress() {
  // Progreso por etapas gestionado en getStageMissions(chIdx)
}

function evaluateFakeReveal(it) {
  if (!it.isFake || it.fakeDetected) return;
  const fl = getFlashlightStyle(G.equippedSkins.flashlight);
  const rate = Math.min(SKILL_SOFT_CAPS.autoFakeDetectMax, Math.max(getAntiFakeRate(), fl.uvReveal ? 0.75 : 0));
  if (rate <= 0) return;
  if (!it.fakeRolled || fl.uvReveal) {
    it.fakeRolled = true;
    if (Math.random() < rate) {
      it.fakeDetected = true;
      G.stats.fakesCaught++;
      trackCap3FakeProgress(it);
      spawnItemSparks(it.nx, it.ny, '#ef4444', 18);
      AudioFX.play('error');
      showFloat(window.innerWidth * 0.6, 150, `⚠️ ¡Posible Réplica: ${it.name}!`, '#ef4444');
      const liveRivals = (AUC.rivals || []).filter(r => !r.out);
      if (liveRivals.length > 0) {
        const speaker = liveRivals[Math.floor(Math.random() * liveRivals.length)];
        setRivalSpeech(speaker, t('cmtFake'), 'fake', 3.8);
      }
      checkMissionCompletionsToast();
    }
  }
}
function spawnItemSparks(nx, ny, color, count = 16) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * 6.28, sp = 40 + Math.random() * 110;
    AUC.sparks.push({ x: nx * canvasLogicalW, y: ny * canvasLogicalH, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, color, size: 5, life: 0.55 + Math.random() * 0.35 });
  }
}
function resolveFlashlightHoveredItem(W, H) {
  if (!AUC || !AUC.active || !AUC.pointer || !AUC.pointer.active || !(W > 0 && H > 0)) {
    if (AUC) { AUC.hoveredItem = null; AUC.hoveredSafe = false; }
    return null;
  }
  const canInspectBeam = AUC.phase === 'inspect' && AUC.battery > 0;
  const canHoverBid = AUC.phase === 'bid';
  if (!canInspectBeam && !canHoverBid) {
    AUC.hoveredItem = null; AUC.hoveredSafe = false;
    return null;
  }
  const hitRad = canInspectBeam ? Math.max(54, getFlashlightRadius() * 0.98) : 58;
  let best = null, bestDist = Infinity;
  (AUC.items || []).forEach(it => {
    if (canHoverBid && !it.revealed && AUC.scannerTimer <= 0) return;
    const d = Math.hypot(it.nx * W - AUC.pointer.x, it.ny * H - AUC.pointer.y);
    if (d <= hitRad && d < bestDist) {
      bestDist = d;
      best = it;
    }
  });
  let safeHit = false;
  if (AUC.hasSafe && AUC.safePos) {
    const sd = Math.hypot(AUC.safePos.nx * W - AUC.pointer.x, AUC.safePos.ny * H - AUC.pointer.y);
    if (sd <= hitRad * 0.85 && sd < bestDist) {
      safeHit = true;
      best = null;
    }
  }
  AUC.hoveredItem = best;
  AUC.hoveredSafe = safeHit;
  return best;
}

function updatePointer(cx, cy, pointerType = 'mouse') {
  if (!AUC.active || (AUC.phase !== 'inspect' && AUC.phase !== 'bid') || isTutorialPaused()) return;
  if (AUC.phase === 'inspect' && AUC.battery <= 0) return;
  const r = canvas.getBoundingClientRect(); if (r.width <= 0 || r.height <= 0) return;
  if (AUC.phase === 'inspect') document.getElementById('canvas-hand-hint').classList.remove('visible');
  const W = canvasLogicalW || r.width, H = canvasLogicalH || r.height;
  const pxPos = (cx - r.left) * (W / r.width), pyPos = (cy - r.top) * (H / r.height);
  const isTouch = pointerType === 'touch';
  const handY = Math.max(0, Math.min(H, pyPos));
  const lightY = (AUC.phase === 'inspect' && isTouch) ? Math.max(20, handY - 75) : handY;
  AUC.pointer.x = pxPos; AUC.pointer.y = lightY;
  AUC.pointer.handX = pxPos; AUC.pointer.handY = handY;
  AUC.pointer.isTouch = isTouch; AUC.pointer.active = true;

  if (AUC.phase === 'inspect') {
    const rad = getFlashlightRadius(); let newlyRevealed = false;
    AUC.items.forEach(it => {
      if (Math.hypot(it.nx * W - pxPos, it.ny * H - lightY) <= rad * 1.05 && !it.revealed) {
        it.revealed = true; newlyRevealed = true;
        G.stats.itemsInspected = (G.stats.itemsInspected || 0) + 1;
        evaluateFakeReveal(it);
        if (it.isMystery) {
          const liveRivals = (AUC.rivals || []).filter(rv => !rv.out);
          if (liveRivals.length > 0) {
            const speaker = liveRivals[Math.floor(Math.random() * liveRivals.length)];
            setRivalSpeech(speaker, t('cmtMystery'), 'mystery', 3.8);
          }
        }
        if (it.isJackpot) { spawnItemSparks(it.nx, it.ny, '#facc15', 32); AudioFX.play('spark'); Haptics.win(); }
        else if (!it.isMystery && it.rarity !== 'common') {
          const sc = it.rarity === 'relic' ? '#facc15' : (it.rarity === 'epic' ? '#a855f7' : '#38bdf8');
          spawnItemSparks(it.nx, it.ny, sc, 18); AudioFX.play('spark'); Haptics.tap();
        } else AudioFX.play('click');
      }
    });
    if (newlyRevealed) renderNotesStrip();
  }
  resolveFlashlightHoveredItem(W, H);
}
canvas.addEventListener('pointerdown', e => updatePointer(e.clientX, e.clientY, e.pointerType || 'mouse'));
canvas.addEventListener('pointermove', e => updatePointer(e.clientX, e.clientY, e.pointerType || 'mouse'));
canvas.addEventListener('pointerleave', () => { AUC.pointer.active = false; AUC.activeScanTarget = null; AUC.hoveredItem = null; AUC.hoveredSafe = false; });

function formatPriceRangeTag(it) {
  const pLvl = getSkillLvl('price_tags');
  const xray = getSkillLvl('insp_xray');
  if (xray >= 2) return { text: formatMoney(it.isFake && it.fakeDetected ? it.value : it.apparentValue), color: it.fakeDetected ? '#ef4444' : '#10b981' };
  if (pLvl <= 0) return null;
  if (pLvl >= 5) {
    const exactVal = it.apparentValue.mul(1 + it.biasFactor * 0.02);
    return { text: `~${formatMoney(exactVal)} (98%)`, color: '#10b981' };
  }
  const margin = [1, 0.45, 0.30, 0.15, 0.05][pLvl] || 0.45;
  const center = it.apparentValue.mul(1 + it.biasFactor * margin * 0.35);
  const lo = BigNum.max(1, center.mul(1 - margin).floor());
  const hi = BigNum.max(lo.add(1), center.mul(1 + margin).floor());
  return { text: `~${formatNum(lo)} - ${formatNum(hi)} $`, color: '#fde047' };
}

function drawWarehouseCanvas() {
  if (!AUC.active || canvasLogicalW === 0) return;
  const W = canvasLogicalW, H = canvasLogicalH;
  ctx.clearRect(0, 0, W, H);
  if (typeof setVectorMode === 'function') setVectorMode(ctx);

  const econ = AUC.loc ? getLocEconomy(AUC.loc.id) : getLocEconomy(0);
  const valLo = new BigNum(Math.round(econ.C * 0.92), 0).floor();
  const valHi = new BigNum(Math.round(econ.C * 1.68), 0).floor();
  const rangeText = `${getLocDisplayName(AUC.loc ? AUC.loc.id : 0)} · ${formatMoney(valLo)} – ${formatMoney(valHi)}`;

  let gavelText = '';
  if (AUC.phase === 'bid' && AUC.leader !== null) {
    const gr = AUC.gavelTimer / Math.max(0.1, AUC.gavelMax);
    if (gr >= 0.80) gavelText = t('lastCall');
    else if (gr >= 0.55) gavelText = t('goingTwice');
    else if (gr >= 0.28) gavelText = t('goingOnce');
  }
  const speechTip = AUC.phase === 'result' ? (AUC.lastOutcomeWon ? t('resultTipWin') : t('resultTipLose')) : '';
  const revealedCount = AUC.items.filter(i => i.revealed).length;

  const extra = {
    shutterPos: AUC.shutterPos,
    phase: AUC.phase,
    unitLabel: AUC.currentLotName || 'Unit B-24',
    rangeText,
    gavelText,
    speechTip,
    revealedCount,
    totalCount: AUC.items.length
  };

  drawLocationBackground(ctx, W, H, AUC.loc ? AUC.loc.id : 0, AUC.time, getEraCanvasId(), extra);
  const uf = ctx.__unitFrame;

  ctx.save();
  if (uf) {
    ctx.beginPath();
    ctx.rect(uf.uX + 2, uf.uY + 2, uf.uW - 4, uf.uH - 4);
    ctx.clip();
  }

  const hasDetector = getSkillLvl('det_jackpot') > 0;
  if (AUC.hasSafe) {
    const safeDepth = 0.88 + ((AUC.safePos.ny - 0.50) / 0.28) * 0.20;
    drawSafeIllustration(ctx, AUC.safePos.nx * W, AUC.safePos.ny * H, 88 * safeDepth, AUC.time);
  }

  const hasCatLabels = getSkillLvl('cat_labels') > 0, xray = getSkillLvl('insp_xray'), isResult = AUC.phase === 'result';
  const flStyle = getFlashlightStyle(G.equippedSkins.flashlight);
  const maxItemVal = AUC.items.reduce((m, x) => Math.max(m, x.isFake ? 0 : x.value.toNumber()), 0);

  [...AUC.items].sort((a, b) => a.ny - b.ny).forEach(it => {
    const x = it.nx * W, y = it.ny * H;
    const depthScale = 0.88 + ((it.ny - 0.52) / 0.26) * 0.28;
    const objSize = 92 * depthScale;
    const glow = (it.revealed || isResult) ? (it.fakeDetected ? '#ef4444' : (it.isJackpot || it.hyped > 1 ? '#facc15' : (it.isMystery && !isResult ? '#d97706' : it.cat.color))) : null;

    if (it.isMystery && !isResult) {
      drawMysteryBoxPx(ctx, x, y, objSize, AUC.time);
      if (it.revealed || AUC.scannerTimer > 0) {
        ctx.textAlign = 'center';
        ctx.font = '800 14px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#fde68a';
        ctx.fillText('?', x, y + 50 * depthScale);
      }
      return;
    }

    drawItemIllustration(ctx, it.key, x, y, objSize, AUC.time, glow, Boolean(it.revealed || isResult));
    if (it.isJackpot && (it.revealed || isResult || AUC.scannerTimer > 0 || hasDetector)) drawJackpotGlintPx(ctx, x, y, objSize, AUC.time);
    if (it.isFake && (isResult || it.fakeDetected) && (it.revealed || isResult || AUC.scannerTimer > 0)) drawFakeCluePx(ctx, x, y, objSize, AUC.time);

    if (isResult) {
      ctx.font = '800 13px "JetBrains Mono", monospace';
      const valStr = formatMoney(it.value);
      const bw = Math.max(60, ctx.measureText(valStr).width + 20);
      const bh = 25;
      const py = y - 62 * depthScale;
      const isTopStar = !it.isFake && (it.isJackpot || (maxItemVal > 0 && it.value.toNumber() >= maxItemVal * 0.99));
      const pillBg = it.isFake ? '#f86168' : (isTopStar ? '#38bdf8' : '#ffffff');
      const pillStroke = '#141624';
      const pillTxt = (it.isFake || isTopStar) ? '#0f172a' : '#111827';
      vRoundRect(ctx, x - bw / 2, py, bw, bh, 7, pillBg, pillStroke, 1.8);
      ctx.textAlign = 'center';
      ctx.fillStyle = pillTxt;
      ctx.fillText(valStr, x, py + 17);
    } else if (it.revealed || AUC.scannerTimer > 0) {
      ctx.textAlign = 'center';
      if (hasCatLabels) {
        ctx.font = '700 11.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = it.cat.color;
        ctx.fillText(it.cat.name, x, y + 52 * depthScale);
      }
      let topLine = '', topColor = '#facc15';
      if (it.fakeDetected) {
        const ratePct = Math.round(Math.min(SKILL_SOFT_CAPS.autoFakeDetectMax, Math.max(getAntiFakeRate(), flStyle.uvReveal ? 0.75 : 0)) * 100);
        topLine = `⚠️ ${ratePct}%`; topColor = '#f87171';
      } else if (it.hyped > 1) {
        topLine = `HYPE x${formatNum(it.hyped)}`;
      } else {
        const pr = formatPriceRangeTag(it);
        if (pr) { topLine = pr.text; topColor = pr.color; }
        else if (xray === 1) { topLine = it.rarity.toUpperCase(); topColor = it.rarity === 'relic' ? '#facc15' : (it.rarity === 'epic' ? '#d8b4fe' : '#cbd5e1'); }
      }
      if (topLine) {
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.fillStyle = topColor;
        ctx.fillText(topLine, x, y - 52 * depthScale);
      }
      if (it.scanned) {
        ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = it.condition.color;
        ctx.fillText(`${it.condition.icon} ${it.condition.label}`, x, y - (topLine ? 68 : 52) * depthScale);
      }
    }
  });

  if (AUC.phase === 'inspect' && AUC.scannerTimer <= 0) {
    const hasFlicker = (AUC.event && AUC.event.id === 'blackout') || AUC.bossFlicker;
    const flicker = (hasFlicker && Math.sin(AUC.time * 18) > 0.70) ? 0.58 : 1;
    darkCtx.clearRect(0, 0, W, H);
    darkCtx.globalCompositeOperation = 'source-over';
    darkCtx.fillStyle = 'rgba(7, 8, 16, 0.90)';
    darkCtx.fillRect(0, 0, W, H);
    darkCtx.globalCompositeOperation = 'destination-out';
    if (AUC.pointer.active && AUC.battery > 0) {
      const r = getFlashlightRadius() * flicker;
      const g = darkCtx.createRadialGradient(AUC.pointer.x, AUC.pointer.y, r * 0.25, AUC.pointer.x, AUC.pointer.y, r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      darkCtx.fillStyle = g;
      darkCtx.beginPath(); darkCtx.arc(AUC.pointer.x, AUC.pointer.y, r, 0, 6.28); darkCtx.fill();
    }
    ctx.drawImage(darkCanvas, 0, 0, W, H);

    AUC.items.forEach(it => {
      if (!it.revealed) drawHiddenGlintPx(ctx, it.nx * W, it.ny * H, AUC.time);
    });

    if (AUC.pointer.active && AUC.battery > 0) {
      const r = getFlashlightRadius() * flicker;
      ctx.fillStyle = flStyle.tint; ctx.beginPath(); ctx.arc(AUC.pointer.x, AUC.pointer.y, r * 0.94, 0, 6.28); ctx.fill();
      ctx.strokeStyle = flStyle.ring; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(AUC.pointer.x, AUC.pointer.y, r * 0.94, 0, 6.28); ctx.stroke();
      if (AUC.pointer.isTouch && typeof drawTouchFlashlightHandle === 'function') {
        drawTouchFlashlightHandle(ctx, AUC.pointer.handX, AUC.pointer.handY, AUC.pointer.x, AUC.pointer.y, AUC.time);
      }
      if (AUC.activeScanTarget && !AUC.activeScanTarget.scanned && !AUC.activeScanTarget.isMystery) {
        const pct = Math.min(1, AUC.activeScanTarget.scanProgress / 0.8);
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(AUC.activeScanTarget.nx * W, AUC.activeScanTarget.ny * H, 48, -1.57, -1.57 + pct * 6.28); ctx.stroke();
      }
    }
  } else if (AUC.scannerTimer > 0) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.fillRect(0, 0, W, H);
  }

  if (AUC.phase === 'inspect' || AUC.phase === 'bid') {
    if (AUC.pointer.active) resolveFlashlightHoveredItem(W, H);
    const hov = AUC.hoveredItem;
    const isEn = G && G.lang === 'en';
    const boxWBound = uf ? uf.uW : W;
    const minXBound = uf ? uf.uX + 10 : 10;
    const maxXBound = uf ? (uf.uX + uf.uW - 10) : (W - 10);
    const minYBound = uf ? uf.uY + 10 : 10;
    if (hov && (hov.revealed || AUC.phase === 'inspect' || AUC.scannerTimer > 0)) {
      const ix = hov.nx * W, iy = hov.ny * H;
      const dScale = 0.88 + ((hov.ny - 0.52) / 0.26) * 0.28;
      const lbl = hov.isMystery
        ? `📦 ${isEn ? 'Mystery Box' : 'Caja Misteriosa'}`
        : `${hov.cat.icon} ${hov.name}${hov.fakeDetected ? (isEn ? ' · Fake?' : ' · ¿Réplica?') : ''}`;
      const strokeCol = hov.fakeDetected ? '#f87171' : (hov.isJackpot ? '#facc15' : (hov.isMystery ? '#fbbf24' : (hov.cat.color || '#38bdf8')));
      ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
      const tw = ctx.measureText(lbl).width;
      const bw = Math.min(boxWBound - 20, Math.max(88, tw + 22));
      const bh = 27;
      const bx = Math.max(minXBound, Math.min(maxXBound - bw, ix - bw / 2));
      const preferTopY = iy - 60 * dScale - bh;
      const by = preferTopY >= minYBound ? preferTopY : Math.min(H - bh - 12, iy + 50 * dScale);
      vRoundRect(ctx, bx, by, bw, bh, 8, 'rgba(13, 17, 34, 0.94)', strokeCol, 1.8);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(lbl, bx + bw / 2, by + 18, bw - 14);
    } else if (AUC.hoveredSafe && AUC.hasSafe && AUC.safePos) {
      const sx = AUC.safePos.nx * W, sy = AUC.safePos.ny * H;
      const sLbl = isEn ? '🔒 Steel Safe' : '🔒 Caja Fuerte';
      ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
      const bw = Math.max(98, ctx.measureText(sLbl).width + 22);
      const bh = 27;
      const bx = Math.max(minXBound, Math.min(maxXBound - bw, sx - bw / 2));
      const by = Math.max(minYBound, sy - 62);
      vRoundRect(ctx, bx, by, bw, bh, 8, 'rgba(13, 17, 34, 0.94)', '#facc15', 1.8);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      ctx.fillText(sLbl, bx + bw / 2, by + 18, bw - 14);
    }
  }

  AUC.sparks.forEach(s => {
    vCircle(ctx, s.x, s.y, Math.max(2, s.size * 0.55), s.color, null, 0);
  });

  ctx.restore();

  drawUnitShutterAndOverlay(ctx, W, H, extra);

  AUC.knowsBudget = getSkillLvl('mental_accounting') > 0 || AUC.isBossDuel;
  AUC.rivals.forEach(r => {
    r.folded = Boolean(r.out);
    r.frozenTimer = AUC.sabotageTimer > 0 && !r.out ? AUC.sabotageTimer : 0;
    r.speech = (r.speechUntil && AUC.time < r.speechUntil) ? r.speechText : '';
    r.speechTimer = (r.speechUntil && AUC.time < r.speechUntil) ? Math.max(0, r.speechUntil - AUC.time) : 0;
  });
  drawAuctionCharacters(ctx, W, H, AUC);
}

function getCooldownMult() { return Math.max(0.4, 1 - getSkillLvl('act_cd') * 0.04); }
function useActiveSkill(id) {
  if (!AUC.active || AUC.phase === 'result' || isTutorialPaused()) return;
  if (getSkillLvl('skill_' + id) <= 0 || G.activeCooldowns[id] > 0) return;
  const cdM = getCooldownMult();
  Haptics.bid();
  if (id === 'kick') {
    if (AUC.isBossDuel) { AudioFX.play('error'); Haptics.fail(); showFloat(window.innerWidth / 2, 160, '⚔️ ¡No puedes expulsar a un Jefe en Duelo 1v1!', '#ef4444'); return; }
    const al = AUC.rivals.filter(r => !r.out); if (!al.length) return; al.sort((a, b) => b.budget.cmp(a.budget));
    const t = al[0]; t.out = true; t.lastMsg = '¡Expulsado!'; if (AUC.leader === t.idx) { AUC.leader = null; AUC.gavelTimer = 0; }
    G.activeCooldowns.kick = 28 * cdM; AudioFX.play('gavel'); showFloat(window.innerWidth / 2, 160, `¡${t.name} expulsado!`, '#ef4444');
  } else if (id === 'hype') {
    if (AUC.hypeUsed) { showFloat(window.innerWidth / 2, 160, 'Ya inflaste un objeto', '#ef4444'); return; }
    const cd = AUC.items.filter(i => i.revealed && !i.isMystery), t = cd.length ? cd.sort((a, b) => b.value.cmp(a.value))[0] : AUC.items[0];
    if (!t.revealed) { t.revealed = true; G.stats.itemsInspected = (G.stats.itemsInspected || 0) + 1; }
    const m = 2 + getSkillLvl('act_hype') * 1.1; t.hyped = m; t.value = t.value.mul(m); AUC.hypeUsed = true;
    G.activeCooldowns.hype = 24 * cdM; spawnItemSparks(t.nx, t.ny, '#facc15', 24); AudioFX.play('levelup');
    showFloat(window.innerWidth / 2, 160, `HYPE x${m.toFixed(1)}!`, '#facc15'); renderNotesStrip();
  } else if (id === 'sabotage') {
    if (AUC.phase !== 'bid') { showFloat(window.innerWidth / 2, 160, 'Úsalo en Puja', '#38bdf8'); return; }
    AUC.sabotageTimer = 3.0 + getSkillLvl('act_snitch') * 0.5 + getSkillLvl('hyb_3_4') * 0.4; G.activeCooldowns.sabotage = 22 * cdM; AudioFX.play('bid');
  } else if (id === 'scanner') {
    AUC.scannerTimer = 2.5 + getSkillLvl('hyb_1_4') * 0.6;
    AUC.items.forEach(it => {
      if (!it.revealed) { it.revealed = true; G.stats.itemsInspected = (G.stats.itemsInspected || 0) + 1; }
      if (!it.isMystery && !it.scanned) { it.scanned = true; G.stats.itemsScanned = (G.stats.itemsScanned || 0) + 1; }
    });
    G.activeCooldowns.scanner = 18 * cdM; AudioFX.play('spark'); renderNotesStrip();
  }
  renderArenaStatic(); updateArenaDynamicUI();
}

function getActiveBidWalletLimit() {
  if (AUC.isBossDuel && AUC.duel) return new BigNum(Math.max(0, AUC.duel.playerBudget), 0).floor();
  return G.money.floor();
}
function getMinNextBid() { return AUC.leader === null ? AUC.currentBid : AUC.currentBid.add(AUC.bidStep); }
function placePlayerBidAmount(amountBN) {
  if (!AUC.active || AUC.phase !== 'bid' || AUC.playerFolded || AUC.leader === 'player' || isTutorialPaused()) return;
  const minB = getMinNextBid();
  if (amountBN.lt(minB)) { AudioFX.play('error'); Haptics.fail(); showFloat(window.innerWidth / 2, 220, `Mín: ${formatMoney(minB)}`, '#ef4444'); return; }
  const walletCap = getActiveBidWalletLimit();
  if (walletCap.lt(amountBN)) {
    AudioFX.play('error'); Haptics.fail();
    showFloat(window.innerWidth / 2, 220, AUC.isBossDuel ? 'Presupuesto cerrado insuficiente' : 'Saldo insuficiente', '#ef4444');
    return;
  }
  const prevBid = AUC.currentBid.clone();
  AUC.currentBid = amountBN.floor(); AUC.leader = 'player'; AUC.gavelTimer = 0; AUC.lastGavelStage = -1;
  AudioFX.play('bid'); Haptics.bid(); setAuctioneerSpeech(`¡Oferta ${formatMoney(AUC.currentBid)}!`, true);

  const jumpRatioToStep = AUC.currentBid.sub(prevBid).div(BigNum.max(1, AUC.bidStep)).toNumber();
  let intimidated = 0;
  const weaknessMap = { rookie: 0.62, cautious: 0.48, bluffer: 0.36, collector: 0.16, aggressive: 0.08 };
  const auraBonus = getSkillLvl('intimidate_aura') * 0.04 + getSkillLvl('hyb_2_4') * 0.05 + getSkillLvl('gavel_nerves') * 0.03;
  AUC.rivals.forEach(r => {
    if (r.out) return;
    const rCap = r.maxBid ? BigNum.min(r.budget, r.maxBid) : r.budget;
    if (AUC.currentBid.gte(rCap)) {
      r.out = true;
      const broke = AUC.currentBid.gte(r.budget);
      setRivalSpeech(r, broke ? getRivalLine(r, 'broke') : t('cmtOverVal'), 'out', 3.8);
      return;
    }
    if (!r.isBoss && jumpRatioToStep >= 2.2) {
      const base = weaknessMap[r.personality.id] ?? 0.25;
      const chance = Math.min(0.92, base + auraBonus + Math.min(0.28, (jumpRatioToStep - 2.2) * 0.05));
      if (Math.random() < chance) {
        r.out = true;
        setRivalSpeech(r, t('cmtScared'), 'out', 3.8);
        intimidated++;
      }
    }
  });
  if (intimidated > 0) showFloat(window.innerWidth / 2, 175, `💥 ¡${intimidated} rival(es) intimidados!`, '#facc15');
  renderArenaStatic(); updateArenaDynamicUI();
}
function quickAddBid(delta) {
  if (!AUC.active) return;
  const minB = getMinNextBid();
  const inp = document.getElementById('custom-bid-input');
  const curVal = inp ? parseBigNum(inp.value) : minB;
  const base = curVal.gt(minB) ? curVal : AUC.currentBid;
  setCustomBidValue(BigNum.max(minB, base.add(delta)));
  AudioFX.play('click'); Haptics.tap();
}
function playerBidMin() { placePlayerBidAmount(getMinNextBid()); }
function playerBidCustom() { const p = parseBigNum(document.getElementById('custom-bid-input').value); if (p.gt(0)) placePlayerBidAmount(p); else AudioFX.play('error'); }
function setCustomBidValue(bn) {
  const minB = getMinNextBid(), walletCap = getActiveBidWalletLimit(), cl = BigNum.min(walletCap, BigNum.max(minB, bn.floor()));
  const inp = document.getElementById('custom-bid-input');
  if (inp) inp.value = formatNum(cl);
}
function setQuickCustomBid(mode) {
  if (!AUC.active) return; const m = getMinNextBid(), walletCap = getActiveBidWalletLimit(); let v = m;
  if (mode === 'step2') v = m.add(AUC.bidStep.mul(2)); else if (mode === 'step5') v = m.add(AUC.bidStep.mul(5));
  else if (mode === 'pct10') v = walletCap.mul(0.10); else if (mode === 'pct25') v = walletCap.mul(0.25); else if (mode === 'allin') v = walletCap;
  setCustomBidValue(v); AudioFX.play('click'); Haptics.tap();
}
function syncCustomBidFromInput() {
  // Input manual directo
}
function playerFold() {
  if (!AUC.active || AUC.phase !== 'bid' || isTutorialPaused()) return;
  AUC.playerFolded = true;
  AUC.duelNobodyBought = false;
  if (AUC.isBossDuel && AUC.leader === null && AUC.rivals.length > 0) {
    const boss = AUC.rivals[0];
    const bossCap = boss && !boss.out ? (boss.maxBid ? BigNum.min(boss.budget, boss.maxBid) : boss.budget) : new BigNum(0, 0);
    if (boss && !boss.out && AUC.currentBid.lte(bossCap)) {
      AUC.leader = boss.idx;
      setRivalSpeech(boss, getRivalLine(boss, 'bid') || t('cmtBossClaim'), 'boss', 3.5);
    } else {
      AUC.duelNobodyBought = true;
    }
  }
  AudioFX.play('error'); Haptics.tap(); finishAuction(false);
}

function stepAuction(dt) {
  if (!AUC.active) return;
  AUC.time += dt;
  let speechExpired = false;
  (AUC.rivals || []).forEach(r => {
    if (r.speechText && r.speechUntil > 0 && AUC.time >= r.speechUntil) {
      r.speechText = '';
      speechExpired = true;
    }
  });
  if (speechExpired && typeof renderArenaStatic === 'function' && AUC.phase !== 'result') {
    renderArenaStatic();
  }
  for (let i = AUC.sparks.length - 1; i >= 0; i--) { const s = AUC.sparks[i]; s.life -= dt; if (s.life <= 0) { AUC.sparks.splice(i, 1); continue; } s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.94; s.vy *= 0.94; }
  const diff = AUC.shutterTarget - AUC.shutterPos;
  AUC.shutterPos = Math.abs(diff) > 0.002 ? AUC.shutterPos + diff * Math.min(1, dt * 7.5) : AUC.shutterTarget;

  if (isTutorialPaused()) {
    const p = document.getElementById('arena-phase-pill');
    if (p && AUC.phase !== 'result') { p.className = 'phase-pill phase-paused'; p.textContent = '⏸️ PAUSADO'; }
    drawWarehouseCanvas(); return;
  }
  if (AUC.scannerTimer > 0) AUC.scannerTimer = Math.max(0, AUC.scannerTimer - dt);
  if (AUC.sabotageTimer > 0) AUC.sabotageTimer = Math.max(0, AUC.sabotageTimer - dt);

  if (AUC.phase === 'inspect') {
    if (AUC.battery > 0 && AUC.pointer.active && canvasLogicalW > 0) {
      const rad = getFlashlightRadius(); let ft = null, bd = Infinity;
      AUC.items.forEach(it => { const d = Math.hypot(it.nx * canvasLogicalW - AUC.pointer.x, it.ny * canvasLogicalH - AUC.pointer.y); if (d <= rad * 0.85 && !it.scanned && !it.isMystery && d < bd) { bd = d; ft = it; } });
      AUC.activeScanTarget = ft;
      if (ft) {
        ft.scanProgress += dt * (1 + getSkillLvl('focus_beam') * 0.30);
        if (ft.scanProgress >= 0.8) {
          if (!ft.scanned) G.stats.itemsScanned = (G.stats.itemsScanned || 0) + 1;
          ft.scanned = true; evaluateFakeReveal(ft); spawnItemSparks(ft.nx, ft.ny, ft.condition.color, 18); AudioFX.play('spark'); Haptics.tap(); showFloat(window.innerWidth * 0.65, 130, `${ft.condition.icon} ${ft.condition.label}!`, ft.condition.color); renderNotesStrip();
        }
      }
      AUC.battery = Math.max(0, AUC.battery - dt);
    } else if (AUC.battery > 0) {
      AUC.battery = Math.max(0, AUC.battery - dt * 0.25);
    }

    const batPct = Math.round((AUC.battery / Math.max(1, AUC.batteryMax)) * 100);
    const bBar = document.getElementById('inspect-battery-bar');
    if (bBar) { bBar.style.width = batPct + '%'; bBar.style.background = batPct < 25 ? 'var(--coral)' : ''; }
    const cntNum = document.getElementById('inspect-countdown-num');
    if (cntNum) cntNum.textContent = String(Math.ceil(AUC.battery));

    const p = document.getElementById('arena-phase-pill');
    if (p) {
      if (AUC.battery <= 0) {
        p.className = 'phase-pill phase-paused';
        p.textContent = t('phasePaused');
      } else {
        p.className = 'phase-pill phase-inspect';
        p.textContent = t('phaseInspect');
      }
    }
  } else if (AUC.phase === 'bid') {
    const p = document.getElementById('arena-phase-pill');
    if (p) {
      p.className = 'phase-pill phase-bid';
      p.textContent = AUC.sabotageTimer > 0 ? `❄️ ${AUC.sabotageTimer.toFixed(1)}s` : t('phaseBid');
    }
    if (AUC.sabotageTimer <= 0) {
      AUC.botTick -= dt;
      if (AUC.botTick <= 0) {
        AUC.botTick = 0.75 + Math.random() * 0.85;
        const np = getMinNextBid(), act = AUC.rivals.filter(r => !r.out && AUC.leader !== r.idx);
        let anyOutNow = false;
        act.forEach(r => {
          const rCap = r.maxBid ? BigNum.min(r.budget, r.maxBid) : r.budget;
          if (np.gt(rCap)) {
            r.out = true;
            const outOfMoney = np.gt(r.budget);
            setRivalSpeech(r, outOfMoney ? getRivalLine(r, 'broke') : t('cmtOverVal'), 'out', 3.8);
            anyOutNow = true;
          }
        });
        const will = act.filter(r => !r.out && np.lte(r.maxBid ? BigNum.min(r.budget, r.maxBid) : r.budget));
        const econNow = AUC.loc ? getLocEconomy(AUC.loc.id) : null;
        const earlyContestFloor = econNow && AUC.loc && AUC.loc.id <= 1 && !AUC.isBossDuel
          ? np.toNumber() < econNow.C * 0.56
          : false;
        if (will.length > 0 && (AUC.leader === null || AUC.leader === 'player' || earlyContestFloor || Math.random() < 0.45)) {
          const b = will[Math.floor(Math.random() * will.length)];
          const effectiveAggro = earlyContestFloor ? Math.max(b.personality.aggro, 0.88) : b.personality.aggro;
          if (Math.random() < effectiveAggro || AUC.leader === null || AUC.leader === 'player') {
            AUC.currentBid = np; AUC.leader = b.idx; AUC.gavelTimer = 0; AUC.lastGavelStage = -1;
            const localizedLine = getRivalLine(b, 'bid');
            const bubbleMsg = localizedLine ? `${formatMoney(np)} · ${localizedLine}` : `${formatMoney(np)}!`;
            setRivalSpeech(b, bubbleMsg, b.isBoss ? 'boss' : 'bid', 3.9);
            b.bidAnim = AUC.time; AudioFX.play('rival');
            renderArenaStatic(); updateArenaDynamicUI();
            anyOutNow = false;
          }
        }
        if (anyOutNow) { renderArenaStatic(); updateArenaDynamicUI(); }
      }
    }
    const gBar = document.getElementById('arena-gavel-bar');
    const gLbl = document.getElementById('arena-gavel-label');
    if (AUC.leader !== null) {
      AUC.gavelTimer += dt; const ratio = Math.min(1, AUC.gavelTimer / AUC.gavelMax);
      if (gBar) gBar.style.width = (ratio * 100) + '%';
      if (ratio >= 0.78) {
        if (gLbl) gLbl.textContent = t('lastCall');
        if (AUC.lastGavelStage < 3) { AUC.lastGavelStage = 3; AUC.lastImpactTime = AUC.time; }
      } else if (ratio >= 0.48) {
        if (gLbl) gLbl.textContent = t('goingTwice');
        if (AUC.lastGavelStage < 2) { AUC.lastGavelStage = 2; AUC.lastImpactTime = AUC.time; }
      } else {
        if (gLbl) gLbl.textContent = t('goingOnce');
        if (AUC.lastGavelStage < 1 && ratio >= 0.15) { AUC.lastGavelStage = 1; AUC.lastImpactTime = AUC.time; }
      }
      if (AUC.gavelTimer >= AUC.gavelMax) finishAuction(AUC.leader === 'player');
    } else {
      if (gBar) gBar.style.width = '0%';
      if (gLbl) gLbl.textContent = t('waitingBid');
    }
  }
  drawWarehouseCanvas();
}

const LOCKPICK = { active: false, angle: 0, baseSpeed: 155, speed: 155, targetStart: 45, targetWidth: 72, hits: 0, safeMult: 2, onComplete: null };
function startSafeMinigame(safeMult, onComplete) {
  LOCKPICK.active = true; LOCKPICK.angle = 0; LOCKPICK.speed = LOCKPICK.baseSpeed; LOCKPICK.targetWidth = 72; LOCKPICK.hits = 0;
  LOCKPICK.safeMult = safeMult; LOCKPICK.targetStart = 45 + Math.random() * 210; LOCKPICK.onComplete = onComplete;
  openModal(`<div style="text-align:center;"><div class="tag tag-relic" style="margin-bottom:6px;">🔒 ¡CAJA FUERTE BLINDADA! (x${safeMult} BOTÍN)</div>
    <h2 style="margin:2px 0;">Cerradura de Precisión</h2><div class="muted">Sin límite de tiempo. Acierta <strong>3 toques seguidos</strong> en lo verde.<br><strong style="color:var(--coral)">1 solo fallo bloquea la caja fuerte al instante.</strong></div>
    <canvas id="lockpick-canvas" width="210" height="210" style="margin:10px auto;display:block;"></canvas>
    <div style="display:flex;justify-content:space-between;font-size:15px;margin-bottom:10px;"><span>Toques: <strong id="lp-hits" style="color:var(--emerald)">0 / 3</strong></span><span>Velocidad: <strong id="lp-speed" style="color:var(--gold)">x1.0 (Normal)</strong></span></div>
    <button class="btn btn-gold btn-lg" style="width:100%;" onclick="tryLockpickHit()">🔓 ¡PULSAR EN VERDE! [Espacio / Clic]</button></div>`);
}
function tryLockpickHit() {
  if (!LOCKPICK.active) return;
  const a = ((LOCKPICK.angle % 360) + 360) % 360;
  if (a >= LOCKPICK.targetStart && a <= LOCKPICK.targetStart + LOCKPICK.targetWidth) {
    LOCKPICK.hits++; AudioFX.play('safeclick'); Haptics.bid();
    const h = document.getElementById('lp-hits'), sp = document.getElementById('lp-speed');
    if (h) h.textContent = `${LOCKPICK.hits} / 3`;
    if (LOCKPICK.hits >= 3) { finishSafeMinigame(true); return; }
    if (LOCKPICK.hits === 1) { LOCKPICK.speed = LOCKPICK.baseSpeed * 1.6; LOCKPICK.targetWidth = 48; if (sp) sp.textContent = 'x1.6 (Rápida)'; }
    else if (LOCKPICK.hits === 2) { LOCKPICK.speed = LOCKPICK.baseSpeed * 2.3; LOCKPICK.targetWidth = 30; if (sp) sp.textContent = 'x2.3 (Extrema)'; }
    LOCKPICK.targetStart = (LOCKPICK.targetStart + 115 + Math.random() * 130) % (330 - LOCKPICK.targetWidth);
  } else finishSafeMinigame(false);
}
function finishSafeMinigame(success) {
  if (!LOCKPICK.active) return; LOCKPICK.active = false; closeModal();
  if (success) {
    G.stats.safesOpened++; AudioFX.play('levelup'); Haptics.win(); spawnMoneyRain(100); triggerScreenShake();
    showFloat(window.innerWidth / 2, 130, `🔓 ¡CAJA FUERTE ABIERTA! x${LOCKPICK.safeMult}!`, '#facc15');
    checkMissionCompletionsToast();
    LOCKPICK.onComplete(true);
    return;
  }
  AudioFX.play('error'); Haptics.fail();
  if (AdManager.isEnabled() && !AUC.safeRetried) {
    AUC.safeRetried = true;
    openModal(`
      <div style="text-align:center;">
        <div style="font-size:42px;">🔒</div>
        <h2 style="margin:4px 0;color:var(--coral);">¡Cerradura Bloqueada!</h2>
        <p class="muted">¿Quieres una <strong>Segunda Oportunidad</strong> en la Caja Fuerte (x${LOCKPICK.safeMult} Botín)?</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
          <button class="btn btn-gold flex-1" onclick="AdManager.watch('safe_retry', () => startSafeMinigame(LOCKPICK.safeMult, LOCKPICK.onComplete))">📺 Reintentar Caja (Anuncio)</button>
          <button class="btn flex-1" onclick="closeModal(); LOCKPICK.onComplete(false);">Continuar sin bonus</button>
        </div>
      </div>
    `);
    return;
  }
  showFloat(window.innerWidth / 2, 130, '🔒 ¡FALLO! Cerradura bloqueada', '#ef4444');
  LOCKPICK.onComplete(false);
}
function stepLockpick(dt) {
  if (!LOCKPICK.active) return;
  LOCKPICK.angle = (LOCKPICK.angle + LOCKPICK.speed * dt) % 360;
  const cv = document.getElementById('lockpick-canvas');
  if (cv) {
    const c = cv.getContext('2d'), cx = 105, cy = 105, r = 80;
    if (typeof setVectorMode === 'function') setVectorMode(c);
    c.clearRect(0, 0, 210, 210);
    c.fillStyle = '#080a11'; c.beginPath(); c.arc(cx, cy, r + 14, 0, 6.28); c.fill();
    c.strokeStyle = '#334155'; c.lineWidth = 14; c.beginPath(); c.arc(cx, cy, r, 0, 6.28); c.stroke();
    c.strokeStyle = '#10b981'; c.lineWidth = 16; c.beginPath(); c.arc(cx, cy, r, (LOCKPICK.targetStart - 90) * 0.01745, (LOCKPICK.targetStart + LOCKPICK.targetWidth - 90) * 0.01745); c.stroke();
    const nr = (LOCKPICK.angle - 90) * 0.01745; c.strokeStyle = '#facc15'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(nr) * (r + 10), cy + Math.sin(nr) * (r + 10)); c.stroke();
    vCircle(c, cx, cy, 6, '#facc15', '#05070b', 1.5);
  }
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && typeof SKILL_TREE_TOUR !== 'undefined' && SKILL_TREE_TOUR.active) {
    endSkillTreeTour(false); return;
  }
  if (e.key === 'F9') { e.preventDefault(); toggleAdminMode(); return; }
  if (LOCKPICK.active && e.code === 'Space') { e.preventDefault(); tryLockpickHit(); return; }
  if (AUC.active && !isTutorialPaused() && document.activeElement.tagName !== 'INPUT') {
    if (e.code === 'Space' && AUC.phase === 'bid') { e.preventDefault(); playerBidMin(); }
    else if ((e.key === 's' || e.key === 'S') && AUC.phase === 'inspect') { e.preventDefault(); skipInspection(); }
  }
});

function advanceBossTournamentRound() {
  if (!AUC.duel) return;
  AUC.duel.round++;
  AUC.duelResultStatus = null;
  startBossTournamentRound();
}

function finishAuction(playerWon) {
  AUC.phase = 'result'; AUC.shutterTarget = 0; AUC.lastImpactTime = AUC.time;
  AUC.duelResultStatus = null;
  if (typeof window !== 'undefined' && window.BidEmpireAdBridge && window.BidEmpireAdBridge.gameplayStop) {
    window.BidEmpireAdBridge.gameplayStop();
  }
  AudioFX.play('gavel'); Haptics.gavel(); setTimeout(() => AudioFX.play('shutter'), 120);
  setAuctioneerSpeech(playerWon ? '¡VENDIDO! ¡Martillazo para ti!' : '¡VENDIDO a la sala!', true);
  const panel = document.getElementById('arena-controls-panel'); panel.classList.remove('gavel-shake'); void panel.offsetWidth; panel.classList.add('gavel-shake');

  const inspectedCount = AUC.items.filter(i => i.revealed || i.scanned).length;

  // Duelo Eliminatorio de Jefe (3 a 5 rondas cerradas por Ganancia Neta Acumulada)
  if (AUC.isBossDuel && AUC.duel) {
    const d = AUC.duel;
    const ch = STORY_DATA[d.chIdx];
    const nobodyBought = Boolean(AUC.duelNobodyBought);
    const bidNum = nobodyBought ? 0 : Math.round(AUC.currentBid.toNumber());
    const realLotBN = AUC.items.reduce((acc, it) => acc.add(it.value), new BigNum(0, 0));
    const duelTrainEdge = getHaggleTrainingState(d.chIdx);
    const trainResaleMult = playerWon ? (1 + duelTrainEdge.resalePct / 100) : 1;
    const realLotNum = Math.round(realLotBN.toNumber() * trainResaleMult);
    const isTrap = Boolean(AUC.loc && AUC.loc.isTrapLot);
    const roundNetDelta = nobodyBought ? 0 : Math.round(realLotNum - bidNum);

    if (playerWon) {
      d.playerBudget = Math.max(0, d.playerBudget - bidNum);
      d.playerNetProfit = (d.playerNetProfit || 0) + roundNetDelta;
      d.playerWins++;
      G.money = G.money.gte(AUC.currentBid) ? G.money.sub(AUC.currentBid) : new BigNum(0, 0);
      G.stats.auctionsWon++; G.winStreak++; if (G.winStreak > G.bestStreak) G.bestStreak = G.winStreak;
      AUC.items.forEach(it => { if (!G.discoveredItems.includes(it.key)) G.discoveredItems.push(it.key); });
    } else if (!nobodyBought) {
      d.bossBudget = Math.max(0, d.bossBudget - bidNum);
      d.bossNetProfit = (d.bossNetProfit || 0) + roundNetDelta;
      d.bossWins++;
      if (isTrap || roundNetDelta < 0) d.bossTrapsBought++;
    }

    const isFinal = d.round >= d.totalRounds;
    let status = 'advance_passed';
    if (!isFinal && d.bossBudget < d.minNextReserve) {
      status = 'tournament_won';
      d.lastRoundExplanation = `¡K.O. Económico! Dejaste a ${ch ? ch.bossShort : 'Jefe'} con ${formatMoney(d.bossBudget)} (< ${formatMoney(d.minNextReserve)} mínimos).`;
    } else if (!isFinal && d.playerBudget < d.minNextReserve) {
      status = 'eliminated_bankrupt';
      d.lastRoundExplanation = `Te quedaste con ${formatMoney(d.playerBudget)} de presupuesto cerrado (< ${formatMoney(d.minNextReserve)} mínimos).`;
    } else if (isFinal) {
      const playerLeadsNet = d.playerNetProfit > d.bossNetProfit || (d.playerNetProfit === d.bossNetProfit && d.playerBudget >= d.bossBudget);
      status = playerLeadsNet ? 'tournament_won' : 'eliminated_final';
      d.lastRoundExplanation = playerLeadsNet
        ? `Ganaste por Balance Neto Final: Tú ${formatSignedDollar(d.playerNetProfit)} vs ${ch ? ch.bossShort : 'Jefe'} ${formatSignedDollar(d.bossNetProfit)}.`
        : `Balance Neto Final insuficiente: Tú ${formatSignedDollar(d.playerNetProfit)} vs ${ch ? ch.bossShort : 'Jefe'} ${formatSignedDollar(d.bossNetProfit)}.`;
    } else if (playerWon) {
      status = 'advance_win';
      d.lastRoundExplanation = `Ganaste el lote por ${formatMoney(bidNum)} (valor real ${formatMoney(realLotNum)} → ${formatSignedDollar(roundNetDelta)} neto).`;
    } else if (nobodyBought) {
      status = 'advance_passed';
      d.lastRoundExplanation = `Nadie superó el techo del lote (0 $ neto para ambos). Pasas limpio a la Ronda ${d.round + 1}.`;
    } else if (roundNetDelta < 0) {
      status = 'advance_boss_trapped';
      d.lastRoundExplanation = `¡Trampa perfecta! ${ch ? ch.bossShort : 'El Jefe'} pagó ${formatMoney(bidNum)} por algo de ${formatMoney(realLotNum)} (${formatSignedDollar(roundNetDelta)} neto).`;
    } else {
      status = 'advance_passed';
      d.lastRoundExplanation = `${ch ? ch.bossShort : 'El Jefe'} compró el lote por ${formatMoney(bidNum)} (${formatSignedDollar(roundNetDelta)} neto). Pasas limpio a la Ronda ${d.round + 1}.`;
    }
    AUC.duelResultStatus = status;
    renderBossDuelBar();

    if (status === 'tournament_won') {
      triggerScreenShake(); Haptics.win(); AudioFX.play('levelup');
      if (ch) {
        if (ch.bossId && !G.story.bossesDefeated.includes(ch.bossId)) G.story.bossesDefeated.push(ch.bossId);
        if (ch.clueId && !G.story.cluesFound.includes(ch.clueId)) G.story.cluesFound.push(ch.clueId);
        if (G.story.chapter <= d.chIdx) {
          G.story.chapter = Math.min(STORY_DATA.length, d.chIdx + 1);
          G.storyStep = G.story.chapter;
          G.haggleTraining = {
            chapter: G.story.chapter,
            level: 0,
            drillsWon: (G.haggleTraining && G.haggleTraining.drillsWon) || 0
          };
          notifyChapterUnlock(G.story.chapter);
        }
        checkAuctionLevelUnlocks();
        const eraCashReward = new BigNum(Math.round(ch.rewardCash * getEraDifficultyFactor()), 0).mul(getPrestigeMult());
        addMoney(eraCashReward, true, true);
        addXP(ch.rewardXp);
        if (d.chIdx === 9 || ch.bossId === 'arquitecto') {
          G.story.freeMode = true;
          G.story.endingId = (G.story.karma || 0) >= 0 ? 'legal_empire' : 'street_king';
          if (!G.relics.some(r => r && r.id === 'rel_master_watch')) {
            const masterWatch = { id: 'rel_master_watch', name: 'Legado Comercial (Reloj Maestro)', icon: '👑', cat: 'luxury', bonusText: '+30% Valor Global', type: 'global', val: 0.30 };
            const emptySlot = G.relics.findIndex(r => r === null);
            if (emptySlot !== -1) {
              G.relics[emptySlot] = masterWatch;
              notifyRelicToast(masterWatch);
            }
            else addMoney(new BigNum(Math.round(45000 * getEraDifficultyFactor()), 0).mul(getSaleMarginMult()), true, true);
          }
          showFloat(window.innerWidth / 2, 85, '👑 ¡LEGADO COMERCIAL Y PRESTIGIO DESBLOQUEADOS!', '#facc15');
        }
        if (d.chIdx + 1 < STORY_DATA.length) PENDING_STAGE_INTRO_CH = d.chIdx + 1;
      }
      if (playerWon) {
        if (AUC.hasSafe) startSafeMinigame(AUC.safeMult, (ok) => resolveWonPayout(ok ? AUC.safeMult : 1));
        else resolveWonPayout(1);
        return;
      }
      let totalEstWin = new BigNum(0, 0), bdWin = '';
      AUC.items.forEach(it => { totalEstWin = totalEstWin.add(it.value); bdWin += `<div class="stat-row"><span>${it.isMystery ? '📦' : it.cat.icon} ${it.name} ${it.isJackpot ? '⭐' : ''}</span><strong style="color:var(--gold)">${formatMoney(it.value)}</strong></div>`; });
      const winnerRivalWin = AUC.rivals[0] || null;
      showAuctionResultPanel(false, totalEstWin, bdWin, 0, false, 1, {
        winnerName: nobodyBought ? 'Nadie (Desierto)' : (winnerRivalWin ? winnerRivalWin.name : (ch ? ch.bossName : 'Jefe')),
        winnerRemaining: new BigNum(d.bossBudget, 0),
        instantCashTotal: new BigNum(0, 0)
      });
      return;
    }

    if (playerWon) {
      triggerScreenShake(); Haptics.win();
      if (AUC.hasSafe) startSafeMinigame(AUC.safeMult, (ok) => resolveWonPayout(ok ? AUC.safeMult : 1));
      else resolveWonPayout(1);
      return;
    }

    if (status !== 'advance_boss_trapped' && status !== 'advance_passed') G.winStreak = 0;
    let totalEst = new BigNum(0, 0), bd = '';
    AUC.items.forEach(it => { totalEst = totalEst.add(it.value); bd += `<div class="stat-row"><span>${it.isMystery ? '📦' : it.cat.icon} ${it.name} ${it.isJackpot ? '⭐' : ''}</span><strong style="color:var(--gold)">${formatMoney(it.value)}</strong></div>`; });
    const winnerRival = AUC.rivals[0] || null;
    const winnerName = nobodyBought ? 'Nadie (Desierto)' : (winnerRival ? winnerRival.name : (ch ? ch.bossName : 'Jefe'));
    showAuctionResultPanel(false, totalEst, bd, 0, false, 1, {
      winnerName,
      winnerRemaining: new BigNum(d.bossBudget, 0),
      instantCashTotal: new BigNum(0, 0)
    });
    return;
  }

  // Subasta normal
  if (!playerWon) {
    G.winStreak = 0; let totalEst = new BigNum(0, 0), bd = '';
    AUC.items.forEach(it => { totalEst = totalEst.add(it.value); bd += `<div class="stat-row"><span>${it.isMystery ? '📦' : it.cat.icon} ${it.name} ${it.isJackpot ? '⭐' : ''}</span><strong style="color:var(--gold)">${formatMoney(it.value)}</strong></div>`; });
    const winnerRival = (AUC.leader !== null && AUC.leader !== 'player')
      ? AUC.rivals.find(r => r.idx === AUC.leader)
      : (AUC.rivals.find(r => !r.out) || AUC.rivals[0] || null);
    const winnerName = winnerRival ? winnerRival.name : 'Postor de Sala';
    const winnerRemaining = winnerRival ? BigNum.max(0, winnerRival.budget.sub(AUC.currentBid)).floor() : new BigNum(0, 0);
    recordStageAuctionProgress({ locId: AUC.loc.id, won: false, inspectedCount, profitPos: false, earnedVal: 0 });
    showAuctionResultPanel(false, totalEst, bd, 0, false, 1, {
      winnerName,
      winnerRemaining,
      instantCashTotal: new BigNum(0, 0)
    });
    return;
  }

  triggerScreenShake(); Haptics.win(); AudioFX.play('levelup');
  spawnItemSparks(0.5, 0.55, '#e0f2fe', 34);
  G.money = G.money.gte(AUC.currentBid) ? G.money.sub(AUC.currentBid) : new BigNum(0, 0);
  G.stats.auctionsWon++; if (AUC.isShip) G.stats.shipsWon++; G.winStreak++; if (G.winStreak > G.bestStreak) G.bestStreak = G.winStreak;
  let newD = 0; AUC.items.forEach(it => { if (!G.discoveredItems.includes(it.key)) { G.discoveredItems.push(it.key); newD++; } });
  if (newD > 0) showFloat(window.innerWidth / 2, 95, `📖 +${newD} en el Álbum (+${(newD * 1.5).toFixed(1).replace(/\.0$/, '')}%!)`, '#38bdf8');

  if (AUC.hasSafe) startSafeMinigame(AUC.safeMult, (ok) => resolveWonPayout(ok ? AUC.safeMult : 1));
  else resolveWonPayout(1);
}

function resolveWonPayout(safeMult) {
  const streakMult = getStreakMult(), isVip = AUC.event && AUC.event.id === 'vip';
  const critChance = getSoftCappedStats().workshopCrit;
  const vipMult = getVipOrderMultiplier();
  let totalEst = new BigNum(0, 0), instantCash = new BigNum(0, 0), bd = '', hadJackpot = false;
  let vipTriggered = false;

  const duelResaleMult = (AUC.isBossDuel && AUC.duel) ? (1 + getHaggleTrainingState(AUC.duel.chIdx).resalePct / 100) : 1;
  AUC.items.forEach(it => {
    let sv = it.value.mul(safeMult).mul(streakMult).mul(duelResaleMult);
    if (it.isJackpot) hadJackpot = true;
    const isVipMatch = !AUC.isBossDuel && !it.isFake && G.vipOrder && it.key === G.vipOrder.itemKey;
    const isCrit = !it.isFake && critChance > 0 && Math.random() < critChance;
    if (isCrit) sv = sv.mul(1.25).floor();
    if (isVipMatch) {
      sv = sv.mul(vipMult).floor();
      vipTriggered = true;
    }
    if (it.relicData && !it.isFake && !AUC.isBossDuel) {
      const es = G.relics.findIndex(r => r === null);
      if (es !== -1) {
        G.relics[es] = it.relicData;
        showFloat(window.innerWidth / 2, 145, `🏆 ¡Reliquia a Vitrina: ${it.relicData.name}!`, '#eab308');
        notifyRelicToast(it.relicData);
      }
    }
    it.value = sv.floor();
    totalEst = totalEst.add(it.value);
    instantCash = instantCash.add(it.value);
    const tagExtra = isVipMatch ? ` 👑VIP x${vipMult % 1 === 0 ? vipMult : vipMult.toFixed(2)}` : (isCrit ? ' ✨CRIT' : '');
    bd += `<div class="stat-row"><span>${it.isMystery ? '📦' : it.cat.icon} ${it.name} ${it.isFake ? '⚠️RÉPLICA' : (it.isJackpot ? '💎JACKPOT' : '')}${tagExtra}</span><strong style="color:${it.isFake ? 'var(--coral)' : 'var(--emerald)'}">+${formatMoney(it.value)}</strong></div>`;
  });

  if (vipTriggered) {
    G.stats.vipOrdersCompleted = (G.stats.vipOrdersCompleted || 0) + 1;
    G.vipOrder = createVipOrder();
    G.vipRefreshCd = 0;
    showFloat(window.innerWidth / 2, 118, `👑 ¡ENCARGO VIP COMPLETADO (x${vipMult % 1 === 0 ? vipMult : vipMult.toFixed(2)})!`, '#eab308');
  }

  if (hadJackpot) {
    showFloat(window.innerWidth / 2, 130, '💎 ¡¡¡JACKPOT ENCONTRADO!!!', '#facc15');
    spawnMoneyRain(130); triggerScreenShake();
  }
  if (isVip) {
    const rel = RELIC_POOL[Math.floor(Math.random() * RELIC_POOL.length)], es = G.relics.findIndex(r => r === null);
    if (es !== -1) { G.relics[es] = rel; showFloat(window.innerWidth / 2, 150, `🎩 ¡Reliquia VIP: ${rel.name}!`, '#facc15'); notifyRelicToast(rel); }
    else {
      const bonusRelicCash = new BigNum(Math.round(Math.max(getActiveCn() * 1.1, 4500 * getEraDifficultyFactor())), 0).mul(getSaleMarginMult()).floor();
      instantCash = instantCash.add(bonusRelicCash);
      totalEst = totalEst.add(bonusRelicCash);
    }
  }
  G.stats.itemsSold = (G.stats.itemsSold || 0) + AUC.items.length;
  if (totalEst.gte(AUC.currentBid)) G.stats.profitAuctions = (G.stats.profitAuctions || 0) + 1;
  if (!AUC.items.some(x => x.isFake)) G.stats.perfectLots = (G.stats.perfectLots || 0) + 1;

  if (instantCash.gt(0)) addMoney(instantCash, true, true);
  if (!AUC.isBossDuel) {
    const inspectedCount = AUC.items.filter(i => i.revealed || i.scanned).length;
    recordStageAuctionProgress({
      locId: AUC.loc.id,
      won: true,
      inspectedCount,
      profitPos: totalEst.gte(AUC.currentBid),
      earnedVal: totalEst.toNumber()
    });
  }
  addXP(Math.round((16 + AUC.loc.reqAucLvl * 14 + (AUC.isShip ? 75 : 0)) * (isVip ? 1.5 : 1)));
  if (totalEst.gte(AUC.currentBid)) spawnMoneyRain(AUC.isShip || AUC.isBossDuel ? 90 : 55);
  checkMissionCompletionsToast();
  showAuctionResultPanel(true, totalEst, bd, 0, safeMult > 1, safeMult, {
    winnerName: 'Tú',
    winnerRemaining: AUC.isBossDuel && AUC.duel ? new BigNum(AUC.duel.playerBudget, 0) : G.money.clone(),
    instantCashTotal: instantCash
  });
}

function classifyAuctionItemCondition(it) {
  if (it.isFake) return 'Réplica';
  const condId = it.condition ? it.condition.id : '';
  const dmg = it.assignedDamageState || '';
  if (condId === 'worn' || condId === 'dusty' || dmg === 'dirty' || dmg === 'worn' || dmg === 'broken') {
    return 'Dañado';
  }
  return 'Impecable';
}

function serializeBigNum(bn) {
  const b = bn instanceof BigNum ? bn : new BigNum(bn || 0, 0);
  return { m: b.m, e: b.e };
}

function recordCompletedAuctionSummary(won, totalEst, meta = {}) {
  const bidBN = AUC.currentBid.clone();
  const totBN = totalEst.clone();
  const netBN = won ? totBN.sub(bidBN) : new BigNum(0, 0);
  const spreadBN = totBN.sub(bidBN);
  const items = AUC.items.map(it => ({
    key: it.key,
    icon: it.relicData ? it.relicData.icon : (it.cat ? it.cat.icon : '📦'),
    name: it.relicData ? it.relicData.name : it.name,
    status: classifyAuctionItemCondition(it),
    value: serializeBigNum(it.value),
    apparentValue: it.apparentValue ? serializeBigNum(it.apparentValue) : null,
    isFake: Boolean(it.isFake),
    isJackpot: Boolean(it.isJackpot),
    isMystery: Boolean(it.isMystery)
  }));

  if (won) {
    const netNum = Math.round(netBN.toNumber());
    G.stats.totalNetProfit = (G.stats.totalNetProfit || 0) + netNum;
    if (netNum > (G.stats.bestDeal || 0)) G.stats.bestDeal = netNum;
  }

  const summaryId = 'auc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
  const historyRecord = {
    id: summaryId,
    timestamp: Date.now(),
    locName: AUC.currentLotName || getLocDisplayName(AUC.loc ? AUC.loc.id : 0) || 'Unit',
    won: Boolean(won),
    isBossDuel: Boolean(AUC.isBossDuel),
    duelResultStatus: AUC.duelResultStatus || null,
    bossChapter: AUC.bossChapter,
    winnerName: meta.winnerName || (won ? t('youTag') : 'Postor'),
    winnerRemaining: serializeBigNum(meta.winnerRemaining || 0),
    winningBid: serializeBigNum(bidBN),
    totalValue: serializeBigNum(totBN),
    netBalance: serializeBigNum(netBN),
    lotSpread: serializeBigNum(spreadBN),
    adClaimed: false,
    safeMult: meta.safeMult || 1,
    sentToShop: meta.sentToShop || 0,
    items
  };

  if (!Array.isArray(G.auctionHistory)) G.auctionHistory = [];
  G.auctionHistory = [historyRecord, ...G.auctionHistory.filter(h => h.id !== summaryId)].slice(0, 25);

  LAST_AUCTION_SUMMARY = {
    ...historyRecord,
    instantCashTotal: meta.instantCashTotal ? meta.instantCashTotal.clone() : new BigNum(0, 0)
  };
  return LAST_AUCTION_SUMMARY;
}

function getStatusBadgeClass(status) {
  if (status === 'Réplica') return 'status-replica';
  if (status === 'Dañado') return 'status-danado';
  return 'status-impecable';
}

function openPostAuctionSummaryModal(summary) {
  if (!summary) return;
  const won = Boolean(summary.won);
  const bidBN = BigNum.fromJSON(summary.winningBid);
  const remBN = BigNum.fromJSON(summary.winnerRemaining);
  const totBN = BigNum.fromJSON(summary.totalValue);
  const netBN = BigNum.fromJSON(summary.netBalance);
  const spreadBN = BigNum.fromJSON(summary.lotSpread || totBN.sub(bidBN));
  const netPos = netBN.gte(0);
  const spreadPos = spreadBN.gte(0);

  const itemsHtml = summary.items.map(it => {
    const valBN = BigNum.fromJSON(it.value);
    const appBN = it.apparentValue ? BigNum.fromJSON(it.apparentValue) : null;
    const fakeNote = it.isFake && appBN && appBN.gt(valBN)
      ? `<span class="muted" style="font-size:11px;">(est. ${formatDollar(appBN)})</span>`
      : '';
    return `
      <div class="post-auc-item-row">
        <div class="post-auc-item-left">
          <span style="font-size:18px;">${it.icon || '📦'}</span>
          <span class="post-auc-item-name">${escapeHtmlStr(it.name)}${it.isJackpot ? ' 💎' : ''}${it.isMystery ? ' 📦' : ''}</span>
        </div>
        <div class="post-auc-item-right">
          ${fakeNote}
          <span class="status-badge ${getStatusBadgeClass(it.status)}">${escapeHtmlStr(it.status)}</span>
          <strong style="color:${it.isFake ? 'var(--coral)' : 'var(--gold)'};min-width:68px;text-align:right;">${formatDollar(valBN)}</strong>
        </div>
      </div>
    `;
  }).join('');

  const outcomeTitle = won
    ? '¡LOTE LIQUIDADO AL CONTADO!'
    : `LOTE PERDIDO — Ganador: ${escapeHtmlStr(summary.winnerName)}`;

  const adDisabledAttr = (!won || summary.adClaimed) ? 'disabled' : '';
  const adBtnLabel = summary.adClaimed
    ? '✅ +20% BONO APLICADO'
    : (!won ? '📺 VER ANUNCIO (+20% SOLO AL GANAR)' : '📺 VER ANUNCIO (+20% VALOR DEL BOTÍN)');

  const html = `
    <div id="post-auction-summary-modal" class="post-auc-summary">
      <div class="post-auc-banner ${won ? 'won' : 'lost'}">
        <div style="font-size:32px;line-height:1;">${won ? (summary.isBossDuel ? '🏆' : '🎉') : '🔨'}</div>
        <h2 style="color:${won ? 'var(--emerald)' : 'var(--coral)'};">${outcomeTitle}</h2>
        <div class="muted">${escapeHtmlStr(summary.locName)}${summary.adClaimed ? ' • <strong class="txt-purple">+20% Anuncio Activo</strong>' : ''}</div>
      </div>

      <div class="post-auc-meta-grid">
        <div class="post-auc-meta-cell">
          <span class="muted">🔨 Puja Ganadora</span>
          <strong class="txt-gold">${formatDollar(bidBN)}</strong>
        </div>
        <div class="post-auc-meta-cell">
          <span class="muted">💰 Dinero restante (${escapeHtmlStr(won ? 'Tuyo' : summary.winnerName)})</span>
          <strong class="txt-cyan">${formatDollar(remBN)}</strong>
        </div>
        <div class="post-auc-meta-cell">
          <span class="muted">📦 Venta Directa del Lote</span>
          <strong class="txt-emerald">${formatDollar(totBN)}</strong>
        </div>
      </div>

      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <strong style="font-size:12px;text-transform:uppercase;">${won ? `Desglose liquidado (${summary.items.length} objetos)` : `Objetos del lote perdido (${summary.items.length})`}</strong>
          ${won ? `<span class="tag tag-rare">💰 Liquidación 100% Directa</span>` : ''}
        </div>
        <div class="post-auc-items-list">${itemsHtml}</div>
      </div>

      ${won
        ? `<div class="post-auc-balance-box">
            <span><strong>Balance Neto:</strong> ${formatDollar(totBN)} - ${formatDollar(bidBN)}</span>
            <strong style="font-size:16px;color:${netPos ? 'var(--emerald)' : 'var(--coral)'};">
              = ${netPos ? '+' : ''}${formatDollar(netBN)}
            </strong>
          </div>`
        : `<div class="post-auc-balance-box">
            <span><strong>Balance del Lote (Valor - Puja):</strong> ${formatDollar(totBN)} - ${formatDollar(bidBN)}</span>
            <strong style="font-size:15px;color:${spreadPos ? 'var(--emerald)' : 'var(--coral)'};">
              ${spreadPos ? '+' : ''}${formatDollar(spreadBN)} (No pagado)
            </strong>
          </div>`
      }

      <div class="post-auc-footer">
        <button class="btn btn-purple btn-lg ad-slot" id="btn-post-auc-ad" ${adDisabledAttr} onclick="claimPostAuctionAdBonus()">${adBtnLabel}</button>
        <button class="btn btn-gold btn-lg" id="btn-post-auc-continue" onclick="continueFromPostAuctionModal()">${(summary.isBossDuel && AUC.duelResultStatus === 'tournament_won') ? '🏆 VER VICTORIA DE CAPÍTULO' : '➡️ CONTINUAR'}</button>
      </div>
    </div>
  `;

  openModal(html);
  AdManager.syncVisibility();
}

function claimPostAuctionAdBonus() {
  if (!LAST_AUCTION_SUMMARY || !LAST_AUCTION_SUMMARY.won || LAST_AUCTION_SUMMARY.adClaimed) return;
  AdManager.watch('auction_loot_20', () => {
    const s = LAST_AUCTION_SUMMARY;
    if (!s || !s.won || s.adClaimed) return;

    const oldTotalBN = BigNum.fromJSON(s.totalValue);
    let newTotalBN = new BigNum(0, 0);
    s.items = s.items.map(it => {
      const oldVal = BigNum.fromJSON(it.value);
      let nextVal = oldVal.mul(1.2).floor();
      if (oldVal.gt(0) && nextVal.lte(oldVal)) nextVal = oldVal.add(1);
      newTotalBN = newTotalBN.add(nextVal);
      return { ...it, value: serializeBigNum(nextVal) };
    });

    const totalBonusBN = BigNum.max(1, newTotalBN.sub(oldTotalBN));
    const addedBN = addMoney(totalBonusBN, true, true);

    const bidBN = BigNum.fromJSON(s.winningBid);
    s.totalValue = serializeBigNum(newTotalBN);
    const newNetBN = newTotalBN.sub(bidBN);
    s.netBalance = serializeBigNum(newNetBN);
    s.winnerRemaining = serializeBigNum(G.money);
    s.adClaimed = true;

    G.stats.totalNetProfit = (G.stats.totalNetProfit || 0) + Math.round(addedBN.toNumber());
    if (newNetBN.toNumber() > (G.stats.bestDeal || 0)) G.stats.bestDeal = Math.round(newNetBN.toNumber());

    if (Array.isArray(G.auctionHistory)) {
      const idx = G.auctionHistory.findIndex(h => h.id === s.id);
      if (idx !== -1) {
        G.auctionHistory[idx] = {
          ...G.auctionHistory[idx],
          totalValue: s.totalValue,
          netBalance: s.netBalance,
          winnerRemaining: s.winnerRemaining,
          adClaimed: true,
          items: s.items
        };
      }
    }

    renderLastResultInline(s);
    saveGame(true);
    updateUI();
    if (currentTab === 'hq') renderHQ();
    spawnMoneyRain(45);
    showFloat(window.innerWidth / 2, 115, `📺 +20% (+${formatMoney(totalBonusBN)})`, '#a855f7');
    if (document.getElementById('post-auction-summary-modal')) openPostAuctionSummaryModal(s);
  });
}

const BOSS_CINEMATIC = {
  active: false,
  chIdx: 0,
  startMs: 0,
  durationMs: 4500,
  skipUnlockMs: 1500,
  completed: false,
  rafId: null
};

function stopBossCinematicLoop() {
  BOSS_CINEMATIC.active = false;
  if (BOSS_CINEMATIC.rafId) {
    cancelAnimationFrame(BOSS_CINEMATIC.rafId);
    BOSS_CINEMATIC.rafId = null;
  }
}

function renderBossVictoryCinematicFrame(elapsedMs) {
  const chIdx = BOSS_CINEMATIC.chIdx;
  const ch = STORY_DATA[chIdx] || STORY_DATA[0];
  const isFinal = chIdx >= STORY_DATA.length - 1;
  const cv = document.getElementById('boss-victory-canvas');
  if (cv && typeof drawBossVictoryCinematic === 'function') {
    drawBossVictoryCinematic(cv, elapsedMs, {
      chapterNum: ch.num,
      locName: ch.locName,
      bossId: ch.bossId,
      bossName: ch.bossName,
      unlocksPrestige: isFinal
    });
  }

  const skipBtn = document.getElementById('btn-skip-boss-cinematic');
  const nextBtn = document.getElementById('btn-advance-next-chapter');
  const skipBar = document.getElementById('boss-cinematic-skip-bar');
  const marcosBox = document.getElementById('boss-cinematic-marcos');
  const canSkip = elapsedMs >= BOSS_CINEMATIC.skipUnlockMs;
  const isDone = elapsedMs >= BOSS_CINEMATIC.durationMs;

  if (skipBar) {
    const pct = Math.min(100, Math.round((elapsedMs / BOSS_CINEMATIC.durationMs) * 100));
    skipBar.style.width = `${pct}%`;
  }
  if (skipBtn) {
    if (isDone) {
      skipBtn.style.display = 'none';
    } else if (canSkip) {
      skipBtn.disabled = false;
      skipBtn.textContent = '⏭️ Saltar Animación';
    } else {
      const rem = Math.max(0.1, (BOSS_CINEMATIC.skipUnlockMs - elapsedMs) / 1000);
      skipBtn.disabled = true;
      skipBtn.textContent = `⏳ Saltar (${rem.toFixed(1)}s)`;
    }
  }
  if (marcosBox && elapsedMs >= 1150) {
    marcosBox.classList.add('revealed');
  }
  if (nextBtn) {
    nextBtn.disabled = !isDone;
    if (isDone) {
      nextBtn.classList.add('btn-gold');
      nextBtn.textContent = isFinal ? '👑 RECLAMAR LEGADO COMERCIAL' : `➡️ AVANZAR AL CAPÍTULO ${ch.num + 1}`;
    } else {
      nextBtn.classList.remove('btn-gold');
      nextBtn.textContent = `🎬 Celebrando Cap. ${ch.num}...`;
    }
  }
}

function openBossVictoryCinematic(chIdx) {
  stopBossCinematicLoop();
  const idx = Math.max(0, Math.min(STORY_DATA.length - 1, Number(chIdx) || 0));
  const ch = STORY_DATA[idx] || STORY_DATA[0];
  const isFinal = idx >= STORY_DATA.length - 1;

  BOSS_CINEMATIC.active = true;
  BOSS_CINEMATIC.chIdx = idx;
  BOSS_CINEMATIC.startMs = performance.now();
  BOSS_CINEMATIC.completed = false;

  AudioFX.play('levelup');
  Haptics.win();
  spawnMoneyRain(100);

  openModal(`
    <div id="boss-victory-cinematic" class="boss-victory-cinematic" data-testid="boss-victory-cinematic">
      <div class="boss-cin-header">
        <span class="tag tag-relic">🎬 VICTORIA • ${escapeHtmlStr(ch.title)}</span>
        <span class="tag tag-rare">${isFinal ? '👑 FINAL IMPERIAL 10/10' : `🏅 MEDALLA ${escapeHtmlStr(ch.locName.toUpperCase())}`}</span>
      </div>

      <div class="boss-cin-stage">
        <canvas id="boss-victory-canvas" data-testid="boss-victory-canvas" width="560" height="215"></canvas>
        <div class="boss-cin-progress"><div id="boss-cinematic-skip-bar" class="boss-cin-progress-fill"></div></div>
      </div>

      <div id="boss-cinematic-marcos" class="boss-cin-marcos">
        <div class="boss-cin-marcos-av">🧢</div>
        <div class="boss-cin-marcos-copy">
          <div style="font-weight:800;font-size:12px;color:var(--gold);">MARCOS • HERMANO MAYOR</div>
          <div style="font-size:13px;line-height:1.35;">${escapeHtmlStr(ch.victoryMarcos || '')}</div>
          <div class="muted" style="font-size:11.5px;margin-top:3px;">📌 <strong>Pista #${ch.num}:</strong> ${escapeHtmlStr(ch.clueTitle)} — ${escapeHtmlStr(ch.clueDesc)}</div>
        </div>
      </div>

      <div class="boss-cinematic-controls">
        <button class="btn btn-sm" id="btn-skip-boss-cinematic" disabled onclick="skipBossVictoryCinematic()">⏳ Saltar (1.5s)</button>
        <button class="btn btn-lg flex-1" id="btn-advance-next-chapter" disabled onclick="advanceFromBossVictoryCinematic()">🎬 Celebrando Cap. ${ch.num}...</button>
      </div>
    </div>
  `);

  const tick = (now) => {
    if (!BOSS_CINEMATIC.active || !document.getElementById('boss-victory-cinematic')) {
      stopBossCinematicLoop();
      return;
    }
    const elapsed = now - BOSS_CINEMATIC.startMs;
    renderBossVictoryCinematicFrame(elapsed);
    if (elapsed >= BOSS_CINEMATIC.durationMs) {
      BOSS_CINEMATIC.completed = true;
      BOSS_CINEMATIC.rafId = null;
      return;
    }
    BOSS_CINEMATIC.rafId = requestAnimationFrame(tick);
  };
  BOSS_CINEMATIC.rafId = requestAnimationFrame(tick);
}

function skipBossVictoryCinematic() {
  if (!BOSS_CINEMATIC.active) return;
  const elapsed = performance.now() - BOSS_CINEMATIC.startMs;
  if (elapsed < BOSS_CINEMATIC.skipUnlockMs) return;
  BOSS_CINEMATIC.completed = true;
  if (BOSS_CINEMATIC.rafId) {
    cancelAnimationFrame(BOSS_CINEMATIC.rafId);
    BOSS_CINEMATIC.rafId = null;
  }
  AudioFX.play('click');
  Haptics.tap();
  renderBossVictoryCinematicFrame(BOSS_CINEMATIC.durationMs);
}

function advanceFromBossVictoryCinematic() {
  const chIdx = BOSS_CINEMATIC.chIdx;
  const elapsed = performance.now() - BOSS_CINEMATIC.startMs;
  if (!BOSS_CINEMATIC.completed && elapsed < BOSS_CINEMATIC.durationMs) return;
  stopBossCinematicLoop();
  closeModal();
  if (AUC.active) abandonAuction();
  if (currentTab === 'hq') renderHQ();
  else if (currentTab === 'auctions') renderLocations();
  updateUI();

  if (PENDING_BOSS_DECISION_CH !== null) {
    const ch = PENDING_BOSS_DECISION_CH;
    PENDING_BOSS_DECISION_CH = null;
    const triggered = maybeTriggerChapterDecision(ch);
    if (triggered) return;
  }
  if (chIdx === 9 && G.story && G.story.endingId) {
    setTimeout(() => openStoryEndingModal(G.story.endingId), 120);
    return;
  }
  if (PENDING_STAGE_INTRO_CH !== null) {
    const nextCh = PENDING_STAGE_INTRO_CH;
    PENDING_STAGE_INTRO_CH = null;
    setTimeout(() => maybeTriggerStageIntroMarcos(nextCh), 120);
  }
}

function continueFromPostAuctionModal() {
  closeModal();
  if (AUC.isBossDuel && AUC.duelResultStatus === 'tournament_won') {
    openBossVictoryCinematic(AUC.bossChapter);
    return;
  }
  if (PENDING_BOSS_DECISION_CH !== null) {
    const ch = PENDING_BOSS_DECISION_CH;
    PENDING_BOSS_DECISION_CH = null;
    const triggered = maybeTriggerChapterDecision(ch);
    if (triggered) return;
  }
  if (AUC.isBossDuel && AUC.duelResultStatus === 'tournament_won' && AUC.bossChapter === 9 && G.story && G.story.endingId) {
    setTimeout(() => openStoryEndingModal(G.story.endingId), 150);
    return;
  }
  if (PENDING_STAGE_INTRO_CH !== null) {
    const nextCh = PENDING_STAGE_INTRO_CH;
    PENDING_STAGE_INTRO_CH = null;
    setTimeout(() => maybeTriggerStageIntroMarcos(nextCh), 150);
  }
}

function openAuctionHistoryModal() {
  AudioFX.play('click'); Haptics.tap();
  const history = Array.isArray(G.auctionHistory) ? G.auctionHistory : [];
  let wins = 0, losses = 0;
  let totalNet = new BigNum(0, 0);
  history.forEach(entry => {
    if (entry.won) {
      wins++;
      totalNet = totalNet.add(BigNum.fromJSON(entry.netBalance));
    } else {
      losses++;
    }
  });
  const totalNetPos = totalNet.gte(0);

  const entriesHtml = history.length === 0
    ? `<div class="card" style="background:#0d101b;text-align:center;padding:20px;"><div style="font-size:32px;">📜</div><div style="font-weight:700;margin-top:4px;">Sin subastas registradas todavía</div><div class="muted">Completa cualquier subasta (ganada o perdida) y quedará guardada aquí hasta las últimas 25.</div></div>`
    : history.map((entry, idx) => {
        const won = Boolean(entry.won);
        const bidBN = BigNum.fromJSON(entry.winningBid);
        const totBN = BigNum.fromJSON(entry.totalValue);
        const remBN = BigNum.fromJSON(entry.winnerRemaining);
        const netBN = won ? BigNum.fromJSON(entry.netBalance) : totBN.sub(bidBN);
        const pos = netBN.gte(0);
        const dt = entry.timestamp ? new Date(entry.timestamp) : null;
        const timeStr = dt && !isNaN(dt.getTime())
          ? dt.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
          : '';
        const itemsListHtml = (entry.items || []).map(it => {
          const valBN = BigNum.fromJSON(it.value);
          return `<div class="post-auc-item-row">
            <div class="post-auc-item-left">
              <span>${it.icon || '📦'}</span>
              <span class="post-auc-item-name">${escapeHtmlStr(it.name)}${it.isJackpot ? ' 💎' : ''}</span>
            </div>
            <div class="post-auc-item-right">
              <span class="status-badge ${getStatusBadgeClass(it.status || 'Impecable')}">${escapeHtmlStr(it.status || 'Impecable')}</span>
              <strong style="color:${it.isFake ? 'var(--coral)' : 'var(--gold)'};">${formatDollar(valBN)}</strong>
            </div>
          </div>`;
        }).join('');

        return `<div class="history-entry ${won ? 'won' : 'lost'}">
          <div class="history-entry-top">
            <div>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span class="tag ${won ? 'tag-rare' : 'tag-fake'}">${won ? '🏆 GANADO' : '🔨 PERDIDO'}</span>
                <strong style="font-size:13px;">${escapeHtmlStr(entry.locName)}</strong>
                ${entry.adClaimed ? '<span class="tag tag-epic">📺 +20%</span>' : ''}
              </div>
              <div class="muted" style="margin-top:3px;">
                ${timeStr ? `${timeStr} • ` : ''}Ganador: <strong>${escapeHtmlStr(entry.winnerName)}</strong> • Puja: <strong>${formatDollar(bidBN)}</strong> • Restante: <strong>${formatDollar(remBN)}</strong>
              </div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:14px;font-weight:700;color:${won ? (pos ? 'var(--emerald)' : 'var(--coral)') : 'var(--coral)'};">
                ${won ? `${pos ? '+' : ''}${formatDollar(netBN)}` : 'No ganado (0 $)'}
              </div>
              <div class="muted">Valor lote: ${formatDollar(totBN)}</div>
            </div>
          </div>
          <details class="history-details" ${idx === 0 ? 'open' : ''}>
            <summary>Ver desglose (${(entry.items || []).length} objetos)</summary>
            <div class="history-details-list">${itemsListHtml}</div>
          </details>
        </div>`;
      }).join('');

  openModal(`
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div>
          <h2 style="margin:0;">📜 Historial de Subastas</h2>
          <div class="muted">Registro automático de tus últimas 25 subastas con desglose completo.</div>
        </div>
        <span class="tag tag-relic">${history.length} / 25</span>
      </div>

      <div class="history-summary-strip">
        <div class="post-auc-meta-cell">
          <span class="muted">🏆 Ganadas</span>
          <strong class="txt-emerald">${wins}</strong>
        </div>
        <div class="post-auc-meta-cell">
          <span class="muted">🔨 Perdidas</span>
          <strong class="txt-coral">${losses}</strong>
        </div>
        <div class="post-auc-meta-cell">
          <span class="muted">💰 Balance Neto</span>
          <strong style="color:${totalNetPos ? 'var(--emerald)' : 'var(--coral)'};">${totalNetPos ? '+' : ''}${formatDollar(totalNet)}</strong>
        </div>
      </div>

      <div class="history-list">${entriesHtml}</div>

      <button class="btn btn-gold btn-lg" style="width:100%;margin-top:10px;" onclick="closeModal()">Cerrar</button>
    </div>
  `);
}

function renderLastResultInline(summary) {
  const ru = document.getElementById('arena-result-ui');
  if (!ru || !summary) return;
  const won = Boolean(summary.won);
  const bidBN = BigNum.fromJSON(summary.winningBid);
  const totBN = BigNum.fromJSON(summary.totalValue);
  const netSpreadBN = won ? BigNum.fromJSON(summary.netBalance) : totBN.sub(bidBN);
  const pos = netSpreadBN.gte(0);

  const duel = AUC.isBossDuel ? AUC.duel : null;
  const duelSt = summary.duelResultStatus || AUC.duelResultStatus;

  const statusText = won
    ? t('soldToYou', { bid: formatMoney(bidBN) })
    : t('soldToOther', { name: escapeHtmlStr(summary.winnerName), bid: formatMoney(bidBN) });

  const sortedItems = [...(summary.items || [])].sort((a, b) => BigNum.fromJSON(b.value).cmp(BigNum.fromJSON(a.value)));
  const topValNum = sortedItems.reduce((m, it) => Math.max(m, it.isFake ? 0 : BigNum.fromJSON(it.value).toNumber()), 0);

  const itemsRowsHtml = sortedItems.map(it => {
    const valBN = BigNum.fromJSON(it.value);
    const isTop = !it.isFake && (it.isJackpot || (topValNum > 0 && valBN.toNumber() >= topValNum * 0.99));
    const colStyle = it.isFake ? 'color:var(--coral)' : (isTop ? 'color:var(--cyan)' : 'color:#ffffff');
    const tagExtra = it.isFake ? ' ⚠️' : (it.isJackpot ? ' 💎' : '');
    return `<div class="result-item-row">
      <div class="result-item-left">
        ${it.key ? `<canvas class="result-item-cv" data-key="${it.key}" width="28" height="26"></canvas>` : `<span>${it.icon || '📦'}</span>`}
        <span class="result-item-name">${escapeHtmlStr(it.name)}${tagExtra}</span>
      </div>
      <span class="result-item-val" style="${colStyle}">${formatMoney(valBN)}</span>
    </div>`;
  }).join('');

  let primaryBtnHtml = `<button class="btn-bid-hero" onclick="startAuction(${AUC.loc ? AUC.loc.id : 0})">${t('nextUnit')} ▶</button>`;
  if (AUC.isBossDuel && duel) {
    if (duelSt === 'advance_win' || duelSt === 'advance_boss_trapped' || duelSt === 'advance_passed') {
      primaryBtnHtml = `<button class="btn-bid-hero" onclick="advanceBossTournamentRound()">⚔️ ${G.lang === 'en' ? 'Next Round' : 'Siguiente Ronda'} (${duel.round + 1}/${duel.totalRounds}) ▶</button>`;
    } else if (duelSt === 'tournament_won') {
      primaryBtnHtml = `<button class="btn-bid-hero" onclick="openBossVictoryCinematic(${AUC.bossChapter})">🏆 ${G.lang === 'en' ? 'Claim Chapter Victory' : 'Ver Victoria de Capítulo'} ▶</button>`;
    } else {
      primaryBtnHtml = `<button class="btn-bid-hero" onclick="startBossDuel(${AUC.bossChapter})">⚔️ ${G.lang === 'en' ? 'Retry Tournament' : 'Reintentar Torneo'} ▶</button>`;
    }
  }

  const adLootBtnHtml = (won && !summary.adClaimed && AdManager.isEnabled())
    ? `<button class="ad-top-btn ad-slot" onclick="claimPostAuctionAdBonus()">📺 ${t('adLoot20')}</button>`
    : '';

  const madeLabel = won ? t('youMadeLbl') : t('otherMadeLbl', { name: escapeHtmlStr(summary.winnerName) });
  const flavorTxt = won ? t('niceFlip') : (sortedItems.some(x => x.isFake) ? t('toughLot') : t('goodNose'));

  ru.innerHTML = `
    <div class="result-status-pill ${won ? 'won' : ''}">${statusText}</div>
    <div class="result-items-card">${itemsRowsHtml}</div>
    <div class="result-summary-card">
      <div class="result-sum-line"><span class="muted">${t('paidLbl')}</span><strong class="mono">${formatMoney(bidBN)}</strong></div>
      <div class="result-sum-line"><span class="muted">${t('resaleLbl')}</span><strong class="mono">${formatMoney(totBN)}</strong></div>
      <div class="result-sum-line net-row">
        <span><strong>${madeLabel}</strong></span>
        <strong class="mono arena-net-balance-val" style="color:${pos ? 'var(--emerald)' : 'var(--coral)'}">${pos ? '+' : ''}${formatMoney(netSpreadBN)}</strong>
      </div>
      <div class="result-flavor-note">${flavorTxt}</div>
    </div>
    <div class="result-actions-stack">
      ${adLootBtnHtml}
      ${primaryBtnHtml}
      <button class="btn-back-hq-full" onclick="abandonAuction(); switchTab('hq');">${t('backToHq')}</button>
    </div>
  `;

  ru.querySelectorAll('.result-item-cv').forEach(cv => {
    if (typeof drawItemIllustration === 'function') drawItemIllustration(cv.getContext('2d'), cv.dataset.key, 14, 13, 20, 0, null, false);
  });
  AdManager.syncVisibility();
}

function showAuctionResultPanel(won, totalEst, bd, sentToShop, safeBonus, safeMult, meta = {}) {
  const profit = totalEst.sub(AUC.currentBid), pos = profit.gte(0);
  AUC.lastOutcomeWon = Boolean(won);
  AudioFX.play(won && pos ? 'cash' : 'error');
  const duelSt = AUC.duelResultStatus;

  document.getElementById('arena-inspect-card').style.display = 'none';
  document.getElementById('arena-inspect-actions').style.display = 'none';
  document.getElementById('arena-bid-card').style.display = 'none';
  document.getElementById('arena-bidding-ui').style.display = 'none';
  document.getElementById('arena-rivals-wrap').style.display = 'none';

  const ru = document.getElementById('arena-result-ui');
  ru.style.display = 'flex';
  const p = document.getElementById('arena-phase-pill');
  if (p) {
    p.className = 'phase-pill phase-result';
    p.textContent = t('phaseResult');
  }

  const summary = recordCompletedAuctionSummary(won, totalEst, { ...meta, safeMult, sentToShop });
  PENDING_BOSS_DECISION_CH = (duelSt === 'tournament_won' && AUC.bossChapter >= 0 && STORY_DATA[AUC.bossChapter] && STORY_DATA[AUC.bossChapter].decision) ? AUC.bossChapter : null;

  renderLastResultInline(summary);
  saveGame(true);
  updateUI();
}

function renderArenaStatic() {
  if (!AUC.active) return;
  const sDefs = [{ id: 'kick', ico: '🚨', name: 'Expulsar', desc: 'Echa al rico' }, { id: 'hype', ico: '📈', name: 'Inflar', desc: `x${(2 + getSkillLvl('act_hype') * 1.1).toFixed(1)}` }, { id: 'sabotage', ico: '❄️', name: 'Sabotaje', desc: `Congela ${(3 + getSkillLvl('act_snitch') * 0.5).toFixed(1)}s` }, { id: 'scanner', ico: '📡', name: 'Escáner', desc: 'Perita visibles' }];
  const bar = document.getElementById('active-skills-bar');
  if (bar) {
    bar.innerHTML = sDefs.map(s => {
      const unl = getSkillLvl('skill_' + s.id) > 0, cd = G.activeCooldowns[s.id] || 0;
      if (!unl) return `<button class="skill-act-btn" disabled><div style="font-weight:700;">🔒 ${s.name}</div><div class="muted">${t('hqSkills')}</div></button>`;
      return `<button class="skill-act-btn" ${cd > 0 || AUC.phase === 'result' ? 'disabled' : ''} onclick="useActiveSkill('${s.id}')">${cd > 0 ? `<div class="skill-act-cd" style="width:${Math.min(100, (cd / 25) * 100)}%"></div>` : ''}<div style="font-weight:700;">${s.ico} ${s.name}</div><div class="muted">${cd > 0 ? `${cd.toFixed(0)}s` : s.desc}</div></button>`;
    }).join('');
  }

  const knows = getSkillLvl('body_language') > 0;
  const knowsBudget = getSkillLvl('mental_accounting') > 0;
  const rivalsEl = document.getElementById('rivals-list');
  if (rivalsEl) {
    rivalsEl.innerHTML = AUC.rivals.map(r => {
      const lead = AUC.leader === r.idx, frz = AUC.sabotageTimer > 0 && !r.out;
      const hasLiveSpeech = Boolean(r.speechText && AUC.time < (r.speechUntil || 0));
      const baseSub = r.out ? t('passedTxt') : (frz ? t('frozenTxt') : (AUC.phase === 'inspect' ? t('inspecting') : (lead ? formatMoney(AUC.currentBid) : (knows ? r.personality.label : t('inRace')))));
      const subTxt = hasLiveSpeech ? `💬 ${r.speechText}` : baseSub;
      const subCls = hasLiveSpeech ? (r.speechKind === 'out' ? 'speech-out' : ((r.speechKind === 'fake' || r.speechKind === 'mystery') ? 'speech-warn' : 'speech-live')) : '';
      const budTxt = (knowsBudget || r.isBoss) ? formatMoney(r.budget) : '';
      return `<div class="rival-card ${lead ? 'leading' : ''} ${r.isBoss ? 'boss' : ''} ${frz ? 'frozen' : ''} ${r.out ? 'out' : ''} ${hasLiveSpeech ? 'has-speech' : ''}">
        <div class="rival-left">
          <canvas class="rival-portrait-cv" data-seed="${r.isBoss ? r.bossId : (r.botId || 'player')}" data-boss="${r.isBoss ? '1' : '0'}" width="34" height="34"></canvas>
          <div style="min-width:0;">
            <div class="rival-name-txt">${escapeHtmlStr(r.name)}</div>
            <div class="rival-sub-txt ${subCls}" title="${escapeHtmlStr(subTxt)}">${escapeHtmlStr(subTxt)}</div>
          </div>
        </div>
        ${budTxt ? `<div class="rival-right-meta"><span class="rival-budget-txt">${budTxt}</span></div>` : ''}
      </div>`;
    }).join('');
    rivalsEl.querySelectorAll('.rival-portrait-cv').forEach(cv => {
      if (typeof drawHumanPortrait === 'function') drawHumanPortrait(cv, cv.dataset.seed, cv.dataset.boss === '1');
    });
  }

  const selfCard = document.getElementById('arena-player-self-card');
  if (selfCard) {
    selfCard.classList.toggle('leading', AUC.leader === 'player');
    const selfSub = AUC.playerFolded ? t('passedTxt') : (AUC.phase === 'inspect' ? t('inspecting') : (AUC.leader === 'player' ? `${formatMoney(AUC.currentBid)}` : t('inRace')));
    const capTxt = formatMoney(getActiveBidWalletLimit());
    selfCard.innerHTML = `
      <div class="rival-left">
        <canvas class="rival-portrait-cv" data-seed="player" width="34" height="34"></canvas>
        <div style="min-width:0;">
          <div class="rival-name-txt">${escapeHtmlStr(G.hqName || t('hqDefaultName'))} <span class="muted">(${t('youTag')})</span></div>
          <div class="rival-sub-txt">${escapeHtmlStr(selfSub)}</div>
        </div>
      </div>
      <div class="rival-right-meta"><span class="rival-budget-txt">${capTxt}</span></div>
    `;
    const pCv = selfCard.querySelector('.rival-portrait-cv');
    if (pCv && typeof drawHumanPortrait === 'function') drawHumanPortrait(pCv, 'player', G.prestigeCount > 0);
  }
}

function updateArenaDynamicUI() {
  if (!AUC.active) return;
  const walletCap = getActiveBidWalletLimit();
  if (AUC.isBossDuel) renderBossDuelBar();
  if (AUC.phase === 'result') return;

  const xrayBtn = document.getElementById('btn-xray-ad');
  if (xrayBtn) xrayBtn.disabled = Boolean(AUC.xrayAdUsed || AUC.phase !== 'inspect');
  const expBtn = document.getElementById('btn-expert-opinion');
  if (expBtn) expBtn.disabled = Boolean(AUC.expertAdUsed || AUC.phase !== 'bid');

  const curBidEl = document.getElementById('arena-current-bid');
  if (curBidEl) curBidEl.textContent = formatMoney(AUC.currentBid);

  const lt = document.getElementById('arena-leader-tag');
  if (lt) {
    if (AUC.leader === 'player') { lt.textContent = t('youLead'); lt.style.color = 'var(--emerald)'; }
    else if (AUC.leader !== null && AUC.rivals[AUC.leader]) {
      lt.textContent = t('leadsBid', { name: AUC.rivals[AUC.leader].name });
      lt.style.color = 'var(--text-muted)';
    } else {
      lt.textContent = t('noBidsYet'); lt.style.color = 'var(--text-muted)';
    }
  }

  const nb = getMinNextBid(), canB = AUC.phase === 'bid' && AUC.leader !== 'player' && !AUC.playerFolded && walletCap.gte(nb);
  const placeBtn = document.getElementById('btn-place-bid');
  if (placeBtn) placeBtn.disabled = !canB;
  const bidAmt = document.getElementById('btn-bid-amount');
  if (bidAmt) bidAmt.textContent = formatMoney(nb);
  const passBtn = document.getElementById('btn-pass-bid');
  if (passBtn) passBtn.disabled = AUC.phase !== 'bid' || AUC.leader === 'player';
  const customBtn = document.getElementById('btn-custom-bid');
  if (customBtn) customBtn.disabled = AUC.phase !== 'bid' || AUC.leader === 'player' || AUC.playerFolded;

  const mk = formatNum(nb);
  if (AUC.lastCustomMin !== mk) {
    AUC.lastCustomMin = mk;
    const inp = document.getElementById('custom-bid-input');
    if (inp && parseBigNum(inp.value).lt(nb)) inp.value = mk;
  }
}

/* ============================================================================
   8. ENCARGOS VIP EN MAPA HISTORIA (SIN TIENDA INTERMEDIA)
   ============================================================================ */
function refreshVipOrder() {
  if (G.vipRefreshCd > 0) return;
  G.vipOrder = createVipOrder();
  G.vipRefreshCd = 12;
  AudioFX.play('click');
  Haptics.tap();
  renderHQ();
  updateUI();
}


/* ============================================================================
   9. ÁRBOL DE HABILIDADES (5 RAMAS x 12 = 60 NODOS + 10 HÍBRIDAS, PAN/PINCH 16:9)
   ============================================================================ */
const TREE = { tx: 0, ty: 0, scale: 0.68, dragging: false, startX: 0, startY: 0, selectedId: 'core', initialized: false };

const SKILL_TREE_TOUR_STEPS = [
  {
    id: 'ph_intro',
    focusNodeId: 'core',
    camX: 1900,
    camY: 1400,
    zoneEs: 'Núcleo · Uso de PH',
    zoneEn: 'Core · Spending SP',
    titleEs: '⚡ Cómo usar tus Puntos de Habilidad (PH)',
    titleEn: '⚡ How to use Skill Points (SP)',
    bodyEs: 'Las misiones te dan <strong>PH</strong>. Las mejoras básicas cuestan <strong>1 PH</strong> y las mejoras caras requieren más PH (2–12+ PH). Selecciona un nodo y pulsa <strong>⚡ Usar PH</strong> abajo para mejorarlo sin gastar dinero.',
    bodyEn: 'Missions reward <strong>SP</strong>. Starter upgrades cost <strong>1 SP</strong> while expensive upgrades cost more SP (2–12+ SP). Select an unlocked node and click <strong>⚡ Spend SP</strong> below to upgrade without spending cash.'
  },
  {
    id: 'zone_1',
    focusNodeId: 'price_tags',
    camX: 1900,
    camY: 960,
    zoneEs: 'Zona 1 · Norte',
    zoneEn: 'Zone 1 · North',
    titleEs: '🔦 Ojo Clínico y Linterna (12 nodos)',
    titleEn: '🔦 Clinical Eye & Flashlight (12 nodes)',
    bodyEs: 'Amplía la batería y el radio de tu linterna, desbloquea <strong>precios en sala</strong>, <strong>detector de réplicas</strong> y gafas de <strong>Rayos X</strong>.',
    bodyEn: 'Extend battery and beam radius, and unlock <strong>live price tags</strong>, <strong>replica detection</strong>, and <strong>X-Ray</strong> during inspection.'
  },
  {
    id: 'zone_2',
    focusNodeId: 'cat_hub',
    camX: 2380,
    camY: 1250,
    zoneEs: 'Zona 2 · Este',
    zoneEn: 'Zone 2 · East',
    titleEs: '💵 Mercado y Liquidación (12 nodos)',
    titleEn: '💵 Market & Liquidation (12 nodes)',
    bodyEs: 'Sube tus márgenes de venta directa y especialízate en <strong>Herramientas, Retro, Electrónica, Antigüedades, Arte y Lujo</strong>.',
    bodyEn: 'Increase direct sale payouts and specialize in <strong>Tools, Retro Toys, Electronics, Antiques, Art, and Luxury</strong>.'
  },
  {
    id: 'zone_3',
    focusNodeId: 'shop_cap',
    camX: 1620,
    camY: 1840,
    zoneEs: 'Zona 3 · Suroeste',
    zoneEn: 'Zone 3 · Southwest',
    titleEs: '💎 Tasación y Reliquias (12 nodos)',
    titleEn: '💎 Appraisal & Relics (12 nodes)',
    bodyEs: 'Escanea más rápido, reduce desgaste en piezas dañadas, mejora multiplicadores de <strong>Cajas Fuertes</strong> y potencia tus <strong>Reliquias</strong>.',
    bodyEn: 'Scan faster, cut condition penalties, boost <strong>Safe</strong> multipliers, unlock sale crits, and power up equipped <strong>Relics</strong>.'
  },
  {
    id: 'zone_4',
    focusNodeId: 'skill_scanner',
    camX: 1360,
    camY: 1400,
    zoneEs: 'Zona 4 · Oeste',
    zoneEn: 'Zone 4 · West',
    titleEs: '❄️ Táctica de Subasta (12 nodos)',
    titleEn: '❄️ Auction Tactics (12 nodes)',
    bodyEs: 'Lee personalidades y presupuestos rivales, desbloquea habilidades activas (<strong>Escáner, Sabotaje, Inflar, Expulsar</strong>) y ventaja vs <strong>Jefes</strong>.',
    bodyEn: 'Read rival traits and budgets, unlock active skills (<strong>Scanner, Sabotage, Hype, Kick</strong>), and gain <strong>Boss Duel</strong> advantages.'
  },
  {
    id: 'zone_5',
    focusNodeId: 'vip_freq',
    camX: 2240,
    camY: 1820,
    zoneEs: 'Zona 5 · Sureste',
    zoneEn: 'Zone 5 · Southeast',
    titleEs: '🚢 Puertos y Encargos VIP (12 nodos)',
    titleEn: '🚢 Ports & VIP Orders (12 nodes)',
    bodyEs: 'Multiplica tus <strong>Encargos VIP</strong>, aumenta contenedores por barco en el Puerto y prepárate para la <strong>Subasta Imperial</strong>.',
    bodyEn: 'Scale <strong>VIP Orders</strong>, add containers per ship at the Commercial Port, and gear up for the <strong>Imperial Auction</strong>.'
  },
  {
    id: 'zone_hybrids',
    focusNodeId: 'hyb_1_2',
    camX: 2100,
    camY: 1120,
    zoneEs: 'Nodos Híbridos · Morados',
    zoneEn: 'Hybrid Nodes · Purple',
    titleEs: '✨ Sinergias Híbridas (10 nodos)',
    titleEn: '✨ Hybrid Synergies (10 nodes)',
    bodyEs: 'Cuando inviertas al menos <strong>Nv. 3 en dos ramas</strong> conectadas, desbloquearás estos nodos morados con bonos dobles.',
    bodyEn: 'Reach at least <strong>Lv. 3 in two connected branches</strong> to unlock these purple nodes with powerful dual bonuses.'
  },
  {
    id: 'spend_now',
    focusNodeId: 'core',
    camX: 1900,
    camY: 1400,
    zoneEs: 'Listo para mejorar',
    zoneEn: 'Ready to upgrade',
    titleEs: '🚀 ¡Invierte tu primer PH ahora!',
    titleEn: '🚀 Spend your first SP now!',
    bodyEs: 'Dejamos el <strong>Núcleo Central</strong> seleccionado para ti (1 PH). Pulsa <strong>⚡ Usar 1 PH</strong> en el inspector inferior para subir tu margen al instante.',
    bodyEn: 'We selected the <strong>Central Core</strong> for you (1 SP). Click <strong>⚡ Use 1 SP</strong> in the bottom inspector to boost your resale margin right away.'
  }
];

const SKILL_TREE_TOUR = { active: false, stepIdx: 0 };

function startSkillTreeTour(fromMission = false) {
  SKILL_TREE_TOUR.active = true;
  SKILL_TREE_TOUR.stepIdx = 0;
  if (G && G.seenTips) G.seenTips.skill_tree_tour = true;
  if (fromMission && currentTab !== 'skills') {
    switchTab('skills');
    return;
  }
  goToSkillTreeTourStep(0);
}

function goToSkillTreeTourStep(idx) {
  const maxIdx = SKILL_TREE_TOUR_STEPS.length - 1;
  SKILL_TREE_TOUR.stepIdx = Math.max(0, Math.min(maxIdx, Number(idx) || 0));
  const step = SKILL_TREE_TOUR_STEPS[SKILL_TREE_TOUR.stepIdx];
  if (!step) return;
  TREE.selectedId = step.focusNodeId || 'core';
  TREE.initialized = true;
  const world = document.getElementById('tree-world');
  if (world) world.classList.add('tour-panning');
  centerTree(step.camX, step.camY, window.innerWidth < 650 ? 0.56 : 0.68);
  renderSkillTree();
  renderSkillTreeTour();
}

function nextSkillTreeTourStep() {
  if (!SKILL_TREE_TOUR.active) return;
  if (SKILL_TREE_TOUR.stepIdx >= SKILL_TREE_TOUR_STEPS.length - 1) {
    endSkillTreeTour(true);
    return;
  }
  AudioFX.play('click'); Haptics.tap();
  goToSkillTreeTourStep(SKILL_TREE_TOUR.stepIdx + 1);
}

function prevSkillTreeTourStep() {
  if (!SKILL_TREE_TOUR.active) return;
  AudioFX.play('click'); Haptics.tap();
  goToSkillTreeTourStep(Math.max(0, SKILL_TREE_TOUR.stepIdx - 1));
}

function endSkillTreeTour(focusSpend = false) {
  SKILL_TREE_TOUR.active = false;
  const card = document.getElementById('tree-tour-card');
  if (card) { card.style.display = 'none'; card.innerHTML = ''; }
  const spBtn = document.getElementById('insp-sp-btn');
  if (spBtn) spBtn.classList.remove('tour-pulse');
  const world = document.getElementById('tree-world');
  if (world) world.classList.remove('tour-panning');
  if (focusSpend) {
    TREE.selectedId = 'core';
    centerTree(1900, 1400);
    if (currentTab === 'skills') renderSkillTree();
    if (spBtn && (G.skillPoints || 0) > 0 && typeof spBtn.focus === 'function') {
      spBtn.classList.add('tour-pulse');
      setTimeout(() => spBtn.classList.remove('tour-pulse'), 2200);
    }
  } else if (currentTab === 'skills') {
    renderSkillTree();
  }
}

function renderSkillTreeTour() {
  const card = document.getElementById('tree-tour-card');
  if (!card) return;
  if (!SKILL_TREE_TOUR.active || currentTab !== 'skills') {
    card.style.display = 'none';
    return;
  }
  const idx = SKILL_TREE_TOUR.stepIdx;
  const total = SKILL_TREE_TOUR_STEPS.length;
  const step = SKILL_TREE_TOUR_STEPS[idx];
  const isEn = G && G.lang === 'en';
  const isFirst = idx === 0;
  const isLast = idx === total - 1;
  const focusNode = SKILL_NODES.find(x => x.id === step.focusNodeId) || SKILL_NODES[0];
  const focusSpCost = focusNode ? getSkillSpCost(focusNode) : 1;
  const hasSp = (G && G.skillPoints ? G.skillPoints : 0) >= focusSpCost;

  const spBtn = document.getElementById('insp-sp-btn');
  if (spBtn) spBtn.classList.toggle('tour-pulse', hasSp && (idx === 0 || isLast));

  const dotsHtml = SKILL_TREE_TOUR_STEPS.map((_, i) =>
    `<span class="tour-dot ${i === idx ? 'active' : (i < idx ? 'done' : '')}"></span>`
  ).join('');

  card.style.display = 'flex';
  card.innerHTML = `
    <div class="tour-card-top">
      <div class="inline-actions">
        <span class="tour-step-pill">${isEn ? 'TOUR' : 'TOUR'} ${idx + 1}/${total}</span>
        <span class="tour-zone-pill">${isEn ? step.zoneEn : step.zoneEs}</span>
      </div>
      <button class="btn-ghost-sm" style="padding:3px 8px;font-size:11px;" onclick="endSkillTreeTour(false)" aria-label="Cerrar tour">✕</button>
    </div>
    <h3 class="tour-card-title">${isEn ? step.titleEn : step.titleEs}</h3>
    <p class="tour-card-body">${isEn ? step.bodyEn : step.bodyEs}</p>
    <div class="tour-card-foot">
      <div class="tour-dots" aria-hidden="true">${dotsHtml}</div>
      <div class="inline-actions">
        ${isFirst ? '' : `<button class="btn-ghost-sm" onclick="prevSkillTreeTourStep()">${t('treeTourPrev')}</button>`}
        <button class="btn-gold-sm" id="btn-tour-next" onclick="nextSkillTreeTourStep()">${isLast ? (hasSp ? t('treeTourDone') : t('treeTourFinish')) : t('treeTourNext')}</button>
      </div>
    </div>
  `;
}

function centerTree(pxPos = 1900, pyPos = 1400, customScale = null) {
  const vp = document.getElementById('tree-viewport');
  if (!vp) return;
  const w = vp.clientWidth || 1168, h = vp.clientHeight || 580;
  TREE.scale = customScale !== null ? customScale : (window.innerWidth < 650 ? 0.56 : 0.68);
  TREE.tx = (w / 2) - pxPos * TREE.scale; TREE.ty = (h / 2) - pyPos * TREE.scale;
  applyTreeTransform();
}
function zoomTree(f, cx = null, cy = null) {
  const vp = document.getElementById('tree-viewport');
  if (!vp) return;
  const w = vp.clientWidth || 1168, h = vp.clientHeight || 580;
  const pxCenter = cx !== null ? cx : w / 2, pyCenter = cy !== null ? cy : h / 2, os = TREE.scale;
  TREE.scale = Math.max(0.24, Math.min(1.65, TREE.scale * f));
  TREE.tx = pxCenter - (pxCenter - TREE.tx) * (TREE.scale / os);
  TREE.ty = pyCenter - (pyCenter - TREE.ty) * (TREE.scale / os);
  applyTreeTransform();
}
function applyTreeTransform() { document.getElementById('tree-world').style.transform = `translate(${TREE.tx}px, ${TREE.ty}px) scale(${TREE.scale})`; }

(function initTreeInput() {
  const vp = document.getElementById('tree-viewport'), activePtrs = new Map();
  let lastPinchDist = 0;
  vp.addEventListener('pointerdown', e => {
    const world = document.getElementById('tree-world');
    if (world) world.classList.remove('tour-panning');
    if (e.target.closest('.tree-node') && activePtrs.size === 0) return;
    activePtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { vp.setPointerCapture(e.pointerId); } catch (err) {}
    const sc = Math.max(0.1, stageScale);
    if (activePtrs.size === 1) { TREE.dragging = true; TREE.startX = e.clientX / sc - TREE.tx; TREE.startY = e.clientY / sc - TREE.ty; }
    else if (activePtrs.size === 2) { TREE.dragging = false; const pts = [...activePtrs.values()]; lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y); }
  });
  vp.addEventListener('pointermove', e => {
    if (!activePtrs.has(e.pointerId)) return;
    activePtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const sc = Math.max(0.1, stageScale);
    if (activePtrs.size === 2) {
      const pts = [...activePtrs.values()], dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist > 10 && dist > 10) {
        const r = vp.getBoundingClientRect();
        zoomTree(dist / lastPinchDist, ((pts[0].x + pts[1].x) / 2 - r.left) / sc, ((pts[0].y + pts[1].y) / 2 - r.top) / sc);
      }
      lastPinchDist = dist;
    } else if (TREE.dragging && activePtrs.size === 1) { TREE.tx = e.clientX / sc - TREE.startX; TREE.ty = e.clientY / sc - TREE.startY; applyTreeTransform(); }
  });
  const endPtr = e => { activePtrs.delete(e.pointerId); if (activePtrs.size < 2) lastPinchDist = 0; if (activePtrs.size === 0) TREE.dragging = false; };
  vp.addEventListener('pointerup', endPtr); vp.addEventListener('pointercancel', endPtr);
  vp.addEventListener('wheel', e => {
    e.preventDefault();
    const r = vp.getBoundingClientRect(), sc = Math.max(0.1, stageScale);
    zoomTree(e.deltaY < 0 ? 1.12 : 0.89, (e.clientX - r.left) / sc, (e.clientY - r.top) / sc);
  }, { passive: false });
})();

function getBranchInvestment(branchNum) {
  return SKILL_NODES.filter(x => x.branchNum === branchNum).reduce((acc, x) => acc + getSkillLvl(x.id), 0);
}
function isNodeReqMet(n) {
  if (n.hybrid && Array.isArray(n.dualBranches)) {
    const minLvl = n.reqBranchLvl || 3;
    return getBranchInvestment(n.dualBranches[0]) >= minLvl && getBranchInvestment(n.dualBranches[1]) >= minLvl;
  }
  return n.req.every(rid => getSkillLvl(rid) > 0);
}
function getAffordableSkillNodes() { return SKILL_NODES.filter(n => { const l = getSkillLvl(n.id); return l < n.maxLvl && isNodeReqMet(n) && (G.money.gte(getSkillCost(n, l)) || (G.skillPoints || 0) >= getSkillSpCost(n, l)); }); }
function focusNextAffordableSkill() {
  const list = getAffordableSkillNodes(); if (!list.length) { AudioFX.play('error'); Haptics.fail(); showFloat(window.innerWidth / 2, 120, 'Sin mejoras asequibles', '#94a3b8'); return; }
  const idx = list.findIndex(n => n.id === TREE.selectedId), next = list[(idx + 1) % list.length];
  TREE.selectedId = next.id; centerTree(next.x, next.y); AudioFX.play('click'); Haptics.tap(); renderSkillTree();
}

function renderSkillTree() {
  if (!TREE.initialized) { TREE.initialized = true; setTimeout(() => centerTree(1900, 1400), 20); }
  const svg = document.getElementById('tree-lines'); let lh = '';
  SKILL_NODES.forEach(n => n.req.forEach(pid => {
    const p = SKILL_NODES.find(x => x.id === pid); if (!p) return;
    const reqOk = isNodeReqMet(n);
    const unl = getSkillLvl(n.id) > 0 && reqOk;
    const col = n.hybrid
      ? (unl ? '#a855f7' : (reqOk ? '#c084fc' : '#3b1d5e'))
      : (unl ? '#10b981' : (getSkillLvl(p.id) > 0 ? '#facc15' : '#2a2f45'));
    const dash = (n.hybrid ? reqOk : getSkillLvl(p.id) > 0) ? '' : '6,6';
    lh += `<line x1="${p.x}" y1="${p.y}" x2="${n.x}" y2="${n.y}" stroke="${col}" stroke-width="${unl ? 4 : 2.5}" stroke-dasharray="${dash}" />`;
  }));
  const isEn = G.lang === 'en';
  lh += `<text x="1900" y="420" fill="#38bdf8" font-size="18" font-weight="bold" text-anchor="middle">${isEn ? '1 • CLINICAL EYE & FLASHLIGHT (12)' : '1 • OJO CLÍNICO Y LINTERNA (12)'}</text>`;
  lh += `<text x="2580" y="990" fill="#facc15" font-size="18" font-weight="bold" text-anchor="middle">${isEn ? '2 • NEGOTIATION & MARGIN (12)' : '2 • NEGOCIACIÓN Y MARGEN (12)'}</text>`;
  lh += `<text x="1600" y="2440" fill="#10b981" font-size="18" font-weight="bold" text-anchor="middle">${isEn ? '3 • APPRAISAL & RELICS (12)' : '3 • TASACIÓN Y RELIQUIAS (12)'}</text>`;
  lh += `<text x="1140" y="1070" fill="#f472b6" font-size="18" font-weight="bold" text-anchor="middle">${isEn ? '4 • AUCTION TACTICS (12)' : '4 • TÁCTICA DE SUBASTA (12)'}</text>`;
  lh += `<text x="2340" y="2300" fill="#22d3ee" font-size="18" font-weight="bold" text-anchor="middle">${isEn ? '5 • PORTS & LOGISTICS (12)' : '5 • PUERTOS Y LOGÍSTICA (12)'}</text>`;
  svg.innerHTML = lh;

  const tourFocusId = SKILL_TREE_TOUR.active && SKILL_TREE_TOUR_STEPS[SKILL_TREE_TOUR.stepIdx]
    ? SKILL_TREE_TOUR_STEPS[SKILL_TREE_TOUR.stepIdx].focusNodeId
    : null;

  document.getElementById('tree-nodes').innerHTML = SKILL_NODES.map(n => {
    const l = getSkillLvl(n.id), rm = isNodeReqMet(n), c = getSkillCost(n, l), spc = getSkillSpCostFromCostBN(c), ca = rm && l < n.maxLvl && (G.money.gte(c) || (G.skillPoints || 0) >= spc);
    const cls = 'tree-node' + (n.hybrid ? ' hybrid-node' : '') + (!rm ? ' locked' : (l > 0 ? ' unlocked' : '')) + (ca ? ' affordable' : '') + (TREE.selectedId === n.id ? ' selected' : '') + (tourFocusId === n.id ? ' tour-focus' : '');
    return `<div class="${cls}" data-skill-id="${n.id}" style="left:${n.x}px;top:${n.y}px;" onclick="selectSkill('${n.id}')"><div class="node-ico">${n.ico}</div><div class="node-lvl">${n.maxLvl >= 9999 ? `${t('lvShort')} ${l}` : `${l}/${n.maxLvl}`}</div></div>`;
  }).join('');
  updateNodeInspector();
  if (SKILL_TREE_TOUR.active) renderSkillTreeTour();
}
function selectSkill(id) { AudioFX.play('click'); Haptics.tap(); TREE.selectedId = id; renderSkillTree(); }

function updateNodeInspector() {
  const n = SKILL_NODES.find(x => x.id === TREE.selectedId) || SKILL_NODES[0];
  const l = getSkillLvl(n.id), rm = isNodeReqMet(n), c = getSkillCost(n, l), maxed = l >= n.maxLvl;
  const sp = G.skillPoints || 0;
  const isEn = G.lang === 'en';
  document.getElementById('insp-title').textContent = `${n.ico} ${n.title}`;
  document.getElementById('insp-branch').textContent = n.branch;
  document.getElementById('insp-lvl').textContent = n.maxLvl >= 9999 ? `${t('lvShort')} ${l}` : `${t('lvShort')} ${l} / ${n.maxLvl}`;
  let descTxt = n.desc;
  if (n.hybrid && Array.isArray(n.dualBranches)) {
    const reqL = n.reqBranchLvl || 3;
    const b1 = getBranchInvestment(n.dualBranches[0]), b2 = getBranchInvestment(n.dualBranches[1]);
    descTxt += ` [${isEn ? 'Branch' : 'Rama'} ${n.dualBranches[0]}: ${b1}/${reqL} • ${isEn ? 'Branch' : 'Rama'} ${n.dualBranches[1]}: ${b2}/${reqL}]`;
  }
  document.getElementById('insp-desc').textContent = descTxt;
  document.getElementById('insp-effect').textContent = `${isEn ? 'Current' : 'Actual'}: ${n.effectText(l)}`;
  const warnEl = document.getElementById('insp-liquidity-warn');
  if (warnEl) {
    warnEl.textContent = t('inspWarnLowCash');
    warnEl.style.display = (!maxed && rm && G.money.gte(c) && G.money.sub(c).lt(getBailoutSpec().threshold)) ? 'block' : 'none';
  }
  const spCost = getSkillSpCostFromCostBN(c);
  const spTag = document.getElementById('insp-sp-tag');
  if (spTag) spTag.textContent = `⚡ ${sp} ${t('spShort')}`;
  const spBtn = document.getElementById('insp-sp-btn');
  if (spBtn) {
    const showSpBtn = !maxed && (sp > 0 || (Array.isArray(G.claimedMissions) && G.claimedMissions.length > 0));
    spBtn.style.display = showSpBtn ? 'inline-flex' : 'none';
    spBtn.disabled = maxed || !rm || sp < spCost;
    if (!rm) {
      spBtn.textContent = `🔒 ${spCost} ${t('spShort')}`;
    } else if (sp < spCost) {
      spBtn.textContent = `⚡ ${spCost} ${t('spShort')} (${sp}/${spCost})`;
    } else {
      spBtn.textContent = `⚡ ${isEn ? `Use ${spCost} SP` : `Usar ${spCost} PH`}`;
    }
  }
  const btn = document.getElementById('insp-buy-btn');
  if (maxed) { btn.disabled = true; btn.textContent = isEn ? 'MAXED' : 'MÁXIMO'; }
  else if (!rm) { btn.disabled = true; btn.textContent = n.hybrid ? (isEn ? '🔒 Requires Lv≥3 dual' : '🔒 Requiere Nv≥3 dual') : (isEn ? '🔒 Locked' : '🔒 Bloqueado'); }
  else { btn.disabled = G.money.lt(c); btn.className = 'btn btn-gold'; btn.textContent = `${isEn ? 'Upgrade' : 'Mejorar'} (${formatMoney(c)})`; }
}

function buySelectedSkill() {
  const n = SKILL_NODES.find(x => x.id === TREE.selectedId); if (!n) return;
  const l = getSkillLvl(n.id); if (l >= n.maxLvl || !isNodeReqMet(n)) return;
  const c = getSkillCost(n, l); if (G.money.lt(c)) return;
  const prevBranches = n.branchNum >= 1 && n.branchNum <= 5 ? { [n.branchNum]: getBranchInvestment(n.branchNum) } : {};
  G.money = G.money.sub(c); G.skills[n.id] = l + 1; AudioFX.play('levelup'); Haptics.win();
  notifySkillUpgradeToast(n, l, l + 1, prevBranches);
  renderSkillTree(); updateUI();
}

function buySelectedSkillWithPoint() {
  const n = SKILL_NODES.find(x => x.id === TREE.selectedId); if (!n) return;
  const l = getSkillLvl(n.id);
  const spCost = getSkillSpCost(n, l);
  if ((G.skillPoints || 0) < spCost || l >= n.maxLvl || !isNodeReqMet(n)) return;
  const prevBranches = n.branchNum >= 1 && n.branchNum <= 5 ? { [n.branchNum]: getBranchInvestment(n.branchNum) } : {};
  G.skillPoints = Math.max(0, (G.skillPoints || 0) - spCost);
  G.skills[n.id] = l + 1; AudioFX.play('levelup'); Haptics.win();
  showFloat(window.innerWidth / 2, 130, `⚡ ¡${n.title} +1 Nv (-${spCost} ${t('spShort')})!`, '#c084fc');
  notifySkillUpgradeToast(n, l, l + 1, prevBranches);
  if (SKILL_TREE_TOUR.active) endSkillTreeTour(false);
  saveGame(true); renderSkillTree(); updateUI();
}

/* ============================================================================
   10. PRESTIGIO POR ESTADÍSTICAS + TIENDA DE LEGADO + ADMIN + GAME LOOP
   ============================================================================ */
function openPrestigeModal() {
  Haptics.tap();
  const isEn = G && G.lang === 'en';
  const pb = getPrestigeBreakdown();
  const nextEra = ERAS[(G.prestigeCount + 1) % ERAS.length];
  const curCh = G && G.story ? (G.story.chapter || 0) : 0;
  openModal(`
    <div>
      <div style="text-align:center;">
        <div style="font-size:44px;">⭐</div>
        <h2 style="margin:4px 0;color:#e9d5ff;">${isEn ? 'Prestige: New Era' : 'Prestigio: Nueva Era'}</h2>
        <p class="muted">${isEn
          ? `After conquering all <strong>10 Story Chapters</strong> and earning <strong>${formatMoney(pb.thresh)}</strong>, reset locations into <strong>${nextEra.name}</strong> and earn <strong>cubic PP</strong>.`
          : `Al completar los <strong>10 Capítulos de la Historia</strong> y alcanzar <strong>${formatMoney(pb.thresh)}</strong> ganados, reinicias historia y ubicaciones hacia <strong>${nextEra.name}</strong> y ganas <strong>PP cúbicos</strong>.`}</p>
      </div>
      ${pb.storyLocked ? `<div class="card" style="background:#3b0764;border-color:var(--gold);margin:8px 0;text-align:center;"><strong>🔒 ${isEn ? `Complete all 10 Story Chapters to unlock Legacy (${curCh}/10)` : `Completa los 10 Capítulos de la Historia para desbloquear tu Legado (${curCh}/10)`}</strong></div>` : ''}
      <div class="card" style="background:#111421;margin:8px 0;">
        <div class="stat-row"><span>💰 ${isEn ? 'From Cash Earned (∛)' : 'Por Dinero Ganado (∛)'}</span><strong class="txt-gold" id="pp-cnt-cash">+0 PP</strong></div>
        <div class="stat-row"><span>🔨 ${isEn ? 'From Auctions & Streak' : 'Por Subastas y Racha'}</span><strong class="txt-emerald" id="pp-cnt-auc">+0 PP</strong></div>
        <div class="stat-row"><span>🔒 ${isEn ? 'From Safes & Album' : 'Por Cajas Fuertes y Álbum'}</span><strong class="txt-cyan" id="pp-cnt-sec">+0 PP</strong></div>
        <div class="stat-row" style="border-top:2px solid var(--purple);padding-top:8px;margin-top:4px;">
          <strong>⭐ ${isEn ? 'TOTAL TO EARN:' : 'TOTAL A GANAR:'}</strong>
          <strong class="txt-purple" style="font-size:19px;" id="pp-cnt-tot">+0 PP</strong>
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn flex-1" onclick="openLegacyShopModal(false)">🏛️ ${isEn ? 'Legacy Shop' : 'Tienda de Legado'} (${G.legacyPoints} PP)</button>
        <button class="btn btn-purple flex-1" ${pb.ready ? '' : 'disabled'} onclick="confirmPrestigeToLegacyShop()">
          ${pb.storyLocked ? `🔒 ${isEn ? 'Story' : 'Historia'} (${curCh}/10)` : (pb.ready ? `⭐ ${isEn ? 'PRESTIGE' : 'PRESTIGIAR'} (+${pb.total} PP)` : `${isEn ? 'Need' : 'Faltan'} ${formatMoney(BigNum.max(0, pb.thresh.sub(G.totalEarnedRun)))}`)}
        </button>
      </div>
      <button class="btn btn-sm" style="width:100%;" onclick="closeModal()">${isEn ? 'Close' : 'Cerrar'}</button>
    </div>
  `);

  let step = 0;
  const animTimer = setInterval(() => {
    step++;
    const f = Math.min(1, step / 12);
    const e1 = document.getElementById('pp-cnt-cash'), e2 = document.getElementById('pp-cnt-auc'), e3 = document.getElementById('pp-cnt-sec'), e4 = document.getElementById('pp-cnt-tot');
    if (!e1) { clearInterval(animTimer); return; }
    e1.textContent = `+${Math.round(pb.ppCash * f)} PP`;
    e2.textContent = `+${Math.round(pb.ppAuctions * f)} PP`;
    e3.textContent = `+${Math.round(pb.ppSecrets * f)} PP`;
    e4.textContent = `+${Math.round(pb.total * f)} PP`;
    if (f >= 1) clearInterval(animTimer);
  }, 35);
}

function confirmPrestigeToLegacyShop() {
  const pb = getPrestigeBreakdown();
  if (!pb.ready) return;

  const savedPP = G.legacyPoints + pb.total;
  const savedLegacy = { ...G.legacyUpgrades };
  const savedCount = G.prestigeCount + 1;
  const savedDisc = G.discoveredItems;
  const savedClaimed = G.claimedMissions;
  const savedTotalAll = G.totalEarnedAll;
  const savedSeenTips = { ...G.seenTips };
  const savedDaily = G.dailyStreak;
  const savedDailyDate = G.lastDailyDate;
  const savedHaptics = G.hapticsEnabled;
  const savedOwnedSkins = JSON.parse(JSON.stringify(G.ownedSkins));
  const savedEquippedSkins = { ...G.equippedSkins };
  const savedOwnedThemes = ['hollow'];
  const savedEquippedTheme = 'hollow';
  const savedDiamonds = G.diamonds || 0;
  const savedSkillPoints = G.skillPoints || 0;
  const savedNotified = Array.isArray(G.notifiedMissions) ? [...G.notifiedMissions] : [...savedClaimed];
  const savedPvpBeta = G.pvpBetaOptIn;
  const savedHistory = Array.isArray(G.auctionHistory) ? G.auctionHistory.slice(0, 25) : [];

  G = createDefaultState();
  G.legacyPoints = savedPP;
  G.legacyUpgrades = savedLegacy;
  G.prestigeCount = savedCount;
  G.discoveredItems = savedDisc;
  G.claimedMissions = savedClaimed;
  G.notifiedMissions = savedNotified;
  G.diamonds = savedDiamonds;
  G.skillPoints = savedSkillPoints;
  G.ownedThemes = savedOwnedThemes;
  G.equippedTheme = savedEquippedTheme;
  G.totalEarnedAll = savedTotalAll;
  G.seenTips = savedSeenTips;
  G.dailyStreak = savedDaily;
  G.lastDailyDate = savedDailyDate;
  G.hapticsEnabled = savedHaptics;
  G.ownedSkins = savedOwnedSkins;
  G.equippedSkins = savedEquippedSkins;
  G.pvpBetaOptIn = savedPvpBeta;
  G.earlyAccessPermits = [];
  G.auctionLevel = 1;
  G.storyStep = 0;
  G.story = {
    chapter: 0,
    karma: 0,
    cluesFound: [],
    bossesDefeated: [],
    decisionsMade: {},
    endingId: null,
    freeMode: false,
    stageProgress: createEmptyStageProgress(),
    seenIntros: {}
  };
  G.auctionHistory = savedHistory;
  G.tutorialStep = 4;
  G.tutorialDismissed = true;

  const factor = getEraDifficultyFactor();
  const baseStart = Math.round(500 * factor);
  const bonusCash = getLegacyLvl('leg_cash') > 0 ? Math.round(1500 * Math.pow(2, getLegacyLvl('leg_cash') - 1) * factor) : 0;
  G.money = new BigNum(baseStart + bonusCash, 0);

  applyEraTheme();
  AudioFX.play('levelup');
  Haptics.win();
  spawnMoneyRain(110);
  triggerScreenShake();
  saveGame(true);
  openLegacyShopModal(true);
}

function buyLegacyUpgrade(id) {
  const up = LEGACY_UPGRADES.find(u => u.id === id); if (!up) return;
  const l = getLegacyLvl(id); if (l >= up.maxLvl) return;
  const c = getLegacyCost(up, l); if (G.legacyPoints < c) return;
  G.legacyPoints -= c;
  G.legacyUpgrades[id] = l + 1;
  if (id === 'leg_cash') {
    const factor = getEraDifficultyFactor();
    const baseStart = Math.round(500 * factor);
    const bonusCash = Math.round(1500 * Math.pow(2, G.legacyUpgrades[id] - 1) * factor);
    G.money = BigNum.max(G.money, new BigNum(baseStart + bonusCash, 0));
  }
  AudioFX.play('levelup');
  Haptics.win();
  saveGame(true);
  updateUI();
  openLegacyShopModal(false);
}

function openLegacyShopModal(isFreshPrestige = false) {
  const isEn = G && G.lang === 'en';
  const rankStr = G.prestigeCount > 0 ? `${isEn ? 'Prestige' : 'Prestigio'} ${toRoman(G.prestigeCount)}` : (isEn ? 'No Prestige yet' : 'Sin Prestigio aún');
  openModal(`
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div>
          <h2 style="margin:0;color:#e9d5ff;">🏛️ ${isEn ? 'Legacy Shop' : 'Tienda de Legado'}</h2>
          <div class="muted">${rankStr} • ${isEn ? 'Permanent perks for every Era run.' : 'Mejoras permanentes para todas tus runs.'}</div>
        </div>
        <span class="tag tag-epic" style="font-size:15px;">⭐ ${G.legacyPoints} PP</span>
      </div>
      <div class="stack-sm" style="margin-top:10px;">
        ${LEGACY_UPGRADES.map(up => {
          const l = getLegacyLvl(up.id), maxed = l >= up.maxLvl, cost = getLegacyCost(up, l), can = !maxed && G.legacyPoints >= cost;
          return `<div class="legacy-card">
            <div style="flex:1;min-width:190px;">
              <div style="font-weight:700;font-size:15px;">${up.icon} ${isEn ? up.titleEn : up.title} <span class="tag tag-common">${t('lvShort')} ${l}/${up.maxLvl}</span></div>
              <div class="muted">${isEn ? up.descEn : up.desc}</div>
              <div class="txt-emerald" style="font-size:13px;font-weight:700;">${up.effectText(l)}</div>
            </div>
            <button class="btn ${can ? 'btn-purple' : 'btn-sm'}" ${can ? '' : 'disabled'} onclick="buyLegacyUpgrade('${up.id}')">
              ${maxed ? (isEn ? 'MAX' : 'MÁXIMO') : `${cost} PP`}
            </button>
          </div>`;
        }).join('')}
      </div>
      <button class="btn btn-gold btn-lg" style="width:100%;margin-top:12px;" onclick="startNewEraRun()">
        ${isFreshPrestige ? `🚀 ${isEn ? 'Start New Era' : 'Empezar Nueva Era'} (${rankStr})` : `🚀 ${isEn ? 'Return to Game' : 'Volver a la Partida'}`}
      </button>
    </div>
  `);
}

function startNewEraRun() {
  const isEn = G && G.lang === 'en';
  closeModal();
  applyEraTheme();
  renderHQ();
  renderLocations();
  updateUI();
  triggerDynamicTip(
    `era_${G.prestigeCount}`,
    `🌟 ${isEn ? 'PRESTIGE' : '¡PRESTIGIO'} ${toRoman(G.prestigeCount) || 'I'}!`,
    isEn
      ? `Welcome to <strong>${getCurrentEra().name}</strong>.<br>Your Legacy perks are active. Time to conquer the auctions!`
      : `Bienvenido a <strong>${getCurrentEra().name}</strong>.<br>Tus mejoras de Legado están activas. ¡A conquistar las subastas!`
  );
}

const DEBUG_PASSCODE = 'underG2026';
let adminVisible = false, adminAuthed = false;
function openDebugPasscodeModal() {
  AudioFX.play('click'); Haptics.tap();
  openModal(`
    <div style="text-align:center;">
      <span class="tag tag-fake">ACCESO RESTRINGIDO</span>
      <h2 style="margin:6px 0 4px;">🔐 Modo Debug / Admin</h2>
      <p class="muted">Introduce la clave de desarrollador para abrir la barra Debug.</p>
      <input type="password" class="num-input" id="debug-passcode-input" placeholder="Clave Debug..." style="margin:8px 0;text-align:center;" onkeydown="if(event.key==='Enter')submitDebugPasscode()" />
      <div id="debug-passcode-err" class="txt-coral" style="font-size:12px;font-weight:700;min-height:16px;"></div>
      <div style="display:flex;gap:8px;margin-top:8px;">
        <button class="btn flex-1" onclick="closeModal()">Cancelar</button>
        <button class="btn btn-gold flex-1" id="btn-debug-unlock" onclick="submitDebugPasscode()">🔓 Desbloquear Debug</button>
      </div>
    </div>
  `);
  setTimeout(() => { const inp = document.getElementById('debug-passcode-input'); if (inp) inp.focus(); }, 40);
}
function submitDebugPasscode() {
  const inp = document.getElementById('debug-passcode-input');
  const err = document.getElementById('debug-passcode-err');
  const val = inp ? inp.value.trim() : '';
  if (val === DEBUG_PASSCODE) {
    adminAuthed = true;
    adminVisible = true;
    closeModal();
    document.getElementById('admin-bar').classList.add('open');
    AudioFX.play('levelup'); Haptics.win();
  } else {
    AudioFX.play('error'); Haptics.fail();
    if (err) err.textContent = '❌ Clave incorrecta';
  }
}
function toggleAdminMode(f = null) {
  if (f === false) { adminVisible = false; document.getElementById('admin-bar').classList.remove('open'); AudioFX.play('click'); return; }
  if (!adminAuthed) { openDebugPasscodeModal(); return; }
  adminVisible = f !== null ? f : !adminVisible;
  document.getElementById('admin-bar').classList.toggle('open', adminVisible);
  AudioFX.play('click');
}
function adminAddCash(n) { addMoney(new BigNum(n, 0), false, true); AudioFX.play('cash'); updateUI(); if (currentTab === 'hq') renderHQ(); if (currentTab === 'auctions' && !AUC.active) renderLocations(); }
function adminMulCash(m) { G.money = BigNum.max(new BigNum(1000, 0), G.money).mul(m); triggerMoneyPulse(); AudioFX.play('cash'); updateUI(); if (currentTab === 'hq') renderHQ(); }
function adminAddSkillPoints(n) { G.skillPoints = Math.max(0, (G.skillPoints || 0) + Number(n || 0)); AudioFX.play('spark'); Haptics.win(); showFloat(window.innerWidth / 2, 110, `⚡ +${n} ${t('spShort')}`, '#c084fc'); saveGame(true); updateUI(); if (currentTab === 'skills') renderSkillTree(); }
function adminAddLegacyPP(n) { G.legacyPoints += n; AudioFX.play('levelup'); updateUI(); openLegacyShopModal(false); }
function adminUnlockPort() {
  G.story.chapter = Math.max(7, (G.story && G.story.chapter) || 0);
  G.storyStep = G.story.chapter;
  G.auctionLevel = 10;
  G.totalEarnedRun = BigNum.max(G.totalEarnedRun, new BigNum(2, 9));
  AudioFX.play('levelup');
  if (currentTab === 'auctions' && !AUC.active) renderLocations();
  if (currentTab === 'hq') renderHQ();
  updateUI();
}
function adminMaxSkills() {
  SKILL_NODES.forEach(n => { G.skills[n.id] = n.maxLvl < 9999 ? n.maxLvl : Math.max(G.skills[n.id] || 0, 12); });
  AudioFX.play('levelup'); if (currentTab === 'skills') renderSkillTree(); if (AUC.active) renderArenaStatic(); updateUI();
}
function adminCompleteChapter() {
  if (!G.story) G.story = createDefaultState().story;
  const chIdx = G.story.chapter || 0;
  if (chIdx >= STORY_DATA.length) { showFloat(window.innerWidth / 2, 120, 'Historia 10/10 ya completada', '#10b981'); return; }
  const ch = STORY_DATA[chIdx];
  const econ = getLocEconomy(chIdx);
  if (!Array.isArray(G.story.stageProgress)) G.story.stageProgress = createEmptyStageProgress();
  G.story.stageProgress[chIdx] = { wins: 2, inspected: 6, profitWins: 1, earned: Math.round(econ.C * 1.5) };
  if (ch.bossId && !G.story.bossesDefeated.includes(ch.bossId)) G.story.bossesDefeated.push(ch.bossId);
  if (ch.clueId && !G.story.cluesFound.includes(ch.clueId)) G.story.cluesFound.push(ch.clueId);
  G.story.chapter = Math.min(STORY_DATA.length, chIdx + 1);
  G.storyStep = G.story.chapter;
  checkAuctionLevelUnlocks();
  notifyChapterUnlock(G.story.chapter);
  if (chIdx === STORY_DATA.length - 1) {
    G.story.freeMode = true;
    G.story.endingId = (G.story.karma || 0) >= 0 ? 'legal_empire' : 'street_king';
    G.legacyPoints += 5;
  }
  addMoney(new BigNum(Math.round(ch.rewardCash * getEraDifficultyFactor()), 0).mul(getPrestigeMult()), true, true);
  addXP(ch.rewardXp);
  AudioFX.play('levelup'); Haptics.win();
  showFloat(window.innerWidth / 2, 110, `✅ Cap. ${ch.num} completado (${G.story.chapter}/10)`, '#22d3ee');
  saveGame(true);
  renderHQ();
  if (currentTab === 'auctions' && !AUC.active) renderLocations();
  updateUI();
}

function toggleHaptics() {
  G.hapticsEnabled = !G.hapticsEnabled;
  if (G.hapticsEnabled) Haptics.tap();
  openMainMenuModal();
}

function buildGuideLegalTabHtml(tab, isEn) {
  if (tab === 'legal') {
    return isEn
      ? `
        <div class="legal-section-card">
          <h3>⚖️ Legal Notice & Site Information</h3>
          <p><strong>BID EMPIRE: Underage Hustle</strong> is a free-to-play digital entertainment web application accessible via <strong>bidempire.es</strong> and authorized HTML5 gaming distribution portals.</p>
          <p>All auctions, currencies ($), storage lots, items, relics, and commercial transactions depicted in the game are purely fictional and simulated for strategy and entertainment purposes. No real-money wagering, gambling, or monetary payout exists.</p>
        </div>
        <div class="legal-section-card">
          <h3>📬 Contact & Intellectual Property</h3>
          <p>For inquiries, editorial questions, or legal notices, you may contact the site administration directly:</p>
          <p><span class="legal-contact-pill">🌐 bidempire.es · ✉️ shuageydmonkey@gmail.com</span></p>
          <p>All original source code, vector artwork, narrative texts, and game design mechanics are protected. Personal, non-commercial browser play is granted free of charge.</p>
        </div>
      `
      : `
        <div class="legal-section-card">
          <h3>⚖️ Aviso Legal e Información del Sitio Web</h3>
          <p><strong>BID EMPIRE: Underage Hustle</strong> es una plataforma web gratuita de entretenimiento digital publicada en <strong>bidempire.es</strong> y en portales de videojuegos HTML5 autorizados.</p>
          <p>Todas las subastas, divisas virtuales ($), trasteros, objetos, reliquias y operaciones comerciales representadas dentro del juego son ficticias y simuladas exclusivamente con fines lúdicos y estratégicos. No existen apuestas reales ni premios en dinero real.</p>
        </div>
        <div class="legal-section-card">
          <h3>📬 Contacto y Propiedad Intelectual</h3>
          <p>Para cualquier consulta técnica, editorial o notificación legal puedes contactar directamente con el titular y administración del proyecto:</p>
          <p><span class="legal-contact-pill">🌐 bidempire.es · ✉️ shuageydmonkey@gmail.com</span></p>
          <p>El código, el arte vectorial, los textos narrativos de los 10 capítulos y la estructura del juego pertenecen a sus respectivos autores. Se autoriza únicamente el uso personal y gratuito en navegador web.</p>
        </div>
      `;
  }

  if (tab === 'privacy') {
    return isEn
      ? `
        <div class="legal-section-card">
          <h3>🔒 Local Progress Storage (No Accounts)</h3>
          <p><strong>BID EMPIRE: Underage Hustle</strong> (<strong>bidempire.es</strong>) does not require user registration and does not collect or store personal identification data on proprietary servers.</p>
          <p>Your entire campaign progress—virtual balance, unlocked chapters, skill upgrades, missions, album items, audio volume, and language—is saved strictly locally inside your browser using <code>localStorage</code>.</p>
        </div>
        <div class="legal-section-card">
          <h3>🇪🇺 Third-Party Advertising & EU GDPR</h3>
          <p>To keep the game free, third-party advertising providers such as <strong>Google AdSense / Google H5 Games Ads</strong> (on bidempire.es) or partner portal SDKs (such as Poki or CrazyGames when played on those platforms) may be used when you choose to watch optional rewarded ads.</p>
          <p>These providers operate under EU GDPR rules and may process technical identifiers, IP-derived region signals, or ad measurement data in accordance with Google Privacy Policy and applicable consent settings.</p>
        </div>
        <div class="legal-section-card">
          <h3>🛡️ Your Data Rights</h3>
          <p>You can erase all locally stored game data anytime using <strong>Reset Save</strong> in Settings or clearing site data in your browser. For any privacy inquiry under GDPR, write to <span class="legal-contact-pill">✉️ shuageydmonkey@gmail.com</span>.</p>
        </div>
      `
      : `
        <div class="legal-section-card">
          <h3>🔒 Guardado Local en el Navegador</h3>
          <p><strong>BID EMPIRE: Underage Hustle</strong> (<strong>bidempire.es</strong>) no solicita registro ni recopila nombres, contraseñas o datos personales en servidores propios.</p>
          <p>Todo tu progreso —saldo virtual, capítulos superados, Árbol de Habilidades, misiones, álbum, reliquias, idioma y ajustes de sonido— se guarda exclusivamente de forma local en tu dispositivo mediante el almacenamiento del navegador (<code>localStorage</code>).</p>
        </div>
        <div class="legal-section-card">
          <h3>🇪🇺 Publicidad de Terceros y RGPD Europeo</h3>
          <p>Para ofrecer el juego de forma gratuita, el sitio web puede integrar servicios publicitarios de terceros como <strong>Google AdSense / H5 Games Ads</strong> en <strong>bidempire.es</strong> (o los SDK oficiales de Poki y CrazyGames cuando se juegue en dichos portales) para mostrar anuncios bonificados opcionales solicitados por el jugador.</p>
          <p>Estos proveedores externos tratan datos técnicos de medición y entrega publicitaria conforme al Reglamento General de Protección de Datos (RGPD) de la Unión Europea y sus respectivas políticas de privacidad.</p>
        </div>
        <div class="legal-section-card">
          <h3>🛡️ Derechos del Usuario</h3>
          <p>Puedes eliminar al instante todos los datos guardados pulsando <strong>Reset Total</strong> dentro de Ajustes o borrando los datos del sitio en tu navegador. Para cualquier consulta de privacidad conforme al RGPD, escribe a <span class="legal-contact-pill">✉️ shuageydmonkey@gmail.com</span>.</p>
        </div>
      `;
  }

  if (tab === 'cookies') {
    return isEn
      ? `
        <div class="legal-section-card">
          <h3>🍪 Technical & Save Storage</h3>
          <p><strong>bidempire.es</strong> uses strictly necessary browser storage (<code>localStorage</code> and essential technical tokens) so your storage auction empire, audio preferences, and language selection persist smoothly between sessions.</p>
        </div>
        <div class="legal-section-card">
          <h3>📢 Google Advertising Cookies</h3>
          <p>When Google AdSense / H5 Games Ads is active, Google and authorized partners may use cookies to serve rewarded ads, prevent duplicate ad impressions, measure engagement, and—where consented—personalize ad relevance.</p>
          <ul>
            <li>You can adjust Google ad personalization anytime via Google Ad Settings (<code>adssettings.google.com</code>).</li>
            <li>You can manage, block, or delete cookies through your browser settings (Chrome, Firefox, Safari, Edge).</li>
          </ul>
          <p>Questions about cookies? Contact <span class="legal-contact-pill">✉️ shuageydmonkey@gmail.com</span>.</p>
        </div>
      `
      : `
        <div class="legal-section-card">
          <h3>🍪 Almacenamiento Técnico de Guardado</h3>
          <p>El dominio <strong>bidempire.es</strong> utiliza almacenamiento técnico necesario en tu navegador (<code>localStorage</code>) para recordar tu partida guardada, el volumen de audio, el idioma elegido (ES/EN) y el avance del tutorial entre sesiones.</p>
        </div>
        <div class="legal-section-card">
          <h3>📢 Cookies Publicitarias de Google</h3>
          <p>Al integrar <strong>Google AdSense / H5 Games Ads</strong>, Google y sus socios publicitarios pueden emplear cookies técnicas y publicitarias para servir anuncios bonificados, limitar la frecuencia de repetición, detectar tráfico no válido y adaptar los anuncios según tu configuración de consentimiento en el Espacio Económico Europeo.</p>
          <ul>
            <li>Puedes gestionar o revocar la personalización de anuncios desde la configuración de anuncios de Google (<code>adssettings.google.com</code>).</li>
            <li>Puedes bloquear, restringir o eliminar las cookies en cualquier momento desde las preferencias de privacidad de Chrome, Firefox, Safari o Edge.</li>
          </ul>
          <p>Para consultas sobre cookies: <span class="legal-contact-pill">✉️ shuageydmonkey@gmail.com</span>.</p>
        </div>
      `;
  }

  return isEn
    ? `
      <div class="legal-section-card">
        <h3>📖 1. The 10-Chapter Campaign with Marcos</h3>
        <p>Welcome to <strong>BID EMPIRE: Underage Hustle</strong>. Your story begins in a cramped family garage where your older brother <strong>Marcos</strong> empties his final savings onto the workbench: <strong>$500</strong> and a worn tactical flashlight. Together, you must climb through ten distinct auction zones—from humble neighborhood garages, suburban storage rows, industrial parks, and uptown estates to harbor customs, private VIP vaults, Geneva safes, commercial ports, high-security compounds, and finally the grand <strong>Imperial Auction</strong>.</p>
        <p>Inside <strong>HOME</strong>, inspect the interactive wall corkboard to review your current story chapter, unlock Marcos hints, make key narrative choices that shape your margins, and track the next Chapter Boss. Once you conquer all 10 Bosses, you unlock endless <strong>Prestige</strong> cycles into higher-tier Eras with permanent Legacy bonuses.</p>
      </div>
      <div class="legal-section-card">
        <h3>🔦 2. Tactical Flashlight, UV Filter & Fake Detection</h3>
        <p>Every storage auction opens with a timed inspection phase. Sweep your flashlight carefully over shelves, crates, and corners before the shutter rises and bidding begins. Illuminating items logs them into your mental notebook so you know what hides inside the unit. Keep your eye out for sealed <strong>Mystery Boxes</strong>—whose contents only reveal after victory—and armored <strong>Safes</strong>, which trigger a tension padlock minigame capable of multiplying your payout.</p>
        <p>As you advance, shady sellers plant counterfeit <strong>trap replicas</strong> mixed beside authentic collectibles. Investing Skill Points and cash in the <strong>Eagle Eye</strong> and <strong>UV Filter</strong> branches allows your beam to highlight suspicious glare, flag fake items with warning badges, and estimate real market ranges before a single dollar leaves your wallet.</p>
      </div>
      <div class="legal-section-card">
        <h3>💰 3. Budgeting Against 16 Rivals & the Skill Tree</h3>
        <p>You will face <strong>16 distinct rival buyers</strong>, each modeled with unique bidding psychology—from cautious pawn appraisers and bargain hunters to impulsive sharks and deep-pocketed collectors. Watch their speech bubbles and wallet bars closely: if a rival mutters about fakes or folds early, protect your liquidity instead of chasing ego bids.</p>
        <p>Between auctions, manage your earnings wisely. Keep at least 30% liquid cash before entering high-tier lots, fulfill time-sensitive <strong>VIP Orders</strong>, collect up to <strong>4 passive Relics</strong> on your HOME shelf, and complete the <strong>75 refrigerator missions</strong> to earn <strong>Skill Points (SP)</strong>. In the 60-node <strong>Skill Tree</strong>, entry upgrades cost 1 SP while high-tier upgrades scale proportionally in SP—so spend points strategically across Inspection, Haggling, Appraisal, Luck, and Storage.</p>
      </div>
      <div class="legal-section-card">
        <h3>👑 4. Training & Defeating the 10 Chapter Bosses</h3>
        <p>After clearing the four milestone missions of a district and saving the required entry cash, you can challenge the Chapter Boss in a high-stakes <strong>3-to-5 round elimination duel</strong>. Unlike standard rooms, Boss duels test net cumulative profit under pressure: specific intermediate rounds intentionally hide shiny trap lots designed to bait greedy bids. Prepare beforehand at the HOME corkboard by training your <strong>Haggling</strong> edge—extending gavel reaction time and boosting resale margins—then let the Boss burn their round budget on inflated traps while you snap up genuine bargains to claim victory, unlock the next district, and inspect every recovered treasure inside your growing HOME collection album.</p>
      </div>
    `
    : `
      <div class="legal-section-card">
        <h3>📖 1. La Historia de los 10 Capítulos junto a Marcos</h3>
        <p>Bienvenido a <strong>BID EMPIRE: Underage Hustle</strong>. Tu aventura comienza en un humilde garaje familiar donde tu hermano mayor <strong>Marcos</strong> vacía sus últimos ahorros sobre la mesa: <strong>500 $</strong> y una linterna de mano. Juntos deberéis abrir paso a través de diez distritos cada vez más exigentes: desde garajes de barrio, lotes de suburbio, polígonos industriales y distritos altos hasta aduanas portuarias, salas VIP privadas, bóvedas de Ginebra, puertos comerciales, recintos de alta seguridad y la legendaria <strong>Subasta Imperial</strong>.</p>
        <p>Dentro de <strong>CASA</strong> puedes pulsar el <strong>Tablón de la pared</strong> para seguir la crónica narrativa, tomar decisiones de historia junto a Marcos, revisar pistas del capítulo actual y preparar el asalto al siguiente Jefe. Al superar los 10 Capítulos desbloqueas el sistema de <strong>Prestigio</strong>, permitiéndote reiniciar en Eras más exigentes conservando mejoras permanentes de Legado.</p>
      </div>
      <div class="legal-section-card">
        <h3>🔦 2. Uso de la Linterna, Filtro UV y Detección de Réplicas</h3>
        <p>Cada subasta arranca con una fase táctica de inspección cronometrada. Desliza tu linterna por los estantes, esquinas y cajas del trastero para registrar cada pieza en tu libreta antes de que comiencen las pujas. Presta especial atención a las <strong>Cajas Misteriosas</strong> selladas —cuyo valor real se descubre tras ganar el lote— y a las <strong>Cajas Fuertes</strong> blindadas, que activan un minijuego de ganzúa capaz de multiplicar enormemente la rentabilidad final.</p>
        <p>A medida que escalas de categoría aparecerán lotes contaminados con <strong>réplicas trampa</strong> diseñadas para hundir tu balance neto. Invertir en las ramas de <strong>Ojo Clínico</strong> y <strong>Filtro Ultravioleta (UV)</strong> del Árbol de Habilidades hace que tu haz de luz revele destellos sospechosos, marque falsificaciones con avisos de peligro y muestre tasaciones orientativas antes de arriesgar tu capital.</p>
      </div>
      <div class="legal-section-card">
        <h3>💰 3. Gestión de Presupuestos, 16 Rivales y Árbol de Habilidades</h3>
        <p>En las salas competirás frente a <strong>16 compradores rivales</strong> con comportamientos propios: desde buscadores de gangas prudentes y tasadores pacientes hasta tiburones impulsivos y coleccionistas millonarios. Observa sus comentarios y barras de presupuesto en tiempo real: si un rival se retira asustado o detecta una imitación, protege tu liquidez y deja pasar lotes sobrevalorados.</p>
        <p>Entre subastas, administra con cabeza tu efectivo disponible evitando bajar del margen mínimo de puja. Completa las <strong>75 misiones en la nevera de CASA</strong> para ganar <strong>Puntos de Habilidad (PH)</strong>, equipa hasta <strong>4 Reliquias pasivas</strong> en el estante, amplía tu Álbum de 112 objetos y atiende Encargos VIP. En el <strong>Árbol de Habilidades</strong> (60 nodos), las mejoras básicas cuestan 1 PH mientras que las tecnologías avanzadas escalan en coste de PH según su precio, premiando una planificación inteligente.</p>
      </div>
      <div class="legal-section-card">
        <h3>👑 4. Estrategia para Derrotar a los 10 Bosses</h3>
        <p>Cuando superas las cuatro misiones de una zona y reúnes el capital exigido, puedes retar al <strong>Boss del capítulo</strong> en un duelo eliminatorio de 3 a 5 rondas por beneficio neto acumulado. Estos duelos incluyen rondas trampa repletas de piezas vistosas pero falsificadas para tentar al rival más impaciente. Antes de entrar al duelo, visita el Tablón en CASA para entrenar tu <strong>Regateo</strong> —alargando el tiempo de martillo y aumentando tu margen de reventa—. Deja que el Jefe queme su presupuesto pujando por trampas brillantes mientras tú aseguras los lotes auténticos para conquistar la zona y avanzar hacia la cima imperial.</p>
      </div>
    `;
}

function renderGuideLegalTab(tab) {
  const isEn = G && G.lang === 'en';
  document.querySelectorAll('.legal-tab-btn').forEach(btn => {
    const active = btn.dataset.tab === tab;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  const container = document.getElementById('legal-panel-scroll');
  if (container) {
    container.innerHTML = buildGuideLegalTabHtml(tab, isEn);
    container.scrollTop = 0;
  }
}

function openGuideLegalModal(initialTab = 'guide') {
  AudioFX.play('click'); Haptics.tap();
  const isEn = G && G.lang === 'en';
  const validTabs = ['guide', 'legal', 'privacy', 'cookies'];
  const activeTab = validTabs.includes(initialTab) ? initialTab : 'guide';
  const labels = isEn
    ? {
        title: 'ℹ️ Guide & Legal Information',
        sub: 'bidempire.es · Strategy handbook, legal notice, GDPR privacy & cookies.',
        guide: '📖 Game Guide',
        legal: '⚖️ Legal Notice',
        privacy: '🔒 Privacy',
        cookies: '🍪 Cookies',
        close: 'Back to Game'
      }
    : {
        title: 'ℹ️ Guía y Legal',
        sub: 'bidempire.es · Manual del jugador, aviso legal, privacidad RGPD y cookies.',
        guide: '📖 Guía del Juego',
        legal: '⚖️ Aviso Legal',
        privacy: '🔒 Privacidad',
        cookies: '🍪 Cookies',
        close: 'Volver al Juego'
      };

  openModal(`
    <div class="legal-modal-wrap" id="guide-legal-modal">
      <div class="legal-modal-header">
        <div>
          <h2 class="legal-modal-title">${labels.title}</h2>
          <div class="muted" style="font-size:12px;">${labels.sub}</div>
        </div>
        <button class="btn btn-sm" onclick="closeModal()" aria-label="${labels.close}">✕</button>
      </div>

      <div class="legal-tabs-bar" role="tablist" aria-label="${labels.title}">
        <button type="button" class="legal-tab-btn ${activeTab === 'guide' ? 'active' : ''}" data-tab="guide" role="tab" aria-selected="${activeTab === 'guide'}" onclick="renderGuideLegalTab('guide')">${labels.guide}</button>
        <button type="button" class="legal-tab-btn ${activeTab === 'legal' ? 'active' : ''}" data-tab="legal" role="tab" aria-selected="${activeTab === 'legal'}" onclick="renderGuideLegalTab('legal')">${labels.legal}</button>
        <button type="button" class="legal-tab-btn ${activeTab === 'privacy' ? 'active' : ''}" data-tab="privacy" role="tab" aria-selected="${activeTab === 'privacy'}" onclick="renderGuideLegalTab('privacy')">${labels.privacy}</button>
        <button type="button" class="legal-tab-btn ${activeTab === 'cookies' ? 'active' : ''}" data-tab="cookies" role="tab" aria-selected="${activeTab === 'cookies'}" onclick="renderGuideLegalTab('cookies')">${labels.cookies}</button>
      </div>

      <div class="legal-panel-scroll" id="legal-panel-scroll" role="tabpanel">
        ${buildGuideLegalTabHtml(activeTab, isEn)}
      </div>

      <button class="btn btn-gold btn-lg" style="width:100%;" onclick="closeModal()">${labels.close}</button>
    </div>
  `);
}

function openGuideModal() {
  openGuideLegalModal('guide');
}

function openMainMenuModal() {
  AudioFX.play('click'); Haptics.tap();
  const isEn = G && G.lang === 'en';
  const curCh = G && G.story ? (G.story.chapter || 0) : 0;
  const era = getCurrentEra();

  openModal(`
    <div id="main-menu-modal">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
        <div>
          <h2 style="margin:0;color:var(--gold);">❓ ${t('menuTitle')}</h2>
          <div class="muted">${t('menuSub')}</div>
        </div>
        <button class="btn btn-sm" onclick="closeModal()">✕</button>
      </div>

      <div class="card" style="background:#111421;margin-bottom:10px;">
        <div class="stat-row"><span>🗺️ ${isEn ? 'Campaign & Era' : 'Campaña y Era'}</span><strong class="txt-gold">${curCh}/10 Bosses · ${escapeHtmlStr(era.name)}</strong></div>
        <div class="stat-row"><span>📈 ${isEn ? 'Sale Margin / Streak' : 'Margen / Racha'}</span><strong class="txt-emerald">x${formatNum(getSaleMarginMult())} · 🔥 ${G.winStreak} (${isEn ? 'Best' : 'Máx'} ${G.bestStreak})</strong></div>
        <div class="stat-row"><span>⭐ ${isEn ? 'Prestige / Legacy' : 'Prestigio / Legado'}</span><strong class="txt-purple">${G.prestigeCount}x · ${G.legacyPoints} PP</strong></div>
      </div>

      <div class="card" style="background:#111421;padding:10px;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:700;margin-bottom:6px;">
          <span>🎵 ${isEn ? 'Soundtrack & Audio' : 'Banda Sonora y Audio'}</span>
          <strong id="set-mus-vol">${Math.round(MusicManager.volume * 100)}%</strong>
        </div>
        <div class="muted" style="font-size:11.5px;margin-bottom:6px;">
          ${MusicManager.availableFiles.length
            ? (isEn ? `🎵 ${MusicManager.availableFiles.length} custom tracks active` : `🎵 ${MusicManager.availableFiles.length} pistas personalizadas listas`)
            : (isEn ? 'Custom audio ready — adjust music and sound effects below.' : 'Audio listo — ajusta el volumen de música y efectos debajo.')}
        </div>
        <input type="range" class="range-input" min="0" max="1" step="0.05" value="${MusicManager.volume}" oninput="MusicManager.setVolume(this.value); const lbl=document.getElementById('set-mus-vol'); if(lbl) lbl.textContent=Math.round(this.value*100)+'%';" />
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
          <button class="btn btn-sm flex-1" onclick="MusicManager.toggle()">🎵 ${isEn ? 'Music' : 'Música'}: ${MusicManager.enabled ? 'ON' : 'OFF'}</button>
          <button class="btn btn-sm flex-1" onclick="toggleMute()">🔊 ${isEn ? 'SFX' : 'Efectos'}: ${AudioFX.muted ? 'OFF' : 'ON'}</button>
          <button class="btn btn-sm flex-1" onclick="toggleHaptics()">📳 ${isEn ? 'Haptics' : 'Háptica'}: ${G.hapticsEnabled ? 'ON' : 'OFF'}</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:10px;">
        <button class="btn btn-cyan" id="btn-guide-legal" onclick="openGuideLegalModal('guide')">${t('menuGuideBtn')}</button>
        <button class="btn" onclick="closeModal(); restartMarcosTutorial();">🧢 ${t('menuTutorial')}</button>
        <button class="btn" onclick="requestFullscreenAndLandscape()">⛶ ${t('menuFullscreen')}</button>
        <button class="btn btn-emerald" onclick="saveGame(); closeModal();">💾 ${t('menuSave')}</button>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:8px;border-top:1px solid rgba(168,184,216,0.16);">
        <button class="btn btn-coral btn-sm" onclick="confirmReset()">🗑️ ${t('menuReset')}</button>
        <button class="btn btn-gold btn-sm" onclick="closeModal()">${t('menuClose')}</button>
      </div>
    </div>
  `);
}
const openSettingsModal = openMainMenuModal;

function confirmReset() {
  const isEn = G && G.lang === 'en';
  openModal(`<div style="text-align:center;"><h2 style="color:var(--coral);margin:0 0 8px;">${isEn ? 'Reset All Progress?' : '¿Borrar Todo?'}</h2><p class="muted">${isEn ? 'All campaign progress, Relics, and Legacy upgrades will be lost.' : 'Se perderá todo tu progreso, Reliquias y Legado.'}</p>
    <div style="display:flex;gap:8px;margin-top:14px;"><button class="btn" style="flex:1;" onclick="closeModal()">${isEn ? 'Cancel' : 'Cancelar'}</button>
    <button class="btn btn-coral" style="flex:1;" onclick="localStorage.removeItem('bid_empire_pixel_v4'); G=createDefaultState(); AudioFX.muted=false; MusicManager.stop(); MusicManager.enabled=false; syncMuteButtonIcon(); selectedStoryChapter=null; dynamicTip=null; activeDecision=null; applyEraTheme(); applyStaticTranslations(); closeModal(); renderHQ(); renderLocations(); renderMarcos(); updateUI(); maybeShowPrologue();">${isEn ? 'Yes, Reset' : 'Sí, Reiniciar'}</button></div></div>`);
}

function updateUI() {
  const moneyEl = document.getElementById('ui-money');
  if (moneyEl) moneyEl.textContent = formatMoney(G.money);

  const lvlEl = document.getElementById('ui-level-txt');
  if (lvlEl) lvlEl.textContent = `${t('lvShort')} ${G.level}`;
  const rankEl = document.getElementById('ui-rank-txt');
  if (rankEl) rankEl.textContent = getRankLabel(G.level);

  const xpBar = document.getElementById('ui-xp-bar');
  if (xpBar) {
    const req = getXpRequiredForLevel(G.level);
    const pct = Math.max(0, Math.min(100, Math.round((G.xp / Math.max(1, req)) * 100)));
    xpBar.style.width = `${pct}%`;
  }

  const avCv = document.getElementById('top-player-avatar');
  const avKey = `player_${G.prestigeCount > 0 ? '1' : '0'}`;
  if (avCv && avCv.dataset.drawn !== avKey && typeof drawHumanPortrait === 'function') {
    avCv.dataset.drawn = avKey;
    drawHumanPortrait(avCv, 'player', G.prestigeCount > 0);
  }

  const pb = getPrestigeBreakdown();
  const topPresBtn = document.getElementById('btn-top-prestige');
  const topPresPp = document.getElementById('ui-top-pp');
  const topPresBadge = document.getElementById('badge-top-prestige');
  if (topPresBtn) topPresBtn.classList.toggle('ready', pb.ready);
  if (topPresPp) topPresPp.textContent = pb.ready ? `+${pb.total}` : `${G.legacyPoints || 0}`;
  if (topPresBadge) topPresBadge.style.display = pb.ready ? 'flex' : 'none';

  const esBtn = document.getElementById('lang-btn-es');
  const enBtn = document.getElementById('lang-btn-en');
  if (esBtn) esBtn.classList.toggle('active', G.lang !== 'en');
  if (enBtn) enBtn.classList.toggle('active', G.lang === 'en');

  const spText = `⚡ ${G.skillPoints || 0} ${t('spShort')}`;
  const spTag = document.getElementById('insp-sp-tag');
  if (spTag) spTag.textContent = spText;
  const spHdr = document.getElementById('skills-sp-header');
  if (spHdr) spHdr.textContent = spText;

  const bSkills = document.getElementById('badge-skills');
  if (bSkills) {
    const affCount = getAffordableSkillNodes().length;
    if (affCount > 0) { bSkills.style.display = 'flex'; bSkills.textContent = affCount; }
    else bSkills.style.display = 'none';
  }

  const bCasa = document.getElementById('badge-casa');
  if (bCasa) {
    const readyCount = MISSIONS_DEF.filter(m => !G.claimedMissions.includes(m.id) && m.check()).length;
    const curCh = G && G.story ? (G.story.chapter || 0) : 0;
    const bossReady = curCh < STORY_DATA.length && getBossChallengeGate(curCh).canChallenge;
    const totalAlerts = readyCount + (bossReady ? 1 : 0);
    if (totalAlerts > 0) { bCasa.style.display = 'flex'; bCasa.textContent = totalAlerts; }
    else bCasa.style.display = 'none';
  }

  AdManager.syncVisibility();
}

let lastTime = performance.now(), uiAccum = 0, saveAccum = 0;
function gameLoop(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  if (!isTutorialPaused()) {
    if (G.feverTimer > 0) G.feverTimer = Math.max(0, G.feverTimer - dt);
    if (G.vipRefreshCd > 0) G.vipRefreshCd = Math.max(0, G.vipRefreshCd - dt);
    Object.keys(G.activeCooldowns).forEach(k => { if (G.activeCooldowns[k] > 0) G.activeCooldowns[k] = Math.max(0, G.activeCooldowns[k] - dt); });
  }

  stepAuction(dt);
  stepLockpick(dt);
  stepConfetti(dt);

  const prol = document.getElementById('prologue-overlay');
  if (prol && prol.classList.contains('open') && typeof drawPrologueScene === 'function') {
    drawPrologueScene(document.getElementById('prologue-canvas'), now / 1000);
  }

  const mBox = document.getElementById('marcos-rpg-overlay');
  if (mBox && mBox.classList.contains('visible')) {
    drawPortrait(document.getElementById('marcos-portrait'), now / 1000, activeDecision ? activeDecision.speakerId : 'marcos', mapAvatarSkin(G.equippedSkins.avatar));
  }

  if (currentTab === 'hq') {
    const rcv = document.getElementById('hq-room-canvas');
    if (rcv && typeof drawHqRoomScene === 'function') {
      drawHqRoomScene(rcv, {
        time: now / 1000,
        eraId: getEraCanvasId(),
        relics: G ? G.relics : [],
        shelfLabel: t('hqShelfLabel')
      });
    }
  } else if (currentTab === 'casa') {
    drawCasaRoomCanvasNow(now / 1000);
  }

  uiAccum += dt;
  if (uiAccum >= 0.14) {
    uiAccum = 0;
    if (currentTab === 'auctions' && !AUC.active && G.tutorialStep === 0 && !G.tutorialDismissed && !dynamicTip) {
      G.tutorialStep = 1; renderMarcos();
    } else if (!AUC.active && G.tutorialDismissed && !dynamicTip && !activeDecision && (G.story && G.story.chapter === 0) && G.prestigeCount > 0) {
      maybeTriggerStageIntroMarcos(0);
    }
    checkMissionCompletionsToast();
    updateUI();
    updateGuidePointer();
    if (AUC.active) { updateArenaDynamicUI(); if (Object.values(G.activeCooldowns).some(v => v > 0)) renderArenaStatic(); }
    if (currentTab === 'hq') {
      const rerollBtn = document.getElementById('btn-vip-reroll');
      if (rerollBtn) {
        rerollBtn.disabled = G.vipRefreshCd > 0;
        rerollBtn.textContent = G.vipRefreshCd > 0 ? `${G.vipRefreshCd.toFixed(0)}s` : '🔄';
      }
      const feverBtn = document.getElementById('hq-fever-btn');
      if (feverBtn) {
        const active = G && G.feverTimer > 0;
        feverBtn.classList.toggle('active-fever', active);
        feverBtn.textContent = active
          ? `🔥 ${t('hqFeverActive', { sec: Math.ceil(G.feverTimer) })}`
          : `⚡ ${t('hqFeverBtn')}`;
      }
    }
  }

  saveAccum += dt;
  if (saveAccum >= 10) { saveAccum = 0; saveGame(true); }
  requestAnimationFrame(gameLoop);
}

// ARRANQUE
syncMobileViewportState();
loadGame();
applyEraTheme();
applyStaticTranslations();
renderHQ();
renderLocations();
renderMarcos();
updateUI();
AdManager.syncVisibility();
maybeShowPrologue();
MusicManager.play('hq');
requestAnimationFrame(gameLoop);
