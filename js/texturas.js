// v18: texturas "pintadas" em espaço de mundo — sem emenda e sem cara de grade.
// Técnicas: ruído de valor periódico (fbm) para manchas de tom, Voronoi (F1/F2) para pedras e seixos com chanfro
// iluminado de cima-esquerda, lavagem escura nas juntas, musgo e sujeira por ruído de baixa frequência,
// e a fronteira entre terrenos decidida por um "domain warp" (o tile é lido em posição deslocada por ruído).
import { hash2, rgb, cv } from './gfx.js';

export const N = 256; // lado das texturas de material (periódicas)
const wrap = (i, p) => ((i % p) + p) % p;
const ss = (t) => t * t * (3 - 2 * t);
const sm = (a, b, t) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const LX = -0.6, LY = -0.8; // direção PARA a luz (cima-esquerda)

// ruído de valor periódico: cx × cy células no período P (padrão N)
function vn(x, y, cx, cy, s, P = N) {
  const X = (x * cx) / P, Y = (y * cy) / P, x0 = Math.floor(X), y0 = Math.floor(Y), fx = ss(X - x0), fy = ss(Y - y0);
  const xa = wrap(x0, cx), xb = wrap(x0 + 1, cx), ya = wrap(y0, cy), yb = wrap(y0 + 1, cy);
  const a = hash2(xa, ya, s), b = hash2(xb, ya, s), c = hash2(xa, yb, s), d = hash2(xb, yb, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm(x, y, c, oct, s, P = N) { let t = 0, a = 1, n = 0; for (let o = 0; o < oct; o++) { const k = c << o; t += a * vn(x, y, k, k, s + o * 31, P); n += a; a *= 0.5; } return t / n; }
// Voronoi periódico: f1, f2 (em unidades de célula), id da célula e vetor do centro ao ponto
const VO = { f1: 0, f2: 0, id: 0, dx: 0, dy: 0 };
function vor(x, y, cx, cy, s, jit = 0.9, P = N, Py = P) {
  const X = (x * cx) / P, Y = (y * cy) / Py, xi = Math.floor(X), yi = Math.floor(Y); let f1 = 9, f2 = 9, id = 0, dx = 0, dy = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const ccx = xi + i, ccy = yi + j, wx = wrap(ccx, cx), wy = wrap(ccy, cy);
    const px = ccx + 0.5 + (hash2(wx, wy, s) - 0.5) * jit, py = ccy + 0.5 + (hash2(wx, wy, s + 1) - 0.5) * jit; const ex = X - px, ey = Y - py, d = Math.sqrt(ex * ex + ey * ey);
    if (d < f1) { f2 = f1; f1 = d; id = hash2(wx, wy, s + 2); dx = ex; dy = ey; } else if (d < f2) f2 = d;
  }
  VO.f1 = f1; VO.f2 = f2; VO.id = id; VO.dx = dx; VO.dy = dy; return VO;
}
// paleta contínua (LUT de 256)
function paleta(stops) { const L = new Float32Array(256 * 3); const S = stops.map(([t, c]) => [t, rgb(c)]); for (let i = 0; i < 256; i++) { const t = i / 255; let k = 0; while (k < S.length - 2 && t > S[k + 1][0]) k++; const [ta, A] = S[k], [tb, B] = S[k + 1]; const u = Math.max(0, Math.min(1, (t - ta) / (tb - ta || 1))); for (let c = 0; c < 3; c++) L[i * 3 + c] = A[c] + (B[c] - A[c]) * u; } return L; }
const O = [0, 0, 0];
function pal(L, t) { const i = Math.max(0, Math.min(255, (t * 255) | 0)) * 3; O[0] = L[i]; O[1] = L[i + 1]; O[2] = L[i + 2]; }
function mix(c, t) { const C = typeof c === 'string' ? rgb(c) : c; O[0] += (C[0] - O[0]) * t; O[1] += (C[1] - O[1]) * t; O[2] += (C[2] - O[2]) * t; }
function mul(k) { O[0] *= k; O[1] *= k; O[2] *= k; }

// ---------- materiais de chão ----------
const P_GRAMA = paleta([[0, '#1a2214'], [0.3, '#2c3a20'], [0.5, '#3b4d2b'], [0.7, '#4f6334'], [0.88, '#677a43'], [1, '#848f57']]);
const P_TERRA = paleta([[0, '#241c15'], [0.3, '#372b1f'], [0.55, '#4a3a29'], [0.8, '#5f4c36'], [1, '#78644a']]);
const P_ESTR = paleta([[0, '#2a2219'], [0.3, '#3d3224'], [0.6, '#544631'], [0.85, '#6a5a41'], [1, '#807055']]);
const P_AGUA = paleta([[0, '#071116'], [0.35, '#0c1d24'], [0.65, '#132c35'], [1, '#1e4050']]);
const P_AREIA = paleta([[0, '#4a4030'], [0.4, '#625540'], [0.75, '#7a6b50'], [1, '#948562']]);
const P_NEVE = paleta([[0, '#6c7484'], [0.35, '#8e97a6'], [0.7, '#b3bac6'], [1, '#d6dbe3']]);
const P_PANT = paleta([[0, '#14170f'], [0.4, '#222719'], [0.75, '#2f3522'], [1, '#41462c']]);
const P_ROCHA = paleta([[0, '#1e1d22'], [0.35, '#2f2e35'], [0.65, '#424049'], [1, '#5b5862']]);
const P_NUVEM = paleta([[0, '#0f0d1c'], [0.5, '#1c1830'], [1, '#2e2846']]);

const MAT = {
  grama(x, y) {
    const lo = fbm(x, y, 4, 3, 11), md = fbm(x, y, 16, 2, 12);
    const bl = Math.max(vn(x, y, 96, 36, 13), vn(x + 5, y + 2, 128, 52, 14)); // folhas: riscos verticais curtos
    const t = 0.4 * lo + 0.2 * md + 0.3 * bl + 0.1 * hash2(x, y, 15); pal(P_GRAMA, t);
    const seco = sm(0.6, 0.74, fbm(x, y, 3, 2, 16)); if (seco > 0) mix('#57532f', seco * 0.45 * (0.5 + bl * 0.5));
    if (t < 0.36) mix('#1b150f', (0.36 - t) * 1.6); // terra entre os tufos
    if (hash2(x, y, 17) > 0.986 && bl > 0.55) mix('#9aa465', 0.5); // pontas de folha ao sol
  },
  flor(x, y) {
    MAT.grama(x, y); const v = vor(x, y, 22, 22, 71); if (v.id < 0.13) { const r = 0.13 + v.id * 0.6; if (v.f1 < r) { const cs = ['#a99bb6', '#b4a66a', '#9a5652', '#c9c4b4']; const c = rgb(cs[(v.id * 97 | 0) % 4]); const k = v.f1 / r; O[0] = c[0] * (1.05 - k * 0.35); O[1] = c[1] * (1.05 - k * 0.35); O[2] = c[2] * (1.05 - k * 0.35); if (k < 0.3) mix('#d8cf8a', 0.5); } else if (v.f1 < r * 1.5 && v.dx * LX + v.dy * LY < 0) mul(0.8); }
  },
  terra(x, y) { terraBase(x, y, P_TERRA, 52, 0.12, 41); },
  estrada(x, y) { terraBase(x, y, P_ESTR, 80, 0.2, 131); const r = fbm(x, y, 8, 2, 133); if (r > 0.62) mul(0.9); },
  praca(x, y) { pedras(x, y, 30, 61, { base: ['#4b4851', '#575148', '#625e58', '#3f3d45'], argamassa: '#17141a', junta: 0.07, chanfro: 0.32, musgo: 0.6 }); },
  agua(x, y) {
    const n = fbm(x, y, 4, 3, 51) * 0.7 + fbm(x, y, 12, 2, 52) * 0.3; pal(P_AGUA, n); const v = vor(x, y, 18, 18, 53, 1); const e = v.f2 - v.f1; if (e < 0.06) mix('#2f5864', (0.06 - e) * 4 * n);
  },
  areia(x, y) { const n = fbm(x, y, 5, 3, 71); const w = fbm(x, y, 3, 2, 72); const r = Math.sin((y + w * 40) * 0.55 + x * 0.05); pal(P_AREIA, n * 0.75 + 0.12 + r * 0.07); if (hash2(x, y, 73) > 0.97) mul(0.82); },
  neve(x, y) { const n = fbm(x, y, 4, 4, 81); pal(P_NEVE, n * 0.8 + 0.2); const d = fbm(x, y, 2, 2, 82); if (d < 0.42) mix('#5c6578', (0.42 - d) * 1.2); if (hash2(x, y, 83) > 0.993) mix('#ffffff', 0.7); },
  pantano(x, y) {
    const n = fbm(x, y, 5, 3, 91); pal(P_PANT, n); const p = fbm(x, y, 3, 3, 92);
    if (p < 0.4) { const k = sm(0.4, 0.33, p); mix('#0c1614', k * 0.9); if (k > 0.8 && hash2(x, y, 93) > 0.97) mix('#4f6a62', 0.5); } else if (p < 0.43) mul(0.75);
    if (hash2(x >> 1, y >> 2, 94) > 0.985) mix('#5c5a2c', 0.7);
  },
  nuvem(x, y) { pal(P_NUVEM, fbm(x, y, 3, 3, 101)); },
  lava(x, y) {
    const v = vor(x, y, 10, 10, 111, 0.95); const e = v.f2 - v.f1; pal(P_ROCHA, fbm(x, y, 8, 2, 112) * 0.5); mul(0.7);
    if (e < 0.16) { const k = 1 - e / 0.16; mix('#7a1c08', k); if (k > 0.45) mix('#ff7a1a', (k - 0.45) * 1.5); if (k > 0.8) mix('#ffd06a', (k - 0.8) * 3); }
  },
  rochaChao(x, y) {
    const v = vor(x, y, 9, 9, 121, 0.95); const e = v.f2 - v.f1; const g = fbm(x, y, 16, 3, 122); pal(P_ROCHA, 0.25 + g * 0.45 + v.id * 0.2);
    const h = sm(0.0, 0.25, e), sl = 1 - h; if (v.f1 > 0.001) { const d = (v.dx * LX + v.dy * LY) / v.f1; mul(1 + 0.3 * sl * d - 0.05 * sl); }
    if (e < 0.035) mix('#0d0c10', 0.85); else if (e < 0.06) mul(0.85);
  },
};
MAT.montanha = MAT.rochaChao;
function terraBase(x, y, P, cel, dens, s) {
  const n = fbm(x, y, 6, 3, s) * 0.75 + fbm(x, y, 24, 2, s + 1) * 0.25; pal(P, n * 0.9 + hash2(x, y, s + 2) * 0.1);
  const um = fbm(x, y, 3, 2, s + 3); if (um < 0.4) mul(0.86); // manchas úmidas
  const v = vor(x, y, cel, cel, s + 4); if (v.id < dens) { const r = 0.22 + v.id * 0.9; const d = v.dx * LX + v.dy * LY;
    if (v.f1 < r) { const c = 0.42 + v.id * 1.4; O[0] = 70 * c + 40; O[1] = 64 * c + 36; O[2] = 58 * c + 34; mul(0.62 + 0.55 * (d / r) * (v.f1 / r) + 0.12 * (1 - v.f1 / r)); }
    else if (v.f1 < r * 1.45 && d < 0) mul(0.72); }
}
// calçamento/lajes por Voronoi: cada pedra com cor própria, chanfro iluminado, juntas escuras com musgo e sujeira
function pedras(x, y, cel, s, o) {
  const v = vor(x, y, cel, o.celY || cel, s, o.jit ?? 0.85, o.P || N, o.Py || o.P || N); const e = v.f2 - v.f1; const B = o.base; const c = rgb(B[(v.id * 977 | 0) % B.length]);
  const tom = 0.82 + v.id * 0.32 + (fbm(x, y, 32, 2, s + 3) - 0.5) * 0.22; O[0] = c[0] * tom; O[1] = c[1] * tom; O[2] = c[2] * tom;
  const h = sm(o.junta, o.junta + o.chanfro, e), sl = 1 - h; const ux = v.dx, uy = v.dy, l = Math.hypot(ux, uy) || 1; const d = (ux * LX + uy * LY) / l;
  mul(1 + 0.5 * sl * d - 0.12 * sl);
  const suj = fbm(x, y, 5, 3, s + 5); mul(0.86 + suj * 0.24);
  if (e < o.junta) { const a = rgb(o.argamassa); O[0] = a[0]; O[1] = a[1]; O[2] = a[2]; if (o.musgo && fbm(x, y, 7, 2, s + 7) > o.musgo) mix('#2c3a1f', 0.75); else mix('#2a2219', hash2(x, y, s + 8) * 0.4); }
  else if (e < o.junta * 1.6) mul(0.7);
  if (o.trincas && v.id > 0.85) { const t = Math.abs(vn(x, y, 40, 40, s + 9) - 0.5); if (t < 0.025) mul(0.55); }
}
// ---------- geração e cache ----------
const cacheMat = new Map();
// ganho: a pós-produção do jogo (mundo "morto", noite, neblina) já escurece muito; a textura sai um pouco mais clara que o alvo final
function gerar(fn, W = N, H = N, g = 1) { const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { fn(x, y); const i = (y * W + x) * 4; d[i] = O[0] * g; d[i + 1] = O[1] * g; d[i + 2] = O[2] * g; d[i + 3] = 255; } return d; }
export const temMat = (id) => !!MAT[id];
export function material(id) { const k = MAT[id] ? id : 'grama'; let m = cacheMat.get(k); if (!m) { m = gerar(MAT[k], N, N, k === 'agua' || k === 'lava' ? 1.25 : k === 'neve' ? 1.12 : k === 'areia' ? 1.3 : 1.5); cacheMat.set(k, m); } return m; }
export function canvasDe(d, W = N, H = N) { const c = cv(W, H); const x = c.getContext('2d'); const im = x.createImageData(W, H); im.data.set(d); x.putImageData(im, 0, 0); return c; }
// lajes de masmorra por tema e topo de parede (cascalho irregular)
export function pisoMasmorra(cores) { const k = 'pm' + cores.join(); let m = cacheMat.get(k); if (!m) { m = canvasDe(gerar((x, y) => pedras(x, y, 16, 201, { base: [cores[0], cores[1], cores[0], cores[3]], argamassa: cores[2], junta: 0.06, chanfro: 0.22, jit: 0.55, musgo: 0.72, trincas: true }), N, N, 1.15)); cacheMat.set(k, m); } return m; }
export function topoParede(cores) { const k = 'tp' + cores.join(); let m = cacheMat.get(k); if (!m) { m = canvasDe(gerar((x, y) => { pedras(x, y, 26, 221, { base: [cores[2], cores[3], cores[2]], argamassa: '#07060a', junta: 0.08, chanfro: 0.3, jit: 0.95 }); mul(0.8); })); cacheMat.set(k, m); } return m; }

// warp para as fronteiras: deslocamento por ruído (periódico em N)
export let WARP = null;
export function warp() { if (WARP) return WARP; const X = new Int8Array(N * N), Y = new Int8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; const cl = (v) => Math.max(-22, Math.min(22, Math.round(v * 2.3))); X[i] = cl((fbm(x, y, 5, 3, 901) - 0.5) * 26 + (vn(x, y, 16, 16, 903) - 0.5) * 12 + (vn(x, y, 48, 48, 905) - 0.5) * 5); Y[i] = cl((fbm(x, y, 5, 3, 902) - 0.5) * 26 + (vn(x, y, 16, 16, 904) - 0.5) * 12 + (vn(x, y, 48, 48, 906) - 0.5) * 5); } WARP = { X, Y }; return WARP; }

// chão de um mapa externo inteiro, pixel a pixel, em faixas de uma linha de tiles. grupos: array por tile com o id do material;
// fixo: Set de materiais que não "sangram" (praça, ponte, pisos). Devolve nada: pinta direto no contexto x.
const BORDA = { agua: rgb('#10140f'), lava: rgb('#140806'), pantano: rgb('#11130d') };
export function pintarChao(x, m, grupos, fixo) {
  const TS = 32, W = m.w * TS, Wp = m.w, Hp = m.h; const { X: WX, Y: WY } = warp(); const mats = {}; for (const g of new Set(grupos)) mats[g] = material(g);
  const im = x.createImageData(W, TS), d = im.data;
  for (let j = 0; j < Hp; j++) {
    for (let py = 0; py < TS; py++) { const Y = j * TS + py, yr = (Y & 255) << 8;
      for (let X = 0; X < W; X++) {
        const k = yr | (X & 255), g0 = grupos[j * Wp + (X >> 5)]; let g = g0, g2 = g0;
        if (!fixo.has(g0)) { let tx = (X + WX[k]) >> 5, ty = (Y + WY[k]) >> 5; tx = tx < 0 ? 0 : tx >= Wp ? Wp - 1 : tx; ty = ty < 0 ? 0 : ty >= Hp ? Hp - 1 : ty; g = grupos[ty * Wp + tx]; if (fixo.has(g)) g = g0;
          let ux = (X + (WX[k] >> 1)) >> 5, uy = (Y + (WY[k] >> 1)) >> 5; ux = ux < 0 ? 0 : ux >= Wp ? Wp - 1 : ux; uy = uy < 0 ? 0 : uy >= Hp ? Hp - 1 : uy; g2 = grupos[uy * Wp + ux]; if (fixo.has(g2)) g2 = g0; }
        const M = mats[g], si = k << 2, o = (py * W + X) << 2; let r = M[si], gg = M[si + 1], b = M[si + 2];
        if (g2 !== g) { const bc = BORDA[g] || BORDA[g2]; if (bc) { const c = bc; r = r * 0.35 + c[0] * 0.65; gg = gg * 0.35 + c[1] * 0.65; b = b * 0.35 + c[2] * 0.65; } else { r *= 0.8; gg *= 0.8; b *= 0.8; } }
        d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = 255;
      }
    }
    x.putImageData(im, 0, j * TS);
  }
}
// variação de grande escala (quebra a repetição de 256 px): manchas multiplicadas, suaves, em espaço de mundo
export function manchas(x, m, semente = 7) {
  const w = m.w * 2, h = m.h * 2, c = cv(w, h), cx = c.getContext('2d'), im = cx.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = fbm(i, j, 1, 3, semente, 12) * 0.6 + fbm(i, j, 1, 2, semente + 5, 5) * 0.4; const k = 0.74 + n * 0.3, q = (j * w + i) * 4; im.data[q] = 255 * Math.min(1, k * 1.02); im.data[q + 1] = 255 * Math.min(1, k); im.data[q + 2] = 255 * Math.min(1, k * 0.97); im.data[q + 3] = 255; }
  cx.putImageData(im, 0, 0); x.save(); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.globalCompositeOperation = 'multiply'; x.drawImage(c, 0, 0, w, h, 0, 0, m.w * 32, m.h * 32); x.restore();
}

// ---------- prédios: telhado de telhas/ardósia com cumeeira, beiral, chaminé; fachada de pedra ou enxaimel com janelas ----------
const TELHA = { telhado: ['#5e3328', 'barro'], telhadoAz: ['#343c4e', 'ardosia'], telhadoVd: ['#37412f', 'barro'], telhadoCz: ['#3d3c43', 'ardosia'], telhadoMr: ['#4a372a', 'madeira'], telhadoRx: ['#41313f', 'ardosia'], telhadoPr: ['#2a282f', 'ardosia'], telhadoOc: ['#5a4b30', 'barro'] };
const FACHADA_PEDRA = new Set(['telhadoAz', 'telhadoCz', 'telhadoPr', 'telhadoRx']);
export const FACH = 26; // altura da fachada (px) na última linha do prédio
const cachePred = new Map();
export function predio(w, h, tel = 'telhado', ruina = false, portaX = -1) {
  const key = `${w}x${h}${tel}${ruina ? 'r' : ''}${portaX}`; let c = cachePred.get(key); if (c) return c;
  const W = w * 32, H = h * 32, F = FACH, RH = H - F; const [corT, tipo] = TELHA[tel] || TELHA.telhado; const CT = rgb(corT); const yr = Math.round(RH * 0.4);
  const pedra = FACHADA_PEDRA.has(tel); const S = w * 7 + h * 13 + tel.length;
  const chX = Math.floor(W * 0.72), chY = Math.max(2, yr - 12), chW = 11, chH = 15;
  const d = gerar((x, y) => {
    if (y < RH) { // ---- telhado
      const perto = y >= yr; const dd = perto ? y - yr - 2 : yr - 1 - y; const rh = perto ? (tipo === 'ardosia' ? 6 : 5) : 4;
      if (dd < 0 || (perto && y - yr < 3)) { O[0] = CT[0] * 0.55; O[1] = CT[1] * 0.55; O[2] = CT[2] * 0.55; const k = (x + 3) % 7; if (y === yr) mul(1.45); if (k === 0) mul(0.6); else if (k === 1) mul(1.25); return; } // cumeeira
      const row = Math.floor(dd / rh), v = (dd % rh) / rh; const sw = tipo === 'ardosia' ? 9 : 7; const off = (row % 2) * (sw >> 1) + (hash2(row, S, 3) * 3 | 0); const col = Math.floor((x + off) / sw), u = ((x + off) % sw) / sw; const id = hash2(col, row + (perto ? 0 : 999), S);
      const tom = 0.78 + id * 0.38; O[0] = CT[0] * tom; O[1] = CT[1] * tom; O[2] = CT[2] * tom;
      if (tipo === 'barro') { const cv2 = Math.sin(u * Math.PI); mul(0.78 + cv2 * 0.36); } // telha canal: arredondada
      if (tipo === 'madeira') { if (hash2(x, row, S + 9) > 0.7) mul(0.9); }
      // borda de baixo da fiada pega luz; topo fica na sombra da fiada de cima
      const vv = perto ? v : 1 - v; if (vv > 0.78) mul(1.18); else if (vv < 0.25) mul(0.66 + vv);
      if (u < 1 / sw) mul(0.55);
      if (!perto) mul(1.24 - (yr - y) / Math.max(1, yr) * 0.12); else mul(0.98 - (y - yr) / Math.max(1, RH - yr) * 0.2);
      // musgo, líquen, escorrimentos e telhas faltando
      const mo = fbm(x, y, 6, 3, S + 11, 256); if (mo > 0.63) mix('#3a4230', Math.min(0.45, (mo - 0.63) * 3));
      const es = vn(x, y, Math.max(2, w * 3), 2, S + 13, 256); if (es > 0.62) mul(1 - (es - 0.62) * 0.7);
      if (hash2(x, y, S + 15) > 0.995) mix('#8c8a72', 0.4);
      { const l = O[0] * 0.3 + O[1] * 0.55 + O[2] * 0.15; mix([l, l * 0.98, l * 1.02], 0.22); }
      if (id < (ruina ? 0.1 : 0.01)) { O[0] = 34; O[1] = 26; O[2] = 24; if (ruina && (x % 9 === 0)) { O[0] = 52; O[1] = 36; O[2] = 24; } }
      // beirais laterais e beiral de baixo
      if (x < 3 || x >= W - 3) mul(0.55); else if (x < 5 || x >= W - 5) mul(0.8);
      if (y >= RH - 3) mul(0.45);
      // chaminé (atravessa a cumeeira) e sua sombra
      if (x >= chX && x < chX + chW && y >= chY && y < chY + chH) { pedras(x, y, 4, S + 21, { base: ['#4a4650', '#55504a', '#3e3b42'], argamassa: '#18151a', junta: 0.08, chanfro: 0.3, P: 64 }); if (y < chY + 5) mul(1.2); else mul(0.68); if (x >= chX + 2 && x < chX + chW - 2 && y >= chY + 1 && y < chY + 5) { O[0] = 10; O[1] = 8; O[2] = 12; } if (x >= chX + chW - 2) mul(0.6); }
      else if (x >= chX + chW && x < chX + chW + 6 && y >= chY + 3 && y < chY + chH + 4) mul(0.62);
      return;
    }
    // ---- fachada
    const fy = y - RH; const tileX = Math.floor(x / 32), lx = x % 32;
    if (pedra) { pedras(x, fy, Math.max(3, Math.round(W / 12)), S + 31, { base: ['#4c4954', '#56524c', '#45424b', '#5c5850'], argamassa: '#141217', junta: 0.07, chanfro: 0.3, jit: 0.5, celY: 4, P: W, Py: 32 }); mul(0.95); }
    else { // enxaimel: reboco sujo + vigas escuras
      const n = fbm(x, fy, 8, 3, S + 41, 256); O[0] = 92 + n * 34; O[1] = 82 + n * 30; O[2] = 68 + n * 22; mul(0.72); if (vn(x, fy, Math.max(2, w * 4), 2, S + 42, 256) > 0.6) mul(0.86);
      const viga = lx < 3 || lx > 29 || fy < 3 || (fy >= 12 && fy < 14); const dg = Math.abs((lx - 3) * (F - 8) / 26 - (fy - 3)) < 1.3 && fy > 3 && fy < F - 5 && (tileX % 2 === 1) && tileX !== portaX;
      if (viga || dg) { O[0] = 40; O[1] = 30; O[2] = 22; mul(0.8 + hash2(x >> 1, fy, S + 43) * 0.3); if (lx === 3 || fy === 3) mul(1.35); }
      if (fy >= F - 5) { pedras(x, fy, Math.round(W / 7), S + 45, { base: ['#3e3b42', '#4a4650'], argamassa: '#121014', junta: 0.08, chanfro: 0.3, jit: 0.4, celY: 4, P: W, Py: 32 }); }
    }
    // sujeira subindo do chão e sombra do beiral
    if (fy > F - 9) mul(0.92 - (fy - (F - 9)) * 0.02); if (fy < 6) mul(0.5 + fy * 0.08);
    if (pedra && fy > F - 6 && fbm(x, fy, 10, 2, S + 47, 256) > 0.55) mix('#2c3820', 0.5);
    // janelas (não no tile da porta, nem nas pontas de prédios estreitos)
    const temJan = tileX !== portaX && (w <= 3 || (tileX > 0 && tileX < w - 1)) && (tileX + (w > 5 ? 0 : 1)) % 2 === 1;
    if (temJan && lx >= 9 && lx < 23 && fy >= 6 && fy < 20) {
      if (lx < 10 || lx >= 22 || fy < 7 || fy >= 19) { O[0] = 26; O[1] = 18; O[2] = 14; return; }
      const brilho = 0.35 + hash2(tileX, S, 51) * 0.5; O[0] = 58 * brilho + 20; O[1] = 44 * brilho + 18; O[2] = 26 * brilho + 20; if (lx === 15 || lx === 16 || fy === 12) { O[0] = 30; O[1] = 22; O[2] = 16; } if (fy < 10 && lx < 15) mix('#8a7a5a', 0.25);
    } else if (temJan && lx >= 8 && lx < 24 && fy >= 20 && fy < 22) { O[0] = 70; O[1] = 64; O[2] = 60; if (fy === 21) mul(0.6); } // peitoril
  }, W, H, 1.4);
  c = canvasDe(d, W, H); cachePred.set(key, c); return c;
}
// porta no tile da fachada: topo transparente (o telhado aparece), arco de pedra, tábuas, ferragens e degrau
export function porta(pedra = false) {
  const k = 'porta' + (pedra ? 1 : 0); let c = cachePred.get(k); if (c) return c; const F = FACH, y0 = 32 - F;
  const d = gerar((x, y) => {
    const dx = x - 15.5; const arco = y - (y0 + 9) + Math.sqrt(Math.max(0, 64 - dx * dx)) * 0.9; const dentro = Math.abs(dx) < 7 && y >= y0 + 4 && arco > 0 && y < 31; const moldura = Math.abs(dx) < 9.5 && y >= y0 + 2 && y < 31 && !dentro && (y - (y0 + 9) + Math.sqrt(Math.max(0, 90 - dx * dx)) * 0.9 > 0);
    if (moldura) { pedras(x, y, 4, 61, { base: ['#58545e', '#4c4852'], argamassa: '#151217', junta: 0.08, chanfro: 0.35, P: 32 }); return; }
    if (dentro) { const tab = Math.floor((x - 8.5) / 3.5); O[0] = 58; O[1] = 38; O[2] = 24; mul(0.75 + hash2(tab, 1, 62) * 0.35 + fbm(x, y, 16, 2, 63, 64) * 0.2); if ((x - 8.5) % 3.5 < 0.8) mul(0.5); if (y === y0 + 13 || y === y0 + 21) { O[0] = 34; O[1] = 32; O[2] = 34; } if (x === 19 && y === y0 + 17) { O[0] = 150; O[1] = 120; O[2] = 70; } if (y > 28) mul(0.7); return; }
   
  }, 32, 32, 1.35);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const i = (y * 32 + x) * 4; const dx = x - 15.5; const dentro = Math.abs(dx) < 9.5 && y >= y0 + 2 && y < 31 && (y - (y0 + 9) + Math.sqrt(Math.max(0, 90 - dx * dx)) * 0.9 > 0); if (!dentro) d[i + 3] = 0; }
  for (let x = 6; x < 26; x++) { const i = (31 * 32 + x) * 4; d[i] = 74; d[i + 1] = 70; d[i + 2] = 72; d[i + 3] = 255; } // degrau
  void pedra; c = canvasDe(d, 32, 32); cachePred.set(k, c); return c;
}
// muro de pedra visto de cima (topo de cascalho + face frontal), liga com vizinhos
export function muro(viz = {}) {
  const k = 'muro' + (viz.n ? 1 : 0) + (viz.s ? 1 : 0) + (viz.w ? 1 : 0) + (viz.e ? 1 : 0); let c = cachePred.get(k); if (c) return c;
  const x0 = viz.w ? 0 : 5, x1 = viz.e ? 32 : 27, y0 = viz.n ? 0 : 4, y1 = viz.s ? 32 : 26, fr = viz.s ? 0 : 6;
  const d = gerar((x, y) => {
    if (x < x0 || x >= x1 || y < y0 || y >= y1 + fr) { O[0] = O[1] = O[2] = 0; return; }
    if (y >= y1) { pedras(x, y, 5, 71, { base: ['#3e3b44', '#46423c', '#38363e'], argamassa: '#0e0c10', junta: 0.08, chanfro: 0.3, jit: 0.4, celY: 4, P: 32 }); mul(0.72 - (y - y1) * 0.03); return; }
    pedras(x, y, 6, 73, { base: ['#5a5662', '#625c54', '#4e4b56'], argamassa: '#141118', junta: 0.09, chanfro: 0.34, P: 32 }); if (fbm(x, y, 4, 2, 75, 32) > 0.62) mix('#34402a', 0.5);
    if (!viz.w && x < x0 + 2) mul(1.15); if (!viz.e && x >= x1 - 2) mul(0.7); if (!viz.n && y < y0 + 2) mul(1.2);
  }, 32, 32, 1.4);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (x < x0 || x >= x1 || y < y0 || y >= Math.min(32, y1 + fr)) d[(y * 32 + x) * 4 + 3] = 0;
  c = canvasDe(d, 32, 32); cachePred.set(k, c); return c;
}
