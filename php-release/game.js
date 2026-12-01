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
  const c = String(str).trim().replace(/€/g, '').replace(/\s+/g, '').replace(/,/g, '.');
  if (!c) return new BigNum(0, 0);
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
  if (bn.e < 3) return bn.e < 0 ? bn.toNumber().toFixed(2) : Math.round(bn.toNumber()).toLocaleString('es-ES');
  const tier = Math.floor(bn.e / 3);
  if (tier < SUFFIXES.length) { const sc = bn.m * Math.pow(10, bn.e - tier * 3); return sc.toFixed(sc >= 100 ? 1 : dec).replace(/\.0+$/, '') + SUFFIXES[tier]; }
  return bn.m.toFixed(2) + 'e' + bn.e;
}
function formatMoney(v) { return formatNum(v) + ' €'; }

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
    if (type === 'click') tone('square', 520, 260, 0.05, 0.05);
    else if (type === 'safeclick') tone('square', 1320, 880, 0.06, 0.09);
    else if (type === 'bid') tone('square', 440, 660, 0.08, 0.055);
    else if (type === 'rival') tone('sawtooth', 300, 210, 0.09, 0.05);
    else if (type === 'gavel') tone('triangle', 150, 50, 0.18, 0.22);
    else if (type === 'shutter') tone('sawtooth', 130, 85, 0.2, 0.06);
    else if (type === 'error') tone('sawtooth', 175, 95, 0.18, 0.08);
    else if (type === 'cash') { o.type = 'square'; o.frequency.setValueAtTime(880, now); o.frequency.setValueAtTime(1320, now + 0.06); g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.22); o.start(now); o.stop(now + 0.22); }
    else if (type === 'spark') { o.type = 'square'; [1046, 1318, 1568].forEach((f, i) => o.frequency.setValueAtTime(f, now + i * 0.04)); g.gain.setValueAtTime(0.07, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.2); o.start(now); o.stop(now + 0.2); }
    else if (type === 'levelup') { o.type = 'square'; [523, 659, 784, 1046].forEach((f, i) => o.frequency.setValueAtTime(f, now + i * 0.065)); g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.34); o.start(now); o.stop(now + 0.34); }
  }
};
function toggleMute() { AudioFX.muted = !AudioFX.muted; document.getElementById('btn-mute').textContent = AudioFX.muted ? '🔇' : '🔊'; }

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

const MusicManager = {
  enabled: false, currentName: null, audio: null,
  tracks: { lobby: 'music/lobby.mp3', auction: 'music/auction.mp3' },
  play(trackName, bossMode = false) {
    this.currentName = trackName;
    if (!this.enabled) return;
    const src = this.tracks[trackName]; if (!src) return;
    try {
      if (this.audio) { this.audio.pause(); this.audio = null; }
      const el = new Audio(src); el.loop = true; el.volume = bossMode ? 0.45 : 0.35;
      el.playbackRate = bossMode ? 1.25 : 1.0;
      el.onerror = () => { this.audio = null; };
      el.play().catch(() => {}); this.audio = el;
    } catch (e) {}
  },
  stop() { if (this.audio) { try { this.audio.pause(); } catch (e) {} this.audio = null; } },
  toggle() {
    this.enabled = !this.enabled;
    const btn = document.getElementById('btn-music');
    if (btn) btn.classList.toggle('muted-off', !this.enabled);
    if (this.enabled) this.play(this.currentName || (AUC && AUC.active ? 'auction' : 'lobby'));
    else this.stop();
    AudioFX.play('click');
  }
};

/* ============================================================================
   ADMANAGER - ANUNCIOS BONIFICADOS (OCULTO EN STEAM / TAURI)
   ============================================================================ */
const AdManager = {
  simInterval: null,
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
  syncVisibility() {
    const enabled = this.isEnabled();
    document.querySelectorAll('.ad-slot').forEach(el => {
      el.style.display = enabled ? '' : 'none';
    });
  },
  watch(placement, onReward) {
    if (!this.isEnabled()) return;
    Haptics.tap();
    AudioFX.play('click');

    const titles = {
      fever: '📺 Fiebre de Ganancias x2 (5 min)',
      bailout3x: '📺 Rescate Urgente de Marcos x3',
      safe_retry: '📺 Segunda Oportunidad en Caja Fuerte',
      vip_client: '📺 Invocar Cliente Millonario VIP'
    };
    const title = titles[placement] || '📺 Recompensa Bonificada';

    if (this.simInterval) { clearInterval(this.simInterval); this.simInterval = null; }

    openModal(`
      <div style="text-align:center;">
        <div class="tag tag-relic" style="margin-bottom:8px;">ANUNCIO BONIFICADO (SIMULADOR WEB)</div>
        <h2 style="margin:4px 0;">${title}</h2>
        <p class="muted" id="ad-sim-status">Reproduciendo patrocinio... Espera <strong id="ad-sim-sec" class="txt-gold">3</strong>s para recibir tu premio.</p>
        <div class="progress-wrap" style="margin:14px 0;"><div class="progress-fill full-glow" id="ad-sim-bar" style="width:0%;color:var(--gold);background:var(--gold);"></div></div>
        <button class="btn btn-sm" onclick="AdManager.cancel()">Cancelar</button>
      </div>
    `);

    let elapsed = 0;
    const totalMs = 3000;
    this.simInterval = setInterval(() => {
      elapsed += 100;
      const pct = Math.min(100, (elapsed / totalMs) * 100);
      const rem = Math.max(0, Math.ceil((totalMs - elapsed) / 1000));
      const bar = document.getElementById('ad-sim-bar');
      const sec = document.getElementById('ad-sim-sec');
      if (bar) bar.style.width = pct + '%';
      if (sec) sec.textContent = String(rem);
      if (elapsed >= totalMs) {
        clearInterval(this.simInterval);
        this.simInterval = null;
        closeModal();
        Haptics.win();
        AudioFX.play('levelup');
        if (typeof onReward === 'function') onReward();
      }
    }, 100);
  },
  cancel() {
    if (this.simInterval) { clearInterval(this.simInterval); this.simInterval = null; }
    closeModal();
  }
};

function activateFeverAd() {
  if (G.feverTimer > 15) {
    showFloat(window.innerWidth / 2, 120, `¡Fiebre x2 ya activa (${Math.ceil(G.feverTimer)}s)!`, '#facc15');
    return;
  }
  AdManager.watch('fever', () => {
    G.feverTimer = 300;
    spawnMoneyRain(50);
    showFloat(window.innerWidth / 2, 110, '🔥 ¡FIEBRE x2 ACTIVA 5 MIN!', '#facc15');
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
   3. DATOS: 48 OBJETOS, ARQUETIPOS CONVERSACIONALES, LEGADO Y ÁRBOL 4 RAMAS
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
  { key: 'gpu', name: 'Tarjeta Gráfica RTX', cat: 'electronics' }, { key: 'handheld', name: 'Consola Portátil', cat: 'electronics' },
  { key: 'camera', name: 'Cámara Réflex Pro', cat: 'electronics' }, { key: 'synth', name: 'Sintetizador Retro', cat: 'electronics' },
  { key: 'monitor', name: 'Monitor Ultrawide', cat: 'electronics' }, { key: 'server', name: 'Servidor Rack', cat: 'electronics' },
  { key: 'turntable', name: 'Tocadiscos Vinilo', cat: 'electronics' }, { key: 'drone', name: 'Dron Pro', cat: 'electronics' },
  { key: 'amphora', name: 'Ánfora Griega', cat: 'antiques' }, { key: 'sword', name: 'Espada Ceremonial', cat: 'antiques' },
  { key: 'compass', name: 'Brújula Naval', cat: 'antiques' }, { key: 'pocketwatch', name: 'Reloj Bolsillo 1890', cat: 'antiques' },
  { key: 'armor', name: 'Armadura Medieval', cat: 'antiques' }, { key: 'pendulum', name: 'Reloj de Péndulo', cat: 'antiques' },
  { key: 'coin', name: 'Moneda Romana', cat: 'antiques' }, { key: 'katana', name: 'Katana Antigua', cat: 'antiques' },
  { key: 'drill', name: 'Taladro Eléctrico', cat: 'tools' }, { key: 'toolbox', name: 'Caja Mecánica Pro', cat: 'tools' },
  { key: 'laser', name: 'Nivel Láser', cat: 'tools' }, { key: 'saw', name: 'Sierra Circular', cat: 'tools' },
  { key: 'welder', name: 'Soldador Industrial', cat: 'tools' }, { key: 'generator', name: 'Generador Eléctrico', cat: 'tools' },
  { key: 'compressor', name: 'Compresor', cat: 'tools' }, { key: 'wrenches', name: 'Llaves Dinamométricas', cat: 'tools' },
  { key: 'robot', name: 'Robot Retro', cat: 'toys' }, { key: 'cartridge', name: 'Cartucho Dorado', cat: 'toys' },
  { key: 'train', name: 'Tren a Escala', cat: 'toys' }, { key: 'card', name: 'Carta Holográfica', cat: 'toys' },
  { key: 'arcade', name: 'Máquina Arcade Mini', cat: 'toys' }, { key: 'plush', name: 'Peluche Ed. Limitada', cat: 'toys' },
  { key: 'nes', name: 'Consola NES Clásica', cat: 'toys' }, { key: 'lego', name: 'Set Lego Sellado', cat: 'toys' },
  { key: 'painting', name: 'Cuadro Enmarcado', cat: 'art' }, { key: 'sculpture', name: 'Escultura Bronce', cat: 'art' },
  { key: 'vase', name: 'Jarrón Imperial', cat: 'art' }, { key: 'bust', name: 'Busto de Mármol', cat: 'art' },
  { key: 'goldstatue', name: 'Estatua de Oro', cat: 'art' }, { key: 'canvas', name: 'Lienzo Abstracto', cat: 'art' },
  { key: 'violin', name: 'Violín Stradivarius', cat: 'art' }, { key: 'mask', name: 'Máscara Tribal', cat: 'art' },
  { key: 'ring', name: 'Anillo Diamante', cat: 'luxury' }, { key: 'ingot', name: 'Lingote de Oro', cat: 'luxury' },
  { key: 'bag', name: 'Bolso de Diseñador', cat: 'luxury' }, { key: 'chronograph', name: 'Cronógrafo Suizo', cat: 'luxury' },
  { key: 'crown', name: 'Corona de Rubíes', cat: 'luxury' }, { key: 'briefcase', name: 'Maletín Diamantes', cat: 'luxury' },
  { key: 'necklace', name: 'Collar Esmeraldas', cat: 'luxury' }, { key: 'trophy', name: 'Trofeo Platino', cat: 'luxury' }
];

const CLIENT_ARCHETYPES = [
  {
    id: 'anxious', label: '😰 Coleccionista Ansioso', initMin: 0.78, initMax: 0.90, ceilMin: 1.38, ceilMax: 1.78,
    patMin: 68, patMax: 92, acceptMod: 0.16, patMult: 1.05, bigJumpPenalty: 0.9,
    openLine: (o, n) => `"¡Llevo años buscando un ${n}! Toma ${o} ahora mismo, por favor."`,
    acceptLine: (o) => `"¡Sí, sí! Lo envuelvo en papel burbuja por ${o}."`,
    counterLine: (a, o) => `"Me tiembla la mano, pero llego a ${o}. ¡No me lo quites!"`,
    rejectLine: (a, o) => `"${a} me deja temblando la cartera... sigo en ${o}."`,
    walkLine: `"¡No puedo pagarlo, me da un ataque!"`
  },
  {
    id: 'reseller', label: '🦊 Revendedor Listillo', initMin: 0.60, initMax: 0.72, ceilMin: 0.96, ceilMax: 1.14,
    patMin: 78, patMax: 100, acceptMod: -0.14, patMult: 0.95, bigJumpPenalty: 1.3,
    openLine: (o, n) => `"Ese ${n} tiene desgaste... te hago un favor dándote ${o}."`,
    acceptLine: (o) => `"Me dejas poco margen, pero cierro en ${o}."`,
    counterLine: (a, o) => `"Conozco el mercado mejor que nadie. Máximo ${o}."`,
    rejectLine: (a, o) => `"Por ${a} no saco ni para gasolina. Sigo en ${o}."`,
    walkLine: `"Me voy a otro mercadillo a buscar chollos."`
  },
  {
    id: 'tourist', label: '📸 Turista Despistado', initMin: 0.74, initMax: 0.88, ceilMin: 1.24, ceilMax: 1.56,
    patMin: 95, patMax: 125, acceptMod: 0.10, patMult: 0.80, bigJumpPenalty: 1.0,
    openLine: (o, n) => `"¡Qué bonito recuerdo este ${n}! ¿Te valen ${o}?"`,
    acceptLine: (o) => `"¡Genial! Me lo llevo en la maleta por ${o}."`,
    counterLine: (a, o) => `"No entiendo mucho de euros, pero subo a ${o}."`,
    rejectLine: (a, o) => `"Ups, ${a} es mucho para un souvenir. ¿${o}?"`,
    walkLine: `"Mejor compro unos imanes para la nevera. ¡Bye!"`
  },
  {
    id: 'inspector', label: '🕵️ Inspector de Réplicas', initMin: 0.66, initMax: 0.78, ceilMin: 1.08, ceilMax: 1.30,
    patMin: 60, patMax: 84, acceptMod: -0.06, patMult: 1.25, bigJumpPenalty: 1.5,
    openLine: (o, n) => `"He revisado ese ${n} con lupa. Sin engaños, ofrezco ${o}."`,
    acceptLine: (o) => `"Pieza verificada y en regla. Abono ${o}."`,
    counterLine: (a, o) => `"Mi informe tasa esto cerca de ${o}. No insistas más."`,
    rejectLine: (a, o) => `"¿${a}? He visto falsificaciones mejor acabadas. Sigo en ${o}."`,
    walkLine: `"Esto huele raro. Cerraré el expediente."`
  },
  {
    id: 'millionaire', label: '🎩 Magnate Excéntrico', initMin: 0.85, initMax: 0.98, ceilMin: 1.55, ceilMax: 2.15,
    patMin: 100, patMax: 132, acceptMod: 0.18, patMult: 0.85, bigJumpPenalty: 0.7,
    openLine: (o, n) => `"El dinero no es problema si ese ${n} luce en mi salón. ${o}."`,
    acceptLine: (o) => `"¡Excelente gusto! Mi chófer te abona ${o} ahora mismo."`,
    counterLine: (a, o) => `"Me gusta tu ambición. Subo sin problema a ${o}."`,
    rejectLine: (a, o) => `"Incluso un magnate tiene presupuesto. Quédate en ${o}."`,
    walkLine: `"Iré a la galería de Ginebra. Buenas tardes."`
  }
];

const ITEM_CONDITIONS = [
  { id: 'mint', label: 'Impecable', icon: '✨', mult: 1.20, color: '#10b981' },
  { id: 'dusty', label: 'Polvoriento', icon: '💨', mult: 1.00, color: '#facc15' },
  { id: 'worn', label: 'Dañado', icon: '🔧', mult: 0.80, color: '#f97316' }
];

const DAMAGE_STATES = {
  clean:  { id: 'clean',  label: 'Impecable',    tag: 'tag-rare',   mult: 1.0,  spots: 0, parts: 0, btnTxt: '' },
  dirty:  { id: 'dirty',  label: '🟤 Sucio',     tag: 'tag-common', mult: 1.25, spots: 5, parts: 0, btnTxt: '🧽 LIMPIAR (+25% Valor)' },
  worn:   { id: 'worn',   label: '🟠 Desgastado',tag: 'tag-relic',  mult: 1.55, spots: 4, parts: 1, btnTxt: '🔧 LIMPIAR + 1 PIEZA (+55%)' },
  broken: { id: 'broken', label: '🔴 Casi Roto', tag: 'tag-epic',   mult: 2.00, spots: 4, parts: 3, btnTxt: '⚙️ 3 PIEZAS + LIMPIAR (+100%)' }
};

const SEAL_LABELS = ['Firma Original', 'Oro 18k / Pureza', 'Nº Serie Bajo', 'Sello Real', 'Edición 1ª', 'Certificado'];

const RELIC_POOL = [
  { id: 'rel_gpu', name: 'Chip Dorado Alpha', icon: '💽', cat: 'electronics', bonusText: '+20% Electrónica', type: 'cat_electronics', val: 0.20 },
  { id: 'rel_crown', name: 'Sello Imperial', icon: '👑', cat: 'antiques', bonusText: '+20% Antigüedades', type: 'cat_antiques', val: 0.20 },
  { id: 'rel_watch', name: 'Cronómetro de Oro', icon: '⌚', cat: 'luxury', bonusText: '+20% Vel. Empleados', type: 'emp_speed', val: 0.20 },
  { id: 'rel_cart', name: 'Cartucho Prototipo', icon: '👾', cat: 'toys', bonusText: '+15% Paciencia', type: 'patience', val: 0.15 },
  { id: 'rel_brush', name: 'Pincel del Maestro', icon: '🖌️', cat: 'art', bonusText: '+18% Valor Global', type: 'global', val: 0.18 },
  { id: 'rel_wrench', name: 'Llave Maestra', icon: '🔧', cat: 'tools', bonusText: '+25% Reparación', type: 'repair', val: 0.25 }
];

const ERAS = [
  { id: 0, name: 'Era 0: Callejera y Portuaria', accent: '#facc15', glow1: 'rgba(250,204,21,0.14)', glow2: 'rgba(56,189,248,0.12)',
    hqTitles: ['Fase 1: El Buscavidas Clandestino', 'Fase 2: La Casa de Empeños', 'Fase 3: Magnate Portuario'],
    locNames: ['Trasteros de Barrio', 'Almacenes Suburbanos', 'Naves Industriales', 'Mansiones Embargadas', 'Bóvedas de Ginebra', 'Subastas de Arte y Museos', 'Hangares Aeroespaciales', 'Búnkeres Subterráneos', 'Yates y Puertos Privados', 'Muelles Internacionales'],
    locIcons: ['🚪', '🏚️', '🏭', '🏰', '🏦', '🖼️', '🛩️', '🛡️', '🛥️', '🚢'] },
  { id: 1, name: 'Era 1: Cyberpunk Tech', accent: '#22d3ee', glow1: 'rgba(34,211,238,0.16)', glow2: 'rgba(244,114,182,0.14)',
    hqTitles: ['Fase 1: Hacker de Subsuelo', 'Fase 2: Bazar de Implantes', 'Fase 3: Señor Orbital'],
    locNames: ['Celdas de Datos', 'Servidores Suburbanos', 'Factorías Droides', 'Áticos Corporativos', 'Bóvedas Cuánticas', 'Galerías Holo-Arte', 'Hangares Cromo', 'Búnkeres de IA', 'Yates Gravíticos', 'Cruceros Orbitales'],
    locIcons: ['💾', '🖥️', '🤖', '🏙️', '⚛️', '🖼️', '🛸', '🧠', '🛥️', '🛰️'] },
  { id: 2, name: 'Era 2: Neo-Imperio', accent: '#fbbf24', glow1: 'rgba(251,191,36,0.16)', glow2: 'rgba(168,85,247,0.15)',
    hqTitles: ['Fase 1: Buscador de Criptas', 'Fase 2: Casa Real', 'Fase 3: Almirante del Tesoro'],
    locNames: ['Criptas Subterráneas', 'Catacumbas Nobles', 'Talleres Reales', 'Palacios Embargados', 'Cámaras del Tesoro', 'Pinacotecas Imperiales', 'Astilleros Aéreos', 'Fortalezas Secretas', 'Fragatas Privadas', 'Galeones del Tesoro'],
    locIcons: ['🕯️', '⚱️', '⚒️', '👑', '🗝️', '🖼️', '🎈', '🛡️', '⛵', '🏴‍☠️'] },
  { id: 3, name: 'Era 3: Era Galáctica', accent: '#c084fc', glow1: 'rgba(192,132,252,0.16)', glow2: 'rgba(52,211,153,0.14)',
    hqTitles: ['Fase 1: Chatarrero Espacial', 'Fase 2: Emporio Estelar', 'Fase 3: Emperador Galáctico'],
    locNames: ['Cápsulas Asteroides', 'Módulos Lunares', 'Refinerías Orbitales', 'Ciudadelas Estelares', 'Bóvedas Singularidad', 'Museos Cósmicos', 'Muelles Hiperespacio', 'Búnkeres Antimateria', 'Cruceros VIP', 'Cargueros Estelares'],
    locIcons: ['☄️', '🌑', '🛰️', '🌌', '🕳️', '🖼️', '⚡', '🛡️', '🛸', '🚀'] }
];

const LOCATIONS = [
  { id: 0, reqAucLvl: 1, reqEarned: 0,      valRange: [150, 440],     startRange: [45, 75],     bidStep: 15,     itemsCount: [4, 5], isPort: false, fleetMult: 1, desc: 'Lotes baratos (~150€–440€). ¡Ojo a Cajas ? y Jackpots!' },
  { id: 1, reqAucLvl: 2, reqEarned: 0,      valRange: [1400, 3100],   startRange: [380, 650],   bidStep: 80,     itemsCount: [5, 6], isPort: false, fleetMult: 1, desc: 'Mudanzas familiares con primeras piezas estrella.' },
  { id: 2, reqAucLvl: 3, reqEarned: 22000,  valRange: [8500, 19000],  startRange: [2200, 3800], bidStep: 450,    itemsCount: [5, 7], isPort: false, fleetMult: 1, desc: 'Stock industrial y maquinaria de alto valor.' },
  { id: 3, reqAucLvl: 4, reqEarned: 140000, valRange: [52e3, 115e3],  startRange: [13e3, 22e3], bidStep: 2500,   itemsCount: [5, 8], isPort: false, fleetMult: 1, desc: 'Lujo residencial, arte clásico y reliquias.' },
  { id: 4, reqAucLvl: 5, reqEarned: 850000, valRange: [310e3, 680e3], startRange: [75e3, 130e3],bidStep: 15000,  itemsCount: [6, 8], isPort: false, fleetMult: 1, desc: 'Cajas de seguridad de multimillonarios.' },
  { id: 5, reqAucLvl: 6, reqEarned: 5.0e6,  valRange: [1.8e6, 3.9e6], startRange: [450e3,780e3],bidStep: 90000,  itemsCount: [6, 9], isPort: false, fleetMult: 1, desc: 'Obras maestras y piezas de colección.' },
  { id: 6, reqAucLvl: 7, reqEarned: 28e6,   valRange: [10e6, 22e6],   startRange: [2.5e6,4.2e6],bidStep: 500000, itemsCount: [7, 9], isPort: false, fleetMult: 1, desc: 'Prototipos aeronáuticos clasificados.' },
  { id: 7, reqAucLvl: 8, reqEarned: 160e6,  valRange: [58e6, 125e6],  startRange: [14e6, 25e6], bidStep: 2.8e6,  itemsCount: [7,10], isPort: false, fleetMult: 1, desc: 'Reservas subterráneas selladas.' },
  { id: 8, reqAucLvl: 9, reqEarned: 0,      valRange: [280e6, 620e6], startRange: [70e6, 120e6],bidStep: 14e6,   itemsCount: [8,10], isPort: true,  fleetMult: 1, desc: 'Yates privados y contenedores portuarios VIP.' },
  { id: 9, reqAucLvl: 10,reqEarned: 1.8e9,  valRange: [1.4e9, 3.2e9], startRange: [350e6,600e6],bidStep: 70e6,   itemsCount: [8,11], isPort: true,  fleetMult: 3, desc: 'Barcos cargueros masivos de hasta 100 contenedores.' }
];

const RANKS = ['Buscavidas Novato', 'Ojeador de Trasteros', 'Cazagangas', 'Negociante Urbano', 'Dueño de Empeños', 'Tasador Respetado', 'Magnate Suburbano', 'Rey de las Naves', 'Tiburón Portuario', 'Barón de Flotas', 'Emperador de Subastas', 'Leyenda 16-Bit'];
const RIVAL_FIRST_NAMES = ['Rocco', 'Kevin', 'Elena', 'Vito', 'Sra. Chen', 'Mateo', 'Clara', 'Bruno', 'Sofía', 'Hugo', 'Nadia', 'Dante', 'Lola', 'Iván'];
const RIVAL_NICKNAMES = ['Chatarrero', 'el Rápido', 'Gafas', 'Tiburón', 'Subastas', 'el Zorro', 'Colección', 'el Astuto', 'VIP', 'Reliquia'];
const RIVAL_AVATARS = ['🧔', '🕶️', '👩‍🎨', '🎩', '🧐', '👨‍🔧', '🕵️', '👩‍💼', '🤠', '🧑‍🚀'];
const RIVAL_PERSONALITIES = [
  { id: 'cautious', label: 'Prudente', mult: 0.72, aggro: 0.35, color: '#38bdf8' },
  { id: 'rookie', label: 'Novato', mult: 0.62, aggro: 0.45, color: '#94a3b8' },
  { id: 'bluffer', label: 'Farolero', mult: 0.92, aggro: 0.85, color: '#f59e0b' },
  { id: 'collector', label: 'Coleccionista', mult: 1.05, aggro: 0.55, color: '#a855f7' },
  { id: 'aggressive', label: 'Agresivo', mult: 1.12, aggro: 0.78, color: '#ef4444' }
];

const SHOP_ZONES_DEF = [
  { id: 'counter',  name: '1. Mostrador',    icon: '🤝', buildCost: 0,      empName: 'Dependiente',         empIcon: '🧑‍💼', empDesc: 'Automatiza ventas y genera €/s', empBaseCost: 2500,   basePassive: 12,   reqZone: null },
  { id: 'repair',   name: '2. Taller',       icon: '🔧', buildCost: 18000,  empName: 'Técnico Restaurador', empIcon: '👨‍🔧', empDesc: 'Limpia y repara auto + €/s',     empBaseCost: 10000,  basePassive: 55,   reqZone: 'counter' },
  { id: 'appraise', name: '3. Tasación',     icon: '🔍', buildCost: 80000,  empName: 'Tasador Experto',     empIcon: '🕵️', empDesc: 'Certifica sellos auto + €/s',    empBaseCost: 45000,  basePassive: 280,  reqZone: 'repair' },
  { id: 'rental',   name: '4. Vitrina VIP',  icon: '💎', buildCost: 340000, empName: 'Gestor de Cartera',   empIcon: '👩‍💻', empDesc: 'Obligatorio para vitrinas VIP',  empBaseCost: 180000, basePassive: 1400, reqZone: 'appraise' }
];

const ROOM_EVENTS = [
  { id: 'blackout', icon: '⚡', name: 'Apagón en el Barrio', desc: 'Linterna parpadea • Valor x1.6', valMult: 1.6 },
  { id: 'vip', icon: '🎩', name: 'Coleccionista VIP', desc: 'Rival x2 presupuesto • +50% XP y Reliquia', valMult: 1.0 },
  { id: 'police', icon: '🚨', name: 'Chivatazo Policial', desc: 'Puja Relámpago • Martillo 2.75s', valMult: 1.0 },
  { id: 'goldrush', icon: '🔥', name: 'Fiebre del Oro', desc: 'Lote lleno de Raros y Épicos', valMult: 1.2 }
];

const MISSIONS_DEF = [
  { id: 'm1', title: 'Primera Ganga', desc: 'Gana 1 subasta', prog: () => [G.stats.auctionsWon, 1], check: () => G.stats.auctionsWon >= 1, cash: 250, xp: 40 },
  { id: 'm2', title: 'Ojo Coleccionista', desc: 'Descubre 10 objetos en el Álbum', prog: () => [G.discoveredItems.length, 10], check: () => G.discoveredItems.length >= 10, cash: 850, xp: 85 },
  { id: 'm3', title: 'En Llamas', desc: 'Alcanza Racha x3 de victorias', prog: () => [G.bestStreak, 3], check: () => G.bestStreak >= 3, cash: 1500, xp: 120 },
  { id: 'm4', title: 'Cerrajero Maestro', desc: 'Abre 1 Caja Fuerte (0 fallos)', prog: () => [G.stats.safesOpened, 1], check: () => G.stats.safesOpened >= 1, cash: 2800, xp: 180 },
  { id: 'm5', title: 'Dueño Legal', desc: 'Compra la Casa de Empeños', prog: () => [G.shopUnlocked ? 1 : 0, 1], check: () => G.shopUnlocked, cash: 6000, xp: 260 },
  { id: 'm6', title: 'Enciclopedia Total', desc: 'Descubre los 48 objetos del Álbum', prog: () => [G.discoveredItems.length, 48], check: () => G.discoveredItems.length >= 48, cash: 120000, xp: 1200 }
];

const STORY_DATA = [
  {
    id: 0, num: 1,
    title: 'Cap. 1: La Deuda del Garaje',
    shortTitle: 'La Deuda del Garaje',
    subtitle: 'Paga 3.500 € a Don Vito antes de 8 subastas y vence su Duelo 1v1.',
    bossId: 'vito', bossShort: 'Don Vito', bossName: 'Don Vito "El Prestamista"', bossTitle: 'Prestamista del Barrio',
    bossRule: 'Puja inicial alta y martillo rápido (4.2s).',
    locId: 0, duelCost: 90, duelStep: 25, duelBudget: 560, duelGavelMax: 4.2, duelFakes: 0, duelFlicker: false,
    clueId: 'clue_1', clueTitle: 'Pagaré con firma borrada',
    clueDesc: 'Don Vito confiesa que un tal "Buitre" financió el embargo contra tu padre.',
    rewardCash: 900, rewardXp: 100,
    objectiveText: () => {
      const rem = Math.max(0, G.story.debtTotal - G.story.debtPaid);
      if (rem > 0) return `Paga deuda a Don Vito [${formatMoney(G.story.debtPaid)} / ${formatMoney(G.story.debtTotal)}] (${Math.max(0, G.story.cap1Deadline - G.story.cap1AuctionsUsed)} sub. rest.)`;
      return '¡Deuda saldada! Reta a Don Vito en Duelo 1v1';
    },
    duelReady: () => G.story.debtPaid >= G.story.debtTotal && !G.story.bossesDefeated.includes('vito'),
    decision: {
      speakerId: 'vito', speakerLabel: '🎩 DON VITO • PRESTAMISTA', tag: 'DECISIÓN MORAL • CAP. 1',
      text: '"Escucha, chaval. Tengo un lote sin papeles detrás del garaje. Si haces la vista gorda, te perdono <strong>700€ de la deuda</strong> ahora mismo."',
      options: [
        { label: '⚖️ Legal: Rechazar trato sucio', sub: '+20 Karma • -8% Sospecha • +40 XP', karma: 20, apply: () => { G.suspicion = Math.max(0, G.suspicion - 8); addXP(40); } },
        { label: '🕶️ Callejero: Aceptar rebaja (-700€ deuda)', sub: '-20 Karma • +700€ abonados • +12% Sospecha', karma: -20, apply: () => { G.story.debtPaid = Math.min(G.story.debtTotal, G.story.debtPaid + 700); G.suspicion = Math.min(100, G.suspicion + 12); } }
      ]
    }
  },
  {
    id: 1, num: 2,
    title: 'Cap. 2: El Buitre del Polígono',
    shortTitle: 'El Buitre del Polígono',
    subtitle: 'Gana 2 subastas en total para acorralar a Víctor "El Buitre" y vencerlo 1v1.',
    bossId: 'buitre', bossShort: 'El Buitre', bossName: 'Víctor "El Buitre"', bossTitle: 'Chatarrero de Polígono',
    bossRule: 'Cuela 2 réplicas trampa ocultas en el lote.',
    locId: 1, duelCost: 260, duelStep: 65, duelBudget: 1650, duelGavelMax: 4.0, duelFakes: 2, duelFlicker: false,
    clueId: 'clue_2', clueTitle: 'Factura de Tinta China',
    clueDesc: 'Albarán de réplicas de alta gama enviadas al taller de Sonia "La Lupa".',
    rewardCash: 2200, rewardXp: 160,
    objectiveText: () => G.stats.auctionsWon < 2 ? `Gana subastas para provocar al Buitre [${G.stats.auctionsWon}/2]` : '¡Reto abierto! Vence a El Buitre en Duelo 1v1',
    duelReady: () => G.story.chapter >= 1 && G.stats.auctionsWon >= 2 && !G.story.bossesDefeated.includes('buitre'),
    decision: {
      speakerId: 'buitre', speakerLabel: '🕶️ VÍCTOR "EL BUITRE"', tag: 'DECISIÓN MORAL • CAP. 2',
      text: '"Tu padre era un blandengue. Pero si me pagas 350€ por lo bajo, te digo qué cajas de este polígono son basura antes del duelo."',
      options: [
        { label: '⚖️ Legal: Rechazar información sucia', sub: '+20 Karma • +80 XP • +Honor', karma: 20, apply: () => { addXP(80); } },
        { label: '🕶️ Callejero: Comprar chivatazo (-350€)', sub: '-20 Karma • +900€ ganancia rápida luego', karma: -20, apply: () => { if (G.money.gte(350)) G.money = G.money.sub(350); addMoney(new BigNum(900, 0), false, true); } }
      ]
    }
  },
  {
    id: 2, num: 3,
    title: 'Cap. 3: La Fábrica de Réplicas',
    shortTitle: 'La Fábrica de Réplicas',
    subtitle: 'Detecta o descarta 3 falsificaciones (Lupa, Anti-Réplica o Mostrador) y reta a Sonia.',
    bossId: 'sonia', bossShort: 'Sonia', bossName: 'Sonia "La Lupa"', bossTitle: 'Falsificadora Maestra',
    bossRule: 'Sabotaje de linterna (parpadeo) + 3 réplicas camufladas.',
    locId: 2, duelCost: 650, duelStep: 140, duelBudget: 3800, duelGavelMax: 3.8, duelFakes: 3, duelFlicker: true,
    clueId: 'clue_3', clueTitle: 'Manifiesto Aduanero Nocturno',
    clueDesc: 'Contenedores sin registrar descargados de noche bajo sello del Capitán Roldán.',
    rewardCash: 5500, rewardXp: 260,
    objectiveText: () => G.story.fakesDiscardedCap3 < 3 ? `Detecta/descarta réplicas [${G.story.fakesDiscardedCap3}/3]` : '¡Pruebas reunidas! Duelo 1v1 vs Sonia "La Lupa"',
    duelReady: () => G.story.chapter >= 2 && G.story.fakesDiscardedCap3 >= 3 && !G.story.bossesDefeated.includes('sonia'),
    decision: {
      speakerId: 'sonia', speakerLabel: '🔍 SONIA "LA LUPA"', tag: 'DECISIÓN MORAL • CAP. 3',
      text: '"Has encontrado los moldes de mi aprendiz. Entrégalos al Gremio por calderilla... o véndeme el silencio y los moldes al mejor postor."',
      options: [
        { label: '⚖️ Legal: Entregar moldes al Gremio', sub: '+20 Karma • +12 Reputación • +1.500€', karma: 20, apply: () => { G.reputation = Math.min(100, G.reputation + 12); addMoney(new BigNum(1500, 0), true, true); } },
        { label: '🕶️ Callejero: Vender moldes en negro', sub: '-20 Karma • +3.400€ • +15% Sospecha', karma: -20, apply: () => { addMoney(new BigNum(3400, 0), false, true); G.suspicion = Math.min(100, G.suspicion + 15); } }
      ]
    }
  },
  {
    id: 3, num: 4,
    title: 'Cap. 4: Contenedores Fantasma',
    shortTitle: 'Contenedores Fantasma',
    subtitle: 'Infiltra los Muelles nocturnos, abre una Caja Fuerte de alta seguridad y vence a Roldán.',
    bossId: 'roldan', bossShort: 'Cap. Roldán', bossName: 'Capitán Roldán', bossTitle: 'Jefe de Muelles',
    bossRule: 'Presión militar (Martillo 3.4s) + Caja Fuerte blindada.',
    locId: 8, duelCost: 1400, duelStep: 320, duelBudget: 9500, duelGavelMax: 3.4, duelFakes: 1, duelFlicker: true,
    clueId: 'clue_4', clueTitle: 'Invitación Lacrada de Gala',
    clueDesc: 'El Reloj Maestro de tu padre será la pieza estrella en la Gala de La Condesa.',
    rewardCash: 12000, rewardXp: 420,
    objectiveText: () => !G.story.safeCrackedCap4 ? 'Muelles nocturnos: Abre 1 Caja Fuerte [0/1]' : '¡Contenedor abierto! Reta al Capitán Roldán 1v1',
    duelReady: () => G.story.chapter >= 3 && G.story.safeCrackedCap4 && !G.story.bossesDefeated.includes('roldan'),
    decision: {
      speakerId: 'roldan', speakerLabel: '⚓ CAPITÁN ROLDÁN', tag: 'DECISIÓN MORAL • CAP. 4',
      text: '"El muelle está cerrado tras medianoche. Paga el arancel oficial de 1.500€ o desliza un sobre al estibador por el espigón."',
      options: [
        { label: '⚖️ Legal: Pagar tasa aduanera oficial', sub: '+20 Karma • +15 Reputación', karma: 20, apply: () => { if (G.money.gte(1500)) G.money = G.money.sub(1500); G.reputation = Math.min(100, G.reputation + 15); } },
        { label: '🕶️ Callejero: Sobornar al estibador', sub: '-20 Karma • +2.800€ contrabando • -10 Rep', karma: -20, apply: () => { addMoney(new BigNum(2800, 0), false, true); G.reputation = Math.max(0, G.reputation - 10); } }
      ]
    }
  },
  {
    id: 4, num: 5,
    title: 'Cap. 5: La Gala de la Condesa',
    shortTitle: 'La Gala de la Condesa',
    subtitle: 'Consigue Invitación VIP (40% Rep, Encargo VIP o Pase) y gana el Reloj Maestro 1v1.',
    bossId: 'condesa', bossShort: 'La Condesa', bossName: 'La Condesa "Lady Vesper"', bossTitle: 'Anfitriona de la Gala VIP',
    bossRule: 'Pujas aristocráticas altas + Reloj Maestro en juego.',
    locId: 5, duelCost: 3500, duelStep: 800, duelBudget: 24000, duelGavelMax: 3.5, duelFakes: 1, duelFlicker: false,
    clueId: 'clue_5', clueTitle: 'Escrituras de la Gran Nave',
    clueDesc: 'Con el Reloj Maestro recuperado, solo queda reclamar la Nave Principal UnderG.',
    rewardCash: 28000, rewardXp: 650,
    objectiveText: () => !G.story.galaInviteCap5 ? 'Consigue Invitación VIP (40% Rep / VIP / Pase)' : '¡Invitación lista! Reta a La Condesa por el Reloj Maestro',
    duelReady: () => G.story.chapter >= 4 && G.story.galaInviteCap5 && !G.story.bossesDefeated.includes('condesa'),
    decision: {
      speakerId: 'condesa', speakerLabel: '👑 LA CONDESA VESPER', tag: 'DECISIÓN MORAL • CAP. 5',
      text: '"La prensa ha olido el escándalo de tu padre. ¿Publicas la verdad ahora o negocias un silencio millonario con mis socios?"',
      options: [
        { label: '⚖️ Legal: Limpiar el apellido paterno', sub: '+20 Karma • +20 Reputación • +3.000€', karma: 20, apply: () => { G.reputation = Math.min(100, G.reputation + 20); addMoney(new BigNum(3000, 0), true, true); } },
        { label: '🕶️ Callejero: Chantajear a los socios', sub: '-20 Karma • +8.500€ • -15 Reputación', karma: -20, apply: () => { addMoney(new BigNum(8500, 0), false, true); G.reputation = Math.max(0, G.reputation - 15); } }
      ]
    }
  },
  {
    id: 5, num: 6,
    title: 'Cap. 6: El Imperio UnderG',
    shortTitle: 'El Imperio UnderG',
    subtitle: 'Compra la Nave Principal UnderG (50.000€) y sella tu Final según tu Karma.',
    bossId: null, bossShort: 'Consejo', bossName: 'Consejo UnderG', bossTitle: 'Final de Campaña',
    bossRule: 'Desbloquea uno de los 2 finales según tu Karma.',
    locId: 4, duelCost: 0, duelStep: 0, duelBudget: 0, duelGavelMax: 4.5, duelFakes: 0, duelFlicker: false,
    clueId: 'clue_6', clueTitle: 'El Legado UnderG',
    clueDesc: 'La dinastía de subastas lleva ahora tu firma: Legal ⚖️ o Callejero 🕶️.',
    rewardCash: 75000, rewardXp: 1200,
    objectiveText: () => !G.story.empireBoughtCap6 ? 'Compra la Nave Principal UnderG (50.000 €)' : '¡Imperio completado! Modo Libre activo',
    duelReady: () => false,
    decision: {
      speakerId: 'marcos', speakerLabel: '🧢 MARCOS • GRAN FINAL', tag: 'DECISIÓN FINAL • CAP. 6',
      text: '"¡Lo logramos, hermano! La Gran Nave UnderG es casi nuestra. ¿Qué clase de imperio construiremos desde hoy?"',
      options: [
        { label: '⚖️ Legal: Gremio Certificado y Transparente', sub: '+25 Karma • Rumbo Final Legal', karma: 25, apply: () => { G.reputation = 100; } },
        { label: '🕶️ Callejero: Sindicato Clandestino UnderG', sub: '-25 Karma • Rumbo Final Callejero', karma: -25, apply: () => { G.suspicion = Math.min(100, G.suspicion + 20); } }
      ]
    }
  }
];
const STORY_CHAPTERS = STORY_DATA;

const SKINS_CATALOG = {
  flashlight: [
    { id: 'oxidada', name: 'Linterna Oxidada', ico: '🔦', desc: 'Haz clásico de taller. Cumple en los primeros trasteros.', cost: 0 },
    { id: 'led', name: 'Foco LED Táctico', ico: '💡', desc: '+12% área visual y luz fría de alta definición.', cost: 3500 },
    { id: 'uv', name: 'Lámpara UV Forense', ico: '🟣', desc: 'Revela costuras y pistas de falsificaciones al iluminar.', cost: 14000 },
    { id: 'gold', name: 'Proyector Dorado VIP', ico: '✨', desc: '+25% haz de luz + detector UV forense integrado.', cost: 85000 }
  ],
  shop: [
    { id: 'garage', name: 'Garaje Clásico', ico: '🏚️', desc: 'Madera cálida de barrio y estanterías metálicas.', cost: 0 },
    { id: 'cyberpunk', name: 'Neón Cyberpunk', ico: '🌆', desc: 'Luces cian/magenta y mostrador holográfico.', cost: 12000 },
    { id: 'gallery', name: 'Galería Imperial', ico: '🖼️', desc: 'Marcos dorados, suelo noble y vitrina de museo.', cost: 48000 },
    { id: 'vault', name: 'Bóveda Esmeralda', ico: '🔐', desc: 'Acero blindado y láser de seguridad bancaria.', cost: 160000 }
  ],
  avatar: [
    { id: 'classic', name: 'Marcos Callejero', ico: '🧢', desc: 'Su inseparable gorra roja y chaqueta vaquera.', cost: 0 },
    { id: 'tactical', name: 'Marcos Táctico', ico: '🕶️', desc: 'Gafas oscuras y chaleco de subasta nocturna.', cost: 6500 },
    { id: 'tycoon', name: 'Marcos Magnate', ico: '🎩', desc: 'Traje de gala y chistera dorada de alto copete.', cost: 38000 },
    { id: 'founder_pvp', name: 'Marcos Fundador PvP', ico: '🏆', desc: 'Exclusiva GRATIS al apuntarte a la Beta Multijugador.', cost: -1, pvpExclusive: true }
  ]
};

const PVP_BOT_RANKING = [
  { rank: 1, name: 'Vito "Tiburón" ES', elo: 2480, streak: 14, tier: 'Diamante' },
  { rank: 2, name: 'Elena_Subastas', elo: 2310, streak: 9, tier: 'Platino' },
  { rank: 3, name: 'Rocco_Chatarrero', elo: 2145, streak: 7, tier: 'Oro' },
  { rank: 4, name: 'SraChen_VIP', elo: 1980, streak: 5, tier: 'Plata' }
];

const BAZAR_PACKS = [
  { id: 'pack_van', ico: '🚚', title: 'Fajo de Emergencia', desc: '+1.500€ netos (escala con Prestigio).', costPP: 1, cash: 1500 },
  { id: 'pack_tycoon', ico: '💼', title: 'Maletín de Inversor', desc: '+18.000€ para abrir tienda o pujar fuerte.', costPP: 3, cash: 18000 }
];

const LEGACY_UPGRADES = [
  { id: 'leg_cash', icon: '💰', title: 'Capital Heredado', desc: 'Empiezas cada nueva run con dinero extra (+1.500€ * 2^nv).', maxLvl: 10, baseCost: 2, costMult: 2,
    effectText: l => l === 0 ? '+0 € inicial' : `+${formatMoney(1500 * Math.pow(2, l - 1))} inicial` },
  { id: 'leg_mult', icon: '⚡', title: 'Instinto Veterano', desc: '+25% permanente a todas las ganancias en subasta y tienda.', maxLvl: 20, baseCost: 3, costMult: 2,
    effectText: l => `+${l * 25}% Ganancias Globales` },
  { id: 'leg_light', icon: '🔦', title: 'Linterna Maestro', desc: '+20% radio de luz y +1.5s tiempo de inspección desde el inicio.', maxLvl: 5, baseCost: 2, costMult: 2,
    effectText: l => `+${l * 20}% Luz & +${(l * 1.5).toFixed(1)}s` },
  { id: 'leg_talk', icon: '🗣️', title: 'Labia Innata', desc: '+10% éxito en regateo y +15% paciencia de clientes permanente.', maxLvl: 6, baseCost: 3, costMult: 2,
    effectText: l => `+${l * 10}% Éxito & +${l * 15}% Paciencia` },
  { id: 'leg_shop_disc', icon: '🏪', title: 'Licencia Express', desc: 'Reduce un 15% el precio para abrir la Casa de Empeños.', maxLvl: 4, baseCost: 4, costMult: 2,
    effectText: l => `-${l * 15}% Coste Local (${formatMoney(Math.round(15000 * (1 - l * 0.15)))})` }
];

const SKILL_NODES = [
  { id: 'core', x: 1200, y: 900, branch: 'Núcleo Central', ico: '⚡', title: 'Instinto del Buscavidas', desc: 'Aumenta todas las ganancias (+8%/nv). Abre las 4 ramas.', maxLvl: 9999, baseCost: 220, costMult: 1.45, req: [], effectText: l => `x${formatNum(new BigNum(1.08, 0).pow(l))} Global` },

  // RAMA NORTE: INSPECCIÓN Y PERITAJE
  { id: 'insp_time', x: 1200, y: 770, branch: 'Norte • Inspección', ico: '⏱️', title: 'Ojo Clínico', desc: '+1.0s extra de batería base de inspección por nivel.', maxLvl: 12, baseCost: 280, costMult: 1.55, req: ['core'], effectText: l => `+${l}s Batería Base` },
  { id: 'insp_light', x: 1200, y: 640, branch: 'Norte • Inspección', ico: '🔦', title: 'Linterna Táctica', desc: 'Aumenta el radio de luz en el trastero.', maxLvl: 10, baseCost: 420, costMult: 1.6, req: ['insp_time'], effectText: l => `+${l * 18}% Radio` },
  { id: 'battery_pack', x: 1340, y: 690, branch: 'Norte • Inspección', ico: '🔋', title: 'Batería de Litio XL', desc: 'Aumenta +2.5s la duración de tu batería de inspección.', maxLvl: 8, baseCost: 340, costMult: 1.55, req: ['insp_light'], effectText: l => `+${(l * 2.5).toFixed(1)}s Batería` },
  { id: 'cat_labels', x: 1060, y: 570, branch: 'Norte • Inspección', ico: '🏷️', title: 'Etiquetas de Categoría', desc: 'Muestra nombre y color de categoría al iluminar.', maxLvl: 1, baseCost: 260, costMult: 1, req: ['insp_light'], effectText: l => l > 0 ? 'Categorías Visibles' : 'Solo Dibujo' },
  { id: 'price_tags', x: 1340, y: 570, branch: 'Norte • Inspección', ico: '💲', title: 'Ojo de Tasador (5 Nv)', desc: 'Nv1: rango ±45%. Nv2-4: ±30%/±15%/±5%. Nv5: exacto al 98%.', maxLvl: 5, baseCost: 350, costMult: 2.3, req: ['insp_light'], effectText: l => l === 0 ? 'Sin precios' : (l >= 5 ? '98% Precisión' : `Margen ±${[0,45,30,15,5,2][l]}%`) },
  { id: 'anti_fake', x: 1060, y: 480, branch: 'Norte • Inspección', ico: '🕵️', title: 'Detector de Réplicas (5 Nv)', desc: 'Detecta trampas falsas: 35% → 55% → 75% → 90% → 96% en Nv5.', maxLvl: 5, baseCost: 520, costMult: 2.35, req: ['price_tags'], effectText: l => `${[0,35,55,75,90,96][l]}% Detección` },
  { id: 'insp_xray', x: 1200, y: 480, branch: 'Norte • Inspección', ico: '🩻', title: 'Gafas de Rayos X', desc: 'Nv1: Rareza real. Nv2: Valor estimado preciso en tiempo real.', maxLvl: 2, baseCost: 2800, costMult: 4.5, req: ['price_tags'], effectText: l => l === 0 ? 'Inactivo' : (l === 1 ? 'Ver Rareza' : 'Valor Exacto') },
  { id: 'det_jackpot', x: 1200, y: 340, branch: 'Norte • Inspección', ico: '📡', title: 'Detector Jackpots y Cajas', desc: 'Aumenta Jackpots/Cajas Fuertes y activa pulso radar.', maxLvl: 5, baseCost: 6500, costMult: 2.2, req: ['insp_xray'], effectText: l => `+${l * 2}% Jackpot & Radar` },

  // RAMA ESTE: COMERCIO, NEGOCIACIÓN Y CATEGORÍAS
  { id: 'neg_talk', x: 1350, y: 900, branch: 'Este • Negociación', ico: '🗣️', title: 'Labia Callejera', desc: 'Sube probabilidad de que acepten contraofertas (+7%/nv).', maxLvl: 10, baseCost: 500, costMult: 1.55, req: ['core'], effectText: l => `+${l * 7}% Éxito Regateo` },
  { id: 'neg_patience', x: 1490, y: 900, branch: 'Este • Negociación', ico: '⏳', title: 'Paciencia de Oro', desc: 'Los clientes aguantan más rondas sin enfadarse.', maxLvl: 8, baseCost: 1400, costMult: 1.65, req: ['neg_talk'], effectText: l => `+${l * 12}% Paciencia` },
  { id: 'neg_authority', x: 1630, y: 900, branch: 'Este • Negociación', ico: '💼', title: 'Autoridad de Tasador', desc: 'Desbloquea pedir +35% y obliga a subir más.', maxLvl: 5, baseCost: 4500, costMult: 1.85, req: ['neg_patience'], effectText: l => l > 0 ? `+35% Desbloq. & +${l * 8}%` : 'Bloqueado' },
  { id: 'neg_pocket', x: 1770, y: 900, branch: 'Este • Negociación', ico: '👁️', title: 'Lectura de Bolsillo', desc: 'Revela el arquetipo y el tope máximo del cliente.', maxLvl: 1, baseCost: 16000, costMult: 1, req: ['neg_authority'], effectText: l => l > 0 ? 'Bolsillo Visible' : 'Oculto' },

  { id: 'cat_hub', x: 1490, y: 770, branch: 'Este • Categorías', ico: '📦', title: 'Conocimiento Mercado', desc: 'Calidad general de todos los lotes (+8%/nv).', maxLvl: 9999, baseCost: 400, costMult: 1.38, req: ['neg_talk'], effectText: l => `x${formatNum(new BigNum(1.08, 0).pow(l))} Lotes` },
  { id: 'cat_tools', x: 1630, y: 770, branch: 'Este • Categorías', ico: '🛠️', title: 'Ferretería Pro', desc: '+10% por nivel en Herramientas.', maxLvl: 9999, baseCost: 650, costMult: 1.32, req: ['cat_hub'], effectText: l => `x${formatNum(new BigNum(1.10, 0).pow(l))}` },
  { id: 'cat_toys', x: 1630, y: 650, branch: 'Este • Categorías', ico: '🕹️', title: 'Nostalgia Retro', desc: '+10% por nivel en Juguetes.', maxLvl: 9999, baseCost: 1000, costMult: 1.32, req: ['cat_tools'], effectText: l => `x${formatNum(new BigNum(1.10, 0).pow(l))}` },
  { id: 'cat_elec', x: 1770, y: 770, branch: 'Este • Categorías', ico: '📱', title: 'Silicio Dorado', desc: '+11% por nivel en Electrónica.', maxLvl: 9999, baseCost: 1800, costMult: 1.32, req: ['cat_tools'], effectText: l => `x${formatNum(new BigNum(1.11, 0).pow(l))}` },
  { id: 'cat_antiq', x: 1770, y: 650, branch: 'Este • Categorías', ico: '🏺', title: 'Historiador', desc: '+11% por nivel en Antigüedades.', maxLvl: 9999, baseCost: 3600, costMult: 1.32, req: ['cat_toys'], effectText: l => `x${formatNum(new BigNum(1.11, 0).pow(l))}` },
  { id: 'cat_art', x: 1910, y: 710, branch: 'Este • Categorías', ico: '🖼️', title: 'Marchante de Arte', desc: '+12% por nivel en Arte.', maxLvl: 9999, baseCost: 9000, costMult: 1.34, req: ['cat_elec'], effectText: l => `x${formatNum(new BigNum(1.12, 0).pow(l))}` },
  { id: 'cat_luxury', x: 2050, y: 710, branch: 'Este • Categorías', ico: '💎', title: 'Alta Joyería', desc: '+13% por nivel en Lujo.', maxLvl: 9999, baseCost: 22000, costMult: 1.34, req: ['cat_art'], effectText: l => `x${formatNum(new BigNum(1.13, 0).pow(l))}` },

  // RAMA SUR: TIENDA Y AUTOMATIZACIÓN
  { id: 'shop_cap', x: 1200, y: 1030, branch: 'Sur • Tienda', ico: '📦', title: 'Estanterías Modulares', desc: 'Huecos en Tienda (+3/nv).', maxLvl: 30, baseCost: 2500, costMult: 1.45, req: ['core'], effectText: l => `+${l * 3} Huecos` },
  { id: 'emp_spd', x: 1200, y: 1160, branch: 'Sur • Tienda', ico: '⚙️', title: 'Gestión Ágil', desc: 'Velocidad y pasivo €/s de empleados.', maxLvl: 30, baseCost: 8000, costMult: 1.52, req: ['shop_cap'], effectText: l => `+${l * 10}% Vel & €/s` },
  { id: 'emp_rep_mult', x: 1060, y: 1280, branch: 'Sur • Tienda', ico: '🔧', title: 'Restauración Maestra', desc: 'Bono extra al reparar (+10%/nv).', maxLvl: 9999, baseCost: 20000, costMult: 1.42, req: ['emp_spd'], effectText: l => `+${l * 10}% Reparado` },
  { id: 'emp_app_mult', x: 1200, y: 1350, branch: 'Sur • Tienda', ico: '🔍', title: 'Certificado Imperial', desc: 'Bono extra al tasar (+12%/nv).', maxLvl: 9999, baseCost: 85000, costMult: 1.45, req: ['emp_rep_mult'], effectText: l => `+${l * 12}% Tasado` },
  { id: 'rent_slots', x: 1340, y: 1280, branch: 'Sur • Tienda', ico: '💎', title: 'Vitrinas Alquiler VIP', desc: 'Huecos VIP (+1/nv) y renta pasiva.', maxLvl: 9999, baseCost: 240000, costMult: 1.55, req: ['emp_spd'], effectText: l => `+${Math.min(25, l)} Huecos` },

  // RAMA OESTE: TÁCTICA, ACTIVAS Y PUERTOS
  { id: 'act_cd', x: 1050, y: 900, branch: 'Oeste • Táctica', ico: '⚡', title: 'Reflejos Rápidos', desc: 'Abre habilidades activas y reduce cooldowns.', maxLvl: 15, baseCost: 400, costMult: 1.5, req: ['core'], effectText: l => `-${Math.min(60, l * 4)}% CD` },
  { id: 'body_language', x: 1050, y: 1030, branch: 'Oeste • Táctica', ico: '👁️', title: 'Leer Lenguaje Corporal', desc: 'Revela personalidad real de rivales.', maxLvl: 1, baseCost: 320, costMult: 1, req: ['act_cd'], effectText: l => l > 0 ? 'Visible' : 'Oculto (???)' },
  { id: 'skill_scanner', x: 910, y: 900, branch: 'Oeste • Activas', ico: '📡', title: 'Desbloq: Escáner Térmico', desc: 'Perita e ilumina los objetos visibles.', maxLvl: 1, baseCost: 650, costMult: 1, req: ['act_cd'], effectText: l => l > 0 ? 'Desbloqueada' : 'Bloqueada' },
  { id: 'skill_sabotage', x: 770, y: 820, branch: 'Oeste • Activas', ico: '❄️', title: 'Desbloq: Sabotaje', desc: 'Congela a los rivales 3s.', maxLvl: 1, baseCost: 1400, costMult: 1, req: ['skill_scanner'], effectText: l => l > 0 ? 'Desbloqueada' : 'Bloqueada' },
  { id: 'skill_hype', x: 770, y: 980, branch: 'Oeste • Activas', ico: '📈', title: 'Desbloq: Inflar Valor', desc: 'Multiplica el valor de un objeto detectado.', maxLvl: 1, baseCost: 1000, costMult: 1, req: ['skill_scanner'], effectText: l => l > 0 ? 'Desbloqueada' : 'Bloqueada' },
  { id: 'act_hype', x: 630, y: 980, branch: 'Oeste • Activas', ico: '🔥', title: 'Manipulación Viral', desc: 'Potencia Inflar Valor.', maxLvl: 9999, baseCost: 2000, costMult: 1.65, req: ['skill_hype'], effectText: l => `x${formatNum(new BigNum(2 + l * 1.1, 0))}` },
  { id: 'skill_kick', x: 630, y: 820, branch: 'Oeste • Activas', ico: '🚨', title: 'Desbloq: Expulsar Rival', desc: 'Echa al rival más rico.', maxLvl: 1, baseCost: 2500, costMult: 1, req: ['skill_sabotage'], effectText: l => l > 0 ? 'Desbloqueada' : 'Bloqueada' },
  { id: 'act_snitch', x: 490, y: 820, branch: 'Oeste • Activas', ico: '⏱️', title: 'Chivatazo VIP', desc: '+0.5s duración Sabotaje.', maxLvl: 10, baseCost: 3800, costMult: 1.75, req: ['skill_kick'], effectText: l => `+${(l * 0.5).toFixed(1)}s` },
  { id: 'ship_cap', x: 630, y: 680, branch: 'Oeste • Puertos', ico: '🚢', title: 'Logística Portuaria', desc: 'Contenedores por Barco (2 -> 100).', maxLvl: 49, baseCost: 1.5e6, costMult: 1.38, req: ['skill_kick'], effectText: l => `${Math.min(100, 2 + l * 2)} Cont.` },
  { id: 'ship_tier', x: 490, y: 680, branch: 'Oeste • Puertos', ico: '⚓', title: 'Rutas Transoceánicas', desc: 'Escala valor de Barcos (+15%/nv).', maxLvl: 9999, baseCost: 12e6, costMult: 1.48, req: ['ship_cap'], effectText: l => `x${formatNum(new BigNum(1.15, 0).pow(l))} Barcos` }
];

/* ============================================================================
   4. ESTADO, LEGADO, RETENCIÓN Y MULTIPLICADORES
   ============================================================================ */
let G = null;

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

function createDefaultState() {
  return {
    money: new BigNum(1000, 0), totalEarnedRun: new BigNum(0, 0), totalEarnedAll: new BigNum(0, 0),
    xp: 0, level: 1, auctionLevel: 1, suspicion: 0, reputation: 0, shopUnlocked: false,
    prestigeCount: 0, legacyPoints: 0, legacyUpgrades: {}, skills: {},
    zones: { counter: { built: true, hired: false, empLvl: 1, timer: 0 }, repair: { built: false, hired: false, empLvl: 1, timer: 0 }, appraise: { built: false, hired: false, empLvl: 1, timer: 0 }, rental: { built: false, hired: false, empLvl: 1, timer: 0 } },
    inventory: [], relics: [null, null, null, null], discoveredItems: [], claimedMissions: [],
    vipOrder: createVipOrder(), vipRefreshCd: 0, winStreak: 0, bestStreak: 0,
    stats: { auctionsWon: 0, auctionsPlayed: 0, itemsSold: 0, shipsWon: 0, safesOpened: 0, fakesCaught: 0, weldHits: 0 },
    activeCooldowns: { kick: 0, hype: 0, sabotage: 0, scanner: 0 },
    tutorialStep: 0, tutorialDismissed: false, seenTips: {},
    storyStep: 0,
    story: {
      chapter: 0,
      debtTotal: 3500,
      debtPaid: 0,
      cap1AuctionsUsed: 0,
      cap1Deadline: 8,
      cap1Extended: false,
      fakesDiscardedCap3: 0,
      safeCrackedCap4: false,
      galaInviteCap5: false,
      empireBoughtCap6: false,
      karma: 0,
      decisionsMade: {},
      cluesFound: [],
      bossesDefeated: [],
      endingId: null,
      freeMode: false
    },
    ownedSkins: { flashlight: ['oxidada'], shop: ['garage'], avatar: ['classic'] },
    equippedSkins: { flashlight: 'oxidada', shop: 'garage', avatar: 'classic' },
    pvpBetaOptIn: false,
    earlyAccessPermits: [],
    feverTimer: 0,
    dailyStreak: 0,
    lastDailyDate: '',
    hapticsEnabled: true
  };
}

function saveGame(silent = false) {
  try { localStorage.setItem('bid_empire_pixel_v4', JSON.stringify(G)); if (!silent) showFloat(window.innerWidth / 2, 78, '¡Partida Guardada!', '#10b981'); } catch (e) {}
}

function loadGame() {
  const raw = localStorage.getItem('bid_empire_pixel_v4');
  let autostart = false;
  try { autostart = new URLSearchParams(window.location.search).get('autostart') === '1'; } catch (e) {}
  if (!raw) {
    G = createDefaultState();
    if (autostart) { G.tutorialDismissed = true; G.tutorialStep = 4; }
    return;
  }
  try {
    const d = JSON.parse(raw), def = createDefaultState();
    G = Object.assign(def, d);
    G.money = BigNum.fromJSON(d.money); G.totalEarnedRun = BigNum.fromJSON(d.totalEarnedRun); G.totalEarnedAll = BigNum.fromJSON(d.totalEarnedAll);
    if (!G.legacyUpgrades) G.legacyUpgrades = {};
    if (!Array.isArray(G.discoveredItems)) G.discoveredItems = [];
    if (!Array.isArray(G.claimedMissions)) G.claimedMissions = [];
    if (!G.seenTips) G.seenTips = {};
    if (!G.vipOrder) G.vipOrder = createVipOrder();
    if (!G.stats) G.stats = def.stats;
    if (typeof G.stats.fakesCaught !== 'number') G.stats.fakesCaught = 0;
    if (typeof G.stats.weldHits !== 'number') G.stats.weldHits = 0;
    if (typeof G.storyStep !== 'number') G.storyStep = 0;
    G.story = Object.assign(def.story, d.story || {});
    if (!Array.isArray(G.story.cluesFound)) G.story.cluesFound = [];
    if (!Array.isArray(G.story.bossesDefeated)) G.story.bossesDefeated = [];
    if (!G.story.decisionsMade) G.story.decisionsMade = {};
    G.storyStep = G.story.chapter;
    if (!G.ownedSkins) G.ownedSkins = def.ownedSkins;
    if (!G.equippedSkins) G.equippedSkins = def.equippedSkins;
    if (!Array.isArray(G.earlyAccessPermits)) G.earlyAccessPermits = [];
    if (typeof G.pvpBetaOptIn !== 'boolean') G.pvpBetaOptIn = false;
    if (typeof G.feverTimer !== 'number') G.feverTimer = 0;
    if (typeof G.dailyStreak !== 'number') G.dailyStreak = 0;
    if (typeof G.lastDailyDate !== 'string') G.lastDailyDate = '';
    if (typeof G.hapticsEnabled !== 'boolean') G.hapticsEnabled = true;
    if (autostart) { G.tutorialDismissed = true; }
    if (Array.isArray(d.inventory)) {
      G.inventory = d.inventory.map(it => ({ ...it, baseValue: BigNum.fromJSON(it.baseValue), client: it.client ? { ...it.client, offer: BigNum.fromJSON(it.client.offer), maxPay: BigNum.fromJSON(it.client.maxPay || it.client.offer) } : null }));
    }
  } catch (e) { G = createDefaultState(); }
}

function getCurrentEra() { return ERAS[G.prestigeCount % ERAS.length]; }
function applyEraTheme() {
  const e = getCurrentEra(), r = document.documentElement.style;
  r.setProperty('--era-glow-1', e.glow1); r.setProperty('--era-glow-2', e.glow2); r.setProperty('--era-accent', e.accent);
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
function getSkillLvl(id) { return G.skills[id] || 0; }
function getLegacyLvl(id) { return G.legacyUpgrades[id] || 0; }
function getSkillCost(n, l = getSkillLvl(n.id)) { return new BigNum(n.baseCost, 0).mul(new BigNum(n.costMult, 0).pow(l)).floor(); }
function getLegacyCost(up, l = getLegacyLvl(up.id)) { return Math.floor(up.baseCost * Math.pow(up.costMult, l)); }
function getShopBuyCost() { return Math.round(15000 * (1 - getLegacyLvl('leg_shop_disc') * 0.15)); }
function getPrestigeMult() { return 1 + getLegacyLvl('leg_mult') * 0.25; }
function getAlbumMult() { return 1 + G.discoveredItems.length * 0.05; }
function getStreakMult() { return 1 + Math.min(1.5, G.winStreak * 0.12); }
function getFeverMult() { return G.feverTimer > 0 ? 2 : 1; }

function getGlobalMult() {
  let m = new BigNum(1.08, 0).pow(getSkillLvl('core')).mul(new BigNum(1.08, 0).pow(getSkillLvl('cat_hub'))).mul(getPrestigeMult()).mul(getAlbumMult()).mul(getFeverMult()).mul(getKarmaValueMult());
  m = G.shopUnlocked ? m.mul(1 + G.reputation * 0.004) : m.mul(Math.max(0.75, 1 - (G.suspicion / 100) * 0.25));
  let rg = 0; G.relics.forEach(r => { if (r && r.type === 'global') rg += r.val; });
  return m.mul(1 + rg);
}
function getCategoryMult(catId) {
  const map = { tools: 'cat_tools', toys: 'cat_toys', electronics: 'cat_elec', antiques: 'cat_antiq', art: 'cat_art', luxury: 'cat_luxury' };
  const rates = { tools: 1.10, toys: 1.10, electronics: 1.11, antiques: 1.11, art: 1.12, luxury: 1.13 };
  let m = new BigNum(rates[catId], 0).pow(getSkillLvl(map[catId]));
  G.relics.forEach(r => { if (r && r.type === 'cat_' + catId) m = m.mul(1 + r.val); });
  return m;
}
function getRepairSkillBonus() { let b = 1 + getSkillLvl('emp_rep_mult') * 0.10; G.relics.forEach(r => { if (r && r.type === 'repair') b += r.val; }); return b; }
function getAppraiseSkillBonus() { return 1 + getSkillLvl('emp_app_mult') * 0.12; }
function getItemCurrentValue(it) {
  let v = it.baseValue.clone();
  if (it.repairedMult && it.repairedMult > 1) v = v.mul(it.repairedMult * getRepairSkillBonus());
  if (it.appraisedSeals && it.appraisedSeals > 0) v = v.mul((1 + it.appraisedSeals * 0.30) * getAppraiseSkillBonus());
  return v;
}
function getShopCapacity() { return 8 + getSkillLvl('shop_cap') * 3; }
function getMaxRentalSlots() { return G.zones.rental.built ? 2 + Math.min(25, getSkillLvl('rent_slots')) : 0; }
function getEmpSpeedMult() { let m = 1 + getSkillLvl('emp_spd') * 0.10; G.relics.forEach(r => { if (r && r.type === 'emp_speed') m += r.val; }); return m; }
function getEmployeePassiveRate(zId) {
  const def = SHOP_ZONES_DEF.find(z => z.id === zId), z = G.zones[zId];
  if (!def || !z.built || !z.hired) return new BigNum(0, 0);
  return new BigNum(def.basePassive, 0).mul(new BigNum(1.20, 0).pow(z.empLvl - 1).mul(z.empLvl)).mul(getEmpSpeedMult()).mul(getGlobalMult());
}
function getShopPassiveRatePerSec() {
  if (!G.shopUnlocked) return new BigNum(0, 0);
  let total = new BigNum(0, 0);
  SHOP_ZONES_DEF.forEach(d => { total = total.add(getEmployeePassiveRate(d.id)); });
  if (G.zones.rental.built && G.zones.rental.hired) {
    const eb = 1 + (G.zones.rental.empLvl - 1) * 0.2, sb = new BigNum(1.18, 0).pow(getSkillLvl('rent_slots'));
    G.inventory.forEach(it => { if (it.rented) total = total.add(getItemCurrentValue(it).mul(0.025).mul(eb).mul(sb)); });
  }
  return total;
}
function getZoneCost(zId, isEmp = false) {
  const def = SHOP_ZONES_DEF.find(z => z.id === zId), z = G.zones[zId];
  if (!isEmp) return new BigNum(def.buildCost, 0);
  return !z.hired ? new BigNum(def.empBaseCost, 0) : new BigNum(def.empBaseCost, 0).mul(new BigNum(1.38, 0).pow(z.empLvl)).floor();
}
function isPortUnlocked() { return G.zones.counter.hired && G.zones.repair.hired && G.zones.appraise.hired && G.zones.rental.hired; }
function getShipContainerCount() { return Math.min(100, 2 + getSkillLvl('ship_cap') * 2); }
function getShipValueMult() { return new BigNum(1.15, 0).pow(getSkillLvl('ship_tier')); }
function getMinEntryCost() { return new BigNum(75, 0).floor(); }
function needsBailout() { return G.money.lt(getMinEntryCost()) && G.inventory.length === 0 && getShopPassiveRatePerSec().lt(5); }
function getPortesReward() { return new BigNum(60, 0).mul(1 + (G.level - 1) * 0.2).mul(getPrestigeMult()).floor(); }

function doPortesConMarcos(e) {
  const rew = getPortesReward(); addMoney(rew, false, true); AudioFX.play('cash'); Haptics.win(); spawnMoneyRain(22);
  if (e && e.target) { const r = e.target.getBoundingClientRect(); showFloat(r.left + r.width / 2, r.top, `+${formatMoney(rew)}!`, '#10b981'); }
  renderHQ(); if (currentTab === 'auctions' && !AUC.active) renderLocations(); updateUI();
}
function doPortesBailoutAd() {
  AdManager.watch('bailout3x', () => {
    const rew = getPortesReward().mul(3);
    addMoney(rew, false, true);
    spawnMoneyRain(36);
    showFloat(window.innerWidth / 2, 110, `📦 ¡RESCATE MARCOS x3: +${formatMoney(rew)}!`, '#facc15');
    renderHQ(); if (currentTab === 'auctions' && !AUC.active) renderLocations(); updateUI();
  });
}

// RECOMPENSA DIARIA (MICRO-MECÁNICA DE RETENCIÓN #1)
function isDailyReady() { return G.lastDailyDate !== getTodayStr(); }
function getDailyDayReward(dayNum) {
  const baseCash = [350, 750, 1500, 3200, 6500, 12000, 25000][(dayNum - 1) % 7];
  const cash = new BigNum(baseCash, 0).mul(1 + (G.level - 1) * 0.35).mul(getPrestigeMult()).floor();
  const pp = dayNum === 7 ? 3 : (dayNum === 4 ? 1 : 0);
  return { cash, pp };
}
function openDailyRewardModal() {
  AudioFX.play('click'); Haptics.tap();
  const ready = isDailyReady();
  const nextDay = (G.dailyStreak % 7) + 1;
  openModal(`
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div>
          <h2 style="margin:0;color:var(--gold);">🎁 Recompensa Diaria</h2>
          <div class="muted">Vuelve cada día para multiplicar tu capital y ganar Puntos de Prestigio.</div>
        </div>
        <span class="tag tag-relic">Racha: ${G.dailyStreak} días</span>
      </div>
      <div class="daily-grid">
        ${[1, 2, 3, 4, 5, 6, 7].map(d => {
          const rw = getDailyDayReward(d);
          const isClaimed = d < nextDay || (!ready && d === nextDay);
          const isToday = ready && d === nextDay;
          return `<div class="daily-card ${isClaimed ? 'claimed' : (isToday ? 'today' : '')}">
            <div class="tag ${isToday ? 'tag-relic' : 'tag-common'}">Día ${d}</div>
            <div style="font-size:24px;">${rw.pp > 0 ? '⭐' : '🪙'}</div>
            <div style="font-weight:700;font-size:14px;color:var(--gold);">${formatMoney(rw.cash)}</div>
            ${rw.pp > 0 ? `<div style="font-size:13px;color:#e9d5ff;font-weight:700;">+${rw.pp} PP</div>` : ''}
          </div>`;
        }).join('')}
      </div>
      <div style="display:flex;gap:8px;margin-top:8px;">
        <button class="btn ${ready ? 'btn-emerald' : ''} flex-1" ${ready ? '' : 'disabled'} onclick="claimDailyReward()">
          ${ready ? `🎁 RECLAMAR DÍA ${nextDay}` : '✅ Ya reclamada hoy'}
        </button>
        <button class="btn btn-sm" onclick="closeModal()">Cerrar</button>
      </div>
    </div>
  `);
}
function claimDailyReward() {
  if (!isDailyReady()) return;
  const nextDay = (G.dailyStreak % 7) + 1;
  const rw = getDailyDayReward(nextDay);
  G.dailyStreak = nextDay;
  G.lastDailyDate = getTodayStr();
  addMoney(rw.cash, true, true);
  if (rw.pp > 0) G.legacyPoints += rw.pp;
  AudioFX.play('levelup'); Haptics.win(); spawnMoneyRain(55); triggerScreenShake();
  showFloat(window.innerWidth / 2, 110, `🎁 ¡Día ${nextDay}: +${formatMoney(rw.cash)}!`, '#10b981');
  saveGame(true);
  closeModal();
  updateUI();
  renderHQ();
}

// OBJETIVO RÁPIDO SIEMPRE VISIBLE (MICRO-MECÁNICA DE RETENCIÓN #2)
function getQuickObjective() {
  const nextM = MISSIONS_DEF.find(m => !G.claimedMissions.includes(m.id));
  if (nextM) {
    const [cur, max] = nextM.prog();
    return {
      title: `${nextM.title}: ${nextM.desc} (${Math.min(cur, max)}/${max})`,
      pct: Math.min(100, (cur / max) * 100),
      ready: nextM.check(),
      btnTxt: `Reclamar ${formatMoney(new BigNum(nextM.cash, 0).mul(getPrestigeMult()))}`,
      action: () => claimMission(nextM.id)
    };
  }
  const pb = getPrestigeBreakdown();
  return {
    title: `Objetivo Era: Alcanza ${formatMoney(pb.thresh)} ganados`,
    pct: pb.ready ? 100 : Math.min(99, (G.totalEarnedRun.toNumber() / pb.thresh.toNumber()) * 100),
    ready: pb.ready,
    btnTxt: `Prestigiar (+${pb.total} PP)`,
    action: () => openPrestigeModal()
  };
}

// CÁLCULO DE PUNTOS DE PRESTIGIO (PP) POR ESTADÍSTICAS
function getPrestigeThreshold() {
  return new BigNum(150000, 0).mul(new BigNum(4, 0).pow(G.prestigeCount));
}
function getPrestigeBreakdown() {
  const thresh = getPrestigeThreshold();
  const ready = G.totalEarnedRun.gte(thresh);
  const logRatio = Math.max(0, G.totalEarnedRun.log10() - 4);
  const ppCash = ready ? Math.max(2, Math.floor(Math.pow(logRatio, 1.4) * 2.5)) : 0;
  const ppAuctions = ready ? (Math.floor(G.stats.auctionsWon / 2) + G.bestStreak) : 0;
  const ppSecrets = ready ? (G.stats.safesOpened * 3 + Math.floor(G.discoveredItems.length / 2)) : 0;
  const total = ppCash + ppAuctions + ppSecrets;
  return { ready, thresh, ppCash, ppAuctions, ppSecrets, total };
}

let lastMoneyPulse = 0;
function triggerMoneyPulse() {
  const now = performance.now(); if (now - lastMoneyPulse < 240) return; lastMoneyPulse = now;
  const b = document.getElementById('ui-money-box'); if (b) { b.classList.add('money-pop'); setTimeout(() => b.classList.remove('money-pop'), 240); }
}
function addMoney(bn, fromSale = true, pulse = true) {
  const amt = bn instanceof BigNum ? bn : new BigNum(bn, 0);
  G.money = G.money.add(amt);
  if (pulse && amt.gt(0)) triggerMoneyPulse();
  if (fromSale && amt.gt(0)) {
    G.totalEarnedRun = G.totalEarnedRun.add(amt); G.totalEarnedAll = G.totalEarnedAll.add(amt);
    if (!G.shopUnlocked) G.suspicion = Math.min(100, G.suspicion + 2.8);
    else G.reputation = Math.min(100, G.reputation + 0.6);
  }
  checkAuctionLevelUnlocks();
  if (G.story && G.story.chapter === 4 && !G.story.galaInviteCap5 && G.reputation >= 40) {
    G.story.galaInviteCap5 = true;
    showFloat(window.innerWidth / 2, 115, '🎟️ ¡Invitación VIP a la Gala desbloqueada!', '#facc15');
  }
}
function addXP(amt) {
  G.xp += amt; let req = Math.floor(100 * Math.pow(1.45, G.level - 1)), lvl = false;
  while (G.xp >= req) { G.xp -= req; G.level++; req = Math.floor(100 * Math.pow(1.45, G.level - 1)); lvl = true; }
  if (lvl) {
    AudioFX.play('levelup'); Haptics.win(); showFloat(window.innerWidth / 2, 100, `¡NIVEL ${G.level}!`, '#facc15'); spawnMoneyRain(40);
    checkAuctionLevelUnlocks();
    triggerDynamicTip(`lvl_${G.level}`, `¡NIVEL ${G.level}!`, `Subiste al <strong>Nivel ${G.level}</strong>.<br>Revisa el <strong>Árbol de Habilidades</strong> para hacerte más fuerte.`);
  }
}
function checkAuctionLevelUnlocks() {
  if (G.shopUnlocked && G.auctionLevel < 2) G.auctionLevel = 2;
  LOCATIONS.forEach(l => {
    if (l.isPort) { if (isPortUnlocked() && (l.reqAucLvl === 9 || G.totalEarnedRun.gte(l.reqEarned)) && G.auctionLevel < l.reqAucLvl) G.auctionLevel = l.reqAucLvl; }
    else if (l.reqAucLvl >= 3 && G.shopUnlocked && G.totalEarnedRun.gte(l.reqEarned) && G.auctionLevel < l.reqAucLvl) G.auctionLevel = l.reqAucLvl;
  });
}

/* ============================================================================
   5. TUTORIAL DE MARCOS ESTILO RPG (#marcos-rpg-overlay) + GUÍA VISUAL
   ============================================================================ */
let dynamicTip = null;
let activeDecision = null;
const MARCOS_STEPS = [
  { tag: 'PASO 1 / 4 • LLAVES Y CAPITAL', spotlight: '#btn-hq-go-auctions', btn: '¡TOMAR LLAVES! 🔑',
    text: '¡Despierta! Toma las <strong>llaves de mi vieja furgoneta</strong> y estos <strong>1.000€</strong>.<br>Don Vito exige saldar la deuda de <strong>3.500€</strong> del viejo. ¡Pulsa <strong>Ir a Subastas</strong>!',
    action: () => { switchTab('auctions'); G.tutorialStep = 1; renderMarcos(); } },
  { tag: 'PASO 2 / 4 • ELIGE LOTE', spotlight: '#locations-grid .location-card:first-child', btn: '¡ENTENDIDO! 👉',
    text: 'Entra en <strong>Trasteros de Barrio</strong> (45€–75€). <br>Cuidado: algunos objetos caros pueden ser <strong>falsificaciones</strong>.',
    action: () => { G.tutorialStep = 2; renderMarcos(); } },
  { tag: 'PASO 3 / 4 • INSPECCIÓN MANUAL', spotlight: '#canvas-wrap', btn: '¡A INVESTIGAR! 🔦',
    text: 'La puja <strong>NO empieza sola</strong>. Ilumina con la linterna mientras tengas batería y pulsa <strong>🔨 EMPEZAR SUBASTA</strong> cuando estés listo.',
    action: () => { G.tutorialStep = 3; renderMarcos(); } },
  { tag: 'PASO 4 / 4 • CONTRAGOLPE TÁCTICO', spotlight: '.bid-controls', btn: '¡A PUJAR! 🔨',
    text: 'Tienes <strong>5.5s por martillazo</strong>. Usa <strong>+50€ / +250€ / +1K€</strong> o <strong>PUJAR CIFRA</strong> para intimidar a los rivales débiles.',
    action: () => { G.tutorialStep = 4; renderMarcos(); maybeTriggerChapterDecision(0); } }
];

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
  if (currentTab === 'bazar') renderBazar();
  updateUI();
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
  if ((rpg && rpg.classList.contains('visible')) || document.getElementById('modal-backdrop').classList.contains('open')) {
    ptr.style.display = 'none'; return;
  }
  let target = null;
  if (currentTab === 'hq') {
    const shopCost = getShopBuyCost();
    if (!G.shopUnlocked && G.money.gte(shopCost)) target = document.getElementById('btn-hq-buy-shop');
    else target = document.getElementById('btn-hq-go-auctions');
  } else if (currentTab === 'auctions' && !AUC.active) {
    target = document.querySelector('#locations-grid .location-card:not(.locked) .btn');
  } else if (currentTab === 'shop' && G.shopUnlocked) {
    if (SHOP_UI.room === 'counter') target = document.getElementById('btn-shop-accept');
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
  const dismissEl = document.getElementById('btn-marcos-dismiss');
  const choicesEl = document.getElementById('rpg-choices-row');
  const nextEl = document.getElementById('btn-marcos-next');

  if (spNameEl) spNameEl.textContent = activeDecision ? activeDecision.speakerLabel : '🧢 MARCOS • TU HERMANO MAYOR';
  if (dismissEl) dismissEl.style.display = activeDecision ? 'none' : 'inline-flex';

  document.getElementById('marcos-step-tag').textContent = cur.tag;
  document.getElementById('marcos-text').innerHTML = cur.text;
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
    nextEl.textContent = cur.btn || '¡ENTENDIDO! 👉';
  }

  box.classList.add('visible');
  drawPortrait(document.getElementById('marcos-portrait'), performance.now() / 1000, activeDecision ? activeDecision.speakerId : 'marcos', G.equippedSkins.avatar);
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
  confCtx.imageSmoothingEnabled = false;
  for (let i = confettiParticles.length - 1; i >= 0; i--) {
    const p = confettiParticles[i]; p.life -= dt;
    if (p.life <= 0 || p.y > confCanvas.height + 40) { confettiParticles.splice(i, 1); continue; }
    p.vy += p.gravity * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    const rx = Math.round(p.x), ry = Math.round(p.y);
    if (p.kind === 'bill') {
      confCtx.fillStyle = '#000'; confCtx.fillRect(rx - 1, ry - 1, 16, 10);
      confCtx.fillStyle = '#10b981'; confCtx.fillRect(rx, ry, 14, 8);
      confCtx.fillStyle = '#a7f3d0'; confCtx.fillRect(rx + 4, ry + 2, 6, 4);
    } else {
      confCtx.fillStyle = '#000'; confCtx.fillRect(rx - 1, ry - 1, 10, 10);
      confCtx.fillStyle = '#facc15'; confCtx.fillRect(rx, ry, 8, 8);
      confCtx.fillStyle = '#fef08a'; confCtx.fillRect(rx + 2, ry + 2, 3, 3);
    }
  }
}

let currentTab = 'hq';
function switchTab(tab) {
  currentTab = tab; AudioFX.play('click'); Haptics.tap();
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.toggle('active', p.id === 'tab-' + tab));
  if (tab === 'skills') renderSkillTree();
  else if (tab === 'shop') renderShop();
  else if (tab === 'bazar') renderBazar();
  else if (tab === 'auctions') { if (!AUC.active) renderLocations(); else resizeCanvas(); }
  else if (tab === 'hq') renderHQ();
  setTimeout(() => { updateSpotlight(); updateGuidePointer(); }, 50);
}
function showFloat(x, y, text, color = '#facc15') {
  const el = document.createElement('div'); el.className = 'float-txt'; el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.color = color; el.textContent = text;
  document.getElementById('float-layer').appendChild(el); setTimeout(() => el.remove(), 1150);
}
function openModal(html) { document.getElementById('modal-box').innerHTML = html; document.getElementById('modal-backdrop').classList.add('open'); }
function closeModal() { document.getElementById('modal-backdrop').classList.remove('open'); }
document.getElementById('modal-backdrop').addEventListener('click', (e) => { if (e.target.id === 'modal-backdrop' && !LOCKPICK.active && !AdManager.simInterval) closeModal(); });

function openAlbumModal() {
  AudioFX.play('click'); Haptics.tap();
  const count = G.discoveredItems.length, total = ITEM_CATALOG.length;
  openModal(`<div><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><div><h2 style="margin:0;">📖 Álbum de Hallazgos</h2><div class="muted">+5% valor global por objeto descubierto.</div></div><span class="tag tag-relic">${count}/${total} (+${count * 5}%)</span></div>
    <div class="album-grid" style="margin-top:12px;">${ITEM_CATALOG.map(it => {
      const found = G.discoveredItems.includes(it.key), cat = CATEGORIES[it.cat];
      return `<div class="album-card ${found ? 'discovered' : 'undiscovered'}"><canvas class="album-thumb" data-key="${it.key}" width="64" height="54"></canvas><div style="font-size:13px;font-weight:700;">${found ? it.name : '???'}</div><div style="font-size:13px;color:${cat.color};">${found ? cat.name : 'Oculto'}</div></div>`;
    }).join('')}</div><button class="btn btn-gold btn-lg" style="width:100%;margin-top:12px;" onclick="closeModal()">Cerrar</button></div>`);
  document.querySelectorAll('.album-thumb').forEach(cv => drawItemIllustration(cv.getContext('2d'), cv.dataset.key, 32, 27, 26, 0, null, false));
}

function claimMission(id, e) {
  const m = MISSIONS_DEF.find(x => x.id === id); if (!m || G.claimedMissions.includes(id) || !m.check()) return;
  G.claimedMissions.push(id); const rew = new BigNum(m.cash, 0).mul(getPrestigeMult());
  addMoney(rew, true, true); addXP(m.xp); AudioFX.play('levelup'); Haptics.win(); spawnMoneyRain(40); triggerScreenShake();
  if (e && e.target) { const r = e.target.getBoundingClientRect(); showFloat(r.left + r.width / 2, r.top, `+${formatMoney(rew)}!`, '#10b981'); }
  renderHQ(); updateUI();
}

function renderHQ() {
  const era = getCurrentEra(); document.getElementById('hq-era-badge').textContent = era.name;
  const te = document.getElementById('hq-phase-title'), de = document.getElementById('hq-phase-desc'), shopCost = getShopBuyCost();
  if (isPortUnlocked()) { te.textContent = era.hqTitles[2]; de.textContent = 'Controlas una Casa de Empeños automatizada y pujas por Flotas y Yates de hasta 100 contenedores.'; }
  else if (G.shopUnlocked) { te.textContent = era.hqTitles[1]; de.textContent = 'Ya eres legal. Negocia con clientes impredecibles o automatiza tu local con empleados.'; }
  else { te.textContent = era.hqTitles[0]; de.textContent = `Empiezas con 1.000€. Explora trasteros 2.5D, busca Cajas Misteriosas y Jackpots, y ahorra ${formatMoney(shopCost)}.`; }

  document.getElementById('bailout-hq').classList.toggle('visible', needsBailout());
  document.querySelectorAll('.portes-val').forEach(el => { el.textContent = `+${formatMoney(getPortesReward())}`; });
  document.querySelectorAll('.portes-ad-val').forEach(el => { el.textContent = `+${formatMoney(getPortesReward().mul(3))}`; });

  const availM = MISSIONS_DEF.filter(m => !G.claimedMissions.includes(m.id)).slice(0, 3);
  document.getElementById('hq-missions-count').textContent = `${availM.length} activas`;
  document.getElementById('hq-missions-list').innerHTML = availM.length === 0 ? `<div class="muted" style="text-align:center;padding:12px;">🏆 ¡Contratos completados!</div>`
    : availM.map(m => {
        const done = m.check(), rew = new BigNum(m.cash, 0).mul(getPrestigeMult());
        return `<div class="mission-row ${done ? 'ready' : ''}"><div><div style="font-weight:700;font-size:15px;">${m.title}</div><div class="muted">${m.desc}</div></div>
          <button class="btn ${done ? 'btn-emerald' : 'btn-sm'}" ${done ? '' : 'disabled'} onclick="claimMission('${m.id}', event)">${done ? `Reclamar ${formatMoney(rew)}` : formatMoney(rew)}</button></div>`;
      }).join('');

  document.getElementById('hq-album-count').textContent = `${G.discoveredItems.length}/${ITEM_CATALOG.length}`;
  document.getElementById('hq-global-mult').textContent = 'Mult: x' + formatNum(getGlobalMult());
  document.getElementById('st-earned').textContent = formatMoney(G.totalEarnedRun);
  document.getElementById('st-auctions').textContent = `${G.stats.auctionsWon} / ${G.stats.auctionsPlayed}`;
  document.getElementById('st-streak').textContent = `${G.winStreak} / ${G.bestStreak}`;
  document.getElementById('st-album-bonus').textContent = `+${G.discoveredItems.length * 5}%`;
  document.getElementById('st-safes').textContent = G.stats.safesOpened;
  document.getElementById('st-pp').textContent = `${G.legacyPoints} PP`;

  const mBox = document.getElementById('hq-milestone-box');
  if (!G.shopUnlocked) {
    const pct = Math.min(100, (G.money.toNumber() / shopCost) * 100);
    mBox.innerHTML = `<div><strong>🏪 Comprar Casa de Empeños (${formatMoney(shopCost)})</strong></div><div class="muted">Abre Mostrador, Taller 3 estados, Tasación con Lupa y Empleados.</div><div class="progress-wrap"><div class="progress-fill ${pct >= 98 ? 'full-glow' : ''}" style="width:${pct}%;color:var(--gold);background:var(--gold);"></div></div><div style="display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:8px;flex-wrap:wrap;"><span>${formatMoney(G.money)} / ${formatMoney(shopCost)}</span><button class="btn btn-gold" id="btn-hq-buy-shop" ${G.money.gte(shopCost) ? '' : 'disabled'} onclick="buyShop()">Comprar Local</button></div>`;
  } else {
    const pb = getPrestigeBreakdown();
    const pct = pb.ready ? 100 : Math.min(99, (G.totalEarnedRun.toNumber() / pb.thresh.toNumber()) * 100);
    mBox.innerHTML = `<div><strong>⭐ Prestigio de Era (${formatMoney(pb.thresh)})</strong></div><div class="muted">Gana Puntos de Prestigio por tus estadísticas y mejora en la Tienda de Legado.</div><div class="progress-wrap"><div class="progress-fill ${pct >= 98 ? 'full-glow' : ''}" style="width:${pct}%;color:var(--purple);background:var(--purple);"></div></div><div style="display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:8px;flex-wrap:wrap;"><span>PP a ganar: <strong class="txt-purple">+${pb.total} PP</strong></span><button class="btn btn-purple" onclick="openPrestigeModal()">Ver Prestigio</button></div>`;
  }

  document.getElementById('hq-relics-grid').innerHTML = G.relics.map((r, i) => {
    if (!r) return `<div class="relic-slot"><div style="font-size:26px;opacity:0.35;">🏆</div><div class="muted">Vitrina #${i + 1}</div></div>`;
    return `<div class="relic-slot filled"><div style="font-size:30px;">${r.icon}</div><div style="font-weight:700;font-size:14px;">${r.name}</div><div class="tag tag-relic">${r.bonusText}</div><button class="btn btn-sm" onclick="removeRelic(${i})">Retirar</button></div>`;
  }).join('');

  const chIdx = Math.min(STORY_DATA.length - 1, G.story.chapter);
  const ch = STORY_DATA[chIdx];
  const allStoryDone = G.story.chapter >= STORY_DATA.length;
  const sk = document.getElementById('hq-story-kicker'), st = document.getElementById('hq-story-title'), sd = document.getElementById('hq-story-desc'), sb = document.getElementById('btn-story-action');
  if (sk && st && sd && sb) {
    if (allStoryDone) {
      const karma = getKarmaAlignment();
      sk.textContent = `HISTORIA COMPLETADA • FINAL ${karma.id === 'legal' ? 'LEGAL ⚖️' : 'CALLEJERO 🕶️'}`;
      st.textContent = '¡El Imperio UnderG es tuyo! (Modo Libre activo)';
      sd.textContent = `Has completado los ${STORY_DATA.length} capítulos con ${G.story.cluesFound.length}/6 pistas. ¡Sigue en Prestigio y Puertos!`;
      sb.textContent = '🕵️ Tablón de Pistas';
      sb.className = 'btn btn-sm btn-emerald';
    } else {
      const duelOk = ch.duelReady();
      sk.textContent = `MODO HISTORIA • CAP. ${ch.num} / ${STORY_DATA.length}`;
      st.textContent = ch.title;
      sd.textContent = ch.objectiveText();
      sb.textContent = duelOk ? `⚔️ Duelo: ${ch.bossShort || ch.bossName}` : '🕵️ Ver Tablón';
      sb.className = `btn btn-sm ${duelOk ? 'btn-gold' : 'btn-purple'}`;
    }
  }
  AdManager.syncVisibility();
}

function payDonVitoDebt(partial = null) {
  if (!G.story || G.story.debtPaid >= G.story.debtTotal) return;
  const rem = Math.max(0, G.story.debtTotal - G.story.debtPaid);
  const want = partial ? Math.min(rem, partial) : rem;
  if (want <= 0 || G.money.lt(want)) {
    AudioFX.play('error'); Haptics.fail();
    showFloat(window.innerWidth / 2, 120, `Necesitas ${formatMoney(want)}`, '#ef4444');
    return;
  }
  G.money = G.money.sub(want);
  G.story.debtPaid += want;
  AudioFX.play('cash'); Haptics.win(); spawnMoneyRain(32);
  showFloat(window.innerWidth / 2, 120, `💳 Abonados ${formatMoney(want)} a Don Vito`, '#10b981');
  if (G.story.debtPaid >= G.story.debtTotal) {
    showFloat(window.innerWidth / 2, 95, '⚔️ ¡Deuda saldada! Duelo vs Don Vito desbloqueado', '#facc15');
  }
  saveGame(true);
  renderHQ();
  updateUI();
  openStoryBoardModal();
}

function buyGalaInviteCap5() {
  if (!G.story || G.story.galaInviteCap5) return;
  const cost = 4500;
  if (G.reputation >= 40) {
    G.story.galaInviteCap5 = true;
    AudioFX.play('levelup'); Haptics.win();
    showFloat(window.innerWidth / 2, 120, '🎟️ ¡Invitación VIP obtenida por Reputación!', '#10b981');
    saveGame(true); openStoryBoardModal(); renderHQ(); updateUI();
    return;
  }
  if (G.money.lt(cost)) {
    AudioFX.play('error'); Haptics.fail();
    showFloat(window.innerWidth / 2, 120, `Necesitas ${formatMoney(cost)} (o 40% Rep)`, '#ef4444');
    return;
  }
  G.money = G.money.sub(cost);
  G.story.galaInviteCap5 = true;
  AudioFX.play('levelup'); Haptics.win(); spawnMoneyRain(35);
  showFloat(window.innerWidth / 2, 120, '🎟️ ¡Pase VIP de la Gala comprado!', '#facc15');
  saveGame(true); openStoryBoardModal(); renderHQ(); updateUI();
}

function buyEmpireNaveCap6() {
  if (!G.story || G.story.chapter < 5 || G.story.empireBoughtCap6) return;
  const cost = 50000;
  if (G.money.lt(cost)) {
    AudioFX.play('error'); Haptics.fail();
    showFloat(window.innerWidth / 2, 120, `Necesitas ${formatMoney(cost)}`, '#ef4444');
    return;
  }
  G.money = G.money.sub(cost);
  G.story.empireBoughtCap6 = true;
  G.story.chapter = 6;
  G.storyStep = 6;
  G.story.freeMode = true;
  if (!G.story.cluesFound.includes('clue_6')) G.story.cluesFound.push('clue_6');
  const endingId = G.story.karma >= 0 ? 'legal_empire' : 'street_king';
  G.story.endingId = endingId;
  const ch6 = STORY_DATA[5];
  addMoney(new BigNum(ch6.rewardCash, 0).mul(getPrestigeMult()), true, true);
  addXP(ch6.rewardXp);
  G.legacyPoints += 5;
  AudioFX.play('levelup'); Haptics.win(); spawnMoneyRain(140); triggerScreenShake();
  saveGame(true);
  renderHQ();
  updateUI();
  openStoryEndingModal(endingId);
}

function openStoryEndingModal(endingId) {
  const isLegal = endingId === 'legal_empire';
  openModal(`
    <div style="text-align:center;">
      <div style="font-size:48px;">${isLegal ? '⚖️🏛️' : '🕶️👑'}</div>
      <span class="tag ${isLegal ? 'tag-rare' : 'tag-fake'}">FINAL DESBLOQUEADO (${isLegal ? 'KARMA LEGAL' : 'KARMA CALLEJERO'})</span>
      <h2 style="margin:8px 0 6px;color:${isLegal ? 'var(--emerald)' : 'var(--gold)'};">
        ${isLegal ? 'El Imperio Certificado UnderG' : 'El Rey del Sindicato UnderG'}
      </h2>
      <p class="muted" style="line-height:1.55;">
        ${isLegal
          ? 'Limpiaste el nombre de tu padre con el Reloj Maestro sobre el estrado. La Gran Nave UnderG abre sus puertas como el Gremio de Tasadores más respetado del país.'
          : 'Con el Reloj Maestro en la muñeca y todo el puerto bajo tu control, la Gran Nave UnderG opera como el mercado clandestino más temido y lucrativo de la ciudad.'}
      </p>
      <div class="card" style="background:#111421;margin:10px 0;">
        <div class="stat-row"><span>💰 Premio Gran Nave</span><strong class="txt-emerald">+75.000 € &amp; +1.200 XP</strong></div>
        <div class="stat-row"><span>⭐ Bono de Legado</span><strong class="txt-purple">+5 PP Permanentes</strong></div>
        <div class="stat-row"><span>♾️ Modo Libre</span><strong class="txt-gold">Desbloqueado (Prestigio &amp; Puertos)</strong></div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn btn-purple flex-1" onclick="openStoryBoardModal()">🕵️ Ver Tablón Completo</button>
        <button class="btn btn-gold flex-1" onclick="closeModal()">🚀 Seguir en Modo Libre</button>
      </div>
    </div>
  `);
}

function launchCurrentBossDuel() {
  const chIdx = Math.min(STORY_DATA.length - 1, G.story.chapter);
  const ch = STORY_DATA[chIdx];
  if (!ch || !ch.duelReady()) return;
  closeModal();
  startBossDuel(chIdx);
}

function openStoryBoardModal() {
  AudioFX.play('click'); Haptics.tap();
  const chIdx = Math.min(STORY_DATA.length - 1, G.story.chapter);
  const ch = STORY_DATA[chIdx];
  const allDone = G.story.chapter >= STORY_DATA.length;
  const karma = getKarmaAlignment();
  const valBonus = Math.round((getKarmaValueMult() - 1) * 100);
  const bmDisc = Math.round(getKarmaBlackMarketDiscount() * 100);

  if (G.story.chapter === 4 && !G.story.galaInviteCap5 && G.reputation >= 40) {
    G.story.galaInviteCap5 = true;
  }

  let chapterActionsHtml = '';
  if (!allDone) {
    const decisionPending = ch.decision && (!G.story.decisionsMade || G.story.decisionsMade[ch.id] === undefined);
    const duelReady = ch.duelReady();
    const remDebt = Math.max(0, G.story.debtTotal - G.story.debtPaid);
    chapterActionsHtml = `
      <div class="card" style="background:#121524;border-color:var(--gold);">
        <div class="card-header">
          <span class="card-title">📌 Cap. ${ch.num}: ${ch.shortTitle}</span>
          <span class="tag ${duelReady ? 'tag-relic' : 'tag-epic'}">${duelReady ? '⚔️ JEFE LISTO' : 'EN CURSO'}</span>
        </div>
        <div class="muted">${ch.subtitle}</div>
        <div style="font-size:14px;font-weight:700;color:var(--gold);">🎯 ${ch.objectiveText()}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
          ${ch.id === 0 && remDebt > 0 ? `
            <button class="btn btn-emerald btn-sm" ${G.money.gte(Math.min(500, remDebt)) ? '' : 'disabled'} onclick="payDonVitoDebt(500)">💳 Abonar ${formatMoney(Math.min(500, remDebt))}</button>
            <button class="btn btn-gold btn-sm" ${G.money.gte(remDebt) ? '' : 'disabled'} onclick="payDonVitoDebt()">💰 Saldar Deuda (${formatMoney(remDebt)})</button>
          ` : ''}
          ${ch.id === 3 && !G.story.safeCrackedCap4 ? `
            <button class="btn btn-cyan flex-1" ${G.money.gte(900) ? '' : 'disabled'} onclick="closeModal(); startStoryNightDock()">🌙 Infiltrarse Muelles Nocturnos (900 €)</button>
          ` : ''}
          ${ch.id === 4 && !G.story.galaInviteCap5 ? `
            <button class="btn btn-purple flex-1" onclick="buyGalaInviteCap5()">🎟️ Conseguir Pase VIP Gala (${G.reputation >= 40 ? 'GRATIS por 40% Rep' : '4.500 €'})</button>
          ` : ''}
          ${ch.id === 5 && !G.story.empireBoughtCap6 ? `
            <button class="btn btn-gold flex-1" ${G.money.gte(50000) ? '' : 'disabled'} onclick="buyEmpireNaveCap6()">🏛️ Comprar Nave Principal UnderG (50.000 €)</button>
          ` : ''}
          ${decisionPending ? `
            <button class="btn btn-purple btn-sm" onclick="closeModal(); triggerStoryDecision(${ch.id})">⚖️ Evento Moral Cap. ${ch.num}</button>
          ` : ''}
        </div>
        ${duelReady ? `
          <button class="btn boss-duel-btn btn-lg" style="margin-top:4px;" onclick="launchCurrentBossDuel()">
            ⚔️ DUELO DE SUBASTA: ${ch.bossName.toUpperCase()} (${formatMoney(ch.duelCost)})
          </button>
        ` : ''}
      </div>
    `;
  } else {
    chapterActionsHtml = `
      <div class="card" style="background:#0f261e;border-color:var(--emerald);">
        <div class="card-title">🏆 Campaña UnderG Completada (${G.story.endingId === 'legal_empire' ? 'Final Legal ⚖️' : 'Final Callejero 🕶️'})</div>
        <div class="muted">Modo Libre activo: sigue subiendo Eras en Prestigio, Colección y Puertos.</div>
      </div>
    `;
  }

  openModal(`
    <div id="story-board-modal">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <div>
          <h2 style="margin:0;color:var(--gold);">🕵️ Tablón de Investigación UnderG</h2>
          <div class="muted">Reúne las 6 pistas del caso de tu padre, decide tu Karma y vence a cada Jefe 1v1.</div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <span class="tag tag-epic">${Math.min(G.story.chapter, STORY_DATA.length)} / ${STORY_DATA.length} Cap.</span>
          <button class="btn btn-sm" onclick="closeModal()" aria-label="Cerrar tablón">✕</button>
        </div>
      </div>

      <div class="karma-meter-card">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:700;gap:6px;flex-wrap:wrap;">
          <span style="color:#fca5a5;">🕶️ Callejero (-100)</span>
          <span class="txt-gold">${karma.icon} Karma: ${karma.k > 0 ? '+' + karma.k : karma.k} (${karma.label})</span>
          <span style="color:#6ee7b7;">⚖️ Legal (+100)</span>
        </div>
        <div class="karma-track"><div class="karma-marker" style="left:${karma.pct}%;"></div></div>
        <div class="muted" style="font-size:12px;">
          Efecto actual: ${valBonus > 0 ? `<strong class="txt-emerald">+${valBonus}% Valor en Tasación/Lotes (Legal)</strong>` : (bmDisc > 0 ? `<strong class="txt-coral">-${bmDisc}% Precio en Bazar/Skins (Callejero)</strong>` : 'Equilibrado (toma decisiones morales para activar bonos)')}
        </div>
      </div>

      ${chapterActionsHtml}

      <div class="corkboard-wrap">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="color:#fef3c7;font-family:var(--font-display);font-size:13px;">📌 PISTAS CLAVADAS (${G.story.cluesFound.length} / 6)</strong>
          <span class="tag tag-relic">${G.story.bossesDefeated.length} / 5 Jefes</span>
        </div>
        <div class="clues-cork-grid">
          ${STORY_DATA.map(s => {
            const unlocked = G.story.cluesFound.includes(s.clueId);
            return `<div class="clue-pin-card ${unlocked ? '' : 'locked-clue'}">
              <div class="cork-pin"></div>
              <div style="font-size:12px;font-weight:700;opacity:0.8;">PISTA #${s.num} • ${unlocked ? (s.bossShort || s.bossName) : 'CAP. ' + s.num}</div>
              <div style="font-weight:700;font-size:14px;">${unlocked ? s.clueTitle : '??? (Caso sellado)'}</div>
              <div style="font-size:12px;line-height:1.35;">${unlocked ? s.clueDesc : `Completa el Cap. ${s.num} para clavar esta prueba en el corcho.`}</div>
            </div>`;
          }).join('')}
        </div>
      </div>

      <div class="stack-sm">
        ${STORY_DATA.map(s => {
          const done = s.id < G.story.chapter, active = s.id === G.story.chapter;
          return `<div class="story-chapter-card ${done ? 'done-ch' : (active ? 'active-ch' : '')}">
            <div style="flex:1;min-width:190px;">
              <div style="font-weight:700;font-size:14px;">${done ? '✅' : (active ? '🔥' : '🔒')} ${s.title}</div>
              <div class="muted" style="font-size:12px;">Jefe: ${s.bossName} • ${s.bossRule}</div>
            </div>
            <span class="tag ${done ? 'tag-rare' : (active ? 'tag-relic' : 'tag-common')}">${done ? 'COMPLETADO' : (active ? 'ACTIVO' : 'BLOQUEADO')}</span>
          </div>`;
        }).join('')}
      </div>

      <button class="btn btn-gold btn-lg" style="width:100%;" onclick="closeModal()">Cerrar Tablón</button>
    </div>
  `);
}
const openStoryModal = openStoryBoardModal;

function buySkin(slot, skinId) {
  const list = SKINS_CATALOG[slot] || [];
  const sk = list.find(s => s.id === skinId); if (!sk || sk.cost < 0) return;
  if (G.ownedSkins[slot].includes(skinId)) { equipSkin(slot, skinId); return; }
  const finalCost = Math.round(sk.cost * (1 - getKarmaBlackMarketDiscount()));
  if (G.money.lt(finalCost)) { AudioFX.play('error'); Haptics.fail(); showFloat(window.innerWidth / 2, 130, `Necesitas ${formatMoney(finalCost)}`, '#ef4444'); return; }
  G.money = G.money.sub(finalCost);
  G.ownedSkins[slot].push(skinId);
  G.equippedSkins[slot] = skinId;
  AudioFX.play('levelup'); Haptics.win(); spawnMoneyRain(35);
  saveGame(true);
  renderBazar();
  updateUI();
}

function equipSkin(slot, skinId) {
  if (!G.ownedSkins[slot] || !G.ownedSkins[slot].includes(skinId)) return;
  G.equippedSkins[slot] = skinId;
  AudioFX.play('click'); Haptics.tap();
  saveGame(true);
  renderBazar();
  if (currentTab === 'shop') renderShop();
}

function joinPvpBeta() {
  if (G.pvpBetaOptIn) return;
  G.pvpBetaOptIn = true;
  if (!G.ownedSkins.avatar.includes('founder_pvp')) G.ownedSkins.avatar.push('founder_pvp');
  G.equippedSkins.avatar = 'founder_pvp';
  AudioFX.play('levelup'); Haptics.win(); spawnMoneyRain(70); triggerScreenShake();
  showFloat(window.innerWidth / 2, 120, '🏆 ¡Beta PvP + Skin Fundador Desbloqueada!', '#22d3ee');
  saveGame(true);
  renderBazar();
}

function buyEarlyAccess(locId) {
  const costPP = locId === 2 ? 2 : 4;
  if (G.earlyAccessPermits.includes(locId) || G.legacyPoints < costPP) { AudioFX.play('error'); Haptics.fail(); return; }
  G.legacyPoints -= costPP;
  G.earlyAccessPermits.push(locId);
  AudioFX.play('levelup'); Haptics.win();
  saveGame(true);
  renderBazar();
  updateUI();
}

function buyCapitalPack(packId) {
  const pk = BAZAR_PACKS.find(p => p.id === packId); if (!pk) return;
  if (G.legacyPoints < pk.costPP) { AudioFX.play('error'); Haptics.fail(); return; }
  G.legacyPoints -= pk.costPP;
  const reward = new BigNum(pk.cash, 0).mul(getPrestigeMult());
  addMoney(reward, false, true);
  AudioFX.play('cash'); Haptics.win(); spawnMoneyRain(36);
  saveGame(true);
  renderBazar();
  updateUI();
}

function renderBazar() {
  const wrap = document.getElementById('bazar-content');
  if (!wrap) return;
  const bmDisc = getKarmaBlackMarketDiscount();
  const renderSkinGroup = (slot, title) => `
    <div class="card">
      <div class="card-header"><div class="card-title">${title}</div><span class="tag tag-rare">${G.ownedSkins[slot].length}/${SKINS_CATALOG[slot].length}${bmDisc > 0 ? ` • -${Math.round(bmDisc * 100)}% Callejero` : ''}</span></div>
      <div class="grid-3">
        ${SKINS_CATALOG[slot].map(sk => {
          const owned = G.ownedSkins[slot].includes(sk.id);
          const eq = G.equippedSkins[slot] === sk.id;
          const finalCost = sk.cost > 0 ? Math.round(sk.cost * (1 - bmDisc)) : sk.cost;
          return `<div class="skin-card ${eq ? 'equipped' : ''} ${sk.pvpExclusive ? 'exclusive-pvp' : ''}">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-size:28px;">${sk.ico}</span>
                ${eq ? '<span class="tag tag-rare">EQUIPADA</span>' : (owned ? '<span class="tag tag-common">EN PROPIEDAD</span>' : (sk.pvpExclusive ? '<span class="tag tag-epic">EXCLUSIVA PVP</span>' : `<span class="tag tag-relic">${formatMoney(finalCost)}</span>`))}
              </div>
              <div style="font-weight:700;font-size:15px;margin-top:6px;">${sk.name}</div>
              <div class="muted" style="margin-top:4px;">${sk.desc}</div>
            </div>
            <div>
              ${eq ? '<button class="btn btn-emerald btn-sm" style="width:100%;" disabled>✅ Activa</button>'
                : (owned ? `<button class="btn btn-cyan btn-sm" style="width:100%;" onclick="equipSkin('${slot}','${sk.id}')">Equipar</button>`
                : (sk.pvpExclusive ? `<button class="btn btn-purple btn-sm" style="width:100%;" onclick="joinPvpBeta()">Desbloquear Gratis</button>`
                : `<button class="btn btn-gold btn-sm" style="width:100%;" ${G.money.gte(finalCost) ? '' : 'disabled'} onclick="buySkin('${slot}','${sk.id}')">Comprar (${formatMoney(finalCost)})</button>`))}
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>`;

  wrap.innerHTML = `
    <div class="stack-md">
      <div class="pvp-showcase-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <span class="tag tag-rare">PRÓXIMA TEMPORADA • MULTIJUGADOR EN VIVO</span>
            <h2 style="margin:6px 0 4px;">⚔️ Subastas Multijugador PvP (Beta)</h2>
            <p class="muted" style="margin:0;">Compite en salas de 4 jugadores reales en tiempo real con chat rápido, faroles y ranking ELO semanal.</p>
          </div>
          <button class="btn ${G.pvpBetaOptIn ? 'btn-emerald' : 'btn-gold'} btn-lg" id="btn-join-pvp-beta" ${G.pvpBetaOptIn ? 'disabled' : ''} onclick="joinPvpBeta()">
            ${G.pvpBetaOptIn ? '✅ Apuntado • Skin Fundador Activa' : '🔔 Apuntarme a la Beta Multijugador'}
          </button>
        </div>
        <div class="grid-2">
          <div class="stack-sm">
            <div style="font-weight:700;color:var(--cyan);">🏆 Top Ranking Pretemporada</div>
            ${PVP_BOT_RANKING.map(r => `<div class="pvp-board-row"><span><strong>#${r.rank}</strong> ${r.name}</span><span class="tag tag-common">${r.tier} • ${r.elo} ELO</span></div>`).join('')}
          </div>
          <div class="stack-sm">
            <div style="font-weight:700;color:var(--gold);">🎟️ Ventajas de Acceso Anticipado y Packs</div>
            <div class="pvp-board-row">
              <span>🔓 Permiso Nave Industrial (Nv 3)</span>
              ${G.earlyAccessPermits.includes(2) ? '<span class="tag tag-rare">ACTIVO</span>' : `<button class="btn btn-purple btn-sm" ${G.legacyPoints >= 2 ? '' : 'disabled'} onclick="buyEarlyAccess(2)">2 PP</button>`}
            </div>
            <div class="pvp-board-row">
              <span>🔓 Permiso Mansiones (Nv 4)</span>
              ${G.earlyAccessPermits.includes(3) ? '<span class="tag tag-rare">ACTIVO</span>' : `<button class="btn btn-purple btn-sm" ${G.legacyPoints >= 4 ? '' : 'disabled'} onclick="buyEarlyAccess(3)">4 PP</button>`}
            </div>
            ${BAZAR_PACKS.map(pk => `<div class="pvp-board-row">
              <span>${pk.ico} ${pk.title} (+${formatMoney(new BigNum(pk.cash, 0).mul(getPrestigeMult()))})</span>
              <button class="btn btn-gold btn-sm" ${G.legacyPoints >= pk.costPP ? '' : 'disabled'} onclick="buyCapitalPack('${pk.id}')">${pk.costPP} PP</button>
            </div>`).join('')}
          </div>
        </div>
      </div>

      ${renderSkinGroup('flashlight', '🔦 Skins de Linterna (Incluye Lámpara UV)')}
      ${renderSkinGroup('shop', '🏪 Temas Visuales de Casa de Empeños')}
      ${renderSkinGroup('avatar', '🧢 Skins de Marcos (Avatar RPG)')}
    </div>
  `;
}

function removeRelic(idx) {
  const rel = G.relics[idx]; if (!rel) return;
  if (G.inventory.length >= getShopCapacity()) { AudioFX.play('error'); Haptics.fail(); showFloat(window.innerWidth / 2, 120, 'Inventario lleno', '#ef4444'); return; }
  G.relics[idx] = null;
  const itemObj = { uid: Math.random().toString(36).slice(2), key: 'ingot', name: rel.name, icon: rel.icon, category: rel.cat, rarity: 'relic', relicData: rel, baseValue: new BigNum(20000, 0).mul(getGlobalMult()), damageState: 'clean', origDamage: 'clean', repairedMult: 1, appraisedSeals: 3, rented: false, client: null, waitTimer: 0.5 };
  itemObj.client = createShopClient(itemObj); G.inventory.push(itemObj);
  renderHQ(); updateUI();
}

/* ============================================================================
   7. SUBASTAS, CAJA FUERTE SIN TIEMPO (+ AD RETRY), DESTELLOS Y 35% MÁS GRANDES
   ============================================================================ */
let AUC = {
  active: false, loc: null, phase: 'inspect', inspectTimer: 0, inspectMax: 9, battery: 9, batteryMax: 9,
  items: [], pointer: { x: -500, y: -500, active: false }, scannerTimer: 0, sabotageTimer: 0, hypeUsed: false,
  rivals: [], currentBid: new BigNum(0, 0), bidStep: new BigNum(0, 0), leader: null,
  gavelTimer: 0, gavelMax: 5.5, playerFolded: false, isShip: false, containers: 1, botTick: 0,
  shutterPos: 0, shutterTarget: 0, lastCustomMin: '', sparks: [], lastGavelStage: -1, lastImpactTime: -10,
  event: null, hasSafe: false, safePos: { nx: 0.78, ny: 0.66 }, safeMult: 2, safeRetried: false, time: 0, estMidVal: new BigNum(300, 0), activeScanTarget: null,
  isBossDuel: false, bossChapter: -1, bossId: null, bossFlicker: false, isStoryNightDock: false
};

function renderLocations() {
  checkAuctionLevelUnlocks();
  const era = getCurrentEra();
  document.getElementById('auc-era-header').textContent = `Sala de Subastas • ${era.name}`;
  document.getElementById('auc-level-tag').textContent = `Nivel: ${G.auctionLevel} / 10`;
  document.getElementById('bailout-auc').classList.toggle('visible', needsBailout());
  document.querySelectorAll('.portes-val').forEach(el => { el.textContent = `+${formatMoney(getPortesReward())}`; });
  document.querySelectorAll('.portes-ad-val').forEach(el => { el.textContent = `+${formatMoney(getPortesReward().mul(3))}`; });

  document.getElementById('locations-grid').innerHTML = LOCATIONS.map(loc => {
    const locName = era.locNames[loc.id], locIcon = era.locIcons[loc.id];
    const hasPermit = G.earlyAccessPermits && G.earlyAccessPermits.includes(loc.id);
    const unlocked = hasPermit || (loc.isPort ? (isPortUnlocked() && (loc.reqAucLvl === 9 || G.totalEarnedRun.gte(loc.reqEarned))) : (G.auctionLevel >= loc.reqAucLvl));
    let baseMul = getGlobalMult(); if (loc.isPort) baseMul = baseMul.mul(getShipValueMult()).mul(getShipContainerCount()).mul(loc.fleetMult);
    const estStart = new BigNum((loc.startRange[0] + loc.startRange[1]) / 2, 0).mul(loc.isPort ? getShipValueMult().mul(Math.max(1, getShipContainerCount() * 0.6)).mul(loc.fleetMult) : 1).mul(getPrestigeMult());
    const estVal = new BigNum((loc.valRange[0] + loc.valRange[1]) / 2, 0).mul(baseMul), estProfit = BigNum.max(0, estVal.sub(estStart));
    let reqText = !unlocked ? (loc.reqAucLvl === 2 ? `Requiere Casa de Empeños (${formatMoney(getShopBuyCost())})` : (loc.isPort && !isPortUnlocked() ? 'Requiere 4 Empleados' : `Requiere ${formatMoney(loc.reqEarned)}`)) : '';
    return `<div class="location-card ${unlocked ? '' : 'locked'} ${loc.isPort ? 'port-card' : ''}">
      <div><div style="display:flex;justify-content:space-between;align-items:center;"><span style="font-size:32px;">${locIcon}</span><span class="tag ${loc.isPort ? 'tag-rare' : 'tag-common'}">${loc.isPort ? `${getShipContainerCount()} Cont.` : `Nivel ${loc.reqAucLvl}`}</span></div>
      <h3 style="margin:6px 0 4px;font-size:17px;">${locName}</h3><div class="muted" style="margin-bottom:8px;">${loc.desc}</div>
      <div class="stat-row"><span class="muted">🔨 Puja inicial</span><strong>${formatMoney(estStart)}</strong></div>
      <div class="stat-row"><span class="muted">💰 Lote medio</span><strong class="txt-emerald">+~${formatMoney(estProfit)}</strong></div></div>
      <div>${unlocked ? `<button class="btn ${loc.isPort ? 'btn-cyan' : 'btn-gold'}" style="width:100%;" onclick="startAuction(${loc.id})">${loc.isPort ? '🚢 Pujar Barco/Yate' : '🔦 Entrar'}</button>`
        : `<div class="muted" style="text-align:center;padding:10px;background:#0d101b;border:2px solid #000;border-radius:4px;">🔒 ${reqText}</div>`}</div></div>`;
  }).join('');
  AdManager.syncVisibility();
}

function generateWarehouseItems(loc, containersCount, ev) {
  const count = loc.itemsCount[0] + Math.floor(Math.random() * (loc.itemsCount[1] - loc.itemsCount[0] + 1));
  const items = [], scaleMult = getGlobalMult().mul(loc.isPort ? getShipValueMult().mul(loc.fleetMult) : 1).mul(ev ? ev.valMult : 1);
  const targetLotVal = loc.valRange[0] + Math.random() * (loc.valRange[1] - loc.valRange[0]);
  const rawItems = []; let weightSum = 0;

  const detBonus = getSkillLvl('det_jackpot') * 0.02;
  const hasJackpot = Math.random() < (0.035 + detBonus);
  const jackpotIdx = hasJackpot ? Math.floor(Math.random() * count) : -1;

  for (let i = 0; i < count; i++) {
    const entry = ITEM_CATALOG[Math.floor(Math.random() * ITEM_CATALOG.length)], cat = CATEGORIES[entry.cat];
    const cond = ITEM_CONDITIONS[Math.floor(Math.random() * ITEM_CONDITIONS.length)], r = Math.random();
    let rarity = 'common', rMult = 1; const isGR = ev && ev.id === 'goldrush';
    if ((r > 0.975 || (isGR && r > 0.90)) && G.shopUnlocked) { rarity = 'relic'; rMult = 2.8; }
    else if ((r > 0.88 || (isGR && r > 0.62)) && G.shopUnlocked) { rarity = 'epic'; rMult = 1.9; }
    else if (r > 0.70 || isGR) { rarity = 'rare'; rMult = 1.4; }
    const w = cat.mult * rMult * cond.mult * (0.7 + Math.random() * 0.65); weightSum += w; rawItems.push({ entry, cat, cond, rarity, w });
  }

  rawItems.forEach((rw, i) => {
    const isJackpot = i === jackpotIdx, isMystery = !isJackpot && Math.random() < 0.40;
    const shareVal = (rw.w / weightSum) * targetLotVal;
    let val = new BigNum(shareVal, 0).mul(scaleMult).mul(getCategoryMult(rw.cat.id));
    if (loc.isPort) val = val.mul(containersCount);
    if (isJackpot) {
      const avgLoc = (loc.valRange[0] + loc.valRange[1]) / 2;
      val = new BigNum(avgLoc * (25 + Math.random() * 15), 0).mul(scaleMult);
      if (loc.isPort) val = val.mul(containersCount);
      rw.rarity = G.shopUnlocked ? 'relic' : 'rare';
    }
    const isFake = !isJackpot && !isMystery && (rw.rarity !== 'common' || Math.random() < 0.22) && Math.random() < 0.24;
    const apparentValue = val.clone();
    if (isFake) {
      const fakeFloor = new BigNum(35 + Math.random() * 18, 0).mul(getPrestigeMult());
      val = BigNum.min(apparentValue.mul(0.14), BigNum.max(fakeFloor, apparentValue.mul(0.09))).floor();
    }
    const cols = Math.ceil(Math.sqrt(count)), col = i % cols, row = Math.floor(i / cols), totalRows = Math.ceil(count / cols);
    const nx = Math.min(0.80, Math.max(0.20, 0.22 + ((col + 0.5) / cols) * 0.56 + (Math.random() - 0.5) * 0.06));
    const ny = Math.min(0.71, Math.max(0.44, 0.44 + ((row + 0.5) / totalRows) * 0.25 + (Math.random() - 0.5) * 0.04));
    items.push({
      id: i, key: rw.entry.key, name: rw.entry.name, catId: rw.cat.id, cat: rw.cat, condition: rw.cond, rarity: rw.rarity,
      isMystery, isJackpot, isFake, fakeDetected: false, fakeRolled: false, storyFakeCounted: false, apparentValue,
      biasFactor: (Math.random() - 0.5) * 1.4,
      nx, ny, value: val, revealed: false, scanProgress: 0, scanned: false, hyped: 1,
      relicData: rw.rarity === 'relic' && !isFake ? RELIC_POOL[Math.floor(Math.random() * RELIC_POOL.length)] : null
    });
  });

  if (loc && loc.forcedFakes > 0) {
    let forced = 0;
    for (let i = 0; i < items.length && forced < loc.forcedFakes; i++) {
      const it = items[i];
      if (!it.isJackpot && !it.isMystery && !it.isFake) {
        it.isFake = true;
        it.relicData = null;
        it.apparentValue = it.value.clone();
        const fakeFloor = new BigNum(35 + Math.random() * 18, 0).mul(getPrestigeMult());
        it.value = BigNum.min(it.apparentValue.mul(0.14), BigNum.max(fakeFloor, it.apparentValue.mul(0.09))).floor();
        forced++;
      }
    }
  }
  return items;
}

function generateRandomRivals(loc, normalTotal, ev) {
  const used = new Set(), avatars = [...RIVAL_AVATARS].sort(() => Math.random() - 0.5), rivals = [];
  const bossIdx = Math.random() < (0.35 + loc.id * 0.05) ? Math.floor(Math.random() * 4) : -1;
  for (let i = 0; i < 4; i++) {
    let full = '';
    for (let t = 0; t < 12; t++) { const c = `${RIVAL_FIRST_NAMES[Math.floor(Math.random() * RIVAL_FIRST_NAMES.length)]} "${RIVAL_NICKNAMES[Math.floor(Math.random() * RIVAL_NICKNAMES.length)]}"`; if (!used.has(c)) { full = c; used.add(c); break; } }
    const pers = RIVAL_PERSONALITIES[Math.floor(Math.random() * RIVAL_PERSONALITIES.length)];
    const isBoss = i === bossIdx;
    let budget = loc.id === 0 ? new BigNum(Math.max(135, Math.min(340, (140 + Math.random() * 190) * (pers.mult / 0.9))), 0).mul(getGlobalMult()) : normalTotal.mul(pers.mult * (0.68 + Math.random() * 0.42));
    if (isBoss) budget = budget.mul(1.45);
    if (ev && ev.id === 'vip' && i === 0) budget = budget.mul(2.0);
    rivals.push({ idx: i, name: full, avatar: avatars[i], personality: pers, budget, out: false, lastMsg: isBoss ? '👑 Jefe en sala' : 'Mirando...', isVip: (ev && ev.id === 'vip' && i === 0), isBoss, bidAnim: 0 });
  }
  return rivals;
}

function startAuction(locId) {
  const loc = LOCATIONS[locId], era = getCurrentEra(), locName = era.locNames[loc.id], containers = loc.isPort ? getShipContainerCount() : 1;
  const rawStart = loc.startRange[0] + Math.random() * (loc.startRange[1] - loc.startRange[0]);
  const startBidBase = new BigNum(rawStart, 0).mul(loc.isPort ? getShipValueMult().mul(Math.max(1, containers * 0.6)).mul(loc.fleetMult) : 1).mul(getPrestigeMult()).floor();
  const bidStepBase = new BigNum(loc.bidStep, 0).mul(loc.isPort ? getShipValueMult().mul(Math.max(1, containers * 0.6)).mul(loc.fleetMult) : 1).mul(getPrestigeMult()).floor();
  if (G.money.lt(startBidBase)) { AudioFX.play('error'); Haptics.fail(); showFloat(window.innerWidth / 2, 120, `Necesitas ${formatMoney(startBidBase)}`, '#ef4444'); return; }

  AudioFX.play('click'); Haptics.tap(); G.stats.auctionsPlayed++; MusicManager.play('auction', false);
  const ev = Math.random() < 0.45 ? ROOM_EVENTS[Math.floor(Math.random() * ROOM_EVENTS.length)] : null;
  const hasSafe = Math.random() < (0.30 + getSkillLvl('det_jackpot') * 0.08);

  AUC.active = true; AUC.loc = loc; AUC.isShip = loc.isPort; AUC.containers = containers;
  AUC.isBossDuel = false; AUC.bossChapter = -1; AUC.bossId = null; AUC.bossFlicker = false; AUC.isStoryNightDock = false;
  AUC.phase = 'inspect';
  AUC.batteryMax = 9 + getSkillLvl('insp_time') + getSkillLvl('battery_pack') * 2.5 + getLegacyLvl('leg_light') * 1.5;
  AUC.battery = AUC.batteryMax;
  AUC.inspectMax = AUC.batteryMax; AUC.inspectTimer = AUC.batteryMax;
  AUC.event = ev; AUC.hasSafe = hasSafe; AUC.safePos = { nx: 0.78, ny: 0.66 }; AUC.safeMult = 2 + Math.floor(Math.random() * 3); AUC.safeRetried = false;
  AUC.items = generateWarehouseItems(loc, containers, ev);
  AUC.pointer = { x: -500, y: -500, active: false }; AUC.scannerTimer = 0; AUC.sabotageTimer = 0; AUC.hypeUsed = false;
  AUC.currentBid = startBidBase; AUC.bidStep = BigNum.max(5, bidStepBase); AUC.leader = null;
  AUC.gavelTimer = 0; AUC.gavelMax = (ev && ev.id === 'police') ? 2.75 : 5.5; AUC.playerFolded = false; AUC.botTick = 0.65;
  AUC.shutterPos = 0; AUC.shutterTarget = 0; AUC.lastCustomMin = ''; AUC.sparks = []; AUC.lastGavelStage = -1; AUC.lastImpactTime = -10; AUC.activeScanTarget = null;
  AUC.estMidVal = new BigNum((loc.valRange[0] + loc.valRange[1]) / 2, 0).mul(getGlobalMult().mul(loc.isPort ? getShipValueMult().mul(containers).mul(loc.fleetMult) : 1));
  let normalTotal = new BigNum(0, 0); AUC.items.forEach(it => { if (!it.isJackpot) normalTotal = normalTotal.add(it.value); });
  if (normalTotal.lte(0)) normalTotal = AUC.estMidVal.clone();
  AUC.rivals = generateRandomRivals(loc, normalTotal, ev);

  document.getElementById('auction-selector').style.display = 'none';
  const arenaEl = document.getElementById('auction-arena');
  arenaEl.classList.add('active'); arenaEl.classList.remove('boss-arena-active');
  document.getElementById('arena-bidding-ui').style.display = 'flex';
  document.getElementById('arena-result-ui').style.display = 'none';
  document.getElementById('arena-loc-name').textContent = loc.isPort ? `${locName} (${containers} Cont.)` : `${locName} #${100 + Math.floor(Math.random() * 899)}`;
  document.getElementById('arena-loc-sub').textContent = (hasSafe ? '🔒 ¡CAJA FUERTE! • ' : '') + `${AUC.items.length} bultos`;

  const evBanner = document.getElementById('arena-event-banner');
  if (ev) { evBanner.classList.add('active'); evBanner.innerHTML = `<span>${ev.icon} <strong>${ev.name}:</strong> ${ev.desc}</span>`; AudioFX.play('spark'); }
  else evBanner.classList.remove('active');

  const gb = document.getElementById('inspect-giant-banner');
  gb.classList.remove('bidding-mode');
  gb.innerHTML = `🔦 INSPECCIONA CON LA LINTERNA Y PULSA "🔨 EMPEZAR SUBASTA" (<span id="hud-detected-count">0 / ${AUC.items.length}</span>)`;
  const bRow = document.getElementById('inspect-battery-row');
  if (bRow) bRow.style.display = 'flex';
  document.getElementById('canvas-hand-hint').classList.add('visible');

  setAuctioneerSpeech('¡Inspeccionen a su ritmo! Tú decides cuándo empezar.', false);
  if ((G.tutorialStep === 1 || G.tutorialStep === 2) && !G.tutorialDismissed) { G.tutorialStep = 2; renderMarcos(); }
  requestAnimationFrame(() => { resizeCanvas(); renderArenaStatic(); renderNotesStrip(); updateArenaDynamicUI(); updateSpotlight(); });
}

function startBossDuel(chIdx) {
  const ch = STORY_DATA[chIdx];
  if (!ch || !ch.bossId || !ch.duelReady()) {
    AudioFX.play('error'); Haptics.fail();
    showFloat(window.innerWidth / 2, 120, 'Aún no cumples los requisitos del Duelo', '#ef4444');
    return;
  }
  const duelCost = new BigNum(ch.duelCost, 0).mul(getPrestigeMult()).floor();
  if (G.money.lt(duelCost)) {
    AudioFX.play('error'); Haptics.fail();
    showFloat(window.innerWidth / 2, 120, `Necesitas ${formatMoney(duelCost)} para retar a ${ch.bossName}`, '#ef4444');
    return;
  }

  if (currentTab !== 'auctions') switchTab('auctions');
  AudioFX.play('gavel'); Haptics.bid(); G.stats.auctionsPlayed++; MusicManager.play('auction', true);

  const baseLoc = LOCATIONS[ch.locId] || LOCATIONS[0];
  const storyLoc = {
    ...baseLoc,
    isPort: false,
    fleetMult: 1,
    valRange: [Math.round(ch.duelBudget * 1.25), Math.round(ch.duelBudget * 1.85)],
    startRange: [ch.duelCost, ch.duelCost],
    bidStep: ch.duelStep,
    itemsCount: [5, 7],
    forcedFakes: ch.duelFakes || 0
  };
  const bossBudget = new BigNum(ch.duelBudget, 0).mul(getPrestigeMult()).floor();
  const bossStep = new BigNum(ch.duelStep, 0).mul(getPrestigeMult()).floor();

  AUC.active = true; AUC.loc = storyLoc; AUC.isShip = false; AUC.containers = 1;
  AUC.isBossDuel = true; AUC.bossChapter = chIdx; AUC.bossId = ch.bossId;
  AUC.bossFlicker = Boolean(ch.duelFlicker); AUC.isStoryNightDock = false;
  AUC.phase = 'inspect';
  AUC.batteryMax = 10 + getSkillLvl('insp_time') + getSkillLvl('battery_pack') * 2.5 + getLegacyLvl('leg_light') * 1.5;
  AUC.battery = AUC.batteryMax; AUC.inspectMax = AUC.batteryMax; AUC.inspectTimer = AUC.batteryMax;
  AUC.event = null;
  AUC.hasSafe = ch.bossId === 'roldan';
  AUC.safePos = { nx: 0.78, ny: 0.66 }; AUC.safeMult = 3; AUC.safeRetried = false;
  AUC.items = generateWarehouseItems(storyLoc, 1, null);
  AUC.pointer = { x: -500, y: -500, active: false }; AUC.scannerTimer = 0; AUC.sabotageTimer = 0; AUC.hypeUsed = false;
  AUC.currentBid = duelCost; AUC.bidStep = BigNum.max(10, bossStep); AUC.leader = null;
  AUC.gavelTimer = 0; AUC.gavelMax = ch.duelGavelMax || 4.0; AUC.playerFolded = false; AUC.botTick = 0.65;
  AUC.shutterPos = 0; AUC.shutterTarget = 0; AUC.lastCustomMin = ''; AUC.sparks = []; AUC.lastGavelStage = -1; AUC.lastImpactTime = -10; AUC.activeScanTarget = null;
  AUC.estMidVal = new BigNum((storyLoc.valRange[0] + storyLoc.valRange[1]) / 2, 0).mul(getGlobalMult());

  AUC.rivals = [{
    idx: 0,
    name: ch.bossName,
    avatar: '👑',
    bossId: ch.bossId,
    personality: { id: 'aggressive', label: ch.bossTitle, mult: 1.15, aggro: 0.85, color: '#facc15' },
    budget: bossBudget,
    out: false,
    lastMsg: ch.bossRule,
    isVip: ch.bossId === 'condesa',
    isBoss: true,
    bidAnim: 0
  }];

  document.getElementById('auction-selector').style.display = 'none';
  const arenaEl = document.getElementById('auction-arena');
  arenaEl.classList.add('active', 'boss-arena-active');
  document.getElementById('arena-bidding-ui').style.display = 'flex';
  document.getElementById('arena-result-ui').style.display = 'none';
  document.getElementById('arena-loc-name').textContent = `⚔️ DUELO 1v1: ${ch.bossName}`;
  document.getElementById('arena-loc-sub').textContent = `Cap. ${ch.num} • ${AUC.items.length} bultos`;

  const evBanner = document.getElementById('arena-event-banner');
  evBanner.classList.add('active');
  evBanner.innerHTML = `<span>⚔️ <strong>REGLA DEL JEFE:</strong> ${ch.bossRule}</span>`;

  const gb = document.getElementById('inspect-giant-banner');
  gb.classList.remove('bidding-mode');
  gb.innerHTML = `⚔️ DUELO 1v1 VS ${ch.bossName.toUpperCase()} — INSPECCIONA Y PULSA "🔨 EMPEZAR SUBASTA" (<span id="hud-detected-count">0 / ${AUC.items.length}</span>)`;
  const bRow = document.getElementById('inspect-battery-row');
  if (bRow) bRow.style.display = 'flex';
  document.getElementById('canvas-hand-hint').classList.add('visible');

  setAuctioneerSpeech(`¡Duelo 1v1 contra ${ch.bossName}! Sin piedad.`, true);
  requestAnimationFrame(() => { resizeCanvas(); renderArenaStatic(); renderNotesStrip(); updateArenaDynamicUI(); updateSpotlight(); });
}

function startStoryNightDock() {
  if (!G.story || G.story.chapter !== 3) return;
  const entry = new BigNum(900, 0).mul(getPrestigeMult()).floor();
  if (G.money.lt(entry)) {
    AudioFX.play('error'); Haptics.fail();
    showFloat(window.innerWidth / 2, 120, `Necesitas ${formatMoney(entry)}`, '#ef4444');
    return;
  }
  if (currentTab !== 'auctions') switchTab('auctions');
  AudioFX.play('click'); Haptics.tap(); G.stats.auctionsPlayed++; MusicManager.play('auction', true);

  const dockLoc = {
    ...LOCATIONS[8],
    isPort: false,
    fleetMult: 1,
    valRange: [4200, 9500],
    startRange: [900, 1200],
    bidStep: 220,
    itemsCount: [6, 8],
    forcedFakes: 1
  };
  AUC.active = true; AUC.loc = dockLoc; AUC.isShip = false; AUC.containers = 1;
  AUC.isBossDuel = false; AUC.bossChapter = -1; AUC.bossId = null;
  AUC.bossFlicker = true; AUC.isStoryNightDock = true;
  AUC.phase = 'inspect';
  AUC.batteryMax = 10 + getSkillLvl('insp_time') + getSkillLvl('battery_pack') * 2.5 + getLegacyLvl('leg_light') * 1.5;
  AUC.battery = AUC.batteryMax; AUC.inspectMax = AUC.batteryMax; AUC.inspectTimer = AUC.batteryMax;
  AUC.event = null; AUC.hasSafe = true; AUC.safePos = { nx: 0.78, ny: 0.66 }; AUC.safeMult = 3; AUC.safeRetried = false;
  AUC.items = generateWarehouseItems(dockLoc, 1, null);
  AUC.pointer = { x: -500, y: -500, active: false }; AUC.scannerTimer = 0; AUC.sabotageTimer = 0; AUC.hypeUsed = false;
  AUC.currentBid = entry; AUC.bidStep = new BigNum(220, 0).mul(getPrestigeMult()).floor(); AUC.leader = null;
  AUC.gavelTimer = 0; AUC.gavelMax = 4.5; AUC.playerFolded = false; AUC.botTick = 0.7;
  AUC.shutterPos = 0; AUC.shutterTarget = 0; AUC.lastCustomMin = ''; AUC.sparks = []; AUC.lastGavelStage = -1; AUC.lastImpactTime = -10; AUC.activeScanTarget = null;
  AUC.estMidVal = new BigNum(6800, 0).mul(getGlobalMult());
  let normalTotal = new BigNum(0, 0); AUC.items.forEach(it => { if (!it.isJackpot) normalTotal = normalTotal.add(it.value); });
  AUC.rivals = generateRandomRivals(dockLoc, normalTotal, null);

  document.getElementById('auction-selector').style.display = 'none';
  const arenaEl = document.getElementById('auction-arena');
  arenaEl.classList.add('active'); arenaEl.classList.remove('boss-arena-active');
  document.getElementById('arena-bidding-ui').style.display = 'flex';
  document.getElementById('arena-result-ui').style.display = 'none';
  document.getElementById('arena-loc-name').textContent = '🌙 Muelles Nocturnos (Infiltración Cap. 4)';
  document.getElementById('arena-loc-sub').textContent = `🔒 ¡CAJA FUERTE GARANTIZADA! • ${AUC.items.length} bultos`;

  const evBanner = document.getElementById('arena-event-banner');
  evBanner.classList.add('active');
  evBanner.innerHTML = '<span>🌙 <strong>OPERACIÓN MUELLES FANTASMA:</strong> Gana el lote y abre la Caja Fuerte para desbloquear al Capitán Roldán.</span>';

  const gb = document.getElementById('inspect-giant-banner');
  gb.classList.remove('bidding-mode');
  gb.innerHTML = `🌙 MUELLES NOCTURNOS — INSPECCIONA Y PULSA "🔨 EMPEZAR SUBASTA" (<span id="hud-detected-count">0 / ${AUC.items.length}</span>)`;
  const bRow = document.getElementById('inspect-battery-row');
  if (bRow) bRow.style.display = 'flex';
  document.getElementById('canvas-hand-hint').classList.add('visible');

  setAuctioneerSpeech('¡Contenedor clandestino abierto! Ojo a la Caja Fuerte.', true);
  requestAnimationFrame(() => { resizeCanvas(); renderArenaStatic(); renderNotesStrip(); updateArenaDynamicUI(); updateSpotlight(); });
}

function skipInspection() { if (AUC.active && AUC.phase === 'inspect') beginBiddingPhase(); }
function beginBiddingPhase() {
  AUC.phase = 'bid'; AUC.inspectTimer = 0; AUC.shutterTarget = 1; AUC.gavelTimer = 0; AUC.lastGavelStage = -1;
  AUC.rivals.forEach(r => { if (!r.out) r.lastMsg = 'Listo'; });
  AudioFX.play('shutter'); setAuctioneerSpeech('¡Persiana cerrada! ¿Quién abre la puja?', true);
  document.getElementById('canvas-hand-hint').classList.remove('visible');
  const bRow = document.getElementById('inspect-battery-row');
  if (bRow) bRow.style.display = 'none';
  const gb = document.getElementById('inspect-giant-banner');
  gb.classList.add('bidding-mode');
  gb.textContent = AUC.isBossDuel ? '⚔️ ¡DUELO 1v1 EN MARCHA! DERROTA AL JEFE' : '🔨 ¡PERSIANA CERRADA! REVISA TU LIBRETA Y PUJA';
  if ((G.tutorialStep === 2 || G.tutorialStep === 3) && !G.tutorialDismissed) { G.tutorialStep = 3; renderMarcos(); }
  renderArenaStatic(); updateArenaDynamicUI(); updateSpotlight();
}
function abandonAuction() {
  if (AUC.phase === 'bid' && AUC.leader === 'player') { showFloat(window.innerWidth / 2, 120, '¡Vas ganando! Espera al martillo.', '#ef4444'); return; }
  AUC.active = false; AUC.isBossDuel = false; AUC.bossId = null; AUC.isStoryNightDock = false;
  MusicManager.play('lobby');
  const arenaEl = document.getElementById('auction-arena');
  arenaEl.classList.remove('active', 'boss-arena-active');
  document.getElementById('auction-selector').style.display = 'block'; renderLocations(); updateSpotlight(); renderMarcos();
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
  const r = wrap.getBoundingClientRect();
  if (r.width > 0 && r.height > 0) {
    canvasLogicalW = Math.round(r.width); canvasLogicalH = Math.round(r.height);
    canvas.width = canvasLogicalW; canvas.height = canvasLogicalH;
    darkCanvas.width = canvasLogicalW; darkCanvas.height = canvasLogicalH;
    setPixelMode(ctx); setPixelMode(darkCtx);
  }
}
if (window.ResizeObserver) new ResizeObserver(() => { if (AUC.active) resizeCanvas(); }).observe(document.getElementById('canvas-wrap'));
window.addEventListener('resize', () => { if (AUC.active) resizeCanvas(); updateSpotlight(); updateGuidePointer(); });

function getFlashlightRadius() {
  const fl = getFlashlightStyle(G.equippedSkins.flashlight);
  return 78 * fl.radiusMult * (1 + getSkillLvl('insp_light') * 0.18 + getLegacyLvl('leg_light') * 0.20);
}
function getAntiFakeRate() {
  const table = [0, 0.35, 0.55, 0.75, 0.90, 0.96];
  return table[Math.min(5, getSkillLvl('anti_fake'))];
}
function trackCap3FakeProgress(it = null) {
  if (!G.story || G.story.chapter !== 2) return;
  if (it) {
    if (it.storyFakeCounted) return;
    it.storyFakeCounted = true;
  }
  G.story.fakesDiscardedCap3 = Math.min(3, (G.story.fakesDiscardedCap3 || 0) + 1);
  showFloat(window.innerWidth / 2, 118, `🕵️ Prueba Cap. 3: ${G.story.fakesDiscardedCap3}/3 réplicas`, '#a855f7');
  if (G.story.fakesDiscardedCap3 >= 3) {
    AudioFX.play('levelup');
    showFloat(window.innerWidth / 2, 92, '⚔️ ¡Pruebas listas! Reta a Sonia "La Lupa" 1v1', '#facc15');
  }
}

function evaluateFakeReveal(it) {
  if (!it.isFake || it.fakeDetected) return;
  const fl = getFlashlightStyle(G.equippedSkins.flashlight);
  const rate = Math.max(getAntiFakeRate(), fl.uvReveal ? 0.80 : 0);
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
    }
  }
}
function spawnItemSparks(nx, ny, color, count = 16) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * 6.28, sp = 40 + Math.random() * 110;
    AUC.sparks.push({ x: nx * canvasLogicalW, y: ny * canvasLogicalH, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, color, size: 5, life: 0.55 + Math.random() * 0.35 });
  }
}
function updatePointer(cx, cy) {
  if (!AUC.active || AUC.phase !== 'inspect' || isTutorialPaused() || AUC.battery <= 0) return;
  const r = canvas.getBoundingClientRect(); if (r.width <= 0) return;
  document.getElementById('canvas-hand-hint').classList.remove('visible');
  const pxPos = cx - r.left, pyPos = cy - r.top;
  AUC.pointer.x = pxPos; AUC.pointer.y = pyPos; AUC.pointer.active = true;
  const rad = getFlashlightRadius(); let newlyRevealed = false;
  AUC.items.forEach(it => {
    if (Math.hypot(it.nx * r.width - pxPos, it.ny * r.height - pyPos) <= rad * 0.94 && !it.revealed) {
      it.revealed = true; newlyRevealed = true;
      evaluateFakeReveal(it);
      if (it.isJackpot) { spawnItemSparks(it.nx, it.ny, '#facc15', 32); AudioFX.play('spark'); Haptics.win(); }
      else if (!it.isMystery && it.rarity !== 'common') {
        const sc = it.rarity === 'relic' ? '#facc15' : (it.rarity === 'epic' ? '#a855f7' : '#38bdf8');
        spawnItemSparks(it.nx, it.ny, sc, 18); AudioFX.play('spark'); Haptics.tap();
      } else AudioFX.play('click');
    }
  });
  if (newlyRevealed) renderNotesStrip();
}
canvas.addEventListener('pointerdown', e => updatePointer(e.clientX, e.clientY));
canvas.addEventListener('pointermove', e => updatePointer(e.clientX, e.clientY));
canvas.addEventListener('pointerleave', () => { AUC.pointer.active = false; AUC.activeScanTarget = null; });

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
  return { text: `~${formatNum(lo)} - ${formatNum(hi)}€`, color: '#fde047' };
}

function drawWarehouseCanvas() {
  if (!AUC.active || canvasLogicalW === 0) return;
  const W = canvasLogicalW, H = canvasLogicalH;
  ctx.clearRect(0, 0, W, H);
  drawLocationBackground(ctx, W, H, AUC.loc.id, AUC.time, G.prestigeCount % ERAS.length);
  const hasDetector = getSkillLvl('det_jackpot') > 0;
  if (AUC.hasSafe) drawSafeIllustration(ctx, AUC.safePos.nx * W, AUC.safePos.ny * H, 0.95, AUC.time, hasDetector);

  const hasCatLabels = getSkillLvl('cat_labels') > 0, xray = getSkillLvl('insp_xray'), isResult = AUC.phase === 'result';
  const flStyle = getFlashlightStyle(G.equippedSkins.flashlight);

  [...AUC.items].sort((a, b) => a.ny - b.ny).forEach(it => {
    const x = it.nx * W, y = it.ny * H;
    const depthScale = 0.82 + ((it.ny - 0.42) / 0.35) * 0.44;
    const objSize = 51 * depthScale;
    const glow = (it.revealed || isResult) ? (it.fakeDetected ? '#ef4444' : (it.isJackpot || it.hyped > 1 ? '#facc15' : (it.isMystery && !isResult ? '#d97706' : it.cat.color))) : null;

    if (it.isMystery && !isResult) {
      drawMysteryBoxPx(ctx, x, y, objSize, AUC.time, glow);
      if (it.revealed || AUC.scannerTimer > 0) { ctx.textAlign = 'center'; ctx.font = 'bold 13px Silkscreen, Courier New, monospace'; ctx.fillStyle = '#fde68a'; ctx.fillText('CAJA ?', x, y + 36 * depthScale); }
      return;
    }

    drawItemIllustration(ctx, it.key, x, y, objSize, AUC.time, glow, true);
    if (it.isJackpot && (it.revealed || isResult || AUC.scannerTimer > 0 || hasDetector)) drawJackpotGlintPx(ctx, x, y, objSize, AUC.time);
    if (it.isFake && (isResult || it.fakeDetected) && (it.revealed || isResult || AUC.scannerTimer > 0)) drawFakeCluePx(ctx, x, y, objSize, AUC.time);

    if (isResult) {
      ctx.font = 'bold 13px Silkscreen, Courier New, monospace';
      const vt = (it.isFake ? 'RÉPLICA: ' : '') + formatMoney(it.value);
      const nt = (it.isJackpot ? '★ ' : (it.isFake ? '⚠️ ' : '')) + it.name;
      const bw = Math.max(ctx.measureText(nt).width, ctx.measureText(vt).width) + 14;
      px(ctx, x - bw / 2, y - 66 * depthScale, bw, 36, '#090c14');
      ctx.strokeStyle = it.isFake ? '#ef4444' : (it.isJackpot || it.hyped > 1 ? '#facc15' : it.cat.color); ctx.lineWidth = 2;
      ctx.strokeRect(Math.round(x - bw / 2), Math.round(y - 66 * depthScale), Math.round(bw), 36);
      ctx.textAlign = 'center'; ctx.fillStyle = it.isFake ? '#fecaca' : (it.isJackpot ? '#facc15' : '#f1f5f9'); ctx.fillText(nt, x, y - 66 * depthScale + 14);
      ctx.fillStyle = it.isFake ? '#f87171' : '#10b981'; ctx.fillText(vt, x, y - 66 * depthScale + 30);
    } else if (it.revealed || AUC.scannerTimer > 0) {
      ctx.textAlign = 'center';
      if (hasCatLabels) { ctx.font = 'bold 13px Silkscreen, Courier New, monospace'; ctx.fillStyle = it.cat.color; ctx.fillText(it.cat.name, x, y + 38 * depthScale); }
      let topLine = '', topColor = '#facc15';
      if (it.fakeDetected) {
        const ratePct = Math.round(Math.max(getAntiFakeRate(), flStyle.uvReveal ? 0.80 : 0) * 100);
        topLine = `⚠️ ¿Réplica? ${ratePct}%`; topColor = '#f87171';
      } else if (it.hyped > 1) {
        topLine = `HYPE x${formatNum(it.hyped)}`;
      } else {
        const pr = formatPriceRangeTag(it);
        if (pr) { topLine = pr.text; topColor = pr.color; }
        else if (xray === 1) { topLine = it.rarity.toUpperCase(); topColor = it.rarity === 'relic' ? '#facc15' : (it.rarity === 'epic' ? '#d8b4fe' : '#cbd5e1'); }
      }

      if (topLine) { ctx.font = 'bold 13px Silkscreen, Courier New, monospace'; ctx.fillStyle = topColor; ctx.fillText(topLine, x, y - 38 * depthScale); }
      if (it.scanned) { ctx.font = 'bold 13px Silkscreen, Courier New, monospace'; ctx.fillStyle = it.condition.color; ctx.fillText(`${it.condition.icon} ${it.condition.label}`, x, y - (topLine ? 54 : 38) * depthScale); }
    }
  });

  if (AUC.phase === 'inspect' && AUC.scannerTimer <= 0) {
    const hasFlicker = (AUC.event && AUC.event.id === 'blackout') || AUC.bossFlicker;
    const flicker = (hasFlicker && Math.sin(AUC.time * 18) > 0.70) ? 0.58 : 1;
    darkCtx.clearRect(0, 0, W, H); darkCtx.globalCompositeOperation = 'source-over';
    darkCtx.fillStyle = 'rgba(5,7,13,0.93)'; darkCtx.fillRect(0, 0, W, H);
    darkCtx.globalCompositeOperation = 'destination-out';
    darkCtx.fillStyle = 'rgba(0,0,0,0.8)'; darkCtx.fillRect(0, H * 0.76, W, H * 0.24);
    if (AUC.pointer.active && AUC.battery > 0) {
      const r = getFlashlightRadius() * flicker;
      const g = darkCtx.createRadialGradient(AUC.pointer.x, AUC.pointer.y, r * 0.3, AUC.pointer.x, AUC.pointer.y, r);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.75, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      darkCtx.fillStyle = g; darkCtx.beginPath(); darkCtx.arc(AUC.pointer.x, AUC.pointer.y, r, 0, 6.28); darkCtx.fill();
    }
    ctx.drawImage(darkCanvas, 0, 0, W, H);

    AUC.items.forEach(it => {
      if (!it.revealed) drawHiddenGlintPx(ctx, it.nx * W, it.ny * H, AUC.time, it.id);
    });

    if (AUC.pointer.active && AUC.battery > 0) {
      const r = getFlashlightRadius() * flicker;
      ctx.fillStyle = flStyle.tint; ctx.beginPath(); ctx.arc(AUC.pointer.x, AUC.pointer.y, r * 0.94, 0, 6.28); ctx.fill();
      ctx.strokeStyle = flStyle.ring; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(AUC.pointer.x, AUC.pointer.y, r * 0.94, 0, 6.28); ctx.stroke();
      if (AUC.activeScanTarget && !AUC.activeScanTarget.scanned && !AUC.activeScanTarget.isMystery) {
        const pct = Math.min(1, AUC.activeScanTarget.scanProgress / 0.8);
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(AUC.activeScanTarget.nx * W, AUC.activeScanTarget.ny * H, 36, -1.57, -1.57 + pct * 6.28); ctx.stroke();
      }
    }
  } else if (AUC.scannerTimer > 0) { ctx.fillStyle = 'rgba(56,189,248,0.14)'; ctx.fillRect(0, 0, W, H); }

  AUC.sparks.forEach(s => { px(ctx, s.x, s.y, s.size, s.size, s.color); });

  if (AUC.shutterPos > 0.005) {
    const eased = 1 - Math.pow(1 - AUC.shutterPos, 3), shH = Math.round(H * 0.79 * eased);
    px(ctx, 0, 0, W, shH, '#2e3447');
    for (let y = 8; y < shH - 12; y += 16) px(ctx, 0, y, W, 3, '#191d2b');
    if (shH > 16) { px(ctx, 0, shH - 12, W, 12, '#000'); for (let x = 0; x < W; x += 32) px(ctx, x, shH - 9, 16, 4, '#facc15'); }
    if (AUC.shutterPos > 0.85) { ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 15px Silkscreen, Courier New, monospace'; ctx.textAlign = 'center'; ctx.fillText('🔒 PERSIANA CERRADA — PUJA EN CURSO', W / 2, shH / 2); }
  }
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
    t.revealed = true; const m = 2 + getSkillLvl('act_hype') * 1.1; t.hyped = m; t.value = t.value.mul(m); AUC.hypeUsed = true;
    G.activeCooldowns.hype = 24 * cdM; spawnItemSparks(t.nx, t.ny, '#facc15', 24); AudioFX.play('levelup');
    showFloat(window.innerWidth / 2, 160, `HYPE x${m.toFixed(1)}!`, '#facc15'); renderNotesStrip();
  } else if (id === 'sabotage') {
    if (AUC.phase !== 'bid') { showFloat(window.innerWidth / 2, 160, 'Úsalo en Puja', '#38bdf8'); return; }
    AUC.sabotageTimer = 3.0 + getSkillLvl('act_snitch') * 0.5; G.activeCooldowns.sabotage = 22 * cdM; AudioFX.play('bid');
  } else if (id === 'scanner') {
    AUC.scannerTimer = 2.5; AUC.items.forEach(it => { it.revealed = true; if (!it.isMystery) it.scanned = true; });
    G.activeCooldowns.scanner = 18 * cdM; AudioFX.play('spark'); renderNotesStrip();
  }
  renderArenaStatic(); updateArenaDynamicUI();
}

function getMinNextBid() { return AUC.leader === null ? AUC.currentBid : AUC.currentBid.add(AUC.bidStep); }
function placePlayerBidAmount(amountBN) {
  if (!AUC.active || AUC.phase !== 'bid' || AUC.playerFolded || AUC.leader === 'player' || isTutorialPaused()) return;
  const minB = getMinNextBid();
  if (amountBN.lt(minB)) { AudioFX.play('error'); Haptics.fail(); showFloat(window.innerWidth / 2, 220, `Mín: ${formatMoney(minB)}`, '#ef4444'); return; }
  if (G.money.lt(amountBN)) { AudioFX.play('error'); Haptics.fail(); showFloat(window.innerWidth / 2, 220, 'Saldo insuficiente', '#ef4444'); return; }
  const prevBid = AUC.currentBid.clone();
  AUC.currentBid = amountBN.floor(); AUC.leader = 'player'; AUC.gavelTimer = 0; AUC.lastGavelStage = -1;
  AudioFX.play('bid'); Haptics.bid(); setAuctioneerSpeech(`¡Oferta ${formatMoney(AUC.currentBid)}!`, true);

  const jumpRatioToStep = AUC.currentBid.sub(prevBid).div(BigNum.max(1, AUC.bidStep)).toNumber();
  let intimidated = 0;
  const weaknessMap = { rookie: 0.62, cautious: 0.48, bluffer: 0.36, collector: 0.16, aggressive: 0.08 };
  AUC.rivals.forEach(r => {
    if (r.out) return;
    if (AUC.currentBid.gte(r.budget)) { r.out = true; r.lastMsg = '¡Paso!'; return; }
    if (!r.isBoss && jumpRatioToStep >= 2.2) {
      const base = weaknessMap[r.personality.id] ?? 0.25;
      const chance = Math.min(0.88, base + Math.min(0.28, (jumpRatioToStep - 2.2) * 0.05));
      if (Math.random() < chance) { r.out = true; r.lastMsg = '😰 ¡Intimidado!'; intimidated++; }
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
  const minB = getMinNextBid(), cl = BigNum.min(G.money.floor(), BigNum.max(minB, bn.floor()));
  document.getElementById('custom-bid-input').value = formatNum(cl);
  document.getElementById('custom-bid-preview').textContent = formatMoney(cl);
}
function setQuickCustomBid(mode) {
  if (!AUC.active) return; const m = getMinNextBid(); let v = m;
  if (mode === 'step2') v = m.add(AUC.bidStep.mul(2)); else if (mode === 'step5') v = m.add(AUC.bidStep.mul(5));
  else if (mode === 'pct10') v = G.money.mul(0.10); else if (mode === 'pct25') v = G.money.mul(0.25); else if (mode === 'allin') v = G.money;
  setCustomBidValue(v); AudioFX.play('click'); Haptics.tap();
}
function syncCustomBidFromRange() {
  const pct = parseFloat(document.getElementById('custom-bid-range').value) / 100, minB = getMinNextBid(), maxB = BigNum.max(minB, G.money.floor());
  let v;
  if (maxB.lte(minB) || pct <= 0) v = minB; else if (pct >= 0.995) v = maxB;
  else {
    const ml = Math.max(0, minB.log10()), xl = Math.max(ml, maxB.log10());
    if (xl - ml > 1.2) { const tl = ml + (xl - ml) * pct, e = Math.floor(tl); v = new BigNum(Math.pow(10, tl - e), e); }
    else v = minB.add(maxB.sub(minB).mul(pct));
  }
  setCustomBidValue(v);
}
function syncCustomBidFromInput() { document.getElementById('custom-bid-preview').textContent = formatMoney(parseBigNum(document.getElementById('custom-bid-input').value)); }
function playerFold() { if (!AUC.active || AUC.phase !== 'bid' || isTutorialPaused()) return; AUC.playerFolded = true; AudioFX.play('error'); Haptics.tap(); finishAuction(false); }

function stepAuction(dt) {
  if (!AUC.active) return;
  AUC.time += dt;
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
        ft.scanProgress += dt;
        if (ft.scanProgress >= 0.8) { ft.scanned = true; evaluateFakeReveal(ft); spawnItemSparks(ft.nx, ft.ny, ft.condition.color, 18); AudioFX.play('spark'); Haptics.tap(); showFloat(window.innerWidth * 0.65, 130, `${ft.condition.icon} ${ft.condition.label}!`, ft.condition.color); renderNotesStrip(); }
      }
      AUC.battery = Math.max(0, AUC.battery - dt);
    } else if (AUC.battery > 0) {
      AUC.battery = Math.max(0, AUC.battery - dt * 0.25);
    }

    const batPct = Math.round((AUC.battery / Math.max(1, AUC.batteryMax)) * 100);
    const bBar = document.getElementById('inspect-battery-bar'), bVal = document.getElementById('inspect-battery-val');
    if (bBar) { bBar.style.width = batPct + '%'; bBar.style.background = batPct < 25 ? 'var(--coral)' : ''; }
    if (bVal) bVal.textContent = batPct + '%';

    const p = document.getElementById('arena-phase-pill');
    if (AUC.battery <= 0) {
      p.className = 'phase-pill phase-paused';
      p.textContent = '🔋 SIN BATERÍA • PULSA EMPEZAR';
      const gb = document.getElementById('inspect-giant-banner');
      if (gb && !gb.classList.contains('bidding-mode')) {
        gb.textContent = '🔋 BATERÍA AGOTADA — PULSA "🔨 EMPEZAR SUBASTA" PARA INICIAR LA PUJA';
      }
    } else {
      p.className = 'phase-pill phase-inspect';
      p.textContent = `INSPECCIÓN • 🔋 ${batPct}%`;
      const detEl = document.getElementById('hud-detected-count');
      if (detEl) detEl.textContent = `${AUC.items.filter(i => i.revealed).length} / ${AUC.items.length}`;
    }
  } else if (AUC.phase === 'bid') {
    const p = document.getElementById('arena-phase-pill'); p.className = 'phase-pill phase-bid';
    p.textContent = AUC.sabotageTimer > 0 ? `SABOTAJE: ${AUC.sabotageTimer.toFixed(1)}s` : 'PUJA EN VIVO';
    if (AUC.sabotageTimer <= 0) {
      AUC.botTick -= dt;
      if (AUC.botTick <= 0) {
        AUC.botTick = 0.75 + Math.random() * 0.85;
        const np = getMinNextBid(), act = AUC.rivals.filter(r => !r.out && AUC.leader !== r.idx);
        act.forEach(r => { if (np.gt(r.budget)) { r.out = true; r.lastMsg = '¡Paso!'; } });
        const will = act.filter(r => !r.out && np.lte(r.budget));
        if (will.length > 0 && (AUC.leader === null || AUC.leader === 'player' || Math.random() < 0.42)) {
          const b = will[Math.floor(Math.random() * will.length)];
          if (Math.random() < b.personality.aggro || AUC.leader === null || AUC.leader === 'player') {
            AUC.currentBid = np; AUC.leader = b.idx; AUC.gavelTimer = 0; AUC.lastGavelStage = -1;
            b.lastMsg = `¡Voy con ${formatMoney(np)}!`; b.bidAnim = AUC.time; AudioFX.play('rival');
            setAuctioneerSpeech(`¡${b.name.split(' ')[0]} sube a ${formatMoney(np)}!`, true); renderArenaStatic(); updateArenaDynamicUI();
          }
        }
      }
    }
    if (AUC.leader !== null) {
      AUC.gavelTimer += dt; const ratio = Math.min(1, AUC.gavelTimer / AUC.gavelMax);
      document.getElementById('arena-gavel-bar').style.width = (ratio * 100) + '%';
      document.getElementById('arena-gavel-label').textContent = `Martillo en ${Math.max(0, AUC.gavelMax - AUC.gavelTimer).toFixed(1)}s`;
      if (ratio >= 0.85 && AUC.lastGavelStage < 3) { AUC.lastGavelStage = 3; AUC.lastImpactTime = AUC.time; setAuctioneerSpeech('¡A las tres...! ¡Última décima!', true); }
      else if (ratio >= 0.65 && ratio < 0.85 && AUC.lastGavelStage < 2) { AUC.lastGavelStage = 2; AUC.lastImpactTime = AUC.time; setAuctioneerSpeech('¡A las dos... última oportunidad!', true); }
      else if (ratio >= 0.35 && ratio < 0.65 && AUC.lastGavelStage < 1) { AUC.lastGavelStage = 1; AUC.lastImpactTime = AUC.time; setAuctioneerSpeech('¡A la una...!', true); }
      if (AUC.gavelTimer >= AUC.gavelMax) finishAuction(AUC.leader === 'player');
    } else { document.getElementById('arena-gavel-bar').style.width = '0%'; document.getElementById('arena-gavel-label').textContent = 'Esperando primera puja...'; }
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
    if (G.story && G.story.chapter === 3 && !G.story.safeCrackedCap4) {
      G.story.safeCrackedCap4 = true;
      showFloat(window.innerWidth / 2, 95, '⚔️ ¡Caja Fuerte abierta! Duelo vs Capitán Roldán desbloqueado', '#22d3ee');
    }
    showFloat(window.innerWidth / 2, 130, `🔓 ¡CAJA FUERTE ABIERTA! x${LOCKPICK.safeMult}!`, '#facc15');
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
    setPixelMode(c); c.clearRect(0, 0, 210, 210);
    c.fillStyle = '#080a11'; c.beginPath(); c.arc(cx, cy, r + 14, 0, 6.28); c.fill();
    c.strokeStyle = '#334155'; c.lineWidth = 14; c.beginPath(); c.arc(cx, cy, r, 0, 6.28); c.stroke();
    c.strokeStyle = '#10b981'; c.lineWidth = 16; c.beginPath(); c.arc(cx, cy, r, (LOCKPICK.targetStart - 90) * 0.01745, (LOCKPICK.targetStart + LOCKPICK.targetWidth - 90) * 0.01745); c.stroke();
    const nr = (LOCKPICK.angle - 90) * 0.01745; c.strokeStyle = '#facc15'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(nr) * (r + 10), cy + Math.sin(nr) * (r + 10)); c.stroke();
    c.fillStyle = '#facc15'; c.fillRect(cx - 5, cy - 5, 10, 10);
  }
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'F9') { e.preventDefault(); toggleAdminMode(); return; }
  if (LOCKPICK.active && e.code === 'Space') { e.preventDefault(); tryLockpickHit(); return; }
  if (AUC.active && !isTutorialPaused() && document.activeElement.tagName !== 'INPUT') {
    if (e.code === 'Space' && AUC.phase === 'bid') { e.preventDefault(); playerBidMin(); }
    else if ((e.key === 's' || e.key === 'S') && AUC.phase === 'inspect') { e.preventDefault(); skipInspection(); }
  }
});

function finishAuction(playerWon) {
  AUC.phase = 'result'; AUC.shutterTarget = 0; AUC.lastImpactTime = AUC.time;
  AudioFX.play('gavel'); Haptics.gavel(); setTimeout(() => AudioFX.play('shutter'), 120);
  setAuctioneerSpeech(playerWon ? '¡VENDIDO! ¡Martillazo para ti!' : '¡VENDIDO a la sala!', true);
  const panel = document.getElementById('arena-controls-panel'); panel.classList.remove('gavel-shake'); void panel.offsetWidth; panel.classList.add('gavel-shake');

  if (!AUC.isBossDuel && G.story && G.story.chapter === 0 && G.story.debtPaid < G.story.debtTotal) {
    G.story.cap1AuctionsUsed = (G.story.cap1AuctionsUsed || 0) + 1;
    if (G.story.cap1AuctionsUsed >= G.story.cap1Deadline && !G.story.cap1Extended) {
      G.story.cap1Extended = true;
      G.story.debtTotal += 500;
      G.story.cap1Deadline += 4;
      showFloat(window.innerWidth / 2, 105, '⚠️ ¡Plazo cumplido! Don Vito suma +500€ de recargo', '#ef4444');
    }
  }

  if (!playerWon) {
    G.winStreak = 0; let totalEst = new BigNum(0, 0), bd = '';
    AUC.items.forEach(it => { totalEst = totalEst.add(it.value); bd += `<div class="stat-row"><span>${it.isMystery ? '📦' : it.cat.icon} ${it.name} ${it.isJackpot ? '⭐' : ''}</span><strong style="color:var(--gold)">${formatMoney(it.value)}</strong></div>`; });
    showAuctionResultPanel(false, totalEst, bd, 0, false, 1); return;
  }

  triggerScreenShake(); Haptics.win();
  G.money = G.money.gte(AUC.currentBid) ? G.money.sub(AUC.currentBid) : new BigNum(0, 0);
  G.stats.auctionsWon++; if (AUC.isShip) G.stats.shipsWon++; G.winStreak++; if (G.winStreak > G.bestStreak) G.bestStreak = G.winStreak;
  let newD = 0; AUC.items.forEach(it => { if (!G.discoveredItems.includes(it.key)) { G.discoveredItems.push(it.key); newD++; } });
  if (newD > 0) showFloat(window.innerWidth / 2, 95, `📖 +${newD} en el Álbum (+${newD * 5}%!)`, '#38bdf8');

  if (AUC.isBossDuel) {
    const ch = STORY_DATA[AUC.bossChapter];
    if (ch) {
      if (ch.bossId && !G.story.bossesDefeated.includes(ch.bossId)) G.story.bossesDefeated.push(ch.bossId);
      if (ch.clueId && !G.story.cluesFound.includes(ch.clueId)) G.story.cluesFound.push(ch.clueId);
      if (G.story.chapter <= AUC.bossChapter) {
        G.story.chapter = Math.min(STORY_DATA.length, AUC.bossChapter + 1);
        G.storyStep = G.story.chapter;
      }
      addMoney(new BigNum(ch.rewardCash, 0).mul(getPrestigeMult()), true, true);
      addXP(ch.rewardXp);
      if (ch.bossId === 'condesa') {
        const masterWatch = { id: 'rel_master_watch', name: 'Reloj Maestro del Padre', icon: '⌚', cat: 'luxury', bonusText: '+30% Valor Global', type: 'global', val: 0.30 };
        const emptySlot = G.relics.findIndex(r => r === null);
        if (emptySlot !== -1) G.relics[emptySlot] = masterWatch;
        else G.inventory.push({ uid: Math.random().toString(36).slice(2), key: 'watch', name: masterWatch.name, icon: '⌚', category: 'luxury', rarity: 'relic', relicData: masterWatch, baseValue: new BigNum(45000, 0).mul(getGlobalMult()), apparentValue: new BigNum(45000, 0).mul(getGlobalMult()), isFake: false, fakeExposed: false, storyFakeCounted: false, damageState: 'clean', origDamage: 'clean', repairedMult: 1, appraisedSeals: 3, rented: false, client: null, waitTimer: 0.4 });
        showFloat(window.innerWidth / 2, 85, '⌚ ¡RELOJ MAESTRO DEL PADRE RECUPERADO!', '#facc15');
      }
    }
  }

  if (AUC.hasSafe) startSafeMinigame(AUC.safeMult, (ok) => resolveWonPayout(ok ? AUC.safeMult : 1));
  else resolveWonPayout(1);
}

function rollDamageState() {
  if (!G.zones.repair.built) return 'clean';
  const r = Math.random();
  if (r < 0.30) return 'dirty'; if (r < 0.62) return 'worn'; if (r < 0.86) return 'broken'; return 'clean';
}

function createShopClient(item, forceArchId = null) {
  const names = ['Marta', 'Lucas', 'Sofía', 'Andrés', 'Carmen', 'Diego'];
  const arch = forceArchId ? (CLIENT_ARCHETYPES.find(a => a.id === forceArchId) || CLIENT_ARCHETYPES[3]) : CLIENT_ARCHETYPES[Math.floor(Math.random() * CLIENT_ARCHETYPES.length)];
  const val = getItemCurrentValue(item);
  const initPct = arch.initMin + Math.random() * (arch.initMax - arch.initMin);
  const ceilPct = arch.ceilMin + Math.random() * (arch.ceilMax - arch.ceilMin);
  const offer = val.mul(initPct).floor(), maxPay = BigNum.max(offer.mul(1.08), val.mul(ceilPct)).floor();
  const patBonus = 1 + getSkillLvl('neg_patience') * 0.12 + getLegacyLvl('leg_talk') * 0.15;
  const pat = Math.round((arch.patMin + Math.random() * (arch.patMax - arch.patMin)) * patBonus);
  return { name: names[Math.floor(Math.random() * names.length)], archetypeId: arch.id, archetypeLabel: arch.label, acceptMod: arch.acceptMod, patMult: arch.patMult, bigJumpPenalty: arch.bigJumpPenalty, offer, maxPay, patience: pat, maxPatience: pat, dialogue: arch.openLine(formatMoney(offer), item.name) };
}

function resolveWonPayout(safeMult) {
  const streakMult = getStreakMult(), isVip = AUC.event && AUC.event.id === 'vip';
  let totalEst = new BigNum(0, 0), instantCash = new BigNum(0, 0), sentToShop = 0, bd = '', hadJackpot = false;
  const shopCap = getShopCapacity();

  AUC.items.forEach(it => {
    it.value = it.value.mul(safeMult).mul(streakMult); totalEst = totalEst.add(it.value);
    if (it.isJackpot) hadJackpot = true;
    const isStar = G.shopUnlocked && (it.rarity !== 'common' || it.isJackpot || it.isFake || (G.vipOrder && it.key === G.vipOrder.itemKey));
    if (isStar && G.inventory.length < shopCap) {
      const dmgState = rollDamageState();
      const itemObj = {
        uid: Math.random().toString(36).slice(2), key: it.key,
        name: it.relicData ? it.relicData.name : it.name,
        icon: it.relicData ? it.relicData.icon : it.cat.icon,
        category: it.catId, rarity: it.rarity, relicData: it.relicData,
        baseValue: it.value.clone(), apparentValue: it.apparentValue ? it.apparentValue.clone() : it.value.clone(),
        isFake: Boolean(it.isFake), fakeExposed: Boolean(it.fakeDetected), storyFakeCounted: Boolean(it.storyFakeCounted),
        damageState: dmgState, origDamage: dmgState, repairedMult: 1,
        appraisedSeals: G.zones.appraise.built ? 0 : 3, rented: false, client: null, waitTimer: 0.4
      };
      itemObj.client = createShopClient(itemObj); G.inventory.push(itemObj);
      sentToShop++; bd += `<div class="stat-row"><span>${it.isMystery ? '📦' : it.cat.icon} ${it.name} ${it.isFake ? '⚠️RÉPLICA' : (it.isJackpot ? '💎JACKPOT' : '')}</span><strong style="color:var(--cyan)">→ Tienda (${formatMoney(it.value)})</strong></div>`;
    } else {
      const sv = isStar ? it.value.mul(0.95) : it.value; instantCash = instantCash.add(sv);
      bd += `<div class="stat-row"><span>${it.isMystery ? '📦' : it.cat.icon} ${it.name} ${it.isFake ? '⚠️RÉPLICA' : (it.isJackpot ? '💎JACKPOT' : '')}</span><strong style="color:${it.isFake ? 'var(--coral)' : 'var(--emerald)'}">+${formatMoney(sv)}</strong></div>`;
    }
  });

  if (hadJackpot) { showFloat(window.innerWidth / 2, 130, '💎 ¡¡¡JACKPOT ENCONTRADO!!!', '#facc15'); spawnMoneyRain(130); triggerScreenShake(); }
  if (isVip) {
    const rel = RELIC_POOL[Math.floor(Math.random() * RELIC_POOL.length)], es = G.relics.findIndex(r => r === null);
    if (es !== -1) { G.relics[es] = rel; showFloat(window.innerWidth / 2, 150, `🎩 ¡Reliquia VIP: ${rel.name}!`, '#facc15'); }
    else if (G.shopUnlocked && G.inventory.length < shopCap) {
      const itemObj = { uid: Math.random().toString(36).slice(2), key: 'ingot', name: rel.name, icon: rel.icon, category: rel.cat, rarity: 'relic', relicData: rel, baseValue: new BigNum(20000, 0).mul(getGlobalMult()), damageState: 'clean', origDamage: 'clean', repairedMult: 1, appraisedSeals: 3, rented: false, client: null, waitTimer: 0.4 };
      itemObj.client = createShopClient(itemObj); G.inventory.push(itemObj);
    }
    G.reputation = Math.min(100, G.reputation + 15);
  }
  if (instantCash.gt(0)) addMoney(instantCash, true, true);
  addXP(Math.round((28 + AUC.loc.reqAucLvl * 20 + (AUC.isShip ? 120 : 0)) * (isVip ? 1.5 : 1)));
  if (totalEst.gte(AUC.currentBid)) spawnMoneyRain(AUC.isShip || AUC.isBossDuel ? 90 : 55);
  showAuctionResultPanel(true, totalEst, bd, sentToShop, safeMult > 1, safeMult);
}

function showAuctionResultPanel(won, totalEst, bd, sentToShop, safeBonus, safeMult) {
  const profit = totalEst.sub(AUC.currentBid), pos = profit.gte(0); AudioFX.play(won && pos ? 'cash' : 'error');
  const chBoss = AUC.isBossDuel ? STORY_DATA[AUC.bossChapter] : null;
  const actionBtns = AUC.isBossDuel
    ? (won
        ? `<button class="btn btn-gold" style="flex:1;" onclick="abandonAuction(); openStoryBoardModal();">🕵️ Tablón (Pista Clavada)</button><button class="btn" style="flex:1;" onclick="abandonAuction()">Salas</button>`
        : `<button class="btn btn-gold" style="flex:1;" onclick="startBossDuel(${AUC.bossChapter})">⚔️ Revancha 1v1</button><button class="btn" style="flex:1;" onclick="abandonAuction()">Salas</button>`)
    : (AUC.isStoryNightDock
        ? `<button class="btn btn-cyan" style="flex:1;" onclick="startStoryNightDock()">🌙 Otro Muelle</button><button class="btn btn-gold" style="flex:1;" onclick="abandonAuction(); openStoryBoardModal();">🕵️ Tablón</button>`
        : `<button class="btn btn-gold" style="flex:1;" onclick="startAuction(${AUC.loc.id})">Otra</button><button class="btn" style="flex:1;" onclick="abandonAuction()">Salas</button>`);

  const bossBanner = chBoss && won
    ? `<div class="tag tag-relic" style="margin-top:4px;">📌 PISTA DESBLOQUEADA: ${chBoss.clueTitle} (+${formatMoney(chBoss.rewardCash)})</div>`
    : '';

  const html = !won
    ? `<div style="text-align:center;"><div style="font-size:30px;">${AUC.isBossDuel ? '⚔️' : '🔨'}</div><h3 style="margin:2px 0;color:var(--coral);">${AUC.isBossDuel ? `Duelo Perdido vs ${chBoss ? chBoss.bossName : 'Jefe'}` : 'Lote Perdido'}</h3><div class="muted">Adjudicado por ${formatMoney(AUC.currentBid)}. Valor real: <strong style="color:var(--gold)">${formatMoney(totalEst)}</strong>.</div></div><div style="background:#0d101b;border:2px solid #000;border-radius:4px;padding:8px;max-height:140px;overflow-y:auto;">${bd}</div><div style="display:flex;gap:8px;">${actionBtns}</div>`
    : `<div style="text-align:center;"><div style="font-size:30px;">${AUC.isBossDuel ? '🏆' : (AUC.isShip ? '🚢' : '🎉')}</div><h3 style="margin:2px 0;color:var(--emerald);">${AUC.isBossDuel ? `¡${chBoss ? chBoss.bossName : 'Jefe'} Derrotado!` : (AUC.isShip ? `¡Cargamento (${AUC.containers} Cont.)!` : '¡Almacén Ganado!')}</h3><div class="muted">Pagado: <strong>${formatMoney(AUC.currentBid)}</strong> • Botín: <strong style="color:var(--gold)">${formatMoney(totalEst)}</strong></div>${bossBanner}${safeBonus ? `<div class="tag tag-relic" style="margin-top:4px;">🔓 Caja Fuerte x${safeMult} • 🔥 Racha x${getStreakMult().toFixed(2)}</div>` : `<div class="tag tag-rare" style="margin-top:4px;">🔥 Racha x${getStreakMult().toFixed(2)}</div>`}</div><div style="background:#0d101b;border:2px solid #000;border-radius:4px;padding:8px;max-height:130px;overflow-y:auto;">${bd}</div><div style="display:flex;justify-content:space-between;padding:8px 10px;background:var(--bg-panel-2);border:2px solid #000;border-radius:4px;font-size:15px;"><span>Balance Neto:</span><strong style="color:${pos ? 'var(--emerald)' : 'var(--coral)'}">${pos ? '+' : ''}${formatMoney(profit)}</strong></div>${sentToShop > 0 ? `<div class="muted" style="text-align:center;">✨ ${sentToShop} pieza(s) enviadas a Tienda.</div>` : ''}<div style="display:flex;gap:8px;">${actionBtns}</div>`;

  document.getElementById('arena-bidding-ui').style.display = 'none';
  const ru = document.getElementById('arena-result-ui'); ru.innerHTML = html; ru.style.display = 'flex';
  const p = document.getElementById('arena-phase-pill'); p.className = 'phase-pill phase-result'; p.textContent = won ? '¡ADJUDICADO!' : 'TERMINADA';
  document.getElementById('inspect-giant-banner').textContent = won ? '🎉 ¡LOTE ADJUDICADO! MIRA EL VALOR REAL DE LAS CAJAS ?' : '🔨 LOTE FINALIZADO • VALORES REVELADOS';
  if (won && AUC.isBossDuel && G.story.chapter < STORY_DATA.length) {
    setTimeout(() => maybeTriggerChapterDecision(G.story.chapter), 450);
  }
  saveGame(true);
  updateUI();
}

function renderArenaStatic() {
  if (!AUC.active) return;
  const sb = document.getElementById('btn-skip-inspect'); if (sb) sb.style.display = AUC.phase === 'inspect' ? 'inline-flex' : 'none';
  const sDefs = [{ id: 'kick', ico: '🚨', name: 'Expulsar', desc: 'Echa al rico' }, { id: 'hype', ico: '📈', name: 'Inflar', desc: `x${(2 + getSkillLvl('act_hype') * 1.1).toFixed(1)}` }, { id: 'sabotage', ico: '❄️', name: 'Sabotaje', desc: `Congela ${(3 + getSkillLvl('act_snitch') * 0.5).toFixed(1)}s` }, { id: 'scanner', ico: '📡', name: 'Escáner', desc: 'Perita visibles' }];
  document.getElementById('active-skills-bar').innerHTML = sDefs.map(s => {
    const unl = getSkillLvl('skill_' + s.id) > 0, cd = G.activeCooldowns[s.id] || 0;
    if (!unl) return `<button class="skill-act-btn" disabled><div style="font-weight:700;">🔒 ${s.name}</div><div class="muted">Árbol</div></button>`;
    return `<button class="skill-act-btn" ${cd > 0 || AUC.phase === 'result' ? 'disabled' : ''} onclick="useActiveSkill('${s.id}')">${cd > 0 ? `<div class="skill-act-cd" style="width:${Math.min(100, (cd / 25) * 100)}%"></div>` : ''}<div style="font-weight:700;">${s.ico} ${s.name}</div><div class="muted">${cd > 0 ? `${cd.toFixed(0)}s` : s.desc}</div></button>`;
  }).join('');

  const knows = getSkillLvl('body_language') > 0;
  document.getElementById('arena-bodylang-tag').textContent = knows ? '👁️ Lenguaje: ON' : 'Pers: ???';
  document.getElementById('rivals-list').innerHTML = AUC.rivals.map(r => {
    const lead = AUC.leader === r.idx, frz = AUC.sabotageTimer > 0 && !r.out;
    const pb = knows ? `<span class="tag" style="background:#0d101b;color:${r.personality.color};">${r.personality.label}</span>` : `<span class="tag tag-common">???</span>`;
    return `<div class="rival-card ${lead ? 'leading' : ''} ${r.isBoss ? 'boss' : ''} ${frz ? 'frozen' : ''} ${r.out ? 'out' : ''}"><div style="display:flex;align-items:center;gap:6px;min-width:0;"><div class="rival-avatar">${r.isBoss ? '👑' : (r.isVip ? '🎩' : r.avatar)}</div><div style="min-width:0;"><div style="font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">#${r.idx + 1} ${r.name}${r.isBoss ? ' (JEFE)' : ''}</div><div class="muted" style="font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${frz ? '❄️ Congelado' : r.lastMsg}</div></div></div>${pb}</div>`;
  }).join('');
}

function updateArenaDynamicUI() {
  if (!AUC.active) return;
  document.getElementById('sum-balance').textContent = formatMoney(G.money);
  document.getElementById('sum-bid').textContent = formatMoney(AUC.currentBid);

  const hasPriceTags = getSkillLvl('price_tags') > 0 || getSkillLvl('insp_xray') >= 2;
  let seenSum = new BigNum(0, 0);
  if (hasPriceTags) AUC.items.forEach(it => { if (it.revealed && !it.isMystery) seenSum = seenSum.add(it.value); });
  document.getElementById('sum-seen-val').textContent = hasPriceTags ? `~${formatMoney(seenSum)}` : 'Desbloq. 💲';
  if (AUC.phase === 'result') return;

  document.getElementById('arena-current-bid').textContent = formatMoney(AUC.currentBid);
  const th = document.getElementById('arena-bid-thermo');
  if (AUC.currentBid.lte(AUC.estMidVal.mul(0.55))) { th.textContent = '🟢 Ganga'; th.style.color = 'var(--emerald)'; }
  else if (AUC.currentBid.lte(AUC.estMidVal.mul(0.95))) { th.textContent = '🟡 Justo'; th.style.color = 'var(--gold)'; }
  else { th.textContent = '🔴 Caro'; th.style.color = 'var(--coral)'; }

  const lt = document.getElementById('arena-leader-tag');
  if (AUC.leader === 'player') { lt.textContent = '¡TÚ LIDERAS!'; lt.style.color = 'var(--emerald)'; }
  else if (AUC.leader !== null) { lt.textContent = `Lidera: #${AUC.leader + 1}`; lt.style.color = 'var(--coral)'; }
  else { lt.textContent = 'Sin pujas'; lt.style.color = 'var(--text-muted)'; }

  const nb = getMinNextBid(), canB = AUC.phase === 'bid' && AUC.leader !== 'player' && !AUC.playerFolded && G.money.gte(nb);
  document.getElementById('btn-place-bid').disabled = !canB;
  document.getElementById('btn-bid-amount').textContent = AUC.leader === null ? formatMoney(nb) : `+${formatMoney(AUC.bidStep)}`;
  document.getElementById('btn-pass-bid').disabled = AUC.phase !== 'bid' || AUC.leader === 'player';
  document.getElementById('btn-custom-bid').disabled = AUC.phase !== 'bid' || AUC.leader === 'player' || AUC.playerFolded;

  const mk = formatNum(nb);
  if (AUC.lastCustomMin !== mk) {
    AUC.lastCustomMin = mk; const inp = document.getElementById('custom-bid-input');
    if (parseBigNum(inp.value).lt(nb)) { inp.value = mk; document.getElementById('custom-bid-range').value = 0; document.getElementById('custom-bid-preview').textContent = formatMoney(nb); }
  }
}

/* ============================================================================
   8. TIENDA ULTRA-INTERACTIVA POR SALAS + REGATEO CONVERSACIONAL + VIP AD
   ============================================================================ */
const SHOP_UI = { room: 'counter', selectedUid: null, repairTask: null, appraiseTask: null, ptr: { x: 0, y: 0, active: false }, animTime: 0 };

function buyShop() {
  const cost = getShopBuyCost();
  if (G.shopUnlocked || G.money.lt(cost)) { AudioFX.play('error'); Haptics.fail(); return; }
  G.money = G.money.sub(cost); G.shopUnlocked = true; G.reputation = Math.max(10, Math.round((100 - G.suspicion) * 0.25));
  G.suspicion = 0; G.auctionLevel = Math.max(2, G.auctionLevel); AudioFX.play('levelup'); Haptics.win(); spawnMoneyRain(60); triggerScreenShake(); renderShop(); updateUI();
  triggerDynamicTip('unlock_shop', '🏪 ¡LOCAL PROPIO ABIERTO!', 'En <strong>Tienda</strong> regateas cara a cara con clientes reales.<br>Usa el <strong>Taller</strong> y la <strong>Lupa</strong> para multiplicar tu ganancia.', '[data-tab="shop"]');
}

function switchShopRoom(room) { SHOP_UI.room = room; AudioFX.play('click'); Haptics.tap(); document.querySelectorAll('#shop-room-tabs .btn').forEach(b => b.classList.toggle('active-room', b.dataset.room === room)); renderShopRoom(); }
function selectShopItem(uid) { SHOP_UI.selectedUid = uid; SHOP_UI.repairTask = null; SHOP_UI.appraiseTask = null; AudioFX.play('click'); Haptics.tap(); renderShop(); }
function getSelectedShopItem(filterFn = null) {
  let item = G.inventory.find(i => i.uid === SHOP_UI.selectedUid && (!filterFn || filterFn(i)));
  if (!item) { item = G.inventory.find(i => !filterFn || filterFn(i)) || null; if (item) SHOP_UI.selectedUid = item.uid; }
  return item;
}

function summonVipClientAd() {
  const it = getSelectedShopItem(i => !i.rented);
  if (!it) { showFloat(window.innerWidth / 2, 140, 'Necesitas al menos 1 pieza en Tienda', '#ef4444'); return; }
  AdManager.watch('vip_client', () => {
    it.client = createShopClient(it, 'millionaire');
    const boostOffer = getItemCurrentValue(it).mul(1.65).floor();
    it.client.offer = BigNum.max(it.client.offer, boostOffer);
    it.client.maxPay = BigNum.max(it.client.maxPay, boostOffer.mul(1.3));
    it.client.dialogue = `"¡He venido en helicóptero a por ese ${it.name}! Te doy ${formatMoney(it.client.offer)} al contado."`;
    spawnMoneyRain(35);
    showFloat(window.innerWidth / 2, 130, `🎩 ¡MILLONARIO VIP EN MOSTRADOR!`, '#facc15');
    renderShopRoom();
  });
}

function acceptShopDeal(uid, e) {
  const idx = G.inventory.findIndex(x => x.uid === uid); if (idx === -1) return;
  const it = G.inventory[idx]; if (!it.client) return;
  if (it.isFake && it.fakeExposed) {
    sellAsReplica(uid, e);
    return;
  }
  const payout = it.client.offer;
  if (it.isFake && !it.fakeExposed && it.client.archetypeId === 'inspector') {
    it.fakeExposed = true;
    G.stats.fakesCaught = (G.stats.fakesCaught || 0) + 1;
    trackCap3FakeProgress(it);
    G.reputation = Math.max(0, G.reputation - 5);
    it.client.dialogue = '"¡Un momento! Mis instrumentos detectan que es una RÉPLICA. No pago precio de original."';
    AudioFX.play('error'); Haptics.fail();
    showFloat(window.innerWidth / 2, 150, '🕵️ ¡El Inspector destapó la réplica!', '#ef4444');
    renderShop(); updateUI();
    return;
  }
  addMoney(payout, true, true); G.stats.itemsSold++; addXP(22);
  G.inventory.splice(idx, 1); SHOP_UI.selectedUid = null; AudioFX.play('cash'); Haptics.win(); spawnMoneyRain(28);
  if (e && e.target) { const r = e.target.getBoundingClientRect(); showFloat(r.left + r.width / 2, r.top, `+${formatMoney(payout)}!`, '#10b981'); }
  renderShop(); updateUI();
}

function sellAsReplica(uid, e) {
  const idx = G.inventory.findIndex(x => x.uid === uid); if (idx === -1) return;
  const it = G.inventory[idx];
  trackCap3FakeProgress(it);
  const payout = BigNum.max(25, getItemCurrentValue(it).mul(0.60)).floor();
  addMoney(payout, true, true);
  G.reputation = Math.min(100, G.reputation + 2);
  G.stats.itemsSold++; addXP(18);
  G.inventory.splice(idx, 1); SHOP_UI.selectedUid = null;
  AudioFX.play('cash'); Haptics.win(); spawnMoneyRain(18);
  if (e && e.target) { const r = e.target.getBoundingClientRect(); showFloat(r.left + r.width / 2, r.top, `🏷️ Réplica vendida: +${formatMoney(payout)}`, '#38bdf8'); }
  renderShop(); updateUI();
}

function reportFakeItem(uid, e) {
  const idx = G.inventory.findIndex(x => x.uid === uid); if (idx === -1) return;
  const it = G.inventory[idx];
  trackCap3FakeProgress(it);
  const bounty = BigNum.max(120, it.baseValue.mul(0.85)).floor();
  addMoney(bounty, true, true);
  G.reputation = Math.min(100, G.reputation + 5);
  G.stats.fakesCaught = (G.stats.fakesCaught || 0) + 1;
  addXP(30);
  G.inventory.splice(idx, 1); SHOP_UI.selectedUid = null;
  AudioFX.play('levelup'); Haptics.win(); spawnMoneyRain(24);
  if (e && e.target) { const r = e.target.getBoundingClientRect(); showFloat(r.left + r.width / 2, r.top, `🚨 ¡Fraude denunciado! +${formatMoney(bounty)} & +5 Rep`, '#10b981'); }
  renderShop(); updateUI();
}

function negotiateShopDeal(uid, pctOrCustom, opts = {}) {
  const it = G.inventory.find(x => x.uid === uid); if (!it || !it.client) return;
  const cl = it.client;
  const arch = CLIENT_ARCHETYPES.find(a => a.id === cl.archetypeId) || CLIENT_ARCHETYPES[0];
  const talkSkill = getSkillLvl('neg_talk') * 0.07 + getLegacyLvl('leg_talk') * 0.10 + (opts.acceptBonus || 0);
  const patSkill = Math.max(0.30, (1 - getSkillLvl('neg_patience') * 0.10) * (opts.patScale || 1));
  const authLvl = getSkillLvl('neg_authority');

  let asked = pctOrCustom === 'custom'
    ? parseBigNum(document.getElementById('shop-custom-offer').value)
    : (opts.exactAsked ? opts.exactAsked : cl.offer.mul(1 + pctOrCustom).floor());
  if (asked.lte(cl.offer)) { AudioFX.play('error'); Haptics.fail(); cl.dialogue = `"¿Menos de lo que ya te doy? Súbelo un poco."`; renderShopRoom(); return; }

  const jumpPct = asked.sub(cl.offer).div(BigNum.max(1, cl.offer)).toNumber();
  const basePatLoss = (14 + jumpPct * 55 * (jumpPct > 0.2 ? cl.bigJumpPenalty : 1)) * cl.patMult * patSkill;
  cl.patience = Math.max(0, cl.patience - Math.round(basePatLoss));

  if (cl.patience <= 0) {
    AudioFX.play('error'); Haptics.fail(); cl.dialogue = arch.walkLine; it.client = null; it.waitTimer = 3.0;
    showFloat(window.innerWidth / 2, 160, '😤 ¡El cliente se marchó!', '#ef4444'); renderShopRoom(); return;
  }
  if (cl.offer.gte(cl.maxPay)) {
    AudioFX.play('error'); Haptics.fail(); cl.dialogue = `"Imposible subir más de ${formatMoney(cl.offer)}, es mi tope."`; renderShopRoom(); return;
  }

  const ratioToMax = asked.div(BigNum.max(1, cl.maxPay)).toNumber();
  const acceptChance = Math.max(0.12, Math.min(0.96, (1.15 - ratioToMax * 0.65) + cl.acceptMod + talkSkill));

  if (asked.lte(cl.maxPay) && Math.random() < acceptChance) {
    const authBoost = 1 + authLvl * 0.08, stepUp = asked.sub(cl.offer).mul(Math.min(1, (opts.stepShare || 0.72) * authBoost));
    cl.offer = BigNum.min(cl.maxPay, cl.offer.add(BigNum.max(1, stepUp))).floor();
    cl.dialogue = cl.offer.gte(asked) ? arch.acceptLine(formatMoney(cl.offer)) : arch.counterLine(formatMoney(asked), formatMoney(cl.offer));
    AudioFX.play('bid'); Haptics.bid(); showFloat(window.innerWidth / 2, 160, `🗣️ ¡Sube a ${formatMoney(cl.offer)}!`, '#facc15');
  } else if (Math.random() < (0.55 + talkSkill * 0.5)) {
    const roomLeft = cl.maxPay.sub(cl.offer), raise = roomLeft.mul(0.22 + Math.random() * 0.22 + authLvl * 0.05);
    cl.offer = BigNum.min(cl.maxPay, cl.offer.add(BigNum.max(1, raise))).floor();
    cl.dialogue = arch.counterLine(formatMoney(asked), formatMoney(cl.offer)); AudioFX.play('bid'); Haptics.tap();
  } else {
    AudioFX.play('rival'); Haptics.tap(); cl.dialogue = arch.rejectLine(formatMoney(asked), formatMoney(cl.offer));
  }
  renderShopRoom();
}

function tacticalHaggle(uid, mode) {
  const it = G.inventory.find(x => x.uid === uid); if (!it || !it.client) return;
  const cl = it.client;
  if (mode === 'pressure') {
    negotiateShopDeal(uid, 0.18, { acceptBonus: 0.06, patScale: 1.25 });
  } else if (mode === 'warranty') {
    if (it.isFake) {
      it.fakeExposed = true;
      G.stats.fakesCaught = (G.stats.fakesCaught || 0) + 1;
      trackCap3FakeProgress(it);
      G.reputation = Math.max(0, G.reputation - 3);
      cl.patience = Math.max(10, cl.patience - 30);
      cl.dialogue = '"¿Garantía oficial de esto?! ¡El sello es más falso que un euro de madera!"';
      AudioFX.play('error'); Haptics.fail();
      showFloat(window.innerWidth / 2, 155, '🚨 ¡Garantía rechazada: es una RÉPLICA!', '#ef4444');
      renderShop(); updateUI();
      return;
    }
    negotiateShopDeal(uid, 0.12, { acceptBonus: 0.16, patScale: 0.55 });
  } else if (mode === 'final') {
    const quickTop = BigNum.min(cl.maxPay, BigNum.max(cl.offer.mul(1.06).floor(), cl.offer.add(5)));
    if (quickTop.lte(cl.offer)) { acceptShopDeal(uid, null); return; }
    negotiateShopDeal(uid, 0.06, { exactAsked: quickTop, acceptBonus: 0.35, patScale: 0.45, stepShare: 1.0 });
  }
}

function ensureRepairTask(it) {
  if (!it || it.damageState === 'clean') { SHOP_UI.repairTask = null; return null; }
  if (SHOP_UI.repairTask && SHOP_UI.repairTask.uid === it.uid) return SHOP_UI.repairTask;
  const st = DAMAGE_STATES[it.damageState], spots = [], parts = [];
  for (let i = 0; i < st.spots; i++) spots.push({ x: 190 + (Math.random() - 0.5) * 110, y: 92 + (Math.random() - 0.5) * 65, cleaned: false });
  for (let i = 0; i < st.parts; i++) parts.push({ x: 190 + (i - (st.parts - 1) / 2) * 48, y: 92 + (Math.random() - 0.5) * 32, fixed: false });
  const weldHitsReq = st.parts > 0 ? 2 : 1;
  SHOP_UI.repairTask = {
    uid: it.uid, spots, parts,
    weldHitsReq, weldHitsDone: 0,
    weldPos: 0.12, weldDir: 1, weldSpeed: 1.15,
    weldZoneStart: 0.36, weldZoneEnd: 0.64
  };
  return SHOP_UI.repairTask;
}

function completeRepairIfDone(it, task) {
  if (!it || !task) return false;
  if (task.spots.every(s => s.cleaned) && task.parts.every(p => p.fixed) && task.weldHitsDone >= task.weldHitsReq) {
    const mult = DAMAGE_STATES[it.damageState].mult; it.damageState = 'clean'; it.repairedMult = mult;
    if (it.client) it.client = createShopClient(it); SHOP_UI.repairTask = null;
    AudioFX.play('levelup'); Haptics.win(); spawnMoneyRain(24);
    showFloat(window.innerWidth / 2, 160, `🔧 ¡Reparado & Soldado! x${mult.toFixed(2)}`, '#10b981');
    renderShop();
    return true;
  }
  return false;
}

function triggerWeldHit() {
  const it = getSelectedShopItem(i => i.damageState !== 'clean'); if (!it || !G.zones.repair.built) return;
  const task = ensureRepairTask(it); if (!task || task.weldHitsDone >= task.weldHitsReq) return;
  if (task.weldPos >= task.weldZoneStart && task.weldPos <= task.weldZoneEnd) {
    task.weldHitsDone++;
    G.stats.weldHits = (G.stats.weldHits || 0) + 1;
    AudioFX.play('safeclick'); Haptics.bid();
    showFloat(window.innerWidth / 2, 175, `⚡ ¡Soldadura Perfecta! (${task.weldHitsDone}/${task.weldHitsReq})`, '#10b981');
    if (!completeRepairIfDone(it, task)) renderShopRoom();
  } else {
    AudioFX.play('error'); Haptics.fail();
    showFloat(window.innerWidth / 2, 175, '💥 ¡Fuera de zona! Apunta al bloque verde', '#ef4444');
  }
}

function handleRepairPointer(x, y, isClick) {
  const it = getSelectedShopItem(i => i.damageState !== 'clean'); if (!it || !G.zones.repair.built) return;
  const task = ensureRepairTask(it); if (!task) return;
  SHOP_UI.ptr = { x, y, active: true }; let changed = false;
  if (isClick) task.parts.forEach(pt => { if (!pt.fixed && Math.hypot(pt.x - x, pt.y - y) <= 26) { pt.fixed = true; changed = true; AudioFX.play('safeclick'); Haptics.bid(); } });
  task.spots.forEach(sp => { if (!sp.cleaned && Math.hypot(sp.x - x, sp.y - y) <= 28) { sp.cleaned = true; changed = true; AudioFX.play('click'); Haptics.tap(); } });
  if (changed) {
    if (!completeRepairIfDone(it, task)) renderShopRoom();
  }
}

function ensureAppraiseTask(it) {
  if (!it || it.appraisedSeals >= 3) { SHOP_UI.appraiseTask = null; return null; }
  if (SHOP_UI.appraiseTask && SHOP_UI.appraiseTask.uid === it.uid) return SHOP_UI.appraiseTask;
  const seals = [], shuf = [...SEAL_LABELS].sort(() => Math.random() - 0.5);
  for (let i = 0; i < 3; i++) {
    const isBad = Boolean(it.isFake && i === 2);
    seals.push({
      x: 110 + i * 80 + (Math.random() - 0.5) * 20,
      y: 72 + (i % 2) * 48 + (Math.random() - 0.5) * 16,
      label: isBad ? 'Sello Adulterado' : shuf[i],
      isBad,
      found: i < it.appraisedSeals
    });
  }
  SHOP_UI.appraiseTask = { uid: it.uid, seals }; return SHOP_UI.appraiseTask;
}

function handleAppraisePointer(x, y) {
  const it = getSelectedShopItem(i => i.appraisedSeals < 3); if (!it || !G.zones.appraise.built) return;
  const task = ensureAppraiseTask(it); if (!task) return;
  SHOP_UI.ptr = { x, y, active: true }; let newly = false;
  task.seals.forEach(sl => {
    if (!sl.found && Math.hypot(sl.x - x, sl.y - y) < 30) {
      sl.found = true; it.appraisedSeals = Math.min(3, it.appraisedSeals + 1); newly = true;
      if (sl.isBad) {
        it.fakeExposed = true;
        G.stats.fakesCaught = (G.stats.fakesCaught || 0) + 1;
        trackCap3FakeProgress(it);
        AudioFX.play('error'); Haptics.fail();
        showFloat(window.innerWidth / 2, 145, '🚨 ¡FALSIFICACIÓN DETECTADA CON LUPA!', '#ef4444');
      } else {
        AudioFX.play('spark'); Haptics.tap();
      }
      if (it.client) it.client = createShopClient(it);
    }
  });
  if (newly) {
    if (it.appraisedSeals >= 3) {
      if (it.isFake && !it.fakeExposed) { it.fakeExposed = true; G.stats.fakesCaught = (G.stats.fakesCaught || 0) + 1; trackCap3FakeProgress(it); }
      AudioFX.play(it.isFake ? 'error' : 'levelup'); Haptics.win(); spawnMoneyRain(it.isFake ? 10 : 25);
      showFloat(window.innerWidth / 2, 160, it.isFake ? '⚠️ Tasación cerrada: Pieza marcada como RÉPLICA' : '🔍 ¡3 Sellos Certificados! +90% Valor', it.isFake ? '#ef4444' : '#a855f7');
      SHOP_UI.appraiseTask = null; renderShop();
    } else renderShopRoom();
  }
}

function attachShopCanvasListeners() {
  const rcv = document.getElementById('shop-repair-canvas');
  if (rcv && !rcv.dataset.bound) {
    rcv.dataset.bound = '1';
    const coords = e => { const r = rcv.getBoundingClientRect(); return [(e.clientX - r.left) * (rcv.width / r.width), (e.clientY - r.top) * (rcv.height / r.height)]; };
    rcv.addEventListener('pointerdown', e => { const [x, y] = coords(e); handleRepairPointer(x, y, true); });
    rcv.addEventListener('pointermove', e => { const [x, y] = coords(e); handleRepairPointer(x, y, false); });
    rcv.addEventListener('pointerleave', () => { SHOP_UI.ptr.active = false; });
  }
  const acv = document.getElementById('shop-appraise-canvas');
  if (acv && !acv.dataset.bound) {
    acv.dataset.bound = '1';
    const coords = e => { const r = acv.getBoundingClientRect(); return [(e.clientX - r.left) * (acv.width / r.width), (e.clientY - r.top) * (acv.height / r.height)]; };
    acv.addEventListener('pointerdown', e => { const [x, y] = coords(e); handleAppraisePointer(x, y); });
    acv.addEventListener('pointermove', e => { const [x, y] = coords(e); handleAppraisePointer(x, y); });
    acv.addEventListener('pointerleave', () => { SHOP_UI.ptr.active = false; });
  }
}

function buildZone(zId) {
  const def = SHOP_ZONES_DEF.find(z => z.id === zId), z = G.zones[zId]; if (z.built) return;
  if (def.reqZone && !G.zones[def.reqZone].hired) { AudioFX.play('error'); Haptics.fail(); showFloat(window.innerWidth / 2, 140, '¡Contrata al empleado anterior primero!', '#ef4444'); return; }
  const c = getZoneCost(zId, false); if (G.money.lt(c)) { AudioFX.play('error'); Haptics.fail(); return; }
  G.money = G.money.sub(c); z.built = true; AudioFX.play('levelup'); Haptics.win(); renderShop(); updateUI();
  if (zId === 'repair') triggerDynamicTip('unlock_repair', '🔧 ¡TALLER ABIERTO!', 'Limpia manchas con la esponja y cambia piezas rotas.<br>Multiplica el valor hasta <strong>x2.0</strong>.', '#shop-room-tabs');
  else if (zId === 'appraise') triggerDynamicTip('unlock_appraise', '🔍 ¡SALA DE TASACIÓN!', 'Pasa la lupa sobre la pieza para hallar <strong>3 sellos ocultos</strong> (+30% c/u).', '#shop-room-tabs');
  else if (zId === 'rental') triggerDynamicTip('unlock_rental', '💎 ¡VITRINA VIP!', 'Contrata al <strong>Gestor de Cartera</strong> para activar las vitrinas pasivas.', '#shop-room-tabs');
}

function hireOrUpgradeEmp(zId) {
  const z = G.zones[zId]; if (!z.built) return;
  const c = getZoneCost(zId, true); if (G.money.lt(c)) { AudioFX.play('error'); Haptics.fail(); return; }
  G.money = G.money.sub(c); if (!z.hired) { z.hired = true; z.empLvl = 1; AudioFX.play('levelup'); Haptics.win(); } else { z.empLvl++; AudioFX.play('cash'); Haptics.tap(); }
  checkAuctionLevelUnlocks(); renderShop(); updateUI();
  if (isPortUnlocked()) triggerDynamicTip('unlock_ports', '🚢 ¡PUERTOS DESBLOQUEADOS!', 'Ya tienes los 4 empleados.<br>Ve a <strong>Subastas</strong> a por Yates y Barcos Cargueros.', '[data-tab="auctions"]');
}

function deliverVipOrder(e) {
  if (!G.vipOrder) return;
  const idx = G.inventory.findIndex(it => it.key === G.vipOrder.itemKey); if (idx === -1) return;
  const it = G.inventory[idx], payout = getItemCurrentValue(it).mul(3);
  addMoney(payout, true, true); G.reputation = Math.min(100, G.reputation + 15); G.stats.itemsSold++; addXP(65);
  if (G.story && G.story.chapter === 4 && !G.story.galaInviteCap5) {
    G.story.galaInviteCap5 = true;
    showFloat(window.innerWidth / 2, 115, '🎟️ ¡Invitación VIP a la Gala obtenida!', '#facc15');
  }
  G.inventory.splice(idx, 1); G.vipOrder = createVipOrder(); G.vipRefreshCd = 0; AudioFX.play('levelup'); Haptics.win(); spawnMoneyRain(60); triggerScreenShake();
  if (e && e.target) { const r = e.target.getBoundingClientRect(); showFloat(r.left + r.width / 2, r.top, `💎 ¡ENCARGO VIP x3: +${formatMoney(payout)}!`, '#facc15'); }
  renderShop(); updateUI();
}
function refreshVipOrder() { if (G.vipRefreshCd > 0) return; G.vipOrder = createVipOrder(); G.vipRefreshCd = 12; AudioFX.play('click'); Haptics.tap(); renderShop(); }
function equipRelicFromShop(u) {
  const idx = G.inventory.findIndex(x => x.uid === u); if (idx === -1) return;
  const es = G.relics.findIndex(r => r === null); if (es === -1) { AudioFX.play('error'); Haptics.fail(); showFloat(window.innerWidth / 2, 140, 'Vitrina HQ llena', '#ef4444'); return; }
  G.relics[es] = G.inventory[idx].relicData; G.inventory.splice(idx, 1); AudioFX.play('levelup'); Haptics.win(); renderShop(); updateUI();
}

function stepShop(dt) {
  if (!G.shopUnlocked) return;
  SHOP_UI.animTime += dt;
  if (G.vipRefreshCd > 0) G.vipRefreshCd = Math.max(0, G.vipRefreshCd - dt);
  const pr = getShopPassiveRatePerSec(); if (pr.gt(0)) addMoney(pr.mul(dt), true, false);
  let nr = false;
  G.inventory.forEach(it => { if (!it.rented && !it.client) { it.waitTimer -= dt; if (it.waitTimer <= 0) { it.client = createShopClient(it); nr = true; } } });
  const es = getEmpSpeedMult();
  if (G.zones.repair.built && G.zones.repair.hired) {
    const cy = Math.max(0.5, 4.5 / (es * (1 + (G.zones.repair.empLvl - 1) * 0.2))); G.zones.repair.timer += dt;
    if (G.zones.repair.timer >= cy) { G.zones.repair.timer = 0; const t = G.inventory.find(i => i.damageState !== 'clean'); if (t) { t.repairedMult = DAMAGE_STATES[t.damageState].mult; t.damageState = 'clean'; if (t.client) t.client = createShopClient(t); nr = true; } }
  }
  if (G.zones.appraise.built && G.zones.appraise.hired) {
    const cy = Math.max(0.5, 5.0 / (es * (1 + (G.zones.appraise.empLvl - 1) * 0.2))); G.zones.appraise.timer += dt;
    if (G.zones.appraise.timer >= cy) { G.zones.appraise.timer = 0; const t = G.inventory.find(i => i.damageState === 'clean' && i.appraisedSeals < 3); if (t) { t.appraisedSeals = 3; if (t.client) t.client = createShopClient(t); nr = true; } }
  }
  if (G.zones.rental.built && G.zones.rental.hired) {
    const cy = Math.max(0.6, 6.0 / (es * (1 + (G.zones.rental.empLvl - 1) * 0.2))); G.zones.rental.timer += dt;
    if (G.zones.rental.timer >= cy) { G.zones.rental.timer = 0; if (G.inventory.filter(i => i.rented).length < getMaxRentalSlots()) { const t = G.inventory.find(i => !i.rented && i.damageState === 'clean' && i.appraisedSeals >= 3 && i.rarity !== 'relic' && (!G.vipOrder || i.key !== G.vipOrder.itemKey)); if (t) { t.rented = true; t.client = null; nr = true; } } }
  }
  if (G.zones.counter.built && G.zones.counter.hired) {
    const cy = Math.max(0.5, 5.5 / (es * (1 + (G.zones.counter.empLvl - 1) * 0.2))); G.zones.counter.timer += dt;
    if (G.zones.counter.timer >= cy) { G.zones.counter.timer = 0; const idx = G.inventory.findIndex(i => !i.rented && i.client && i.rarity !== 'relic' && (!G.vipOrder || i.key !== G.vipOrder.itemKey) && i.damageState === 'clean' && i.appraisedSeals >= 3); if (idx !== -1) { const it = G.inventory[idx]; addMoney(it.client.offer.mul(1 + Math.min(0.4, G.zones.counter.empLvl * 0.04)), true, true); G.stats.itemsSold++; addXP(18); G.inventory.splice(idx, 1); nr = true; } }
  }
  if (currentTab === 'shop') {
    if (nr) renderShop();
    else {
      const rm = SHOP_UI.room;
      const isHired = Boolean(G.zones[rm] && G.zones[rm].hired);
      const shopSkin = (G.equippedSkins && G.equippedSkins.shop) || 'garage';
      if (rm === 'counter') { const it = getSelectedShopItem(i => !i.rented); drawShopCounterScene(document.getElementById('shop-counter-canvas'), it, it ? it.client : null, SHOP_UI.animTime, isHired, shopSkin); }
      else if (rm === 'repair') {
        const it = getSelectedShopItem(i => i.damageState !== 'clean');
        const task = it ? ensureRepairTask(it) : null;
        if (task && task.weldHitsDone < task.weldHitsReq) {
          task.weldPos += task.weldDir * task.weldSpeed * dt;
          if (task.weldPos >= 1) { task.weldPos = 1; task.weldDir = -1; }
          else if (task.weldPos <= 0) { task.weldPos = 0; task.weldDir = 1; }
          const needle = document.getElementById('weld-needle');
          if (needle) needle.style.left = (task.weldPos * 100) + '%';
        }
        drawShopRepairScene(document.getElementById('shop-repair-canvas'), it, task, SHOP_UI.ptr, SHOP_UI.animTime, isHired, shopSkin);
      }
      else if (rm === 'appraise') { const it = getSelectedShopItem(i => i.appraisedSeals < 3); drawShopAppraiseScene(document.getElementById('shop-appraise-canvas'), it, it ? ensureAppraiseTask(it) : null, SHOP_UI.ptr, SHOP_UI.animTime, isHired, shopSkin); }
      else if (rm === 'rental') drawShopRentalScene(document.getElementById('shop-rental-canvas'), G.inventory.filter(i => i.rented), isHired, SHOP_UI.animTime, shopSkin);
      const empBar = document.getElementById('shop-emp-prog'), z = G.zones[rm];
      if (empBar && z && z.built && z.hired) { const base = rm === 'repair' ? 4.5 : (rm === 'appraise' ? 5.0 : (rm === 'rental' ? 6.0 : 5.5)); const pct = Math.min(100, (z.timer / Math.max(0.5, base / (es * (1 + (z.empLvl - 1) * 0.2)))) * 100); empBar.style.width = pct + '%'; empBar.classList.toggle('full-glow', pct >= 90); }
    }
  }
}

function renderShopRoom() {
  const rm = SHOP_UI.room, def = SHOP_ZONES_DEF.find(d => d.id === rm), z = G.zones[rm];
  const interEl = document.getElementById('shop-room-interactive'), empEl = document.getElementById('shop-room-employee');
  const reqMet = !def.reqZone || G.zones[def.reqZone].hired, bC = getZoneCost(rm, false), eC = getZoneCost(rm, true), er = getEmployeePassiveRate(rm);
  const shopSkin = (G.equippedSkins && G.equippedSkins.shop) || 'garage';

  if (!z.built) {
    empEl.innerHTML = `<div class="card-title">${def.icon} ${def.name}</div><div class="muted">${reqMet ? 'Sala lista para construir.' : 'Contrata primero al empleado anterior.'}</div><button class="btn btn-gold btn-lg" ${reqMet && G.money.gte(bC) ? '' : 'disabled'} onclick="buildZone('${rm}')">Construir (${formatMoney(bC)})</button>`;
    interEl.innerHTML = `<div style="text-align:center;padding:45px 15px;"><div style="font-size:38px;">🚧</div><h3>Sala Cerrada</h3><div class="muted">Construye esta sala en el panel derecho.</div></div>`;
    return;
  }
  empEl.innerHTML = `<div class="card-header"><span class="card-title">${def.empIcon} ${def.empName}</span><span class="tag tag-common">${z.hired ? `NV ${z.empLvl}` : 'Vacante'}</span></div><div class="muted">${def.empDesc}</div>${z.hired ? `<div style="font-size:15px;font-weight:700;color:var(--emerald);">+${formatMoney(er)}/s Pasivo</div><div class="progress-wrap"><div class="progress-fill" id="shop-emp-prog" style="color:var(--emerald);background:var(--emerald);"></div></div>` : ''}<button class="btn ${z.hired ? 'btn-emerald' : 'btn-gold'}" ${G.money.gte(eC) ? '' : 'disabled'} onclick="hireOrUpgradeEmp('${rm}')">${z.hired ? `Mejorar (${formatMoney(eC)})` : `Contratar (${formatMoney(eC)})`}</button>`;

  if (rm === 'counter') {
    const it = getSelectedShopItem(i => !i.rented);
    if (!it) interEl.innerHTML = `<canvas class="shop-stage-canvas" id="shop-counter-canvas" width="380" height="185"></canvas><div class="muted" style="text-align:center;">Sin piezas en tienda. ¡Ve a Subastas!</div>`;
    else if (it.fakeExposed) {
      const repVal = BigNum.max(25, getItemCurrentValue(it).mul(0.60)).floor();
      const bounty = BigNum.max(120, it.baseValue.mul(0.85)).floor();
      interEl.innerHTML = `<canvas class="shop-stage-canvas" id="shop-counter-canvas" width="380" height="175"></canvas>
        <div class="speech-bubble-px" style="background:#fee2e2;">🚨 <strong>PIEZA FALSA DETECTADA:</strong> "${it.name}" es una réplica (aparentaba ${formatMoney(it.apparentValue || it.baseValue)}).</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-cyan flex-1" onclick="sellAsReplica('${it.uid}', event)">🏷️ Vender como Réplica (+${formatMoney(repVal)})</button>
          <button class="btn btn-emerald flex-1" onclick="reportFakeItem('${it.uid}', event)">🚨 Denunciar Falsificación (+${formatMoney(bounty)}, +5 Rep)</button>
        </div>`;
    }
    else if (!it.client) interEl.innerHTML = `<canvas class="shop-stage-canvas" id="shop-counter-canvas" width="380" height="185"></canvas><div class="muted" style="text-align:center;">⏳ Esperando cliente para <strong>${it.name}</strong>...</div><button class="btn btn-purple btn-sm ad-slot" onclick="summonVipClientAd()">📺 Invocar Millonario VIP (Anuncio)</button>`;
    else {
      const cl = it.client, patPct = Math.max(0, Math.min(100, (cl.patience / cl.maxPatience) * 100));
      const mood = cl.patience > 60 ? '😄 Contento' : (cl.patience > 30 ? '😐 Serio' : '😤 Impaciente');
      const hasPocket = getSkillLvl('neg_pocket') > 0, hasAuth = getSkillLvl('neg_authority') > 0;
      const pocketPct = Math.min(100, Math.round(cl.offer.div(BigNum.max(1, cl.maxPay)).toNumber() * 100));
      interEl.innerHTML = `<canvas class="shop-stage-canvas" id="shop-counter-canvas" width="380" height="175"></canvas>
        <div class="speech-bubble-px">💬 <strong>${cl.name} (${hasPocket ? cl.archetypeLabel : mood}):</strong> ${cl.dialogue}</div>
        <div style="display:flex;justify-content:space-between;font-size:14px;flex-wrap:wrap;gap:4px;"><span>Oferta: <strong class="txt-emerald">${formatMoney(cl.offer)}</strong> (Valor: ${formatMoney(getItemCurrentValue(it))})</span><span>Paciencia: ${Math.round(patPct)}%</span></div>
        <div class="progress-wrap"><div class="progress-fill" style="width:${patPct}%;background:${patPct > 40 ? 'var(--emerald)' : 'var(--coral)'};color:${patPct > 40 ? 'var(--emerald)' : 'var(--coral)'};"></div></div>
        ${hasPocket ? `<div class="pocket-bar-wrap"><div style="display:flex;justify-content:space-between;"><span>👁️ Bolsillo (${cl.archetypeLabel})</span><strong>Tope: ${formatMoney(cl.maxPay)} (${pocketPct}%)</strong></div><div class="progress-wrap" style="height:8px;"><div class="progress-fill" style="width:${pocketPct}%;color:var(--cyan);background:var(--cyan);"></div></div></div>` : ''}
        <div style="display:flex;gap:6px;flex-wrap:wrap;"><button class="btn btn-emerald flex-1" id="btn-shop-accept" onclick="acceptShopDeal('${it.uid}', event)">✅ ACEPTAR (${formatMoney(cl.offer)})</button><button class="btn btn-gold btn-sm" onclick="negotiateShopDeal('${it.uid}', 0.12)">🗣️ +12%</button><button class="btn btn-coral btn-sm" onclick="negotiateShopDeal('${it.uid}', 0.25)">🔥 +25%</button>${hasAuth ? `<button class="btn btn-purple btn-sm" onclick="negotiateShopDeal('${it.uid}', 0.35)">💼 +35%</button>` : ''}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;"><button class="btn btn-sm flex-1" onclick="tacticalHaggle('${it.uid}', 'pressure')">💪 Presionar (+18%)</button><button class="btn btn-cyan btn-sm flex-1" onclick="tacticalHaggle('${it.uid}', 'warranty')">🛡️ Dar Garantía</button><button class="btn btn-purple btn-sm flex-1" onclick="tacticalHaggle('${it.uid}', 'final')">🏷️ Rebaja Final</button></div>
        <div class="custom-bid-row"><input type="text" class="num-input" id="shop-custom-offer" placeholder="Contraoferta (ej: 450, 2.5K)" /><button class="btn btn-cyan btn-sm" onclick="negotiateShopDeal('${it.uid}', 'custom')">Proponer</button></div>
        <button class="btn btn-purple btn-sm ad-slot" onclick="summonVipClientAd()">📺 Cliente VIP Instantáneo (Anuncio)</button>`;
    }
    drawShopCounterScene(document.getElementById('shop-counter-canvas'), it, it ? it.client : null, SHOP_UI.animTime, z.hired, shopSkin);
  } else if (rm === 'repair') {
    const it = getSelectedShopItem(i => i.damageState !== 'clean'), task = it ? ensureRepairTask(it) : null, st = it ? DAMAGE_STATES[it.damageState] : null;
    interEl.innerHTML = `<div class="card-header"><span class="card-title">🔧 Mesa de Reparación &amp; Soldadura</span>${it ? `<span class="tag ${st.tag}">${st.btnTxt}</span>` : ''}</div><canvas class="shop-stage-canvas" id="shop-repair-canvas" width="380" height="185"></canvas><div class="muted">${it ? `Manchas (${task.spots.filter(s => s.cleaned).length}/${task.spots.length}) • Piezas (${task.parts.filter(p => p.fixed).length}/${task.parts.length}) — Limpia manchas y toca piezas.` : '¡Todas las piezas están limpias!'}</div>${it && task ? `<div class="weld-box"><div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;"><span>⚡ Soldadura de Precisión</span><span class="txt-gold">${task.weldHitsDone} / ${task.weldHitsReq}</span></div><div class="weld-track"><div class="weld-zone" style="left:${task.weldZoneStart * 100}%;width:${(task.weldZoneEnd - task.weldZoneStart) * 100}%;"></div><div class="weld-needle" id="weld-needle" style="left:${task.weldPos * 100}%;"></div></div><button class="btn btn-gold btn-sm" id="btn-weld-hit" ${task.weldHitsDone >= task.weldHitsReq ? 'disabled' : ''} onclick="triggerWeldHit()">⚡ SOLDAR / CALIBRAR</button></div>` : ''}`;
    drawShopRepairScene(document.getElementById('shop-repair-canvas'), it, task, SHOP_UI.ptr, SHOP_UI.animTime, z.hired, shopSkin);
  } else if (rm === 'appraise') {
    const it = getSelectedShopItem(i => i.appraisedSeals < 3), task = it ? ensureAppraiseTask(it) : null;
    interEl.innerHTML = `<div class="card-header"><span class="card-title">🔍 USAR LUPA (+30%/sello)</span>${it ? `<span class="tag tag-epic">${it.appraisedSeals} / 3 Sellos</span>` : ''}</div><canvas class="shop-stage-canvas" id="shop-appraise-canvas" width="380" height="185"></canvas>${it && task ? `<div class="seal-pills">${task.seals.map(sl => `<div class="seal-pill ${sl.found ? (sl.isBad ? 'fake-seal' : 'found') : ''}">${sl.found ? `${sl.isBad ? '✕' : '★'} ${sl.label}` : '??? (Pasa Lupa)'}</div>`).join('')}</div>` : '<div class="muted">¡Todas las piezas ya están tasadas!</div>'}`;
    drawShopAppraiseScene(document.getElementById('shop-appraise-canvas'), it, task, SHOP_UI.ptr, SHOP_UI.animTime, z.hired, shopSkin);
  } else if (rm === 'rental') {
    interEl.innerHTML = `<div class="card-header"><span class="card-title">💎 Vitrina VIP</span><span class="tag tag-relic">${z.hired ? 'Automático' : 'Bloqueado'}</span></div><canvas class="shop-stage-canvas" id="shop-rental-canvas" width="380" height="185"></canvas><div class="muted">${z.hired ? 'Tu Gestor exhibe tus mejores piezas dando €/s sin perderlas.' : 'Solo opera con Gestor de Cartera contratado.'}</div>`;
    drawShopRentalScene(document.getElementById('shop-rental-canvas'), G.inventory.filter(i => i.rented), z.hired, SHOP_UI.animTime, shopSkin);
  }
  attachShopCanvasListeners();
  AdManager.syncVisibility();
}

function renderShop() {
  const lv = document.getElementById('shop-locked-view'), uv = document.getElementById('shop-unlocked-view'), shopCost = getShopBuyCost();
  if (!G.shopUnlocked) {
    lv.style.display = 'flex'; uv.style.display = 'none';
    document.getElementById('shop-buy-cost-lbl').textContent = formatMoney(shopCost);
    document.getElementById('shop-locked-desc').innerHTML = `Compra tu local legal por <strong>${formatMoney(shopCost)}</strong> para negociar con clientes impredecibles, limpiar daños en el Taller, tasar marcas con Lupa y contratar empleados.`;
    document.getElementById('btn-buy-shop').disabled = G.money.lt(shopCost);
    return;
  }
  lv.style.display = 'none'; uv.style.display = 'flex';

  const vo = G.vipOrder || (G.vipOrder = createVipOrder()), hasMatch = G.inventory.some(it => it.key === vo.itemKey);
  document.getElementById('vip-contract-card').innerHTML = `<div class="vip-contract-left"><canvas class="vip-contract-canvas" id="vip-contract-cv" width="60" height="52"></canvas><div><div class="tag tag-relic">${vo.clientAvatar} Encargo VIP de ${vo.clientName}</div><div style="font-weight:700;font-size:15px;margin-top:3px;">Busca: <span class="txt-gold">${vo.itemName}</span></div><div class="muted">Recompensa: <strong class="txt-emerald">x3 Valor + 15 Reputación</strong></div></div></div><div style="display:flex;gap:8px;align-items:center;"><button class="btn ${hasMatch ? 'btn-emerald' : 'btn-sm'}" ${hasMatch ? '' : 'disabled'} onclick="deliverVipOrder(event)">${hasMatch ? '🎁 Entregar (x3)' : 'Sin objeto'}</button><button class="btn btn-sm" ${G.vipRefreshCd > 0 ? 'disabled' : ''} onclick="refreshVipOrder()">${G.vipRefreshCd > 0 ? `${G.vipRefreshCd.toFixed(0)}s` : '🔄 Otro'}</button></div>`;
  const vcv = document.getElementById('vip-contract-cv'); if (vcv) drawItemIllustration(vcv.getContext('2d'), vo.itemKey, 30, 26, 24, 0, '#facc15', false);

  document.getElementById('shop-cap-tag').textContent = `Stock: ${G.inventory.length} / ${getShopCapacity()}`;
  document.getElementById('shop-rent-tag').textContent = `VIP: ${G.inventory.filter(i => i.rented).length} / ${getMaxRentalSlots()}`;
  document.getElementById('shop-passive-tag').textContent = `Pasivo: +${formatMoney(getShopPassiveRatePerSec())}/s`;
  renderShopRoom();

  const ig = document.getElementById('shop-items-grid');
  if (!G.inventory.length) { ig.innerHTML = `<div class="card" style="grid-column:1/-1;text-align:center;padding:24px;"><div style="font-size:32px;">📦</div><div style="font-weight:700;">Almacén vacío</div><div class="muted">Gana subastas para traer piezas estrella aquí.</div></div>`; return; }
  ig.innerHTML = G.inventory.map(it => {
    const val = getItemCurrentValue(it), sel = SHOP_UI.selectedUid === it.uid, isVipM = vo && it.key === vo.itemKey, st = DAMAGE_STATES[it.damageState];
    return `<div class="item-card ${sel ? 'selected-shop-item' : ''} ${it.rarity === 'relic' || isVipM ? 'relic-border' : ''}" onclick="selectShopItem('${it.uid}')" style="cursor:pointer;">
      <div style="display:flex;justify-content:space-between;align-items:center;"><div style="display:flex;gap:8px;align-items:center;"><span style="font-size:24px;">${it.icon}</span><div><div style="font-weight:700;font-size:14px;">${it.name}</div><div class="muted">Valor: <strong class="txt-gold">${formatMoney(val)}</strong></div></div></div><span class="tag tag-${it.rarity}">${it.rarity}</span></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">${it.fakeExposed ? '<span class="tag tag-fake">⚠️ RÉPLICA</span>' : ''}<span class="tag ${st.tag}">${st.label}</span>${G.zones.appraise.built ? `<span class="tag tag-epic">Sellos ${it.appraisedSeals}/3</span>` : ''}${it.rented ? '<span class="tag tag-relic">💎 En VIP</span>' : ''}${it.rarity === 'relic' ? `<button class="btn btn-gold btn-sm" onclick="event.stopPropagation(); equipRelicFromShop('${it.uid}')">🏆 Exponer HQ</button>` : ''}</div></div>`;
  }).join('');
}

/* ============================================================================
   9. ÁRBOL DE HABILIDADES (PAN, PINCH, 4 RAMAS) Y PRESTIGIO + TIENDA DE LEGADO
   ============================================================================ */
const TREE = { tx: 0, ty: 0, scale: 0.85, dragging: false, startX: 0, startY: 0, selectedId: 'core', initialized: false };

function centerTree(pxPos = 1200, pyPos = 900) {
  const r = document.getElementById('tree-viewport').getBoundingClientRect();
  TREE.scale = window.innerWidth < 650 ? 0.56 : 0.80;
  TREE.tx = (r.width / 2) - pxPos * TREE.scale; TREE.ty = (r.height / 2) - pyPos * TREE.scale;
  applyTreeTransform();
}
function zoomTree(f, cx = null, cy = null) {
  const r = document.getElementById('tree-viewport').getBoundingClientRect();
  const pxCenter = cx !== null ? cx : r.width / 2, pyCenter = cy !== null ? cy : r.height / 2, os = TREE.scale;
  TREE.scale = Math.max(0.32, Math.min(1.65, TREE.scale * f));
  TREE.tx = pxCenter - (pxCenter - TREE.tx) * (TREE.scale / os);
  TREE.ty = pyCenter - (pyCenter - TREE.ty) * (TREE.scale / os);
  applyTreeTransform();
}
function applyTreeTransform() { document.getElementById('tree-world').style.transform = `translate(${TREE.tx}px, ${TREE.ty}px) scale(${TREE.scale})`; }

(function initTreeInput() {
  const vp = document.getElementById('tree-viewport'), activePtrs = new Map();
  let lastPinchDist = 0;
  vp.addEventListener('pointerdown', e => {
    if (e.target.closest('.tree-node') && activePtrs.size === 0) return;
    activePtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { vp.setPointerCapture(e.pointerId); } catch (err) {}
    if (activePtrs.size === 1) { TREE.dragging = true; TREE.startX = e.clientX - TREE.tx; TREE.startY = e.clientY - TREE.ty; }
    else if (activePtrs.size === 2) { TREE.dragging = false; const pts = [...activePtrs.values()]; lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y); }
  });
  vp.addEventListener('pointermove', e => {
    if (!activePtrs.has(e.pointerId)) return;
    activePtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePtrs.size === 2) {
      const pts = [...activePtrs.values()], dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist > 10 && dist > 10) { const r = vp.getBoundingClientRect(); zoomTree(dist / lastPinchDist, (pts[0].x + pts[1].x) / 2 - r.left, (pts[0].y + pts[1].y) / 2 - r.top); }
      lastPinchDist = dist;
    } else if (TREE.dragging && activePtrs.size === 1) { TREE.tx = e.clientX - TREE.startX; TREE.ty = e.clientY - TREE.startY; applyTreeTransform(); }
  });
  const endPtr = e => { activePtrs.delete(e.pointerId); if (activePtrs.size < 2) lastPinchDist = 0; if (activePtrs.size === 0) TREE.dragging = false; };
  vp.addEventListener('pointerup', endPtr); vp.addEventListener('pointercancel', endPtr);
  vp.addEventListener('wheel', e => { e.preventDefault(); const r = vp.getBoundingClientRect(); zoomTree(e.deltaY < 0 ? 1.12 : 0.89, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
})();

function isNodeReqMet(n) { return n.req.every(rid => getSkillLvl(rid) > 0); }
function getAffordableSkillNodes() { return SKILL_NODES.filter(n => { const l = getSkillLvl(n.id); return l < n.maxLvl && isNodeReqMet(n) && G.money.gte(getSkillCost(n, l)); }); }
function focusNextAffordableSkill() {
  const list = getAffordableSkillNodes(); if (!list.length) { AudioFX.play('error'); Haptics.fail(); showFloat(window.innerWidth / 2, 120, 'Sin mejoras asequibles', '#94a3b8'); return; }
  const idx = list.findIndex(n => n.id === TREE.selectedId), next = list[(idx + 1) % list.length];
  TREE.selectedId = next.id; centerTree(next.x, next.y); AudioFX.play('click'); Haptics.tap(); renderSkillTree();
}

function renderSkillTree() {
  if (!TREE.initialized) { TREE.initialized = true; setTimeout(() => centerTree(), 20); }
  const svg = document.getElementById('tree-lines'); let lh = '';
  SKILL_NODES.forEach(n => n.req.forEach(pid => {
    const p = SKILL_NODES.find(x => x.id === pid); if (!p) return;
    const unl = getSkillLvl(p.id) > 0 && getSkillLvl(n.id) > 0, av = getSkillLvl(p.id) > 0;
    const col = unl ? '#10b981' : (av ? '#facc15' : '#2a2f45');
    lh += `<line x1="${p.x}" y1="${p.y}" x2="${n.x}" y2="${n.y}" stroke="${col}" stroke-width="${unl ? 4 : 2.5}" stroke-dasharray="${av ? '' : '6,6'}" />`;
  }));
  lh += `<text x="1200" y="280" fill="#38bdf8" font-size="18" font-weight="bold" text-anchor="middle">NORTE • INSPECCIÓN</text>`;
  lh += `<text x="1880" y="840" fill="#facc15" font-size="18" font-weight="bold" text-anchor="middle">ESTE • NEGOCIACIÓN</text>`;
  lh += `<text x="1200" y="1420" fill="#10b981" font-size="18" font-weight="bold" text-anchor="middle">SUR • TIENDA</text>`;
  lh += `<text x="630" y="610" fill="#f472b6" font-size="18" font-weight="bold" text-anchor="middle">OESTE • TÁCTICA Y PUERTOS</text>`;
  svg.innerHTML = lh;

  document.getElementById('tree-nodes').innerHTML = SKILL_NODES.map(n => {
    const l = getSkillLvl(n.id), rm = isNodeReqMet(n), c = getSkillCost(n, l), ca = rm && l < n.maxLvl && G.money.gte(c);
    const cls = 'tree-node' + (!rm ? ' locked' : (l > 0 ? ' unlocked' : '')) + (ca ? ' affordable' : '') + (TREE.selectedId === n.id ? ' selected' : '');
    return `<div class="${cls}" style="left:${n.x}px;top:${n.y}px;" onclick="selectSkill('${n.id}')"><div class="node-ico">${n.ico}</div><div class="node-lvl">${n.maxLvl >= 9999 ? `Nv ${l}` : `${l}/${n.maxLvl}`}</div></div>`;
  }).join('');
  updateNodeInspector();
}
function selectSkill(id) { AudioFX.play('click'); Haptics.tap(); TREE.selectedId = id; renderSkillTree(); }

function updateNodeInspector() {
  const n = SKILL_NODES.find(x => x.id === TREE.selectedId) || SKILL_NODES[0];
  const l = getSkillLvl(n.id), rm = isNodeReqMet(n), c = getSkillCost(n, l), maxed = l >= n.maxLvl;
  document.getElementById('insp-title').textContent = `${n.ico} ${n.title}`;
  document.getElementById('insp-branch').textContent = n.branch;
  document.getElementById('insp-lvl').textContent = n.maxLvl >= 9999 ? `Nv ${l}` : `Nv ${l} / ${n.maxLvl}`;
  document.getElementById('insp-desc').textContent = n.desc;
  document.getElementById('insp-effect').textContent = `Actual: ${n.effectText(l)}`;
  document.getElementById('insp-liquidity-warn').style.display = (!maxed && rm && G.money.gte(c) && G.money.sub(c).lt(getMinEntryCost()) && !G.shopUnlocked) ? 'block' : 'none';
  const btn = document.getElementById('insp-buy-btn');
  if (maxed) { btn.disabled = true; btn.textContent = 'MÁXIMO'; }
  else if (!rm) { btn.disabled = true; btn.textContent = '🔒 Bloqueado'; }
  else { btn.disabled = G.money.lt(c); btn.className = 'btn btn-gold'; btn.textContent = `Mejorar (${formatMoney(c)})`; }
}

function buySelectedSkill() {
  const n = SKILL_NODES.find(x => x.id === TREE.selectedId); if (!n) return;
  const l = getSkillLvl(n.id); if (l >= n.maxLvl || !isNodeReqMet(n)) return;
  const c = getSkillCost(n, l); if (G.money.lt(c)) return;
  G.money = G.money.sub(c); G.skills[n.id] = l + 1; AudioFX.play('levelup'); Haptics.win(); renderSkillTree(); updateUI();
}

/* ============================================================================
   10. PRESTIGIO POR ESTADÍSTICAS + TIENDA DE LEGADO + ADMIN + GAME LOOP
   ============================================================================ */
function openPrestigeModal() {
  Haptics.tap();
  const pb = getPrestigeBreakdown();
  const nextEra = ERAS[(G.prestigeCount + 1) % ERAS.length];
  openModal(`
    <div>
      <div style="text-align:center;">
        <div style="font-size:44px;">⭐</div>
        <h2 style="margin:4px 0;color:#e9d5ff;">Prestigio: Nueva Era</h2>
        <p class="muted">Al llegar a <strong>${formatMoney(pb.thresh)}</strong> ganados, reinicias tu progreso local para pasar a <strong>${nextEra.name}</strong> y ganar <strong>Puntos de Prestigio (PP)</strong>.</p>
      </div>
      <div class="card" style="background:#111421;margin:8px 0;">
        <div class="stat-row"><span>💰 Por Dinero Ganado</span><strong class="txt-gold" id="pp-cnt-cash">+0 PP</strong></div>
        <div class="stat-row"><span>🔨 Por Subastas y Racha</span><strong class="txt-emerald" id="pp-cnt-auc">+0 PP</strong></div>
        <div class="stat-row"><span>🔒 Por Cajas Fuertes y Álbum</span><strong class="txt-cyan" id="pp-cnt-sec">+0 PP</strong></div>
        <div class="stat-row" style="border-top:2px solid var(--purple);padding-top:8px;margin-top:4px;">
          <strong>⭐ TOTAL A GANAR:</strong>
          <strong class="txt-purple" style="font-size:19px;" id="pp-cnt-tot">+0 PP</strong>
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn flex-1" onclick="openLegacyShopModal(false)">🏛️ Tienda de Legado (${G.legacyPoints} PP)</button>
        <button class="btn btn-purple flex-1" ${pb.ready ? '' : 'disabled'} onclick="confirmPrestigeToLegacyShop()">
          ${pb.ready ? `⭐ PRESTIGIAR (+${pb.total} PP)` : `Faltan ${formatMoney(BigNum.max(0, pb.thresh.sub(G.totalEarnedRun)))}`}
        </button>
      </div>
      <button class="btn btn-sm" style="width:100%;" onclick="closeModal()">Cerrar</button>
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
  const savedPvpBeta = G.pvpBetaOptIn;
  const savedPermits = [...(G.earlyAccessPermits || [])];
  const savedStoryStep = G.storyStep;
  const savedStory = JSON.parse(JSON.stringify(G.story || {}));

  G = createDefaultState();
  G.legacyPoints = savedPP;
  G.legacyUpgrades = savedLegacy;
  G.prestigeCount = savedCount;
  G.discoveredItems = savedDisc;
  G.claimedMissions = savedClaimed;
  G.totalEarnedAll = savedTotalAll;
  G.seenTips = savedSeenTips;
  G.dailyStreak = savedDaily;
  G.lastDailyDate = savedDailyDate;
  G.hapticsEnabled = savedHaptics;
  G.ownedSkins = savedOwnedSkins;
  G.equippedSkins = savedEquippedSkins;
  G.pvpBetaOptIn = savedPvpBeta;
  G.earlyAccessPermits = savedPermits;
  G.storyStep = savedStoryStep;
  G.story = Object.assign(G.story, savedStory);
  G.tutorialStep = 4;
  G.tutorialDismissed = true;

  const bonusCash = getLegacyLvl('leg_cash') > 0 ? 1500 * Math.pow(2, getLegacyLvl('leg_cash') - 1) : 0;
  G.money = new BigNum(1000 + bonusCash, 0);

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
    const bonusCash = 1500 * Math.pow(2, G.legacyUpgrades[id] - 1);
    G.money = BigNum.max(G.money, new BigNum(1000 + bonusCash, 0));
  }
  AudioFX.play('levelup');
  Haptics.win();
  saveGame(true);
  updateUI();
  openLegacyShopModal(false);
}

function openLegacyShopModal(isFreshPrestige = false) {
  const rankStr = G.prestigeCount > 0 ? `Prestigio ${toRoman(G.prestigeCount)}` : 'Sin Prestigio aún';
  openModal(`
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div>
          <h2 style="margin:0;color:#e9d5ff;">🏛️ Tienda de Legado</h2>
          <div class="muted">${rankStr} • Mejoras permanentes para todas tus runs.</div>
        </div>
        <span class="tag tag-epic" style="font-size:15px;">⭐ ${G.legacyPoints} PP</span>
      </div>
      <div class="stack-sm" style="margin-top:10px;">
        ${LEGACY_UPGRADES.map(up => {
          const l = getLegacyLvl(up.id), maxed = l >= up.maxLvl, cost = getLegacyCost(up, l), can = !maxed && G.legacyPoints >= cost;
          return `<div class="legacy-card">
            <div style="flex:1;min-width:190px;">
              <div style="font-weight:700;font-size:15px;">${up.icon} ${up.title} <span class="tag tag-common">Nv ${l}/${up.maxLvl}</span></div>
              <div class="muted">${up.desc}</div>
              <div class="txt-emerald" style="font-size:13px;font-weight:700;">${up.effectText(l)}</div>
            </div>
            <button class="btn ${can ? 'btn-purple' : 'btn-sm'}" ${can ? '' : 'disabled'} onclick="buyLegacyUpgrade('${up.id}')">
              ${maxed ? 'MÁXIMO' : `${cost} PP`}
            </button>
          </div>`;
        }).join('')}
      </div>
      <button class="btn btn-gold btn-lg" style="width:100%;margin-top:12px;" onclick="startNewEraRun()">
        ${isFreshPrestige ? `🚀 Empezar Nueva Era (${rankStr})` : '🚀 Volver a la Partida'}
      </button>
    </div>
  `);
}

function startNewEraRun() {
  closeModal();
  applyEraTheme();
  renderHQ();
  renderLocations();
  renderShop();
  updateUI();
  triggerDynamicTip(`era_${G.prestigeCount}`, `🌟 ¡PRESTIGIO ${toRoman(G.prestigeCount) || 'I'}!`, `Bienvenido a <strong>${getCurrentEra().name}</strong>.<br>Tus mejoras de Legado están activas. ¡A conquistar las subastas!`);
}

let adminVisible = false;
function toggleAdminMode(f = null) { adminVisible = f !== null ? f : !adminVisible; document.getElementById('admin-bar').classList.toggle('open', adminVisible); AudioFX.play('click'); }
function adminAddCash(n) { addMoney(new BigNum(n, 0), false, true); AudioFX.play('cash'); updateUI(); if (currentTab === 'shop') renderShop(); if (currentTab === 'hq') renderHQ(); if (currentTab === 'auctions' && !AUC.active) renderLocations(); }
function adminMulCash(m) { G.money = BigNum.max(new BigNum(1000, 0), G.money).mul(m); triggerMoneyPulse(); AudioFX.play('cash'); updateUI(); if (currentTab === 'shop') renderShop(); if (currentTab === 'hq') renderHQ(); }
function adminAddLegacyPP(n) { G.legacyPoints += n; AudioFX.play('levelup'); updateUI(); openLegacyShopModal(false); }
function adminUnlockShopAndPort() {
  G.shopUnlocked = true; G.suspicion = 0; G.reputation = 100; G.auctionLevel = 10; G.totalEarnedRun = BigNum.max(G.totalEarnedRun, new BigNum(2, 9));
  Object.keys(G.zones).forEach(k => { G.zones[k].built = true; G.zones[k].hired = true; G.zones[k].empLvl = Math.max(5, G.zones[k].empLvl); });
  AudioFX.play('levelup'); if (currentTab === 'shop') renderShop(); if (currentTab === 'auctions' && !AUC.active) renderLocations(); if (currentTab === 'hq') renderHQ(); updateUI();
}
function adminMaxSkills() {
  SKILL_NODES.forEach(n => { G.skills[n.id] = n.maxLvl < 9999 ? n.maxLvl : Math.max(G.skills[n.id] || 0, 12); });
  AudioFX.play('levelup'); if (currentTab === 'skills') renderSkillTree(); if (AUC.active) renderArenaStatic(); if (currentTab === 'shop') renderShop(); updateUI();
}

function toggleHaptics() {
  G.hapticsEnabled = !G.hapticsEnabled;
  if (G.hapticsEnabled) Haptics.tap();
  openSettingsModal();
}

function scrollToGuide() {
  closeModal();
  const el = document.getElementById('seo-editorial');
  if (el) el.scrollIntoView({ behavior: 'smooth' });
}

function openSettingsModal() {
  Haptics.tap();
  openModal(`<div><h2 style="margin:0 0 8px;">Opciones y Guardado</h2><p class="muted">Autoguardado cada 10s. Música externa opcional: <code>music/lobby.mp3</code> y <code>music/auction.mp3</code>.</p>
    <div style="display:flex;flex-direction:column;gap:10px;margin-top:12px;">
    <button class="btn btn-emerald" onclick="saveGame(); closeModal();">💾 Guardar Ahora</button>
    <button class="btn" onclick="toggleHaptics()">📳 Vibración Háptica: ${G.hapticsEnabled ? 'ACTIVADA' : 'DESACTIVADA'}</button>
    <button class="btn" onclick="G.tutorialDismissed=false; G.tutorialStep=0; dynamicTip=null; renderMarcos(); closeModal();">🧢 Repetir Tutorial de Marcos</button>
    <button class="btn btn-cyan" onclick="scrollToGuide()">📖 Guía y Preguntas Frecuentes</button>
    <button class="btn btn-coral" onclick="confirmReset()">🗑️ Reset Total</button>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px;padding-top:8px;border-top:2px solid #000;"><button class="btn btn-sm" onclick="toggleAdminMode(); closeModal();">🛠️ Admin (F9)</button><button class="btn btn-sm" onclick="closeModal()">Cerrar</button></div></div></div>`);
}

function confirmReset() {
  openModal(`<div style="text-align:center;"><h2 style="color:var(--coral);margin:0 0 8px;">¿Borrar Todo?</h2><p class="muted">Se perderá todo tu progreso y Legado.</p>
    <div style="display:flex;gap:8px;margin-top:14px;"><button class="btn" style="flex:1;" onclick="closeModal()">Cancelar</button>
    <button class="btn btn-coral" style="flex:1;" onclick="localStorage.removeItem('bid_empire_pixel_v4'); G=createDefaultState(); dynamicTip=null; activeDecision=null; applyEraTheme(); closeModal(); renderHQ(); renderLocations(); renderShop(); renderMarcos(); updateUI();">Sí, Reiniciar</button></div></div>`);
}

function updateUI() {
  document.getElementById('ui-level').textContent = `NV ${G.level}`;
  const pb = document.getElementById('ui-prestige-badge');
  if (G.prestigeCount > 0) { pb.style.display = 'inline-block'; pb.textContent = toRoman(G.prestigeCount); }
  else pb.style.display = 'none';

  document.getElementById('ui-rank').textContent = RANKS[Math.min(RANKS.length - 1, Math.floor((G.level - 1) / 2))];
  const reqXp = Math.floor(100 * Math.pow(1.45, G.level - 1));
  document.getElementById('ui-xp-bar').style.width = Math.min(100, (G.xp / reqXp) * 100) + '%';
  document.getElementById('ui-money').textContent = formatMoney(G.money);
  document.getElementById('ui-rate').textContent = `+${formatMoney(getShopPassiveRatePerSec())}/s`;

  const sp = document.getElementById('ui-streak');
  if (G.winStreak > 0) { sp.classList.add('active'); sp.textContent = `🔥 x${getStreakMult().toFixed(2)}`; } else sp.classList.remove('active');

  const fp = document.getElementById('ui-fever');
  if (fp) {
    if (G.feverTimer > 0) {
      fp.classList.add('active');
      const mins = Math.floor(G.feverTimer / 60);
      const secs = Math.floor(G.feverTimer % 60);
      fp.textContent = `⚡ x2 (${mins}:${String(secs).padStart(2, '0')})`;
    } else fp.classList.remove('active');
  }

  document.getElementById('ui-album-top').textContent = `${G.discoveredItems.length}/${ITEM_CATALOG.length}`;

  const mn = document.getElementById('ui-meter-name'), mv = document.getElementById('ui-meter-val'), mf = document.getElementById('ui-meter-fill');
  if (!G.shopUnlocked) { mn.textContent = 'Sospecha'; mv.textContent = `${Math.round(G.suspicion)}%`; mf.style.width = `${Math.min(100, G.suspicion)}%`; mf.style.background = G.suspicion > 70 ? 'var(--coral)' : 'var(--gold)'; }
  else { mn.textContent = 'Reputación'; mv.textContent = `${Math.round(G.reputation)}%`; mf.style.width = `${Math.min(100, G.reputation)}%`; mf.style.background = 'var(--emerald)'; }

  const pBreak = getPrestigeBreakdown();
  document.getElementById('ui-pp-top').textContent = `${G.legacyPoints} PP`;
  document.getElementById('btn-prestige-top').classList.toggle('prestige-ready', pBreak.ready);

  const dBtn = document.getElementById('btn-daily-top');
  if (dBtn) dBtn.classList.toggle('daily-ready', isDailyReady());

  // Actualizar barra de Objetivo Rápido siempre visible arriba
  const qo = getQuickObjective();
  const qoTitle = document.getElementById('quick-obj-title');
  const qoFill = document.getElementById('quick-obj-fill');
  const qoBtn = document.getElementById('quick-obj-btn');
  if (qoTitle && qoFill && qoBtn) {
    qoTitle.textContent = `🎯 ${qo.title}`;
    qoFill.style.width = qo.pct + '%';
    if (qo.ready) {
      qoBtn.style.display = 'inline-flex';
      qoBtn.textContent = qo.btnTxt;
      qoBtn.onclick = qo.action;
    } else {
      qoBtn.style.display = 'none';
    }
  }

  const mBtn = document.getElementById('btn-music');
  if (mBtn) mBtn.classList.toggle('muted-off', !MusicManager.enabled);

  const bShop = document.getElementById('badge-shop');
  if (G.shopUnlocked && G.inventory.length > 0) { bShop.style.display = 'block'; bShop.textContent = G.inventory.length; } else bShop.style.display = 'none';

  const bSkills = document.getElementById('badge-skills'), affCount = getAffordableSkillNodes().length;
  if (affCount > 0) { bSkills.style.display = 'block'; bSkills.textContent = affCount; } else bSkills.style.display = 'none';

  // Sincronizar banner siempre visible de Modo Historia y Karma
  const stCap = document.getElementById('story-strip-cap');
  const stTxt = document.getElementById('story-strip-txt');
  const stKarma = document.getElementById('story-karma-badge');
  const stBoss = document.getElementById('btn-story-boss-cta');
  if (stCap && stTxt && stKarma && stBoss && G.story) {
    const chIdx = Math.min(STORY_DATA.length - 1, G.story.chapter);
    const ch = STORY_DATA[chIdx];
    const done = G.story.chapter >= STORY_DATA.length;
    const karma = getKarmaAlignment();
    stKarma.textContent = `${karma.icon} ${karma.label} (${karma.k > 0 ? '+' + karma.k : karma.k})`;
    stKarma.className = 'karma-badge ' + (karma.id === 'legal' ? 'karma-legal' : (karma.id === 'street' ? 'karma-street' : ''));
    if (done) {
      stCap.textContent = 'HISTORIA 6/6';
      stTxt.textContent = `Imperio UnderG completado (${G.story.cluesFound.length}/6 pistas) • Modo Libre`;
      stBoss.style.display = 'none';
    } else {
      stCap.textContent = `CAP. ${ch.num}/6`;
      stTxt.textContent = `${ch.shortTitle}: ${ch.objectiveText()}`;
      if (ch.duelReady()) {
        stBoss.style.display = 'inline-flex';
        stBoss.textContent = `⚔️ Duelo: ${ch.bossShort || ch.bossName}`;
        stBoss.onclick = () => startBossDuel(chIdx);
      } else {
        stBoss.style.display = 'none';
      }
    }
  }

  if (currentTab === 'shop' && !G.shopUnlocked) { const bb = document.getElementById('btn-buy-shop'); if (bb) bb.disabled = G.money.lt(getShopBuyCost()); }
  AdManager.syncVisibility();
}

let lastTime = performance.now(), uiAccum = 0, saveAccum = 0;
function gameLoop(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  if (!isTutorialPaused()) {
    if (G.feverTimer > 0) G.feverTimer = Math.max(0, G.feverTimer - dt);
    Object.keys(G.activeCooldowns).forEach(k => { if (G.activeCooldowns[k] > 0) G.activeCooldowns[k] = Math.max(0, G.activeCooldowns[k] - dt); });
    if (!G.shopUnlocked && G.suspicion > 0) G.suspicion = Math.max(0, G.suspicion - dt * 0.4);
    stepShop(dt);
  }

  stepAuction(dt);
  stepLockpick(dt);
  stepConfetti(dt);

  const mBox = document.getElementById('marcos-rpg-overlay');
  if (mBox && mBox.classList.contains('visible')) {
    drawPortrait(document.getElementById('marcos-portrait'), now / 1000, activeDecision ? activeDecision.speakerId : 'marcos', G.equippedSkins.avatar);
  }
  if (currentTab === 'hq') {
    drawLobbyScene(document.getElementById('hq-lobby-canvas'), now / 1000, G.prestigeCount % ERAS.length);
  }

  uiAccum += dt;
  if (uiAccum >= 0.14) {
    uiAccum = 0;
    if (currentTab === 'auctions' && !AUC.active && G.tutorialStep === 0 && !G.tutorialDismissed && !dynamicTip) {
      G.tutorialStep = 1; renderMarcos();
    }
    updateUI();
    updateGuidePointer();
    if (AUC.active) { updateArenaDynamicUI(); if (Object.values(G.activeCooldowns).some(v => v > 0)) renderArenaStatic(); }
    if (currentTab === 'hq') renderHQ();
    if (currentTab === 'auctions' && !AUC.active) document.getElementById('bailout-auc').classList.toggle('visible', needsBailout());
  }

  saveAccum += dt;
  if (saveAccum >= 10) { saveAccum = 0; saveGame(true); }
  requestAnimationFrame(gameLoop);
}

// ARRANQUE
loadGame();
applyEraTheme();
renderHQ();
drawLobbyScene(document.getElementById('hq-lobby-canvas'), 0, G.prestigeCount % ERAS.length);
renderLocations();
renderShop();
renderMarcos();
updateUI();
AdManager.syncVisibility();
MusicManager.play('lobby');
requestAnimationFrame(gameLoop);
