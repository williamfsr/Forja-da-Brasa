// v21: interface em metal que acompanha a Inércia — ruína enferrujada e rachada (inércia alta) → ferro → aço → prata polida (inércia zero).
// Texturas geradas em canvas (ruído de valor, manchas de ferrugem, picadas, riscos, chanfro, rebites, rachaduras) e aplicadas como
// variáveis CSS (--m-placa, --m-moldura, cores). Ver css/v21.css.
import { hash2 } from './gfx.js';

export const TIERS = [
  { id: 'prata', nome: 'Prata', claro: '#eef2f7', medio: '#aeb6c1', escuro: '#4e5662', acento: '#a8d4ff', titulo: '#f0f4f8', texto: '#dfe3e8', suave: '#9aa3ae', base: [26, 29, 35], ferr: 0, racha: 0 },
  { id: 'aco', nome: 'Aço polido', claro: '#cdd2d9', medio: '#888f9a', escuro: '#3c414a', acento: '#c4d8ea', titulo: '#e2e6eb', texto: '#d8dade', suave: '#959aa2', base: [24, 25, 30], ferr: 0.08, racha: 0 },
  { id: 'ferro', nome: 'Aço escuro', claro: '#a3a3a6', medio: '#66666b', escuro: '#2d2d32', acento: '#d9b26e', titulo: '#d2cec6', texto: '#d2cec6', suave: '#8e8a84', base: [22, 21, 24], ferr: 0.25, racha: 0.15 },
  { id: 'corroido', nome: 'Ferro corroído', claro: '#8e7c69', medio: '#5c4c3e', escuro: '#2a221c', acento: '#c97a3c', titulo: '#cda57c', texto: '#d0c5b5', suave: '#8f8270', base: [22, 18, 15], ferr: 0.5, racha: 0.45 },
  { id: 'ruina', nome: 'Ruína enferrujada', claro: '#9c5c32', medio: '#6a3a1e', escuro: '#2a1610', acento: '#d4652c', titulo: '#c78552', texto: '#cbb9a4', suave: '#8c7562', base: [20, 14, 11], ferr: 0.85, racha: 0.85 },
];
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function vn(x, y, s) { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); const a = hash2(x0, y0, s), b = hash2(x0 + 1, y0, s), c = hash2(x0, y0 + 1, s), d = hash2(x0 + 1, y0 + 1, s); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; }
// ruído periódico em P (para a placa ladrilhar sem emenda)
function vp(x, y, c, s, P) { const X = (x * c) / P, Y = (y * c) / P, x0 = Math.floor(X), y0 = Math.floor(Y), fx = X - x0, fy = Y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); const w = (i) => ((i % c) + c) % c; const a = hash2(w(x0), w(y0), s), b = hash2(w(x0 + 1), w(y0), s), cc = hash2(w(x0), w(y0 + 1), s), d = hash2(w(x0 + 1), w(y0 + 1), s); return a + (b - a) * sx + (cc - a) * sy + (a - b - cc + d) * sx * sy; }
const fbmP = (x, y, c, o, s, P) => { let t = 0, a = 1, n = 0; for (let i = 0; i < o; i++) { t += a * vp(x, y, c << i, s + i * 13, P); n += a; a *= 0.5; } return t / n; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// placa de fundo (escura, para leitura): metal escovado + manchas de ferrugem + picadas + riscos
function placa(T) {
  const P = 256, c = canvas(P, P), x = c.getContext('2d'), im = x.createImageData(P, P), d = im.data; const [br, bg, bb] = T.base;
  for (let y = 0; y < P; y++) for (let i = 0; i < P; i++) { const q = (y * P + i) * 4;
    const esc = vp(i, y, 64, 3, P) * 0.5 + vp(i, y * 0.05 + 3, 128, 5, P) * 0.5; const g = fbmP(i, y, 4, 4, 7, P); let k = 0.86 + 0.2 * g + 0.1 * (esc - 0.5);
    let r = br * k, gg = bg * k, b = bb * k;
    const fe = fbmP(i, y, 3, 4, 11, P); const lim = 1 - T.ferr * 0.55; if (fe > lim) { const a = Math.min(1, (fe - lim) * 4) * (0.35 + 0.4 * T.ferr); const t = vp(i, y, 32, 13, P); r += (50 + 30 * t - r) * a; gg += (25 + 12 * t - gg) * a; b += (13 + 6 * t - b) * a; }
    if (hash2(i, y, 17) > 0.996 - T.ferr * 0.01) { r *= 0.5; gg *= 0.5; b *= 0.5; }
    const risco = vp(i * 0.3 + y, y * 0.02, 64, 19, P); if (risco > 0.93) { const a = (risco - 0.93) * 6 * (1 - T.ferr * 0.6); r += 40 * a; gg += 40 * a; b += 44 * a; }
    d[q] = r; d[q + 1] = gg; d[q + 2] = b; d[q + 3] = 255; }
  x.putImageData(im, 0, 0); return c.toDataURL('image/png');
}
// moldura em 9 fatias: barra de metal chanfrada, gravação, rebites; rachaduras e lascas quando enferrujada
function moldura(T, S = 96, B = 22, fino = false) {
  const c = canvas(S, S), x = c.getContext('2d'), im = x.createImageData(S, S), d = im.data; const cl = hex(T.claro), md = hex(T.medio), es = hex(T.escuro); const ru = [122, 58, 24], ru2 = [70, 30, 14];
  const riv = fino ? [] : [[11, 11], [S - 12, 11], [11, S - 12], [S - 12, S - 12], [S / 2, 6], [S / 2, S - 7], [6, S / 2], [S - 7, S / 2]];
  for (let y = 0; y < S; y++) for (let i = 0; i < S; i++) { const q = (y * S + i) * 4; const dd = Math.min(i, y, S - 1 - i, S - 1 - y); if (dd >= B) { d[q + 3] = 0; continue; }
    const u = dd / B; // 0 borda externa → 1 borda interna
    let lado = 0; if (dd === i || dd === y) lado = 1; else lado = -1; // cima/esquerda iluminados
    const perfil = u < 0.12 ? 1.25 : u < 0.2 ? 0.75 : u > 0.88 ? 0.6 : u > 0.8 ? 1.15 : 0.95 + 0.08 * Math.sin(u * 9); let k = perfil * (1 + 0.16 * lado);
    const n = vn(i * 0.35, y * 0.35, 5) * 0.6 + vn(i * 1.3, y * 1.3, 6) * 0.4; let r = md[0] + (cl[0] - md[0]) * (k - 0.8) * 1.8, g = md[1] + (cl[1] - md[1]) * (k - 0.8) * 1.8, b = md[2] + (cl[2] - md[2]) * (k - 0.8) * 1.8;
    if (k < 0.8) { r = es[0] + (md[0] - es[0]) * (k / 0.8); g = es[1] + (md[1] - es[1]) * (k / 0.8); b = es[2] + (md[2] - es[2]) * (k / 0.8); }
    r *= 0.88 + 0.24 * n; g *= 0.88 + 0.24 * n; b *= 0.88 + 0.24 * n;
    if (u > 0.5 && u < 0.56 && !fino) { r *= 0.55; g *= 0.55; b *= 0.55; } // gravação
    const fe = vn(i * 0.18, y * 0.18, 9) * 0.65 + vn(i * 0.7, y * 0.7, 10) * 0.35; const lim = 1 - T.ferr * 0.75; if (fe > lim) { const a = Math.min(1, (fe - lim) * 5); const t = vn(i * 2, y * 2, 12); const C = t > 0.5 ? ru : ru2; r += (C[0] * (0.8 + 0.4 * t) - r) * a; g += (C[1] * (0.8 + 0.4 * t) - g) * a; b += (C[2] - b) * a; }
    for (const [cx, cy] of riv) { const dr = Math.hypot(i - cx, y - cy); if (dr < 3.6) { const l = 1 + ((cx - i) * 0.6 + (cy - y) * 0.8) / 3.6 * 0.5; const C = T.ferr > 0.6 ? ru : md; r = C[0] * l * 1.1; g = C[1] * l * 1.1; b = C[2] * l * 1.1; if (dr > 3) { r *= 0.4; g *= 0.4; b *= 0.4; } } }
    let a = 255; if (T.racha > 0) { const cr = Math.abs(vn(i * 0.25 + y * 0.12, y * 0.25 - i * 0.05, 21) - 0.5); if (cr < 0.012 + 0.02 * T.racha && vn(i * 0.08, y * 0.08, 23) < T.racha) { r *= 0.15; g *= 0.15; b *= 0.15; } if (u < 0.22 && vn(i * 0.22, y * 0.22, 25) > 1 - T.racha * 0.32) a = 0; }
    d[q] = r; d[q + 1] = g; d[q + 2] = b; d[q + 3] = a; }
  x.putImageData(im, 0, 0); return c.toDataURL('image/png');
}
const cache = {}; let atual = -1;
export function tierDe(inercia) { return Math.max(0, Math.min(4, Math.round((inercia / 10) * 4))); }
export function aplicar(inercia) {
  if (typeof document === 'undefined') return; const k = tierDe(inercia); if (k === atual) return; atual = k; const T = TIERS[k];
  const c = (cache[k] ||= { placa: placa(T), moldura: moldura(T), fino: moldura(T, 48, 10, true) }); const st = document.documentElement.style;
  st.setProperty('--m-placa', `url(${c.placa})`); st.setProperty('--m-moldura', `url(${c.moldura})`); st.setProperty('--m-fina', `url(${c.fino})`);
  for (const p of ['claro', 'medio', 'escuro', 'acento', 'titulo', 'texto', 'suave']) st.setProperty('--m-' + p, T[p]);
  document.body.dataset.metal = T.id; document.body.classList.add('metal');
}
export const tierAtual = () => TIERS[Math.max(0, atual)];
