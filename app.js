/* Knäppa kulan — klassisk kul-lek (spela kula / ring). Barn 4–7 år.
   Kulorna ligger i en kritad ring på grusplanen. Barnet håller på sin kula,
   drar bakåt så att gummibandet spänns och släpper: bandet slungar kulan mot
   ringen, och de kulor som far ut ur ringen har man vunnit. Kraften är
   spännets längd (stoppsträcka = fart / friktion, och farten sätts ur spännet),
   riktningen är den man spände i — slungat som ett gummiband, inte rakt fram.
   Rösten räknar kulorna som far ut och Kotten hejar. Inget kan förloras:
   en bom ger ett vänligt ord och nästa kula ligger redan i handen.
   Byggt för pekskärm (iPad), svensk röst, ingen förlust.
   Släktingar i serien: Sju stenar (rikta och släpp), Knäppa brickor (fingret
   mot en ring) — men ingen av dem laddar en fjäder och låter målet flytta sig. */
'use strict';

const cv = document.getElementById('c');
// Skolappar's snippet (class mode): a round is one ring (four, each further away – the levels);
// round_done sends the share of the round's shots that knocked a marble out
const report = (name, value) => window.skolappar?.event(name, value);
let rondSkott = 0;
const ctx = cv.getContext('2d');
const DPR = Math.min(window.devicePixelRatio || 1, 2);
let W = 0, H = 0, LAY = {};

const COL = {
  ink: '#3f3126', dim: '#6f6455', cream: '#fff8ec',
  dirt1: '#cbb78f', dirt2: '#b6a078', dirt3: '#8f7c58',
  grass1: '#8ab56a', grass2: '#5f8a49', grass3: '#4b7338',
  star: '#ffcf4a', starEdge: '#d99a1f',
  play: '#7fc47c', krita: '#fffdf4',
  band: '#e0534d', bandD: '#9c3029', bandL: '#f4908a',
  trad: '#d9a35f', tradD: '#a8762f'
};
const MARB = ['#5aa9dd', '#7fc47c', '#f2a04a', '#e08ba8', '#9d7fe0', '#e0534d', '#3fbdb0', '#c9a24a'];
const ORD = ['Ett!', 'Två!', 'Tre!', 'Fyra!', 'Fem!', 'Sex!', 'Sju!', 'Åtta!'];

const KD = 4.0;                 // friktion för skjutkulan: stoppsträcka = fart / KD
const KDT = 3.1;                // friktion för målkulorna (de rullar lite kortare)
const STRETCH = 2.35;           // bandet slungar kulan 2,35 gånger så långt som man spänt
const RACK = STRETCH - 1;       // ...alltså 1,35 gånger spännet räknat från hemmapricken
const SLUTFART = 20;            // under detta står kulan still
const MINSVEP = 16;             // kortare spänn än så räknas inte
const VANTAT = 11;              // så länge utan skott innan hjälplinjen tänds
const RUNDOR = 4;

const CFG = [
  { n: 5, frac: 0.58, grad: -14, rr: 1.00 },
  { n: 6, frac: 0.70, grad: -26, rr: 1.00 },
  { n: 7, frac: 0.80, grad: -6,  rr: 0.98 },
  { n: 8, frac: 0.90, grad: -20, rr: 0.96 }
];
const FEST = { n: 8, frac: 0.74, grad: -12, rr: 0.98 };
const POS = [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0], [0, -2], [2, 0], [0, 2]];

const G = {
  mode: 'intro',                        // intro | spel | fest
  fas: 'klar',                          // klar | rull
  runda: 0, stars: 0, cfg: CFG[0],
  peg: { x: 0, y: 0 },
  skott: { x: 0, y: 0, vx: 0, vy: 0, r: 12, nx: 0, ny: 0, farg: 0 },
  ring: { x: 0, y: 0, r: 60 },
  mal: [],                              // {x,y,vx,vy,r,ix,iy,ute,nx,ny,farg}
  antal: 5, ute: 0, uteNu: 0, rundaKlar: false,
  drag: null, spann: 0, miss: 0, hint: false, vanta: 0,
  felRiktning: false, forKort: false, vantarDom: false, skottIRing: false,
  hem: null, msg: '', msgT: 0,
  pop: [], confetti: [], t: 0, queue: [], rullT: 0, knakT: 0
};

/* ---------- ljud ---------- */
let audioCtx = null;
function unlockAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}
function tone(f, dur, vol, type, slide, delay) {
  if (!audioCtx) return;
  const t0 = audioCtx.currentTime + (delay || 0);
  try {
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(50, slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.14, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) {}
}
function say(text, nu) {
  if (window.__rost && window.__rost(text, !!nu)) return; // röst från Shipholm
}
function pling() { tone(880, 0.14, 0.13, 'sine', 1240); tone(1320, 0.18, 0.09, 'sine', 1600, 0.07); }
function utLjud() { tone(700, 0.09, 0.10, 'triangle', 1020); tone(1050, 0.15, 0.07, 'sine', 1400, 0.06); }
function knuff() { tone(300, 0.13, 0.09, 'triangle', 190); }
function klick() { tone(560, 0.07, 0.10, 'square', 320); }
function lyft() { tone(340, 0.08, 0.05, 'sine', 480); }
function knak(f) { tone(110 + f * 150, 0.06, 0.018 + f * 0.03, 'sawtooth', 90 + f * 120); }
function snapp() { tone(920, 0.10, 0.13, 'square', 170); }
function rullLjud() { tone(150, 0.16, 0.04, 'triangle', 120); }
function studs() { tone(520, 0.06, 0.06, 'square', 380); }
function festLjud() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 0.10, 'sine', f * 1.01, i * 0.11)); }

/* ---------- layout ---------- */
function layout() {
  W = Math.max(300, window.innerWidth);
  H = Math.max(320, window.innerHeight);
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px';
  cv.style.height = H + 'px';

  const land = W > H;
  const topPad = land ? Math.max(58, H * 0.125) : Math.max(86, H * 0.115);
  const botPad = Math.max(12, H * 0.03);
  const pad = Math.max(10, Math.min(W, H) * 0.024);

  const field = { x0: pad, y0: topPad, x1: W - pad, y1: H - botPad };
  field.w = field.x1 - field.x0;
  field.h = field.y1 - field.y0;

  const ballR = Math.max(9, Math.min(21, Math.min(W, H) * 0.026));
  const maxPull = Math.min(W, H) * 0.27;
  const peg = {
    x: maxPull + ballR * 1.7 + 10,
    y: Math.min(field.y1 - ballR * 2.0, H - maxPull - ballR * 1.7 - 8)
  };
  const ringR = Math.max(28, Math.min(76, Math.min(W, H) * 0.085));

  LAY = {
    land: land, topPad: topPad, botPad: botPad, pad: pad, field: field,
    ballR: ballR, peg: peg, maxPull: maxPull, reach: maxPull * RACK, ringR: ringR,
    kWidth: Math.max(58, Math.min(W, H) * 0.145)
  };
  LAY.kx = W - LAY.kWidth * 0.62 - 6;
  LAY.ky = H - botPad - 2;
  LAY.speaker = { r: Math.max(23, Math.min(W, H) * 0.043), x: 0, y: topPad * 0.45 };
  LAY.speaker.x = 88 + LAY.speaker.r + 6;
  LAY.stars = { x: W - 16, y: topPad * 0.45, r: Math.max(8, Math.min(14, Math.min(W, H) * 0.019)) };
  const r = Math.max(34, Math.min(W, H) * 0.072);
  const fsI = Math.max(19, Math.min(W, H) * 0.050);   // startskärmens textstorlek (som i drawIntro)
  /* "Börja"-lappen under knappen ska få plats på skärmen */
  LAY.btn = { x: W * 0.5, y: Math.min(H - botPad - r - 14, H - 8 - fsI * 1.05 - r * 1.02), r: r };

  /* intro-skärmen: en liten ring på sin egen hage */
  LAY.iR = Math.max(60, Math.min(W * 0.26, (field.h * 0.58) * 0.30));
  LAY.icx = W * 0.54;
  LAY.icy = topPad + field.h * 0.34;
  LAY.iKx = Math.max(LAY.kWidth * 0.55, W * 0.13);
  LAY.iKy = topPad + field.h * 0.62;
  LAY.iPeg = { x: LAY.icx - LAY.iR * 1.35, y: LAY.icy + LAY.iR * 0.78 };
  LAY.titleY = Math.min(H * 0.80, LAY.iKy + LAY.kWidth * 0.28);

  placeraOm();
  if (G.fas === 'klar' && !G.drag && !G.hem) kulaTillHem();
}

function placeraOm() {                  // ringen, kulorna och skjutkulan följer layouten
  const f = LAY.field, cfg = G.cfg;
  const a = (cfg.grad || 0) * Math.PI / 180;
  const d = (cfg.frac || 0.5) * LAY.reach;
  const r0 = LAY.ringR * (cfg.rr || 1);
  const cx = LAY.peg.x + Math.cos(a) * d;
  const cy = LAY.peg.y + Math.sin(a) * d;
  G.ring = {
    x: Math.max(f.x0 + r0, Math.min(f.x1 - r0, cx)),
    y: Math.max(f.y0 + r0 * 0.95, Math.min(f.y1 - r0 * 0.95, cy)),
    r: r0
  };
  G.peg.x = LAY.peg.x; G.peg.y = LAY.peg.y;

  const step = G.ring.r * 0.32;
  G.mal = (G.mal || []).map((m, i) => {
    const p = POS[i % POS.length];
    m.r = LAY.ballR * 0.86;
    if (!m.ute) {
      m.x = G.ring.x + p[0] * step;
      m.y = G.ring.y + p[1] * step;
    } else {
      m.x = f.x0 + m.nx * f.w;
      m.y = f.y0 + m.ny * f.h;
    }
    return m;
  });
  G.mal.forEach(m => { m.nx = (m.x - f.x0) / f.w; m.ny = (m.y - f.y0) / f.h; });

  G.skott.r = LAY.ballR;
  if (G.fas !== 'rull' && !G.drag && !G.hem) kulaTillHem();
  LAY.hudX = G.ring.x;                 // (behålls för testkroken)
}

function kulaTillHem() {
  const b = LAY.peg, f = LAY.field;
  G.skott.x = b.x; G.skott.y = b.y;
  G.skott.vx = 0; G.skott.vy = 0;
  G.skott.nx = (b.x - f.x0) / f.w;
  G.skott.ny = (b.y - f.y0) / f.h;
  G.spann = 0;
}

/* ---------- spel ---------- */
function schedule(fn, delay) { G.queue.push({ t: delay, fn: fn }); }
function meddela(text, tid) { G.msg = text; G.msgT = tid == null ? 3 : tid; }

function malPlatser(n) {
  const ut = [];
  for (let i = 0; i < n; i++) {
    const p = POS[i % POS.length];
    ut.push({ ix: p[0], iy: p[1], x: 0, y: 0, vx: 0, vy: 0, r: LAY.ballR * 0.86,
              ute: false, nx: 0, ny: 0, farg: (i + G.runda) % MARB.length });
  }
  return ut;
}

function nyRunda(idx) {
  G.runda = idx;
  G.cfg = CFG[idx];
  G.fas = 'klar';
  G.antal = G.cfg.n;
  G.ute = 0; G.uteNu = 0; G.rundaKlar = false;
  G.miss = 0; G.hint = false; G.vanta = 0; G.hem = null;
  G.vantarDom = false;
  G.mal = malPlatser(G.cfg.n);
  layout();
  kulaTillHem();
  const ms = ['Spänn och släpp!', 'Nu ligger ringen längre bort!',
              'Fler kulor i ringen!', 'Sista rundan — alla åtta kulorna!'][idx];
  meddela(ms, 4);
  say(ms);
  rondSkott = 0;
  report('level', idx + 1);
  report('round_start');
}

function startGame() {
  G.mode = 'spel';
  G.stars = 0;
  G.confetti = [];
  G.queue = [];
  nyRunda(0);
}

function nyFest() {
  G.fas = 'klar';
  G.cfg = FEST;
  G.antal = FEST.n;
  G.ute = 0; G.uteNu = 0; G.rundaKlar = false;
  G.miss = 0; G.hint = false; G.hem = null;
  G.vantarDom = false;
  G.mal = malPlatser(FEST.n);
  layout();
  kulaTillHem();
  meddela('Skjut hur många kulor du vill!', 3);
}

function tillFest() {
  G.mode = 'fest';
  G.queue = [];
  G.confetti = [];
  G.stars = RUNDOR;
  G.msg = 'Bra jobbat!';
  G.msgT = 4;
  say('Bra jobbat! Nu får du knäppa hur många kulor du vill!');
  festLjud();
  konfetti(26);
  schedule(nyFest, 1.5);
}

function konfetti(n) {
  for (let i = 0; i < n; i++) {
    G.confetti.push({
      x: W * (0.15 + Math.random() * 0.7), y: -20 - Math.random() * H * 0.3,
      vx: (Math.random() - 0.5) * 40, vy: 60 + Math.random() * 90,
      r: 4 + Math.random() * 6, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 6,
      col: MARB[i % MARB.length]
    });
  }
}

/* ---------- skottet ---------- */
function skjut() {
  const dx = G.peg.x - G.skott.x, dy = G.peg.y - G.skott.y;
  const l = Math.hypot(dx, dy);
  if (l < MINSVEP) return false;
  const ux = dx / l, uy = dy / l;
  G.skott.vx = ux * l * STRETCH * KD;
  G.skott.vy = uy * l * STRETCH * KD;
  G.fas = 'rull';
  if (G.mode === 'spel') rondSkott++;
  G.rullT = 0;
  G.uteNu = 0;
  G.spann = 0;
  G.drag = null;
  /* hur skottet låg till, för det vänliga ordet efteråt */
  const rx = G.ring.x - G.peg.x, ry = G.ring.y - G.peg.y, rd = Math.hypot(rx, ry) || 1;
  G.felRiktning = (ux * rx + uy * ry) / rd < 0.34;
  G.forKort = (l * RACK) < Math.max(12, rd - G.ring.r * 0.95);
  snapp(); rullLjud();
  return true;
}

function slapp(p) {
  const d = G.drag;
  if (!d) return;
  if (p) { G.drag.x = p.x; G.drag.y = p.y; ror(p); }
  const l = G.spann;
  G.drag = null;
  if (G.fas !== 'klar') return;
  if (l < MINSVEP) {
    klick();
    meddela('Dra kulan bakåt och släpp!', 2.6);
    say('Dra kulan bakåt och släpp!');
    kulaTillHem();
    return;
  }
  skjut();
}

function domStopp() {
  const k = G.skott, f = LAY.field;
  k.vx = 0; k.vy = 0;
  G.fas = 'klar';
  k.nx = (k.x - f.x0) / f.w;
  k.ny = (k.y - f.y0) / f.h;
  G.skottIRing = Math.hypot(k.x - G.ring.x, k.y - G.ring.y) <= G.ring.r - k.r * 0.4;
  G.vantarDom = true;
  /* domen kommer först när målkulorna slutat rulla — de kan rulla ut efter skottet */
  schedule(dom, 0.75);
  schedule(hemKula, 0.95);
}

function dom() {
  G.vantarDom = false;
  if (G.rundaKlar) return;
  if (G.uteNu > 0) {
    if (G.skottIRing) {
      meddela('Din kula ligger kvar i ringen!', 2.8);
      say('Din kula ligger kvar i ringen!');
      G.pop.push({ x: G.skott.x, y: G.skott.y, t: 0.5, gron: true });
    } else {
      meddela('Bra!', 1.6);
    }
    return;
  }
  G.miss++;
  if (G.mode === 'spel') report('hint');
  if (G.miss >= 2) G.hint = true;
  if (G.felRiktning) {
    meddela('Nästan! Dra bakåt, bort från ringen.', 3);
    say('Nästan! Dra bakåt, bort från ringen.');
  } else if (G.forKort) {
    meddela('Nästan! Spänn lite mer.', 2.6);
    say('Nästan! Spänn lite mer.');
  } else {
    meddela('Oj! Den rullade förbi ringen.', 2.8);
    say('Oj! Den rullade förbi ringen.');
  }
}

function hemKula() {
  if (G.hem) return;
  if (G.drag) { schedule(hemKula, 0.35); return; }   // barnet spänner redan igen
  G.hem = { t: 0.42, x0: G.skott.x, y0: G.skott.y };
}

function utUrRingen(m) {
  m.ute = true;
  G.ute++;
  G.uteNu++;
  utLjud();
  G.pop.push({ x: m.x, y: m.y, t: 0.5 });
  G.pop.push({ x: m.x, y: m.y, t: 0.75, sent: true });
  say(ORD[Math.min(G.ute, ORD.length) - 1]);
  if (!G.rundaKlar && G.ute >= G.antal) {
    G.rundaKlar = true;
    schedule(rundaKlar, 0.6);
  }
}

function rundaKlar() {
  pling(); festLjud();
  konfetti(14);
  if (G.mode === 'fest') {
    meddela('Alla kulorna är ute igen! Bra!', 3);
    say('Alla kulorna är ute igen! Bra!');
    schedule(nyFest, 2.4);
    return;
  }
  G.stars = Math.min(RUNDOR, G.stars + 1);
  report('round_done', rondSkott ? Math.round(100 * Math.max(0, rondSkott - G.miss) / rondSkott) : 100);
  meddela('Alla kulorna är ute ur ringen! Bra!', 3);
  say('Alla kulorna är ute ur ringen! Bra!');
  schedule(function () {
    if (G.runda >= RUNDOR - 1) tillFest();
    else nyRunda(G.runda + 1);
  }, 2.2);
}

/* ---------- fysik ---------- */
function stegSkott(dt) {
  const k = G.skott, f = LAY.field;
  k.x += k.vx * dt;
  k.y += k.vy * dt;
  const d = Math.exp(-KD * dt);
  k.vx *= d; k.vy *= d;

  if (k.x < f.x0 + k.r) { k.x = f.x0 + k.r; k.vx = Math.abs(k.vx) * 0.35; studs(); }
  if (k.x > f.x1 - k.r) { k.x = f.x1 - k.r; k.vx = -Math.abs(k.vx) * 0.35; studs(); }
  if (k.y < f.y0 + k.r) { k.y = f.y0 + k.r; k.vy = Math.abs(k.vy) * 0.35; studs(); }
  if (k.y > f.y1 - k.r) { k.y = f.y1 - k.r; k.vy = -Math.abs(k.vy) * 0.35; studs(); }

  G.mal.forEach(function (m) {
    if (m.ute) return;
    const dx = m.x - k.x, dy = m.y - k.y;
    const dd = Math.hypot(dx, dy), min = m.r + k.r;
    if (dd < min && dd > 0.001) {
      const nx = dx / dd, ny = dy / dd;
      k.x = m.x - nx * min; k.y = m.y - ny * min;
      const vn1 = k.vx * nx + k.vy * ny, vn2 = m.vx * nx + m.vy * ny;
      if (vn1 - vn2 > 0) {
        const p = (1 + 0.86) / 2 * (vn1 - vn2);
        k.vx -= p * nx; k.vy -= p * ny;
        m.vx += p * nx; m.vy += p * ny;
        knuff();
        G.pop.push({ x: m.x - nx * m.r, y: m.y - ny * m.r, t: 0.26 });
      }
    }
  });

  const fart = Math.hypot(k.vx, k.vy);
  if (fart < SLUTFART) { domStopp(); return; }

  G.rullT = (G.rullT || 0) + dt;
  if (G.rullT > 0.22) { G.rullT = 0; rullLjud(); }
}

function stegMal(m, dt) {
  const f = LAY.field;
  const fart = Math.hypot(m.vx, m.vy);
  if (fart < 2) {
    m.vx = 0; m.vy = 0;
    /* en kula som stannat utanför ringen räknas ändå som ut */
    if (!m.ute && Math.hypot(m.x - G.ring.x, m.y - G.ring.y) > G.ring.r + m.r * 0.55) utUrRingen(m);
    return;
  }
  m.x += m.vx * dt;
  m.y += m.vy * dt;
  const d = Math.exp(-KDT * dt);
  m.vx *= d; m.vy *= d;

  if (m.x < f.x0 + m.r) { m.x = f.x0 + m.r; m.vx = Math.abs(m.vx) * 0.45; }
  if (m.x > f.x1 - m.r) { m.x = f.x1 - m.r; m.vx = -Math.abs(m.vx) * 0.45; }
  if (m.y < f.y0 + m.r) { m.y = f.y0 + m.r; m.vy = Math.abs(m.vy) * 0.45; }
  if (m.y > f.y1 - m.r) { m.y = f.y1 - m.r; m.vy = -Math.abs(m.vy) * 0.45; }

  /* kulor som stöter i varandra inne i ringen */
  G.mal.forEach(function (o) {
    if (o === m) return;
    const dx = o.x - m.x, dy = o.y - m.y;
    const dd = Math.hypot(dx, dy), min = o.r + m.r;
    if (dd < min && dd > 0.001) {
      const nx = dx / dd, ny = dy / dd;
      m.x = o.x - nx * min; m.y = o.y - ny * min;
      const vn1 = m.vx * nx + m.vy * ny, vn2 = o.vx * nx + o.vy * ny;
      if (vn1 - vn2 > 0) {
        const p = (1 + 0.82) / 2 * (vn1 - vn2);
        m.vx -= p * nx; m.vy -= p * ny;
        o.vx += p * nx; o.vy += p * ny;
        studs();
      }
    }
  });

  m.nx = (m.x - f.x0) / f.w;
  m.ny = (m.y - f.y0) / f.h;
  if (!m.ute && Math.hypot(m.x - G.ring.x, m.y - G.ring.y) > G.ring.r + m.r * 0.55) utUrRingen(m);
}

/* ---------- update ---------- */
function update(dt) {
  G.t += dt;
  if (G.msgT > 0) G.msgT = Math.max(0, G.msgT - dt);
  for (let i = G.queue.length - 1; i >= 0; i--) {
    G.queue[i].t -= dt;
    if (G.queue[i].t <= 0) { const f = G.queue[i].fn; G.queue.splice(i, 1); try { f(); } catch (e) {} }
  }
  G.pop.forEach(function (p) { p.t -= dt; });
  G.pop = G.pop.filter(function (p) { return p.t > 0; });
  G.confetti.forEach(function (c) {
    c.vy += 60 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
    if (c.y > H + 20) { c.y = -20; c.x = W * (0.1 + Math.random() * 0.8); c.vy = 60 + Math.random() * 90; }
    /* Skolappars Kotten-knapp sitter i hörnet uppe till vänster: konfettin faller förbi det */
    if (c.y < 92 && c.x < 92) { c.x = 92; c.vx = Math.abs(c.vx); }
  });

  if (G.fas === 'rull') stegSkott(dt);
  G.mal.forEach(function (m) { stegMal(m, dt); });

  /* kulan vandrar tillbaka till hemmapricken */
  if (G.hem) {
    G.hem.t -= dt;
    const p = Math.max(0, Math.min(1, 1 - G.hem.t / 0.42));
    const e = p * p * (3 - 2 * p);
    G.skott.x = G.hem.x0 + (LAY.peg.x - G.hem.x0) * e;
    G.skott.y = G.hem.y0 + (LAY.peg.y - G.hem.y0) * e;
    if (G.hem.t <= 0) { G.hem = null; kulaTillHem(); }
  }

  /* hjälplinjen efter en stund utan skott */
  if (G.mode !== 'intro' && G.fas === 'klar' && !G.drag && !G.hem && !G.rundaKlar) {
    G.vanta += dt;
    if (G.vanta > VANTAT && !G.hint) {
      G.hint = true;
      if (G.mode === 'spel') report('hint');
      meddela('Dra bakåt — bort från ringen!', 3);
      say('Dra kulan bakåt och släpp!', true);
    }
  } else {
    G.vanta = 0;
  }
}

/* ---------- ritning ---------- */
function rr(x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}
function text(str, x, y, size, col, weight) {
  ctx.font = (weight || 800) + ' ' + Math.round(size) + 'px "Trebuchet MS", ui-rounded, system-ui, sans-serif';
  ctx.fillStyle = col || COL.cream;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function measure(str, size, weight) {
  ctx.font = (weight || 800) + ' ' + Math.round(size) + 'px "Trebuchet MS", ui-rounded, system-ui, sans-serif';
  return ctx.measureText(str).width;
}
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function drawGras() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COL.grass1); g.addColorStop(1, COL.grass3);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(60,100,48,0.42)';
  ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 24; i++) {
    const gx = ((i * 271) % 983) / 983 * W;
    const gy = ((i * 419 + 53) % 977) / 977 * H;
    for (let j = -1; j <= 1; j++) {
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + j * 5, gy - 8, gx + j * 9, gy - 15);
      ctx.stroke();
    }
  }
}

function drawGrusplan(f) {
  ctx.save();
  const g = ctx.createLinearGradient(0, f.y0, 0, f.y1);
  g.addColorStop(0, COL.dirt1); g.addColorStop(1, COL.dirt3);
  ctx.fillStyle = g;
  rr(f.x0, f.y0, f.w, f.h, Math.min(f.w, f.h) * 0.09);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,248,236,0.42)';
  ctx.lineWidth = Math.max(2.5, Math.min(W, H) * 0.006);
  rr(f.x0 + 5, f.y0 + 5, f.w - 10, f.h - 10, Math.min(f.w, f.h) * 0.08);
  ctx.stroke();
  ctx.fillStyle = 'rgba(120,102,72,0.42)';
  for (let i = 0; i < 46; i++) {
    const px = f.x0 + (((i * 977) % 809) / 809) * f.w;
    const py = f.y0 + (((i * 613 + 41) % 883) / 883) * f.h;
    ctx.beginPath();
    ctx.ellipse(px, py, 1.5 + (i % 3) * 0.9, 1.1 + (i % 2) * 0.7, i * 0.7, 0, 6.283);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,248,236,0.28)';
  for (let i = 0; i < 26; i++) {
    const px = f.x0 + (((i * 337 + 87) % 811) / 811) * f.w;
    const py = f.y0 + (((i * 521 + 13) % 877) / 877) * f.h;
    ctx.beginPath();
    ctx.arc(px, py, 1.2 + (i % 2) * 0.6, 0, 6.283);
    ctx.fill();
  }
  ctx.restore();
}

/* den kritade ringen — vit krita i tre drag, som på en skolgård */
function drawKritRing(x, y, r, ton) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,253,244,' + (ton == null ? 0.92 : ton) + ')';
  ctx.lineWidth = Math.max(2.5, r * 0.055);
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.88, 0, 0, 6.283); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,253,244,0.35)';
  ctx.lineWidth = Math.max(2, r * 0.035);
  ctx.beginPath(); ctx.ellipse(x, y, r * 1.06, r * 0.93, 0.25, 0.4, 5.4); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, y, r * 1.02, r * 0.90, -0.5, 2.1, 6.1); ctx.stroke();
  /* kritdamm innanför kanten */
  ctx.fillStyle = 'rgba(255,253,244,0.10)';
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.96, r * 0.84, 0, 0, 6.283); ctx.fill();
  ctx.restore();
}

/* hemmapricken: ett kritkryss och två träpinnar bandet sitter i */
function drawHemPrick(skott) {
  const p = LAY.peg;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,253,244,0.60)';
  ctx.lineWidth = Math.max(2, LAY.ballR * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x - LAY.ballR * 1.5, p.y - LAY.ballR * 1.5);
  ctx.lineTo(p.x + LAY.ballR * 1.5, p.y + LAY.ballR * 1.5);
  ctx.moveTo(p.x + LAY.ballR * 1.5, p.y - LAY.ballR * 1.5);
  ctx.lineTo(p.x - LAY.ballR * 1.5, p.y + LAY.ballR * 1.5);
  ctx.stroke();
  ctx.restore();
}

function bandFaste() {                       // de två pinnarna bandet sitter i
  const k = G.skott, p = LAY.peg;
  let ux = k.x - p.x, uy = k.y - p.y;
  const l = Math.hypot(ux, uy);
  if (l < 1) { ux = G.ring.x - p.x; uy = G.ring.y - p.y; }
  const d = Math.hypot(ux, uy) || 1;
  const px = -uy / d, py = ux / d;           // tvärs spännriktningen
  const a = LAY.ballR * 1.5;
  return [{ x: p.x + px * a, y: p.y + py * a }, { x: p.x - px * a, y: p.y - py * a }];
}

function drawBand() {
  const k = G.skott, f = bandFaste();
  const l = Math.hypot(k.x - LAY.peg.x, k.y - LAY.peg.y);
  if (l < 3) return;
  ctx.save();
  ctx.lineCap = 'round';
  f.forEach(function (a) {
    ctx.strokeStyle = COL.bandD;
    ctx.lineWidth = Math.max(3, LAY.ballR * 0.34);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(k.x, k.y); ctx.stroke();
    ctx.strokeStyle = COL.bandL;
    ctx.lineWidth = Math.max(1.4, LAY.ballR * 0.15);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(k.x, k.y); ctx.stroke();
  });
  ctx.restore();
}

function drawPinnar() {
  const f = bandFaste();
  ctx.save();
  f.forEach(function (a) {
    ctx.fillStyle = COL.tradD;
    ctx.beginPath(); ctx.ellipse(a.x, a.y + LAY.ballR * 0.5, LAY.ballR * 0.30, LAY.ballR * 0.18, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = COL.trad;
    ctx.beginPath(); ctx.arc(a.x, a.y, LAY.ballR * 0.30, 0, 6.283); ctx.fill();
  });
  ctx.restore();
}

function drawKula(x, y, r, col, skugga, glans) {
  ctx.save();
  if (skugga !== false) {
    ctx.fillStyle = 'rgba(60,45,26,0.30)';
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.86, r * 0.95, r * 0.34, 0, 0, 6.283); ctx.fill();
  }
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.42, r * 0.12, x, y, r * 1.12);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.45, col);
  g.addColorStop(1, 'rgba(30,40,50,0.85)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = Math.max(1.2, r * 0.16);
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.46, r * 0.20, 0.9, 0, 6.283); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.40)';
  ctx.beginPath(); ctx.ellipse(x - r * 0.12, y + r * 0.10, r * 0.26, r * 0.12, -0.5, 0, 6.283); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,' + (glans ? 0.98 : 0.92) + ')';
  ctx.beginPath(); ctx.ellipse(x - r * 0.34, y - r * 0.38, r * (glans ? 0.30 : 0.24), r * (glans ? 0.22 : 0.17), -0.6, 0, 6.283); ctx.fill();
  ctx.restore();
}

/* målkulan: glaskula med vit kärna, så den syns mot gruset */
function drawMal(m) {
  if (!m.ute) {
    ctx.save();
    ctx.fillStyle = 'rgba(60,45,26,0.22)';
    ctx.beginPath(); ctx.ellipse(m.x, m.y + m.r * 0.86, m.r * 0.94, m.r * 0.32, 0, 0, 6.283); ctx.fill();
    ctx.restore();
  }
  drawKula(m.x, m.y, m.r, MARB[m.farg % MARB.length], !m.ute);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = Math.max(1, m.r * 0.14);
  ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 0.52, 0.6, 3.4); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.30)';
  ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 0.24, -2.6, 0.4); ctx.stroke();
  ctx.restore();
  if (m.ute) {                                  // vunna kulor har en liten stjärna
    ctx.save();
    ctx.fillStyle = 'rgba(255,207,74,0.95)';
    ctx.beginPath(); ctx.arc(m.x + m.r * 0.72, m.y - m.r * 0.72, Math.max(2.4, m.r * 0.26), 0, 6.283); ctx.fill();
    ctx.restore();
  }
}

function drawKotten(x, feetY, w, wave) {
  ctx.save();
  ctx.fillStyle = 'rgba(30,25,20,0.22)';
  ctx.beginPath(); ctx.ellipse(x, feetY + 1, w * 0.30, w * 0.09, 0, 0, 6.283); ctx.fill();
  ctx.restore();
  KOTTEN.drawAtFeet(ctx, x, feetY, w, { wave: wave ? 1 : 0 });
}

function drawPrickLinje(x1, y1, x2, y2, col, r) {
  const d = Math.hypot(x2 - x1, y2 - y1);
  const steg = Math.max(1, Math.floor(d / 20));
  ctx.save();
  ctx.fillStyle = col;
  for (let i = 0; i <= steg; i++) {
    const t = i / steg;
    ctx.beginPath();
    ctx.arc(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, r || 3.2, 0, 6.283);
    ctx.fill();
  }
  ctx.restore();
}

function starPath(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rr2 = i % 2 ? r * 0.46 : r;
    const px = x + Math.cos(a) * rr2, py = y + Math.sin(a) * rr2;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawHud() {
  const st = LAY.stars, r = st.r, gap = r * 2.4;
  for (let i = 0; i < RUNDOR; i++) {
    const x = st.x - r - (RUNDOR - 1 - i) * gap;
    starPath(x, st.y, r);
    if (i < G.stars) { ctx.fillStyle = COL.star; ctx.fill(); ctx.strokeStyle = COL.starEdge; }
    else { ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill(); ctx.strokeStyle = 'rgba(253,248,236,0.6)'; }
    ctx.lineWidth = Math.max(1.3, r * 0.18);
    ctx.stroke();
  }
  /* kul-prickar: fylld = kulan har farit ur ringen */
  const pr = Math.max(3.2, r * 0.42), pgap = pr * 3.0;
  const x0 = st.x - r - (RUNDOR - 1) * gap - r - 10 - (G.antal - 1) * pgap;
  const y = st.y + r * 2.7;
  for (let i = 0; i < G.antal; i++) {
    ctx.beginPath();
    ctx.arc(x0 + i * pgap, y, pr, 0, 6.283);
    if (i < G.ute) { ctx.fillStyle = COL.star; ctx.fill(); ctx.strokeStyle = COL.starEdge; }
    else { ctx.fillStyle = 'rgba(255,248,236,0.20)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,248,236,0.55)'; }
    ctx.lineWidth = Math.max(1.1, pr * 0.30);
    ctx.stroke();
  }

  const sp = LAY.speaker;
  ctx.save();
  ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r, 0, 6.283);
  ctx.fillStyle = 'rgba(255,248,236,0.92)'; ctx.fill();
  ctx.strokeStyle = 'rgba(63,49,38,0.18)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = COL.ink;
  const k = sp.r * 0.42;
  ctx.beginPath();
  ctx.moveTo(sp.x - k * 0.9, sp.y - k * 0.34);
  ctx.lineTo(sp.x - k * 0.42, sp.y - k * 0.34);
  ctx.lineTo(sp.x + k * 0.08, sp.y - k * 0.85);
  ctx.lineTo(sp.x + k * 0.08, sp.y + k * 0.85);
  ctx.lineTo(sp.x - k * 0.42, sp.y + k * 0.34);
  ctx.lineTo(sp.x - k * 0.9, sp.y + k * 0.34);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = COL.ink; ctx.lineWidth = Math.max(2, sp.r * 0.09); ctx.lineCap = 'round';
  for (let i = 1; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(sp.x + k * 0.18, sp.y, k * (0.34 + i * 0.30), -0.85, 0.85);
    ctx.stroke();
  }
  ctx.restore();

  if (G.msg && G.msgT > 0) {
    const starsLeft = st.x - r - (RUNDOR - 1) * gap - r - 6;
    const left = sp.x + sp.r + 10, room = starsLeft - left;
    let size = Math.max(12, Math.min(Math.min(W, H) * 0.036, 24));
    while (size > 11 && measure(G.msg, size) + size * 1.3 > room) size -= 1;
    const w = measure(G.msg, size) + size * 1.3;
    if (room > 74) {
      const x = left + room / 2;
      ctx.fillStyle = 'rgba(255,248,236,0.93)';
      rr(x - w / 2, st.y - size * 0.95, w, size * 1.9, size);
      ctx.fill();
      text(G.msg, x, st.y, size, COL.ink, 700);
    } else {
      const y2 = LAY.topPad * 0.45 + size * 2.6;
      ctx.fillStyle = 'rgba(255,248,236,0.93)';
      rr(W / 2 - w / 2, y2 - size * 0.95, w, size * 1.9, size);
      ctx.fill();
      text(G.msg, W / 2, y2, size, COL.ink, 700);
    }
  }
}

function aktuellFras() { return 'Dra kulan bakåt och släpp!'; }

function drawSpel() {
  drawGras();
  drawGrusplan(LAY.field);
  drawKritRing(G.ring.x, G.ring.y, G.ring.r, G.ute >= G.antal ? 0.55 : 0.92);

  G.mal.forEach(drawMal);

  drawHemPrick(G.skott);
  drawPinnar();

  /* spännet: bandet, förhandsvisningen och kulan */
  if (G.drag && G.spann > 2) {
    const k = G.skott, p = LAY.peg;
    const dx = p.x - k.x, dy = p.y - k.y, l = Math.hypot(dx, dy) || 1;
    const ux = dx / l, uy = dy / l;
    const resa = l * STRETCH;
    const ex = k.x + ux * resa, ey = k.y + uy * resa;
    drawBand();
    drawPrickLinje(k.x + ux * (k.r + 8), k.y + uy * (k.r + 8), ex - ux * k.r, ey - uy * k.r, 'rgba(255,248,236,0.80)');
    ctx.save();
    ctx.strokeStyle = 'rgba(255,207,74,0.90)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(ex, ey, Math.max(9, k.r * 0.82), 0, 6.283); ctx.stroke();
    const f = Math.min(1, l / LAY.maxPull);
    ctx.strokeStyle = 'rgba(' + Math.round(255) + ',' + Math.round(207 - f * 150) + ',' + Math.round(74 - f * 50) + ',0.95)';
    ctx.lineWidth = Math.max(3, k.r * 0.30);
    ctx.beginPath(); ctx.arc(k.x, k.y, k.r * (1.35 + f * 0.55), 0, 6.283); ctx.stroke();
    ctx.restore();
  } else if (G.drag) {
    drawBand();
  }

  /* hjälplinjen: spänn längs den här linjen, bort från ringen */
  if (G.fas === 'klar' && G.hint && !G.drag && !G.hem) {
    const p = LAY.peg;
    let ux = p.x - G.ring.x, uy = p.y - G.ring.y;
    const d = Math.hypot(ux, uy) || 1;
    ux /= d; uy /= d;
    drawPrickLinje(p.x, p.y, p.x + ux * LAY.maxPull * 0.92, p.y + uy * LAY.maxPull * 0.92, 'rgba(255,207,74,0.60)', 3.4);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,207,74,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x + ux * LAY.ballR * 2, p.y + uy * LAY.ballR * 2);
    ctx.lineTo(G.ring.x - ux * (G.ring.r + 10), G.ring.y - uy * (G.ring.r + 10));
    ctx.stroke();
    ctx.restore();
  }

  /* skjutkulan (eller den som far) */
  if (G.fas !== 'rull' && !G.drag && !G.hem && G.skott.x === LAY.peg.x) {
    /* stilla vid hemmapricken: bandet hänger löst */
  }
  drawKula(G.skott.x, G.skott.y, G.skott.r, '#3f74c4', true, G.drag ? false : true);

  drawKotten(LAY.kx, LAY.ky, LAY.kWidth, G.mode === 'fest' || G.ute > 0);

  G.pop.forEach(function (p) {
    const dur = p.sent ? 0.75 : 0.5;
    const t = 1 - p.t / dur;
    ctx.save();
    ctx.strokeStyle = p.gron ? 'rgba(140,240,150,' + (0.8 * (1 - t)) + ')' : 'rgba(255,248,236,' + (0.6 * (1 - t)) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 4, 14 + t * 40, 10 + t * 26, 0, 0, 6.283); ctx.stroke();
    ctx.restore();
  });

  if (G.mode === 'fest') {
    G.confetti.forEach(function (c) {
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
      ctx.fillStyle = c.col;
      ctx.fillRect(-c.r, -c.r * 0.6, c.r * 2, c.r * 1.2);
      ctx.restore();
    });
    const size = Math.max(14, Math.min(W, H) * 0.040);
    const w = measure('Bra jobbat!', size) + size * 2.2;
    ctx.fillStyle = 'rgba(255,248,236,0.95)';
    rr(W / 2 - w / 2, LAY.topPad * 0.16, w, size * 2, size);
    ctx.fill();
    text('Bra jobbat!', W / 2, LAY.topPad * 0.16 + size, size, COL.ink, 800);
    drawIgenKnapp();
  }
  drawHud();
}

function drawIgenKnapp() {
  const r = Math.max(32, Math.min(W, H) * 0.058);
  const cx = Math.max(r + 18, W * 0.10), cy = H - LAY.botPad - r - 14;
  const pu = 1 + 0.035 * Math.sin(G.t * 6.2);
  ctx.save();
  ctx.shadowColor = 'rgba(20,30,20,0.35)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  ctx.beginPath(); ctx.arc(cx, cy, r * pu, 0, 6.283);
  ctx.fillStyle = COL.play; ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.46, -0.6, 4.2);
  ctx.strokeStyle = COL.cream; ctx.lineWidth = r * 0.17; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath();
  const ax = cx + Math.cos(-0.6) * r * 0.46, ay = cy + Math.sin(-0.6) * r * 0.46;
  ctx.moveTo(ax - r * 0.16, ay - r * 0.20);
  ctx.lineTo(ax + r * 0.06, ay + r * 0.10);
  ctx.lineTo(ax - r * 0.28, ay + r * 0.14);
  ctx.closePath(); ctx.fillStyle = COL.cream; ctx.fill();
  G.igenBtn = { x: cx, y: cy, r: r * 1.2 };
}

function drawIntro() {
  drawGras();
  const R = LAY.iR;
  const f = { x0: LAY.icx - R * 1.9, y0: LAY.icy - R * 1.25, x1: LAY.icx + R * 1.5, y1: LAY.icy + R * 1.25 };
  f.w = f.x1 - f.x0; f.h = f.y1 - f.y0;
  drawGrusplan(f);
  drawKritRing(LAY.icx, LAY.icy, R * 0.72, 0.92);
  for (let i = 0; i < 5; i++) {
    const p = POS[i];
    drawMal({ x: LAY.icx + p[0] * R * 0.24, y: LAY.icy + p[1] * R * 0.24, r: LAY.ballR * 0.80, farg: i, ute: false });
  }
  /* bandet spänt med kulan — bilden av hur man gör */
  const pg = LAY.iPeg, k = { x: pg.x - R * 0.55, y: pg.y + R * 0.45, r: LAY.ballR };
  ctx.save();
  ctx.strokeStyle = COL.bandD; ctx.lineWidth = Math.max(3, LAY.ballR * 0.34); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(pg.x - LAY.ballR * 1.5, pg.y); ctx.lineTo(k.x, k.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(pg.x + LAY.ballR * 1.5, pg.y); ctx.lineTo(k.x, k.y); ctx.stroke();
  ctx.strokeStyle = COL.bandL; ctx.lineWidth = Math.max(1.4, LAY.ballR * 0.15);
  ctx.beginPath(); ctx.moveTo(pg.x - LAY.ballR * 1.5, pg.y); ctx.lineTo(k.x, k.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(pg.x + LAY.ballR * 1.5, pg.y); ctx.lineTo(k.x, k.y); ctx.stroke();
  ctx.restore();
  drawPrickLinje(k.x, k.y, LAY.icx - R * 0.7, LAY.icy + R * 0.4, 'rgba(255,248,236,0.72)', 3.2);
  drawKula(k.x, k.y, k.r, '#3f74c4', true, true);
  drawKotten(LAY.iKx, LAY.iKy, LAY.kWidth * 0.92, true);

  const fs = Math.max(19, Math.min(W, H) * 0.050);
  ctx.save();
  ctx.shadowColor = 'rgba(30,40,25,0.5)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 3;
  text('Knäppa kulan', W / 2, LAY.titleY, fs * 1.45, COL.cream, 800);
  text('Spänn bandet och knuffa ut kulorna', W / 2, LAY.titleY + fs * 1.12, fs * 0.62, 'rgba(255,248,236,0.95)', 600);
  ctx.restore();

  const b = LAY.btn, pu = 1 + 0.035 * Math.sin(G.t * 6.2);
  ctx.save();
  ctx.shadowColor = 'rgba(20,30,20,0.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.beginPath(); ctx.arc(b.x, b.y, b.r * pu, 0, 6.283);
  ctx.fillStyle = COL.play; ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(b.x - b.r * 0.24, b.y - b.r * 0.34);
  ctx.lineTo(b.x + b.r * 0.40, b.y);
  ctx.lineTo(b.x - b.r * 0.24, b.y + b.r * 0.34);
  ctx.closePath(); ctx.fillStyle = COL.cream; ctx.fill();
  const lw = measure('Börja', fs * 0.70) + fs * 1.2;
  ctx.fillStyle = 'rgba(255,248,236,0.92)';
  rr(W / 2 - lw / 2, b.y + b.r * 1.02, lw, fs * 1.05, fs * 0.52);
  ctx.fill();
  text('Börja', W / 2, b.y + b.r * 1.02 + fs * 0.52, fs * 0.66, COL.ink, 700);
  G.startBtn = { x: b.x, y: b.y, r: b.r * 1.15 };
}

function draw() {
  try {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (G.mode === 'intro') drawIntro();
    else drawSpel();
  } catch (e) {
    (window.__errs = window.__errs || []).push(String(e && e.message));
  }
}

/* ---------- inmatning ---------- */
function pos(e) {
  const r = cv.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function near(p, b) { return b && Math.hypot(p.x - b.x, p.y - b.y) < b.r; }

function ned(p) {
  unlockAudio();
  if (G.mode === 'intro') {
    if (near(p, G.startBtn)) { G.startBtn = null; startGame(); }
    return;
  }
  if (G.mode === 'fest' && near(p, G.igenBtn)) { G.igenBtn = null; startGame(); return; }
  if (near(p, { x: LAY.speaker.x, y: LAY.speaker.y, r: LAY.speaker.r * 1.25 })) {
    meddela(aktuellFras(), 3);
    say(aktuellFras(), true);
    return;
  }
  if (G.fas !== 'klar' || G.hem || G.drag || G.rundaKlar || G.vantarDom) return;
  const k = G.skott;
  if (Math.hypot(p.x - k.x, p.y - k.y) > k.r * 4.6) return;
  G.drag = { ox: p.x - k.x, oy: p.y - k.y, sx: k.x, sy: k.y, x: p.x, y: p.y };
  G.knakT = 0;
  lyft();
}
function ror(p) {
  if (!G.drag) return;
  G.drag.x = p.x; G.drag.y = p.y;
  let mx = p.x - G.drag.ox, my = p.y - G.drag.oy;
  const dx = mx - LAY.peg.x, dy = my - LAY.peg.y;
  const d = Math.hypot(dx, dy);
  if (d > LAY.maxPull) { mx = LAY.peg.x + dx / d * LAY.maxPull; my = LAY.peg.y + dy / d * LAY.maxPull; }
  mx = clamp(mx, LAY.ballR + 4, W - LAY.ballR - 4);
  my = clamp(my, LAY.field.y0 * 0.55, H - LAY.ballR - 4);
  G.skott.x = mx; G.skott.y = my;
  G.spann = Math.hypot(mx - LAY.peg.x, my - LAY.peg.y);
}
function upp(p) {
  if (G.drag) slapp(p);
}

/* spännljudet: bandet knakar medan det töjs */
function knakLjud(dt) {
  if (!G.drag || G.spann < LAY.ballR * 1.5) return;
  G.knakT = (G.knakT || 0) + dt;
  if (G.knakT > 0.13) {
    G.knakT = 0;
    knak(Math.min(1, G.spann / LAY.maxPull));
  }
}

cv.addEventListener('pointerdown', function (e) { e.preventDefault(); ned(pos(e)); }, { passive: false });
cv.addEventListener('pointermove', function (e) { e.preventDefault(); ror(pos(e)); }, { passive: false });
cv.addEventListener('pointerup', function (e) { e.preventDefault(); upp(pos(e)); }, { passive: false });
cv.addEventListener('pointercancel', function () { if (G.drag) { G.drag = null; kulaTillHem(); } });
window.addEventListener('resize', layout);
window.addEventListener('orientationchange', function () { setTimeout(layout, 250); });

/* ---------- loop ---------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  knakLjud(dt);
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
layout();
if (G.mal.length === 0) { G.mal = malPlatser(CFG[0].n); G.antal = CFG[0].n; placeraOm(); }
requestAnimationFrame(frame);

/* ---------- testkrok ---------- */
window.__kk = {
  state: function () {
    return {
      mode: G.mode, fas: G.fas, runda: G.runda, stars: G.stars,
      antal: G.antal, ute: G.ute, uteNu: G.uteNu, miss: G.miss, hint: G.hint,
      spann: Math.round(G.spann), drag: !!G.drag, hem: !!G.hem, rundaKlar: G.rundaKlar,
      felRiktning: G.felRiktning, forKort: G.forKort, msg: G.msg,
      skott: { x: Math.round(G.skott.x), y: Math.round(G.skott.y), fart: Math.round(Math.hypot(G.skott.vx, G.skott.vy)) },
      peg: { x: Math.round(G.peg.x), y: Math.round(G.peg.y) },
      ring: { x: Math.round(G.ring.x), y: Math.round(G.ring.y), r: Math.round(G.ring.r) },
      mal: G.mal.map(function (m) { return { x: Math.round(m.x), y: Math.round(m.y), ute: m.ute }; }),
      errs: (window.__errs || []).slice(-3)
    };
  },
  layout: function () { layout(); return LAY; },
  start: function () { startGame(); return G.fas; },
  fest: function () { tillFest(); return G.fas; },
  runda: function (i) { nyRunda(i); return G.fas; },
  ned: function (x, y) { ned({ x: x, y: y }); return G.fas; },
  ror: function (x, y) { ror({ x: x, y: y }); return G.fas; },
  upp: function (x, y) { upp({ x: x, y: y }); return G.fas; },
  /* spänn bandet len px i riktningen bort från ringen (+ grad) och släpp */
  spann: function (len, grad) {
    const p = LAY.peg, r = G.ring;
    let ux = p.x - r.x, uy = p.y - r.y;
    const d = Math.hypot(ux, uy) || 1;
    ux /= d; uy /= d;
    const a = (grad || 0) * Math.PI / 180;
    const px = ux * Math.cos(a) - uy * Math.sin(a);
    const py = ux * Math.sin(a) + uy * Math.cos(a);
    const l = len == null ? LAY.maxPull * 0.8 : len;
    window.__kk.ned(p.x, p.y);
    window.__kk.ror(p.x + px * l, p.y + py * l);
    const f = G.spann;
    window.__kk.upp(p.x + px * l, p.y + py * l);
    return { fas: G.fas, mattsPann: Math.round(f) };
  },
  /* skjut mot en målkula: välj riktning mot kulan, spänn så att kulan når dit */
  mot: function (i) {
    const m = G.mal[i || 0];
    const p = LAY.peg;
    let ux = m.x - p.x, uy = m.y - p.y;
    const d = Math.hypot(ux, uy) || 1;
    ux /= d; uy /= d;
    const l = Math.max(MINSVEP + 2, Math.min(LAY.maxPull, d / RACK));
    window.__kk.ned(p.x, p.y);
    window.__kk.ror(p.x - ux * l, p.y - uy * l);
    window.__kk.upp(p.x - ux * l, p.y - uy * l);
    return G.fas;
  },
  tick: function (n) { for (let i = 0; i < (n || 30); i++) { knakLjud(0.016); update(0.016); } return G.fas; },
  /* spela en hel runda: skjut mot den målkula som ligger närmast ringens kant */
  auto: function (varv) {
    let v = 0;
    const max = varv || 600;
    while (v++ < max) {
      if (G.mode !== 'intro' && G.fas === 'klar' && !G.drag && !G.hem && !G.rundaKlar && !G.vantarDom) {
        let bast = -1, bd = 1e9;
        G.mal.forEach(function (m, i) {
          if (m.ute) return;
          const d = Math.hypot(m.x - LAY.peg.x, m.y - LAY.peg.y);
          if (d < bd) { bd = d; bast = i; }
        });
        if (bast >= 0) window.__kk.mot(bast);
      }
      window.__kk.tick(20);
    }
    return G.fas;
  },
  rects: function () {
    try {
      return {
        W: W, H: H, land: LAY.land,
        field: { x0: Math.round(LAY.field.x0), y0: Math.round(LAY.field.y0), x1: Math.round(LAY.field.x1), y1: Math.round(LAY.field.y1) },
        peg: { x: Math.round(LAY.peg.x), y: Math.round(LAY.peg.y) },
        ring: { x: Math.round(G.ring.x), y: Math.round(G.ring.y), r: Math.round(G.ring.r) },
        ballR: Math.round(LAY.ballR), maxPull: Math.round(LAY.maxPull), reach: Math.round(LAY.reach),
        speaker: { x: Math.round(LAY.speaker.x), y: Math.round(LAY.speaker.y), r: Math.round(LAY.speaker.r) },
        stars: { x: Math.round(LAY.stars.x), y: Math.round(LAY.stars.y), r: Math.round(LAY.stars.r) },
        kotten: { x: Math.round(LAY.kx), y: Math.round(LAY.ky), w: Math.round(LAY.kWidth) },
        btn: { x: Math.round(LAY.btn.x), y: Math.round(LAY.btn.y), r: Math.round(LAY.btn.r) }
      };
    } catch (e) { return 'L_ null'; }
  }
};
