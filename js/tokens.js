// Tokens em vista superior (estilo dnd5e): herói e NPCs são montados por camadas webp (cores da personalização aplicadas por
// multiplicação); monstros usam um token pré-pintado por criatura. Sem animação de andar: o token só gira para onde olha.
// Se alguma imagem ainda não carregou (ou falhou), as funções devolvem null e o jogo usa o sprite antigo como reserva.
import { RACAS, KITS } from './cosmeticos.js';
import { MONSTROS } from './srd.js';
import { CAEORA } from './dados/tokcaeora.js';
import { comporTd, selecaoTd } from './tokpintado.js';
export const temTokenPintado = (m) => { const id = idToken(m); return !!id && CAEORA.has(id); };

const BASE = 'assets/tokens/';
const IMG = new Map();
function carregar(caminho) {
  let e = IMG.get(caminho);
  if (!e) { const img = new Image(); e = { img, ok: false, erro: false }; img.onload = () => { e.ok = true; }; img.onerror = () => { e.erro = true; }; img.decoding = 'async'; img.src = caminho; IMG.set(caminho, e); }
  return e;
}
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---------- pré-carga ----------
export function precarregarHeroi() { /* v15: o token do herói é o pintado (assets/tokens/td), carregado sob demanda */ }


// Sombra projetada pela própria silhueta (sem moldura, sem disco): o token é só o personagem.
export function comSombraSilhueta(src, dx = 4, dy = 5, a = 0.32) {
  const w = src.width, h = src.height, o = cv(w, h), x = o.getContext('2d'); const s = cv(w, h), sc = s.getContext('2d');
  sc.drawImage(src, 0, 0); sc.globalCompositeOperation = 'source-in'; sc.fillStyle = `rgba(8,5,16,${a})`; sc.fillRect(0, 0, w, h);
  x.drawImage(s, dx, dy); x.drawImage(src, 0, 0); return o;
}

// ---------- v19: herói e NPCs em vista de cima de verdade ----------
// Mesma família de arte dos monstros (pintados, contorno escuro, visão ortográfica de cima): uma base humanoide por classe/armadura,
// com a pele e a cor principal da roupa trocadas por máscaras de matiz (como as "partes recoloríveis" dos tokens da Forgotten Adventures).
export const ESTILO_TOKEN = { v: 'topo' }; // 'topo' (vista de cima pintada) | 'boneco' (peças montáveis, vista frontal)
const TOPO_CLS = { guerreiro: { pesada: ['knight', 'veteran'], media: ['veteran', 'guard'], leve: ['guard', 'bandit_captain'], _: ['veteran', 'guard'] }, paladino: { _: ['knight', 'veteran'] }, barbaro: { _: ['berserker', 'tribal_warrior'] },
  ladino: { _: ['spy', 'assassin', 'bandit'] }, bardo: { _: ['noble', 'spy'] }, mago: { _: ['mage', 'archmage'] }, feiticeiro: { _: ['archmage', 'mage'] }, bruxo: { _: ['cult_fanatic', 'cultist'] },
  clerigo: { pesada: ['priest'], media: ['priest', 'acolyte'], _: ['acolyte', 'priest'] }, druida: { _: ['druid'] }, patrulheiro: { _: ['scout'] }, monge: { _: ['tribal_warrior', 'commoner'] } };
export const TOPO_BASES = ['knight', 'veteran', 'guard', 'bandit_captain', 'berserker', 'tribal_warrior', 'thug', 'spy', 'assassin', 'bandit', 'noble', 'mage', 'archmage', 'cult_fanatic', 'cultist', 'priest', 'acolyte', 'druid', 'scout', 'commoner'];
export const urlTopo = (id) => `${BASE}mon/${id}.webp`;
export function baseTopo(ap = {}, vis = {}) {
  if (ap.topo && TOPO_BASES.includes(ap.topo)) return ap.topo; if (vis.topo) return vis.topo;
  const t = TOPO_CLS[vis.cls] || TOPO_CLS.guerreiro; const l = t[vis.cat] || t._; return l[(ap.estilo | 0) % l.length];
}
const rgbDe = (h) => { const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})/i.exec(String(h || '')); return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : null; };
function hsv(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return [h, mx ? d / mx : 0, mx / 255]; }
function rgbHsv(h, s, v) { const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c; let r, g, b; if (h < 60) [r, g, b] = [c, x, 0]; else if (h < 120) [r, g, b] = [x, c, 0]; else if (h < 180) [r, g, b] = [0, c, x]; else if (h < 240) [r, g, b] = [0, x, c]; else if (h < 300) [r, g, b] = [x, 0, c]; else [r, g, b] = [c, 0, x]; return [(r + m) * 255, (g + m) * 255, (b + m) * 255]; }
const dHue = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const sm = (a, b, t) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
// ocupação do desenho no quadro (maior lado do recorte opaco ÷ lado): normaliza o tamanho na tela
function ocupacao(img) { const W = img.width, H = img.height, c = cv(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) if (d[(y * W + i) * 4 + 3] > 60) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; } return x1 < 0 ? 1 : Math.max(x1 - x0 + 1, y1 - y0 + 1) / Math.max(W, H); }
export const escalaLida = (img) => 1.45 * Math.max(1, Math.min(1.35, 0.94 / Math.max(0.2, ocupacao(img))));
// troca pele e cor principal da roupa preservando sombra e luz da pintura
function recolorTopo(img, pele, roupa) {
  const W = img.width, H = img.height, c = cv(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); const P = rgbDe(pele), R = rgbDe(roupa); if (!P && !R) return c;
  const im = x.getImageData(0, 0, W, H), d = im.data, n = W * H; const HH = new Float32Array(n), SS = new Float32Array(n), VV = new Float32Array(n), PE = new Float32Array(n); const hist = new Float32Array(18), sHist = new Float32Array(18), vHist = new Float32Array(18);
  let op = 0, pr = 0, pg = 0, pb = 0, pn = 0;
  for (let i = 0; i < n; i++) { const q = i * 4; if (d[q + 3] < 40) continue; op++; const r = d[q], g = d[q + 1], b = d[q + 2]; const [h, s, v] = hsv(r, g, b); HH[i] = h; SS[i] = s; VV[i] = v;
    const pel = h >= 3 && h <= 40 && r > g && g >= b * 0.92 ? sm(0.16, 0.24, s) * (1 - sm(0.62, 0.72, s)) * sm(0.36, 0.48, v) : 0; PE[i] = pel; if (pel > 0.5) { pr += r; pg += g; pb += b; pn++; }
    if (pel < 0.3 && s > 0.26 && v > 0.16) { const k = Math.floor(h / 20) % 18; hist[k] += 1; sHist[k] += s; vHist[k] += v; } }
  // pele: média da pele pintada → tom pedido, mantendo a luz relativa de cada pixel
  const temPele = P && pn > op * 0.004; const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b; const L0 = temPele ? lum(pr / pn, pg / pn, pb / pn) : 1;
  // roupa: faixa de matiz dominante (com vizinhas) entre os pixels saturados que não são pele
  let kd = -1, best = 0; for (let k = 0; k < 18; k++) { const t = hist[k] + 0.5 * (hist[(k + 1) % 18] + hist[(k + 17) % 18]); if (t > best) { best = t; kd = k; } }
  const temRoupa = R && kd >= 0 && hist[kd] > op * 0.05; let Hd = 0, Sd = 0.5, Vd = 0.5; if (temRoupa) { let sx = 0, sy = 0; for (const k of [kd - 1, kd, kd + 1]) { const kk = (k + 18) % 18, a = ((kk * 20 + 10) * Math.PI) / 180; sx += Math.cos(a) * hist[kk]; sy += Math.sin(a) * hist[kk]; } Hd = ((Math.atan2(sy, sx) * 180) / Math.PI + 360) % 360; Sd = sHist[kd] / hist[kd]; Vd = vHist[kd] / hist[kd]; }
  const [Ht, St0, Vt0] = R ? hsv(R[0], R[1], R[2]) : [0, 0, 0]; const St = St0 * 0.82, Vt = Math.min(0.8, Vt0); // tom um pouco mais sóbrio, como o resto da arte
  for (let i = 0; i < n; i++) { const q = i * 4; if (d[q + 3] < 40) continue; let r = d[q], g = d[q + 1], b = d[q + 2];
    if (temPele && PE[i] > 0) { const k = lum(r, g, b) / L0, w = PE[i]; r += (Math.min(255, P[0] * k) - r) * w; g += (Math.min(255, P[1] * k) - g) * w; b += (Math.min(255, P[2] * k) - b) * w; }
    else if (temRoupa && SS[i] > 0.16) { const dh = dHue(HH[i], Hd), w = (1 - sm(18, 30, dh)) * sm(0.16, 0.26, SS[i]); if (w > 0) { const s2 = Math.min(1, St < 0.08 ? St : SS[i] * (St / Math.max(0.1, Sd))), v2 = Math.min(1, VV[i] * Math.max(0.55, Math.min(1.5, (Vt + 0.05) / (Vd + 0.05)))); const [rr, gg, bb] = rgbHsv((Ht + (HH[i] - Hd) * 0.4 + 360) % 360, s2, v2); r += (rr - r) * w; g += (gg - g) * w; b += (bb - b) * w; } }
    d[q] = r; d[q + 1] = g; d[q + 2] = b; }
  x.putImageData(im, 0, 0); return c;
}
const cacheTopo = new Map(), escTopo = new Map();
export function tokenTopo(ap = {}, vis = {}) {
  const id = baseTopo(ap, vis); const e = carregar(urlTopo(id)); if (!e.ok) return null; const pele = ap.raca === 'draconato' ? null : ap.pele; const roupa = vis.roupaTopo || ap.roupa1 || null;
  const k = id + '|' + pele + '|' + roupa; let c = cacheTopo.get(k); if (c) return c;
  c = recolorTopo(e.img, pele, roupa); if (!escTopo.has(id)) escTopo.set(id, escalaLida(e.img)); c.__pronta = true; c.__giro = Math.PI; c.__escala = escTopo.get(id); c.__topo = id;
  if (cacheTopo.size > 80) cacheTopo.delete(cacheTopo.keys().next().value); cacheTopo.set(k, c); return c;
}

// ---------- herói / NPC por camadas ----------
const tingir = (img, cor) => {
  const c = cv(128), x = c.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = cor; x.fillRect(0, 0, 128, 128);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0); return c;
};
export const kitDeAp = (ap, vis) => kitDe(ap, vis);
function kitDe(ap, vis) {
  const cls = vis.cls || 'guerreiro'; const cat = vis.cat || (['mago', 'clerigo', 'feiticeiro', 'bruxo', 'monge'].includes(cls) ? 'veste' : null); if (!cat) return null;
  const k = KITS[cls]; const lista = k && (k[cat] || k.veste || k.leve || k.media || k.pesada); if (!lista) return null; return lista[(ap.estilo | 0) % lista.length];
}
// id de arma do jogo (inclui sufixo mágico _1.._3) → camada do token
const ARMA_TOK = { cajado: 'cajado', adaga: 'adaga', maca: 'maca', cimitarra: 'cimitarra', espadaCurta: 'espadaCurta', machadinha: 'machadinha', rapieira: 'rapieira', machadoBatalha: 'machadoBatalha', martelo: 'martelo', espadaLonga: 'espadaLonga', arcoCurto: 'arcoCurto', arcoLongo: 'arcoLongo', espadaGrande: 'espadaGrande', machadoGrande: 'machadoGrande' };
const ARMA_NOME = [[/montante|greatsword|espada grande/i, 'espadaGrande'], [/greataxe|machado grande/i, 'machadoGrande'], [/battleaxe|machado de batalha/i, 'machadoBatalha'], [/handaxe|machadinha/i, 'machadinha'], [/\baxe\b|machado/i, 'machadoBatalha'],
  [/warhammer|maul|martelo|hammer/i, 'martelo'], [/mace|maça|maca|clava|club|morning/i, 'maca'], [/quarterstaff|staff|cajado|bastão|bastao/i, 'cajado'], [/scimitar|cimitarra/i, 'cimitarra'], [/rapier|rapieira/i, 'rapieira'], [/dagger|adaga|dart|dardo/i, 'adaga'],
  [/shortsword|espada curta/i, 'espadaCurta'], [/longsword|espada longa|espada|sword/i, 'espadaLonga'], [/longbow|arco longo/i, 'arcoLongo'], [/bow|arco|crossbow|besta|sling|funda/i, 'arcoCurto'], [/spear|lança|lanca|javelin|pike|glaive|halberd/i, 'cajado']];
export const ARMA_CLASSE = { guerreiro: 'espadaLonga', barbaro: 'machadoGrande', ladino: 'rapieira', mago: 'cajado', clerigo: 'maca', paladino: 'espadaLonga', bardo: 'rapieira', druida: 'cajado', monge: 'cajado', patrulheiro: 'arcoLongo', feiticeiro: 'adaga', bruxo: 'adaga' };
export function armaDeItem(it) {
  if (!it) return null; const id = String(it.id || '').replace(/_[123]$/, ''); if (ARMA_TOK[id]) return ARMA_TOK[id];
  const nome = `${it.id || ''} ${it.nome || ''} ${it.en || ''}`; for (const [re, a] of ARMA_NOME) if (re.test(nome)) return a; return 'espadaCurta';
}
function camadas(ap, vis, arma) {
  const R = RACAS[ap.raca] || RACAS.humano; const L = []; const kit = kitDe(ap, vis); const add = (n, cor, larg) => L.push([n, cor || null, !!larg]);
  
  if (ap.capa) add('capa_' + (ap.capa === 1 ? 'curta' : 'longa'), vis.capaC || '#7a1f1a', true);
  add('braco', ap.pele, true); const ro = (ap.roupa | 0) % 8; add(`roupa_${ro}_1`, ap.roupa1, true); add(`roupa_${ro}_2`, ap.roupa2, true);
  if (kit) {
    const pt = kit.tipo === 'pele' ? 'couro' : kit.tipo; if (pt !== 'tecido') { add(`peito_${pt}_1`, ap.arm1, true); add(`peito_${pt}_2`, ap.arm2, true); }
    if (kit.ombro && kit.ombro !== 'nenhum') { add(`ombro_${kit.ombro}_1`, ap.arm1, true); add(`ombro_${kit.ombro}_2`, kit.ombro === 'chifre' ? null : ap.arm2, true); }
  }
  if (vis.escudo) { add('escudo_1', ap.arm2); add('escudo_2', ap.arm1); add('escudo_3'); }
  if (arma) add('arma_' + arma);
  const orelha = R.orelha; if (orelha && orelha !== 'nenhuma') add('orelha_' + orelha, ap.pele);
  const drag = ap.raca === 'draconato'; add(drag ? 'cabeca_dragao' : `cabeca_${(ap.rosto | 0) % 6}`, ap.pele);
  if (ap.raca === 'meioorc') add('presas');
  const helm = !!(kit && kit.elmo && kit.elmo !== 'nenhum' && ap.elmo); const fechado = helm && ['fechado', 'crista', 'chifres', 'capuz'].includes(kit.elmo);
  if (!drag && ap.barba && !(helm && kit.elmo === 'fechado')) add(`barba_${ap.barba}`, ap.barbaCor || ap.cabeloCor);
  if (!drag && ap.cabelo && !fechado) add(`cabelo_${ap.cabelo}`, ap.cabeloCor);
  if (ap.raca === 'tiefling') add(`chifre_${(ap.chifre | 0) % 4}`);
  if (helm) { add(`elmo_${kit.elmo}_1`, ap.arm1); add(`elmo_${kit.elmo}_2`, ap.arm2); } else if (ap.acess) add(`acess_${ap.acess}`);
  return L;
}
const cacheHeroi = new Map();
// Devolve um canvas 128×128 (token voltado para cima) ou null se as camadas ainda estiverem carregando.
export const TOKEN_PINTADO = { on: true };
export function tokenPessoa(ap, vis = {}, arma = null) {
  if (!ap) return null;
  if (ESTILO_TOKEN.v === 'topo') return tokenTopo(ap, vis);
  if (TOKEN_PINTADO.on) { const kit = kitDe(ap, vis); const t = comporTd(selecaoTd(ap, vis, kit), ap.pele, arma, !!vis.escudo); return t; } const lista = camadas(ap, vis, arma); const chave = JSON.stringify(lista) + '|' + (ap.corpo | 0) + '|' + (ap.raca);
  const hit = cacheHeroi.get(chave); if (hit) return hit;
  const es = lista.map(([n, cor, larg]) => [carregar(`${BASE}heroi/${n}.webp`), cor, larg]);
  if (es.some(([e]) => !e.ok && !e.erro)) return null;
  const corpo = cv(128), cx = corpo.getContext('2d'); const sx = 0.9 + (ap.corpo | 0) * 0.08 + ((RACAS[ap.raca] || {}).larg || 0) * 0.008;
  for (const [e, cor, larg] of es) {
    if (!e.ok) continue; let im = cor ? tingir(e.img, cor) : e.img;
    if (larg && sx !== 1) { const w = Math.round(128 * sx); cx.drawImage(im, (128 - w) / 2, 0, w, 128); } else cx.drawImage(im, 0, 0);
  }
  const out = comSombraSilhueta(corpo); if (cacheHeroi.size > 200) cacheHeroi.clear(); cacheHeroi.set(chave, out); return out;
}
// Token do herói jogável a partir do estado (usa a arma equipada).
export function tokenHeroi(s, ap, vis, itens) { return tokenPessoa(ap, vis, armaDeItem(itens[s.equip && s.equip.arma])); }
export function escalaPessoa(ap) { const R = RACAS[ap.raca] || RACAS.humano; return (ESTILO_TOKEN.v === 'topo' ? 1 : TOKEN_PINTADO.on ? 2 : 1) * (1 + ((ap.altura | 0) + (R.alt || 0) * 0.5) * 0.028); }

// ---------- monstros ----------
const VELHO = { rato: 'giant_rat', morcego: 'bat', kobold: 'kobold', goblin: 'goblin', bandido: 'bandit', cultista: 'cultist', esqueleto: 'skeleton', zumbi: 'zombie', lobo: 'wolf', aranhaLobo: 'giant_wolf_spider', orc: 'orc', hobgoblin: 'hobgoblin', limoCinza: 'gray_ooze', bugurso: 'bugbear', aranha: 'giant_spider', carnical: 'ghoul', loboAtroz: 'dire_wolf', harpia: 'harpy', ogro: 'ogre', cuboGel: 'gelatinous_cube', gargula: 'gargoyle', geleiaOcre: 'ochre_jelly', capitaoBandido: 'bandit_captain', ursoCoruja: 'owlbear', inumano: 'skeleton', minotauro: 'minotaur', basilisco: 'basilisk', mumia: 'mummy', caoInfernal: 'hell_hound', ettin: 'ettin', fantasma: 'ghost', troll: 'troll', aparicao: 'specter', criaVamp: 'vampire_spawn', gigColina: 'hill_giant', elemAgua: 'water_elemental', serpe: 'wyvern', quimera: 'chimera', medusa: 'medusa', mago: 'mage', gigPedra: 'stone_giant', gigGelo: 'frost_giant', golemArgila: 'clay_golem', gigFogo: 'fire_giant', gigNuvens: 'cloud_giant', dragaoJovem: 'young_red_dragon', golemPedra: 'stone_golem', vampiro: 'vampire', dragaoAdulto: 'adult_red_dragon', manticora: 'manticore', reiInercia: 'rei_inercia' };
const PX = { min: 19, peq: 27, med: 32, grd: 44, enorme: 58, colossal: 76 };
const TAM_SPR = { rato: 'min', morcego: 'min', limo: 'med', goblin: 'peq', esqueleto: 'med', zumbi: 'med', lobo: 'med', aranha: 'med', bruto: 'grd', fantasma: 'med', gargula: 'med', dragao: 'enorme', golem: 'grd', rei: 'grd', serpe: 'med', vampiro: 'med' };
export const tamanhoPx = (tam) => PX[tam] || 32;
// tamanho D&D da criatura: do dado do monstro; para os antigos, do equivalente SRD ou do desenho
export function tamDe(m) { if (!m) return 'med'; if (m.tam) return m.tam; const id = idToken(m); const s = id && MONSTROS['s_' + id]; if (s && s.tam) return s.tam; return TAM_SPR[m.spr] || 'med'; }
// v15: tokens que não eram do Caeora (estilo vetorial "fofo") foram removidos; usam um token pintado parecido
const SUBST = { arcane_eye: 'will_o_wisp', dancing_lights_medium: 'will_o_wisp', dancing_lights_tiny: 'will_o_wisp', flaming_sphere: 'magmin', arcane_hand: 'invisible_stalker', mage_hand: 'specter', unseen_servant: 'specter',
  arcane_sword: 'flying_sword', spiritual_weapon: 'flying_sword', avatar_of_death: 'wraith', awakened_tree: 'treant', dragon_turtle: 'giant_crocodile', faithful_hound: 'mastiff', giant_fly: 'giant_wasp', guardian_of_faith: 'deva',
  tiny_animated_object: 'animated_armor', small_animated_object: 'animated_armor', medium_animated_object: 'animated_armor', large_animated_object: 'shield_guardian', huge_animated_object: 'shield_guardian', kraken: 'giant_octopus', purple_worm: 'remorhaz', rei_inercia: 'wraith' };
const sub = (id) => SUBST[id] || id;
export function idToken(m) { // m: unidade/monstro com { tok, mon|id }
  if (!m) return null; if (m.tok) return sub(String(m.tok).replace(/^s_/, '')); const id = m.mon || m.id; if (!id) return null; if (/^s_/.test(id)) return sub(id.slice(2)); return VELHO[id] ? sub(VELHO[id]) : null;
}
export function tokenMonstro(m) {
  const id = idToken(m); if (!id) return null; const e = carregar(`${BASE}mon/${id}.webp`); if (!e.ok) return null;
  if (!e.sombra) { if (CAEORA.has(id)) { const c = cv(e.img.width, e.img.height); c.getContext('2d').drawImage(e.img, 0, 0); c.__pronta = true; c.__giro = Math.PI; c.__escala = escalaLida(e.img); e.sombra = c; } else e.sombra = comSombraSilhueta(e.img); } return e.sombra;
}
export function precarregarMonstros(ids) { for (const i of ids) carregar(`${BASE}mon/${sub(String(i).replace(/^s_/, ''))}.webp`); }

// ---------- desenho ----------
const ANG = { cima: 0, dir: Math.PI / 2, baixo: Math.PI, esq: -Math.PI / 2 };
// Suaviza a rotação guardando o ângulo no próprio objeto (u.v, jogador, npc…)
export function angDe(obj, dir) {
  const alvo = ANG[dir] === undefined ? 0 : ANG[dir]; if (obj._ang === undefined) { obj._ang = alvo; return alvo; }
  let d = alvo - obj._ang; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; obj._ang += d * 0.35; if (Math.abs(d) < 0.02) obj._ang = alvo; return obj._ang;
}
// ctx já tem a transformação do zoom; cam é { x, y }; (tx, ty) em tiles (centro do tile).
export function desenharToken(ctx, tok, cam, tx, ty, ang, px, { alfa = 1, flash = null, dx = 0, dy = 0 } = {}) {
  const cx = tx * 32 + 16 - cam.x + dx, cy = ty * 32 + 16 - cam.y + dy; const img = flash || tok;
  ctx.save(); ctx.globalAlpha = alfa; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.translate(Math.round(cx), Math.round(cy)); ctx.rotate(ang); ctx.drawImage(img, -px / 2, -px / 2, px, px); ctx.restore();
}
