// v20: props pintados em vista de cima, no estilo dos tokens (Caeora/Forgotten Adventures):
// cada peça é uma forma com material (tábuas, madeira com veio, metal, pedra, tecido, folhas), chanfro iluminado de cima-esquerda
// (relevo tirado da máscara borrada), oclusão nas bordas, contorno escuro único no grupo e sombra de contato.
// Desenhados em 3× a resolução lógica (o jogo os reduz na tela) para não ficarem com cara de pixel art.
import { hash2, rgb, cv } from './gfx.js';

export const K = 3;
const LX = -0.6, LY = -0.8;
const TAU = Math.PI * 2;
function vn(x, y, s) { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); const a = hash2(x0, y0, s), b = hash2(x0 + 1, y0, s), c = hash2(x0, y0 + 1, s), d = hash2(x0 + 1, y0 + 1, s); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; }
function fbm(x, y, s, o = 3) { let t = 0, a = 1, n = 0, f = 1; for (let i = 0; i < o; i++) { t += a * vn(x * f, y * f, s + i * 17); n += a; a *= 0.5; f *= 2; } return t / n; }
export const O = [0, 0, 0];
const put = (C, t) => { O[0] = C[0] * t; O[1] = C[1] * t; O[2] = C[2] * t; };
const mix = (c, t) => { const C = typeof c === 'string' ? rgb(c) : c; O[0] += (C[0] - O[0]) * t; O[1] += (C[1] - O[1]) * t; O[2] += (C[2] - O[2]) * t; };

// ---------- materiais: (x, y) lógicos → O ----------
export const M = {
  madeira: (cor = '#5a3d26', ang = 0, s = 1) => { const C = rgb(cor), ca = Math.cos(ang), sa = Math.sin(ang); return (x, y) => { const u = x * ca + y * sa, v = -x * sa + y * ca; const n = fbm(u * 0.12, v * 0.9, 31 + s); const ve = 0.5 + 0.5 * Math.sin(v * 2.3 + n * 7); put(C, 0.7 + 0.32 * n + 0.12 * ve); if (vn(u * 0.5, v * 4, 33 + s) > 0.82) put(C, 0.55); }; },
  tabuas: (cor = '#5a3d26', larg = 4, ang = 0, s = 1) => { const C = rgb(cor), ca = Math.cos(ang), sa = Math.sin(ang); return (x, y) => { const u = x * ca + y * sa, v = -x * sa + y * ca; const i = Math.floor(v / larg), fv = v - i * larg; const n = fbm((u + i * 13) * 0.14, v * 1.1, 41 + s); const tom = 0.74 + 0.3 * hash2(i, s, 43) + 0.22 * (n - 0.5); put(C, tom + 0.08 * Math.sin(v * 3 + n * 6));
    if (fv < 0.5) put(C, 0.32); else if (fv < 0.9) put(C, tom * 0.8); else if (fv > larg - 0.5) put(C, tom * 1.12); const j = (u + hash2(i, s, 44) * 40) % 26; if (j < 0.45) put(C, 0.38); }; },
  metal: (cor = '#4a4a52', ferrugem = 0.25, s = 1) => { const C = rgb(cor); return (x, y) => { const n = fbm(x * 0.5, y * 0.5, 51 + s); put(C, 0.78 + 0.4 * n); if (vn(x * 2.5, y * 0.4, 53 + s) > 0.88) mix('#c8c8d0', 0.25); const r = fbm(x * 0.35, y * 0.35, 55 + s); if (r > 1 - ferrugem * 0.6) mix('#6a3a1e', (r - (1 - ferrugem * 0.6)) * 3); }; },
  pedra: (cor = '#5e5a62', s = 1) => { const C = rgb(cor); return (x, y) => { const n = fbm(x * 0.35, y * 0.35, 61 + s, 4); put(C, 0.72 + 0.45 * n); const h = hash2(Math.floor(x * 3), Math.floor(y * 3), 63 + s); if (h > 0.95) mix('#a8a4a0', 0.3); else if (h < 0.05) mix('#1a181c', 0.3); if (fbm(x * 0.2, y * 0.2, 65 + s) > 0.66) mix('#3a4428', 0.35); }; },
  tecido: (cor = '#6a2a24', s = 1) => { const C = rgb(cor); return (x, y) => { const n = fbm(x * 0.22, y * 0.22, 71 + s); put(C, 0.78 + 0.32 * n + 0.05 * (((Math.floor(x * 3) + Math.floor(y * 3)) & 1) ? 1 : -1)); }; },
  liso: (cor = '#888', s = 1) => { const C = rgb(cor); return (x, y) => put(C, 0.86 + 0.2 * fbm(x * 0.25, y * 0.25, 81 + s)); },
  folhas: (cor = '#2f4526', s = 1) => { const C = rgb(cor); return (x, y) => { const n = fbm(x * 0.42, y * 0.42, 91 + s, 4); const f = vn(x * 1.6, y * 1.6, 93 + s); put(C, 0.62 + 0.55 * n + 0.18 * (f - 0.5)); if (f > 0.86) mix('#8a9a5a', 0.25); }; },
  agua: (cor = '#0e1c22', s = 1) => { const C = rgb(cor); return (x, y) => { const n = fbm(x * 0.3, y * 0.3, 101 + s); put(C, 0.8 + 0.5 * n); if (vn(x * 1.2, y * 0.5, 103 + s) > 0.85) mix('#5a7a84', 0.35); }; },
  brasas: (s = 1) => (x, y) => { const n = fbm(x * 0.6, y * 0.6, 111 + s); O[0] = 30 + 40 * n; O[1] = 18 + 14 * n; O[2] = 14; if (n > 0.58) mix('#e8641a', (n - 0.58) * 3.2); if (n > 0.72) mix('#ffd070', (n - 0.72) * 3); },
};

// ---------- desfoque em caixa (relevo das peças) ----------
function caixa(src, W, H, r) { const t = new Float32Array(W * H), o = new Float32Array(W * H); const d = 2 * r + 1;
  for (let y = 0; y < H; y++) { let s = 0; for (let k = -r; k <= r; k++) s += src[y * W + Math.min(W - 1, Math.max(0, k))]; for (let x = 0; x < W; x++) { t[y * W + x] = s / d; s += src[y * W + Math.min(W - 1, x + r + 1)] - src[y * W + Math.max(0, x - r)]; } }
  for (let x = 0; x < W; x++) { let s = 0; for (let k = -r; k <= r; k++) s += t[Math.min(H - 1, Math.max(0, k)) * W + x]; for (let y = 0; y < H; y++) { o[y * W + x] = s / d; s += t[Math.min(H - 1, y + r + 1) * W + x] - t[Math.max(0, y - r) * W + x]; } }
  return o; }

// ---------- uma peça montada por partes ----------
export class Peca {
  constructor(w, h = w) { this.linha = 0.32; this.lw = w; this.lh = h; this.W = Math.round(w * K); this.H = Math.round(h * K); this.c = cv(this.W, this.H); this.x = this.c.getContext('2d'); }
  // forma(ctx): desenha e preenche em coordenadas lógicas; mat: material; o: { chanfro, relevo, ao, brilho, cupula, alfa }
  parte(forma, mat, o = {}) {
    const W = this.W, H = this.H, m = cv(W, H), mx = m.getContext('2d'); mx.scale(K, K); mx.fillStyle = '#fff'; mx.strokeStyle = '#fff'; mx.lineCap = 'round'; mx.lineJoin = 'round'; forma(mx);
    const md = mx.getImageData(0, 0, W, H).data, A = new Float32Array(W * H); let alg = false; for (let i = 0; i < W * H; i++) { A[i] = md[i * 4 + 3]; if (A[i]) alg = true; } if (!alg) return this;
    const r = Math.max(1, Math.round((o.chanfro ?? 1.6) * K)); const Hh = caixa(caixa(A, W, H, r), W, H, Math.max(1, r >> 1)); const rel = (o.relevo ?? 1) * r * 0.9 / 255, ao = o.ao ?? 0.3;
    const im = mx.createImageData(W, H), d = im.data; const cx = W / 2, cy = H / 2, cr = Math.min(W, H) / 2;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (A[i] < 2) continue;
      mat(x / K, y / K); const gx = Hh[i + 1] - Hh[i - 1], gy = Hh[i + W] - Hh[i - W]; let s = -(gx * LX + gy * LY) * rel; if (o.cupula) { const dx = (x - cx) / cr, dy = (y - cy) / cr; s += -(dx * LX + dy * LY) * o.cupula; }
      let f = (1 + Math.max(-0.6, Math.min(0.7, s))) * (1 - ao + ao * Math.min(1, Hh[i] / 255)); let r0 = O[0] * f, g0 = O[1] * f, b0 = O[2] * f;
      if (o.brilho && s > 0.18) { const k = Math.min(1, (s - 0.18) * 2.2) * o.brilho; r0 += (235 - r0) * k; g0 += (230 - g0) * k; b0 += (220 - b0) * k; }
      const q = i * 4; d[q] = r0; d[q + 1] = g0; d[q + 2] = b0; d[q + 3] = A[i] * (o.alfa ?? 1); }
    const t = cv(W, H); t.getContext('2d').putImageData(im, 0, 0);
    // linha interna (como a linework da FA): silhueta da peça um pouco dilatada, escura, por baixo dela
    const lw = (o.linha ?? this.linha) * K; if (lw > 0.2) { const sl = cv(W, H), sx = sl.getContext('2d'); sx.drawImage(t, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = 'rgba(12,9,10,0.85)'; sx.fillRect(0, 0, W, H); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; this.x.drawImage(sl, Math.cos(a) * lw, Math.sin(a) * lw); } }
    this.x.drawImage(t, 0, 0); return this;
  }
  // detalhes finos (linhas, rebites, brilhos) desenhados direto, em coordenadas lógicas
  traco(fn) { this.x.save(); this.x.scale(K, K); this.x.lineCap = 'round'; this.x.lineJoin = 'round'; fn(this.x); this.x.restore(); return this; }
  luz(cx, cy, r, cor = '255,150,50', a = 0.8) { return this.traco((x) => { x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${cor},${a})`); g.addColorStop(1, `rgba(${cor},0)`); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); }); }
  // luz de grupo (como as camadas Soft Light da FA): aresta de cima-esquerda clareia em tom quente, de baixo-direita escurece em tom frio
  iluminarGrupo(d = 1.4, quente = 0.3, frio = 0.4) {
    const W = this.W, H = this.H; const mk = (dx, dy, cor, a, modo) => { const t = cv(W, H), x = t.getContext('2d'); x.drawImage(this.c, 0, 0); x.globalCompositeOperation = 'destination-out'; x.drawImage(this.c, dx * K, dy * K); x.globalCompositeOperation = 'source-in'; x.fillStyle = cor; x.fillRect(0, 0, W, H); this.x.save(); this.x.globalAlpha = a; this.x.globalCompositeOperation = modo; this.x.drawImage(t, 0, 0); this.x.restore(); };
    mk(-LX * d, -LY * d, '#fff0d8', quente, 'soft-light'); mk(LX * d * 1.6, LY * d * 1.6, '#1a2448', frio, 'multiply'); return this;
  }
  // contorno escuro do grupo inteiro (como a "Border Effect" da FA) e sombra de contato; devolve o canvas com tamanho lógico em __lw/__lh
  fim({ contorno = 0.75, sombra = 0.32, dx = 0.9, dy = 1.4, cor = '#0c090b' } = {}) {
    const W = this.W, H = this.H, out = cv(W, H), o = out.getContext('2d'); const sil = cv(W, H), sx = sil.getContext('2d'); sx.drawImage(this.c, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = cor; sx.fillRect(0, 0, W, H);
    if (sombra) { o.globalAlpha = sombra; for (const [a, b] of [[0, 0], [0.5, 0.4], [-0.4, 0.6]]) o.drawImage(sil, (dx + a) * K, (dy + b) * K); o.globalAlpha = 1; }
    const R = contorno * K; if (R > 0) for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; o.drawImage(sil, Math.cos(a) * R, Math.sin(a) * R); }
    o.drawImage(this.c, 0, 0); out.__lw = this.lw; out.__lh = this.lh; return out;
  }
}
// formas
export const F = {
  ret: (x, y, w, h, r = 0) => (c) => { c.beginPath(); if (c.roundRect && r) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); c.fill(); },
  ell: (x, y, rx, ry = rx) => (c) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); },
  anel: (x, y, r1, r0) => (c) => { c.beginPath(); c.arc(x, y, r1, 0, TAU); c.arc(x, y, r0, 0, TAU, true); c.fill('evenodd'); },
  poli: (pts) => (c) => { c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); c.fill(); },
  linha: (x0, y0, x1, y1, w) => (c) => { c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); },
  varias: (...fs) => (c) => { for (const f of fs) f(c); },
};
// contorno irregular (pedras, copas): raio com ruído
const blob = (cx, cy, r, s, amp = 0.22, n = 14) => { const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = 1 + (hash2(i, s, 7) - 0.5) * 2 * amp; p.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k]); } return p; };
const polySuave = (pts) => (c) => { c.beginPath(); const n = pts.length; for (let i = 0; i < n; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % n]; const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; if (!i) c.moveTo(mx, my); else c.quadraticCurveTo(x0, y0, mx, my); } const [x0, y0] = pts[0], [x1, y1] = pts[1]; c.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2); c.closePath(); c.fill(); };
const rebites = (pts, r = 0.7) => (c) => { for (const [x, y] of pts) { c.fillStyle = '#16131a'; c.beginPath(); c.arc(x, y, r + 0.3, 0, TAU); c.fill(); c.fillStyle = '#8a8690'; c.beginPath(); c.arc(x - 0.2, y - 0.2, r * 0.7, 0, TAU); c.fill(); } };
const chama = (p, cx, cy, r, f, s = 1) => { p.traco((x) => { x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const a = hash2(i, f, 201 + s) * TAU, d = r * 0.35 * hash2(i, f, 203), rr = r * (0.35 + 0.35 * hash2(i, f, 205)); const g = x.createRadialGradient(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0, cx + Math.cos(a) * d, cy + Math.sin(a) * d, rr); g.addColorStop(0, 'rgba(255,220,140,0.9)'); g.addColorStop(0.4, 'rgba(255,130,40,0.6)'); g.addColorStop(1, 'rgba(200,40,10,0)'); x.fillStyle = g; x.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4); } }); };

// ---------- catálogo ----------
const MAD = '#4e3522', MAD_C = '#6a4a2e', FERRO = '#3e3c44', OURO = '#9a7a2a';
const cache = new Map();
export function prop(id, v = 0, f = 0, viz = {}) {
  const k = `${id}|${v}|${f}|${viz.h ? 1 : 0}${viz.v ? 1 : 0}${viz.n ? 1 : 0}${viz.s ? 1 : 0}${viz.w ? 1 : 0}${viz.e ? 1 : 0}${viz.outono ? 'o' : ''}${viz.morta ? 'm' : ''}`; let c = cache.get(k); if (c !== undefined) return c;
  const fn = CAT[id]; c = fn ? fn(v, f, viz) : null; cache.set(k, c); return c;
}
const CAT = {
  bauF: () => { const p = new Peca(32); p.parte(F.ret(5, 9, 22, 15, 1.5), M.tabuas(MAD, 3.6, 0, 2), { chanfro: 1.4 });
    for (const x of [8.5, 21]) p.parte(F.ret(x, 8.6, 2.6, 15.8, 0.5), M.metal(FERRO), { chanfro: 0.6, brilho: 0.4 }); p.parte(F.ret(5, 8.6, 22, 2.2, 0.6), M.metal(FERRO), { chanfro: 0.6, brilho: 0.3 });
    p.parte(F.ret(14, 18.5, 4, 5, 0.8), M.metal(OURO, 0.1), { chanfro: 0.6, brilho: 0.7 }); p.traco(rebites([[9.8, 12], [9.8, 21], [22.3, 12], [22.3, 21]], 0.5)); p.traco((x) => { x.fillStyle = '#0d0a08'; x.fillRect(15.5, 20.5, 1, 1.6); }); return p.fim(); },
  bauA: (v, f, viz) => bauAberto(true), bau_mundo: () => CAT.bauF(),
  placa: () => { const p = new Peca(32); p.parte(F.ret(14.8, 15, 2.6, 13, 0.6), M.madeira(MAD, Math.PI / 2, 3), { chanfro: 0.8 }); p.parte(F.ret(4.5, 6.5, 23, 11.5, 1.2), M.tabuas(MAD_C, 3.8, 0, 4), { chanfro: 1.3 });
    p.traco((x) => { x.strokeStyle = 'rgba(16,10,6,0.85)'; x.lineWidth = 0.8; for (const [a, b, y] of [[8, 22, 10], [8, 18, 13], [10, 24, 15.5]]) { x.beginPath(); x.moveTo(a, y); for (let t = a; t < b; t += 1.5) x.lineTo(t, y + (hash2(t | 0, y | 0, 9) - 0.5) * 1.2); x.stroke(); } }); p.traco(rebites([[6.2, 8.3], [26, 8.3], [6.2, 16.3], [26, 16.3]], 0.45)); return p.fim(); },
  barril: () => barril(16, 16, 11), toneis: () => { const p = new Peca(32); barrilEm(p, 10.5, 10.5, 8.5, 1); barrilEm(p, 21.5, 21, 8.5, 2); return p.fim(); },
  bigorna: () => { const p = new Peca(32); p.parte(F.ell(16, 18, 11, 10), M.madeira('#4a3222', 0, 5), { chanfro: 1.5, cupula: 0.2 }); p.traco((x) => { x.strokeStyle = 'rgba(20,12,8,0.5)'; x.lineWidth = 0.5; for (const r of [3, 5.5, 8]) { x.beginPath(); x.ellipse(16, 18, r, r * 0.9, 0, 0, TAU); x.stroke(); } });
    p.parte(F.poli([[5, 13], [10, 11.5], [26, 11.5], [27.5, 13.5], [27.5, 20], [26, 21.5], [12, 21.5], [10, 19], [6, 17]]), M.metal('#38363e', 0.1), { chanfro: 1.2, brilho: 0.6 }); p.parte(F.ret(13, 13.5, 13, 6, 0.6), M.metal('#4a4852', 0.05), { chanfro: 0.8, brilho: 0.8 }); return p.fim(); },
  braseiro: (v, f) => { const p = new Peca(32); p.parte(F.ell(16, 16, 11.5), M.metal('#33313a', 0.35), { chanfro: 1.6, brilho: 0.3 }); p.parte(F.ell(16, 16, 8.6), M.brasas(f), { chanfro: 2.2, relevo: -0.6, ao: 0.5 }); chama(p, 16, 15, 7.5, f); p.traco(rebites([0, 1, 2, 3, 4, 5].map((i) => [16 + Math.cos(i * TAU / 6) * 10.2, 16 + Math.sin(i * TAU / 6) * 10.2]), 0.5)); return p.fim(); },
  poco: () => { const p = new Peca(32); p.parte(F.anel(16, 16, 13.5, 8.2), pedrasArco(), { chanfro: 1.4 }); p.parte(F.ell(16, 16, 8.2), M.agua(), { chanfro: 2.5, relevo: -0.7, ao: 0.7 });
    p.parte(F.ret(2.5, 14.6, 27, 2.8, 0.6), M.madeira(MAD, 0, 6), { chanfro: 0.8 }); p.parte(F.ret(13.5, 18, 5, 4.4, 1), M.tabuas('#5a4030', 1.6, Math.PI / 2, 7), { chanfro: 0.7 }); p.traco((x) => { x.strokeStyle = '#9a8a6a'; x.lineWidth = 0.5; x.beginPath(); x.moveTo(16, 17.4); x.lineTo(16, 18.2); x.stroke(); }); return p.fim(); },
  tenda: () => { const p = new Peca(32); const C = [16, 16], cs = [[3, 3], [29, 3], [29, 29], [3, 29]]; const cores = ['#6a3a2a', '#5a3022', '#3e2018', '#4a2a1e']; const luzes = [1.12, 0.96, 0.7, 0.82];
    for (let i = 0; i < 4; i++) { const a = cs[i], b = cs[(i + 1) % 4]; const t = M.tecido(cores[i], i); p.parte(F.poli([a, b, C]), (x, y) => { t(x, y); const lst = Math.floor((x + y) / 4) % 2 ? 1 : 0.86; O[0] *= luzes[i] * lst; O[1] *= luzes[i] * lst; O[2] *= luzes[i] * lst; }, { chanfro: 0.6, relevo: 0.4 }); }
    p.traco((x) => { x.strokeStyle = 'rgba(12,8,6,0.6)'; x.lineWidth = 0.6; for (const c of cs) { x.beginPath(); x.moveTo(16, 16); x.lineTo(c[0], c[1]); x.stroke(); } }); p.parte(F.ell(16, 16, 1.8), M.madeira(MAD), { chanfro: 0.6 }); return p.fim(); },
  caixaTocha: () => { const p = new Peca(32); p.parte(F.ret(4, 8, 24, 17, 1), M.tabuas(MAD_C, 4.2, 0, 8), { chanfro: 1.2 }); p.parte(F.linha(9, 7.5, 24, 13, 2.2), M.madeira('#3a2616', 0.35, 9), { chanfro: 0.6 }); p.parte(F.ell(8.6, 7.2, 2.2), M.brasas(3), { chanfro: 0.8 }); chama(p, 8.4, 6.6, 4, 1, 3); return p.fim(); },
  santuario: (v, f) => { const p = new Peca(32); p.parte(F.ell(16, 16, 13), M.pedra('#55525c', 2), { chanfro: 1.6 }); p.parte(F.ell(16, 16, 9.5), M.pedra('#6a6672', 3), { chanfro: 1.2 });
    p.traco((x) => { x.strokeStyle = 'rgba(120,230,255,0.85)'; x.lineWidth = 0.7; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.3; x.beginPath(); x.moveTo(16 + Math.cos(a) * 6.5, 16 + Math.sin(a) * 6.5); x.lineTo(16 + Math.cos(a) * 9, 16 + Math.sin(a) * 9); x.stroke(); } }); p.luz(16, 16, 9 + f, '110,220,255', 0.7); p.luz(16, 16, 3.5, '230,255,255', 0.9); return p.fim(); },
  armadilha: () => { const p = new Peca(32); p.parte(F.ret(4, 4, 24, 24, 1), M.metal('#3a3840', 0.4), { chanfro: 1.2, brilho: 0.3 }); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) p.parte(F.poli([[9 + i * 7, 7 + j * 7], [11.4 + i * 7, 11 + j * 7], [6.6 + i * 7, 11 + j * 7]]), M.metal('#7a7884', 0.15), { chanfro: 0.5, brilho: 0.9 }); return p.fim(); },
  rocha: (v) => { const p = new Peca(32); p.parte(polySuave(blob(16, 17, 11.5, v * 7 + 1, 0.2)), M.pedra('#5a5660', v), { chanfro: 2.4, cupula: 0.35, ao: 0.4 }); p.traco((x) => { x.strokeStyle = 'rgba(14,12,16,0.7)'; x.lineWidth = 0.55; x.beginPath(); x.moveTo(11 + v, 12); x.lineTo(15, 16); x.lineTo(14 + (v % 2) * 3, 22); x.stroke(); }); return p.fim(); },
  cerca: (v, f, viz) => { const p = new Peca(32); const h = viz.h || !viz.v, vv = viz.v; if (h) { p.parte(F.ret(viz.w ? 0 : 13, 12.4, (viz.e ? 32 : 19) - (viz.w ? 0 : 13), 2.4, 0.6), M.madeira(MAD_C, 0, 10), { chanfro: 0.7 }); p.parte(F.ret(viz.w ? 0 : 13, 17.4, (viz.e ? 32 : 19) - (viz.w ? 0 : 13), 2.4, 0.6), M.madeira(MAD_C, 0, 11), { chanfro: 0.7 }); }
    if (vv) { p.parte(F.ret(13, viz.n ? 0 : 13, 2.4, (viz.s ? 32 : 19) - (viz.n ? 0 : 13), 0.6), M.madeira(MAD_C, Math.PI / 2, 12), { chanfro: 0.7 }); p.parte(F.ret(17.6, viz.n ? 0 : 13, 2.4, (viz.s ? 32 : 19) - (viz.n ? 0 : 13), 0.6), M.madeira(MAD_C, Math.PI / 2, 13), { chanfro: 0.7 }); }
    p.parte(F.ret(12.6, 12.6, 6.8, 6.8, 1.4), M.madeira(MAD, 0, 14), { chanfro: 1.2, cupula: 0.2 }); return p.fim({ contorno: 0.6 }); },
  arvore: (v, f, viz) => arvore(v, viz.outono, viz.morta), arvoreFixa: (v, f, viz) => arvore(v, viz.outono, viz.morta),
  pinheiro: (v) => { const p = new Peca(44); for (let k = 0; k < 4; k++) { const R = 17 - k * 3.8, pts = []; const n = 11; for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n + k * 0.29 + (hash2(i, v, k) - 0.5) * 0.15, r = i % 2 ? R * 0.58 : R; pts.push([20 + Math.cos(a) * r, 20 + Math.sin(a) * r]); } p.parte(F.poli(pts), M.folhas(['#1a2a1c', '#203424', '#263c2a', '#2e4630'][k], k + v), { chanfro: 1.1, cupula: 0.25 }); }
    p.parte(F.ell(20, 20, 1.6), M.madeira('#3a2a1c'), { chanfro: 0.5 }); const c = p.fim({ contorno: 0.6, sombra: 0.25 }); return c; },
  // ---- interiores ----
  cama: (v) => { const p = new Peca(32); p.parte(F.ret(4, 2, 24, 28, 1.2), M.madeira('#3e2a1c', Math.PI / 2, 21), { chanfro: 1 }); p.parte(F.ret(5.5, 8, 21, 20.5, 1.5), M.tecido(v % 2 ? '#2e3a52' : '#5a2a24', 22), { chanfro: 2, cupula: 0.15 }); p.parte(F.ret(7.5, 3.5, 17, 6.5, 2.5), M.tecido('#a8a090', 23), { chanfro: 1.8 }); p.parte(F.ret(5.5, 8, 21, 3, 0.8), M.tecido(v % 2 ? '#3e4a64' : '#6e3630', 24), { chanfro: 0.8 }); return p.fim(); },
  mesa: (v, f, viz) => { const p = new Peca(32); const x0 = viz.w ? 0 : 3, x1 = viz.e ? 32 : 29, y0 = viz.n ? 0 : 3, y1 = viz.s ? 32 : 29; p.parte(F.ret(x0, y0, x1 - x0, y1 - y0, 1), M.tabuas(MAD_C, 4.5, 0, 25), { chanfro: 1.2 }); if (v % 3 === 0) { p.parte(F.ell(20, 12, 2.6), M.metal('#6a6672', 0.1), { chanfro: 0.8, brilho: 0.6 }); p.parte(F.ell(20, 12, 1.6), M.liso('#2a160c'), { chanfro: 0.6, relevo: -0.5 }); } return p.fim(); },
  cadeira: () => { const p = new Peca(32); p.parte(F.ret(9, 10, 14, 14, 1.2), M.tabuas(MAD_C, 3.5, 0, 26), { chanfro: 1 }); p.parte(F.ret(8.5, 6.5, 15, 3.6, 1), M.madeira(MAD, 0, 27), { chanfro: 0.9 }); return p.fim(); },
  banco: (v, f, viz) => { const p = new Peca(32); p.parte(F.ret(viz.w ? 0 : 2, 10, (viz.e ? 32 : 30) - (viz.w ? 0 : 2), 12, 1), M.tabuas(MAD_C, 4, 0, 28), { chanfro: 1 }); return p.fim(); },
  estante: () => { const p = new Peca(32); p.parte(F.ret(1, 2, 30, 28, 1), M.madeira('#2e2016', 0, 29), { chanfro: 1.2 }); const cs = ['#5a2a22', '#2a3a52', '#3a4a2a', '#5a4a22', '#4a2a3e', '#2a2a2a'];
    for (let r = 0; r < 4; r++) { p.parte(F.ret(2.6, 3.6 + r * 6.6, 26.8, 5.4, 0.3), M.liso('#140c08'), { chanfro: 0.5, relevo: -0.4 }); let x = 3; let i = 0; while (x < 28.5) { const w = 1.6 + hash2(i, r, 31) * 1.6; p.parte(F.ret(x, 4 + r * 6.6, w, 4.8, 0.3), M.tecido(cs[(i * 7 + r * 3) % 6], i + r * 9), { chanfro: 0.4 }); x += w + 0.25; i++; } } return p.fim(); },
  altar: () => { const p = new Peca(32); p.parte(F.ret(2, 5, 28, 22, 1), M.pedra('#6a6672', 33), { chanfro: 1.5 }); p.parte(F.ret(10, 5, 12, 22, 0.4), M.tecido('#3e2240', 34), { chanfro: 0.6 }); p.parte(F.varias(F.ret(15, 8, 2, 14), F.ret(11.5, 11, 9, 2)), M.metal(OURO, 0.05), { chanfro: 0.5, brilho: 0.8 }); p.luz(16, 15, 9, '255,210,140', 0.25); return p.fim(); },
  lareira: (v, f) => { const p = new Peca(32); p.parte(F.ret(0, 2, 32, 28, 1), pedrasArco(), { chanfro: 1.4 }); p.parte(F.ret(5, 7, 22, 18, 1.5), M.brasas(f + 4), { chanfro: 2.5, relevo: -0.6, ao: 0.6 }); p.parte(F.varias(F.linha(9, 20, 21, 15, 2.2), F.linha(11, 15, 23, 20, 2.2)), M.madeira('#2a1a10', 0.4), { chanfro: 0.7 }); chama(p, 16, 16, 8, f, 5); return p.fim(); },
  fogao: (v, f) => { const p = new Peca(32); p.parte(F.ret(3, 3, 26, 26, 1.4), M.metal('#2e2c34', 0.3), { chanfro: 1.4, brilho: 0.25 }); for (const [x, y] of [[10, 10], [22, 10], [10, 22], [22, 22]]) { p.parte(F.ell(x, y, 4.6), M.metal('#1a181e'), { chanfro: 1, relevo: -0.6 }); p.luz(x, y, 4, '255,110,40', f % 2 ? 0.55 : 0.35); } return p.fim(); },
  balcao: (v, f, viz) => { const p = new Peca(32); const x0 = viz.w ? 0 : 1, x1 = viz.e ? 32 : 31; p.parte(F.ret(x0, 5, x1 - x0, 22, 1), M.tabuas('#4a2e1c', 3.2, 0, 35), { chanfro: 1.2 }); p.parte(F.ret(x0, 5, x1 - x0, 3.2, 0.8), M.madeira('#6a4a2e', 0, 36), { chanfro: 0.8 }); return p.fim(); },
  espelho: () => { const p = new Peca(32); p.parte(F.ret(5, 2, 22, 28, 2), M.madeira('#3e2a1c', Math.PI / 2, 37), { chanfro: 1.2 }); p.parte(F.ret(8, 5, 16, 22, 1.5), (x, y) => { put([120, 150, 165], 0.55 + 0.35 * (1 - y / 30) + 0.15 * fbm(x * 0.2, y * 0.2, 38)); }, { chanfro: 0.8, brilho: 0.4 }); p.traco((x) => { x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(10, 22); x.lineTo(20, 8); x.stroke(); }); return p.fim(); },
  planta: (v) => { const p = new Peca(32); p.parte(F.ell(16, 16, 9.5), M.liso('#6a3a22', 39), { chanfro: 1.4, cupula: 0.2 }); p.parte(F.ell(16, 16, 7.6), M.liso('#1e140c', 40), { chanfro: 1, relevo: -0.5 }); for (let i = 0; i < 7; i++) { const a = (i * TAU) / 7 + v; p.parte(F.ell(16 + Math.cos(a) * 6.5, 16 + Math.sin(a) * 6.5, 4.4, 4.4), M.folhas('#2e4a28', i), { chanfro: 1.4, cupula: 0.35 }); } p.parte(F.ell(16, 16, 4), M.folhas('#3a5a30', 9), { chanfro: 1.2, cupula: 0.4 }); return p.fim(); },
  vaso: () => { const p = new Peca(32); p.parte(F.ell(16, 16, 8.5), M.liso('#7a4a2a', 41), { chanfro: 2, cupula: 0.5 }); p.parte(F.ell(16, 16, 4.2), M.liso('#1e140c', 42), { chanfro: 1, relevo: -0.6 }); return p.fim(); },
  caldeirao: (v, f) => { const p = new Peca(32); p.parte(F.ell(16, 16, 13), M.metal('#2a282e', 0.3), { chanfro: 1.6, brilho: 0.3 }); p.parte(F.ell(16, 16, 10.5), (x, y) => { put([60, 120, 50], 0.6 + 0.5 * fbm(x * 0.4 + f, y * 0.4, 43)); }, { chanfro: 2, relevo: -0.5, ao: 0.5 }); for (let i = 0; i < 4; i++) p.parte(F.ell(12 + hash2(i, f, 44) * 9, 12 + hash2(i, f, 45) * 9, 1 + hash2(i, 1, 46)), M.liso('#9ad88a'), { chanfro: 0.4, brilho: 0.6 }); p.luz(16, 16, 9, '120,255,110', 0.3); return p.fim(); },
  bancada: (v, f, viz) => { const p = new Peca(32); const x0 = viz.w ? 0 : 1, x1 = viz.e ? 32 : 31; p.parte(F.ret(x0, 4, x1 - x0, 24, 1), M.tabuas('#4e3a2a', 4, 0, 47), { chanfro: 1.1 }); [['#7a2a24', 7], ['#2a4a6a', 14], ['#3a6a3a', 21]].forEach(([c, x], i) => { if (x > x0 && x < x1) { p.parte(F.ell(x, 11 + (i % 2) * 6, 2.6), M.liso(c, i), { chanfro: 1, cupula: 0.6, brilho: 0.5 }); } }); return p.fim(); },
  mapa: () => { const p = new Peca(32); p.parte(F.ret(2, 3, 28, 26, 1), M.tabuas(MAD, 4.5, 0, 48), { chanfro: 1 }); p.parte(F.ret(5, 6, 22, 20, 0.5), (x, y) => { put([168, 150, 112], 0.8 + 0.25 * fbm(x * 0.3, y * 0.3, 49)); }, { chanfro: 0.6, relevo: 0.4 }); p.traco((x) => { x.strokeStyle = 'rgba(60,40,24,0.8)'; x.lineWidth = 0.5; x.beginPath(); x.moveTo(7, 11); x.lineTo(13, 14); x.lineTo(19, 10); x.lineTo(24, 19); x.stroke(); x.fillStyle = '#7a2a22'; x.beginPath(); x.arc(24, 19, 1, 0, TAU); x.fill(); }); return p.fim(); },
  livro: () => { const p = new Peca(32); p.parte(F.ell(16, 16, 11), M.madeira('#3a2a1c', 0, 50), { chanfro: 1.4, cupula: 0.2 }); p.parte(F.ret(8, 10, 16, 12, 0.6), (x, y) => { put([180, 168, 140], 0.8 + 0.2 * fbm(x * 0.4, y * 0.4, 51)); if (((y * 2) | 0) % 3 === 0 && Math.abs(x - 16) > 1.5 && Math.abs(x - 16) < 7) put([90, 80, 70], 1); }, { chanfro: 0.7 }); p.parte(F.ret(15.3, 10, 1.4, 12), M.liso('#4a2a1a'), { chanfro: 0.4 }); return p.fim(); },
  estatua: () => { const p = new Peca(32); p.parte(F.ell(16, 17, 12), M.pedra('#55525c', 52), { chanfro: 1.5 }); p.parte(F.ell(16, 18, 7.5, 5.5), M.pedra('#7a7682', 53), { chanfro: 2.2, cupula: 0.4 }); p.parte(F.ell(16, 12.5, 3.6), M.pedra('#8a8692', 54), { chanfro: 1.6, cupula: 0.5 }); return p.fim(); },
  pilar: () => { const p = new Peca(32); p.parte(F.ell(16, 16, 11.5), M.pedra('#4e4b55', 55), { chanfro: 1.4 }); p.parte(F.ell(16, 16, 8.8), M.pedra('#6e6a76', 56), { chanfro: 2.8, cupula: 0.5 }); return p.fim(); },
  armas: () => { const p = new Peca(32); p.parte(F.ret(2, 8, 28, 16, 1), M.madeira('#3a2618', 0, 57), { chanfro: 1 }); for (let i = 0; i < 4; i++) { p.parte(F.ret(4.2 + i * 6.6, 9.5, 1.8, 11), M.metal('#8a8a96', 0.1, i), { chanfro: 0.5, brilho: 0.9 }); p.parte(F.ret(3 + i * 6.6, 19.5, 4.2, 1.6, 0.4), M.metal(OURO, 0.1), { chanfro: 0.4, brilho: 0.5 }); p.parte(F.ret(4.4 + i * 6.6, 21, 1.4, 2.6), M.madeira('#2a1a10'), { chanfro: 0.3 }); } return p.fim(); },
  fornalha: (v, f) => { const p = new Peca(32); p.parte(F.ret(1, 1, 30, 30, 1.5), pedrasArco(), { chanfro: 1.5 }); p.parte(F.ell(16, 16, 10), M.brasas(f + 7), { chanfro: 2.5, relevo: -0.7, ao: 0.6 }); chama(p, 16, 15, 9, f, 7); return p.fim(); },
  saco: () => { const p = new Peca(32); p.parte(polySuave(blob(16, 17, 10, 61, 0.12)), M.tecido('#7a6a4a', 62), { chanfro: 2.6, cupula: 0.45 }); p.parte(F.ret(14, 6, 4, 3, 1), M.tecido('#5a4a30', 63), { chanfro: 0.8 }); p.traco((x) => { x.strokeStyle = '#2a1e12'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(13.5, 9); x.lineTo(18.5, 9); x.stroke(); }); return p.fim(); },
  fonte: () => { const p = new Peca(32); p.parte(F.anel(16, 16, 14, 10.5), pedrasArco(), { chanfro: 1.4 }); p.parte(F.ell(16, 16, 10.5), M.agua('#14303a'), { chanfro: 2.5, relevo: -0.6, ao: 0.6 }); p.parte(F.ell(16, 16, 3), M.pedra('#6a6672', 64), { chanfro: 1.2, cupula: 0.5 }); return p.fim(); },
  trono: () => { const p = new Peca(32); p.parte(F.ret(3, 2, 26, 28, 2), M.madeira('#2a1c24', 0, 65), { chanfro: 1.4 }); p.parte(F.ret(7, 9, 18, 18, 2), M.tecido('#4a2240', 66), { chanfro: 2, cupula: 0.2 }); p.parte(F.ret(3, 2, 26, 6, 1.5), M.metal(OURO, 0.05), { chanfro: 1, brilho: 0.6 }); return p.fim(); },
  cripta: () => { const p = new Peca(32); p.parte(F.ret(5, 2, 22, 28, 2), M.pedra('#55525c', 67), { chanfro: 1.6 }); p.parte(F.ret(7, 4, 18, 24, 1.5), M.pedra('#6a6672', 68), { chanfro: 1.6, cupula: 0.2 }); p.parte(F.varias(F.ret(15, 7, 2.4, 17, 0.4), F.ret(11, 11, 10, 2.4, 0.4)), M.pedra('#7e7a86', 69), { chanfro: 0.8 }); return p.fim(); },
  alcapao: () => { const p = new Peca(32); p.parte(F.ret(3, 3, 26, 26, 1), M.tabuas('#3e2a1c', 5, 0, 70), { chanfro: 1.1 }); for (const y of [7, 23]) p.parte(F.ret(3, y, 26, 2.2, 0.4), M.metal(FERRO, 0.4), { chanfro: 0.6, brilho: 0.3 }); p.parte(F.anel(16, 15.5, 2.8, 1.6), M.metal('#4a4852', 0.4), { chanfro: 0.5, brilho: 0.6 }); return p.fim(); },
  colchao: () => { const p = new Peca(32); p.parte(F.ret(4, 4, 24, 24, 3), M.tecido('#6a5a40', 71), { chanfro: 2.6, cupula: 0.2 }); p.parte(F.ret(6.5, 6, 19, 7, 3), M.tecido('#8a7e64', 72), { chanfro: 2 }); return p.fim(); },
  tela: () => { const p = new Peca(32); p.parte(F.ret(3, 3, 26, 26, 1), M.madeira('#3a2616', 0, 73), { chanfro: 1.2 }); p.parte(F.ret(5.5, 5.5, 21, 21), (x, y) => { put(y < 15 ? [60, 70, 90] : [50, 70, 50], 0.7 + 0.4 * fbm(x * 0.3, y * 0.3, 74)); }, { chanfro: 0.6, relevo: 0.3 }); return p.fim(); },
  luz: () => { const p = new Peca(32); p.parte(F.ell(16, 16, 3.6), M.liso('#c8b890', 75), { chanfro: 1.2, cupula: 0.5 }); p.luz(16, 16, 8, '255,200,110', 0.7); return p.fim({ contorno: 0.5 }); },
  bau: () => CAT.bauF(),
};
CAT.barril = CAT.barril; CAT.bauF = CAT.bauF;
function bauAberto() { const p = new Peca(32); p.parte(F.ret(5, 4, 22, 6.5, 1), M.tabuas('#3a2618', 3, 0, 15), { chanfro: 1 }); p.parte(F.ret(5, 10, 22, 15, 1.5), M.tabuas(MAD, 3.6, 0, 2), { chanfro: 1.4 }); p.parte(F.ret(7.2, 12, 17.6, 11, 0.6), M.liso('#140c08'), { chanfro: 1.8, relevo: -0.6, ao: 0.6 });
  for (let i = 0; i < 7; i++) p.parte(F.ell(10 + hash2(i, 1, 16) * 12, 15 + hash2(i, 1, 17) * 6, 1.6), M.metal('#b0882a', 0), { chanfro: 0.6, brilho: 0.9, cupula: 0.4 }); for (const x of [8.5, 21]) p.parte(F.ret(x, 9.6, 2.6, 15.4, 0.5), M.metal(FERRO), { chanfro: 0.6, brilho: 0.4 }); return p.fim(); }
function barrilEm(p, cx, cy, R, s) { p.parte(F.ell(cx, cy, R), M.metal('#3a3438', 0.5, s), { chanfro: 0.9, brilho: 0.35 }); p.parte(F.ell(cx, cy, R - 1.3), M.tabuas('#5a3e28', 2.6, 0.2 * s, s + 17), { chanfro: 1.6, cupula: 0.3 }); p.parte(F.anel(cx, cy, R * 0.55, R * 0.55 - 0.8), M.metal('#3a3438', 0.5, s + 1), { chanfro: 0.4 }); p.parte(F.ell(cx + R * 0.2, cy - R * 0.05, 0.9), M.madeira('#2a1a10'), { chanfro: 0.3 }); }
function barril(cx, cy, R) { const p = new Peca(32); barrilEm(p, cx, cy, R, 1); return p.fim(); }
function pedrasArco() { // pedras por Voronoi em coordenadas lógicas (anéis de poço, lareira, fornalha)
  return (x, y) => { const X = x / 4.2, Y = y / 4.2, xi = Math.floor(X), yi = Math.floor(Y); let f1 = 9, f2 = 9, id = 0, dx = 0, dy = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = xi + i, cy = yi + j, px = cx + 0.5 + (hash2(cx, cy, 81) - 0.5) * 0.8, py = cy + 0.5 + (hash2(cx, cy, 82) - 0.5) * 0.8, d = Math.hypot(X - px, Y - py); if (d < f1) { f2 = f1; f1 = d; id = hash2(cx, cy, 83); dx = X - px; dy = Y - py; } else if (d < f2) f2 = d; }
    const e = f2 - f1; put([86, 82, 92], 0.72 + id * 0.38 + 0.15 * (fbm(x * 0.4, y * 0.4, 84) - 0.5)); const l = Math.hypot(dx, dy) || 1; const sl = 1 - Math.min(1, e / 0.25); O[0] *= 1 + 0.45 * sl * (dx * LX + dy * LY) / l; O[1] *= 1 + 0.45 * sl * (dx * LX + dy * LY) / l; O[2] *= 1 + 0.45 * sl * (dx * LX + dy * LY) / l; if (e < 0.07) put([20, 17, 22], 1); }; }
function arvore(v, outono, morta) {
  const p = new Peca(48); const cx = 22, cy = 22;
  if (morta) { p.traco((x) => { x.strokeStyle = '#0c090b'; for (let i = 0; i < 8; i++) { const a = hash2(i, v, 41) * TAU, L = 10 + hash2(i, v, 42) * 10; x.lineWidth = 3.4; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L); x.stroke(); } });
    for (let i = 0; i < 8; i++) { const a = hash2(i, v, 41) * TAU, L = 10 + hash2(i, v, 42) * 10, x1 = cx + Math.cos(a) * L, y1 = cy + Math.sin(a) * L; p.parte(F.varias(F.linha(cx, cy, x1, y1, 2), F.linha(x1, y1, x1 + Math.cos(a + 0.6) * 5, y1 + Math.sin(a + 0.6) * 5, 1.1), F.linha(cx + Math.cos(a) * L * 0.6, cy + Math.sin(a) * L * 0.6, cx + Math.cos(a - 0.7) * L * 0.9, cy + Math.sin(a - 0.7) * L * 0.9, 1)), M.madeira('#3a2e24', a, i), { chanfro: 0.6 }); }
    p.parte(F.ell(cx, cy, 4.2), M.madeira('#3a2e24', 0, 9), { chanfro: 1.2, cupula: 0.4 }); return p.fim({ contorno: 0.5, sombra: 0.2 }); }
  const cores = outono ? ['#5a3416', '#6e4418', '#4e2c14'] : ['#22361e', '#2a4224', '#1c2e1a']; const R = 16 + (v % 3);
  p.parte(polySuave(blob(cx, cy + 1, R, v + 3, 0.12, 18)), M.folhas(cores[2], v), { chanfro: 2.5, ao: 0.5 });
  for (let i = 0; i < 9; i++) { const a = hash2(i, v, 43) * TAU, d = R * 0.5 * Math.sqrt(hash2(i, v, 44)), r = R * 0.34 + hash2(i, v, 45) * R * 0.16; p.parte(polySuave(blob(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r, i * 13 + v, 0.18, 12)), M.folhas(cores[i % 3], i + v * 7), { chanfro: 2.2, cupula: 0.45, ao: 0.35 }); }
  p.parte(polySuave(blob(cx - 2, cy - 2, R * 0.38, v + 99, 0.2, 10)), M.folhas(outono ? '#86561e' : '#33502a', v + 50), { chanfro: 2, cupula: 0.5 });
  return p.fim({ contorno: 0.6, sombra: 0.28 });
}
