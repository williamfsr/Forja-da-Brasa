// Motor de combate TÁTICO por turnos no mapa (regras do D&D 5e / SRD): iniciativa, movimento em grade, ataques de oportunidade,
// flanco, linha de visão, magias em área (círculo, cone, linha, corrente), aliados, conversão por persuasão/magia. Sem DOM.
import { MAGIAS, ITENS, rolar, d20 } from './srd.js';
import { derivar, criarMonstro, escalaNivel } from './rules.js';
import { bfSoma, bfTem, bfLista, CONDS_NEG, CONDS_POS } from './bf.js';
import { RACAS } from './cosmeticos.js';
import { TEMPERAMENTOS, linhasConversa } from './personalidade.js';
import { CLASSES_MAESTRIA, MAESTRIAS, maestriaDe } from './maestrias.js';
import * as C5 from './classes.js';

const msg = (txt, snd) => ({ t: 'msg', txt, snd });
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const eucl2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;
const K = (x, y) => x * 1000 + y;
const ATR_IDX = { FOR: 0, DES: 1, CON: 2, INT: 3, SAB: 4, CAR: 5 };
const saveDe = (u, atr) => { if (u.heroi) return 0; const b = u.saveBonus ?? (1 + Math.floor((u.cr || 0) / 2)); const i = ATR_IDX[atr]; return u.f && i !== undefined ? Math.max(b, Math.floor((u.f[i] - 10) / 2)) : b; };
export const ehDistAtq = (a) => /arco|besta|dardo|rajada|raio|cuspe|arremess|disparo|espinho|bola|magia/i.test(a.n || '');
const VEL = { rato: 6, morcego: 8, limo: 3, goblin: 6, humano: 6, esqueleto: 6, zumbi: 4, lobo: 8, aranha: 6, bruto: 6, fantasma: 6, gargula: 7, dragao: 8, golem: 4, rei: 5, serpe: 6, vampiro: 7 };
const FIGURA = { fisico: 'fis' };
void FIGURA;
const hpMaxEf = (u) => Math.max(1, u.hpMax - (u.hpMaxMod || 0));

// ---------- geometria ----------
export function criarGrade(w, h, solidoFn) { return { w, h, solido: (x, y) => x < 0 || y < 0 || x >= w || y >= h || !!(solidoFn && solidoFn(x, y)) }; }
function linhaTiles(x0, y0, x1, y1) { const out = []; let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy, x = x0, y = y0; for (let i = 0; i < 80; i++) { out.push([x, y]); if (x === x1 && y === y1) break; const e2 = 2 * err; if (e2 > -dy) { err -= dy; x += sx; } if (e2 < dx) { err += dx; y += sy; } } return out; }
export function temLOS(B, a, b) { const t = linhaTiles(a.x, a.y, b.x, b.y); for (let i = 1; i < t.length - 1; i++) if (B.g.solido(t[i][0], t[i][1])) return false; return true; }
const emCena = (u) => u.vivo && !u.saiu && !(u.conds && u.conds.banido > 0);
export const unidadeEm = (B, x, y) => B.un.find((u) => emCena(u) && u.x === x && u.y === y) || null;
export const vivos = (B, eq) => B.un.filter((u) => emCena(u) && (!eq || u.eq === eq));
export const inimigosDe = (B, u) => B.un.filter((x) => emCena(x) && x.eq !== u.eq);
export const aliadosDe = (B, u) => B.un.filter((x) => emCena(x) && x.eq === u.eq && x !== u);
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
// Dijkstra 8 direções (diagonal custa 1; não corta quina de parede; passa por aliados, não por inimigos)
export function alcance(B, u, max) {
  const dist = new Map(), prev = new Map(); const q = [[u.x, u.y, 0]]; dist.set(K(u.x, u.y), 0);
  for (let i = 0; i < q.length; i++) { const [x, y, d] = q[i]; if (d >= max) continue;
    for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (B.g.solido(nx, ny)) continue; if (dx && dy && (B.g.solido(x + dx, y) || B.g.solido(x, y + dy))) continue; const o = unidadeEm(B, nx, ny); if (o && o.eq !== u.eq) continue; const k = K(nx, ny); if (dist.has(k)) continue; dist.set(k, d + 1); prev.set(k, K(x, y)); q.push([nx, ny, d + 1]); } }
  return { dist, prev };
}
// zona de perigo: casas que os inimigos alcançam no próximo turno (andar + alcance do melhor ataque)
export function zonaPerigo(B, lado = 'j') {
  const out = new Map();
  for (const e of B.un) { if (!e.vivo || e.saiu || e.eq === lado || incapaz(e)) continue; const R = alcance(B, e, e.vel || 6); const alc = Math.max(1, ...((e.atq || []).map((a) => a.alc || 1)), e.arma ? alcanceArma(e) : 1);
    for (const k of R.dist.keys()) { const x = Math.floor(k / 1000), y = k % 1000; for (let dy = -alc; dy <= alc; dy++) for (let dx = -alc; dx <= alc; dx++) { const tx = x + dx, ty = y + dy; if (B.g.solido(tx, ty)) continue; const kk = K(tx, ty); out.set(kk, (out.get(kk) || 0) + (dx || dy ? 1 : 1)); } } }
  return out;
}
export function caminhoAte(R, u, x, y) { const out = []; let k = K(x, y); if (!R.dist.has(k)) return null; while (k !== K(u.x, u.y)) { out.push([Math.floor(k / 1000), k % 1000]); k = R.prev.get(k); } return out.reverse(); }
export function tilesDeMov(B, u) { const R = alcance(B, u, u.movRest); const out = []; for (const [k, d] of R.dist) { if (d === 0) continue; const x = Math.floor(k / 1000), y = k % 1000; if (unidadeEm(B, x, y)) continue; out.push({ x, y, d }); } return { tiles: out, R }; }

// Escala por tamanho do grupo (PV e dano de cada monstro): mantém o perigo total do encontro parecido com o de 1x1.
export const FATOR_GRUPO = 1.1;
export function escalaGrupo(n) { if (n <= 1) return { hp: 1, dm: 1 }; const x = Math.min(1, Math.sqrt(2 / (n * (n + 1))) * FATOR_GRUPO); return { hp: x, dm: x }; }
// ---------- criação ----------
function unidadeMonstro(m, eq, id, pos, rng) {
  const atq = (m.atq || []).map((a) => ({ ...a, alc: a.r || a.alc || (ehDistAtq(a) ? 7 : 1) }));
  return { id, eq, heroi: false, nome: m.n || m.nome, hp: m.hp, hpMax: m.hpMax || m.hp, ca: m.ca, cr: m.cr || 0, atq, esp: JSON.parse(JSON.stringify(m.esp || {})), res: m.res || [], imu: m.imu || [], vul: m.vul || [], f: m.f || null, tags: m.tags || [], spr: m.spr, pal: m.pal || {}, ap: m.ap || null, mon: m.id, tok: m.tok || null, tam: m.tam || null, chefe: !!m.chefe, dm: m.dm || 1,
    vel: m.vel || VEL[m.spr] || 6, x: pos.x, y: pos.y, ini: (rng ? Math.floor((m.cr || 0) / 3) : 0), conds: {}, bf: {}, tmpHp: 0, vivo: true, saiu: false, rodada: 0, sopro: true, saveBonus: m.saveBonus,
    racional: !!m.racional, arq: m.arq || null, frase: m.frase || null, atitude: 0, paciencia: 3, tmp: m.tmp || 'neutro', dc: m.dcSocial || 0, ouro: m.ouro || 0, recrutavel: !!m.recrutavel, mono: m, acoes: 1, bonus: 1, reacao: 1, movRest: 0, desengajou: false };
}
function unidadeHeroi(s, pos, rng, tem) {
  const D = derivar(s), h = s.heroi, rec = JSON.parse(JSON.stringify(s.recursos)); const raca = RACAS[(h.ap && h.ap.raca) || 'humano'] || RACAS.humano;
  const ex = h.exaustao || 0; let vel = (raca.vel || 6) + (h.cls === 'barbaro' && h.nivel >= 5 && !(D.armadura && D.armadura.cat === 'pesada') ? 2 : 0) + (h.cls === 'patrulheiro' && h.nivel >= 6 ? 2 : 0) + (h.cls === 'monge' && !D.armadura && !D.escudo ? Math.floor(C5.esc('monge', 'movimento', h.nivel) / 5) : 0); if (ex >= 2) vel = Math.max(2, Math.floor(vel / 2));
  const u = { id: 'h', eq: 'j', heroi: true, nome: h.nome, cls: h.cls, L: h.nivel, hp: Math.min(h.hp ?? D.hpMax, D.hpMax), hpMax: D.hpMax, hpMaxMod: 0, maest: CLASSES_MAESTRIA.includes(h.cls) ? maestriaDe(D.arma) : null, ca: D.ca, caBase: D.ca, prof: D.prof, M: D.M, A: D.A,
    arma: D.arma, ataques: D.ataques, critMin: D.critMin, modAtq: D.modAtq, modDano: D.modDano, cd: D.cd, atqMagia: D.atqMagia, modConj: D.modConj, conj: D.conj,
    ini: D.ini - (h.sono ? 2 : 0), curaB: h.bonusCura || 0, slots: rec.slots, cont: rec.cont, insp: h.insp || 0, exaust: ex, regen: D.regen, resFogo: D.resFogo || !!raca.resFogo, conds: {}, letargia: 0,
    acoes: 1, bonus: 1, reacao: 1, esq: false, bf: {}, tmpHp: 0, conc: null, primeiro: true, implacavel: 0, raca, raçaId: (h.ap && h.ap.raca) || 'humano', ap: h.ap || null, vel, movRest: 0, x: pos.x, y: pos.y, vivo: true, saiu: false, atq: [], esp: {}, tags: ['heroi'], cr: 0, desengajou: false, sopro: true, fugiu: false, racialUsado: false };
  const e = h.esc || {}; Object.assign(u, { esc: e, salv: D.salv || [], estilo: D.estilo || [], talentos: C5.talentosDe(h), prontas: C5.magiasProntas(h), turno: {}, prim: (C5.info(h.cls) || { prim: ['FOR'] }).prim[0] });
  u.tem = (en) => C5.tem(u.cls, u.L, en);
  void rng; void tem; return u;
}
// inimigos: lista de monstros (de criarMonstro). opts.pos: { heroi:{x,y}, ini:[{x,y}...], aliados:[{x,y}...] }
export function novaBatalha(s, inimigos, g, opts = {}) {
  const rng = opts.rng || Math.random; const pos = opts.pos || {};
  const B = { rng, s, g: { ...g, solido: (x, y) => g.solido(x, y) || (B.paredes && B.paredes.has(K(x, y))) }, paredes: new Map(), un: [], rodada: 1, fim: null, i: 0, ordem: [], inv: (s.inv || []).map((x) => ({ ...x })), usados: [], baixas: [], chefe: false, surpresa: !!opts.surpresa, ev: [], falou: new Set() };
  const hp = pos.heroi || { x: 2, y: 4 }; const h = unidadeHeroi(s, hp, rng); B.h = h; B.un.push(h);
  (opts.aliados || []).forEach((a, i) => { const p = (pos.aliados || [])[i] || livreProximo(B, hp.x, hp.y, 3); const u = unidadeMonstro(a, 'j', 'a' + i, p, rng); u.ini = 2; u.aliadoFixo = true; u.saveBonus = a.saveBonus ?? (2 + Math.floor((s.heroi.nivel || 1) / 3)); B.un.push(u); });
  inimigos.forEach((m, i) => { const p = (pos.ini || [])[i] || livreProximo(B, hp.x + 6, hp.y, 5); const u = unidadeMonstro(m, 'm', 'm' + i, p, rng); if (m.chefe) B.chefe = true; if (B.surpresa) u.conds.surpreso = true; B.un.push(u); });
  const evPre = []; aplicarProntos(B, h, evPre); const evs = [];
  for (const u of B.un) { let r = d20(rng, !u.heroi); if (u.heroi && (u.tem('Feral Instinct') || u.tem('Remarkable Athlete'))) r = Math.max(r, d20(rng, true)); u.rolagem = r + u.ini + (u.heroi && u.exaust >= 2 ? -99 : 0); }
  aoRolarIniciativa(B, h, evPre);
  B.ordem = [...B.un].sort((a, b) => b.rolagem - a.rolagem || (b.ini - a.ini)).map((u) => u.id);
  if (B.surpresa) evs.push(msg('Você pegou o inimigo de surpresa!'));
  evs.push({ t: 'ordem', ordem: [...B.ordem] }); evs.push(...evPre);
  if (!opts.adiar) avancar(B, evs);
  return { B, ev: evs };
}
export function comecarCombate(B) { const evs = []; avancar(B, evs); return evs; }
function livreProximo(B, x, y, raio) { for (let r = 0; r <= raio; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const nx = x + dx, ny = y + dy; if (!B.g.solido(nx, ny) && !unidadeEm(B, nx, ny)) return { x: nx, y: ny }; } return { x, y }; }
export const porId = (B, id) => B.un.find((u) => u.id === id) || null;
export const ativo = (B) => porId(B, B.ordem[B.i]);

// ---------- d20 e dano ----------
function jogaD20(B, vant, desv, sorte) { let r = d20(B.rng); if (sorte && r === 1) r = d20(B.rng); if (vant && !desv) return Math.max(r, d20(B.rng)); if (desv && !vant) return Math.min(r, d20(B.rng)); return r; }
function resistir(u, n, tipo, fonte) {
  if (u.bf) { const t0 = tipo || 'fis'; if (bfLista(u, 'imuB').includes(t0)) return 0; if (bfLista(u, 'res').includes(t0)) n = Math.floor(n / 2); }
  if (u.heroi) { const t = tipo || 'fis'; const e = u.esc || {}; let res = (u.conds.furia && t === 'fis') || (t === 'fogo' && u.resFogo) || (t === 'veneno' && u.raca && u.raca.resVeneno);
    if (u.cls === 'feiticeiro' && u.L >= 6 && e.elemento === t) res = true; if (u.cls === 'bruxo' && u.L >= 10 && (e.resInfera || 'fogo') === t) res = true; if (u.cls === 'druida' && u.L >= 10 && (C5.TERRAS[e.terra || 'temperada'] || {}).el === t) res = true;
    if (u.conds.defSup > 0 && t !== 'força') res = true; if (res) n = Math.floor(n / 2); }
  else { const t = tipo || 'fis'; const magico = !!(fonte && ((fonte.arma && fonte.arma.mag > 0 && t === 'fis') || (fonte.heroi && fonte.esc && fonte.esc.epica === 'ofensa' && fonte.L >= 19)));
    if (!magico) { if (u.imu && u.imu.includes(t)) return 0; if (u.res && u.res.includes(t)) n = Math.floor(n / 2); }
    if (u.vul && u.vul.includes(t)) n *= 2; }
  return n;
}
function dano(B, u, n, tipo, evs, crit, fonte) {
  n = Math.max(0, Math.round(resistir(u, n, tipo, fonte))); if (u.conds.dormindo) { u.conds.dormindo = false; evs.push({ t: 'cond', id: u.id, cond: 'dormindo', on: false }); evs.push(msg(`${u.nome} acorda!`)); }
  if (u.conds.pacificado && fonte && fonte.eq !== u.eq) { u.conds.pacificado = 0; }
  if (u.conds.convertidoTmp && fonte && fonte.eq !== u.eq && fonte.heroi) { /* quebra o encanto */ u.eq = 'm'; u.conds.convertidoTmp = 0; evs.push(msg(`${u.nome} se livra do encanto!`)); }
  if (u.tmpHp > 0 && n > 0) { const ab = Math.min(u.tmpHp, n); u.tmpHp -= ab; n -= ab; evs.push(msg(`PV temporários absorvem ${ab}.`)); if (u.tmpHp <= 0) for (const k of Object.keys(u.bf || {})) if (u.bf[k].ef.tmpHp) removerBuff(B, u, k, evs); }
  u.hp -= n; if (tipo === 'fogo' || tipo === 'ácido') u.queimou = true; evs.push({ t: 'dano', id: u.id, n, tipo, crit: !!crit, de: fonte ? fonte.id : null });
  if (u.conc && u.hp > 0 && n > 0 && !(u.hp <= 0)) { const dc = Math.max(10, Math.floor(n / 2)); const marcaFirme = u.L >= 13 && u.cls === 'patrulheiro' && /Hunter/.test((MAGIAS[u.conc.id] || {}).en || ''); let r = d20(B.rng); if ((u.esc && (u.esc.invoc || []).includes('mente_mistica')) || u.conds.estendida) r = Math.max(r, d20(B.rng)); r += (u.M ? u.M.CON : 0) + ((u.salv || []).includes('CON') ? u.prof : 0); if (r < dc && !marcaFirme) { evs.push(msg(`Concentração perdida! ${u.conc.nome} termina.`)); fimConc(B, u, evs); } }
  if (u.hp <= 0 && !u.heroi && u.esp && u.esp.fortitude && tipo !== 'radiante' && !crit && !u.fortUsou) { const con = Math.floor(((u.f ? u.f[2] : 10) - 10) / 2); if (d20(B.rng) + con >= 5 + n) { u.fortUsou = true; u.hp = 1; evs.push(msg(`${u.nome} se recusa a cair!`)); } }
  if (u.hp <= 0) morrer(B, u, evs, fonte);
  return n;
}
function morrer(B, u, evs, fonte) {
  if (u.heroi) {
    if (bfTem(u, 'ward')) { const k = Object.keys(u.bf).find((q) => u.bf[q].ef.ward); const f = u.bf[k].ef.wardF; removerBuff(B, u, k, evs); u.hp = Math.max(1, Math.floor(hpMaxEf(u) * (f || 0))); evs.push(msg('A proteção contra a morte te mantém de pé!', 'heal')); evs.push({ t: 'fx', id: 'cura', alvo: u.id }); return; }
    if (u.conds.furia && u.L >= 11) { const dc = 10 + 5 * u.implacavel; const r = d20(B.rng) + u.M.CON; u.implacavel++; if (r >= dc) { u.hp = u.L * 2; evs.push(msg('Fúria Implacável! Você se recusa a cair.', 'heal')); return; } }
    if (u.raca && u.raca.implacavel && !u.racialUsado) { u.racialUsado = true; u.hp = 1; evs.push(msg('Resistência Implacável! Você fica de pé com 1 PV.', 'heal')); return; }
    u.hp = 0; u.vivo = false; B.fim = 'derrota'; evs.push({ t: 'morte', id: u.id }); evs.push(msg('Você caiu...', 'lose')); return;
  }
  u.hp = 0; u.vivo = false; evs.push({ t: 'morte', id: u.id }); if (u.eq === 'm') { aoAbaterInimigo(B, fonte, u, evs); B.baixas.push({ id: u.id, nome: u.nome, mon: u.mono, como: 'morto', u }); evs.push(msg(`${u.nome} foi derrotado!`, 'win')); } else evs.push(msg(`${u.nome} desabou!`));
  void fonte; checaFim(B, evs);
}
function checaFim(B, evs) { if (B.fim) return true; if (!B.h.vivo) { B.fim = 'derrota'; return true; } if (B.h.fugiu) { B.fim = 'fuga'; return true; } if (!vivos(B, 'm').length && !B.un.some((q) => q.eq === 'm' && q.vivo && !q.saiu && q.conds.banido > 0)) { B.fim = B.baixas.some((b) => b.como === 'morto') || !B.baixas.length ? 'vitoria' : 'vitoria'; evs.push({ t: 'fimcombate', res: 'vitoria' }); return true; } return false; }
function cura(B, u, n, evs) { n = Math.max(0, Math.min(hpMaxEf(u) - u.hp, n)); u.hp += n; evs.push({ t: 'cura', id: u.id, n }); return n; }


// previsão para a interface: chance de acertar (com vantagem/desvantagem) e dano médio da ação Atacar
const mediaDados = (expr) => { let t = 0; const re = /([+-]?)\s*(\d+)(?:d(\d+))?/g; let m; while ((m = re.exec(String(expr)))) { const sg = m[1] === '-' ? -1 : 1; t += sg * (m[3] ? +m[2] * (+m[3] + 1) / 2 : +m[2]); } return t; };
export function previsao(B, H, alvo) {
  if (!H || !alvo || !H.arma) return null; const d = cheb(H, alvo); const alc = alcanceArma(H); const am = armaMagicaAtiva(H);
  const { vant, desv } = vantDesv(B, H, alvo, Math.max(1, Math.min(d, alc)), {}); const mod = (am ? H.prof + Math.max(H.modConj, 0) : H.modAtq) + bfSoma(H, 'atq') - (H.letargia || 0);
  const critMin = H.critMin || 20; let p = Math.min(0.95, Math.max((21 - critMin) / 20, (21 - (alvo.ca - mod)) / 20)); if (vant && !desv) p = 1 - (1 - p) * (1 - p); else if (desv && !vant) p = p * p;
  const dado = am ? am.dado : H.arma.dado; let dm = mediaDados(dado) + (am ? H.modConj : H.modDano) + (H.conds.furia ? bonusFuria(H) : 0) + bfSoma(H, 'dano');
  const n = Math.max(1, H.ataques || 1); const total = Math.round(dm * n); const esperado = dm * n * p;
  return { chance: Math.round(p * 100), dano: Math.max(1, total), mata: esperado >= alvo.hp, alcance: d <= alc + (H.movRest || 0) };
}

// =================== mecânicas das classes do SRD 5.2 ===================
// conjurações sem gastar espaço: Marca do Caçador (Inimigo Favorito), Maestria de Magias, Assinatura Mágica, Arcanum Místico, Intervenção Divina, Magia Recordada
function magiaGratis(u, id, sp, nv) {
  const e = u.esc || {}, c = u.cont || {};
  if (u.cls === 'patrulheiro' && /Hunter's Mark/.test(sp.en || '') && c.marca > 0) { c.marca--; return { txt: 'Inimigo Favorito: Marca do Caçador sem gastar espaço.' }; }
  if (u.cls === 'mago' && u.L >= 18 && (e.maestriaMagia || []).includes(id) && nv === sp.nv) return { txt: 'Maestria de Magias: sem gastar espaço.' };
  if (u.cls === 'mago' && u.L >= 20 && (e.assinatura || []).includes(id) && nv === 3 && c.assinatura > 0) { c.assinatura--; return { txt: 'Assinatura Mágica: sem gastar espaço.' }; }
  if (u.cls === 'bruxo' && sp.nv >= 6 && c['arc' + sp.nv] > 0) { c['arc' + sp.nv]--; return { nv: sp.nv, txt: 'Arcanum Místico.' }; }
  if (u.gratisProx && sp.nv <= u.gratisProx) { u.gratisProx = 0; return { txt: 'A magia sai sem gastar espaço!' }; }
  return null;
}
function bonusTruque(u, id) { // Conjuração Potente (Clérigo/Druida), Rajada Agonizante
  const e = u.esc || {}; let b = 0;
  if (u.cls === 'clerigo' && u.L >= 7 && e.golpes === 'potente') b += u.M.SAB;
  if (u.cls === 'druida' && u.L >= 7 && e.furia === 'potente') b += u.M.SAB;
  if (id === 'm_eldritch_blast' && (e.invoc || []).includes('agonizante')) b += u.M.CAR;
  return b;
}
function inicioTurnoClasse(B, u, evs) {
  const L = u.L;
  if (u.cls === 'guerreiro' && L >= 10 && !u.insp) { u.insp = 1; evs.push(msg('Guerreiro Heroico: Inspiração Heroica.')); }
  if (u.cls === 'guerreiro' && L >= 18 && u.hp > 0 && u.hp <= hpMaxEf(u) / 2) { const c = 5 + u.M.CON; cura(B, u, c, evs); evs.push(msg(`Sobrevivente: +${c} PV.`, 'heal')); }
  if (u.cls === 'monge' && L >= 10) for (const k of ['amedrontado', 'envenenado', 'pacificado']) if (u.conds[k]) { u.conds[k] = 0; evs.push({ t: 'cond', id: u.id, cond: k, on: false }); evs.push(msg('Autorrestauração.')); }
  for (const k of ['defSup', 'inata', 'nimbo']) if (u.conds[k] > 0) { u.conds[k]--; if (!u.conds[k]) evs.push({ t: 'cond', id: u.id, cond: k, on: false }); }
  if (u.conds.veuArm) u.conds.veuArm = false; else if (u.bf && u.bf.veu) removerBuff(B, u, 'veu', evs);
}
const dadoMA = (u) => C5.esc('monge', 'die', u.L); // dado de Artes Marciais
const bonusFuria = (u) => C5.esc('barbaro', 'rage-damage', u.L) || 2;
const prontoTurno = (u, k) => { if (u.turno[k]) return false; u.turno[k] = true; return true; };
function maxDados(expr) { let t = 0; const re = /([+-]?)\s*(\d+)(?:d(\d+))?/g; let m; while ((m = re.exec(String(expr)))) { const s = m[1] === '-' ? -1 : 1; t += s * (m[3] ? +m[2] * +m[3] : +m[2]); } return t; }
// rola os dados da arma do herói: Combate com Armas Grandes (1–2 viram 3) e Atacante Selvagem (rola 2× e fica com o maior, 1×/turno)
function rolarArmaH(B, u, dado, crit) {
  const gwf = u.estilo && u.estilo.includes('armas_grandes') && u.arma && u.arma.duas && !u.arma.dist;
  const um = () => { const m = String(dado).match(/^(\d+)d(\d+)(.*)$/); if (!m) return rolar(dado, B.rng, crit).total; const n = (+m[1]) * (crit ? 2 : 1); let t = 0; for (let i = 0; i < n; i++) { let v = 1 + Math.floor(B.rng() * +m[2]); if (gwf && v < 3) v = 3; t += v; } return t + (m[3] ? rolar('0' + m[3], B.rng).total : 0); };
  let v = um(); if (u.talentos && u.talentos.includes('selvagem') && prontoTurno(u, 'selvagem')) v = Math.max(v, um()); return v;
}
// início de combate: Metabolismo Extraordinário, Foco Perfeito, Inspiração Superior, Fúria Persistente
function aoRolarIniciativa(B, u, evs) {
  if (!u.heroi) return;
  if (u.cls === 'monge') { if (u.cont.metab > 0 && u.cont.foco < (B.s.recursosMax.cont.foco || 0)) { u.cont.metab--; u.cont.foco = B.s.recursosMax.cont.foco || u.cont.foco; const c = rolar('1d' + dadoMA(u), B.rng).total + u.L; u.hp = Math.min(hpMaxEf(u), u.hp + c); evs.push(msg(`Metabolismo Extraordinário: foco restaurado e +${c} PV.`, 'heal')); }
    if (u.tem('Perfect Focus') && u.cont.foco < 4) { u.cont.foco = 4; evs.push(msg('Foco Perfeito: 4 pontos de foco.')); } }
  if (u.cls === 'bardo' && u.tem('Superior Inspiration') && u.cont.insp < 2) { u.cont.insp = 2; evs.push(msg('Inspiração Superior: 2 usos de Inspiração de Bardo.')); }
  if (u.cls === 'barbaro' && u.tem('Persistent Rage') && u.cont.furia <= 0 && !u.cont.persist) { u.cont.persist = 1; u.cont.furia = B.s.recursosMax.cont.furia || 1; evs.push(msg('Fúria Persistente: usos de Fúria recuperados.')); }
}
// aura do Paladino (Aura de Proteção): soma CAR às salvaguardas de quem está perto dele
function auraProtecao(B, a) {
  const H = B.h; if (!H || H.cls !== 'paladino' || H.L < 6 || !H.vivo || incapaz(H) || a.eq !== 'j') return 0; const r = H.L >= 18 ? 6 : 2; return cheb(H, a) <= r ? Math.max(1, H.M.CAR) : 0;
}
// condições a que o herói está imune pelas características da classe
function imuneClasse(a, cond) {
  if (!a.heroi) return false; const L = a.L;
  if (a.cls === 'barbaro' && L >= 6 && a.conds.furia && ['amedrontado', 'pacificado', 'dominado', 'encantado'].includes(cond)) return true;
  if (a.cls === 'paladino' && L >= 10 && cond === 'amedrontado') return true;
  if (a.cls === 'paladino' && L >= 7 && ['pacificado', 'dominado', 'encantado'].includes(cond)) return true;
  if (a.cls === 'druida' && L >= 10 && cond === 'envenenado') return true;
  if (a.cls === 'paladino' && L >= 3 && cond === 'envenenado') return false;
  return false;
}
// salvaguarda falhou: Sorte do Tenebroso, Indomável, Sobrevivente Disciplinado, Bênção do Destino
function resgateSalv(B, a, r, dc, atr, evs) {
  if (a.cls === 'bruxo' && a.cont.sorteT > 0 && r + 10 >= dc) { a.cont.sorteT--; const d = rolar('1d10', B.rng).total; evs.push(msg(`A Sorte do Tenebroso: +${d}.`, 'spell')); if (r + d >= dc) return true; r += d; }
  if (a.cls === 'guerreiro' && a.cont.indomavel > 0) { a.cont.indomavel--; const r2 = d20(B.rng) + (a.M[atr] || 0) + (a.salv.includes(atr) ? a.prof : 0) + a.L; evs.push(msg(`Indomável! Você rerrola a salvaguarda (${r2}).`, 'spell')); return r2 >= dc; }
  if (a.cls === 'monge' && a.L >= 14 && a.cont.foco > 0) { a.cont.foco--; const r2 = d20(B.rng) + (a.M[atr] || 0) + a.prof; evs.push(msg(`Sobrevivente Disciplinado: rerrola (${r2}).`)); return r2 >= dc; }
  return false;
}
// Bênção do Tenebroso (Patrono Ínfero): derrubar um inimigo dá PV temporários
function aoAbaterInimigo(B, fonte, alvo, evs) {
  if (!fonte || !fonte.heroi) return; void alvo;
  if (fonte.cls === 'bruxo' && fonte.L >= 3) { const t = Math.max(1, fonte.M.CAR + fonte.L); if (t > (fonte.tmpHp || 0)) { fonte.tmpHp = t; evs.push(msg(`Bênção do Tenebroso: ${t} PV temporários.`, 'heal')); } }
}
// golpe desarmado do Monge (bônus de Artes Marciais e Rajada de Golpes)
function golpeDesarmado(B, u, alvo, evs, rot = 'Golpe desarmado', rajada = false) {
  if (!alvo || !alvo.vivo || alvo.saiu || B.fim) return false; evs.push({ t: 'atq', de: u.id, para: alvo.id, tipo: 'melee', arma: rot });
  const { vant, desv } = vantDesv(B, u, alvo, cheb(u, alvo)); const r = jogaD20(B, vant, desv); const mod = Math.max(u.M.FOR, u.M.DES); const total = r + u.prof + mod - u.letargia; const crit = r === 20;
  if (r === 1 || (!crit && total < alvo.ca)) { evs.push({ t: 'erro', id: alvo.id, de: u.id, rolagem: r, total }); return false; }
  const d = rolar('1d' + dadoMA(u), B.rng, crit).total + mod; evs.push(msg(`${rot}!`, crit ? 'crit' : 'hit')); dano(B, alvo, d, u.L >= 6 ? 'força' : 'fis', evs, crit, u);
  if (!B.fim && alvo.vivo) { atordoante(B, u, alvo, evs); if (rajada && u.L >= 3) maoEspalmada(B, u, alvo, evs); }
  return true;
}
function cdMonge(u) { return 8 + u.prof + u.M.SAB; }
function atordoante(B, u, alvo, evs) { // Golpe Atordoante (Monge 5)
  if (u.cls !== 'monge' || u.L < 5 || !u.conds.atordoarPronto || u.cont.foco <= 0 || !alvo.vivo || u.turno.atordoou) return; u.turno.atordoou = true; u.cont.foco--;
  if (!salvar(B, alvo, cdMonge(u), 'CON', evs)) { aplicarCond(B, u, alvo, 'atordoado', 1, evs); } else { alvo.conds.lento = true; alvo.conds.expostoVant = true; evs.push(msg(`${alvo.nome} resiste, mas fica lento e exposto.`)); }
}
function maoEspalmada(B, u, alvo, evs) { // Técnica da Mão Espalmada (Monge 3)
  const t = (u.esc && u.esc.maoEsp) || 'derrubar';
  if (t === 'derrubar') { if (!salvar(B, alvo, cdMonge(u), 'DES', evs)) aplicarCond(B, u, alvo, 'caido', 1, evs); }
  else if (t === 'empurrar') { if (!salvar(B, alvo, cdMonge(u), 'FOR', evs)) empurrar(B, u, alvo, 3, evs); }
  else { alvo.reacao = 0; evs.push(msg(`${alvo.nome} fica sem reações.`)); }
}
// reações defensivas do herói quando um inimigo acerta: Desviar Ataques, Esquiva Sobrenatural, Defesa do Caçador Superior
function reacaoDefesa(B, alvo, u, dn, tipo, evs) {
  if (!alvo.heroi || alvo.reacao <= 0 || dn <= 0) return dn; const L = alvo.L;
  if (alvo.cls === 'monge' && L >= 3 && (tipo === 'fis' || !tipo || L >= 13)) { alvo.reacao--; const red = rolar('1d10', B.rng).total + alvo.M.DES + L; const resto = Math.max(0, dn - red); evs.push(msg(`Desviar Ataques: −${Math.min(dn, red)} de dano.`));
    if (resto === 0 && alvo.cont.foco > 0 && u.vivo && cheb(alvo, u) <= 6) { alvo.cont.foco--; const d = rolar(`2d${dadoMA(alvo)}`, B.rng).total + alvo.M.DES; if (!salvar(B, u, cdMonge(alvo), 'DES', evs)) { evs.push(msg('Você devolve o golpe!', 'hit')); dano(B, u, d, 'força', evs, false, alvo); } } return resto; }
  if (alvo.cls === 'ladino' && L >= 5) { alvo.reacao--; alvo.esq = true; evs.push(msg('Esquiva Sobrenatural: metade do dano.')); return Math.floor(dn / 2); }
  if (alvo.cls === 'patrulheiro' && L >= 15) { alvo.reacao--; evs.push(msg('Defesa do Caçador Superior: resistência a este golpe.')); return Math.floor(dn / 2); }
  return dn;
}
// Palavras de Interrupção (Bardo do Conhecimento): reação que subtrai o dado de inspiração do ataque inimigo
function palavrasInterrupcao(B, alvo, total, evs) {
  if (!alvo.heroi || alvo.cls !== 'bardo' || alvo.L < 3 || alvo.reacao <= 0 || alvo.cont.insp <= 0) return total; const dado = C5.esc('bardo', 'inspiration', alvo.L) || 6;
  if (total < alvo.ca || total - dado >= alvo.ca) return total; alvo.reacao--; alvo.cont.insp--; const v = rolar('1d' + dado, B.rng).total; evs.push(msg(`Palavras de Interrupção: −${v} no ataque!`, 'spell')); return total - v;
}

// ---------- vantagem, flanco ----------
function flanqueado(B, a, alvo) { const ox = alvo.x * 2 - a.x, oy = alvo.y * 2 - a.y; const o = unidadeEm(B, ox, oy); return !!(o && o.eq === a.eq && o !== a && !o.conds.dormindo && !o.conds.paralisado); }
const incapaz = (u) => !!(u.conds.dormindo || u.conds.paralisado || u.conds.atordoado);
function vantDesv(B, a, alvo, dist, extra = {}) {
  let vant = !!extra.vant, desv = !!extra.desv; if (incapaz(alvo)) vant = true; if (a.conds.amedrontado) desv = true; if (alvo.conds.esquivando) desv = true; if (a.conds.lento) desv = true; if (a.conds.cego) desv = true; if (alvo.conds.cego || alvo.conds.contido) vant = true; if (a.conds.contido) desv = true; if (a.conds.sap) desv = true; if (a.conds.caido) desv = true; if (alvo.conds.caido) { if (dist <= 1) vant = true; else desv = true; }
  if (alvo.bf && bfTem(alvo, 'desvContra')) desv = true; { const ct = bfLista(alvo, 'contraTags'); if (ct.length && ((a.tags || []).some((t) => ct.includes(t)) || (a.mono && ct.includes(a.mono.tp)))) desv = true; }
  if (a.bf && bfTem(a, 'vantAtq')) vant = true;   if (dist > 1 && inimigosDe(B, a).some((e) => cheb(e, a) <= 1 && !incapaz(e))) desv = true;
  if (dist <= 1 && flanqueado(B, a, alvo)) vant = true;
  if (a.mono && (a.spr === 'lobo' || (a.esp && a.esp.bando)) && aliadosDe(B, a).some((x) => cheb(x, alvo) <= 1 && x.eq === a.eq)) vant = true;
  if (a.heroi && (a.conds.vant || (a.conds.descuidado && !extra.semDescuido))) vant = true; if (alvo.heroi && alvo.conds.descuidado) vant = true; if (a.heroi && a.exaust >= 3) desv = true;
  if (a.conds.envenenado > 0) desv = true; if (alvo.conds.luzfada > 0 || alvo.conds.expostoVant) vant = true;
  if (a.heroi && a.cls === 'patrulheiro' && a.L >= 17 && alvo.conds.marcado > 0) vant = true; // Caçador Preciso
  if (a.heroi && a.estudado && a.estudado === alvo.id) vant = true; // Ataques Estudados
  if (alvo.heroi && alvo.esc && alvo.esc.tatica === 'multi' && alvo.L >= 7 && alvo.turno && alvo.turno.acertadoPor === a.id) desv = true; // Defesa contra Múltiplos Ataques
  if (alvo.heroi && alvo.cls === 'ladino' && alvo.L >= 18 && !incapaz(alvo)) vant = false; // Elusivo
  return { vant, desv };
}

// ---------- ataque do herói ----------
export function alcanceArma(u) { return u.arma && u.arma.dist ? 7 : u.arma && u.arma.alc ? 2 : 1; }
function ataqueHeroi(B, u, alvo, evs, op = {}) {
  const L = u.L, cls = u.cls, e = u.esc || {}; const n = u.ataques; let smiteUsado = false; const sorte = !!(u.raca && u.raca.sortudo);
  let cur = alvo; quebrarInvis(B, u, evs); evs.push({ t: 'atq', de: u.id, para: alvo.id, tipo: u.arma && u.arma.dist ? 'dist' : 'melee', arma: u.arma && u.arma.nome });
  const am = armaMagicaAtiva(u); // Bordão Místico / Lâmina Flamejante
  for (let i = 0; i < n && !B.fim; i++) {
    if (!cur || !cur.vivo || cur.saiu) { const prox = inimigosDe(B, u).filter((e2) => cheb(e2, u) <= alcanceArma(u) && (alcanceArma(u) === 1 || temLOS(B, u, e2))).sort((a, b) => a.hp - b.hp)[0]; if (!prox) break; cur = prox; evs.push({ t: 'atq', de: u.id, para: cur.id, tipo: 'melee' }); }
    const d = cheb(u, cur); const vexV = !!(u.vex && u.vex.id === cur.id);
    const brutal = cls === 'barbaro' && L >= 9 && u.conds.brutalPronto && u.conds.descuidado && !u.turno.brutal; // Golpe Brutal: abre mão da vantagem do Ataque Imprudente
    const { vant, desv } = vantDesv(B, u, cur, d, { vant: vexV, semDescuido: brutal }); if (vexV) u.vex = null; if (u.estudado === cur.id) u.estudado = null; if (cur.conds.expostoVant) cur.conds.expostoVant = false;
    const r = jogaD20(B, vant, desv, sorte); const bencao = u.conds.bencao ? rolar('1d4', B.rng).total : 0; const modAtq = am ? u.prof + Math.max(u.modConj, u.atrArmaMod || 0) : u.modAtq;
    let total = r + modAtq + bencao - u.letargia + bfSoma(u, 'atq'); for (const k of Object.keys(u.bf)) if (u.bf[k].ef.uso1 && u.bf[k].ef.vantAtq) removerBuff(B, u, k, evs);
    if (cur.imagens > 0 && espelhar(B, cur, total, evs)) { evs.push({ t: 'erro', id: cur.id, de: u.id, rolagem: r, total }); continue; }
    if (op.sorte && total < cur.ca && u.cont.sorte > 0 && r !== 1) { u.cont.sorte--; total = 99; evs.push(msg('Golpe de Sorte!')); }
    if (total < cur.ca && r !== 1 && cls === 'bardo' && L >= 14 && u.cont.insp > 0) { const dv = rolar('1d' + (C5.esc('bardo', 'inspiration', L) || 6), B.rng).total; if (total + dv >= cur.ca) { u.cont.insp--; total += dv; evs.push(msg(`Perícia Inigualável: +${dv}.`)); } }
    if (total < cur.ca && r !== 1 && e.epica === 'proeza' && L >= 19 && prontoTurno(u, 'proeza')) { total = 99; evs.push(msg('Bênção da Proeza em Combate: o erro vira acerto!', 'spell')); }
    const crit = (r >= u.critMin && r !== 1) || (incapaz(cur) && d <= 1 && total >= cur.ca); const acerta = r !== 1 && (crit || total >= cur.ca);
    if (!acerta) { evs.push({ t: 'erro', id: cur.id, de: u.id, rolagem: r, total }); if (cls === 'guerreiro' && L >= 13) u.estudado = cur.id; if (u.maest === 'graze') { const g = Math.max(0, u.modDano - (u.arma.mag || 0)); if (g > 0) { evs.push(msg(`Esfolar: ${g} de dano mesmo errando.`)); dano(B, cur, g, 'fis', evs, false, u); } } continue; }
    let dado = am ? am.dado : u.arma.dado; let tipoD = am ? am.tipo : (u.forma && u.forma.t) || 'fis';
    let tot = (am ? rolar(dado, B.rng, crit).total + u.modConj : rolarArmaH(B, u, dado, crit) + u.modDano); let extra = '';
    if (u.arma.extra && !am) tot += rolar(u.arma.extra.dado, B.rng, crit).total;
    if (u.arma.contra && (cur.tags || []).includes(u.arma.contra.tp)) tot += rolar(u.arma.contra.dado, B.rng, crit).total;
    if (u.arma.vicioso && crit) tot += rolar('2d6', B.rng).total;
    if (crit && u.raca && u.raca.selvagem) tot += rolar(dado, B.rng).total;
    if (r === 20 && e.epica === 'ofensa' && L >= 19) tot += (u.A && u.A[u.prim]) || 0;
    if (u.conds.furia) tot += bonusFuria(u);
    if (cls === 'barbaro' && L >= 3 && u.conds.furia && u.conds.descuidado && prontoTurno(u, 'frenesi')) { tot += rolar(`${bonusFuria(u)}d6`, B.rng, crit).total; extra = ' (Frenesi!)'; }
    if (brutal) { u.turno.brutal = true; tot += rolar(L >= 17 ? '2d10' : '1d10', B.rng, crit).total; extra = ' (Golpe Brutal!)'; }
    tot += bfSoma(u, 'dano');
    if (u.conds.favor) tot += rolar('1d4', B.rng, crit).total;
    if (cls === 'clerigo' && L >= 7 && (e.golpes || 'divino') === 'divino' && prontoTurno(u, 'golpeDiv')) tot += rolar(L >= 14 ? '2d8' : '1d8', B.rng, crit).total; // Golpe Divino
    if (cls === 'druida' && L >= 7 && e.furia === 'primal' && prontoTurno(u, 'golpePrimal')) tot += rolar(L >= 15 ? '2d8' : '1d8', B.rng, crit).total; // Golpe Primal
    if (cls === 'ladino' && !u.furtivoUsado && (u.arma.acu || u.arma.dist)) { const aliadoPerto = aliadosDe(B, u).some((x) => cheb(x, cur) <= 1 && !incapaz(x)); if ((vant && !desv) || aliadoPerto || (u.primeiro && B.surpresa)) { u.furtivoUsado = true; let nd = C5.esc('ladino', 'sneak-attack', L) || Math.ceil(L / 2); const ard = L >= 5 ? u.conds.ardiloso : null; const custo = { veneno: 1, derrubar: 1, recuar: 1, atordoar: 2, nocaute: 6, obscurecer: 3 }[ard] || 0; if (ard && nd > custo) nd -= custo; tot += rolar(`${nd}d6`, B.rng, crit).total; extra = ' (Ataque Furtivo!)'; if (ard && custo) u.ardilAplicar = { ard, alvo: cur }; } }
    if (cls === 'paladino') { if (op.smite !== undefined && !smiteUsado && (op.smite === 0 ? u.cont.smiteGratis > 0 : u.slots[op.smite - 1] > 0) && (u.bonus > 0 || op.smiteSemBonus)) { const nv = op.smite || 1; if (op.smite === 0) u.cont.smiteGratis--; else u.slots[op.smite - 1]--; if (!op.smiteSemBonus) u.bonus--; smiteUsado = true; tot += rolar(`${1 + nv + ((cur.tags || []).some((t) => t === 'morto' || t === 'infero') ? 1 : 0)}d8`, B.rng, crit).total; extra = ' (Destruição Divina!)'; evs.push({ t: 'fx', id: 'castigo', alvo: cur.id }); } if (L >= 11) tot += rolar('1d8', B.rng, crit).total; }
    if (cls === 'patrulheiro' || cur.conds.marcado > 0) { if (cur.conds.marcado > 0 && cur.marcadoPor === u.id) { const md = L >= 20 && cls === 'patrulheiro' ? '1d10' : '1d6'; const v = rolar(md, B.rng, crit).total; tot += v; if (cls === 'patrulheiro' && L >= 11 && prontoTurno(u, 'presaSup')) { const o = inimigosDe(B, u).find((x) => x !== cur && cheb(x, cur) <= 6); if (o) { evs.push(msg('Presa Superior: a marca fere outro inimigo.')); dano(B, o, v, 'força', evs, false, u); } } }
      if (cls === 'patrulheiro' && L >= 3 && (e.presa || 'colosso') === 'colosso' && cur.hp < hpMaxEf(cur) && prontoTurno(u, 'colosso')) tot += rolar('1d8', B.rng, crit).total; }
    if (cls === 'bruxo' && (e.invoc || []).includes('pacto_lamina') && !u.arma.dist) {
      if ((e.invoc || []).includes('bebedor_vida') && L >= 9) tot += rolar('1d6', B.rng, crit).total;
      if (u.conds.golpeMistico && (e.invoc || []).includes('golpe_mistico') && prontoTurno(u, 'gm')) { const nv = u.slots.length; if (u.slots[nv - 1] > 0) { u.slots[nv - 1]--; tot += rolar(`${1 + nv}d8`, B.rng, crit).total; extra = ' (Golpe Místico!)'; u.gmDerruba = cur; } } }
    evs.push(msg(`Você acerta${crit ? ' um CRÍTICO' : ''}${extra}!`, crit ? 'crit' : 'hit')); dano(B, cur, tot, tipoD, evs, crit, u);
    if (!B.fim) maestriaAcerto(B, u, cur, evs); if (!B.fim && cur.vivo) marcaRadiante(B, u, cur, evs, crit);
    if (!B.fim && cur.vivo) posAcertoClasse(B, u, cur, evs);
  }
  if (!B.fim && u.maest === 'nick' && !u.nickUsado && !(u.arma && u.arma.dist)) { const alvoN = cur && cur.vivo && !cur.saiu && cheb(u, cur) <= alcanceArma(u) ? cur : inimigosDe(B, u).filter((x) => cheb(x, u) <= alcanceArma(u)).sort((a, b) => a.hp - b.hp)[0]; if (alvoN) { u.nickUsado = true; golpeSec(B, u, alvoN, evs, 'Entalhar'); } }
  if (!B.fim && u.cls === 'patrulheiro' && u.L >= 3 && u.esc.presa === 'horda' && cur && prontoTurno(u, 'horda')) { const o = inimigosDe(B, u).find((x) => x !== cur && cheb(x, cur) <= 1 && cheb(x, u) <= alcanceArma(u)); if (o) { evs.push(msg('Destruidor de Hordas!')); const sv = u.ataques; u.ataques = 1; u.turno.hordaRec = true; ataqueHeroi(B, u, o, evs); u.ataques = sv; } }
  u.conds.vant = false; u.conds.guiado = false; u.primeiro = false;
}
function armaMagicaAtiva(u) { // buffs que trocam a arma (Bordão Místico, Lâmina Flamejante)
  for (const b of Object.values(u.bf || {})) if (b.ef && b.ef.armaMag) { const a = b.ef.armaMag; let dado = a.dado; if (a.escala) dado = u.L >= 17 ? '2d6' : u.L >= 11 ? '1d12' : u.L >= 5 ? '1d10' : '1d8'; return { dado, tipo: a.tipo || 'fis' }; }
  return null;
}
// efeitos depois de acertar com arma: Golpe Ardiloso, Golpe Atordoante, Golpe Místico (derrubar), Lançar no Inferno
function posAcertoClasse(B, u, cur, evs) {
  const L = u.L; const cdDes = 8 + u.prof + u.M.DES;
  if (u.ardilAplicar && u.ardilAplicar.alvo === cur) { const a = u.ardilAplicar.ard; u.ardilAplicar = null;
    if (a === 'veneno') { if (!salvar(B, cur, cdDes, 'CON', evs)) aplicarCond(B, u, cur, 'envenenado', 2, evs); }
    else if (a === 'derrubar') { if (!salvar(B, cur, cdDes, 'DES', evs)) aplicarCond(B, u, cur, 'caido', 1, evs); }
    else if (a === 'recuar') { u.movRest += Math.floor(u.vel / 2); u.desengajou = true; evs.push(msg('Recuar: você pode se afastar sem ataques de oportunidade.')); }
    else if (a === 'atordoar') { if (!salvar(B, cur, cdDes, 'CON', evs)) aplicarCond(B, u, cur, 'perde', 1, evs); }
    else if (a === 'nocaute') { if (!salvar(B, cur, cdDes, 'CON', evs)) { cur.conds.dormindo = true; evs.push({ t: 'cond', id: cur.id, cond: 'dormindo', on: true }); evs.push(msg(`${cur.nome} desaba inconsciente!`, 'crit')); } }
    else if (a === 'obscurecer') { if (!salvar(B, cur, cdDes, 'DES', evs)) aplicarCond(B, u, cur, 'cego', 1, evs); } }
  if (u.cls === 'monge' && !u.arma.dist) atordoante(B, u, cur, evs);
  if (u.gmDerruba === cur) { u.gmDerruba = null; if (cur.vivo) aplicarCond(B, u, cur, 'caido', 1, evs); }
  if (u.cls === 'bruxo' && L >= 14 && u.conds.infernoPronto && u.cont.inferno > 0 && cur.vivo) { u.cont.inferno--; u.conds.infernoPronto = false; evs.push(msg('Lançar no Inferno!', 'spell'));
    if (!salvar(B, cur, u.cd, 'CAR', evs, { magico: true })) { dano(B, cur, rolar('8d10', B.rng).total, 'psíquico', evs, false, u); if (cur.vivo) aplicarCond(B, u, cur, 'perde', 1, evs); } }
  if (u.cls === 'barbaro' && u.turno.brutal && !u.turno.brutalEf && cur.vivo) { u.turno.brutalEf = true; empurrar(B, u, cur, 3, evs); if (L >= 13) cur.conds.cambaleante = true; if (L >= 17) { cur.conds.desacel = true; evs.push(msg(`${cur.nome} é empurrado, desequilibrado e mancando.`)); } else evs.push(msg(`${cur.nome} é empurrado${L >= 13 ? ' e fica desequilibrado' : ''}.`)); }
}
// ---------- maestrias de arma (SRD 5.2.1) ----------
function golpeSec(B, u, alvo, evs, rot) { // ataque extra sem modificador de atributo no dano
  if (!alvo || !alvo.vivo || alvo.saiu || B.fim) return;
  evs.push({ t: 'atq', de: u.id, para: alvo.id, tipo: 'melee', arma: u.arma && u.arma.nome });
  const { vant, desv } = vantDesv(B, u, alvo, cheb(u, alvo)); const r = jogaD20(B, vant, desv); const total = r + u.modAtq - u.letargia; const crit = r >= u.critMin && r !== 1;
  if (r === 1 || (!crit && total < alvo.ca)) { evs.push({ t: 'erro', id: alvo.id, de: u.id, rolagem: r, total }); return; }
  const mag = u.arma.mag || 0; let tot = rolar(u.arma.dado, B.rng, crit).total + mag + Math.min(0, u.modDano - mag); if (u.conds.furia) tot += u.L >= 16 ? 4 : u.L >= 9 ? 3 : 2;
  evs.push(msg(`${rot}: golpe extra!`, 'hit')); dano(B, alvo, Math.max(1, tot), 'fis', evs, crit, u);
}
function empurrar(B, u, alvo, casas, evs) {
  const dx = Math.sign(alvo.x - u.x), dy = Math.sign(alvo.y - u.y); if (!dx && !dy) return; const cam = [];
  let x = alvo.x, y = alvo.y; for (let i = 0; i < casas; i++) { const nx = x + dx, ny = y + dy; if (B.g.solido(nx, ny) || (dx && dy && (B.g.solido(x + dx, y) || B.g.solido(x, y + dy))) || unidadeEm(B, nx, ny)) break; x = nx; y = ny; cam.push([x, y]); }
  if (!cam.length) return; alvo.x = x; alvo.y = y; evs.push({ t: 'mov', id: alvo.id, caminho: cam });
}
function maestriaAcerto(B, u, cur, evs) {
  const m = u.maest; if (!m || !cur) return; const nome = MAESTRIAS[m].nome;
  if (m === 'cleave' && !u.arma.dist && !u.cleaveUsado) { const o = inimigosDe(B, u).filter((e) => e !== cur && e.vivo && cheb(e, cur) <= 1 && cheb(e, u) <= alcanceArma(u)).sort((a, b) => a.hp - b.hp)[0]; if (o) { u.cleaveUsado = true; golpeSec(B, u, o, evs, nome); } return; }
  if (!cur.vivo || cur.saiu) return;
  if (m === 'sap') { cur.conds.sap = true; evs.push({ t: 'cond', id: cur.id, cond: 'sap', on: true }); evs.push(msg(`${nome}: ${cur.nome} ataca com desvantagem.`)); }
  else if (m === 'slow') { cur.conds.desacel = true; evs.push({ t: 'cond', id: cur.id, cond: 'desacel', on: true }); evs.push(msg(`${nome}: ${cur.nome} perde 10 pés de deslocamento.`)); }
  else if (m === 'vex') { u.vex = { id: cur.id, n: 2 }; evs.push({ t: 'cond', id: cur.id, cond: 'vex', on: true }); evs.push(msg(`${nome}: vantagem no próximo ataque contra ${cur.nome}.`)); }
  else if (m === 'topple') { const dc = 8 + u.modAtq - (u.arma.mag || 0); if (!salvar(B, cur, dc, 'CON', evs)) { cur.conds.caido = true; evs.push({ t: 'cond', id: cur.id, cond: 'caido', on: true }); evs.push(msg(`${nome}: ${cur.nome} cai no chão!`)); } else evs.push(msg(`${cur.nome} resiste a ${nome}.`)); }
  else if (m === 'push') { if (['enorme', 'colossal'].includes(cur.tam)) { evs.push(msg(`${cur.nome} é grande demais para ser empurrado.`)); return; } empurrar(B, u, cur, 2, evs); evs.push(msg(`${nome}: ${cur.nome} é empurrado!`)); }
}

// ---------- ataque de monstro/aliado ----------
function ataqueUnidade(B, u, a, alvo, evs, op = {}) {
  const d = cheb(u, alvo); const { vant, desv } = vantDesv(B, u, alvo, d, { desv: op.desv }); if (u.conds.sap) u.conds.sap = false; const r = jogaD20(B, vant, desv); const crit = r === 20; let total = r + a.b + (u.conds.bencao ? 2 : 0) + bfSoma(u, 'atq') - (u.conds.maldito > 0 ? rolar('1d4', B.rng).total : 0);
  evs.push({ t: 'atq', de: u.id, para: alvo.id, tipo: d > 1 ? 'dist' : 'melee', arma: a.n });
  if (alvo.imagens > 0 && espelhar(B, alvo, total, evs)) { evs.push({ t: 'erro', id: alvo.id, de: u.id, rolagem: r, total, nome: a.n }); return; }
  if (!crit && alvo.heroi) total = palavrasInterrupcao(B, alvo, total, evs);
  if (u.inspDado && r !== 1 && total < alvo.ca) { const v = rolar('1d' + u.inspDado, B.rng).total; u.inspDado = 0; total += v; evs.push(msg(`${u.nome} usa a Inspiração de Bardo (+${v}).`)); }
  if (r !== 1 && (crit || total >= alvo.ca)) {
    let dn = Math.round(rolar(a.d, B.rng, crit).total * (u.dm || 1)); if (u.conds.irritado) dn += 2; dn += bfSoma(u, 'dano'); if (u.conds.enfraquecido > 0) dn = Math.floor(dn / 2);
    if (alvo.heroi) { dn = reacaoDefesa(B, alvo, u, dn, a.t || 'fis', evs); if (alvo.turno) alvo.turno.acertadoPor = u.id; }
    dano(B, alvo, dn, a.t || 'fis', evs, crit, u);
    if (alvo.heroi && alvo.vivo && !B.fim && alvo.cls === 'barbaro' && alvo.L >= 10 && alvo.reacao > 0 && d <= 1 && u.vivo && alvo.arma && !alvo.arma.dist) { alvo.reacao--; evs.push(msg('Retaliação!', 'hit')); const sv = alvo.ataques; alvo.ataques = 1; ataqueHeroi(B, alvo, u, evs); alvo.ataques = sv; } evs.push(msg(`${u.nome} acerta com ${a.n}${crit ? ' (CRÍTICO)' : ''}.`, u.eq === 'm' ? 'hurt' : 'hit'));
    if (alvo.bf && d <= 1 && u.vivo) { const rf = Object.values(alvo.bf).find((b) => b.ef.refl); if (rf) { evs.push(msg('O escudo flamejante queima o atacante!')); dano(B, u, rolar(rf.ef.refl, B.rng).total, rf.ef.reflT || 'fogo', evs, false, alvo); } }
    if (alvo.vivo && alvo.heroi && !B.fim) { const esp = u.esp || {};
      if (esp.veneno && !imuneClasse(alvo, 'envenenado') && !bfLista(alvo, 'imuCond').includes('envenenado')) { const rs = d20(B.rng) + alvo.M.CON + (alvo.raca && alvo.raca.resVeneno ? 2 : 0); const dv = rolar(esp.veneno.d, B.rng).total; dano(B, alvo, rs >= esp.veneno.dc ? Math.floor(dv / 2) : dv, 'veneno', evs, false, u); }
      if (!B.fim && esp.envenena && !imuneClasse(alvo, 'envenenado') && !bfLista(alvo, 'imuCond').includes('envenenado')) { const rs = d20(B.rng) + alvo.M.CON; if (rs < esp.envenena.dc) { alvo.letargia = Math.min(5, alvo.letargia + 1); evs.push(msg('O veneno turva sua mira (−1 em ataques).')); } }
      if (!B.fim && esp.derruba && !alvo.derrubado) { const rs = d20(B.rng) + Math.max(alvo.M.FOR, alvo.M.DES); if (rs < esp.derruba.dc) { alvo.derrubado = true; evs.push(msg('Você é derrubado! Levantar custa metade do movimento.')); } }
      if (!B.fim && esp.agarra && !alvo.preso) { const rs = d20(B.rng) + Math.max(alvo.M.FOR, alvo.M.DES); if (rs < esp.agarra.dc) { alvo.preso = esp.agarra.dc; evs.push(msg('Você está agarrado! Escape para poder se mover.')); } }
      if (!B.fim && esp.paralisa) { const rs = d20(B.rng) + alvo.M.CON; if (rs < esp.paralisa.dc) { alvo.perdeTurno = true; evs.push(msg('Você fica paralisado!')); } }
      if (!B.fim && esp.drena && a.t === 'necrótico') { const red = Math.floor(dn / 3); alvo.hpMaxMod = Math.min(alvo.hpMax - 1, (alvo.hpMaxMod || 0) + red); if (alvo.hp > hpMaxEf(alvo)) alvo.hp = hpMaxEf(alvo); if (red) evs.push(msg(`Seu PV máximo cai ${red} neste combate.`)); } }
  } else evs.push({ t: 'erro', id: alvo.id, de: u.id, rolagem: r, total, nome: a.n });
}

// ---------- movimento ----------
function provocar(B, u, de, para, evs) {
  if (u.desengajou || u.conds.dormindo) return; for (const e of inimigosDe(B, u)) { if (B.fim || !u.vivo) return; if (e.reacao <= 0 || incapaz(e) || e.conds.perde || e.conds.amedrontado || e.conds.pacificado) continue; if (cheb(e, de) > 1 || cheb(e, para) <= 1) continue; if (e.heroi) { if (!e.arma || e.arma.dist) continue; e.reacao--; evs.push(msg('Ataque de oportunidade!')); const sv = e.ataques; e.ataques = 1; ataqueHeroi(B, e, u, evs); e.ataques = sv; continue; } const a = e.atq.find((x) => x.alc === 1); if (!a) continue; e.reacao--; evs.push(msg(`${e.nome}: ataque de oportunidade!`)); ataqueUnidade(B, e, a, u, evs, { desv: !!(u.heroi && u.esc && u.esc.tatica === 'fuga' && u.L >= 7) }); }
}
export function mover(B, u, x, y, evs = []) {
  if (B.fim || !u.vivo) return evs; const R = alcance(B, u, u.movRest); const cam = caminhoAte(R, u, x, y); if (!cam || !cam.length || unidadeEm(B, x, y)) return evs;
  const passos = []; let atual = [u.x, u.y];
  for (const [nx, ny] of cam) { provocar(B, u, { x: atual[0], y: atual[1] }, { x: nx, y: ny }, evs); if (!u.vivo || B.fim) break; if (u.conds.paralisado) break; u.x = nx; u.y = ny; u.movRest--; passos.push([nx, ny]); atual = [nx, ny]; }
  if (passos.length) evs.splice(evs.length, 0, { t: 'mov', id: u.id, caminho: passos });
  return evs;
}
// movimento que a UI pede: reordena eventos (mov antes dos ataques de oportunidade para animar na ordem certa)
export function moverHeroi(B, x, y) { const u = B.h, evs = []; if (ativo(B) !== u) return evs; const R = alcance(B, u, u.movRest); const cam = caminhoAte(R, u, x, y); if (!cam) return evs; const passos = []; let atual = { x: u.x, y: u.y };
  for (const [nx, ny] of cam) { const ant = []; provocar(B, u, atual, { x: nx, y: ny }, ant); if (passos.length === 0 || true) { /* animação simples: mov parcial antes do evento */ } if (!u.vivo) { evs.push(...ant); break; } u.x = nx; u.y = ny; u.movRest--; evs.push({ t: 'mov', id: u.id, caminho: [[nx, ny]] }); evs.push(...ant); passos.push([nx, ny]); atual = { x: nx, y: ny }; if (B.fim) break; }
  return evs; }

// ---------- áreas ----------
export const GEO = {
  raio_fogo: { f: 'ponto', alc: 8 }, raio_gelo: { f: 'ponto', alc: 8 }, chama_sagrada: { f: 'ponto', alc: 8 }, misseis: { f: 'ponto', alc: 8 }, maos_flam: { f: 'cone', len: 3 }, sono: { f: 'circulo', alc: 6, raio: 2 },
  raio_ardente: { f: 'ponto', alc: 8 }, flecha_acida: { f: 'ponto', alc: 8 }, bola_fogo: { f: 'circulo', alc: 8, raio: 2 }, relampago: { f: 'linha', len: 8 }, tempestade_glacial: { f: 'circulo', alc: 8, raio: 2 },
  malogro: { f: 'ponto', alc: 7 }, cone_frio: { f: 'cone', len: 5 }, nevoa_mortal: { f: 'circulo', alc: 8, raio: 2 }, corrente: { f: 'cadeia', alc: 8, saltos: 3 }, desintegrar: { f: 'ponto', alc: 8 }, dedo_morte: { f: 'ponto', alc: 7 },
  explosao_solar: { f: 'circulo', alc: 8, raio: 3 }, chuva_meteoros: { f: 'circulo', alc: 9, raio: 3 }, palavra_matar: { f: 'ponto', alc: 7 },
  curar: { f: 'aliado', alc: 1 }, palavra_cur: { f: 'aliado', alc: 5 }, raio_guia: { f: 'ponto', alc: 8 }, bencao: { f: 'aliados', alc: 5, max: 3 }, infligir: { f: 'ponto', alc: 1 }, favor: { f: 'self' }, arma_esp: { f: 'self' }, guardioes: { f: 'self' },
  coluna_chamas: { f: 'circulo', alc: 8, raio: 1 }, cura_massa: { f: 'aliados', alc: 6, max: 6 }, cura_completa: { f: 'aliado', alc: 1 }, raio_solar: { f: 'linha', len: 8 }, tempestade_fogo: { f: 'circulo', alc: 9, raio: 3 }, cura_total: { f: 'aliados', alc: 8, max: 8 },
  encantar: { f: 'ponto', alc: 6 }, acalmar: { f: 'circulo', alc: 6, raio: 2 }, medo: { f: 'cone', len: 4 }, dominar: { f: 'ponto', alc: 6 },
};
export const geoDe = (id) => GEO[id] || (MAGIAS[id] && MAGIAS[id].geo) || { f: 'ponto', alc: 8 };
function tilesCirculo(B, cx, cy, R) { const out = []; for (let y = Math.floor(cy - R - 1); y <= Math.ceil(cy + R + 1); y++) for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) if (!B.g.solido(x, y) && eucl2(x, y, cx, cy) <= (R + 0.5) ** 2) out.push([x, y]); return out; }
function tilesCone(B, u, tx, ty, len) { const vx = tx - u.x, vy = ty - u.y, vl = Math.hypot(vx, vy) || 1; const out = []; for (let y = u.y - len; y <= u.y + len; y++) for (let x = u.x - len; x <= u.x + len; x++) { if (x === u.x && y === u.y) continue; if (B.g.solido(x, y)) continue; const dx = x - u.x, dy = y - u.y, dl = Math.hypot(dx, dy); if (dl > len + 0.35) continue; if ((dx * vx + dy * vy) / (dl * vl) < 0.7) continue; if (!temLOS(B, u, { x, y })) continue; out.push([x, y]); } return out; }
function tilesMuro(B, u, tx, ty, len) { const vx = tx - u.x, vy = ty - u.y, vl = Math.hypot(vx, vy) || 1; const px = -vy / vl, py = vx / vl; const out = [], vistos = new Set(); for (let t = -(len - 1) / 2; t <= (len - 1) / 2 + 0.01; t += 0.5) { const x = Math.round(tx + px * t), y = Math.round(ty + py * t); const k = K(x, y); if (vistos.has(k) || B.g.solido(x, y)) continue; vistos.add(k); out.push([x, y]); } return out; }
function tilesLinha(B, u, tx, ty, len) { const vx = tx - u.x, vy = ty - u.y, vl = Math.hypot(vx, vy) || 1; const fx = Math.round(u.x + (vx / vl) * len), fy = Math.round(u.y + (vy / vl) * len); const t = linhaTiles(u.x, u.y, fx, fy); const out = []; for (let i = 1; i < t.length; i++) { if (B.g.solido(t[i][0], t[i][1])) break; out.push(t[i]); } return out; }
// área afetada por uma magia mirada em (tx,ty): tiles e unidades
export function areaMagia(B, u, id, tx, ty) {
  const g = geoDe(id); let tiles = [], unid = [];
  if (g.f === 'circulo') { tiles = tilesCirculo(B, tx, ty, g.raio); }
  else if (g.f === 'cone') tiles = tilesCone(B, u, tx, ty, g.len);
  else if (g.f === 'linha') tiles = tilesLinha(B, u, tx, ty, g.len);
  else if (g.f === 'ponto' || g.f === 'aliado') tiles = [[tx, ty]];
  else if (g.f === 'cadeia') { const alvo = unidadeEm(B, tx, ty); tiles = [[tx, ty]]; if (alvo) { const vis = new Set([alvo.id]); let cur = alvo; for (let i = 0; i < g.saltos; i++) { const prox = inimigosDe(B, u).filter((e) => !vis.has(e.id) && cheb(e, cur) <= 4).sort((a, b) => cheb(a, cur) - cheb(b, cur))[0]; if (!prox) break; vis.add(prox.id); tiles.push([prox.x, prox.y]); cur = prox; } } }
  else if (g.f === 'livre' || g.f === 'morto') tiles = [[tx, ty]];
  else if (g.f === 'muro') tiles = tilesMuro(B, u, tx, ty, g.len);
  else if (g.f === 'aliados' || g.f === 'self') tiles = [];
  const set = new Set(tiles.map(([x, y]) => K(x, y))); unid = B.un.filter((x) => emCena(x) && set.has(K(x.x, x.y)) && x !== u);
  if (g.f === 'aliados') unid = [u, ...aliadosDe(B, u)].filter((x) => cheb(x, u) <= g.alc).sort((a, b) => a.hp / hpMaxEf(a) - b.hp / hpMaxEf(b)).slice(0, g.max);
  if (g.f === 'self') unid = [u];
  return { tiles, unidades: unid, geo: g };
}
export function mirasValidas(B, u, id) { // tiles onde se pode mirar a magia
  const g0 = geoDe(id); const g = g0.alc && ((u.metaProx === 'distante') || (id === 'm_eldritch_blast' && u.esc && (u.esc.invoc || []).includes('lanca_mistica'))) ? { ...g0, alc: g0.alc * 2 } : g0; const out = []; if (g.f === 'self' || g.f === 'aliados') return [{ x: u.x, y: u.y }];
  if (g.f === 'livre' || g.f === 'muro') { const A = g.alc || 6; for (let y = u.y - A; y <= u.y + A; y++) for (let x = u.x - A; x <= u.x + A; x++) { if (B.g.solido(x, y) || (g.f === 'livre' && unidadeEm(B, x, y))) continue; if (!(x === u.x && y === u.y) && g.los !== false && !temLOS(B, u, { x, y })) continue; if (x === u.x && y === u.y) continue; out.push({ x, y }); } return out; }
  if (g.f === 'morto') { for (const d of B.un) if (!d.vivo && d.eq === 'j' && !d.heroi && !d.invocado && cheb(d, u) <= (g.alc || 1) && !unidadeEm(B, d.x, d.y)) out.push({ x: d.x, y: d.y }); return out; }
  for (let y = u.y - (g.alc || g.len || 8); y <= u.y + (g.alc || g.len || 8); y++) for (let x = u.x - (g.alc || g.len || 8); x <= u.x + (g.alc || g.len || 8); x++) {
    if (B.g.solido(x, y)) continue; const d = Math.max(Math.abs(x - u.x), Math.abs(y - u.y)); if (g.f === 'cone' || g.f === 'linha') { if (d === 0 || d > (g.len || 8)) continue; out.push({ x, y }); continue; }
    if (d > (g.alc || 8)) continue; if (g.f === 'circulo') { if (temLOS(B, u, { x, y }) || d <= 1) out.push({ x, y }); continue; }
    const o = unidadeEm(B, x, y); if (!o) continue; if (g.f === 'aliado') { if (o.eq === u.eq) out.push({ x, y }); continue; }
    if (o.eq !== u.eq && temLOS(B, u, o)) out.push({ x, y });
  } return out;
}

// ---------- magias do herói ----------
export function magiasDoHeroi(B) {
  const H = B.h, out = [], maxNv = H.slots.length; const pr = H.prontas; const c = H.cont || {};
  for (const [id, m] of Object.entries(MAGIAS)) {
    if (m.util) continue; if (pr ? !pr.has(id) : !m.cls.includes(H.cls)) continue;
    if (m.nv === 0) { out.push({ id, ...m, circulos: [0], geo: geoDe(id) }); continue; }
    const circulos = []; for (let n = m.nv; n <= maxNv; n++) if (H.slots[n - 1] > 0) circulos.push(n);
    if (H.cls === 'bruxo' && m.nv >= 6) { if (c['arc' + m.nv] > 0) circulos.push(m.nv); out.push({ id, ...m, circulos, conhecida: true, geo: geoDe(id) }); continue; }
    if (!circulos.length && ((H.cls === 'patrulheiro' && /Hunter's Mark/.test(m.en || '') && c.marca > 0) || (H.cls === 'mago' && H.L >= 18 && (H.esc.maestriaMagia || []).includes(id)) || (H.gratisProx && m.nv <= H.gratisProx))) circulos.push(m.nv);
    if (m.nv <= Math.max(maxNv, H.gratisProx || 0)) out.push({ id, ...m, circulos, conhecida: true, geo: geoDe(id) });
  }
  return out;
}
function dadosEscalados(m, nv, L) {
  let expr = m.dado; if (m.nv === 0) { const k = 1 + (L >= 5) + (L >= 11) + (L >= 17); return expr.replace(/^(\d+)d/, (a, n) => `${parseInt(n) * k}d`); }
  if (m.up && nv > m.nv) { const [n, f] = m.up.split('d'); expr += `+${parseInt(n) * (nv - m.nv)}d${f}`; } return expr;
}
const ehRacionalAlvo = (u) => u.racional || (u.tags || []).includes('humanoide');
function salvar(B, alvo, dc, atr, evs, op = {}) { // retorna true se passou
  let vant = false, desv = !!op.desv; if (alvo.conds.cambaleante) { desv = true; alvo.conds.cambaleante = false; }
  if (alvo.heroi) { vant = !!((op.magico && alvo.raca && alvo.raca.vantMagia) || (op.medo && alvo.raca && alvo.raca.vantMedo) || (op.enc && alvo.raca && alvo.raca.vantEnc)); if (atr === 'DES' && alvo.cls === 'barbaro' && alvo.L >= 2 && !incapaz(alvo)) vant = true; } // Sentido de Perigo
  else if (op.magico && alvo.esp && alvo.esp.resMag) vant = true;
  if (bfTem(alvo, 'vantSalv')) vant = true;
  let r = d20(B.rng); if (vant && !desv) r = Math.max(r, d20(B.rng)); else if (desv && !vant) r = Math.min(r, d20(B.rng));
  r += (alvo.heroi ? (alvo.M ? alvo.M[atr] : 0) + ((alvo.salv || []).includes(atr) ? alvo.prof : 0) : saveDe(alvo, atr)) + (alvo.conds.bencao ? 2 : 0) + bfSoma(alvo, 'salv') + auraProtecao(B, alvo);
  if (alvo.bf && alvo.bf.resis) { r += rolar('1d4', B.rng).total; removerBuff(B, alvo, 'resis', evs, true); }
  if (alvo.conds.maldito > 0) r -= rolar('1d4', B.rng).total;
  let ok = r >= dc; if (!ok && alvo.heroi) ok = resgateSalv(B, alvo, r, dc, atr, evs);
  if (!ok && !alvo.heroi && alvo.esp && alvo.esp.resLend > 0) { alvo.esp.resLend--; ok = true; evs.push(msg(`${alvo.nome} usa Resistência Lendária!`, 'spell')); }
  return ok;
}
// ---------- magias de apoio: aplicar/remover efeitos, concentração, espelhos ----------
const ROTULO_COND = { paralisado: 'paralisado', cego: 'cego', contido: 'preso', atordoado: 'atordoado', lento: 'lento', maldito: 'amaldiçoado', enfraquecido: 'enfraquecido', confuso: 'confuso', perde: 'sem ação', silenciado: 'silenciado', banido: 'banido', caido: 'caído', pacificado: 'pacificado', amedrontado: 'apavorado' };
const COND_BOOL = ['lento', 'caido', 'sap', 'desacel'];
function aplicarBuff(B, u, a, sp, nv, evs) {
  const k = sp.buff; const ef = { ...(sp.ef || {}) }; a.bf = a.bf || {};
  if (a.bf[k]) removerBuff(B, a, k, evs, true);
  if (ef.smite) { const m = String(ef.smite).match(/^(\d+)d(\d+)$/); if (m) ef.smite = `${+m[1] + Math.max(0, nv - sp.nv)}d${m[2]}`; }
  if (ef.imagens) a.imagens = ef.imagens;
  a.bf[k] = { ef, de: u.id, nv, sp: sp.id, nome: sp.nome }; a.conds[k] = true;
  if (ef.ca) a.ca += ef.ca;
  if (ef.tmpHp) a.tmpHp = Math.max(a.tmpHp || 0, ef.tmpHp);
  if (ef.acoes && a.heroi) a.acoes += ef.acoes;
  if (u.conc && sp.conc) u.conc.itens.push({ a, k, tipo: 'bf' });
  evs.push({ t: 'cond', id: a.id, cond: k, on: true, txt: sp.nome });
}
function removerBuff(B, a, k, evs, silencio) {
  const b = a.bf && a.bf[k]; if (!b) return; if (b.ef.ca) a.ca -= b.ef.ca; if (b.ef.imagens) a.imagens = 0; if (b.ef.tmpHp) a.tmpHp = 0;
  delete a.bf[k]; a.conds[k] = false; if (!silencio && evs) evs.push({ t: 'cond', id: a.id, cond: k, on: false });
}
function quebrarInvis(B, u, evs) { for (const k of Object.keys(u.bf || {})) if (u.bf[k].ef.quebra) { removerBuff(B, u, k, evs); evs.push(msg('Você reaparece ao atacar.')); } }
function marcaRadiante(B, u, cur, evs, crit) { const b = u.bf && u.bf.marca_radiante; if (!b) return; removerBuff(B, u, 'marca_radiante', evs); evs.push(msg('Marca radiante explode!', 'spell')); evs.push({ t: 'fx', id: 'radiante', alvo: cur.id }); dano(B, cur, rolar(b.ef.smite, B.rng, crit).total, 'radiante', evs, !!crit, u); }
function fimConc(B, u, evs) {
  const c = u.conc; if (!c) return; u.conc = null;
  for (const it of c.itens) {
    if (it.tipo === 'bf') removerBuff(B, it.a, it.k, evs);
    else if (it.tipo === 'cond') { if (it.a.conds[it.k]) { it.a.conds[it.k] = COND_BOOL.includes(it.k) ? false : 0; evs.push({ t: 'cond', id: it.a.id, cond: it.k, on: false }); } }
    else if (it.tipo === 'invoc') { if (it.a.vivo && !it.a.saiu) { it.a.saiu = true; evs.push({ t: 'sai', id: it.a.id, como: 'dissipou' }); } }
  }
}
function espelhar(B, alvo, total, evs) { // Imagem Espelhada: o ataque pode atingir uma ilusão em vez do alvo
  const lim = alvo.imagens >= 3 ? 6 : alvo.imagens === 2 ? 8 : 11; if (d20(B.rng) < lim) return false;
  evs.push(msg(`O ataque acerta uma imagem de ${alvo.nome}!`)); if (total >= 10 + (alvo.M ? alvo.M.DES : 0)) { alvo.imagens--; evs.push(msg('Uma imagem se desfaz.')); if (alvo.imagens <= 0) removerBuff(B, alvo, 'imagens', evs); } return true;
}
function contramagia(B, u, sp, evs) { // Contramágica preparada: anula a magia inimiga (reação)
  const H = B.h; if (!bfTem(H, 'contra') || H.reacao <= 0) return false; const k = Object.keys(H.bf).find((q) => H.bf[q].ef.contra); const nvC = H.bf[k].nv; removerBuff(B, H, k, evs); H.reacao--;
  const nvI = Math.max(1, Math.ceil((u.cr || 1) / 2)); if (nvC >= nvI || d20(B.rng) + H.modConj >= 10 + nvI) { evs.push(msg(`Contramágica! A magia de ${u.nome} se desfaz.`, 'spell')); evs.push({ t: 'fx', id: 'forca', alvo: u.id }); return true; }
  evs.push(msg('A contramágica falha...')); return false;
}
function aplicarCond(B, u, a, cond, dur, evs, sp) {
  if (bfLista(a, 'imuCond').includes(cond) || imuneClasse(a, cond)) { evs.push(msg(`${a.nome} é imune a isso.`)); return false; }
  if (a.chefe && ['paralisado', 'atordoado', 'banido', 'pacificado', 'perde', 'confuso'].includes(cond)) cond = 'lento';
  if (COND_BOOL.includes(cond)) a.conds[cond] = true; else a.conds[cond] = (dur || 3) + 1;
  evs.push({ t: 'cond', id: a.id, cond, on: true }); evs.push(msg(`${a.nome} fica ${ROTULO_COND[cond] || cond}!`));
  if (u.conc && sp && sp.conc) u.conc.itens.push({ a, k: cond, tipo: 'cond' }); return true;
}
function aplicarProntos(B, h, evs) { // magias de apoio lançadas antes da luta (Grimório) entram em vigor
  const pr = B.s && B.s.prontos; if (!pr) return; const j = B.un.filter((x) => x.eq === 'j');
  for (const b of pr.buffs || []) { const sp = MAGIAS[b.id]; if (!sp) continue; const g = sp.geo || {}; const alvos = g.f === 'aliados' ? j : [h];
    for (const a of alvos) { if (sp.ef) aplicarBuff(B, h, a, { ...sp, conc: 0 }, b.nv || sp.nv, evs); else { a.conds[sp.buff] = true; if (sp.ca) a.ca += sp.ca; if (sp.buff === 'armadura_mago') a.ca = Math.max(a.ca, 13 + ((a.M && a.M.DES) || 0)); if (sp.pv) { a.hpMax += sp.pv; a.hp += sp.pv; } } } }
  if (pr.ward) { h.bf.contingencia = { ef: { ward: 1, wardF: pr.ward.f || 0.3 }, de: h.id, nv: 0, sp: 'pronto', nome: 'Salvaguarda' }; h.conds.contingencia = true; }
  if (pr.alarme) h.ini += 5; if (pr.social) B.socialBonus = pr.social;
  B.s.prontos = {};
}
function validarMagia(B, u, sp, tx, ty) {
  if (sp.tipo === 'tele' && (B.g.solido(tx, ty) || unidadeEm(B, tx, ty))) return 'Destino bloqueado.';
  if (sp.tipo === 'revive') { if (!B.un.some((x) => !x.vivo && x.eq === 'j' && !x.heroi && !x.invocado && x.x === tx && x.y === ty)) return 'Nenhum aliado caído nesse lugar.'; if (unidadeEm(B, tx, ty)) return 'Há alguém nesse lugar.'; }
  if (sp.tipo === 'muro' && B.g.solido(tx, ty)) return 'Local inválido para o muro.';
  return null;
}
export function conjurar(B, u, id, nv, tx, ty, evs = [], opC = {}) {
  const sp = MAGIAS[id]; nv = nv || sp.nv; const geo = geoDe(id); if (B.fim) return evs;
  if (sp.util) { evs.push(msg('Essa magia só serve fora de combate (use o Grimório).')); return evs; }
  const inval = validarMagia(B, u, sp, tx, ty); if (inval) { evs.push(msg(inval)); return evs; }
  if (u.heroi && u.conds.furia) { evs.push(msg('Em Fúria você não consegue conjurar.')); return evs; }
  if (u.heroi && u.forma && u.L < 18) { evs.push(msg('Em Forma Selvagem você não conjura (até Magias Bestiais, nível 18).')); return evs; }
  const gratis = !!(u.desejoLivre && sp.nv > 0 && sp.nv <= 8 && sp.tipo !== 'desejo');
  if (sp.nv > 0 && !opC.semCusto) { const g2 = u.heroi ? magiaGratis(u, id, sp, nv) : null;
    if (gratis) { u.desejoLivre = false; evs.push(msg('O Desejo paga o espaço de magia!', 'spell')); }
    else if (g2) { if (g2.nv) nv = g2.nv; evs.push(msg(g2.txt, 'spell')); }
    else { if (!(u.slots[nv - 1] > 0)) { evs.push(msg('Sem espaços de magia desse círculo!')); return evs; } u.slots[nv - 1]--; } }
  const meta = u.heroi && !opC.gemea ? u.metaUsar : null; if (!opC.gemea) u.metaUsar = null; const sobre = u.heroi && u.conds.sobrecarga && sp.nv >= 1 && sp.nv <= 5 && ['atq', 'salva', 'auto'].includes(sp.tipo); if (sobre) { u.conds.sobrecarga = false; u.cont.sobrecarga = Math.max(0, (u.cont.sobrecarga || 0) - 1); evs.push(msg('Sobrecarga: dano máximo!', 'crit')); }
  const rolarD = (expr, crit) => (sobre ? maxDados(expr) * (crit ? 2 : 1) : meta === 'potencializada' ? Math.max(rolar(expr, B.rng, crit).total, rolar(expr, B.rng, crit).total) : rolar(expr, B.rng, crit).total);
  const cdU = u.cd + (u.conds.inata > 0 ? 1 : 0); const bonusTr = sp.nv === 0 && u.heroi ? bonusTruque(u, id) : 0; const bonusEl = u.heroi && u.cls === 'feiticeiro' && u.L >= 6 && sp.dano && u.esc.elemento === sp.dano ? u.M.CAR : 0;
  const poupaAliado = (a) => u.heroi && a.eq === u.eq && a !== u ? ((u.cls === 'mago' && u.L >= 6) || meta === 'cuidadosa') : false;
  if (sp.conc && u.heroi) { fimConc(B, u, evs); u.conc = { id, nome: sp.nome, itens: [] }; }
  if (['atq', 'salva', 'auto', 'ctrl', 'sono'].includes(sp.tipo)) quebrarInvis(B, u, evs);
  const area = areaMagia(B, u, id, tx, ty); const bonusAv = u.cls === 'mago' && u.L >= 10 && ['salva', 'atq', 'auto'].includes(sp.tipo) && sp.nv > 0 ? u.M.INT : 0;
  evs.push(msg(`Você conjura ${sp.nome}${sp.nv > 0 ? ` (${nv}º círculo)` : ''}!`, 'spell')); evs.push({ t: 'aoe', de: u.id, forma: geo.f, tiles: area.tiles, dano: sp.dano || (sp.tipo === 'cura' ? 'cura' : 'arcano'), alvo: [tx, ty], tx, ty, mg: id, tp: sp.tipo, uni: area.unidades.map((x) => x.id), nv });
  const inim = area.unidades.filter((x) => x.eq !== u.eq), todos = area.unidades;
  if (sp.tipo === 'atq') { const alvo = unidadeEm(B, tx, ty); if (!alvo) return evs; const eb = id === 'm_eldritch_blast'; const raios = eb ? 1 + (u.L >= 5) + (u.L >= 11) + (u.L >= 17) : sp.raios ? sp.raios + (nv - sp.nv) : 1; evs.push({ t: 'atq', de: u.id, para: alvo.id, tipo: 'magia', dano: sp.dano }); let buscou = false;
    for (let i = 0; i < raios && !B.fim && alvo.vivo; i++) { const { vant, desv } = vantDesv(B, u, alvo, cheb(u, alvo), { vant: u.conds.vant || u.conds.inata > 0 }); let r = jogaD20(B, vant, desv || u.exaust >= 3); let tot = r + u.atqMagia + (u.conds.bencao ? rolar('1d4', B.rng).total : 0) - u.letargia;
      if (meta === 'buscadora' && !buscou && r !== 20 && tot < alvo.ca) { buscou = true; r = jogaD20(B, vant, desv); tot = r + u.atqMagia - u.letargia; evs.push(msg('Magia Buscadora: nova jogada.')); } const crit = r === 20;
      if (alvo.imagens > 0 && espelhar(B, alvo, tot, evs)) { evs.push({ t: 'erro', id: alvo.id, de: u.id, rolagem: r, total: tot }); continue; }
      if (r !== 1 && (crit || tot >= alvo.ca)) { const d = rolarD(eb ? sp.dado : dadosEscalados(sp, nv, u.L), crit) + bonusAv + bonusTr + bonusEl; dano(B, alvo, d, sp.dano, evs, crit, u); if (eb && alvo.vivo && u.esc && (u.esc.invoc || []).includes('repulsora')) empurrar(B, u, alvo, 2, evs); }
      else { evs.push({ t: 'erro', id: alvo.id, de: u.id, rolagem: r, total: tot }); if (sp.nv === 0 && u.cls === 'mago' && u.L >= 3 && r !== 1) dano(B, alvo, Math.floor(rolar(dadosEscalados(sp, nv, u.L), B.rng).total / 2), sp.dano, evs, false, u); } }
    if (sp.efeito === 'lento' && alvo.vivo) { alvo.conds.lento = true; evs.push({ t: 'cond', id: alvo.id, cond: 'lento', on: true }); } u.conds.vant = sp.efeito === 'guiado'; }
  else if (sp.tipo === 'salva') { const prim = unidadeEm(B, tx, ty); const lista = geo.f === 'ponto' ? (prim ? [prim] : []) : (geo.f === 'cadeia' ? area.tiles.map(([x, y]) => unidadeEm(B, x, y)).filter(Boolean) : inim);
    const alvos = geo.f === 'circulo' || geo.f === 'cone' || geo.f === 'linha' ? todos : lista; const rol = rolarD(dadosEscalados(sp, nv, u.L)) + bonusAv + bonusTr + bonusEl; let elev = meta === 'elevada';
    for (const a of alvos) { if (!a.vivo) continue; if (poupaAliado(a)) { evs.push(msg(`${a.nome} é poupado pela magia.`)); continue; } const passou = salvar(B, a, cdU, sp.atr, evs, { desv: elev && a.eq !== u.eq }); if (elev && a.eq !== u.eq) elev = false;
      if (!passou) { dano(B, a, rol, sp.dano, evs, false, u); if (sp.cond && a.vivo) aplicarCond(B, u, a, sp.cond, sp.condDur || 1, evs, sp); } else if (sp.metade || (sp.nv === 0 && u.cls === 'mago' && u.L >= 3)) dano(B, a, Math.floor(rol / 2), sp.dano, evs, false, u); else evs.push(msg(`${a.nome} resiste à magia!`)); if (B.fim) break; } }
  else if (sp.tipo === 'auto') { const alvo = unidadeEm(B, tx, ty); if (!alvo) return evs; const n = sp.dardos + (nv - sp.nv); let tot = 0; for (let i = 0; i < n; i++) tot += rolarD(sp.dado); dano(B, alvo, tot + bonusAv + bonusEl, sp.dano, evs, false, u); }
  else if (sp.tipo === 'cura') { const sup = u.heroi && u.cls === 'clerigo' && u.L >= 17; const mult = (txt) => (txt.includes('d') ? (sup ? maxDados(dadosEscalados(sp, nv, u.L)) : rolar(dadosEscalados(sp, nv, u.L), B.rng).total) + u.modConj : parseInt(txt)); const bonusCl = u.cls === 'clerigo' && u.L >= 3 ? 2 + nv : 0;
    const alvos = geo.f === 'aliados' ? area.unidades : [unidadeEm(B, tx, ty) || u]; for (const a of alvos) cura(B, a, sp.fixo ? rolar(sp.dado, B.rng).total : Math.max(1, mult(sp.dado) + bonusCl), evs);
    if (u.heroi && u.cls === 'clerigo' && u.L >= 6 && alvos.some((a) => a !== u) && sp.nv > 0) { cura(B, u, 2 + nv, evs); evs.push(msg('Curandeiro Abençoado.', 'heal')); } }
  else if (sp.tipo === 'sono') { let pool = rolar(dadosEscalados(sp, nv, u.L), B.rng).total; const alvos = area.unidades.filter((x) => !x.chefe && x.eq !== u.eq).sort((a, b) => a.hp - b.hp); let dormiu = 0; const cd = sp.cond || 'dormindo';
    for (const a of alvos) { if (a.hp <= pool) { pool -= a.hp; if (cd === 'dormindo') { a.conds.dormindo = true; evs.push({ t: 'cond', id: a.id, cond: 'dormindo', on: true }); evs.push(msg(`${a.nome} adormece!`)); dormiu++; } else if (aplicarCond(B, u, a, cd, 1, evs, sp)) dormiu++; } } if (!dormiu) evs.push(msg('Ninguém é afetado.')); }
  else if (sp.tipo === 'buff') { const alvosB = geo.f === 'aliados' ? area.unidades : geo.f === 'aliado' ? [unidadeEm(B, tx, ty) || u] : [u];
    if (sp.ef) { for (const a of alvosB) aplicarBuff(B, u, a, sp, nv, evs); evs.push(msg(`${sp.nome} em efeito${sp.conc ? ' (concentração)' : ''}.`, 'spell')); }
    else { const k = sp.buff;
      for (const a of alvosB) { const ja = a.conds[k]; a.conds[k] = true; evs.push({ t: 'cond', id: a.id, cond: k, on: true }); if (ja) continue;
        if (sp.ca) a.ca += sp.ca; if (k === 'armadura_mago') a.ca = Math.max(a.ca, 13 + ((a.M && a.M.DES) || 0)); if (sp.pv) { a.hpMax += sp.pv; a.hp += sp.pv; } }
      evs.push(msg(`${sp.nome} ativo até o fim do combate.`, 'spell')); } }
  else if (sp.tipo === 'ctrl') { const prim = unidadeEm(B, tx, ty); const alvos = geo.f === 'ponto' ? (prim ? [prim] : []) : inim; let afetou = 0;
    for (const a of alvos) { if (!a.vivo || a.eq === u.eq) continue;
      if (sp.so === 'humanoide' && !ehRacionalAlvo(a)) { evs.push(msg(`${a.nome} não é afetado por ${sp.nome}.`)); continue; }
      if (sp.so === 'racional' && !ehRacionalAlvo(a)) { evs.push(msg(`${a.nome} não entende o que você quer dele.`)); continue; }
      if (sp.limite) { if (a.hp > sp.limite) { evs.push(msg(`${a.nome} tem vigor demais para a palavra de poder.`)); continue; } }
      else if (sp.atr && salvar(B, a, u.cd, sp.atr, evs, { magico: true })) { evs.push(msg(`${a.nome} resiste a ${sp.nome}.`)); continue; }
      let cond = sp.cond; if (sp.tiers) { const t = sp.tiers.find(([pv]) => a.hp <= pv); if (!t) { evs.push(msg(`${a.nome} aguenta a palavra divina!`)); continue; } cond = t[1]; }
      if (cond === 'morre') { evs.push(msg(`${a.nome} cai morto!`, 'crit')); a.hp = 1; dano(B, a, 999, 'radiante', evs, false, u); afetou++; if (B.fim) break; continue; }
      if (aplicarCond(B, u, a, cond, sp.dur || 3, evs, sp)) { afetou++; if (cond === 'marcado') a.marcadoPor = u.id; if (sp.dano && a.vivo) dano(B, a, rolar(sp.dano, B.rng).total, sp.danoT || 'fis', evs, false, u); } if (sp.empurra && a.vivo) empurrar(B, u, a, sp.empurra, evs); if (B.fim) break; }
    if (!afetou && !alvos.length) evs.push(msg('Nenhum alvo no ponto.')); }
  else if (sp.tipo === 'matar') { const alvo = unidadeEm(B, tx, ty); if (alvo) { if (alvo.hp <= sp.limite) { alvo.hp = 1; dano(B, alvo, 999, 'necrótico', evs, false, u); } else evs.push(msg(`${alvo.nome} aguenta a palavra de poder!`)); } }
  else if (sp.tipo === 'encanto') { const alvo = unidadeEm(B, tx, ty); if (alvo) magiaEncanto(B, u, alvo, id, evs); }
  else if (sp.tipo === 'acalmar') { for (const a of area.unidades) { if (a.chefe && a.cr > u.L + 2) { evs.push(msg(`${a.nome} ignora a calma.`)); continue; } if (salvar(B, a, u.cd, 'CAR', evs, { magico: true })) { evs.push(msg(`${a.nome} resiste à calma.`)); continue; } a.conds.pacificado = 3; a.atitude = Math.max(a.atitude, 35); evs.push({ t: 'cond', id: a.id, cond: 'pacificado', on: true }); evs.push(msg(`${a.nome} se acalma e baixa as armas.`)); } }
  else if (sp.tipo === 'medo') { for (const a of inim) { if (!a.vivo) continue; if (salvar(B, a, u.cd, 'SAB', evs, { magico: true })) { evs.push(msg(`${a.nome} resiste ao medo.`)); continue; } a.conds.amedrontado = 3; evs.push({ t: 'cond', id: a.id, cond: 'amedrontado', on: true }); evs.push(msg(`${a.nome} foge aterrorizado!`)); } }
  else if (sp.tipo === 'invoca') {
    const [eh, ed] = escalaNivel(u.L || 1); const n = Math.min(6, (sp.n || 1) + (sp.mais ? Math.max(0, nv - sp.nv) * sp.mais : 0)); let feitos = 0;
    for (let i = 0; i < n; i++) {
      const p = livreProximo(B, tx, ty, 2 + i); if (B.g.solido(p.x, p.y) || unidadeEm(B, p.x, p.y)) continue;
      const m = criarMonstro(sp.mon, { esc: Math.max(0.6, eh * 0.9), ov: { dm: ed * 0.7 } });
      if (sp.hp) m.hp = m.hpMax = sp.hp; if (sp.isca) { m.atq = []; m.esp = {}; m.tags = [...(m.tags || []), 'ilusao']; } if (sp.dano) m.atq = [{ n: 'Espada Arcana', b: u.atqMagia, d: sp.dano, t: 'força', alc: 1 }]; if (sp.clone) m.n = `${u.nome} (Duplicata)`;
      const nid = 'v' + (B.nInv = (B.nInv || 0) + 1); const un = unidadeMonstro(m, 'j', nid, p, B.rng); un.aliadoFixo = true; un.invocado = true; un.isca = !!sp.isca; un.dur = sp.dur === undefined ? null : sp.dur; un.ini = u.ini; un.saveBonus = 2 + Math.floor((u.L || 1) / 3);
      B.un.push(un); B.ordem.splice(Math.min(B.ordem.length, B.i + 1), 0, nid); evs.push({ t: 'invoca', id: nid, u: un }); feitos++; if (u.conc && sp.conc) u.conc.itens.push({ a: un, tipo: 'invoc' });
    }
    evs.push(msg(feitos ? `${sp.nome}: ${feitos} ${feitos > 1 ? 'criaturas surgem' : 'criatura surge'} ao seu lado!` : 'Não há espaço para invocar.', 'spell')); }
  else if (sp.tipo === 'tele') { u.x = tx; u.y = ty; evs.push({ t: 'mov', id: u.id, caminho: [[tx, ty]], tele: true }); evs.push(msg('Você desaparece e reaparece em outro lugar!', 'spell')); }
  else if (sp.tipo === 'limpa') { const a = unidadeEm(B, tx, ty) || u; let n = 0;
    for (const k of (sp.maldicao ? ['maldito'] : CONDS_NEG)) if (a.conds[k]) { a.conds[k] = COND_BOOL.includes(k) ? false : 0; evs.push({ t: 'cond', id: a.id, cond: k, on: false }); n++; }
    if (a.letargia) { a.letargia = 0; n++; } if (a.perdeTurno) { a.perdeTurno = false; n++; } if (a.preso) { a.preso = 0; n++; } if (a.derrubado) { a.derrubado = false; n++; }
    if (sp.tudo) { if (a.hpMaxMod) { a.hpMaxMod = 0; n++; } if (a.exaust > 0) { a.exaust--; n++; } }
    evs.push({ t: 'fx', id: 'cura_azul', alvo: a.id }); evs.push(msg(n ? `${a.nome} é purificado.` : 'Nada a remover.', 'heal')); }
  else if (sp.tipo === 'revive') { const a = B.un.find((x) => !x.vivo && x.eq === 'j' && !x.heroi && !x.invocado && x.x === tx && x.y === ty); if (a) { a.vivo = true; a.saiu = false; a.conds = {}; a.bf = {}; a.hp = sp.hpF ? Math.max(1, Math.floor(a.hpMax * sp.hpF)) : (sp.hp || 1); evs.push({ t: 'revive', id: a.id }); evs.push(msg(`${a.nome} volta à vida!`, 'heal')); } }
  else if (sp.tipo === 'muro') { let n = 0; for (const [x, y] of area.tiles) { if (B.g.solido(x, y) || unidadeEm(B, x, y)) continue; B.paredes.set(K(x, y), { exp: sp.dur ? B.rodada + sp.dur : null, tipo: sp.mur || 'forca' }); n++; } evs.push({ t: 'muro' }); evs.push(msg(n ? `Um muro surge: ${n} casas bloqueadas.` : 'Não há onde erguer o muro.', 'spell')); }
  else if (sp.tipo === 'dispel') {
    for (const a of area.unidades) {
      if (a.eq !== u.eq) { for (const k of Object.keys(a.bf || {})) removerBuff(B, a, k, evs); for (const k of CONDS_POS) if (a.conds[k]) { a.conds[k] = false; evs.push({ t: 'cond', id: a.id, cond: k, on: false }); } if (a.invocado) { a.saiu = true; evs.push({ t: 'sai', id: a.id, como: 'dissipou' }); } }
      else for (const k of CONDS_NEG) if (a.conds[k]) { a.conds[k] = COND_BOOL.includes(k) ? false : 0; evs.push({ t: 'cond', id: a.id, cond: k, on: false }); }
      if (sp.banirTags && a.eq !== u.eq && ((a.tags || []).some((t) => sp.banirTags.includes(t)) || (a.mono && sp.banirTags.includes(a.mono.tp)))) { if (a.chefe) evs.push(msg(`${a.nome} resiste ao banimento!`)); else if (!salvar(B, a, u.cd, 'CAR', evs, { magico: true })) { sair(B, a, 'banido', evs); evs.push(msg(`${a.nome} é banido deste plano!`, 'crit')); } else evs.push(msg(`${a.nome} resiste ao banimento.`)); }
    } evs.push(msg('Magias dissipadas na área.', 'spell')); }
  else if (sp.tipo === 'banir') { const a = unidadeEm(B, tx, ty);
    if (!a || a.eq === u.eq) evs.push(msg('Nenhum alvo.')); else if (a.chefe) { evs.push(msg(`${a.nome} é poderoso demais para ser banido!`)); a.conds.lento = true; evs.push({ t: 'cond', id: a.id, cond: 'lento', on: true }); }
    else if (salvar(B, a, u.cd, sp.atr || 'CAR', evs, { magico: true })) evs.push(msg(`${a.nome} resiste ao banimento.`)); else { sair(B, a, 'banido', evs); evs.push(msg(`${a.nome} é banido do combate!`, 'crit')); } }
  else if (sp.tipo === 'dominar') { const a = unidadeEm(B, tx, ty);
    if (!a || a.eq === u.eq) evs.push(msg('Nenhum alvo.')); else if (sp.so === 'fera' && !(a.tags || []).includes('fera')) evs.push(msg(`${sp.nome} só afeta feras.`)); else if (a.chefe) evs.push(msg(`${a.nome} tem vontade forte demais para ser dominado!`));
    else if (salvar(B, a, u.cd, sp.atr || 'SAB', evs, { magico: true })) { evs.push(msg(`${a.nome} resiste à dominação e fica furioso!`)); a.conds.irritado = true; } else { converter(B, a, evs, 'dominado'); a.conds.convertidoTmp = 0; } }
  else if (sp.tipo === 'desejo') { u.desejoLivre = true; u.acoes += 1; evs.push(msg('DESEJO! Sua próxima magia (até o 8º círculo) não gasta espaço de magia, e você ganha uma ação extra.', 'spell')); evs.push({ t: 'fx', id: 'radiante', alvo: u.id, tiles: 3 }); }
  if (meta === 'gemea' && geo.f === 'ponto' && ['atq', 'salva', 'ctrl'].includes(sp.tipo) && !B.fim) { const o = inimigosDe(B, u).filter((x) => !(x.x === tx && x.y === ty) && cheb(x, u) <= (geo.alc || 8) && temLOS(B, u, x)).sort((a, b) => cheb(a, u) - cheb(b, u))[0]; if (o) { evs.push(msg('Magia Gêmea: um segundo alvo!', 'spell')); conjurar(B, u, id, nv, o.x, o.y, evs, { semCusto: true, gemea: true }); } }
  return evs;
}
function magiaEncanto(B, u, alvo, id, evs) {
  const ehPessoa = (alvo.tags || []).includes('humanoide') || alvo.racional; if (!ehPessoa) { evs.push(msg(`${alvo.nome} não é afetado por magias de encanto.`)); return; }
  if (alvo.chefe) { evs.push(msg(`${alvo.nome} é poderoso demais para ser encantado!`)); return; }
  const dom = id === 'dominar'; if (!dom && alvo.hp > 60 + u.L * 5) { evs.push(msg(`${alvo.nome} tem vontade forte demais.`)); return; }
  if (salvar(B, alvo, u.cd, 'SAB', evs, { magico: true })) { evs.push(msg(`${alvo.nome} resiste ao encanto e ${alvo.racional ? 'fica furioso' : 'rosna'}!`)); alvo.conds.irritado = true; return; }
  converter(B, alvo, evs, dom ? 'dominado' : 'encantado'); alvo.conds.convertidoTmp = dom ? 0 : 1; alvo.recrutavel = alvo.racional && dom; }
function converter(B, alvo, evs, como = 'convertido') { alvo.eq = 'j'; alvo.conds.convertido = true; alvo.aliadoFixo = true; alvo.conds.amedrontado = 0; alvo.conds.pacificado = 0; evs.push({ t: 'conv', id: alvo.id }); evs.push(msg(`${alvo.nome} agora luta ao seu lado!`, 'spell')); B.baixas.push({ id: alvo.id, nome: alvo.nome, mon: alvo.mono, como, u: alvo }); checaFim(B, evs); }

// ---------- habilidades de classe / ações ----------
export function acoesHeroi(B) {
  const H = B.h, a = [], L = H.L, e = H.esc || {}, c = H.cont || {}; const add = (id, rot, desc, extra = {}) => a.push({ id, rot, desc, ...extra });
  const inv = e.invoc || []; const inim1 = { alvo: 'inimigo', alc: 1 };
  add('atacar', 'Atacar', `${H.ataques > 1 ? H.ataques + ' ataques' : '1 ataque'} com ${H.arma.nome} (alcance ${alcanceArma(H)})`, { acao: true, alvo: 'inimigo', alc: alcanceArma(H) });
  if (H.forma) add('sairForma', 'Sair da Forma Selvagem', `Volta à forma normal (${H.forma.nome})`, { bonus: true });
  if (H.cls === 'guerreiro') { if (c.folego > 0) add('folego', 'Retomar o Fôlego', `Bônus: cura 1d10+${L}${L >= 5 ? ' e se move sem ataques de oportunidade' : ''} (${c.folego})`, { bonus: true }); if (c.surto > 0) add('surto', 'Surto de Ação', `Ação extra (${c.surto})`, { livre: true }); }
  if (H.cls === 'barbaro') { if (!H.conds.furia && c.furia > 0) add('furia', 'Fúria', `Bônus: +${bonusFuria(H)} de dano e resistência física (${c.furia})`, { bonus: true }); if (L >= 2 && !H.conds.descuidado) add('descuidado', 'Ataque Imprudente', 'Vantagem nos ataques de FOR; inimigos também têm', { livre: true });
    if (L >= 9) add('brutal', 'Golpe Brutal', H.conds.brutalPronto ? 'Ativo: no próximo ataque imprudente, sem vantagem, +1d10 e empurra' : 'Troca a vantagem do Ataque Imprudente por +1d10 e um efeito', { livre: true, ativo: !!H.conds.brutalPronto });
    if (L >= 14 && c.intimid > 0) add('intimid', 'Presença Intimidadora', 'Bônus: inimigos a 6 casas fazem SAB ou ficam amedrontados', { bonus: true }); }
  if (H.cls === 'ladino') { add('ardil', 'Ação Ardilosa', 'Bônus: esconde-se (vantagem) e se solta sem ataques de oportunidade', { bonus: true }); if (L >= 3) add('mira', 'Mira Firme', 'Bônus: vantagem no próximo ataque (você não se move mais neste turno)', { bonus: true });
    if (L >= 5) for (const [k, n, min] of [['veneno', 'Envenenar', 5], ['derrubar', 'Derrubar', 5], ['recuar', 'Recuar', 5], ['atordoar', 'Atordoar', 14], ['nocaute', 'Nocautear', 14], ['obscurecer', 'Obscurecer', 14]]) if (L >= min) add('ard_' + k, 'Golpe Ardiloso: ' + n, H.conds.ardiloso === k ? 'Ativo no próximo Ataque Furtivo' : 'Troca dados do Ataque Furtivo por um efeito', { livre: true, ativo: H.conds.ardiloso === k });
    if (c.sorte > 0) add('sorte', 'Golpe de Sorte', 'Seu próximo erro vira acerto', { livre: true }); }
  if (H.cls === 'mago') { if (c.recup > 0) add('recup', 'Recuperação Arcana', 'Recupera espaços de magia', { acao: true }); if (c.sobrecarga > 0) add('sobrecarga', 'Sobrecarga', H.conds.sobrecarga ? 'Ativa: próxima magia (1º–5º) causa dano máximo' : 'Próxima magia de 1º–5º causa dano máximo', { livre: true, ativo: !!H.conds.sobrecarga }); }
  if (H.cls === 'clerigo' && c.canal > 0) { add('centelha', 'Centelha Divina', `Canalizar: cura um aliado ou fere um inimigo (${centelhaDado(L)}+SAB) (${c.canal})`, { acao: true, alvo: 'qualquer', alc: 6 }); if (vivos(B, 'm').some((x) => (x.tags || []).includes('morto') || (x.tags || []).includes('infero'))) add('expulsar', 'Expulsar Mortos-Vivos', `Canalizar Divindade (${c.canal})`, { acao: true }); if (L >= 3) add('preservar', 'Preservar a Vida', `Canalizar: cura ${5 * L} PV entre aliados (${c.canal})`, { acao: true }); }
  if (H.cls === 'clerigo' && c.intervencao > 0) add('intervencao', 'Intervenção Divina', 'Sua próxima magia de Clérigo (até 5º) sai sem gastar espaço', { acao: true });
  if (H.cls === 'paladino') { if (c.maos > 0) add('maos', 'Mãos Consagradas', `Bônus: cura (reserva ${c.maos})${L >= 14 ? ' e remove condições' : ''}`, { bonus: true, alvo: 'aliado', alc: 1 });
    if (c.canal > 0 && L >= 3) add('sagrada', 'Arma Sagrada', `Canalizar: +${Math.max(1, H.M.CAR)} nos ataques`, { bonus: true }); if (c.canal > 0 && L >= 9) add('abjurar', 'Repudiar Inimigos', 'Canalizar: inimigos próximos fazem SAB ou ficam amedrontados', { acao: true }); if (c.nimbo > 0) add('nimbo', 'Halo Sagrado', 'Bônus: aura radiante fere inimigos que começam o turno perto', { bonus: true }); }
  if (H.cls === 'paladino' && H.bonus > 0) { if (c.smiteGratis > 0) a.push({ id: 'smite0', rot: 'Destruição Divina (grátis)', desc: 'Ataque + 2d8 radiante sem gastar espaço (1×/dia)', acao: true, arg: 0, alvo: 'inimigo', alc: 1 }); for (let n = 1; n <= H.slots.length; n++) if (H.slots[n - 1] > 0) add('smite' + n, `Destruição Divina ${n}º`, `Ataque + ${1 + n}d8 radiante (gasta ação bônus)`, { acao: true, arg: n, alvo: 'inimigo', alc: 1 }); }
  if (H.cls === 'monge') { const md = '1d' + dadoMA(H); add('golpe', 'Golpe Desarmado', `Bônus: um golpe (${md}+mod)`, { bonus: true, ...inim1 }); if (L >= 2 && c.foco > 0) add('rajada', 'Rajada de Golpes', `Bônus, 1 foco: ${L >= 10 ? 3 : 2} golpes desarmados (${c.foco})`, { bonus: true, ...inim1 });
    if (L >= 2) { add('paciencia', 'Defesa Paciente', c.foco > 0 ? 'Bônus: desengajar e esquivar (1 foco)' : 'Bônus: desengajar', { bonus: true }); add('passo', 'Passo do Vento', c.foco > 0 ? 'Bônus: correr e desengajar (1 foco)' : 'Bônus: correr', { bonus: true }); }
    if (L >= 5) add('atordoar', 'Golpe Atordoante', H.conds.atordoarPronto ? 'Ativo: 1 foco no próximo acerto (CON ou atordoado)' : 'Gasta 1 foco ao acertar: CON ou atordoado', { livre: true, ativo: !!H.conds.atordoarPronto });
    if (L >= 6 && c.integridade > 0) add('integridade', 'Integridade Corporal', `Bônus: cura ${md}+SAB (${c.integridade})`, { bonus: true }); if (L >= 18 && c.foco >= 3 && !H.conds.defSup) add('defsup', 'Defesa Superior', '3 foco: resistência a tudo exceto força (10 rodadas)', { livre: true });
    if (L >= 17 && c.foco >= 4) add('palma', 'Palma Vibrante', '4 foco: golpe que exige CON ou 10d12 de força', { acao: true, ...inim1 }); }
  if (H.cls === 'patrulheiro') { if (H.conc && /Hunter/.test((MAGIAS[H.conc.id] || {}).en || '') && !vivos(B, 'm').some((x) => x.conds.marcado > 0 && x.marcadoPor === H.id)) add('marcaMover', 'Mover a Marca', 'Bônus: a Marca do Caçador passa a outro alvo', { bonus: true, alvo: 'inimigo', alc: 12 }); if (c.incansavel > 0) add('incansavel', 'Incansável', `Ação: 1d8+SAB PV temporários (${c.incansavel})`, { acao: true }); if (c.veu > 0) add('veu', 'Véu da Natureza', `Bônus: invisível até o próximo turno (${c.veu})`, { bonus: true }); }
  if (H.cls === 'druida') { const fs = formasDisponiveis(H); if (!H.forma && c.forma > 0) for (const f of fs) add('forma_' + f.id, 'Forma Selvagem: ' + f.nome, `Bônus: ${f.nome} (CA ${f.ca}, ${f.atq.n} ${f.atq.d}) + ${L} PV temp. (${c.forma})`, { bonus: true }); if (L >= 3 && c.forma > 0) add('auxilio', 'Auxílio da Terra', `Gasta Forma Selvagem: ${L >= 14 ? 4 : L >= 10 ? 3 : 2}d6 necrótico (CON metade) numa área e cura um aliado`, { acao: true, alvo: 'qualquer', alc: 12 }); if (L >= 5 && c.forma <= 0 && H.slots.some((x) => x > 0)) add('ressurgir', 'Ressurgimento Selvagem', 'Gasta um espaço de magia: +1 Forma Selvagem', { livre: true }); if (c.recupNat > 0) add('recupNat', 'Recuperação Natural', 'Recupera espaços de magia', { acao: true }); }
  if (H.cls === 'feiticeiro') { if (c.inata > 0 && !H.conds.inata) add('inata', 'Feitiçaria Inata', `Bônus: +1 na CD e vantagem em ataques mágicos (10 rodadas) (${c.inata})`, { bonus: true }); else if (!H.conds.inata && L >= 7 && c.pf >= 2) add('inata', 'Feitiçaria Encarnada', 'Bônus, 2 PF: Feitiçaria Inata', { bonus: true });
    if (L >= 2) { const custo = [2, 3, 5, 6, 7]; for (let n = 1; n <= Math.min(5, H.slots.length); n++) if (c.pf >= custo[n - 1]) { add('criar' + n, `Criar espaço ${n}º`, `Bônus: ${custo[n - 1]} PF viram um espaço de ${n}º círculo`, { bonus: true }); break; } for (let n = H.slots.length; n >= 1; n--) if (H.slots[n - 1] > 0) { add('converter' + n, `Converter ${n}º em PF`, `Livre: um espaço de ${n}º vira ${n} PF`, { livre: true }); break; }
      for (const k of e.meta || []) { const M = C5.METAMAGIAS[k]; if (!M) continue; add('meta_' + k, M.n, (H.metaProx === k ? 'Ativa na próxima magia. ' : '') + `${M.pf} PF: ${M.r}`, { livre: true, ativo: H.metaProx === k, off: c.pf < M.pf && H.metaProx !== k }); } } }
  if (H.cls === 'bruxo') { if (inv.includes('vigor_infero')) add('vigor', 'Vigor Ínfero', 'Ação: Vitalidade Vazia sem gastar espaço (8 PV temp.)', { acao: true }); if (inv.includes('golpe_mistico') && inv.includes('pacto_lamina')) add('gmistico', 'Golpe Místico', H.conds.golpeMistico ? 'Ativo: gasta espaço de pacto ao acertar' : 'Ao acertar com a arma do pacto: espaço vira +dano de força e derruba', { livre: true, ativo: !!H.conds.golpeMistico }); if (c.inferno > 0) add('inferno', 'Lançar no Inferno', H.conds.infernoPronto ? 'Ativo no próximo acerto' : 'No próximo acerto: CAR ou 8d10 psíquico', { livre: true, ativo: !!H.conds.infernoPronto }); }
  if (H.cls === 'bardo' && c.insp > 0 && aliadosDe(B, H).length) add('inspirar', 'Inspiração de Bardo', `Bônus: um aliado ganha d${C5.esc('bardo', 'inspiration', L) || 6} no próximo teste (${c.insp})`, { bonus: true, alvo: 'aliado', alc: 12 });
  if (e.epica === 'recordar' && c.recordar > 0 && L >= 19) add('recordar', 'Magia Recordada', 'Próxima magia de 1º–4º sem gastar espaço', { livre: true });
  if (H.raca && H.raca.sopro && H.sopro) add('sopro', 'Sopro Dracônico', `Cone de ${(ANC_NOME(H))}: ${2 + Math.floor((H.L - 1) / 5)}d6`, { acao: true, alvo: 'cone' });
  if (H.insp > 0) add('insp', 'Inspiração', `Vantagem no próximo ataque (${H.insp})`, { livre: true });
  add('correr', 'Correr', 'Dobra o movimento deste turno', { acao: true });
  add('desengajar', 'Desengajar', 'Move-se sem provocar ataques de oportunidade', { acao: true });
  add('esquivar', 'Esquivar', 'Inimigos atacam com desvantagem até o seu próximo turno', { acao: true });
  add('fugir', 'Fugir', B.chefe ? 'Impossível fugir de chefes!' : 'Tentar escapar da luta', { acao: true, off: B.chefe });
  return a;
}
const centelhaDado = (L) => `${L >= 18 ? 4 : L >= 13 ? 3 : L >= 7 ? 2 : 1}d8`;
// Forma Selvagem (SRD 5.2): feras por nível de Druida. Mantém seus PV, ganha PV temporários = nível, usa CA e ataques da fera.
const FORMAS = [
  { id: 'lobo', nome: 'Lobo', nv: 2, ca: 13, vel: 8, atq: { n: 'Mordida', b: 4, d: '1d6+2', t: 'fis' }, derruba: 11 },
  { id: 'pantera', nome: 'Pantera', nv: 4, ca: 13, vel: 10, atq: { n: 'Garras', b: 5, d: '1d6+3', t: 'fis' } },
  { id: 'urso', nome: 'Urso-pardo', nv: 8, ca: 11, vel: 8, atq: { n: 'Garras e mordida', b: 6, d: '1d8+4', t: 'fis' }, mult: 2 },
  { id: 'aranha', nome: 'Aranha Gigante', nv: 8, ca: 14, vel: 6, atq: { n: 'Mordida venenosa', b: 5, d: '1d8+3', t: 'fis', veneno: '2d8' } },
];
export const formasDisponiveis = (H) => FORMAS.filter((f) => H.L >= f.nv && (H.L < 4 ? f.nv <= 2 : true));
function entrarForma(B, H, f, evs) {
  H.formaBak = { arma: H.arma, modAtq: H.modAtq, modDano: H.modDano, ataques: H.ataques, ca: H.ca, vel: H.vel, maest: H.maest };
  H.forma = { ...f, t: f.atq.t }; H.arma = { nome: f.atq.n, dado: f.atq.d.split('+')[0], mag: 0, dist: false, duas: false }; H.modAtq = f.atq.b + Math.max(0, H.prof - 2); H.modDano = parseInt(f.atq.d.split('+')[1] || '0'); H.ataques = Math.max(f.mult || 1, H.L >= 5 ? 1 : 1); H.ca = Math.max(f.ca, 10) + (H.ca - H.caBase); H.vel = f.vel; H.maest = null;
  H.tmpHp = Math.max(H.tmpHp || 0, H.L); evs.push(msg(`Forma Selvagem: você se torna ${f.nome}! (+${H.L} PV temporários)`, 'spell')); evs.push({ t: 'fx', id: 'cura', alvo: H.id });
}
function sairForma(B, H, evs) { if (!H.forma) return; Object.assign(H, H.formaBak); H.forma = null; H.formaBak = null; evs.push(msg('Você volta à forma normal.')); }
const ANC_NOME = (H) => (H.ap && H.ap.anc ? H.ap.anc : 'fogo');
export function podeAgir(B, a) { const H = B.h; if (a.off) return false; if (a.acao && H.acoes <= 0) return false; if (a.bonus && H.bonus <= 0) return false; return true; }
export function alvosAtaque(B, u = B.h, alc = alcanceArma(u)) { return inimigosDe(B, u).filter((e) => cheb(e, u) <= alc && (alc <= 1 || temLOS(B, u, e))); }

function recMaxSlots(B, nv) { return (B.s && B.s.recursosMax && B.s.recursosMax.slots[nv - 1]) || B.h.slots[nv - 1]; }
// executa um comando do jogador
export function agir(B, cmd) {
  const H = B.h, evs = []; if (B.fim || ativo(B) !== H) return evs; const id = cmd.id;
  const gasta = (t) => { if (t === 'acao') H.acoes--; else H.bonus--; };
  const alvo = cmd.alvo ? porId(B, cmd.alvo) : null;
  if (id === 'atacar' || (id && id.startsWith('smite'))) {
    if (H.acoes <= 0 || !alvo || !alvo.vivo || alvo.eq === 'j') return evs; if (cheb(H, alvo) > alcanceArma(H) || (alcanceArma(H) > 1 && !temLOS(B, H, alvo))) { evs.push(msg('Fora de alcance.')); return evs; }
    gasta('acao'); ataqueHeroi(B, H, alvo, evs, { smite: id.startsWith('smite') ? parseInt(id.slice(5)) : undefined, sorte: H.conds.sortePronta }); H.conds.sortePronta = false;
  } else if (id === 'magia') {
    const sp = MAGIAS[cmd.magia]; if (!sp || sp.util) return evs; let k = H.metaProx; const M = k && C5.METAMAGIAS[k]; if (M && H.cont.pf < M.pf) k = null;
    const bonusM = sp.bonus || k === 'acelerada'; if (bonusM) { if (H.bonus <= 0) return evs; gasta('bonus'); } else { if (H.acoes <= 0) return evs; gasta('acao'); }
    if (k) { H.cont.pf -= M.pf; H.metaUsar = k; H.metaProx = null; evs.push(msg(`${M.n}!`, 'spell')); if (k === 'estendida') H.conds.estendida = true; }
    conjurar(B, H, cmd.magia, cmd.nv, cmd.x, cmd.y, evs);
  } else if (id === 'item') { if (H.acoes <= 0) return evs; if (usarItem(B, H, cmd.idx, alvo, evs, cmd)) gasta('acao'); }
  else if (id === 'folego') { if (H.bonus <= 0 || H.cont.folego <= 0) return evs; gasta('bonus'); H.cont.folego--; evs.push(msg('Você retoma o fôlego!', 'heal')); cura(B, H, rolar('1d10', B.rng).total + H.L, evs); if (H.L >= 5) { H.movRest += Math.floor(H.vel / 2); H.desengajou = true; evs.push(msg('Movimento Tático: meio deslocamento sem ataques de oportunidade.')); } }
  else if (id === 'surto') { if (H.cont.surto <= 0) return evs; H.cont.surto--; H.acoes += 1; evs.push(msg('Surto de Ação! Você ganha uma ação extra.', 'spell')); }
  else if (id === 'furia') { if (H.bonus <= 0 || H.cont.furia <= 0) return evs; gasta('bonus'); if (H.cont.furia < 99) H.cont.furia--; H.conds.furia = true; if (H.conc) fimConc(B, H, evs); evs.push({ t: 'cond', id: 'h', cond: 'furia', on: true }); evs.push(msg('FÚRIA! Seu sangue ferve.', 'crit')); if (H.L >= 7) { H.movRest += Math.floor(H.vel / 2); evs.push(msg('Bote Instintivo: +meio deslocamento.')); } }
  else if (id === 'descuidado') { H.conds.descuidado = true; evs.push(msg('Ataque Descuidado: vantagem, mas você se expõe.')); }
  else if (id === 'ardil') { if (H.bonus <= 0) return evs; gasta('bonus'); H.conds.vant = true; H.desengajou = true; evs.push(msg('Você some nas sombras: vantagem e sem ataques de oportunidade.')); }
  else if (id === 'sorte') { H.conds.sortePronta = true; evs.push(msg('Golpe de Sorte preparado.')); }
  else if (id === 'insp') { if (H.insp <= 0) return evs; H.insp--; H.conds.vant = true; evs.push(msg('Inspiração! Vantagem no próximo ataque.', 'spell')); }
  else if (id === 'recup') { if (H.acoes <= 0 || H.cont.recup <= 0) return evs; gasta('acao'); H.cont.recup--; let orc = Math.ceil(H.L / 2); const rest = [];
    for (let n = Math.min(5, H.slots.length); n >= 1; n--) { const max = recMaxSlots(B, n); while (orc >= n && H.slots[n - 1] < max) { H.slots[n - 1]++; orc -= n; rest.push(n); } } evs.push(msg(rest.length ? `Recuperação Arcana: ${rest.map((n) => n + 'º').join(', ')}.` : 'Nada a recuperar.', 'spell')); }
  else if (id === 'expulsar') { if (H.acoes <= 0 || H.cont.canal <= 0) return evs; gasta('acao'); H.cont.canal--; evs.push(msg('Expulsar Mortos-Vivos!', 'spell')); for (const x of vivos(B, 'm').filter((q) => ((q.tags || []).includes('morto') || (q.tags || []).includes('infero')) && cheb(q, H) <= 6)) { if (salvar(B, x, H.cd, 'SAB', evs, { magico: true })) { evs.push(msg(`${x.nome} resiste à luz sagrada.`)); continue; }
      x.conds.amedrontado = 10; evs.push({ t: 'cond', id: x.id, cond: 'amedrontado', on: true }); evs.push(msg(`${x.nome} foge aterrorizado!`)); if (H.L >= 5) dano(B, x, rolar(`${Math.max(1, H.M.SAB)}d8`, B.rng).total, 'radiante', evs, false, H); } }
  else if (id === 'preservar') { if (H.acoes <= 0 || H.cont.canal <= 0) return evs; gasta('acao'); H.cont.canal--; let pool = 5 * H.L; evs.push(msg('Preservar a Vida!', 'heal')); for (const a of [H, ...aliadosDe(B, H)].filter((x) => cheb(x, H) <= 3).sort((a, b) => a.hp / hpMaxEf(a) - b.hp / hpMaxEf(b))) { const metade = Math.floor(hpMaxEf(a) / 2); const quer = Math.max(0, Math.min(pool, metade - a.hp)); if (quer > 0) { cura(B, a, quer, evs); pool -= quer; } } }
  else if (id === 'maos') { if (H.bonus <= 0 || H.cont.maos <= 0) return evs; const a = alvo && alvo.eq === 'j' ? alvo : H; if (cheb(a, H) > 1) return evs; gasta('bonus'); const n = Math.min(H.cont.maos, Math.max(5, 5 * H.L), hpMaxEf(a) - a.hp); H.cont.maos -= Math.max(0, n); evs.push(msg('Mãos Consagradas!', 'heal')); cura(B, a, n, evs); if (H.L >= 14) for (const k of ['amedrontado', 'envenenado', 'atordoado', 'paralisado', 'cego', 'pacificado']) if (a.conds[k]) { a.conds[k] = 0; evs.push({ t: 'cond', id: a.id, cond: k, on: false }); } }
  else if (id === 'sagrada') { if (H.bonus <= 0 || H.cont.canal <= 0) return evs; gasta('bonus'); H.cont.canal--; H.modAtq += Math.max(1, H.M.CAR); evs.push(msg('Arma Sagrada brilha!', 'spell')); }
  else if (agirClasse(B, H, id, cmd, alvo, gasta, evs)) { /* tratado */ }
  else if (id === 'sopro') { if (H.acoes <= 0 || !H.sopro) return evs; gasta('acao'); H.sopro = false; const anc = ANCESTRAIS_DANO[ANC_NOME(H)] || 'fogo'; const area = { tiles: tilesCone(B, H, cmd.x, cmd.y, 3) }; const set = new Set(area.tiles.map(([x, y]) => K(x, y))); evs.push(msg('Sopro Dracônico!', 'spell')); evs.push({ t: 'aoe', de: 'h', forma: 'cone', tiles: area.tiles, dano: anc, tx: cmd.x, ty: cmd.y });
    const rol = rolar(`${2 + Math.floor((H.L - 1) / 5)}d6`, B.rng).total; for (const a of B.un.filter((x) => x.vivo && !x.saiu && x !== H && set.has(K(x.x, x.y)))) { const passou = salvar(B, a, 8 + H.prof + H.M.CON, 'DES', evs); dano(B, a, passou ? Math.floor(rol / 2) : rol, anc, evs, false, H); } }
  else if (id === 'correr') { if (H.acoes <= 0) return evs; gasta('acao'); H.movRest += H.vel; evs.push(msg('Você corre!')); }
  else if (id === 'desengajar') { if (H.acoes <= 0) return evs; gasta('acao'); H.desengajou = true; evs.push(msg('Você se desengaja: sem ataques de oportunidade.')); }
  else if (id === 'esquivar') { if (H.acoes <= 0) return evs; gasta('acao'); H.conds.esquivando = true; evs.push(msg('Você assume uma postura defensiva.')); }
  else if (id === 'fugir') { if (H.acoes <= 0 || B.chefe) return evs; gasta('acao'); const mx = Math.max(...vivos(B, 'm').map((e) => e.cr)); const dc = 10 + Math.floor(mx / 2) + (H.exaust >= 2 ? 4 : 0) + (vivos(B, 'm').filter((e) => cheb(e, H) <= 1).length > 1 ? 2 : 0); const r = jogaD20(B, false, H.exaust >= 1) + H.M.DES;
    if (r >= dc) { H.fugiu = true; B.fim = 'fuga'; evs.push(msg('Você escapa!', 'flee')); } else evs.push(msg('Você não consegue escapar!')); }
  checaFim(B, evs); return evs;
}

// ações das classes do SRD 5.2 que não existiam antes; devolve true se tratou o comando
function agirClasse(B, H, id, cmd, alvo, gasta, evs) {
  const c = H.cont, L = H.L;
  if (id === 'brutal') { H.conds.brutalPronto = !H.conds.brutalPronto; evs.push(msg(H.conds.brutalPronto ? 'Golpe Brutal preparado (use com Ataque Imprudente).' : 'Golpe Brutal cancelado.')); return true; }
  if (id === 'intimid') { if (H.bonus <= 0 || c.intimid <= 0) return true; gasta('bonus'); c.intimid--; evs.push(msg('Presença Intimidadora!', 'crit')); for (const x of vivos(B, 'm').filter((q) => cheb(q, H) <= 6)) if (!salvar(B, x, 8 + H.prof + H.M.FOR, 'SAB', evs, { magico: false })) aplicarCond(B, H, x, 'amedrontado', 10, evs); return true; }
  if (id === 'mira') { if (H.bonus <= 0) return true; gasta('bonus'); H.conds.vant = true; H.movRest = 0; evs.push(msg('Mira Firme: vantagem no próximo ataque.')); return true; }
  if (id.startsWith('ard_')) { const k = id.slice(4); H.conds.ardiloso = H.conds.ardiloso === k ? null : k; evs.push(msg(H.conds.ardiloso ? `Golpe Ardiloso preparado.` : 'Golpe Ardiloso cancelado.')); return true; }
  if (id === 'sobrecarga') { H.conds.sobrecarga = !H.conds.sobrecarga; evs.push(msg(H.conds.sobrecarga ? 'Sobrecarga: a próxima magia sairá no máximo.' : 'Sobrecarga cancelada.')); return true; }
  if (id === 'centelha') { if (H.acoes <= 0 || c.canal <= 0 || !alvo || cheb(alvo, H) > 6) return true; gasta('acao'); c.canal--; const v = rolar(centelhaDado(L), B.rng).total + H.M.SAB; evs.push({ t: 'fx', id: 'radiante', alvo: alvo.id });
    if (alvo.eq === H.eq) { evs.push(msg('Centelha Divina: cura!', 'heal')); cura(B, alvo, v, evs); } else { const p = salvar(B, alvo, H.cd, 'CON', evs, { magico: true }); evs.push(msg('Centelha Divina!', 'spell')); dano(B, alvo, p ? Math.floor(v / 2) : v, (alvo.tags || []).includes('morto') ? 'radiante' : 'necrótico', evs, false, H); } return true; }
  if (id === 'intervencao') { if (H.acoes <= 0 || c.intervencao <= 0) return true; gasta('acao'); c.intervencao--; H.gratisProx = 5; H.acoes += 1; evs.push(msg('Intervenção Divina: sua próxima magia (até 5º círculo) é um milagre gratuito.', 'spell')); return true; }
  if (id === 'abjurar') { if (H.acoes <= 0 || c.canal <= 0) return true; gasta('acao'); c.canal--; evs.push(msg('Repudiar Inimigos!', 'spell')); let n = Math.max(1, H.M.CAR); for (const x of vivos(B, 'm').filter((q) => cheb(q, H) <= 12).sort((a, b) => cheb(a, H) - cheb(b, H))) { if (n-- <= 0) break; if (!salvar(B, x, H.cd, 'SAB', evs, { magico: true })) aplicarCond(B, H, x, 'amedrontado', 10, evs); else evs.push(msg(`${x.nome} resiste, mas hesita.`)); } return true; }
  if (id === 'nimbo') { if (H.bonus <= 0 || c.nimbo <= 0) return true; gasta('bonus'); c.nimbo--; H.conds.nimbo = 10; evs.push({ t: 'cond', id: H.id, cond: 'nimbo', on: true }); evs.push(msg('Halo Sagrado! A luz fere os inimigos ao seu redor.', 'spell')); return true; }
  if (id === 'golpe' || id === 'rajada' || id === 'palma') { if (!alvo || cheb(alvo, H) > 1) { evs.push(msg('Precisa estar adjacente.')); return true; }
    if (id === 'golpe') { if (H.bonus <= 0) return true; gasta('bonus'); golpeDesarmado(B, H, alvo, evs); }
    else if (id === 'rajada') { if (H.bonus <= 0 || c.foco <= 0) return true; gasta('bonus'); c.foco--; evs.push(msg('Rajada de Golpes!', 'hit')); for (let i = 0; i < (L >= 10 ? 3 : 2) && alvo.vivo && !B.fim; i++) golpeDesarmado(B, H, alvo, evs, 'Golpe da rajada', true); }
    else { if (H.acoes <= 0 || c.foco < 4) return true; gasta('acao'); c.foco -= 4; if (golpeDesarmado(B, H, alvo, evs, 'Palma Vibrante') && alvo.vivo) { const v = rolar('10d12', B.rng).total; const p = salvar(B, alvo, cdMonge(H), 'CON', evs); evs.push(msg('As vibrações explodem!', 'crit')); dano(B, alvo, p ? Math.floor(v / 2) : v, 'força', evs, false, H); } }
    return true; }
  if (id === 'paciencia') { if (H.bonus <= 0) return true; gasta('bonus'); H.desengajou = true; if (c.foco > 0) { c.foco--; H.conds.esquivando = true; if (L >= 10) { const t = rolar(`2d${dadoMA(H)}`, B.rng).total; H.tmpHp = Math.max(H.tmpHp || 0, t); } evs.push(msg('Defesa Paciente: desengaja e esquiva.')); } else evs.push(msg('Você se desengaja.')); return true; }
  if (id === 'passo') { if (H.bonus <= 0) return true; gasta('bonus'); H.movRest += H.vel; if (c.foco > 0) { c.foco--; H.desengajou = true; evs.push(msg('Passo do Vento: corre e se solta.')); } else evs.push(msg('Você corre.')); return true; }
  if (id === 'atordoar') { H.conds.atordoarPronto = !H.conds.atordoarPronto; evs.push(msg(H.conds.atordoarPronto ? 'Golpe Atordoante preparado.' : 'Golpe Atordoante desligado.')); return true; }
  if (id === 'integridade') { if (H.bonus <= 0 || c.integridade <= 0) return true; gasta('bonus'); c.integridade--; const v = rolar('1d' + dadoMA(H), B.rng).total + H.M.SAB; evs.push(msg('Integridade Corporal.', 'heal')); cura(B, H, Math.max(1, v), evs); return true; }
  if (id === 'defsup') { if (c.foco < 3) return true; c.foco -= 3; H.conds.defSup = 10; evs.push({ t: 'cond', id: H.id, cond: 'defSup', on: true }); evs.push(msg('Defesa Superior!', 'spell')); return true; }
  if (id === 'marcaMover') { if (H.bonus <= 0 || !alvo || alvo.eq === H.eq) return true; gasta('bonus'); alvo.conds.marcado = 99; alvo.marcadoPor = H.id; if (H.conc) H.conc.itens.push({ a: alvo, k: 'marcado', tipo: 'cond' }); evs.push({ t: 'cond', id: alvo.id, cond: 'marcado', on: true }); evs.push(msg(`A marca passa para ${alvo.nome}.`, 'spell')); return true; }
  if (id === 'incansavel') { if (H.acoes <= 0 || c.incansavel <= 0) return true; gasta('acao'); c.incansavel--; const t = rolar('1d8', B.rng).total + H.M.SAB; H.tmpHp = Math.max(H.tmpHp || 0, t); evs.push(msg(`Incansável: ${t} PV temporários.`, 'heal')); return true; }
  if (id === 'veu') { if (H.bonus <= 0 || c.veu <= 0) return true; gasta('bonus'); c.veu--; aplicarBuff(B, H, H, { buff: 'veu', ef: { desvContra: 1, vantAtq: 1 }, nome: 'Véu da Natureza', id: 'veu', nv: 0 }, 0, evs); H.conds.veuArm = true; evs.push(msg('Véu da Natureza: você some na paisagem.', 'spell')); return true; }
  if (id.startsWith('forma_')) { if (H.bonus <= 0 || c.forma <= 0 || H.forma) return true; const f = FORMAS.find((x) => 'forma_' + x.id === id); if (!f) return true; gasta('bonus'); c.forma--; if (H.conc && H.L < 18) { /* mantém concentração: SRD permite */ } entrarForma(B, H, f, evs); return true; }
  if (id === 'sairForma') { if (H.bonus <= 0) return true; gasta('bonus'); sairForma(B, H, evs); return true; }
  if (id === 'auxilio') { if (H.acoes <= 0 || c.forma <= 0 || !cmd.alvo) return true; const t = alvo; if (!t || cheb(t, H) > 12) return true; gasta('acao'); c.forma--; const dd = `${L >= 14 ? 4 : L >= 10 ? 3 : 2}d6`; const R = tilesCirculo(B, t.x, t.y, 2); const set = new Set(R.map(([x, y]) => K(x, y))); evs.push(msg('Auxílio da Terra!', 'spell')); evs.push({ t: 'aoe', de: H.id, forma: 'circulo', tiles: R, dano: 'necrótico', tx: t.x, ty: t.y });
    const v = rolar(dd, B.rng).total; for (const x of B.un.filter((q) => q.vivo && !q.saiu && q.eq !== H.eq && set.has(K(q.x, q.y)))) { const p = salvar(B, x, H.cd, 'CON', evs); dano(B, x, p ? Math.floor(v / 2) : v, 'necrótico', evs, false, H); } const am = [H, ...aliadosDe(B, H)].filter((q) => set.has(K(q.x, q.y))).sort((a, b) => a.hp / hpMaxEf(a) - b.hp / hpMaxEf(b))[0]; if (am) cura(B, am, rolar(dd, B.rng).total, evs); return true; }
  if (id === 'ressurgir') { const n = H.slots.findIndex((x) => x > 0); if (n < 0 || c.forma > 0) return true; H.slots[n]--; c.forma = 1; evs.push(msg('Ressurgimento Selvagem: +1 Forma Selvagem.')); return true; }
  if (id === 'recupNat') { if (H.acoes <= 0 || c.recupNat <= 0) return true; gasta('acao'); c.recupNat--; let orc = Math.ceil(L / 2); const rest = []; for (let n = Math.min(5, H.slots.length); n >= 1; n--) { const max = recMaxSlots(B, n); while (orc >= n && H.slots[n - 1] < max) { H.slots[n - 1]++; orc -= n; rest.push(n); } } evs.push(msg(rest.length ? `Recuperação Natural: ${rest.map((n) => n + 'º').join(', ')}.` : 'Nada a recuperar.', 'spell')); return true; }
  if (id === 'inata') { if (H.bonus <= 0 || H.conds.inata) return true; if (c.inata > 0) c.inata--; else if (L >= 7 && c.pf >= 2) c.pf -= 2; else return true; gasta('bonus'); H.conds.inata = 10; evs.push({ t: 'cond', id: H.id, cond: 'inata', on: true }); evs.push(msg('Feitiçaria Inata: sua magia transborda.', 'spell')); return true; }
  if (id.startsWith('criar')) { const n = +id.slice(5); const custo = [2, 3, 5, 6, 7][n - 1]; if (H.bonus <= 0 || c.pf < custo) return true; gasta('bonus'); c.pf -= custo; H.slots[n - 1] = (H.slots[n - 1] || 0) + 1; evs.push(msg(`Fonte de Magia: novo espaço de ${n}º círculo.`, 'spell')); return true; }
  if (id.startsWith('converter')) { const n = +id.slice(9); if (!(H.slots[n - 1] > 0)) return true; H.slots[n - 1]--; c.pf = Math.min((B.s.recursosMax.cont.pf || 20), c.pf + n); evs.push(msg(`Fonte de Magia: +${n} pontos de feitiçaria.`, 'spell')); return true; }
  if (id.startsWith('meta_')) { const k = id.slice(5); H.metaProx = H.metaProx === k ? null : k; evs.push(msg(H.metaProx ? `${C5.METAMAGIAS[k].n} na próxima magia.` : 'Metamagia cancelada.')); return true; }
  if (id === 'vigor') { if (H.acoes <= 0) return true; gasta('acao'); H.tmpHp = Math.max(H.tmpHp || 0, 8); evs.push(msg('Vigor Ínfero: 8 PV temporários.', 'heal')); return true; }
  if (id === 'gmistico') { H.conds.golpeMistico = !H.conds.golpeMistico; evs.push(msg(H.conds.golpeMistico ? 'Golpe Místico preparado.' : 'Golpe Místico desligado.')); return true; }
  if (id === 'inferno') { H.conds.infernoPronto = !H.conds.infernoPronto; evs.push(msg(H.conds.infernoPronto ? 'Lançar no Inferno preparado.' : 'Lançar no Inferno desligado.')); return true; }
  if (id === 'inspirar') { if (H.bonus <= 0 || c.insp <= 0 || !alvo || alvo.eq !== H.eq || alvo === H) return true; gasta('bonus'); c.insp--; alvo.inspDado = C5.esc('bardo', 'inspiration', L) || 6; evs.push(msg(`${alvo.nome} recebe Inspiração de Bardo (d${alvo.inspDado}).`, 'spell')); return true; }
  if (id === 'recordar') { if (c.recordar <= 0) return true; c.recordar--; H.gratisProx = 4; evs.push(msg('Magia Recordada: a próxima magia (até 4º) não gasta espaço.', 'spell')); return true; }
  return false;
}
const ANCESTRAIS_DANO = { fogo: 'fogo', raio: 'elétrico', veneno: 'veneno', gelo: 'gelo', acido: 'ácido' };
function usarItem(B, u, idx, alvo, evs) {
  const slot = B.inv[idx]; if (!slot || slot.n <= 0) return false; const it = ITENS[slot.id]; if (!it || it.tipo !== 'consumivel') return false;
  if (it.cura) { const a = alvo && alvo.eq === 'j' && cheb(alvo, u) <= 1 ? alvo : u; evs.push(msg(`Você usa ${it.nome}.`, 'heal')); cura(B, a, rolar(it.cura, B.rng).total + (u.curaB || 0), evs); }
  else if (it.dano) { if (!alvo || cheb(alvo, u) > 6) { evs.push(msg('Escolha um alvo a até 6 casas.')); return false; } if (it.alvoTp && !it.alvoTp.some((t) => (alvo.tags || []).includes(t) || alvo.tp === t)) { evs.push(msg('Isso só faz efeito em mortos-vivos e ínferos.')); return false; } evs.push(msg(`Você arremessa ${it.nome}!`, 'hit')); evs.push({ t: 'atq', de: u.id, para: alvo.id, tipo: 'dist' }); const rol = rolar(it.dano, B.rng).total; const R = tilesCirculo(B, alvo.x, alvo.y, 1); const set = new Set(R.map(([x, y]) => K(x, y))); evs.push({ t: 'aoe', de: u.id, forma: 'circulo', tiles: R, dano: it.danoTipo || 'fogo', tx: alvo.x, ty: alvo.y }); for (const a of B.un.filter((x) => x.vivo && !x.saiu && set.has(K(x.x, x.y)) && x !== u)) dano(B, a, a === alvo ? rol : Math.floor(rol / 2), it.danoTipo, evs, false, u); }
  else if (it.magia) { const t = alvo || u; u.slots[it.nvMagia - 1] = (u.slots[it.nvMagia - 1] || 0) + 1; conjurar(B, u, it.magia, it.nvMagia, t.x, t.y, evs); }
  else if (it.fuga) { if (B.chefe) evs.push(msg('O chefe ignora a fumaça!')); else { u.fugiu = true; B.fim = 'fuga'; evs.push(msg('Você some em uma nuvem de pó.', 'flee')); } }
  else if (it.insp) { u.insp++; evs.push(msg('Você sente a inspiração fluindo.')); }
  else { evs.push(msg('Isso não pode ser usado em combate.')); return false; }
  slot.n--; B.usados.push(slot.id); return true;
}

// ---------- conversa: persuasão, intimidação, suborno, doma ----------
const falaDe = (u, tipo, B) => msg(`${u.nome}: "${linhasConversa(u.tmp, tipo, B.rng)}"`);
export const custoSuborno = (a) => { const T = TEMPERAMENTOS[a.tmp] || { sub: 1 }; return Math.max(10, Math.round((15 + (a.cr || 0) * 30) * (T.sub || 1))); };
export function opcoesConversa(B, alvo) {
  const H = B.h; const mod = H.M.CAR + H.prof; const out = []; if (!alvo || !alvo.vivo) return out;
  const racial = (k) => (H.raca && H.raca[k] ? 2 : 0); const T = TEMPERAMENTOS[alvo.tmp] || TEMPERAMENTOS.agressivo;
  const ferido = alvo.hp / alvo.hpMax; const base = 10 + Math.floor(alvo.cr / 2) + (alvo.dc || 0) + (alvo.chefe ? 5 : 0);
  if (alvo.racional) {
    out.push({ id: 'persuadir', rot: 'Persuadir', desc: alvo.chefe ? 'Chefes não se rendem, mas podem hesitar' : 'Apele ao bom senso e ao interesse dele', mod: mod + racial('persuadir'), dc: base - Math.floor((alvo.atitude || 0) / 25) });
    out.push({ id: 'intimidar', rot: 'Intimidar', desc: 'Mostre que o melhor é ir embora', mod: Math.max(H.M.CAR, H.M.FOR) + H.prof + racial('intimidar'), dc: Math.ceil(8 + alvo.cr + (ferido > 0.6 ? 3 : ferido < 0.35 ? -3 : 0) + T.susto + (alvo.chefe ? 4 : 0)) });
    const aceita = !alvo.chefe && T.sub > 0; out.push({ id: 'subornar', rot: 'Subornar', desc: aceita ? `Pagar ${custoSuborno(alvo)} PO para que ele vá embora` : 'Ele não se vende', mod: 99, dc: aceita ? 0 : 99, custo: custoSuborno(alvo) });
  }
  if ((alvo.tags || []).includes('fera') && !alvo.racional) out.push({ id: 'domar', rot: 'Domar', desc: 'Acalme a fera e ganhe um companheiro', mod: H.M.SAB + H.prof, dc: Math.ceil(11 + alvo.cr * 2 - (ferido < 0.5 ? 2 : 0)) });
  return out;
}
export function conversar(B, alvo, opcId, op2 = {}) {
  const H = B.h, evs = []; const livre = !!op2.livre; if ((!livre && H.acoes <= 0) || !alvo || !alvo.vivo || B.fim) return { evs, res: 'nada' };
  if (!livre && cheb(H, alvo) > 6) { evs.push(msg('Chegue mais perto para conversar.')); return { evs, res: 'nada' }; }
  const op = opcoesConversa(B, alvo).find((o) => o.id === opcId); if (!op) return { evs, res: 'nada' };
  if (!livre) H.acoes--; let res = 'falhou';
  if (opcId === 'subornar') {
    if (op.dc >= 99) { evs.push(falaDe(alvo, 'suborno', B)); alvo.conds.irritado = true; res = 'falhou'; }
    else if ((B.s.heroi.ouro || 0) < op.custo) { evs.push(msg('Você não tem ouro suficiente.')); if (!livre) H.acoes++; return { evs, res: 'nada' }; }
    else { B.s.heroi.ouro -= op.custo; B.subornou = (B.subornou || 0) + op.custo; evs.push(falaDe(alvo, 'suborno', B)); sair(B, alvo, 'subornado', evs); res = 'saiu'; }
  } else {
    let bonusG = B.socialBonus || 0; if (H.bf && H.bf.guia) { bonusG += rolar('1d4', B.rng).total; removerBuff(B, H, 'guia', evs, true); }
    const r = d20(B.rng); const tot = r + op.mod + bonusG; const crit = r === 20; const ok = crit || (r !== 1 && tot >= op.dc);
    evs.push({ t: 'teste', alvo: alvo.id, rolagem: r, total: tot, dc: op.dc, ok, tipo: opcId });
    if (ok) {
      if (opcId === 'persuadir') {
        if (alvo.chefe) { alvo.conds.pacificado = 2; res = 'abalado'; evs.push(falaDe(alvo, 'ok', B)); evs.push(msg(`${alvo.nome} hesita... mas não vai abandonar o posto.`)); }
        else { alvo.atitude += 40 + Math.max(0, tot - op.dc) * 3 + (crit ? 25 : 0); evs.push(falaDe(alvo, 'ok', B));
          if (alvo.atitude >= 100 && alvo.recrutavel) { converter(B, alvo, evs, 'convertido'); res = 'convertido'; }
          else if (alvo.atitude >= 60) { sair(B, alvo, 'rendeu', evs); res = 'rendeu'; evs.push(msg(`${alvo.nome} baixa as armas e se rende.`)); }
          else { alvo.conds.pacificado = 2; res = 'abalado'; evs.push(msg(`${alvo.nome} hesita e abaixa a guarda...`)); } }
      } else if (opcId === 'intimidar') {
        if (alvo.tmp === 'fanatico' || alvo.chefe) { alvo.conds.amedrontado = 2; res = 'abalado'; evs.push(falaDe(alvo, 'medo', B)); evs.push(msg(`${alvo.nome} treme, mas segue lutando!`)); }
        else { evs.push(falaDe(alvo, 'medo', B)); sair(B, alvo, 'fugiu', evs); res = 'fugiu'; evs.push(msg(`${alvo.nome} larga tudo e foge!`)); }
      } else if (opcId === 'domar') { converter(B, alvo, evs, 'domado'); alvo.recrutavel = true; res = 'domado'; }
    } else { alvo.paciencia--; alvo.conds.irritado = true; res = 'falhou'; evs.push(falaDe(alvo, opcId === 'intimidar' ? 'desacato' : 'no', B)); if (opcId === 'intimidar') alvo.atitude = Math.max(0, alvo.atitude - 20); if (opcId === 'domar') evs.push(msg('A fera se irrita com a tentativa.')); }
  }
  checaFim(B, evs); return { evs, res };
}
function sair(B, u, como, evs) { u.saiu = true; B.baixas.push({ id: u.id, nome: u.nome, mon: u.mono, como, u }); evs.push({ t: 'sai', id: u.id, como }); }

// ---------- turnos ----------
function iniciaTurno(B, u, evs) {
  for (const k of Object.keys(u.bf || {})) if (u.bf[k].ef.tmp1) removerBuff(B, u, k, evs);
  if (u.invocado && u.dur !== null && u.dur !== undefined) { if (u.dur <= 0) { u.saiu = true; evs.push({ t: 'sai', id: u.id, como: 'dissipou' }); evs.push(msg(`${u.nome} se dissipa.`)); return; } u.dur--; }
  u.acoes = 1; u.bonus = 1; u.reacao = 1; u.movRest = Math.max(1, (u.vel || 6) - (u.conds.lento ? Math.floor(u.vel / 2) : 0)) + bfSoma(u, 'vel'); if (u.conds.acelerado) { u.acoes = 2; u.movRest *= 2; } if (u.conds.contido) u.movRest = 0; if (u.conds.desacel) u.movRest = Math.max(1, u.movRest - 2); if (u.conds.caido) { u.conds.caido = false; u.movRest = Math.max(1, Math.floor(u.movRest / 2)); evs.push({ t: 'cond', id: u.id, cond: 'caido', on: false }); evs.push(msg(`${u.nome} se levanta.`)); } if (u.heroi) { if (u.derrubado) { u.derrubado = false; u.movRest = Math.max(1, Math.floor(u.movRest / 2)); } if (u.preso) { const rs = d20(B.rng) + Math.max(u.M.FOR, u.M.DES); if (rs >= u.preso) { u.preso = 0; evs.push(msg('Você se desvencilha!')); } else { u.movRest = 0; evs.push(msg('Você continua agarrado.')); } } } u.desengajou = false; u.furtivoUsado = false; u.conds.descuidadoAtivo = false; u.esq = false;
  if (u.heroi) { u.turno = {}; inicioTurnoClasse(B, u, evs); u.cleaveUsado = false; u.nickUsado = false; if (u.vex && --u.vex.n <= 0) u.vex = null; for (const e of B.un) if (e.eq !== u.eq) { e.conds.sap = false; e.conds.desacel = false; } if (u.regen && u.hp < hpMaxEf(u)) cura(B, u, Math.min(u.regen, hpMaxEf(u) - u.hp), evs); u.conds.esquivando = false; if (u.conds.descuidado) u.conds.descuidado = false;
    if (u.conds.armaEsp && !B.fim) { const alvo = inimigosDe(B, u).filter((e) => cheb(e, u) <= 6 && temLOS(B, u, e)).sort((a, b) => cheb(a, u) - cheb(b, u))[0]; if (alvo) { const r = d20(B.rng); if (r + u.atqMagia >= alvo.ca || r === 20) { evs.push(msg('A Arma Espiritual golpeia!', 'hit')); dano(B, alvo, rolar(`1d8+${u.modConj}`, B.rng, r === 20).total, 'força', evs, r === 20, u); } else evs.push(msg('A Arma Espiritual erra.', 'miss')); } } }
  else { u.conds.esquivando = false; u.conds.expostoVant = false; for (const k of ['pacificado', 'amedrontado', 'paralisado', 'atordoado', 'contido', 'cego', 'maldito', 'enfraquecido', 'confuso', 'silenciado', 'banido', 'envenenado', 'luzfada', 'perde']) if (u.conds[k] > 0) { u.conds[k]--; if (!u.conds[k]) { evs.push({ t: 'cond', id: u.id, cond: k, on: false }); if (k === 'banido') { const q = livreProximo(B, u.x, u.y, 4); u.x = q.x; u.y = q.y; evs.push(msg(`${u.nome} reaparece!`)); } } } }
}
// avança a ordem de iniciativa até o próximo turno do herói (ou fim do combate)
export function avancar(B, evs = []) {
  let guard = 0;
  while (!B.fim && guard++ < 400) {
    const u = ativo(B); if (!u) { B.i = 0; continue; } if (!u.vivo || u.saiu) { passaVez(B); continue; }
    if (u.heroi && B.turnoIniciado === u.id + ':' + B.rodada) return evs; // já é a vez dele (aguardando comandos)
    B.turnoIniciado = u.id + ':' + B.rodada; evs.push({ t: 'turno', id: u.id, rodada: B.rodada }); iniciaTurno(B, u, evs);
    if (B.fim) break;
    if (u.heroi) { if (u.perdeTurno) { u.perdeTurno = false; evs.push(msg('Você está paralisado e perde o turno!')); u.acoes = 0; u.movRest = 0; passaVez(B); continue; } return evs; }
    turnoIA(B, u, evs); if (B.fim) break; passaVez(B);
  }
  return evs;
}
function passaVez(B) { B.i++; if (B.i >= B.ordem.length) { B.i = 0; B.rodada++; for (const [k, w] of B.paredes) if (w.exp !== null && w.exp <= B.rodada) B.paredes.delete(k); for (const u of B.un) if (u.vivo && u.eq === 'm' && u.esp && u.esp.sopro && !u.sopro && !(u.tags || []).includes('humanoide') && B.rng() < 0.33) u.sopro = true; } B.turnoIniciado = null; }
export function fimTurno(B) { const evs = []; if (B.fim || ativo(B) !== B.h) return evs; passaVez(B); avancar(B, evs); return evs; }

// ---------- IA de monstros e aliados ----------
function pontuaAlvo(B, u, e) { let s = -cheb(u, e) * 2; if (e.heroi) s += 2; s += (1 - e.hp / hpMaxEf(e)) * 3; if (incapaz(e)) s += 1; return s; }
function turnoIA(B, u, evs) {
  const esp = u.esp || {}; if (u.saiu || !u.vivo || u.conds.banido > 0 || u.isca) return;
  if (u.conds.surpreso) { u.conds.surpreso = false; evs.push(msg(`${u.nome} foi pego de surpresa.`)); return; }
  if (u.conds.dormindo) { evs.push(msg(`${u.nome} dorme.`)); return; }
  if (u.conds.paralisado > 0 || u.conds.atordoado > 0) { evs.push(msg(`${u.nome} está ${u.conds.atordoado > 0 ? 'atordoado' : 'paralisado'} e não age.`)); return; }
  if (u.conds.perde > 0) { u.conds.perde--; evs.push(msg(`${u.nome} perde o turno.`)); return; }
  if (u.conds.confuso > 0) { const rc = Math.ceil(B.rng() * 10); if (rc <= 6) { evs.push(msg(`${u.nome} está confuso e não age.`)); return; } if (rc <= 8) { const perto = B.un.filter((x) => emCena(x) && x !== u && cheb(x, u) <= (u.atq[0] ? u.atq[0].alc : 1)).sort((a, b) => cheb(a, u) - cheb(b, u))[0]; evs.push(msg(`${u.nome}, confuso, ataca quem estiver perto!`)); if (perto && u.atq[0]) ataqueUnidade(B, u, u.atq[0], perto, evs); return; } }
  u.rodada++;
  if (esp.regen && u.hp < u.hpMax && !u.queimou) { const n = Math.min(esp.regen, u.hpMax - u.hp); u.hp += n; evs.push({ t: 'cura', id: u.id, n }); } u.queimou = false;
  const H = B.h;
  if (u.eq === 'm') {
    if (H.conds.nimbo > 0 && cheb(H, u) <= 6 && H.vivo) { evs.push(msg('O Halo Sagrado queima o inimigo.')); dano(B, u, Math.max(1, H.M.CAR + H.prof), 'radiante', evs, false, H); if (!u.vivo) return; }
    if (H.conds.guardioes && cheb(H, u) <= 2) { const d = rolar('3d8', B.rng).total; const passou = salvar(B, u, H.cd, 'SAB', evs, {}); dano(B, u, passou ? Math.floor(d / 2) : d, 'radiante', evs, false, H); evs.push(msg('Guardiões Espirituais ferem o inimigo.')); if (!u.vivo) return; }
    if (esp.presenca && u.rodada === 1 && !H.medoUsado) { H.medoUsado = true; if (!salvar(B, H, esp.presenca.dc, 'SAB', evs, { medo: true })) { H.letargia = Math.min(5, H.letargia + 2); evs.push(msg(`A presença de ${u.nome} paralisa sua coragem (−2 em ataques).`, 'spell')); } }
    if (esp.letargia && cheb(H, u) <= 6) { const r = d20(B.rng) + H.M.CON + (H.conds.bencao ? 2 : 0); if (r < esp.letargia.dc) { H.letargia = Math.min(5, H.letargia + 1); evs.push(msg('A Aura de Letargia pesa em seus músculos (−1 em ataques).')); } }
    if (esp.inercia && u.rodada % esp.inercia.cada === 0 && cheb(H, u) <= 8) { const r = d20(B.rng) + H.M.CON; if (r < esp.inercia.dc) { H.perdeTurno = true; evs.push(msg('INÉRCIA! O tempo congela ao seu redor...', 'spell')); } else evs.push(msg('Você resiste à Inércia!')); }
    if (esp.olhar && cheb(H, u) <= 7 && temLOS(B, u, H)) { const r = d20(B.rng) + H.M.CON; if (r < esp.olhar.dc) { H.perdeTurno = true; evs.push(msg('O olhar petrifica seus músculos!')); } }
    if (u.conds.pacificado > 0) { evs.push(msg(`${u.nome} hesita e não ataca.`)); return; }
  }
  // fuga por covardia / medo
  const frac = u.hp / hpMaxEf(u);
  if (u.conds.amedrontado > 0 || (u.eq === 'm' && u.racional && (u.arq === 'covarde' || u.tmp === 'covarde') && frac < 0.3 && !u.chefe)) { fugirDe(B, u, evs); return; }
  const alvos = inimigosDe(B, u); if (!alvos.length) return;
  // sopro / magia em área
  if (esp.sopro && u.sopro && B.rng() < 0.6) { if (sopro(B, u, alvos, evs)) { u.sopro = false; return; } }
  const dist = u.atq.length && u.atq.every((a) => a.alc > 1);
  const alc = dist ? Math.max(...u.atq.map((a) => a.alc)) : 1;
  // escolhe alvo
  let alvo = alvos.slice().sort((a, b) => pontuaAlvo(B, u, b) - pontuaAlvo(B, u, a))[0]; if (u.eq === 'm' && u.rodada === 1 && B.rng() < 0.5) alvo = H;
  if (u.eq === 'm') { const iscas = alvos.filter((x) => x.isca); if (iscas.length && B.rng() < 0.55) alvo = iscas.sort((a, b) => cheb(a, u) - cheb(b, u))[0]; }
  const cadaAtq = () => u.atq.filter((a) => cheb(u, alvo) <= a.alc && (a.alc === 1 || temLOS(B, u, alvo)));
  // mover
  if (cadaAtq().length === 0) irAte(B, u, alvo, alc, dist, evs);
  if (!alvo.vivo) return;
  let ataques = cadaAtq(); if (!ataques.length && u.movRest <= 0) { /* sem alcance */ }
  if (!ataques.length) { // tenta corrida
    irAte(B, u, alvo, alc, dist, evs, true); ataques = cadaAtq();
  }
  for (const a of ataques) { if (B.fim || !alvo.vivo || !u.vivo) break; ataqueUnidade(B, u, a, alvo, evs); }
  // arqueiro que está colado se afasta se sobra movimento
  void dist;
}
function irAte(B, u, alvo, alc, dist, evs, corrida = false) {
  if (corrida) u.movRest += u.vel; const R = alcance(B, u, u.movRest); let melhor = null, bs = -1e9;
  const emAlc = (x, y) => cheb({ x, y }, alvo) <= alc && (alc <= 1 || temLOS(B, { x, y }, alvo));
  for (const [k, d] of R.dist) { const x = Math.floor(k / 1000), y = k % 1000; if (d > 0 && unidadeEm(B, x, y)) continue; let s = 0;
    if (emAlc(x, y)) { s += 50 - d * 0.5; if (dist) { const dd = cheb({ x, y }, alvo); s += Math.min(dd, 5) * 1.5; const adj = inimigosDe(B, u).filter((e) => cheb(e, { x, y }) <= 1).length; s -= adj * 6; } else { const flanco = aliadosDe(B, u).some((a) => cheb(a, alvo) <= 1); s += flanco ? 2 : 0; } }
    else s = -cheb({ x, y }, alvo) * 2 - d * 0.1;
    if (s > bs) { bs = s; melhor = [x, y]; } }
  if (!melhor || (melhor[0] === u.x && melhor[1] === u.y)) return;
  const cam = caminhoAte(R, u, melhor[0], melhor[1]); if (!cam) return; const passos = [];
  for (const [nx, ny] of cam) { provocar(B, u, { x: u.x, y: u.y }, { x: nx, y: ny }, evs); if (!u.vivo || B.fim) break; u.x = nx; u.y = ny; u.movRest--; passos.push([nx, ny]); }
  if (passos.length) evs.push({ t: 'mov', id: u.id, caminho: passos });
}
function fugirDe(B, u, evs) {
  const R = alcance(B, u, u.movRest + (u.vel || 6)); const ini = inimigosDe(B, u); let melhor = null, bs = -1;
  for (const [k, d] of R.dist) { const x = Math.floor(k / 1000), y = k % 1000; if (d > 0 && unidadeEm(B, x, y)) continue; const s = Math.min(...ini.map((e) => cheb(e, { x, y }))); if (s > bs) { bs = s; melhor = [x, y]; } }
  if (melhor && (melhor[0] !== u.x || melhor[1] !== u.y)) { const cam = caminhoAte(R, u, melhor[0], melhor[1]); if (cam) { u.x = melhor[0]; u.y = melhor[1]; evs.push({ t: 'mov', id: u.id, caminho: cam }); } }
  if (u.eq === 'm' && u.conds.amedrontado <= 0 && bs >= 7) { u.saiu = true; B.baixas.push({ id: u.id, nome: u.nome, mon: u.mono, como: 'fugiu', u }); evs.push({ t: 'sai', id: u.id, como: 'fugiu' }); evs.push(msg(`${u.nome} foge da luta!`)); checaFim(B, evs); }
  else evs.push(msg(`${u.nome} recua com medo.`));
}
function sopro(B, u, alvos, evs) {
  const sp = u.esp.sopro; if (u.conds.silenciado > 0 && /bola|raio|magia|rajada/i.test(sp.n || '')) return false; const alvo = alvos.slice().sort((a, b) => pontuaAlvo(B, u, b) - pontuaAlvo(B, u, a))[0]; const forma = sp.forma || (/bola/i.test(sp.n) ? 'bola' : 'cone'); const bola = forma === 'bola'; const len = sp.tam ? Math.min(6, Math.max(3, Math.round(sp.tam * 0.7))) : (u.cr >= 10 ? 5 : 4); const raio = sp.tam ? Math.max(1, Math.round(sp.tam / 2)) : 2;
  let area; if (bola) { if (cheb(u, alvo) > 8) return false; area = { tiles: tilesCirculo(B, alvo.x, alvo.y, raio), tx: alvo.x, ty: alvo.y }; } else if (forma === 'linha') { if (cheb(u, alvo) > len + 1) return false; area = { tiles: tilesLinha(B, u, alvo.x, alvo.y, len), tx: alvo.x, ty: alvo.y }; } else { if (cheb(u, alvo) > len + 1) return false; area = { tiles: tilesCone(B, u, alvo.x, alvo.y, len), tx: alvo.x, ty: alvo.y }; }
  const set = new Set(area.tiles.map(([x, y]) => K(x, y))); const atingidos = B.un.filter((x) => x.vivo && !x.saiu && x !== u && set.has(K(x.x, x.y))); if (!atingidos.some((x) => x.eq !== u.eq)) return false;
  if (bola && contramagia(B, u, sp, evs)) return true;
  evs.push(msg(`${u.nome} usa ${sp.n}!`, 'spell')); evs.push({ t: 'aoe', de: u.id, forma: bola ? 'circulo' : forma === 'linha' ? 'linha' : 'cone', tiles: area.tiles, dano: sp.t, tx: area.tx, ty: area.ty });
  const rol = Math.round(rolar(sp.d, B.rng).total * (u.dm || 1));
  for (const a of atingidos) { if (a.eq === u.eq) continue; const evasao = a.heroi && a.cls === 'ladino' && a.L >= 7 && sp.atr === 'DES'; const passou = salvar(B, a, sp.dc, sp.atr, evs, { magico: bola }); dano(B, a, evasao ? (passou ? 0 : Math.floor(rol / 2)) : passou ? (sp.meio === false ? 0 : Math.floor(rol / 2)) : rol, sp.t, evs, false, u); if (B.fim) break; }
  return true;
}

// ---------- IA do herói (botão Auto e simulação) ----------
function melhorCirculo(B, u, id) {
  const g = geoDe(id); let melhor = null, bs = 0;
  for (const m of mirasValidas(B, u, id)) { const a = areaMagia(B, u, id, m.x, m.y); let s = 0; for (const x of a.unidades) s += x.eq === u.eq ? -(x.heroi ? 6 : 3) : 1 + Math.min(1, x.hp / 30); if (s > bs) { bs = s; melhor = { x: m.x, y: m.y, s }; } }
  void g; return melhor;
}
export function iaHeroi(B) { // devolve a próxima ação (ou null para encerrar o turno)
  const H = B.h; if (H.acoes <= 0 && H.bonus <= 0) return null; const inim = vivos(B, 'm').filter((e) => !e.conds.pacificado || true); if (!inim.length) return null;
  const mags = magiasDoHeroi(B), acts = acoesHeroi(B).filter((a) => podeAgir(B, a)), ids = acts.map((a) => a.id);
  const alvoPerto = inim.slice().sort((a, b) => cheb(a, H) - cheb(b, H))[0]; const pot = B.inv.findIndex((x) => x.n > 0 && ITENS[x.id] && ITENS[x.id].cura);
  const hpf = H.hp / hpMaxEf(H);
  if (hpf < 0.35 && pot >= 0 && H.acoes > 0) return { id: 'item', idx: pot };
  if (hpf < 0.4 && ids.includes('folego')) return { id: 'folego' };
  if (hpf < 0.4 && ids.includes('maos')) return { id: 'maos', alvo: 'h' };
  if (ids.includes('furia') && cheb(alvoPerto, H) <= 8) return { id: 'furia' };
  if (ids.includes('ardil') && H.cls === 'ladino' && H.bonus > 0 && !H.conds.vant && cheb(alvoPerto, H) <= H.movRest + 1) return { id: 'ardil' };
  if (H.cls === 'patrulheiro' && !H.conc && H.bonus > 0) { const hm = mags.find((x) => /Hunter's Mark/.test(x.en || '') && x.circulos.length); const alvo = inim.filter((e) => cheb(e, H) <= 12 && temLOS(B, H, e)).sort((a, b) => b.hp - a.hp)[0]; if (hm && alvo) return { id: 'magia', magia: hm.id, nv: hm.circulos[0], x: alvo.x, y: alvo.y }; }
  if (H.cls === 'monge' && H.acoes <= 0 && H.bonus > 0) { const adj = inim.filter((e) => cheb(e, H) <= 1).sort((a, b) => a.hp - b.hp)[0]; if (adj) return { id: ids.includes('rajada') ? 'rajada' : 'golpe', alvo: adj.id }; }
  if (hpf < 0.4 && ids.includes('integridade')) return { id: 'integridade' };
  if (H.acoes === 1 && ids.includes('surto') && alvoPerto.hp > 20) return { id: 'surto' };
  if (H.acoes <= 0) return null;
  if (['clerigo', 'mago', 'bardo', 'druida', 'feiticeiro', 'bruxo'].includes(H.cls) && !H.conds.furia && !H.forma) {
    if (['clerigo', 'bardo', 'druida'].includes(H.cls)) { const fer = [H, ...aliadosDe(B, H)].filter((a) => a.hp < hpMaxEf(a) * 0.45).sort((a, b) => a.hp / hpMaxEf(a) - b.hp / hpMaxEf(b))[0]; if (fer) { const cur = mags.filter((x) => x.tipo === 'cura' && x.circulos.length && !x.bonus && x.geo.f === 'aliado').sort((a, b) => b.nv - a.nv)[0]; if (cur && cheb(fer, H) <= 1) return { id: 'magia', magia: cur.id, nv: cur.circulos[0], x: fer.x, y: fer.y }; } }
    if (!B.un.some((q) => q.invocado && q.vivo && !q.saiu) && (alvoPerto.hp > 25 || B.chefe)) { const iv = mags.filter((x) => x.tipo === 'invoca' && x.mon && !x.isca && !['s_mage_hand', 's_owl', 's_mastiff'].includes(x.mon) && x.circulos.length).sort((a, b) => b.nv - a.nv)[0]; if (iv) return { id: 'magia', magia: iv.id, nv: iv.circulos[0], x: H.x, y: H.y }; }
    if (H.cls === 'clerigo') { const g = mags.find((x) => x.id === 'guardioes' && x.circulos.length); if (g && !H.conds.guardioes && (alvoPerto.hp > 25 || B.chefe)) return { id: 'magia', magia: 'guardioes', nv: g.circulos[0], x: H.x, y: H.y }; const a = mags.find((x) => x.id === 'arma_esp' && x.circulos.length); if (a && !H.conds.armaEsp && H.bonus > 0 && (alvoPerto.hp > 25 || B.chefe)) return { id: 'magia', magia: 'arma_esp', nv: a.circulos[0], x: H.x, y: H.y }; }
    const dmg = mags.filter((x) => ['salva', 'atq', 'auto'].includes(x.tipo) && x.nv > 0 && x.circulos.length).sort((a, b) => b.nv - a.nv);
    for (const sp of dmg) { if (!(alvoPerto.hp > 18 || B.chefe || inim.length > 1)) break; if (sp.geo.f === 'circulo' || sp.geo.f === 'cone' || sp.geo.f === 'linha') { const m = melhorCirculo(B, H, sp.id); if (m && m.s >= 1.8) return { id: 'magia', magia: sp.id, nv: sp.circulos[0], x: m.x, y: m.y }; } else { const alvo = inim.filter((e) => cheb(e, H) <= sp.geo.alc && temLOS(B, H, e)).sort((a, b) => b.hp - a.hp)[0]; if (alvo) return { id: 'magia', magia: sp.id, nv: sp.circulos[0], x: alvo.x, y: alvo.y }; } }
    const can = mags.filter((x) => x.nv === 0 && ['atq', 'salva'].includes(x.tipo)).sort((a, b) => (b.id === 'm_eldritch_blast') - (a.id === 'm_eldritch_blast'))[0]; if (can) { const alvo = inim.filter((e) => cheb(e, H) <= 8 && temLOS(B, H, e)).sort((a, b) => a.hp - b.hp)[0]; if (alvo) return { id: 'magia', magia: can.id, nv: 0, x: alvo.x, y: alvo.y }; }
  }
  if (H.cls === 'paladino') { const f = mags.find((x) => x.id === 'favor' && x.circulos.length); if (f && !H.conds.favor && B.chefe && H.bonus > 0) return { id: 'magia', magia: 'favor', nv: f.circulos[0], x: H.x, y: H.y }; }
  const alc = alcanceArma(H); const alvos = alvosAtaque(B, H, alc);
  if (alvos.length) { const alvo = alvos.sort((a, b) => a.hp - b.hp)[0]; const sm = acts.filter((a) => a.id.startsWith('smite')).pop(); if (H.cls === 'paladino' && sm && alvo.hp > 25) return { id: sm.id, alvo: alvo.id }; return { id: 'atacar', alvo: alvo.id }; }
  return { id: 'mover', alvo: alvoPerto.id };
}
export function aproximar(B, u, alvo, alc) { // move o herói em direção ao alvo até ficar ao alcance; devolve evs
  const R = alcance(B, u, u.movRest); let melhor = null, bs = 1e9;
  for (const [k, d] of R.dist) { const x = Math.floor(k / 1000), y = k % 1000; if (d > 0 && unidadeEm(B, x, y)) continue; const dd = cheb({ x, y }, alvo); const ok = dd <= alc && (alc <= 1 || temLOS(B, { x, y }, alvo)); const adj = inimigosDe(B, u).filter((e) => cheb(e, { x, y }) <= 1 && e !== alvo).length; const s = (ok ? 0 : 100) + dd * (alc > 1 ? -0.3 : 1) + d * 0.2 + adj * (alc > 1 ? 4 : 0.5) + (alc > 1 && dd < 3 ? 6 : 0); if (s < bs) { bs = s; melhor = [x, y]; } }
  if (!melhor || (melhor[0] === u.x && melhor[1] === u.y)) return []; return moverHeroi(B, melhor[0], melhor[1]);
}
export function turnoAutoHeroi(B, evs = []) {
  let guard = 0; const H = B.h;
  while (!B.fim && ativo(B) === H && guard++ < 16) {
    const a = iaHeroi(B); if (!a) break;
    if (a.id === 'mover') { const alvo = porId(B, a.alvo); const alc = alcanceArma(H); const antes = H.movRest; evs.push(...aproximar(B, H, alvo, alc)); if (H.movRest === antes) { if (H.acoes > 0 && H.cont && H.acoes === 1 && !H.dashed) { H.dashed = true; evs.push(...agir(B, { id: 'correr' })); evs.push(...aproximar(B, H, alvo, alc)); if (alvosAtaque(B, H, alc).length === 0) break; } else break; } continue; }
    if (a.id === 'atacar' || a.id.startsWith('smite')) { const alvo = porId(B, a.alvo); if (alcanceArma(H) > 1 && cheb(alvo, H) <= 1) { /* arqueiro colado: tenta recuar antes */ const R = alcance(B, H, H.movRest); let melhor = null, bs = -1; for (const [k] of R.dist) { const x = Math.floor(k / 1000), y = k % 1000; if (unidadeEm(B, x, y) && !(x === H.x && y === H.y)) continue; const s = Math.min(...inimigosDe(B, H).map((e) => cheb(e, { x, y }))); if (s > bs) { bs = s; melhor = [x, y]; } } if (melhor && bs >= 3 && !H.desengajou) { H.desengajou = true; evs.push(...moverHeroi(B, melhor[0], melhor[1])); } } }
    const r = agir(B, a); evs.push(...r); if (!r.length && (a.id !== 'atacar')) break;
  }
  H.dashed = false; return evs;
}
// ---------- simulação headless ----------
export function simular(s, inimigos, g, rng, opts = {}) {
  const { B } = novaBatalha(s, inimigos, g, { rng, ...opts }); let t = 0;
  while (!B.fim && t++ < 120) { if (ativo(B) !== B.h) { avancar(B, []); continue; } turnoAutoHeroi(B, []); if (!B.fim) fimTurno(B); }
  return B;
}
