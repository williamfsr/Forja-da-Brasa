// Clima dinâmico: o céu segue a Inércia. Com pouca Inércia o dia é aberto e dourado; conforme ela sobe vêm nuvens, garoa, chuva, tempestade com raios e neblina.
// O sorteio é determinístico por dia e bloco de 3 horas (o mesmo céu para quem joga na mesma hora) e as transições são suaves.
import * as St from './store.js';
import { hash2, cv } from './gfx.js';
import * as Au from './audio.js';
import { horaAtual } from './relogio.js';

export const TIPOS = {
  limpo: { nome: 'Céu limpo', n: 0.06, c: 0, f: 0, t: 0, v: 0.15 },
  parcial: { nome: 'Poucas nuvens', n: 0.38, c: 0, f: 0, t: 0, v: 0.25 },
  nublado: { nome: 'Nublado', n: 0.82, c: 0, f: 0.05, t: 0, v: 0.3 },
  garoa: { nome: 'Garoa', n: 0.88, c: 0.3, f: 0.12, t: 0, v: 0.3 },
  chuva: { nome: 'Chuva', n: 0.95, c: 0.68, f: 0.1, t: 0, v: 0.5 },
  tempestade: { nome: 'Tempestade', n: 1, c: 1, f: 0.08, t: 1, v: 0.95 },
  neblina: { nome: 'Neblina', n: 0.45, c: 0, f: 0.6, t: 0, v: 0.1 },
  nebdensa: { nome: 'Neblina densa', n: 0.7, c: 0, f: 0.95, t: 0, v: 0.08 },
};
// pesos de cada tipo de tempo por nível de Inércia (interpolados entre as âncoras)
const ANC = [
  [0, { limpo: 70, parcial: 25, nublado: 5 }],
  [3, { limpo: 35, parcial: 30, nublado: 20, garoa: 8, neblina: 7 }],
  [5, { limpo: 8, parcial: 17, nublado: 30, garoa: 20, chuva: 15, neblina: 10 }],
  [7, { nublado: 18, garoa: 12, chuva: 30, tempestade: 15, neblina: 10, nebdensa: 15 }],
  [10, { chuva: 25, tempestade: 40, nebdensa: 35 }],
];
function pesos(I) {
  I = Math.max(0, Math.min(10, I)); let i = 0; while (i < ANC.length - 2 && I > ANC[i + 1][0]) i++; const [a0, A] = ANC[i], [a1, B] = ANC[i + 1]; const t = (I - a0) / (a1 - a0); const w = {};
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) w[k] = (A[k] || 0) * (1 - t) + (B[k] || 0) * t; return w;
}
export function escolherTipo(I, h, diaNum) {
  const w = pesos(I); if (h >= 5 && h < 9.5) { w.neblina = (w.neblina || 0) * 2.4; w.nebdensa = (w.nebdensa || 0) * 1.5; }
  const bloco = Math.floor(h / 3); let r = hash2(diaNum, bloco, 77); const soma = Object.values(w).reduce((a, b) => a + b, 0); r *= soma;
  for (const k of Object.keys(w)) { r -= w[k]; if (r < 0 && w[k] > 0) return k; } return 'limpo';
}
const diaNum = () => { const [y, m, d] = St.hoje().split('-').map(Number); return y * 372 + m * 31 + d; };

export const Clima = { cur: { nuvens: 0.06, chuva: 0, nevoa: 0, tempestade: 0, vento: 0.15 }, tipo: 'limpo', forcado: null, inercia: 2, dt: 0.016 };
let tempo = 0, raioT = 4, trovaoEm = -1, raio = null, somT = 0, calorT = 8; const gotas = [], splash = [], cinzas = [];
export const forcarClima = (t) => { Clima.forcado = t && TIPOS[t] ? t : null; };
export function snapClima() { const P = TIPOS[Clima.tipo]; Object.assign(Clima.cur, { nuvens: P.n, chuva: P.c, nevoa: P.f, tempestade: P.t, vento: P.v }); } // salta direto para o tempo atual (testes)
export function raioAgora() { raio = { t: 0, x: 0.3 + Math.random() * 0.4, sem: Math.random() * 999, dur: 0.7 }; } // testes
export const nomeClima = () => TIPOS[Clima.tipo].nome;
// chamado todo quadro. fora = o jogador está ao ar livre (não em interior nem masmorra)
export function passo(dt, s, fora = true) {
  tempo += dt; Clima.dt = Math.min(dt, 0.1); const I = s ? St.inerciaEf(s) : 2; Clima.inercia = I; const tm = Math.max(0, Math.min(1, (I - 3.5) / 6.5)); // tm: quão grave está o céu
  const tipo = Clima.forcado || escolherTipo(I, horaAtual(), diaNum()); Clima.tipo = tipo; const P = TIPOS[tipo]; const c = Clima.cur;
  const ond = 1 + 0.16 * Math.sin(tempo * 0.21 + I); const k = 1 - Math.exp(-dt / 5);
  c.nuvens += (P.n - c.nuvens) * k; c.chuva += (Math.min(1, P.c * (P.c > 0 ? ond : 1)) - c.chuva) * k; c.nevoa += (Math.max(P.f, 0.24 * tm) - c.nevoa) * k; c.tempestade += (P.t - c.tempestade) * k; c.vento += (P.v - c.vento) * k;
  if (fora && c.tempestade > 0.5) { raioT -= dt; if (raioT <= 0) { raio = { t: 0, x: 0.12 + Math.random() * 0.76, sem: Math.random() * 999, dur: 0.7 }; raioT = (2.6 + Math.random() * 7.5) / (0.5 + c.tempestade * 0.5) / (1 + tm * 0.9); trovaoEm = tempo + 0.25 + Math.random() * 1.7; } }
  // Inércia muito alta: clarões distantes nas nuvens mesmo sem tempestade
  if (fora && tm > 0.7 && c.tempestade <= 0.5) { calorT -= dt; if (calorT <= 0) { raio = { t: 0, x: 0.5, sem: Math.random() * 999, dur: 0.5, fraco: true }; calorT = 5 + Math.random() * 9; if (Math.random() < 0.6) trovaoEm = tempo + 0.8 + Math.random() * 2; } }
  if (trovaoEm > 0 && tempo >= trovaoEm) { trovaoEm = -1; if (fora) Au.sfx('trovao'); }
  somT -= dt; if (somT <= 0) { somT = 0.5; try { Au.chuvaSom(fora ? Math.min(1, c.chuva * 1.1) : c.chuva * 0.25); } catch (e) { /* sem áudio */ } }
}
// ---------- texturas procedurais (uma vez) ----------
let TX = null, fogCv = null;
function ruidoTex(n, seed, ruidoCor, curva) {
  const c = cv(n, n), x = c.getContext('2d'), id = x.createImageData(n, n); const oct = [[3, 0.5], [6, 0.3], [12, 0.2]];
  const val = (ix, iy, p, s) => hash2(((ix % p) + p) % p, ((iy % p) + p) % p, seed + s); const sm = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < n; y++) for (let xx = 0; xx < n; xx++) { let v = 0;
    for (let o = 0; o < oct.length; o++) { const [p, w] = oct[o]; const fx = (xx / n) * p, fy = (y / n) * p, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0);
      const a = val(x0, y0, p, o), b = val(x0 + 1, y0, p, o), cc = val(x0, y0 + 1, p, o), d = val(x0 + 1, y0 + 1, p, o); v += w * (a + (b - a) * tx + (cc - a) * ty + (a - b - cc + d) * tx * ty); }
    const al = Math.pow(Math.max(0, Math.min(1, (v - 0.36) * 2.3)), curva); const i = (y * n + xx) * 4; id.data[i] = ruidoCor[0]; id.data[i + 1] = ruidoCor[1]; id.data[i + 2] = ruidoCor[2]; id.data[i + 3] = Math.round(al * 255); }
  x.putImageData(id, 0, 0); return c;
}
function texturas() { if (!TX) TX = { nevoa: ruidoTex(128, 11, [226, 230, 236], 1.1), nevoa2: ruidoTex(128, 37, [214, 220, 228], 1.6), nuvem: ruidoTex(128, 23, [10, 14, 22], 1.4), cortina: ruidoTex(64, 51, [200, 212, 228], 0.9) }; return TX; }
function ladrilho(ctx, tex, esc, ox, oy, W, H, alfa, sx = 1) {
  const s = tex.width * esc, sh = tex.height * esc * sx; ox = ((ox % s) + s) % s; oy = ((oy % sh) + sh) % sh; ctx.globalAlpha = alfa; ctx.imageSmoothingEnabled = true;
  for (let y = -oy; y < H; y += sh) for (let x = -ox; x < W; x += s) ctx.drawImage(tex, x, y, s, sh); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false;
}
// raio por deslocamento do ponto médio (subdivide, desloca na normal pela metade a cada nível) com galhos que nascem do tronco
function raioPontos(x0, y0, x1, y1, desl, sem, nivel = 0, out = []) {
  const seg = [[x0, y0], [x1, y1]]; let d = desl, k = 0;
  while (d > 2.2) { const novo = [seg[0]]; for (let i = 0; i < seg.length - 1; i++) { const [ax, ay] = seg[i], [bx, by] = seg[i + 1]; const mx = (ax + bx) / 2, my = (ay + by) / 2, L = Math.hypot(bx - ax, by - ay) || 1; const r = (hash2(i + k * 97, nivel * 13, sem) - 0.5) * 2 * d; novo.push([mx + (-(by - ay) / L) * r, my + ((bx - ax) / L) * r], seg[i + 1]); } seg.splice(0, seg.length, ...novo); d *= 0.55; k++; }
  out.push({ pts: seg, nivel });
  if (nivel < 2) for (let i = 2; i < seg.length - 2; i += 3) if (hash2(i, 71 + nivel, sem) < (nivel ? 0.12 : 0.22)) { const [bx, by] = seg[i]; const ang = Math.atan2(y1 - y0, x1 - x0) + (hash2(i, 5, sem) - 0.5) * 1.6; const len = Math.hypot(x1 - x0, y1 - y0) * (0.18 + hash2(i, 6, sem) * 0.25) / (nivel + 1); raioPontos(bx, by, bx + Math.cos(ang) * len, by + Math.sin(ang) * len, desl * 0.4, sem + i * 7, nivel + 1, out); }
  return out;
}
const ondas = []; let rajada = 0;
// ---------- desenho ----------
// V = {w,h}, cam = {x,y}; opc = {foco:{x,y} em px de tela, tenebra:0..1}
export function desenhar(ctx, V, cam, opc = {}) {
  const c = Clima.cur, W = V.w, H = V.h, T = opc.tenebra || 0, dt = Clima.dt; const tx = texturas(); ctx.save(); ctx.imageSmoothingEnabled = false;
  // vento em rajadas: varia devagar (soma de senos) em torno do vento do tipo de tempo
  rajada = c.vento * (0.75 + 0.35 * Math.sin(tempo * 0.37) + 0.2 * Math.sin(tempo * 1.13 + 2) + 0.12 * Math.sin(tempo * 2.9));
  // sombras das nuvens passando pelo chão
  if (c.nuvens > 0.12) ladrilho(ctx, tx.nuvem, 6, cam.x * 1 - tempo * (3 + c.vento * 14), cam.y * 1 - tempo * 1.4, W, H, Math.min(0.3, c.nuvens * 0.26 + T * 0.05));
  // chuva molha: escurece e esfria um pouco a cena (sem afundar no preto)
  if (c.chuva > 0.05) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(${Math.round(255 - 40 * c.chuva)},${Math.round(255 - 30 * c.chuva)},${Math.round(255 - 14 * c.chuva)},1)`; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
  // neblina: três camadas de ruído em escalas e velocidades diferentes (paralaxe — o ar perto passa mais rápido que o longe),
  // cor neutra (cinza frio; quente ao amanhecer), sem tingir de roxo; clareira suave em volta do herói
  if (c.nevoa > 0.02) {
    const f = c.nevoa, fx = opc.foco ? opc.foco.x : W / 2, fy = opc.foco ? opc.foco.y : H / 2; const h = horaAtual(); const quente = h >= 5 && h < 9 ? 1 - Math.abs(h - 7) / 2 : 0;
    const cor = quente > 0 ? `${Math.round(222 + 14 * quente)},${Math.round(222 + 4 * quente)},${Math.round(226 - 16 * quente)}` : T > 0.55 ? '168,174,182' : '214,219,226';
    if (!fogCv || fogCv.width !== W || fogCv.height !== H) fogCv = cv(W, H); const o = fogCv.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, W, H);
    o.fillStyle = `rgba(${cor},${(f * 0.1).toFixed(3)})`; o.fillRect(0, 0, W, H);
    const v = 3 + rajada * 10; const wv = Math.sin(tempo * 0.11) * 18; // ondulação lenta da camada de cima (deforma o domínio)
    ladrilho(o, tx.nevoa, 5.5, cam.x * 0.15 + tempo * v * 0.4, cam.y * 0.15 + wv * 0.3, W, H, Math.min(0.45, f * 0.4));
    ladrilho(o, tx.nevoa, 2.8, cam.x * 0.45 + tempo * v * 0.8 + wv, cam.y * 0.45 + tempo * 0.9, W, H, Math.min(0.5, f * 0.42));
    ladrilho(o, tx.nevoa2, 1.6, cam.x * 0.9 + tempo * v * 1.4, cam.y * 0.9 - tempo * 1.6 + wv * 0.5, W, H, Math.min(0.32, f * 0.3));
    o.globalCompositeOperation = 'source-in'; o.fillStyle = `rgb(${cor})`; o.fillRect(0, 0, W, H); o.globalCompositeOperation = 'source-over';
    const R = 32 * (7 - 2.6 * f), g = o.createRadialGradient(fx, fy, R * 0.15, fx, fy, R); g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.55, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); o.globalCompositeOperation = 'destination-out'; o.fillStyle = g; o.fillRect(0, 0, W, H); o.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = Math.min(0.78, 0.45 + f * 0.35); ctx.drawImage(fogCv, 0, 0); ctx.globalAlpha = 1;
  }
  // chuva: três camadas de profundidade (longe curta e apagada, perto longa e clara), inclinação pelas rajadas,
  // cortinas de chuva (faixas mais densas passando com o vento), ondas que se abrem nas poças e respingos
  if (c.chuva > 0.02) {
    const alvo = Math.min(520, Math.round(c.chuva * (W * H) / 300)); const slant = 0.06 + rajada * 0.36;
    while (gotas.length < alvo) gotas.push({ x: Math.random() * (W + 80) - 20, y: Math.random() * H, v: 260 + Math.random() * 140, z: Math.random() < 0.5 ? 0 : Math.random() < 0.6 ? 1 : 2 });
    while (gotas.length > alvo) gotas.pop();
    for (const g of gotas) { const vz = [0.7, 1, 1.45][g.z]; g.y += g.v * dt * vz; g.x -= g.v * dt * slant * vz; if (g.y > H + 10 || g.x < -40) { g.y = -10 - Math.random() * 30; g.x = Math.random() * (W + 80) - 10; } }
    if (c.chuva > 0.4) ladrilho(ctx, tx.cortina, 7, -tempo * (40 + rajada * 160) + cam.x, cam.y - tempo * 60, W, H, (c.chuva - 0.4) * 0.16, 2.2);
    ctx.lineCap = 'round';
    for (const z of [0, 1, 2]) { const L = [3.5, 7, 13][z] * (0.8 + c.chuva * 0.4), a = [0.16, 0.3, 0.42][z]; ctx.lineWidth = z === 2 ? 1.25 : 1; ctx.strokeStyle = `rgba(214,224,238,${a})`; ctx.beginPath();
      for (const g of gotas) if (g.z === z) { const x = g.x, y = g.y; ctx.moveTo(x, y); ctx.lineTo(x + L * slant, y - L); } ctx.stroke(); }
    // ondas nas poças: anéis achatados que se abrem e somem (presos ao mundo, não à tela)
    const n = c.chuva * 70 * dt; for (let i = 0; i < n + (Math.random() < n % 1 ? 1 : 0); i++) ondas.push({ x: cam.x + Math.random() * W, y: cam.y + Math.random() * H, t: 0, r: 2.5 + Math.random() * 3.5 });
    while (ondas.length > 160) ondas.shift();
    ctx.lineWidth = 0.8; for (let i = ondas.length - 1; i >= 0; i--) { const o = ondas[i]; o.t += dt; const vida = 0.55; if (o.t > vida) { ondas.splice(i, 1); continue; } const k = o.t / vida, x = o.x - cam.x, y = o.y - cam.y, r = o.r * (0.3 + k);
      ctx.strokeStyle = `rgba(222,232,244,${(0.5 * (1 - k)).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.55, 0, 0, 6.283); ctx.stroke();
      if (k < 0.25) { ctx.fillStyle = `rgba(235,242,250,${(0.6 * (1 - k * 4)).toFixed(3)})`; ctx.fillRect(x - 1.5 - k * 6, y - 1 - k * 8, 1, 1); ctx.fillRect(x + 1 + k * 6, y - 1 - k * 7, 1, 1); ctx.fillRect(x, y - 2 - k * 10, 1, 1); } }
  } else { gotas.length = 0; ondas.length = 0; }
  // Inércia alta: cinzas descendo devagar, sacudidas pelo vento (cinza neutro)
  if (T > 0.45) {
    const alvo = Math.round((T - 0.35) * (W * H) / 1500 * (1 - c.chuva * 0.8)); while (cinzas.length < alvo) cinzas.push({ x: Math.random() * W, y: Math.random() * H, v: 12 + Math.random() * 16, f: Math.random() * 6.28, g: Math.random() < 0.3 });
    while (cinzas.length > alvo) cinzas.pop(); ctx.fillStyle = 'rgba(200,196,190,0.5)';
    for (const a of cinzas) { a.y += a.v * dt; a.x += Math.sin(tempo * 1.3 + a.f) * 9 * dt - rajada * 14 * dt; if (a.y > H + 3) { a.y = -3; a.x = Math.random() * W; } if (a.x < -3) a.x = W + 2; ctx.fillRect(Math.round(a.x), Math.round(a.y), a.g ? 2 : 1, a.g ? 2 : 1); }
  } else cinzas.length = 0;
  // raio: clarão em pulsos (o relâmpago real pisca 2–4 vezes), luz somada à cena, risco fractal com galhos e brilho
  if (raio) {
    raio.t += dt; const t = raio.t; if (t > raio.dur) raio = null; else {
      const pulsos = [[0, 0.05, 1], [0.09, 0.05, 0.7], [0.2, 0.06, 0.85], [0.33, 0.25, 0.35]]; let k = 0; for (const [a, d, m] of pulsos) if (t >= a && t < a + d + 0.12) k = Math.max(k, m * (t < a + d ? 1 : 1 - (t - a - d) / 0.12));
      const forca = raio.fraco ? 0.16 : 0.42; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(150,170,205,${(k * forca).toFixed(3)})`; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
      if (!raio.fraco && t < 0.36) { if (!raio.galhos) { const x0 = raio.x * W; raio.galhos = raioPontos(x0, -6, x0 + (hash2(9, 9, raio.sem | 0) - 0.5) * W * 0.3, H * (0.45 + hash2(1, 2, raio.sem | 0) * 0.35), 46, raio.sem | 0); }
        const vis = k > 0.05 ? 1 : 0.35; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.globalCompositeOperation = 'lighter';
        for (const gl of raio.galhos) { const fino = gl.nivel ? 0.5 : 1; for (const [lw, a, cc] of [[9, 0.1, '120,150,220'], [4, 0.28, '170,195,240'], [1.4, 0.95, '245,248,255']]) { ctx.lineWidth = lw * fino; ctx.strokeStyle = `rgba(${cc},${(a * vis * (gl.nivel ? 0.7 : 1)).toFixed(3)})`; ctx.beginPath(); gl.pts.forEach((p, j) => (j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); } }
        ctx.globalCompositeOperation = 'source-over'; }
    }
  }
  ctx.restore();
}
