// Token pintado em vista de cima (estilo das folhas novas): corpo + calça + botas + roupa + arma/escudo + cabeça + chapéu.
// As roupas são "distorcidas" para vestir o corpo: a gola vai no pescoço, as mangas casam com a envergadura dos braços e o
// tronco é achatado (perspectiva de cima) num trapézio — ombros um pouco mais estreitos, barra um pouco mais larga.
// A pele do corpo e do rosto é recolorida para o tom escolhido (preserva o sombreado). O boneco olha para baixo e não gira:
// só espelha quando anda para a esquerda.
import { TD } from './dados/tokpecas.js';

const BASE = 'assets/tokens/td/';
const POR = {}; for (const k of ['corpo', 'cabeca', 'chapeu', 'roupa', 'calca', 'bota', 'escudo', 'arma']) for (const e of TD[k]) POR[e.id] = { ...e, k };
export const lista = (k) => TD[k] || [];
export const peca = (id) => POR[id] || null;
export const urlTd = (id) => { const e = POR[id]; return e ? `${BASE}${e.k}/${id}.webp` : ''; };

const IMG = new Map();
function img(id) {
  let e = IMG.get(id); if (e) return e;
  const im = new Image(); e = { im, ok: false, erro: false }; im.decoding = 'async'; im.onload = () => { e.ok = true; }; im.onerror = () => { e.erro = true; }; im.src = urlTd(id); IMG.set(id, e); return e;
}
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rgb = (h) => { h = String(h || '#888').replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0]; };
const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const dist = (a, b) => { const p = rgb(a), q = rgb(b); return Math.hypot(p[0] - q[0], (p[1] - q[1]) * 1.2, p[2] - q[2]); };

// recolore só os pixels "de pele" (r>g>b, avermelhados) por razão de cor: mantém luz e sombra da pintura
const recCache = new Map();
function recolorir(id, de, para, soRosto = false) {
  const e = img(id); if (!e.ok || !de || !para || dist(de, para) < 10) return e.ok ? e.im : null;
  const k = id + de + para + soRosto; let c = recCache.get(k); if (c) return c;
  c = cv(e.im.width, e.im.height); const x = c.getContext('2d'); x.drawImage(e.im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height); const p = d.data;
  const s = rgb(de), t = rgb(para); const f = [t[0] / Math.max(1, s[0]), t[1] / Math.max(1, s[1]), t[2] / Math.max(1, s[2])];
  const lumS = 0.3 * s[0] + 0.59 * s[1] + 0.11 * s[2]; // cabelo castanho tem o mesmo matiz da pele, mas é bem mais escuro: fica de fora
  const W = c.width, H = c.height;
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] < 8) continue; if (soRosto) { const px = (i / 4) % W, py = Math.floor(i / 4 / W); if (py < H * 0.42 || px < W * 0.22 || px > W * 0.78) continue; } /* cabeças: só o rosto (embaixo, no meio), nunca o cabelo */
    const r = p[i], g = p[i + 1], b = p[i + 2]; if (!(r > g && g >= b * 0.92 && r - b > 18 && r > 60)) continue; const lum = 0.3 * r + 0.59 * g + 0.11 * b; if (lum < lumS * 0.5) continue; const wl = Math.min(1, (lum - lumS * 0.5) / (lumS * 0.2));
    const dd = Math.hypot((r / (g + 1)) - (s[0] / (s[1] + 1)), (g / (b + 1)) - (s[1] / (s[2] + 1))); const w = Math.max(0, Math.min(1, 1.25 - dd * 1.6)) * wl; if (!w) continue;
    p[i] = Math.min(255, r * (1 + (f[0] - 1) * w)); p[i + 1] = Math.min(255, g * (1 + (f[1] - 1) * w)); p[i + 2] = Math.min(255, b * (1 + (f[2] - 1) * w));
  }
  x.putImageData(d, 0, 0); if (recCache.size > 160) recCache.delete(recCache.keys().next().value); recCache.set(k, c); return c;
}

// desenha a imagem num trapézio (faixas horizontais): wTop/wBot são fatores da largura em cima e embaixo
function trapezio(x, im, cx, y, w, h, wTop = 0.92, wMeio = 1, wBot = 1.04) {
  const n = Math.max(8, Math.round(h / 3)); const sh = im.height / n, dh = h / n;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n; const f = t < 0.3 ? wTop + (wMeio - wTop) * (t / 0.3) : wMeio + (wBot - wMeio) * ((t - 0.3) / 0.7); const ww = w * f;
    x.drawImage(im, 0, i * sh, im.width, sh + 0.6, cx - ww / 2, y + i * dh, ww, dh + 0.7);
  }
}

// ---------- vestir linha a linha (v16) ----------
// Para cada linha da tela, pega a linha correspondente da peça e estica entre as bordas do corpo naquela altura.
// Linhas em que a peça é "larga" (ombros, mangas) casam exatamente com a silhueta do corpo; linhas estreitas
// (tronco abaixo das mangas, cós da calça) mantêm a largura natural da peça, para as mãos continuarem à mostra.
const perfilEm = (pf, f) => { const n = pf.length; let i = Math.max(0, Math.min(n - 1, Math.floor(f * n))); if (pf[i][0] >= 0) return pf[i]; for (let d = 1; d < n; d++) { if (pf[i - d] && pf[i - d][0] >= 0) return pf[i - d]; if (pf[i + d] && pf[i + d][0] >= 0) return pf[i + d]; } return [0, 1]; };
// nos: [[fração da peça, y na tela], ...] crescentes; até yFit a peça cola na silhueta do corpo, depois mantém a largura natural
function vestir(x, im, P, corpoEm, nos, yFit, k, cx0, pad = 1.05) {
  const W = im.width, H = im.height; const rows = []; const y0 = nos[0][1], y1 = nos[nos.length - 1][1];
  const fonte = (ty) => { for (let i = 1; i < nos.length; i++) if (ty <= nos[i][1] || i === nos.length - 1) { const [f0, a] = nos[i - 1], [f1, b] = nos[i]; return f0 + (f1 - f0) * Math.max(0, Math.min(1, (ty - a) / Math.max(1, b - a))); } return 1; };
  for (let ty = Math.floor(y0); ty < y1; ty++) {
    const sf = fonte(ty); const [sl, sr] = perfilEm(P.pf, sf); const nat = (sr - sl) * W * k; const nc = cx0 + ((sl + sr) / 2 - 0.5) * W * k; const b = corpoEm(ty + 0.5); let tl, tr;
    if (b) { const bw = b[1] - b[0], bc = (b[0] + b[1]) / 2; const fw = bw * pad + 1.5; const t = Math.max(0, Math.min(1, (yFit - ty) / 6 + 0.5)); const w = Math.min(Math.max(fw, nat * 0.6), nat + (fw - nat) * t); const c = nc + (bc - nc) * t; tl = c - w / 2; tr = c + w / 2; }
    else { tl = nc - nat / 2; tr = nc + nat / 2; }
    rows.push([ty, sf, sl, sr, tl, tr]);
  }
  const R = 2; const sm = rows.map((r, i) => { let a = 0, bb = 0, n = 0; for (let j = Math.max(0, i - R); j <= Math.min(rows.length - 1, i + R); j++) { a += rows[j][4]; bb += rows[j][5]; n++; } return [a / n, bb / n]; });
  rows.forEach(([ty, sf, sl, sr], i) => { const sf2 = i + 1 < rows.length ? rows[i + 1][1] : Math.min(1, sf + 1 / H); const sh = Math.max(1, (sf2 - sf) * H); const [tl, tr] = sm[i]; x.drawImage(im, sl * W, Math.min(H - 1, sf * H), Math.max(1, (sr - sl) * W), Math.min(sh, H - sf * H), tl, ty, Math.max(1, tr - tl), 1.6); });
}

// ---------- escolha automática (NPCs, inimigos humanoides e heróis que não montaram o token) ----------
const porte = (ap) => Math.max(1, Math.min(3, ((ap.corpo ?? 1) | 0) + 1));
function escolherAuto(ap = {}, vis = {}, kit = null) {
  const fem = !!ap.fem; const h = hash(ap.__id || JSON.stringify([ap.pele, ap.cabelo, ap.cabeloCor, ap.rosto, ap.roupa, ap.roupa1, vis.cls, fem]));
  const corpos = TD.corpo.filter((e) => !!e.fem === fem); const pp = porte(ap); const cc = corpos.filter((e) => e.porte === pp); const co = (cc.length ? cc : corpos)[h % (cc.length || corpos.length)];
  const careca = (ap.cabelo | 0) === 0; let cabs = TD.cabeca.filter((e) => (careca ? e.calvo : !e.calvo) && (careca || !!e.fem === fem)); if (!cabs.length) cabs = TD.cabeca;
  cabs = cabs.slice().sort((a, b) => dist(a.cor, ap.cabeloCor || '#3b2616') - dist(b.cor, ap.cabeloCor || '#3b2616')); const cab = cabs[(h >>> 3) % Math.min(5, cabs.length)];
  const c = vis.cls || ''; const pesada = vis.cat === 'pesada' || vis.cat === 'media'; const mago = ['mago', 'feiticeiro', 'bruxo', 'clerigo', 'druida'].includes(c);
  let rs = TD.roupa.filter((e) => (pesada ? e.metal : !e.metal) && (mago ? e.tunica : !e.tunica)); if (!rs.length) rs = TD.roupa;
  if (ap.roupa1) rs = rs.slice().sort((a, b) => dist(a.cor, ap.roupa1) - dist(b.cor, ap.roupa1)).slice(0, Math.max(4, Math.ceil(rs.length / 3)));
  const sel = { corpo: co.id, cab: cab.id, rou: rs[(h >>> 7) % rs.length].id, calca: TD.calca[(h >>> 11) % TD.calca.length].id, bota: TD.bota[(h >>> 13) % TD.bota.length].id };
  const elmo = kit && kit.elmo && kit.elmo !== 'nenhum' && (ap.elmo || vis.elmo);
  if (elmo) { const t = kit.elmo === 'capuz' ? 'capuz' : 'elmo'; const hs = TD.chapeu.filter((e) => e.tipo === t); sel.chap = hs[(h >>> 17) % hs.length].id; }
  else if (mago && (h >>> 19) % 3 === 0) { const hs = TD.chapeu.filter((e) => e.tipo === 'aba'); sel.chap = hs[(h >>> 17) % hs.length].id; }
  else if ((c === 'ladino' || c === 'patrulheiro') && (h >>> 19) % 2 === 0) { const hs = TD.chapeu.filter((e) => e.tipo === 'capuz'); sel.chap = hs[(h >>> 17) % hs.length].id; }
  return sel;
}
export const selecaoTd = (ap = {}, vis = {}, kit = null) => (ap.td && ap.td.corpo && POR[ap.td.corpo] ? ap.td : escolherAuto(ap, vis, kit));
export { escolherAuto as escolherTd };

// ---------- composição ----------
export const S = 224; // canvas quadrado; pés em 90% da altura (o desenho sobe 15% do tamanho para os pés caírem no ladrilho)
const cache = new Map();
// arma: id da arma (espadaCurta…); escudo: bool
export function comporTd(sel, pele, arma = null, escudo = false) {
  const k = JSON.stringify([sel, pele, arma, escudo]); const hit = cache.get(k); if (hit) return hit;
  const B = POR[sel.corpo]; if (!B) return null;
  const ids = [sel.corpo, sel.cab, sel.chap, sel.rou, sel.calca, sel.bota].filter((i) => i && POR[i]); const aid = arma && TD.armaDe[arma]; if (aid) ids.push(aid); const eid = escudo ? (sel.escudo || TD.escudo[hash(sel.corpo + sel.rou) % TD.escudo.length].id) : null; if (eid) ids.push(eid);
  const es = ids.map(img); if (es.some((e) => !e.ok && !e.erro)) return null;
  const c = cv(S); const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  const alt = S * 0.64, kk = alt / B.h; const ox = S / 2 - B.hcx * kk, oy = S * 0.9 - B.h * kk; const Y = (v) => oy + v * kk, X = (v) => ox + v * kk;
  const neck = Y(B.neck), hip = Y(B.hip), pes = Y(B.h), span = B.span * kk, hcx = X(B.hcx), hw = B.hw * kk, topo = Y(B.ht);
  const R = sel.rou && POR[sel.rou]; const longo = R && (R.longo || R.pernas); let golaY = null;
  // corpo (pele recolorida)
  const ci = recolorir(B.id, B.pele, pele); if (ci) x.drawImage(ci, ox, oy, B.w * kk, B.h * kk);
  // calça e botas (por baixo da roupa)
  // silhueta do corpo na tela: [esquerda, direita] em cada altura
  const corpoEm = (ty) => { const f = (ty - oy) / (B.h * kk); if (f < 0 || f > 1) return null; const [l, r] = perfilEm(B.pf, f); return [ox + l * B.w * kk, ox + r * B.w * kk]; };
  const bomb = Y((B.omb + 0.5) / B.pf.length * B.h); const wOmbCorpo = (() => { const b = corpoEm(bomb); return b ? b[1] - b[0] : span; })();
  if (!longo && sel.calca && img(sel.calca).ok) { const P = POR[sel.calca]; const im = img(sel.calca).im; const y0c = hip - alt * 0.03, y1c = pes - alt * 0.035; const kc = ((B.hr - B.hl) * kk * 1.3) / (Math.max(0.2, P.pf[2][1] - P.pf[2][0]) * im.width);
    const yMaos = Y((B.manga + 1) / B.pf.length * B.h) + 1; const pernas = (ty) => corpoEm(Math.max(ty, yMaos)); // na altura das mãos, usa a largura das pernas logo abaixo
    vestir(x, im, P, pernas, [[0, y0c], [1, y1c]], y1c + 99, kc, X((B.hl + B.hr) / 2), 1.04); }
  if (sel.bota && img(sel.bota).ok) {
    const bi = img(sel.bota).im; const pw = (B.pe1 - B.pe0) * kk; const w = pw * 0.44, h = w * bi.height / bi.width * 0.9; const yb = pes - h * 0.92;
    const xl = X(B.pe0) + pw * 0.22, xr = X(B.pe1) - pw * 0.22;
    x.drawImage(bi, xl - w / 2, yb, w, h); x.save(); x.translate(xr, 0); x.scale(-1, 1); x.drawImage(bi, -w / 2, yb, w, h); x.restore();
  }
  // escudo atrás do braço esquerdo (lado direito da tela)
  // roupa: gola no pescoço, mangas na envergadura, tronco achatado em trapézio
  if (R && img(R.id).ok) {
    const im = img(R.id).im; const ombN = R.pf[R.omb]; const sx = wOmbCorpo * 1.05 / Math.max(1, (ombN[1] - ombN[0]) * im.width); const w = R.w * sx; let h = R.h * sx * 0.86;
    const y0 = neck - alt * 0.025; const minH = (hip + alt * 0.07) - y0; if (longo) h = Math.max(h, (pes - alt * 0.07) - y0); else h = Math.max(h, minH); h = Math.min(h, pes - alt * 0.06 - y0);
    const N = R.pf.length, NB = B.pf.length; const yBO = Y((B.omb + 0.5) / NB * B.h), yPulso = Y(((B.manga + 1) / NB - 0.07) * B.h); const fO = (R.omb + 0.5) / N, fM = (R.manga + 1) / N;
    const yFim = Math.min(pes - alt * 0.06, Math.max(yPulso + (1 - fM) * R.h * sx * 0.86, hip + alt * 0.07, longo ? pes - alt * 0.07 : 0));
    const nos = fM < 0.97 ? [[0, y0], [fO, yBO], [fM, yPulso], [1, yFim]] : [[0, y0], [fO, yBO], [1, Math.max(yPulso, hip + alt * 0.05)]]; h = nos[nos.length - 1][1] - y0; const cx = hcx;
    vestir(x, im, R, corpoEm, nos, yPulso, sx, cx, 1.05);
    golaY = y0 + h * (R.id[0] === 'e' ? 0.13 : 0.15);
    // pescoço por cima do buraco escuro da gola (pele na sombra), para o rosto não ficar com "máscara" preta embaixo
    { const pc = rgb(pele || B.pele); const gw = w * 0.15, gh = h * 0.075, gy = y0 + h * 0.075; const g = x.createRadialGradient(cx, gy - gh * 0.4, 1, cx, gy, gw * 1.15);
      g.addColorStop(0, `rgb(${pc[0] * 0.78 | 0},${pc[1] * 0.74 | 0},${pc[2] * 0.72 | 0})`); g.addColorStop(0.75, `rgb(${pc[0] * 0.5 | 0},${pc[1] * 0.45 | 0},${pc[2] * 0.44 | 0})`); g.addColorStop(1, 'rgba(20,12,10,0)');
      x.fillStyle = g; x.beginPath(); x.ellipse(cx, gy, gw, gh, 0, 0, 7); x.fill(); }
  }
  // arma na mão direita (lado esquerdo da tela), inclinada para fora
  if (aid && img(aid).ok) {
    const A = POR[aid], im = img(aid).im; const comp = /arco/.test(arma) ? alt * 0.62 : /grande|cajado|lanca/i.test(arma) ? alt * 0.7 : /adaga|varinha/.test(arma) ? alt * 0.3 : alt * 0.5; const s = comp / A.h;
    const hx = hcx - span * 0.47, hy = Y(B.h * 0.56); x.save(); x.translate(hx, hy); x.rotate(/arco/.test(arma) ? 0 : -0.32); x.drawImage(im, -A.w * s / 2, -A.h * s * 0.7, A.w * s, A.h * s); x.restore();
  }
  if (eid && img(eid).ok) { const E = POR[eid], im = img(eid).im; const w = span * 0.42, h = w * E.h / E.w; x.drawImage(im, hcx + span * 0.5 - w * 0.62, Y(B.h * 0.4), w, h); }
  // cabeça (cobre a do corpo) e chapéu
  const C = sel.cab && POR[sel.cab]; let cabTopo = topo, cabCy = (topo + neck) / 2, cabW = hw;
  if (C && img(C.id).ok) {
    const im = C.pele ? recolorir(C.id, C.pele, pele, true) : img(C.id).im; const w = hw * (C.id[0] === 'e' ? 1.3 : 1.38); const h = w * C.h / C.w; const yb = golaY != null ? Math.max(neck + alt * 0.02, golaY + alt * 0.012) : neck + alt * 0.03;
    x.drawImage(im, hcx - w / 2, yb - h, w, h); cabTopo = yb - h; cabCy = yb - h / 2; cabW = w;
  }
  const H = sel.chap && POR[sel.chap];
  if (H && img(H.id).ok) {
    const im = img(H.id).im; const f = H.tipo === 'aba' ? 1.36 : H.tipo === 'elmo' ? 0.98 : 1.14; const w = cabW * f; const h = w * H.h / H.w;
    const cy = H.tipo === 'capuz' ? cabCy + h * 0.06 : H.tipo === 'aba' ? cabCy - cabW * 0.1 : cabCy + h * 0.02; x.drawImage(im, hcx - w / 2, cy - h / 2, w, h); void cabTopo;
  }
  c.__fixo = true; c.__esp = null;
  if (cache.size > 90) cache.delete(cache.keys().next().value); cache.set(k, c); return c;
}
// versão espelhada (andando para a esquerda), criada sob demanda
export function espelho(c) { if (c.__esp) return c.__esp; const m = cv(c.width, c.height); const x = m.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); m.__fixo = true; c.__esp = m; return m; }
