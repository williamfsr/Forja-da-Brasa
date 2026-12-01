// v22: seta-guia discreta e translúcida em volta do herói, apontando para a missão rastreada (principal primeiro).
// Na região aponta para o lugar da etapa; dentro da vila/casa aponta para quem deu a missão ou para a saída que leva até lá.
import * as St from './store.js';
import { QLUG } from './historia2.js';
import { tileParaTela } from './render.js';
import { obterMapa } from './world.js';
import { rastreadas, alvosDaQuest } from './mapaq.js';

const SVG = `<svg viewBox="-20 -20 40 40" width="40" height="40" aria-hidden="true"><defs><linearGradient id="sg-m" x1="0" y1="-1" x2="0" y2="1"><stop offset="0" stop-color="#fff6dc"/><stop offset=".55" stop-color="#d9c49a"/><stop offset="1" stop-color="#8a7350"/></linearGradient></defs>
<path d="M16 0 L-6 -9 L-2 0 L-6 9 Z" fill="url(#sg-m)" stroke="rgba(20,12,4,.85)" stroke-width="1.6" stroke-linejoin="round"/><path d="M14 0 L-3 -6.5" stroke="rgba(255,255,255,.55)" stroke-width=".9"/></svg>`;

export function instalarSeta(G) {
  const jogo = document.getElementById('jogo'); if (!jogo) return;
  const el = document.createElement('div'); el.id = 'seta-missao'; el.innerHTML = SVG + '<span class="sm-dist"></span>'; jogo.append(el); const dist = el.querySelector('.sm-dist');
  let ang = null; const t0 = performance.now();
  function alvo() {
    const s = St.S; const m = G.mp; if (!s || !m) return null; const lista = rastreadas(); if (!lista.length) return null;
    lista.sort((a, b) => (a.tipo === 'principal' ? 0 : 1) - (b.tipo === 'principal' ? 0 : 1));
    const P = G.P; const cid = String(G.mapa || 'vila').split('/')[0]; const perto = (pts) => pts.sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0];
    for (const q of lista) {
      if (m.tipo === 'regiao') { const a = alvosDaQuest(q); if (a.length) return { ...perto(a), pr: q.tipo === 'principal' }; continue; }
      const dono = (G.npcsAtuais ? G.npcsAtuais() : []).find((n) => n.id === q.npc); if (dono) return { x: dono.x, y: dono.y, pr: q.tipo === 'principal' };
      // procura as portas/saídas deste mapa
      const saidas = []; const gat = m.gat || {}; const ents = gat instanceof Map ? [...gat.entries()] : Object.entries(gat); for (const [ki, g] of ents) { const i = +ki; if (g && g.tipo === 'mapa' && g.para && g.para !== G.mapa) saidas.push({ x: i % m.w, y: Math.floor(i / m.w), para: String(g.para) }); }
      const comDono = saidas.filter((g) => { try { return (obterMapa(g.para).npcs || []).some((n) => n.id === q.npc); } catch (e) { return false; } });
      if (comDono.length) return { ...perto(comDono), pr: q.tipo === 'principal', saida: true }; // a porta da casa de quem deu a missão
      if ((QLUG[q.id] || []).includes(cid) && !m.interior) continue; // o objetivo é aqui mesmo: sem seta
      const fora = saidas.filter((g) => (m.interior ? true : g.para.startsWith('vale')));
      if (fora.length) return { ...perto(fora), pr: q.tipo === 'principal', saida: true };
    }
    return null;
  }
  function quadro() {
    requestAnimationFrame(quadro);
    let ok = false;
    try { ok = St.S && ['vila', 'vale'].includes(G.modo) && !G.ocupado && !G.ui.modalAberto() && (St.S.cfg || {}).seta !== false; } catch (e) { ok = false; }
    const a = ok ? alvo() : null; if (!a) { el.classList.remove('vis'); return; }
    const P = G.P; const mov = P.mov; const fx = mov ? P.x + (mov.x1 - P.x) * Math.min(1, mov.t) : P.x, fy = mov ? P.y + (mov.y1 - P.y) * Math.min(1, mov.t) : P.y;
    const d = Math.hypot(a.x - fx, a.y - fy); if (d < 1.6) { el.classList.remove('vis'); return; }
    const h = tileParaTela(fx, fy - 0.1), j = jogo.getBoundingClientRect(); const alvoAng = Math.atan2(a.y - fy, a.x - fx);
    ang = ang == null ? alvoAng : ang + Math.atan2(Math.sin(alvoAng - ang), Math.cos(alvoAng - ang)) * 0.18; // gira suave
    const t = (performance.now() - t0) / 1000; const R = 44 + Math.sin(t * 2.2) * 2.5; // respira de leve
    el.style.transform = `translate(${h.x - j.left + Math.cos(ang) * R - 20}px, ${h.y - j.top + Math.sin(ang) * R - 20}px)`; el.firstChild.style.transform = `rotate(${ang}rad)`;
    el.classList.toggle('sec', !a.pr); el.classList.add('vis'); dist.textContent = d > 6 ? `${Math.round(d)}` : '';
  }
  requestAnimationFrame(quadro);
}
