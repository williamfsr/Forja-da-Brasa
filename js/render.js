// Renderização 32 bits: vista em resolução do aparelho (zoom inteiro), mapas assados, objetos com profundidade, luz, sombras e partículas.
import { FACH } from './texturas.js';
import { TS, assarExterno, assarMasmorra, spriteObjeto, ehObjeto, aplicarEscuridao, sombraEntidade, Particulas } from './arte.js';
import { spritePessoa } from './pessoa.js';
import { spriteMonstro, TAMANHO_SPR } from './monstros.js';
import { texto, hash2 } from './gfx.js';

import { ITENS } from './srd.js';
import { CAPAS } from './conteudo.js';
import { visualDe } from './pessoa.js';
import { normalizarAp } from './cosmeticos.js';
import * as C3 from './cena3d.js';
import * as Luz from './luz.js';
import * as Clima from './clima.js';
import { espelho } from './tokpintado.js';
import { tokenHeroi, tokenPessoa, tokenMonstro, temTokenPintado, tamDe, tamanhoPx, desenharToken, angDe, escalaPessoa, armaDeItem } from './tokens.js';

export { TS };
export const VW = { canvas: null, ctx: null, Z: 3, w: 352, h: 256, cw: 0, ch: 0, sujo: true };
// zoom do jogador (roda do mouse / pinça): multiplica a escala base; 1 = padrão (escala inteira, pixels nítidos)
export const ZOOM = { f: 1, min: 0.6, max: 2.6 };
export const apDe = (s) => normalizarAp(s.heroi.ap, s.heroi.cls);
export const visDe = (s) => visualDe(s, ITENS, CAPAS);
export const spriteHeroi = (s, dir = 'baixo', pose = 'idle') => spritePessoa(apDe(s), visDe(s), dir, pose);
export const cam = { x: 0, y: 0 };
// ---------- tokens (vista superior) ----------
export const tokenHeroiDe = (s) => { const ap = apDe(s); const t = tokenHeroi(s, ap, visDe(s), ITENS); return t ? { t, px: 32 * escalaPessoa(ap) * (t.__escala || 1), giro: t.__giro || 0 } : null; };
export function tokenPessoaDe(ap, vis, arma = null) { const t = tokenPessoa(ap, vis, arma); return t ? { t, px: 32 * escalaPessoa(ap) * (t.__escala || 1), giro: t.__giro || 0 } : null; }
export function tokenMonstroDe(m) { const t = tokenMonstro(m); return t ? { t, px: tamanhoPx(tamDe(m)) * (t.__escala || 1), giro: t.__giro || 0, pronta: !!t.__pronta } : null; }
export { armaDeItem, temTokenPintado };
// "3D": ao andar o boneco sobe um pouco do chão (passo), estica/achata levemente, e a sombra fica no chão — dá altura e peso
export const EF3D = { on: true };
export function tokenEm(ctx, tk, tx, ty, dir, obj, op = {}) {
  if (tk.t && tk.t.__fixo) { // token pintado em vista de cima: não gira, só espelha para a esquerda
    if (dir === 'esq') obj._lado = -1; else if (dir === 'dir') obj._lado = 1; const esq = obj._lado === -1;
    tk = { ...tk, t: esq ? espelho(tk.t) : tk.t }; op = { ...op, dy: (op.dy || 0) - tk.px * 0.15 }; if (op.flash && esq) op.flash = espelho(op.flash); angDe(obj, 'cima');
  }
  const ang = tk.t.__fixo ? 0 : angDe(obj, dir) + (tk.giro || 0); let alto = 0, sq = 1;
  if (EF3D.on) { const fr = Math.max(Math.abs(tx - Math.round(tx)), Math.abs(ty - Math.round(ty))); const passo = Math.sin(Math.min(1, fr * 2) * Math.PI); alto = passo * 3.2; sq = 1 + passo * 0.05; }
  // v20: caminhada "fingida" dos tokens vistos de cima: ginga de ombros (giro), sobe-desce a cada passo, pés aparecendo à frente e atrás e poeira
  let ginga = 0, pes = null;
  if (!tk.t.__fixo && EF3D.on && !MOV_REDUZ()) {
    const fr = Math.max(Math.abs(tx - Math.round(tx)), Math.abs(ty - Math.round(ty))); const mov = fr > 0.002; obj._andar = Math.max(0, Math.min(1, (obj._andar || 0) + (mov ? 0.3 : -0.15))); const a = obj._andar;
    if (a > 0.01) { const ph = (tx + ty) * Math.PI * 2; const sn = Math.sin(ph); ginga = sn * 0.09 * a; alto = Math.abs(sn) * 2.4 * a; sq = 1 + Math.abs(Math.cos(ph)) * 0.035 * a; pes = { sn, a };
      const lado = sn >= 0 ? 1 : -1; if (obj._pe !== undefined && obj._pe !== lado && mov && tk.t.__topo) { const f = FRENTE[dir] || FRENTE.baixo; PART.emitir(tx * TS + 16 - f[1] * lado * tk.px * 0.12 - f[0] * tk.px * 0.1, ty * TS + 16 + f[0] * lado * tk.px * 0.12 - f[1] * tk.px * 0.1, 2, { cor: ['rgba(140,128,110,0.55)', 'rgba(110,100,90,0.45)'], vel: 9, vida: 0.45, tam: 2, sobe: 4 }); } obj._pe = lado; }
  }
  ctx.save(); Luz.clipTetos(ctx); Luz.sombraToken(ctx, tk, cam, tx, ty, ang, { ...op, alto }); ctx.restore();
  if (pes && tk.t.__topo) desenharPes(ctx, tk, tx, ty, dir, pes, op);
  const px = tk.px * sq; C3.CFG.on = EF3D.on; C3.tokenIluminado(ctx, tk.t, cam, tx, ty, ang + ginga, px, { ...op, dy: (op.dy || 0) - alto });
}
const FRENTE = { cima: [0, -1], baixo: [0, 1], esq: [-1, 0], dir: [1, 0] };
const MOV_REDUZ = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
// pés (botas) alternando: um à frente do corpo, o outro atrás; só a ponta aparece por baixo do token
function desenharPes(ctx, tk, tx, ty, dir, pes, op) {
  const f = FRENTE[dir] || FRENTE.baixo, sx = -f[1], sy = f[0]; const cx = tx * TS + 16 - cam.x + (op.dx || 0), cy = ty * TS + 16 - cam.y + (op.dy || 0); const P = tk.px, amp = P * 0.28 * pes.a;
  ctx.save(); ctx.globalAlpha = (op.alfa ?? 1) * Math.min(1, pes.a * 1.5);
  for (const l of [-1, 1]) { const av = pes.sn * l * amp; const x = cx + sx * l * P * 0.1 + f[0] * av, y = cy + sy * l * P * 0.1 + f[1] * av; const rl = P * 0.075, rc = P * 0.11, an = Math.atan2(f[1], f[0]);
    ctx.fillStyle = '#0c0808'; ctx.beginPath(); ctx.ellipse(x, y, rc + 1, rl + 1, an, 0, 7); ctx.fill(); ctx.fillStyle = '#2c231c'; ctx.beginPath(); ctx.ellipse(x, y, rc, rl, an, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(160,130,100,0.35)'; ctx.beginPath(); ctx.ellipse(x - sx * rl * 0.3 + f[0] * rc * 0.2, y - sy * rl * 0.3 + f[1] * rc * 0.2, rc * 0.55, rl * 0.4, an, 0, 7); ctx.fill(); }
  ctx.restore();
}
export const PART = new Particulas();

// ---------- vista ----------
export function iniciarVista(canvas) {
  VW.canvas = canvas; VW.ctx = canvas.getContext('2d'); VW.sujo = true;
  try { new ResizeObserver(() => { VW.sujo = true; }).observe(canvas.parentElement); } catch (e) { window.addEventListener('resize', () => { VW.sujo = true; }); }
  window.addEventListener('orientationchange', () => { VW.sujo = true; });
}
// v17: qualidade de renderização. 'auto' começa em 2× e ajusta a resolução interna pelo tempo de quadro medido
export const QUAL = { modo: 'auto', dpr: 2, media: 16, lento: 0, rapido: 0 };
const TETO = { alta: 3, equil: 1.5, economia: 1 };
export function definirQualidade(m) { QUAL.modo = m || 'auto'; QUAL.dpr = TETO[QUAL.modo] || 2; VW.sujo = true; }
// chamado a cada quadro com o intervalo real (ms): baixa a resolução se o aparelho não dá conta, sobe quando sobra folga
export function medirQuadro(ms) {
  if (QUAL.modo !== 'auto' || ms > 250) return; QUAL.media += (ms - QUAL.media) * 0.05;
  if (QUAL.media > 24) { QUAL.lento += ms; QUAL.rapido = 0; } else if (QUAL.media < 14.5) { QUAL.rapido += ms; QUAL.lento = 0; } else { QUAL.lento = 0; QUAL.rapido = 0; }
  if (QUAL.lento > 2000 && QUAL.dpr > 1) { QUAL.dpr = Math.max(1, +(QUAL.dpr - 0.25).toFixed(2)); QUAL.lento = 0; QUAL.media = 18; VW.sujo = true; }
  else if (QUAL.rapido > 6000 && QUAL.dpr < 2) { QUAL.dpr = Math.min(2, +(QUAL.dpr + 0.25).toFixed(2)); QUAL.rapido = 0; VW.sujo = true; }
}
export function ajustarVista() {
  const c = VW.canvas, box = c.parentElement; const cw = box.clientWidth, ch = box.clientHeight; if (!cw || !ch) return;
  const dpr = Math.min(QUAL.dpr, window.devicePixelRatio || 1); const Wd = Math.max(64, Math.round(cw * dpr)), Hd = Math.max(64, Math.round(ch * dpr));
  const bat = document.body.classList.contains('em-batalha'); const alvoTiles = (cw < 520 ? 9.5 : cw < 900 ? 12 : 15) + (bat ? (cw < 520 ? 1.5 : 3) : 0); const Zw = Math.max(1, Math.round(Wd / (alvoTiles * TS))), Zh = Math.max(1, Math.round(Hd / (7.5 * TS))); const Zi = Math.min(Zw, Zh); const Z = Math.abs(ZOOM.f - 1) < 0.02 ? Zi : Math.max(0.6, Math.min(14, Zi * ZOOM.f));
  if (c.width !== Wd || c.height !== Hd) { c.width = Wd; c.height = Hd; }
  VW.cw = cw; VW.ch = ch; VW.Z = Z; VW.w = Math.ceil(Wd / Z); VW.h = Math.ceil(Hd / Z); VW.sujo = false; VW.ctx.imageSmoothingEnabled = false;
}
export const TREMOR = { x: 0, y: 0 };
export function inicioFrame() {
  if (VW.sujo) ajustarVista(); const ctx = VW.ctx; ctx.setTransform(VW.Z, 0, 0, VW.Z, Math.round(TREMOR.x * VW.Z), Math.round(TREMOR.y * VW.Z)); ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#05030a'; ctx.fillRect(0, 0, VW.w, VW.h); return ctx;
}
// coordenada de tela (clientX/Y) → tile do mundo
export function telaParaTile(cx, cy) { const r = VW.canvas.getBoundingClientRect(); const ax = (cx - r.left) / r.width * VW.w + cam.x, ay = (cy - r.top) / r.height * VW.h + cam.y; return { x: Math.floor(ax / TS), y: Math.floor(ay / TS), ax, ay }; }
export function tileParaTela(tx, ty) { const r = VW.canvas.getBoundingClientRect(); return { x: r.left + ((tx + 0.5) * TS - cam.x) / VW.w * r.width, y: r.top + ((ty + 0.5) * TS - cam.y) / VW.h * r.height }; }
// margens ocupadas por painéis sobrepostos (px CSS): o herói/alvos ficam centrados na parte livre da tela
export const INSET = { t: 0, b: 0, l: 0, r: 0 };
export function medirInsets() {
  const vw = window.innerWidth, vh = window.innerHeight; const R = (id) => { const e = document.getElementById(id); if (!e || e.classList.contains('oculto')) return null; const r = e.getBoundingClientRect(); return r.width && r.height ? r : null; };
  const bat = document.body.classList.contains('em-batalha'); let t = 0, b = 0, l = 0, r = 0;
  const hud = R('hud'); if (hud && !bat) { if (hud.top > vh * 0.45) b = Math.max(b, vh - hud.top + 4); else t = Math.max(t, hud.bottom * 0.85); } // v22: HUD embaixo
  if (bat) { const o = R('bt-ordem'); if (o) t = Math.max(t, o.bottom + 4); const m = R('bt-menu'), h = R('bt-hero');
    if (m && m.height > 20) { const dock = window.matchMedia && window.matchMedia('(min-width: 900px) and (min-height: 561px)').matches; if (!dock && m.width < vw * 0.7) r = Math.max(r, vw - m.left); else b = Math.max(b, vh - m.top + 6); }
    if (h) { if (h.width < vw * 0.7) b = Math.max(b, (vh - h.top) * 0.5); else b = Math.max(b, vh - h.top); } }
  const novo = { t, b, l, r }; if (novo.t !== INSET.t || novo.b !== INSET.b || novo.r !== INSET.r || novo.l !== INSET.l) { Object.assign(INSET, novo); }
}
export function camPara(fx, fy, mw, mh, suave = 0) { // fx, fy em tiles (float) → centro da câmera
  const W = VW.w, H = VW.h; const cw = VW.cw || 1, ch = VW.ch || 1; const ux = ((INSET.l + (cw - INSET.l - INSET.r) / 2) / cw) * W, uy = ((INSET.t + (ch - INSET.t - INSET.b) / 2) / ch) * H;
  let cx = fx * TS + TS / 2 - ux, cy = fy * TS + TS / 2 - uy;
  // a câmera pode passar da borda do mapa só o quanto os painéis sobrepostos cobrem
  const kx = W / cw, ky = H / ch, il = INSET.l * kx, ir = INSET.r * kx, it = INSET.t * ky, ib = INSET.b * ky, Wf = W - il - ir, Hf = H - it - ib;
  cx = mw * TS <= Wf ? -il - (Wf - mw * TS) / 2 : Math.max(-il, Math.min(mw * TS - W + ir, cx)); cy = mh * TS <= Hf ? -it - (Hf - mh * TS) / 2 : Math.max(-it, Math.min(mh * TS - H + ib, cy));
  if (suave > 0) { cam.x += (cx - cam.x) * suave; cam.y += (cy - cam.y) * suave; } else { cam.x = cx; cam.y = cy; }
  cam.x = Math.round(cam.x); cam.y = Math.round(cam.y);
}
function blit(ctx, img) { // desenha só o pedaço visível do mapa assado
  const sx = Math.max(0, cam.x), sy = Math.max(0, cam.y); const ex = Math.min(img.width, cam.x + VW.w), ey = Math.min(img.height, cam.y + VW.h); const sw = ex - sx, sh = ey - sy; if (sw <= 0 || sh <= 0) return;
  ctx.drawImage(img, sx, sy, sw, sh, sx - cam.x, sy - cam.y, sw, sh);
}

// ---------- desenho de seres ----------
export function pessoaEm(ctx, spr, tx, ty, dir = 'baixo', { alfa = 1, flash: fl = null, dy = 0, dx = 0 } = {}) {
  const px = Math.round(tx * TS - cam.x + dx), py = Math.round(ty * TS - 13 - cam.y + dy); ctx.globalAlpha = alfa; const img = fl || spr;
  if (dir === 'dir') { ctx.save(); ctx.translate(px + 32, py); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0); ctx.restore(); } else ctx.drawImage(img, px, py); ctx.globalAlpha = 1;
}
export function monstroEm(ctx, spr, tx, ty, { alfa = 1, flash: fl = null, dy = 0, dx = 0, espelha = false } = {}) {
  const w = spr.width, h = spr.height; const px = Math.round(tx * TS + 16 - w / 2 - cam.x + dx), py = Math.round(ty * TS + 33 - h - cam.y + dy); ctx.globalAlpha = alfa; const img = fl || spr;
  if (espelha) { ctx.save(); ctx.translate(px + w, py); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0); ctx.restore(); } else ctx.drawImage(img, px, py); ctx.globalAlpha = 1;
}
export const sombraTile = (ctx, tx, ty, rx = 10, ry = 4, a = 0.3) => { const cx = Math.round(tx * TS + 16 - cam.x), cy = Math.round(ty * TS + 30 - cam.y); ctx.save(); Luz.clipTetos(ctx); if (!Luz.sombraEnt(ctx, cx, cy, rx, ry, a)) sombraEntidade(ctx, cx, cy, rx, ry, a); ctx.restore(); };
export const spriteMonstroDe = (m) => spriteMonstro(m.spr, m.pal || {}, m.id || m.mon || 'x', m.tags || [], m.ap || null);
export const alturaSprite = (spr) => (TAMANHO_SPR[spr] ? TAMANHO_SPR[spr][1] : 40);
export function barraHp(ctx, tx, ty, frac, { largura = 22, y = -2, cor = null, alt = 3, fantasma = null } = {}) {
  const px = Math.round(tx * TS + 16 - largura / 2 - cam.x), py = Math.round(ty * TS - cam.y + y); frac = Math.max(0, Math.min(1, frac));
  ctx.fillStyle = 'rgba(8,4,16,0.85)'; ctx.fillRect(px - 1, py - 1, largura + 2, alt + 2); if (fantasma != null && fantasma > frac) { ctx.fillStyle = '#f4e6c8'; ctx.fillRect(px, py, Math.round(largura * Math.min(1, fantasma)), alt); } // dano recente: faixa clara que escorre ctx.fillStyle = cor || (frac > 0.5 ? '#6fcf7f' : frac > 0.22 ? '#e6d35a' : '#ff5c6c'); ctx.fillRect(px, py, Math.round(largura * frac), alt); ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(px, py, Math.round(largura * frac), 1);
}
// v18: preenche vários tiles de uma vez (um só caminho) — sem as linhas finas de emenda que formavam uma grade
export function preencher(ctx, tiles, fill) { if (!tiles.length) return; const P = new Path2D(); const ox = cam.x, oy = cam.y; for (const t of tiles) { const x = Array.isArray(t) ? t[0] : t.x, y = Array.isArray(t) ? t[1] : t.y; P.rect(x * TS - ox, y * TS - oy, TS, TS); } ctx.save(); ctx.fillStyle = fill; ctx.fill(P, 'nonzero'); ctx.restore(); }
export function tileRect(ctx, x, y, fill, borda = null, pulso = 0) {
  const px = x * TS - cam.x, py = y * TS - cam.y; if (px < -TS || py < -TS || px > VW.w || py > VW.h) return;
  ctx.fillStyle = fill; ctx.fillRect(px + 1, py + 1, TS - 2, TS - 2); if (borda) { ctx.strokeStyle = borda; ctx.lineWidth = 1; ctx.strokeRect(px + 1.5 + pulso, py + 1.5 + pulso, TS - 3 - pulso * 2, TS - 3 - pulso * 2); }
}
export function flutuar(lista, tx, ty, txt, cor = '#fff', tam = 9) { lista.push({ x: tx, y: ty, txt, cor, tam, t: 0 }); }
export function desenharFlutuantes(ctx, lista) {
  for (const f of lista) { const px = Math.round(f.x * TS + 16 - cam.x), py = Math.round(f.y * TS - 4 - cam.y - f.t * 22); ctx.globalAlpha = Math.max(0, Math.min(1, 2.4 - f.t * 2)); texto(ctx, f.txt, px, py, { cor: f.cor, tam: f.tam + (f.t < 0.15 ? 2 : 0) }); ctx.globalAlpha = 1; }
}
// balão de fala (coordenadas em tiles)
export function balao(ctx, tx, ty, txt, { cor = '#fff', fundo = '#1a1428', borda = '#e8d8a0', max = 22 } = {}) {
  ctx.save(); ctx.font = '700 7px ui-sans-serif, system-ui, sans-serif'; const palavras = String(txt).split(' '); const linhas = []; let at = '';
  for (const p of palavras) { if ((at + ' ' + p).trim().length > max) { linhas.push(at); at = p; } else at = (at + ' ' + p).trim(); } if (at) linhas.push(at);
  const w = Math.max(...linhas.map((l) => ctx.measureText(l).width)) + 10, h = linhas.length * 9 + 8; let px = Math.round(tx * TS + 16 - cam.x - w / 2), py = Math.round(ty * TS - 18 - cam.y - h);
  px = Math.max(3, Math.min(VW.w - w - 3, px)); py = Math.max(3, py);
  ctx.fillStyle = borda; ctx.fillRect(px - 1, py - 1, w + 2, h + 2); ctx.fillStyle = fundo; ctx.fillRect(px, py, w, h);
  const ax = Math.max(px + 6, Math.min(px + w - 6, Math.round(tx * TS + 16 - cam.x))); ctx.fillStyle = borda; ctx.beginPath(); ctx.moveTo(ax - 4, py + h); ctx.lineTo(ax + 4, py + h); ctx.lineTo(ax, py + h + 5); ctx.fill(); ctx.fillStyle = fundo; ctx.beginPath(); ctx.moveTo(ax - 3, py + h - 1); ctx.lineTo(ax + 3, py + h - 1); ctx.lineTo(ax, py + h + 3); ctx.fill();
  ctx.fillStyle = cor; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; linhas.forEach((l, i) => ctx.fillText(l, px + 5, py + 4 + i * 9)); ctx.restore();
}

// ---------- mundo externo (vila e vale) ----------
export function prepararExterno(m) {
  if (m.arte) return m.arte; const { canvas, base } = assarExterno(m); const linhas = Array.from({ length: m.h + 4 }, () => []);
  const eh = (x, y, id) => x >= 0 && y >= 0 && x < m.w && y < m.h && m.g[y * m.w + x] === id;
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const id = m.g[y * m.w + x]; if (!ehObjeto(id)) continue;
    const viz = { n: eh(x, y - 1, id), s: eh(x, y + 1, id), w: eh(x - 1, y, id), e: eh(x + 1, y, id) }; viz.h = viz.w || viz.e; viz.v = viz.n || viz.s; if (id === 'cerca' && !viz.h && !viz.v) viz.h = true; if (id === 'arvore' && hash2(x, y, 5) < 0.18) viz.outono = true;
    const o = { id, x, y, v: Math.floor(hash2(x, y, 3) * 4), viz }; if (id === 'arvore') { o.lim = hash2(x, y, 11); o.vizM = { ...viz, morta: true, outono: false }; } linhas[y].push(o); }
  m.arte = { canvas, base, linhas }; return m.arte;
}
// ---------- mundo vivo/morto: cor, secura e a onda que muda o mundo ----------
export const fracMorta = (v) => Math.max(0, Math.min(1, (0.62 - v) / 0.5));
function gradeUnica(ctx, v, forca) {
  const k = Math.max(0, Math.min(1, 1 - v)) * forca; const W = VW.w, H = VW.h; ctx.save();
  if (k >= 0.02) {
    ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = Math.min(0.92, k * 1.15); ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.08 + k * 0.24; ctx.fillStyle = `rgb(${Math.round(150 - 98 * k)},${Math.round(104 - 54 * k)},${Math.round(44 + 8 * k)})`; ctx.fillRect(0, 0, W, H);
    const gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.22, W / 2, H / 2, Math.max(W, H) * 0.7); gr.addColorStop(0, 'rgba(8,8,10,0)'); gr.addColorStop(1, `rgba(8,8,10,${(k * 0.55).toFixed(3)})`); ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  } else if (v > 0.78) { ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = Math.min(0.5, (v - 0.78) * 2.4); ctx.fillStyle = '#ffd47a'; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}
function gradearMundo(ctx, vd, forca) {
  const o = vd.onda; if (!o) { gradeUnica(ctx, vd.v, forca); return; }
  const cx = o.x - cam.x, cy = o.y - cam.y, Rmax = Math.hypot(VW.w, VW.h) * 1.05, R = Math.max(1, o.t * Rmax), W = VW.w, H = VW.h;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(cx, cy, R, 0, 6.2832); ctx.clip('evenodd'); gradeUnica(ctx, o.velho, forca); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.clip(); gradeUnica(ctx, o.novo, forca); ctx.restore();
  const melhora = o.novo > o.velho; ctx.save(); ctx.globalAlpha = Math.max(0, 0.8 - o.t * 0.7); ctx.lineWidth = 3; ctx.strokeStyle = melhora ? '#ffe27a' : '#8a8a96'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.stroke(); ctx.lineWidth = 1; ctx.strokeStyle = melhora ? '#b8ff8a' : '#d0d0d8'; ctx.beginPath(); ctx.arc(cx, cy, Math.max(0.1, R - 4), 0, 6.2832); ctx.stroke(); ctx.restore();
}
// v18: recorte das sombras de chão — telhados (sem a fachada), muros e paredes internas
const ALTOS_T = new Set(['muro', 'paredeI', 'paredeP', 'janela', 'torreT']);
function tetosExt(m, x0, y0, x1, y1) {
  const P = new Path2D(); P.rect(-4, -4, VW.w + 8, VW.h + 8); let n = 0;
  for (const b of m.predios || []) { const bx = b.x * TS - cam.x, by = b.y * TS - cam.y, bw = b.w * TS, bh = b.h * TS - FACH; if (bx > VW.w || by > VW.h || bx + bw < 0 || by + bh < 0) continue; P.rect(bx, by, bw, bh); n++; }
  for (let y = y0; y <= y1; y++) { let ini = -1; for (let x = x0; x <= x1 + 1; x++) { const al = x <= x1 && ALTOS_T.has(m.g[y * m.w + x]); if (al && ini < 0) ini = x; else if (!al && ini >= 0) { P.rect(ini * TS - cam.x, y * TS - cam.y, (x - ini) * TS, TS - (m.interior ? 4 : 6)); n++; ini = -1; } } }
  Luz.definirTetos(n ? P : null);
}
function tetosMas(d, x0, y0, x1, y1) {
  const P = new Path2D(); P.rect(-4, -4, VW.w + 8, VW.h + 8); let n = 0;
  for (let y = y0; y <= y1; y++) { let ini = -1; for (let x = x0; x <= x1 + 1; x++) { const al = x <= x1 && d.tiles[y * d.w + x] === 0; if (al && ini < 0) ini = x; else if (!al && ini >= 0) { P.rect(ini * TS - cam.x, y * TS - cam.y, (x - ini) * TS, TS - 3); n++; ini = -1; } } }
  Luz.definirTetos(n ? P : null);
}
// opc: { tempo, itens:[{y,d}], antes(ctx), depois(ctx), vila:bool, vale:{reg,lim}, ativoCap, caps:[{n,x,y,limpo}] }
export function desenharExterno(ctx, m, opc) {
  const A = prepararExterno(m); const tempo = opc.tempo || 0; Luz.preparar(!m.interior); blit(ctx, A.canvas); C3.CFG.on = EF3D.on; C3.detalheChao(ctx, cam, VW, m.interior ? 0.16 : 0.24);
  const x0 = Math.max(0, Math.floor(cam.x / TS) - 1), y0 = Math.max(0, Math.floor(cam.y / TS) - 1), x1 = Math.min(m.w - 1, Math.ceil((cam.x + VW.w) / TS) + 1), y1 = Math.min(m.h - 1, Math.ceil((cam.y + VW.h) / TS) + 1);
  tetosExt(m, x0, y0, x1, y1);
  // água e lava vivas
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const id = m.g[y * m.w + x]; if (id === 'agua') { const px = x * TS - cam.x, py = y * TS - cam.y; for (let k = 0; k < 2; k++) { const ph = (tempo * 0.7 + hash2(x, y, k + 9) * 6) % 3; if (ph < 1) { const sx = px + 4 + hash2(x, y, k + 20) * 24, sy = py + 4 + hash2(x, y, k + 30) * 24; ctx.globalAlpha = Math.sin(ph * 3.14) * 0.7; ctx.fillStyle = '#e8f6ff'; ctx.fillRect(Math.round(sx), Math.round(sy), 3, 1); ctx.globalAlpha = 1; } } }
    else if (id === 'lava') { const px = x * TS - cam.x, py = y * TS - cam.y; const a = 0.1 + 0.08 * Math.sin(tempo * 2 + hash2(x, y, 4) * 6); ctx.fillStyle = `rgba(255,170,40,${a})`; ctx.fillRect(px, py, TS, TS); } }
  if (!m.interior) { const fS = Math.floor(tempo * 2.2) % 2; Luz.desenharSombras(ctx, VW, cam, m, A, { x0, y0, x1, y1, f: fS, imgDe: (o) => spriteObjeto(o.id, o.v, fS, (o.lim !== undefined && opc.vida && o.lim < fracMorta(opc.vida.v)) ? o.vizM : o.viz) }, opc); }
  else Luz.sombrasInterior(ctx, VW, cam, m, { x0, y0, x1, y1 });
  if (opc.antes) opc.antes(ctx);
  // objetos altos + entidades por profundidade
  const lista = []; const f = Math.floor(tempo * 2.2) % 2;
  for (let y = Math.max(0, y0 - 1); y <= Math.min(m.h + 3, y1 + 3); y++) for (const o of A.linhas[y] || []) { if (o.x < x0 - 2 || o.x > x1 + 2) continue;
    if (o.id === 'caverna' || o.id === 'cavernaLiv' || (m.capPos && m.capPos.has(o.y * m.w + o.x))) continue; lista.push({ y: o.y * TS + 4, d: () => { const img = spriteObjeto(o.id, o.v, f, (o.lim !== undefined && opc.vida && o.lim < fracMorta(opc.vida.v)) ? o.vizM : o.viz); C3.desenharAlto(ctx, img, Math.round(o.x * TS + 16 - (img.__lw || img.width) / 2 - cam.x), Math.round(o.y * TS + 16 - (img.__lh || img.height) / 2 - cam.y), VW); } }); }
  if (opc.caps) for (const c of opc.caps) { if (c.x < x0 - 2 || c.x > x1 + 2 || c.y < y0 - 2 || c.y > y1 + 3) continue; lista.push({ y: c.y * TS + 4, d: () => { const img = spriteObjeto(c.cata ? 'caverna' : (c.spr && c.spr !== 'caverna') ? c.spr : (c.ativo ? 'cavernaLiv' : 'caverna'), 0, f, {}); const px = Math.round(c.x * TS + 16 - img.width / 2 - cam.x), py = Math.round(c.y * TS + 16 - img.height / 2 - cam.y); ctx.drawImage(img, px, py);
    if (c.cata) texto(ctx, '∞', px + img.width / 2, py + img.height / 2 + 1, { cor: '#c8b6ff', tam: 9 }); else if (c.ativo) texto(ctx, '!', px + img.width / 2, py - 2 + Math.round(Math.sin(tempo * 5) * 2), { cor: '#6af0ff', tam: 10 }); else texto(ctx, String(c.n), px + img.width / 2, py + img.height / 2, { cor: c.limpo ? '#6fcf7f' : '#a8a8b8', tam: 8 }); } }); }
  lista.sort((a, b) => a.y - b.y); for (const e of lista) e.d(ctx);
  if (opc.vida) gradearMundo(ctx, opc.vida, m.interior ? 0.55 : opc.batalha ? 0.5 : 1);
  const ents = (opc.itens || []).slice().sort((a, b) => a.y - b.y); for (const e of ents) e.d(ctx);
  if (!opc.batalha) PART.desenhar(ctx, cam.x, cam.y);
  C3.brilhoLuzes(ctx, C3.luzesFx(), cam);
  if (opc.depois) opc.depois(ctx);
  // rótulos de lugares (prédios, vilas, entradas)
  for (const t of m.rotulos || []) { const cxp = Math.round((t.x + 0.5) * TS - cam.x), cyp = Math.round(t.y * TS - cam.y - 3); if (cxp > -90 && cxp < VW.w + 90 && cyp > -12 && cyp < VW.h + 12) texto(ctx, t.t, cxp, cyp, { cor: t.int ? '#ffe9a8' : t.reg ? '#e8e0ff' : '#fff', tam: t.reg ? 7 : 8 }); }
  // névoa do Vale: regiões além do capítulo ativo
  if (opc.vale) { const { reg, lim } = opc.vale; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const r = reg[y * m.w + x]; if (r > lim) { ctx.fillStyle = `rgba(12,12,14,${Math.min(0.9, 0.5 + (r - lim) * 0.06)})`; ctx.fillRect(x * TS - cam.x, y * TS - cam.y, TS, TS); } } }
  if (m.interior) { if (m.tint) { ctx.fillStyle = m.tint; ctx.fillRect(0, 0, VW.w, VW.h); } }
  else { Luz.aplicar(ctx, VW, cam, m, A, opc, { x0, y0, x1, y1 }); const fc = opc.heroiTile ? { x: opc.heroiTile.x * TS + 16 - cam.x, y: opc.heroiTile.y * TS + 16 - cam.y } : null; C3.atmosfera(ctx, cam, VW, tempo); Clima.desenhar(ctx, VW, cam, { foco: fc, tenebra: Luz.E.tenebra }); C3.posClima(ctx); }
  if (opc.topo) opc.topo(ctx);
}

// ---------- masmorra ----------
export function prepararMasmorra(d, tema, T, semente) { if (d.arte) return d.arte; d.arte = assarMasmorra(d, tema, T, semente); return d.arte; }
// opc: { tempo, itens, antes, depois, vis:Set, raio, jogador:{x,y} (tiles, float), luzesExtra:[{x,y,r}], T }
export function desenharMas(ctx, d, opc) {
  const A = d.arte; const T = opc.T; Luz.preparar(false); blit(ctx, A.canvas); const tempo = opc.tempo || 0; C3.CFG.on = EF3D.on; C3.detalheChao(ctx, cam, VW, 0.2);
  const x0 = Math.max(0, Math.floor(cam.x / TS)), y0 = Math.max(0, Math.floor(cam.y / TS)), x1 = Math.min(d.w - 1, Math.ceil((cam.x + VW.w) / TS)), y1 = Math.min(d.h - 1, Math.ceil((cam.y + VW.h) / TS));
  tetosMas(d, x0, y0, x1, y1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * d.w + x; const px = x * TS - cam.x, py = y * TS - cam.y;
    if (!d.explorado[i]) { ctx.fillStyle = '#05030a'; ctx.fillRect(px, py, TS, TS); continue; }
    if (!opc.vis.has(i)) { ctx.fillStyle = 'rgba(6,4,14,0.62)'; ctx.fillRect(px, py, TS, TS); } }
  // luz: jogador + tochas das paredes (montada antes das entidades: as sombras apontam para longe delas)
  const Tn = Luz.tenebraAtual(); const luzes = []; const jx = opc.jogador.x * TS + 16 - cam.x, jy = opc.jogador.y * TS + 16 - cam.y; luzes.push({ x: jx, y: jy, r: (opc.raio + 0.9) * TS * (1 - 0.18 * Tn), a: 1, quente: true });
  for (const L of A.luzes) { const lx = L.x - cam.x, ly = L.y - cam.y; if (lx < -L.r || ly < -L.r || lx > VW.w + L.r || ly > VW.h + L.r) continue; const ix = Math.floor(L.x / TS), iy = Math.floor(L.y / TS) + 1; if (!d.explorado[iy * d.w + ix]) continue; luzes.push({ x: lx, y: ly + (Math.sin(tempo * 7 + L.x) * 1.2), r: L.r * (0.55 + (0.04 + 0.04 * Tn) * Math.sin(tempo * 9 + L.x)), a: 0.7, quente: true }); }
  for (const L of [...(opc.luzesExtra || []), ...C3.luzesFx()]) luzes.push({ x: L.x * TS + 16 - cam.x, y: L.y * TS + 16 - cam.y, r: L.r, a: L.a ?? 0.8, quente: !!L.quente });
  Luz.definirLuzes(luzes); Luz.sombrasMasmorra(ctx, VW, cam, d, opc.vis, { x0, y0, x1, y1 });
  if (opc.antes) opc.antes(ctx);
  const f = Math.floor(tempo * 2.2) % 2; void f; const lista = [...(opc.itens || [])]; lista.sort((a, b) => a.y - b.y); for (const e of lista) e.d(ctx);
  if (opc.depois) opc.depois(ctx);
  aplicarEscuridao(ctx, VW.w, VW.h, luzes, Math.min(0.94, (opc.escuro ?? 0.82) + 0.1 * Tn), '8,5,20'); C3.brilhoLuzes(ctx, C3.luzesFx(), cam);
  if (opc.topo) opc.topo(ctx); void T;
}
// contorno de uma região de casas (só as bordas externas), tracejado e com brilho — usado para mostrar limites de movimento e alcance
export function contorno(ctx, tiles, cor, { dash = [5, 4], lw = 2, fase = 0, brilho = true } = {}) {
  const set = new Set(tiles.map((t) => (Array.isArray(t) ? t[0] * 1000 + t[1] : t.x * 1000 + t.y))); if (!set.size) return;
  const tem = (x, y) => set.has(x * 1000 + y); ctx.save(); ctx.beginPath();
  for (const k of set) { const x = Math.floor(k / 1000), y = k % 1000; const px = x * TS - cam.x, py = y * TS - cam.y; if (px < -TS || py < -TS || px > VW.w + TS || py > VW.h + TS) continue;
    if (!tem(x, y - 1)) { ctx.moveTo(px, py); ctx.lineTo(px + TS, py); } if (!tem(x, y + 1)) { ctx.moveTo(px, py + TS); ctx.lineTo(px + TS, py + TS); }
    if (!tem(x - 1, y)) { ctx.moveTo(px, py); ctx.lineTo(px, py + TS); } if (!tem(x + 1, y)) { ctx.moveTo(px + TS, py); ctx.lineTo(px + TS, py + TS); } }
  if (brilho) { ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = lw + 2; ctx.setLineDash([]); ctx.stroke(); }
  ctx.strokeStyle = cor; ctx.lineWidth = lw; ctx.setLineDash(dash); ctx.lineDashOffset = -fase; ctx.stroke(); ctx.restore();
}
// ---------- pós-processo "3D": profundidade de campo (tilt-shift) + brilho suave (bloom) ----------
// Desfoca de leve as faixas de cima e de baixo (como uma câmera com foco no meio da cena) e soma um brilho borrado
// das partes claras — dá sensação de lente, distância e volume num mapa 2D.
let ppA = null, ppB = null, ppM = null;
export function pos3D(ctx, { dof = true, bloom = true } = {}) {
  if (!EF3D.on || Luz.POSGPU.on) return; /* v17: feito no shader */ const cvs = ctx.canvas, W = cvs.width, H = cvs.height; if (W < 50 || H < 50) return;
  const q = 6, w = Math.max(16, Math.round(W / q)), h = Math.max(16, Math.round(H / q));
  if (!ppA) { ppA = document.createElement('canvas'); ppB = document.createElement('canvas'); ppM = document.createElement('canvas'); }
  if (ppA.width !== w || ppA.height !== h) { ppA.width = ppB.width = w; ppA.height = ppB.height = h; }
  const a = ppA.getContext('2d'), b = ppB.getContext('2d'); a.imageSmoothingEnabled = b.imageSmoothingEnabled = true; a.drawImage(cvs, 0, 0, w, h); b.clearRect(0, 0, w, h); b.drawImage(ppA, 0, 0, w, h, -0.5, -0.5, w + 1, h + 1); // borrão barato (reduz/amplia)
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium';
  C3.grading(ctx, W, H);
  if (bloom) { ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.45; ctx.drawImage(ppB, 0, 0, W, H); }
  if (dof) {
    if (ppM.width !== W || ppM.height !== H) { ppM.width = W; ppM.height = H; } const m = ppM.getContext('2d'); m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, W, H); m.imageSmoothingEnabled = true; m.drawImage(ppB, 0, 0, W, H);
    m.globalCompositeOperation = 'destination-in'; const g = m.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(0.2, 'rgba(0,0,0,0)'); g.addColorStop(0.78, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.7)'); m.fillStyle = g; m.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.drawImage(ppM, 0, 0);
  }
  ctx.restore();
}
