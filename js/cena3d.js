// Truques de 2D que parece 3D (estilo HD-2D / Graveyard Keeper / Broken Age):
//  • luz de efeito: cada magia/golpe acende uma luz pontual colorida que ilumina o chão e projeta sombras;
//  • luz no personagem: tinta ambiente, luz de recorte do lado da luz e sombreado do lado oposto (sem arte extra);
//  • atmosfera: neblina em camadas com parallax e feixes de luz (god rays);
//  • perspectiva: objetos altos inclinam para longe do centro da tela (como uma câmera de verdade vendo de cima);
//  • textura de detalhe ancorada no mundo (sujeira, grão) para o chão parecer material, não pixel liso;
//  • grading de cor por hora e clima (como uma LUT).
import { Clima } from './clima.js';
import * as Luz from './luz.js';

const TS = 32;
export const CFG = { on: true };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const cl = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------------- luz de efeitos ----------------
const COR_FX = [[/fogo|chama|lava|explos/, [255, 140, 40]], [/gelo|frio/, [120, 210, 255]], [/raio|trovao|feixe_raio/, [190, 220, 255]], [/radiante|sagrad|luz/, [255, 225, 120]],
  [/necro|arcano|forca|missil/, [180, 110, 255]], [/veneno|acido/, [120, 230, 90]], [/cura/, [120, 255, 160]], [/escudo/, [140, 200, 255]], [/corte|garra|estocada|pancada/, [255, 245, 220]]];
export const corFx = (id) => { const s = String(id || ''); for (const [re, c] of COR_FX) if (re.test(s)) return c; return [255, 210, 150]; };
// a partir das animações em curso (bt.fx), em coordenadas de tile
export function luzesDeFx(fx) {
  const out = []; for (const f of fx || []) { if (f.tipo !== 'spr') continue; const k = f.dur ? f.t / f.dur : 0; const env = Math.sin(Math.PI * cl(k, 0, 1)); if (env < 0.05) continue; const fis = /corte|garra|estocada|pancada/.test(f.id);
    const x = f.modo === 'ponto' ? f.x : f.x1, y = f.modo === 'ponto' ? f.y : f.y1; const r = (fis ? 60 : 70 + (f.tiles || 2) * 26) * (0.7 + 0.3 * env); out.push({ x, y, r, a: (fis ? 0.5 : 0.95) * env, cor: corFx(f.id) });
    if (f.modo === 'feixe') out.push({ x: f.x0, y: f.y0, r: 60, a: 0.6 * env, cor: corFx(f.id) }); }
  return out;
}
// poça de luz colorida no chão (aditiva)
export function brilhoLuzes(ctx, luzes, cam) {
  if (!CFG.on || !luzes || !luzes.length) return; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const L of luzes) { const x = L.x * TS + 16 - cam.x, y = L.y * TS + 16 - cam.y, r = L.r * 1.1; const c = L.cor || [255, 200, 140]; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${0.42 * L.a})`); g.addColorStop(0.45, `rgba(${c[0]},${c[1]},${c[2]},${0.16 * L.a})`); g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  ctx.restore();
}
let FXL = []; export const definirLuzesFx = (l) => { FXL = l || []; }; export const luzesFx = () => FXL;

// ---------------- personagem iluminado ----------------
let tk1 = null, tk2 = null;
function luzNoPonto(bx, by, cam) { // direção (para onde a luz vem), cor e força
  let lx = 0, ly = 0, f = 0, cor = [255, 236, 200];
  const c = Luz.campo(bx, by); if (c && c.f > 0.04) { const n = Math.hypot(c.x, c.y) || 1; lx = -c.x / n; ly = -c.y / n; f = c.f; const E = Luz.E; if (E.noite > 0.5) cor = [255, 190, 120]; }
  for (const L of FXL) { const x = L.x * TS + 16 - cam.x, y = L.y * TS + 16 - cam.y; const d = Math.hypot(bx - x, by - y); if (d > L.r) continue; const w = (1 - d / L.r) * L.a * 1.6; if (w > f * 0.6) { const n = d || 1; lx = (x - bx) / n; ly = (y - by) / n; cor = L.cor; f = Math.max(f, Math.min(1, w)); } }
  return { lx, ly, f, cor };
}
// desenha o token já com luz de recorte e sombreado de volume
export function tokenIluminado(ctx, img, cam, tx, ty, ang, px, { alfa = 1, flash = null, dx = 0, dy = 0 } = {}) {
  const cx = tx * TS + 16 - cam.x + dx, cy = ty * TS + 16 - cam.y + dy; const src = flash || img;
  if (!CFG.on || flash) { ctx.save(); ctx.globalAlpha = alfa; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.translate(Math.round(cx), Math.round(cy)); ctx.rotate(ang); ctx.drawImage(src, -px / 2, -px / 2, px, px); ctx.restore(); return; }
  // superamostragem: o buffer tem a resolução real da tela (zoom × dpr), senão o token pintado fica borrado
  const fx = img.__fixo; const RZ = Math.max(1, Math.min(4, Math.abs(ctx.getTransform().a) || 1)); const S0 = Math.ceil(px * 1.45) + 4; const S = Math.ceil(S0 * RZ);
  if (!tk1 || tk1.width < S) { tk1 = cv(S, S); tk2 = cv(S, S); }
  const a = tk1.getContext('2d'), b = tk2.getContext('2d'); a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-over'; a.clearRect(0, 0, tk1.width, tk1.height); a.imageSmoothingEnabled = true; a.imageSmoothingQuality = 'high';
  a.save(); a.translate(S / 2, S / 2); a.rotate(ang); a.drawImage(src, -px * RZ / 2, -px * RZ / 2, px * RZ, px * RZ); a.restore();
  const L = luzNoPonto(cx, cy, cam); const E = Luz.E;
  // tinta ambiente: noite azulada, tenebra roxa, perto de uma magia a cor dela
  const amb = E.noite > 0.4 ? [40, 60, 120] : E.tenebra > 0.5 ? [84, 88, 94] : null;
  if (amb) { a.globalCompositeOperation = 'source-atop'; a.fillStyle = `rgba(${amb[0]},${amb[1]},${amb[2]},${(fx ? 0.12 : 0.18) + 0.2 * E.noite})`; a.fillRect(0, 0, S, S); }
  if (L.f > 0.05) {
    const d = Math.max(1.5, px * (fx ? 0.025 : 0.07)) * RZ;
    // borda do lado da luz (luz de recorte)
    b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, tk2.width, tk2.height); b.drawImage(tk1, 0, 0); b.globalCompositeOperation = 'destination-out'; b.drawImage(tk1, -L.lx * d, -L.ly * d); b.globalCompositeOperation = 'source-in'; b.fillStyle = `rgb(${L.cor[0]},${L.cor[1]},${L.cor[2]})`; b.fillRect(0, 0, S, S);
    a.globalCompositeOperation = 'source-atop'; a.globalAlpha = cl(0.25 + 0.55 * L.f, 0, fx ? 0.45 : 0.8); a.drawImage(tk2, 0, 0); a.globalAlpha = 1;
    // lado oposto mais escuro (volume)
    b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, tk2.width, tk2.height); b.drawImage(tk1, 0, 0); b.globalCompositeOperation = 'destination-out'; b.drawImage(tk1, L.lx * d * 2.2, L.ly * d * 2.2); b.globalCompositeOperation = 'source-in'; b.fillStyle = 'rgb(14,14,16)'; b.fillRect(0, 0, S, S);
    a.globalCompositeOperation = 'source-atop'; a.globalAlpha = cl(0.2 + 0.35 * L.f, 0, 0.5); a.drawImage(tk2, 0, 0); a.globalAlpha = 1;
  }
  ctx.save(); ctx.globalAlpha = alfa; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(tk1, 0, 0, S, S, cx - S0 / 2, cy - S0 / 2, S0, S0); ctx.restore();
}

// ---------------- perspectiva: objeto alto inclina para longe do centro da tela ----------------
export function desenharAlto(ctx, img, x, y, V) {
  const iw = img.__lw || img.width, ih = img.__lh || img.height;
  if (!CFG.on || ih < 30) { ctx.drawImage(img, x, y, iw, ih); return; }
  const bx = x + iw / 2, by = y + ih; const k = cl((bx - V.w / 2) / V.w, -0.6, 0.6) * 0.28; const sy = 1 + cl((by - V.h / 2) / V.h, -0.6, 0.6) * 0.1;
  ctx.save(); ctx.translate(Math.round(bx), Math.round(by)); ctx.transform(1, 0, -k, sy, 0, 0); ctx.drawImage(img, -iw / 2, -ih, iw, ih); ctx.restore();
}

// ---------------- textura de detalhe ancorada no mundo ----------------
let grao = null;
function texturaGrao() {
  if (grao) return grao; const N = 192; const c = cv(N, N); const x = c.getContext('2d'); const d = x.createImageData(N, N); let s = 1234567;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const oct = []; for (const g of [6, 12, 24, 48]) { const a = []; for (let i = 0; i < g * g; i++) a.push(rnd()); oct.push([g, a]); }
  const val = (u, v, g, a) => { const X = u * g, Y = v * g, x0 = Math.floor(X), y0 = Math.floor(Y), fx = X - x0, fy = Y - y0; const at = (i, j) => a[((j % g + g) % g) * g + ((i % g + g) % g)]; const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (at(x0, y0) * (1 - sx) + at(x0 + 1, y0) * sx) * (1 - sy) + (at(x0, y0 + 1) * (1 - sx) + at(x0 + 1, y0 + 1) * sx) * sy; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let v = 0, w = 0.5, t = 0; for (const [g, a] of oct) { v += val(i / N, j / N, g, a) * w; t += w; w *= 0.55; } v /= t; v = v * 0.85 + rnd() * 0.15; const k = Math.round(cl((v - 0.5) * 2.2 + 0.5, 0, 1) * 255); const p = (j * N + i) * 4; d.data[p] = d.data[p + 1] = d.data[p + 2] = k; d.data[p + 3] = 255; }
  x.putImageData(d, 0, 0); grao = c; return c;
}
export function detalheChao(ctx, cam, V, forca = 0.22) {
  if (!CFG.on) return; const t = texturaGrao(); const p = ctx.createPattern(t, 'repeat'); if (!p) return;
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = forca; ctx.translate(-Math.round(cam.x) % 192, -Math.round(cam.y) % 192); ctx.fillStyle = p; ctx.fillRect(0, 0, V.w + 192, V.h + 192); ctx.restore();
}

// ---------------- atmosfera: neblina em camadas + feixes de luz ----------------
const neb = {};
function texturaNevoa(k = 'd') {
  if (neb[k]) return neb[k]; const tom = k === 'n' ? '110,120,160' : '255,255,255'; const N = 256; const c = cv(N, N); const x = c.getContext('2d'); let s = 99;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) { const px = rnd() * N, py = rnd() * N, r = 20 + rnd() * 60; for (const [ox, oy] of [[0, 0], [N, 0], [-N, 0], [0, N], [0, -N], [N, N], [-N, -N], [N, -N], [-N, N]]) { const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r); g.addColorStop(0, `rgba(${tom},${0.05 + rnd() * 0.06})`); g.addColorStop(1, `rgba(${tom},0)`); x.fillStyle = g; x.fillRect(px + ox - r, py + oy - r, r * 2, r * 2); } }
  neb[k] = c; return c;
}
export function atmosfera(ctx, cam, V, t) {
  if (!CFG.on) return; const E = Luz.E; const c = Clima.cur; const dens = cl((c.nevoa || 0) * 0.7 + E.tenebra * 0.12 + (c.chuva || 0) * 0.05, 0, 0.8) * ((c.chuva || 0) > 0.2 ? 0.35 : 1);
  if (dens > 0.04) { const tex = texturaNevoa(E.noite > 0.4 ? 'n' : 'd'); const p = ctx.createPattern(tex, 'repeat'); const cor = '';
    for (const [k, vel, esc, al] of [[1.15, 6, 1.6, 1], [1.4, 11, 2.4, 0.7]]) { // duas camadas em profundidades diferentes (parallax)
      ctx.save(); ctx.globalAlpha = dens * 0.42 * al; const ox = -((cam.x * k + t * vel * (0.5 + (c.vento || 0))) % (256 * esc)), oy = -((cam.y * k + t * vel * 0.3) % (256 * esc)); ctx.translate(ox, oy); ctx.scale(esc, esc); ctx.fillStyle = p; ctx.fillRect(0, 0, (V.w - ox) / esc + 256, (V.h - oy) / esc + 256); ctx.restore(); }
    ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.restore(); void cor;
  }
  // feixes de luz do sol atravessando nuvens/neblina (mais visíveis com algo no ar)
  if (E.ext && E.noite < 0.5 && E.forca > 0.15) {
    const vis = cl(0.25 + (c.nuvens || 0) * 0.6 + dens * 0.6, 0, 1) * (1 - E.noite) * E.forca; if (vis < 0.05) return;
    const ang = Math.atan2(E.dy || 1, E.dx || 0.4); const L = Math.hypot(V.w, V.h) * 1.3; ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.translate(V.w / 2, V.h / 2); ctx.rotate(ang - Math.PI / 2);
    for (let i = 0; i < 6; i++) { const off = ((i * 97 + Math.sin(t * 0.07 + i) * 30 - cam.x * 0.15) % (L)) - L / 2; const w = 24 + (i * 37) % 60; const a = vis * (0.05 + 0.04 * Math.sin(t * 0.3 + i * 1.7)); if (a <= 0) continue;
      const g = ctx.createLinearGradient(0, -L / 2, 0, L / 2); g.addColorStop(0, `rgba(255,236,190,${a})`); g.addColorStop(0.6, `rgba(255,236,190,${a * 0.4})`); g.addColorStop(1, 'rgba(255,236,190,0)'); ctx.fillStyle = g; ctx.fillRect(off, -L / 2, w, L); }
    ctx.restore();
  }
}

// ---------------- grading de cor (LUT por hora e clima) ----------------
// parâmetros para o passe na GPU (crt.js): mesma conta do grading abaixo, sem desenhar
export function paramPos() {
  const E = Luz.E; const c = Clima.cur; const h = E.hora ?? 12; let cor, a;
  if (E.noite > 0.6) { cor = [40, 70, 150]; a = 0.35; } else if (h < 8) { cor = [150, 175, 230]; a = 0.22; } else if (h >= 16.5 && h < 19.5) { cor = [255, 150, 60]; a = 0.3; } else { cor = [255, 230, 190]; a = 0.12; }
  const cinza = cl((c.chuva || 0) * 0.5 + (c.tempestade || 0) * 0.5 + (c.nuvens || 0) * 0.25 + E.tenebra * 0.3, 0, 0.75);
  const leite = cl((c.nevoa || 0) + (c.chuva || 0) * 0.6, 0, 1) * E.noite;
  return { grade: [cor[0] / 255, cor[1] / 255, cor[2] / 255, a * (1 - cinza * 0.5)], cinza: cinza * 0.6, contr: Luz.POSGPU.contr, bloom: 0.45, dof: 1, leite: leite > 0.05 ? 0.55 * leite : 0 };
}
export function grading(ctx, W, H) {
  if (!CFG.on || Luz.POSGPU.on) return; const E = Luz.E; const c = Clima.cur; const h = E.hora ?? 12; let cor, a;
  if (E.noite > 0.6) { cor = [40, 70, 150]; a = 0.35; } else if (h < 8) { cor = [150, 175, 230]; a = 0.22; } else if (h >= 16.5 && h < 19.5) { cor = [255, 150, 60]; a = 0.3; } else { cor = [255, 230, 190]; a = 0.12; }
  const cinza = cl((c.chuva || 0) * 0.5 + (c.tempestade || 0) * 0.5 + (c.nuvens || 0) * 0.25 + E.tenebra * 0.3, 0, 0.75);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = a * (1 - cinza * 0.5); ctx.fillStyle = `rgb(${cor[0]},${cor[1]},${cor[2]})`; ctx.fillRect(0, 0, W, H);
  if (cinza > 0.05) { ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = cinza * 0.6; ctx.fillStyle = 'rgb(128,128,128)'; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}

// depois da névoa/chuva do clima: à noite o véu fica leitoso; escurece e esfria por cima para manter contraste
export function posClima(ctx) {
  if (!CFG.on || Luz.POSGPU.on) return; const E = Luz.E; const c = Clima.cur;
  const leite = cl((c.nevoa || 0) + (c.chuva || 0) * 0.6, 0, 1) * E.noite; if (leite > 0.05) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(70,80,120,${0.55 * leite})`; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); }
}
