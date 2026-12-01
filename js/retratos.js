// Retratos ilustrados por camadas (estilo Picrew): capa, roupa, pescoço, rosto, barba, cabelo e elmo, recortados das
// folhas do Conclave Hero Forge (assets/retrato). O herói escolhe as peças no criador; os NPCs ganham uma combinação
// fixa calculada da aparência deles (tom de pele, cor do cabelo, barba, armadura e classe).
import { PECAS } from './dados/retratos.js';

const BASE = 'assets/retrato/';
const POR = {}; for (const [k, arr] of Object.entries(PECAS)) for (const e of arr) POR[e.id] = { ...e, k };
export const pecas = (k) => PECAS[k] || [];
export const peca = (id) => POR[id] || null;
export const urlPeca = (id) => { const e = POR[id]; return e ? `${BASE}${e.k}/${id}.webp` : ''; };

// ---------- carregamento ----------
const IMG = new Map(); let pronto = false, prom = null;
export function carregar() {
  if (prom) return prom;
  const todos = Object.values(POR);
  prom = Promise.all(todos.map((e) => new Promise((r) => { const im = new Image(); im.decoding = 'async'; im.onload = () => { IMG.set(e.id, im); r(); }; im.onerror = () => r(); im.src = urlPeca(e.id); })))
    .then(() => { pronto = true; try { window.dispatchEvent(new Event('retratos-prontos')); } catch (x) { /* ok */ } });
  return prom;
}
export const prontos = () => pronto;

// ---------- escolha automática (NPCs e heróis antigos) ----------
const rgb = (h) => { h = String(h || '#888888').replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0]; };
const dist = (a, b) => { const p = rgb(a), q = rgb(b); return Math.hypot(p[0] - q[0], (p[1] - q[1]) * 1.2, p[2] - q[2]); };
const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const tipoRoupa = (vis = {}) => { const c = vis.cls || ''; if (vis.cat === 'pesada') return 'pesada'; if (vis.cat === 'media') return 'media'; if (['mago', 'feiticeiro', 'bruxo'].includes(c)) return 'manto'; if (c === 'ladino' || c === 'patrulheiro') return vis.cat === 'leve' ? 'couro' : 'capuz'; if (vis.cat === 'leve') return 'couro'; if (c === 'clerigo' || c === 'druida') return 'manto'; return 'tunica'; };
export function escolherAuto(ap = {}, vis = {}, semente = '') {
  const fem = !!ap.fem; const seed = semente || ap.__id || JSON.stringify([ap.pele, ap.cabeloCor, ap.cabelo, ap.barba, ap.rosto]); const h = hash(seed);
  const querBarba = !fem && (ap.barba | 0) > 0; const careca = (ap.cabelo | 0) === 0;
  let cands = PECAS.cabeca.filter((e) => !e.fam && !!e.fem === fem && (careca ? e.calvo : !e.calvo) && (querBarba || !e.barba));
  if (!cands.length) cands = PECAS.cabeca.filter((e) => !e.fam && !!e.fem === fem);
  const nota = (e) => dist(e.pele, ap.pele) + 0.55 * (e.calvo ? 0 : dist(e.cabelo, ap.cabeloCor)) - (querBarba && e.barba ? 60 : 0);
  cands.sort((a, b) => nota(a) - nota(b)); const cab = cands[h % Math.min(3, cands.length)];
  const sel = { cab: cab.id };
  if (cab.calvo && !careca) { const cs = PECAS.cabelo.slice().sort((a, b) => dist(a.cor, ap.cabeloCor) - dist(b.cor, ap.cabeloCor)); sel.cabelo = cs[(h >>> 3) % Math.min(4, cs.length)].id; }
  if (querBarba && !cab.barba) sel.barba = PECAS.barba[(h >>> 5) % PECAS.barba.length].id;
  const tr = tipoRoupa(vis); const rs = PECAS.roupa.filter((e) => e.tipo === tr); const lista = rs.length ? rs : PECAS.roupa; sel.rou = lista[(h >>> 7) % lista.length].id;
  if (ap.capa) sel.capa = PECAS.capa[(h >>> 9) % PECAS.capa.length].id;
  return sel;
}
export const selecaoDe = (ap = {}, vis = {}) => (ap.arte && ap.arte.cab ? ap.arte : escolherAuto(ap, vis));

// ---------- composição ----------
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function por(x, id, { w = null, h = null, cx, topo = null, base = null }) {
  const im = IMG.get(id); if (!im) return null; const s = w ? w / im.width : h / im.height; const W = im.width * s, H = im.height * s; const X = cx - W / 2, Y = topo != null ? topo : base - H;
  x.drawImage(im, X, Y, W, H); return { x: X, y: Y, w: W, h: H };
}
// desenha o retrato num canvas W×H (escala base 400×460); fundo opcional
export function compor(sel, W = 400, H = 460, { fundo = true } = {}) {
  if (!pronto || !sel || !IMG.get(sel.cab)) return null;
  const c = cv(W, H); const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  if (fundo) { const g = x.createRadialGradient(W / 2, H * 0.36, W * 0.05, W / 2, H * 0.45, W * 0.8); g.addColorStop(0, '#3e3346'); g.addColorStop(0.6, '#1f1924'); g.addColorStop(1, '#0c0a10'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  x.save(); x.scale(W / 400, H / 460); const cx = 200;
  if (sel.capa) por(x, sel.capa, { w: 420, cx, topo: 150 });
  // cabeça medida antes, para o pescoço
  const ce = POR[sel.cab]; const hh = 225, hw = (ce.w / ce.h) * hh, hy = 250 - hh;
  { const pc = rgb(ce.pele).map((v) => v * 0.78); x.fillStyle = `rgb(${pc[0] | 0},${pc[1] | 0},${pc[2] | 0})`; const nw = hw * 0.3; x.beginPath(); x.roundRect ? x.roundRect(cx - nw / 2, 236, nw, 40, 8) : x.rect(cx - nw / 2, 236, nw, 40); x.fill(); }
  if (sel.rou) por(x, sel.rou, { w: 340, cx, topo: 212 });
  // rosto com a base esfumada, para encaixar na gola sem corte reto
  { const im = IMG.get(sel.cab); const t = cv(Math.ceil(hw), Math.ceil(hh)); const tx = t.getContext('2d'); tx.drawImage(im, 0, 0, hw, hh); tx.globalCompositeOperation = 'destination-in'; const g = tx.createLinearGradient(0, hh * 0.86, 0, hh); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); tx.fillStyle = g; tx.fillRect(0, 0, hw, hh); x.drawImage(t, cx - hw / 2, hy); }
  if (sel.barba) por(x, sel.barba, { w: hw * 0.56, cx, topo: hy + hh * 0.6 });
  if (sel.cabelo) por(x, sel.cabelo, { w: hw * 1.12, cx, topo: hy - hh * 0.06 });
  if (sel.elmo) por(x, sel.elmo, { h: hh * 0.92, cx, topo: hy - hh * 0.02 });
  x.restore();
  if (fundo) { const v = x.createRadialGradient(W / 2, H / 2, W * 0.35, W / 2, H / 2, W * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = v; x.fillRect(0, 0, W, H); }
  return c;
}
// cache por seleção e tamanho
const cache = new Map();
export function retratoDe(ap, vis, W, H, op = {}) {
  const sel = selecaoDe(ap, vis); const k = JSON.stringify([sel, W, H, op.fundo !== false]); let c = cache.get(k); if (c) return c;
  c = compor(sel, W, H, op); if (c) { if (cache.size > 120) cache.delete(cache.keys().next().value); cache.set(k, c); } return c;
}
