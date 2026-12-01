// Regras das 12 classes do SRD 5.2 (e suas subclasses do SRD) para o jogo: progressão, escolhas de nível,
// magias preparadas/aprendidas e catálogos de opções (estilos de luta, invocações, metamagias…).
// Os textos das características vêm de dados/classes_srd.js (tradução comunitária). O combate usa isto em tatico.js.
import { CLS_SRD, CARAC, TALENTOS_SRD } from './dados/classes_srd.js';
import { MAGIAS } from './srd.js';

export { CLS_SRD, CARAC };
export const IDS = ['barbaro', 'bardo', 'bruxo', 'clerigo', 'druida', 'feiticeiro', 'guerreiro', 'ladino', 'mago', 'monge', 'paladino', 'patrulheiro'];
export const info = (cls) => CLS_SRD[cls] || null;
// valor de uma escala da classe no nível L (Fúrias, dado de Artes Marciais, magias preparadas…)
export function esc(cls, k, L) { const e = (CLS_SRD[cls] && CLS_SRD[cls].esc[k]) || null; if (!e) return 0; let v = 0; for (const [n, x] of Object.entries(e)) if (+n <= L) v = x; return v; }
// nível em que a classe (ou subclasse) ganha uma característica, pelo nome em inglês do SRD
const IDX = {}; for (const [c, d] of Object.entries(CLS_SRD)) { IDX[c] = {}; for (const [L, ids] of Object.entries(d.niveis)) for (const i of ids) IDX[c][CARAC[i].en] = Math.min(IDX[c][CARAC[i].en] || 99, +L); for (const [L, ids] of Object.entries(d.sub.niveis)) for (const i of ids) IDX[c][CARAC[i].en] = Math.min(IDX[c][CARAC[i].en] || 99, +L); }
export const nivelDe = (cls, en) => (IDX[cls] && IDX[cls][en]) || 99;
export const tem = (cls, L, en) => L >= nivelDe(cls, en);
export function caracteristicas(cls, de, ate) { // [{L, id, n, d, sub}]
  const d = CLS_SRD[cls]; if (!d) return []; const out = [];
  for (const [L, ids] of Object.entries(d.niveis)) if (+L > de && +L <= ate) for (const i of ids) out.push({ L: +L, id: i, n: CARAC[i].n, en: CARAC[i].en, d: CARAC[i].d, sub: false });
  for (const [L, ids] of Object.entries(d.sub.niveis)) if (+L > de && +L <= ate) for (const i of ids) out.push({ L: +L, id: i, n: CARAC[i].n, en: CARAC[i].en, d: CARAC[i].d, sub: true });
  return out.sort((a, b) => a.L - b.L || a.sub - b.sub);
}
// O que já roda sozinho no combate/jogo (o resto é narrativo: exploração, perícias, viagens)
export const MEC = new Set(['Rage', 'Unarmored Defense', 'Weapon Mastery', 'Danger Sense', 'Reckless Attack', 'Extra Attack', 'Fast Movement', 'Feral Instinct', 'Instinctive Pounce', 'Brutal Strike', 'Relentless Rage', 'Improved Brutal Strike', 'Improved Brutal Strike (2)', 'Persistent Rage', 'Primal Champion', 'Frenzy', 'Mindless Rage', 'Retaliation', 'Intimidating Presence',
  'Bardic Inspiration', 'Spellcasting', 'Jack of All Trades', 'Font of Inspiration', 'Magical Secrets', 'Superior Inspiration', 'Words of Creation', 'Cutting Words', 'Magical Discoveries', 'Peerless Skill',
  'Divine Order', 'Channel Divinity', 'Sear Undead', 'Blessed Strikes', 'Divine Intervention', 'Improved Blessed Strikes', 'Greater Divine Intervention', 'Disciple of Life', 'Life Domain Spells', 'Preserve Life', 'Blessed Healer', 'Supreme Healing',
  'Primal Order', 'Wild Shape', 'Wild Resurgence', 'Elemental Fury', 'Improved Elemental Fury', 'Beast Spells', 'Archdruid', 'Circle of the Land Spells', "Land's Aid", 'Natural Recovery', "Nature's Ward",
  'Fighting Style', 'Second Wind', 'Action Surge', 'Tactical Shift', 'Indomitable', 'Two Extra Attacks', 'Studied Attacks', 'Three Extra Attacks', 'Improved Critical', 'Remarkable Athlete', 'Additional Fighting Style', 'Heroic Warrior', 'Superior Critical', 'Survivor',
  'Martial Arts', 'Unarmed Strike', "Monk's Focus", 'Unarmored Movement', 'Uncanny Metabolism', 'Deflect Attacks', 'Stunning Strike', 'Empowered Strikes', 'Evasion', 'Heightened Focus', 'Self-Restoration', 'Deflect Energy', 'Disciplined Survivor', 'Perfect Focus', 'Superior Defense', 'Body and Mind', 'Open Hand Technique', 'Wholeness of Body', 'Quivering Palm',
  'Lay on Hands', "Paladin's Smite", 'Faithful Steed', 'Aura of Protection', 'Abjure Foes', 'Aura of Courage', 'Radiant Strikes', 'Restoring Touch', 'Aura Expansion', 'Oath of Devotion Spells', 'Sacred Weapon', 'Aura of Devotion', 'Holy Nimbus',
  'Favored Enemy', 'Roving', 'Tireless', 'Relentless Hunter', "Nature's Veil", 'Precise Hunter', 'Foe Slayer', "Hunter's Prey", 'Defensive Tactics', "Superior Hunter's Prey", "Superior Hunter's Defense",
  'Sneak Attack', 'Cunning Action', 'Steady Aim', 'Cunning Strike', 'Uncanny Dodge', 'Improved Cunning Strike', 'Devious Strikes', 'Slippery Mind', 'Elusive', 'Stroke of Luck', 'Fast Hands', 'Supreme Sneak', "Thief's Reflexes",
  'Innate Sorcery', 'Font of Magic', 'Metamagic', 'Sorcerous Restoration', 'Sorcery Incarnate', 'Arcane Apotheosis', 'Draconic Resilience', 'Draconic Spells', 'Elemental Affinity',
  'Eldritch Invocations', 'Pact Magic', 'Magical Cunning', 'Mystic Arcanum', 'Eldritch Master', "Dark One's Blessing", 'Fiend Spells', "Dark One's Own Luck", 'Fiendish Resilience', 'Hurl Through Hell',
  'Arcane Recovery', 'Memorize Spell', 'Spell Mastery', 'Signature Spells', 'Evocation Savant', 'Potent Cantrip', 'Sculpt Spells', 'Empowered Evocation', 'Overchannel']);

// ---------------- espaços de magia (SRD 5.2) ----------------
export const SLOTS_CHEIO = [[2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1]];
export const SLOTS_MEIO = [[2], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2], [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2]];
// Magia de Pacto: [quantidade, círculo]
export const PACTO = [[1, 1], [2, 1], [2, 2], [2, 2], [2, 3], [2, 3], [2, 4], [2, 4], [2, 5], [2, 5], [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [4, 5], [4, 5], [4, 5], [4, 5]];
export function slotsDe(cls, L) {
  const p = CLS_SRD[cls] ? CLS_SRD[cls].conj.prog : 'none'; L = Math.max(1, Math.min(20, L));
  if (p === 'full') return [...SLOTS_CHEIO[L - 1]]; if (p === 'half') return [...SLOTS_MEIO[L - 1]];
  if (p === 'pact') { const [n, c] = PACTO[L - 1]; const s = new Array(c).fill(0); s[c - 1] = n; return s; }
  return [];
}
export const conjurador = (cls) => !!(CLS_SRD[cls] && CLS_SRD[cls].conj.prog !== 'none');
export const atrConj = (cls) => (CLS_SRD[cls] && CLS_SRD[cls].conj.atr) || null;

// ---------------- catálogos de escolhas ----------------
const T = (id) => TALENTOS_SRD[id] || { n: id, d: '' };
export const ESTILOS = { arquearia: { ...T('phbfstArchery000'), r: '+2 nas jogadas de ataque à distância.' }, defensivo: { ...T('phbfstDefense000'), r: '+1 de CA usando armadura.' },
  armas_grandes: { ...T('phbfstGreatWeapo'), r: 'Com arma de duas mãos, dados de dano 1 ou 2 contam como 3.' }, duas_armas: { ...T('phbfstTwoWeaponF'), r: 'Ataque extra da arma leve soma o modificador de atributo (Entalhar).' } };
export const ORDEM_DIVINA = { protetor: { n: 'Protetor', r: 'Proficiência com armas marciais e armadura pesada.', d: 'Treinado para a batalha: você ganha proficiência com armas marciais e treinamento com armaduras pesadas.' },
  taumaturgo: { n: 'Taumaturgo', r: 'Um truque extra da lista de Clérigo e +SAB em testes de Arcanismo/Religião.', d: 'Você conhece um truque adicional da lista de Clérigo e soma seu modificador de Sabedoria aos testes de Inteligência (Arcanismo ou Religião).' } };
export const ORDEM_PRIMAL = { mago: { n: 'Mágico', r: 'Um truque extra da lista de Druida e +SAB em Arcanismo/Natureza.', d: 'Você conhece um truque adicional da lista de Druida e soma seu modificador de Sabedoria aos testes de Inteligência (Arcanismo ou Natureza).' },
  guardiao: { n: 'Guardião', r: 'Armas marciais e armadura média.', d: 'Treinado para a batalha: proficiência com armas marciais e treinamento com armaduras médias.' } };
export const GOLPES_ABEN = { divino: { n: 'Golpe Divino', r: '1×/turno, acerto com arma causa +1d8 radiante ou necrótico (2d8 no nível 14).' }, potente: { n: 'Conjuração Potente', r: 'Soma SAB ao dano dos truques de Clérigo (no 14, também concede PV temporários).' } };
export const FURIA_ELEM = { potente: { n: 'Conjuração Potente', r: 'Soma SAB ao dano dos truques de Druida (alcance maior no 15).' }, primal: { n: 'Golpe Primal', r: '1×/turno, acerto com arma ou forma de fera causa +1d8 de dano elemental (2d8 no 15).' } };
export const TERRAS = { arida: { n: 'Terra Árida', el: 'fogo', mag: { 3: ['Blur', 'Burning Hands', 'Fire Bolt'], 5: ['Fireball'], 7: ['Blight'], 9: ['Wall of Stone'] } },
  polar: { n: 'Terra Polar', el: 'gelo', mag: { 3: ['Fog Cloud', 'Hold Person', 'Ray of Frost'], 5: ['Sleet Storm'], 7: ['Ice Storm'], 9: ['Cone of Cold'] } },
  temperada: { n: 'Terra Temperada', el: 'elétrico', mag: { 3: ['Misty Step', 'Shocking Grasp', 'Sleep'], 5: ['Lightning Bolt'], 7: ['Freedom of Movement'], 9: ['Tree Stride'] } },
  tropical: { n: 'Terra Tropical', el: 'veneno', mag: { 3: ['Acid Splash', 'Ray of Sickness', 'Web'], 5: ['Stinking Cloud'], 7: ['Polymorph'], 9: ['Insect Plague'] } } };
export const ELEMENTOS = { fogo: 'Fogo', gelo: 'Frio', 'elétrico': 'Elétrico', 'ácido': 'Ácido', veneno: 'Veneno' };
export const PRESA = { colosso: { n: 'Matador de Colossos', r: '1×/turno, +1d8 de dano contra um alvo que já está ferido.' }, horda: { n: 'Destruidor de Hordas', r: '1×/turno, um ataque extra contra outra criatura adjacente ao alvo.' } };
export const TATICA = { fuga: { n: 'Escapar da Horda', r: 'Ataques de oportunidade contra você têm desvantagem.' }, multi: { n: 'Defesa contra Múltiplos Ataques', r: 'Quem te acerta tem desvantagem nos outros ataques contra você no mesmo turno.' } };
export const MAO_ESPALMADA = { derrubar: { n: 'Derrubar', r: 'DES ou fica caído.' }, empurrar: { n: 'Empurrar', r: 'FOR ou é empurrado 3 casas.' }, atordoar: { n: 'Desequilibrar', r: 'Sem reações até o seu próximo turno.' } };
export const RES_INFERA = { fogo: 'Fogo', gelo: 'Frio', 'elétrico': 'Elétrico', 'ácido': 'Ácido', veneno: 'Veneno', 'necrótico': 'Necrótico', 'psíquico': 'Psíquico', 'trovão': 'Trovão', radiante: 'Radiante' };
export const METAMAGIAS = {
  cuidadosa: { n: 'Magia Cuidadosa', pf: 1, r: 'Aliados na área passam automaticamente na salvaguarda e não sofrem dano.' },
  distante: { n: 'Magia Distante', pf: 1, r: 'Dobra o alcance da magia.' },
  potencializada: { n: 'Magia Potencializada', pf: 1, r: 'Rerrola dados de dano baixos (até CAR dados).' },
  estendida: { n: 'Magia Estendida', pf: 1, r: 'Vantagem para manter a concentração no combate.' },
  elevada: { n: 'Magia Elevada', pf: 2, r: 'Um alvo tem desvantagem na salvaguarda.' },
  acelerada: { n: 'Magia Acelerada', pf: 2, r: 'Conjura com ação bônus em vez de ação.' },
  buscadora: { n: 'Magia Buscadora', pf: 1, r: 'Se o ataque mágico errar, rerrola.' },
  sutil: { n: 'Magia Sutil', pf: 1, r: 'Sem componentes: não pode ser contra-atacada (narrativo).' },
  transmutada: { n: 'Magia Transmutada', pf: 1, r: 'Troca o tipo de dano (narrativo por enquanto).' },
  gemea: { n: 'Magia Gêmea', pf: 1, r: 'Magia de alvo único atinge um segundo alvo próximo.' },
};
// Invocações Místicas do SRD 5.2 (nv = nível mínimo de Bruxo; req = outra invocação)
export const INVOCACOES = {
  agonizante: { n: 'Rajada Agonizante', nv: 2, r: 'Soma CAR ao dano de Raio Místico.' },
  armadura_sombras: { n: 'Armadura de Sombras', nv: 1, r: 'Armadura Arcana à vontade: CA 13 + DES sem armadura.' },
  passo_ascendente: { n: 'Passo Ascendente', nv: 5, r: 'Levitar à vontade (narrativo).' },
  visao_diabo: { n: 'Visão do Diabo', nv: 2, r: 'Enxerga na escuridão mágica: ignora cegueira por escuridão.' },
  lamina_devoradora: { n: 'Lâmina Devoradora', nv: 12, req: 'lamina_sedenta', r: 'Ataque Extra da arma do pacto: 3 ataques.' },
  mente_mistica: { n: 'Mente Mística', nv: 1, r: 'Vantagem para manter concentração.' },
  golpe_mistico: { n: 'Golpe Místico', nv: 5, req: 'pacto_lamina', r: 'Gaste um espaço de pacto ao acertar: +1d8 (+1d8 por círculo) de força e derruba.' },
  lanca_mistica: { n: 'Lança Mística', nv: 2, r: 'Raio Místico alcança muito mais longe.' },
  vigor_infero: { n: 'Vigor Ínfero', nv: 2, r: 'Vitalidade Vazia à vontade: PV temporários máximos.' },
  olhar_mentes: { n: 'Olhar de Duas Mentes', nv: 5, r: 'Narrativo.' },
  dadiva_profundezas: { n: 'Dádiva das Profundezas', nv: 5, r: 'Narrativo (respirar na água).' },
  mestre_corrente: { n: 'Investidura do Mestre das Correntes', nv: 5, req: 'pacto_corrente', r: 'Familiar mais forte.' },
  licoes_primeiros: { n: 'Lições dos Primeiros', nv: 2, r: 'Um talento de origem (Alerta ou Atacante Selvagem).' },
  bebedor_vida: { n: 'Bebedor de Vida', nv: 9, req: 'pacto_lamina', r: 'Arma do pacto causa +1d6 necrótico.' },
  mascara_faces: { n: 'Máscara de Muitas Faces', nv: 2, r: 'Narrativo (Disfarçar-se).' },
  mestre_formas: { n: 'Mestre de Incontáveis Formas', nv: 5, r: 'Narrativo.' },
  visoes_nevoa: { n: 'Visões Enevoadas', nv: 2, r: 'Narrativo (Imagem Silenciosa).' },
  um_sombras: { n: 'Um com as Sombras', nv: 5, r: 'Na penumbra fica invisível (narrativo).' },
  salto_outro: { n: 'Salto Sobrenatural', nv: 2, r: 'Narrativo.' },
  pacto_lamina: { n: 'Pacto da Lâmina', nv: 1, r: 'Usa CAR para atacar e causar dano com a arma.' },
  pacto_corrente: { n: 'Pacto da Corrente', nv: 1, r: 'Encontrar Familiar sempre preparada.' },
  pacto_tomo: { n: 'Pacto do Tomo', nv: 1, r: '+3 truques de qualquer lista.' },
  repulsora: { n: 'Rajada Repulsora', nv: 2, r: 'Raio Místico empurra o alvo 2 casas.' },
  lamina_sedenta: { n: 'Lâmina Sedenta', nv: 5, req: 'pacto_lamina', r: 'Ataque Extra com a arma do pacto.' },
  visoes_reinos: { n: 'Visões de Reinos Distantes', nv: 9, r: 'Narrativo.' },
  sussurros_tumulo: { n: 'Sussurros do Túmulo', nv: 7, r: 'Narrativo.' },
  visao_bruxa: { n: 'Visão da Bruxa', nv: 15, r: 'Vê ilusões e criaturas disfarçadas.' },
};
export const EPICAS = { proeza: { ...T('phbBoonofCombatP'), r: '1×/turno, transforma um ataque errado em acerto.', atr: ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'] },
  viagem: { ...T('phbBoonofDimensi'), r: 'Após atacar ou conjurar, teleporta 6 casas.' }, destino: { ...T('phbBoonofFate000'), r: 'Soma ou subtrai 2d4 de um d20 próximo (1×/combate).' },
  ofensa: { ...T('phbBoonofIrresis'), r: 'Seu dano físico ignora resistência; 20 natural soma o atributo de novo.' }, recordar: { ...T('phbBoonofSpellRe'), r: 'Conjura uma magia de 1º–4º sem gastar espaço (1×/dia).' },
  noturno: { ...T('phbBoonoftheNigh'), r: 'Na penumbra: resistência a tudo exceto psíquico e radiante.' }, visao: { ...T('phbBoonofTruesig'), r: 'Visão verdadeira (narrativo).' } };
export const TALENTOS = { asi: { ...T('phbftAbilityScor'), r: '+2 em um atributo ou +1 em dois (máx. 20).' }, imobilizador: { ...T('phbftGrappler000'), r: '+1 FOR ou DES; ao acertar, pode agarrar (alvo fica impedido).' },
  alerta: { ...T('phbftAlert000000'), r: 'Soma o bônus de proficiência à iniciativa.' }, selvagem: { ...T('phbftSavageAttac'), r: '1×/turno rola os dados de dano da arma duas vezes e fica com o maior.' } };

// ---------------- magias: listas, preparadas, sempre preparadas ----------------
let porEn = null;
export const idMagia = (en) => { if (!porEn) { porEn = {}; for (const [id, m] of Object.entries(MAGIAS)) if (m.en) porEn[m.en] = id; } return porEn[en] || null; };
const SEMPRE = {
  clerigo: { 3: ['Aid', 'Bless', 'Cure Wounds', 'Lesser Restoration'], 5: ['Mass Healing Word', 'Revivify'], 7: ['Aura of Life', 'Death Ward'], 9: ['Greater Restoration', 'Mass Cure Wounds'] },
  paladino: { 3: ['Protection from Evil and Good', 'Shield of Faith'], 5: ['Aid', 'Zone of Truth'], 9: ['Beacon of Hope', 'Dispel Magic'], 13: ['Freedom of Movement', 'Guardian of Faith'], 17: ['Commune', 'Flame Strike'] },
  feiticeiro: { 3: ['Alter Self', 'Chromatic Orb', 'Command'], 5: ['Fear', 'Fly'], 7: ['Arcane Eye', 'Charm Monster'], 9: ['Legend Lore'] },
  bruxo: { 3: ['Burning Hands', 'Command', 'Scorching Ray', 'Suggestion'], 5: ['Fireball', 'Stinking Cloud'], 7: ['Fire Shield', 'Wall of Fire'], 9: ['Geas', 'Insect Plague'] },
  patrulheiro: { 1: ["Hunter's Mark"] },
  bardo: { 20: ['Power Word Kill'] },
};
export function sempreProntas(h) {
  const cls = h.cls, L = h.nivel, e = h.esc || {}; const out = new Set(); const add = (lst) => lst.forEach((en) => { const id = idMagia(en); if (id) out.add(id); });
  const tab = cls === 'druida' ? (TERRAS[e.terra || 'temperada'] || TERRAS.temperada).mag : SEMPRE[cls]; if (tab) for (const [n, l] of Object.entries(tab)) if (L >= +n && (cls === 'patrulheiro' || cls === 'bardo' || L >= 3)) add(l);
  if (cls === 'bruxo' && (e.invoc || []).includes('pacto_corrente')) add(['Find Familiar']);
  if (cls === 'mago' && e.assinatura) e.assinatura.forEach((i) => out.add(i));
  if (cls === 'mago' && e.maestriaMagia) e.maestriaMagia.forEach((i) => out.add(i));
  return [...out].filter((i) => MAGIAS[i]);
}
// listas que a classe pode usar (Segredos Mágicos do Bardo e Descobertas Mágicas abrem outras listas)
export function listasDe(h) { const c = h.cls; const l = [c]; if (c === 'bardo' && h.nivel >= 10) l.push('clerigo', 'druida', 'mago'); return l; }
export function magiasDisponiveis(h, { truque = false } = {}) {
  const maxNv = maxCirculo(h); const ls = listasDe(h); const extra = h.cls === 'bardo' && h.nivel >= 6 ? ['clerigo', 'druida', 'mago'] : [];
  return Object.entries(MAGIAS).filter(([, m]) => (truque ? m.nv === 0 : m.nv > 0 && m.nv <= maxNv) && (m.cls.some((c) => ls.includes(c)) || (h.cls === 'bruxo' && truque && (h.esc && (h.esc.invoc || []).includes('pacto_tomo'))) || (extra.length && m.cls.some((c) => extra.includes(c)))))
    .map(([id, m]) => ({ id, ...m })).sort((a, b) => a.nv - b.nv || a.nome.localeCompare(b.nome));
}
export function maxCirculo(h) { const s = slotsDe(h.cls, h.nivel); let n = s.length; if (h.cls === 'bruxo') n = Math.min(5, n); return n; }
export const maxPreparadas = (h) => esc(h.cls, 'max-prepared', h.nivel);
export function maxTruques(h) {
  const e = h.esc || {}; let n = esc(h.cls, 'cantrips-known', h.nivel);
  if ((h.cls === 'clerigo' && e.ordem === 'taumaturgo') || (h.cls === 'druida' && e.ordem === 'mago')) n += 1;
  if (h.cls === 'bruxo' && (e.invoc || []).includes('pacto_tomo')) n += 3; return n;
}
export const usaGrimorio = (cls) => cls === 'mago'; // aprende magias num livro e prepara a partir dele
export const trocaNoDescanso = (cls) => ['clerigo', 'druida', 'mago', 'paladino', 'patrulheiro'].includes(cls); // pode refazer a lista a cada dia (descanso longo)
// Arcanum Místico (Bruxo 11+): uma magia de 6º, 7º, 8º e 9º círculos, 1×/dia cada
export const ARCANUM = [[11, 6], [13, 7], [15, 8], [17, 9]];
export const arcanumOpcoes = (circ) => Object.entries(MAGIAS).filter(([, m]) => m.nv === circ && m.cls.includes('bruxo')).map(([id, m]) => ({ id, ...m }));

// ---------------- escolhas por nível ----------------
// devolve a lista de escolhas que o nível L da classe pede (o painel de subida de nível percorre esta lista)
export function escolhasDoNivel(h, L) {
  const c = h.cls, d = CLS_SRD[c]; if (!d) return []; const out = []; const e = h.esc || {};
  const ganhou = (en) => nivelDe(c, en) === L;
  if (L === d.subNv) out.push({ tipo: 'sub' });
  if (ganhou('Fighting Style') || ganhou('Additional Fighting Style')) out.push({ tipo: 'estilo' });
  if (c === 'clerigo' && L === 1) out.push({ tipo: 'ordem', cat: 'divina' });
  if (c === 'druida' && L === 1) out.push({ tipo: 'ordem', cat: 'primal' });
  if (c === 'clerigo' && L === 7) out.push({ tipo: 'golpes' });
  if (c === 'druida' && L === 7) out.push({ tipo: 'furia' });
  if (c === 'druida' && L === 3) out.push({ tipo: 'terra' });
  if (c === 'feiticeiro' && L === 6) out.push({ tipo: 'elemento' });
  if (c === 'bruxo' && L === 10) out.push({ tipo: 'resInfera' });
  if (c === 'patrulheiro' && L === 3) out.push({ tipo: 'presa' });
  if (c === 'patrulheiro' && L === 7) out.push({ tipo: 'tatica' });
  if (c === 'monge' && L === 3) out.push({ tipo: 'maoEsp' });
  if (c === 'feiticeiro' && (L === 2 || L === 10 || L === 17)) out.push({ tipo: 'metamagia', n: 2 });
  if (c === 'bruxo') { const n = esc(c, 'invocations-known', L) - esc(c, 'invocations-known', L - 1); if (n > 0) out.push({ tipo: 'invoc', n }); }
  if (d.asi.includes(L)) out.push({ tipo: L === 19 ? 'epica' : 'asi' });
  if (c === 'bruxo') for (const [nv, circ] of ARCANUM) if (L === nv) out.push({ tipo: 'arcanum', circ });
  if (c === 'mago' && L === 18) out.push({ tipo: 'maestriaMagia' });
  if (c === 'mago' && L === 20) out.push({ tipo: 'assinatura' });
  if (conjurador(c)) {
    const t0 = L > 1 ? maxTruques({ ...h, nivel: L - 1 }) : 0, t1 = maxTruques({ ...h, nivel: L }); if (t1 > t0 || L === 1) out.push({ tipo: 'truques', n: t1 - t0 });
    if (usaGrimorio(c)) out.push({ tipo: 'grimorio', n: L === 1 ? 6 : 2 });
    out.push({ tipo: 'preparar' });
  }
  void e; return out;
}
// preenche automaticamente escolhas que ainda não foram feitas (personagens antigos, NPCs e o modo automático)
export function autoEscolhas(h, ateL = h.nivel) {
  const e = (h.esc ||= {}); const c = h.cls; const at = h._atr || {};
  for (let L = 1; L <= ateL; L++) for (const q of escolhasDoNivel(h, L)) {
    if (q.tipo === 'sub') e.sub = true;
    if (q.tipo === 'estilo') { e.estilo ||= []; const pref = c === 'patrulheiro' ? 'arquearia' : c === 'guerreiro' && e.estilo.includes('defensivo') ? 'armas_grandes' : 'defensivo'; const op = Object.keys(ESTILOS).find((k) => k === pref && !e.estilo.includes(k)) || Object.keys(ESTILOS).find((k) => !e.estilo.includes(k)); if (op && e.estilo.length < (L >= 7 && c === 'guerreiro' ? 2 : 1)) e.estilo.push(op); }
    if (q.tipo === 'ordem') e.ordem ||= q.cat === 'divina' ? 'protetor' : 'guardiao';
    if (q.tipo === 'golpes') e.golpes ||= 'divino'; if (q.tipo === 'furia') e.furia ||= 'primal'; if (q.tipo === 'terra') e.terra ||= 'temperada';
    if (q.tipo === 'elemento') e.elemento ||= 'fogo'; if (q.tipo === 'resInfera') e.resInfera ||= 'fogo'; if (q.tipo === 'presa') e.presa ||= 'colosso'; if (q.tipo === 'tatica') e.tatica ||= 'multi'; if (q.tipo === 'maoEsp') e.maoEsp ||= 'derrubar';
    if (q.tipo === 'metamagia') { e.meta ||= []; const pref = ['acelerada', 'cuidadosa', 'potencializada', 'elevada', 'gemea', 'distante']; let n = q.n; for (const k of pref) if (n > 0 && !e.meta.includes(k) && e.meta.length < metaMax(L)) { e.meta.push(k); n--; } }
    if (q.tipo === 'invoc') { e.invoc ||= []; const pref = ['agonizante', 'armadura_sombras', 'repulsora', 'vigor_infero', 'mente_mistica', 'pacto_tomo', 'lanca_mistica', 'visao_diabo', 'licoes_primeiros', 'mascara_faces', 'visoes_nevoa', 'salto_outro', 'um_sombras', 'passo_ascendente', 'sussurros_tumulo', 'visoes_reinos', 'visao_bruxa']; let n = q.n; for (const k of pref) if (n > 0 && !e.invoc.includes(k) && INVOCACOES[k].nv <= L && e.invoc.length < esc(c, 'invocations-known', L)) { e.invoc.push(k); n--; } }
    if (q.tipo === 'asi') { h.asiEsc ||= {}; if (!h.asiEsc[L]) { const p = (CLS_SRD[c].prim || ['FOR'])[0]; const tot = (a) => (at[a] || 10) + (bonusAtributos(h)[a] || 0); const alvo = tot(p) <= 18 ? p : ['CON', 'DES', 'SAB', 'CAR', 'FOR', 'INT'].find((a) => a !== p && tot(a) <= 18) || 'CON'; h.asiEsc[L] = { tipo: 'asi', a: { [alvo]: 2 } }; } }
    if (q.tipo === 'epica') { e.epica ||= 'proeza'; e.epicaAtr ||= (CLS_SRD[c].prim || ['FOR'])[0]; }
    if (q.tipo === 'arcanum') { e.arcanum ||= {}; if (!e.arcanum[q.circ]) { const op = arcanumOpcoes(q.circ).sort((a, b) => nota(b) - nota(a))[0]; if (op) e.arcanum[q.circ] = op.id; } }
    if (q.tipo === 'maestriaMagia') e.maestriaMagia ||= ['misseis', 'm_misty_step'].filter((i) => MAGIAS[i]);
    if (q.tipo === 'assinatura') e.assinatura ||= ['bola_fogo', 'relampago'].filter((i) => MAGIAS[i]);
  }
  autoMagias(h); return h;
}
export const metaMax = (L) => (L >= 17 ? 6 : L >= 10 ? 4 : L >= 2 ? 2 : 0);
// pontuação simples para escolher magias automaticamente (dano e cura primeiro)
const nota = (m) => (m.tipo === 'salva' ? 9 : m.tipo === 'atq' ? 8 : m.tipo === 'auto' ? 8 : m.tipo === 'cura' ? 7 : m.tipo === 'ctrl' ? 6 : m.tipo === 'buff' ? 5 : m.tipo === 'invoca' ? 5 : m.util ? 1 : 3) + m.nv * 0.6;
export function autoMagias(h) {
  if (!conjurador(h.cls)) { h.mag = { truques: [], prep: [], livro: [] }; return; }
  const g = (h.mag ||= { truques: [], prep: [], livro: [] }); g.truques ||= []; g.prep ||= []; g.livro ||= [];
  const tr = magiasDisponiveis(h, { truque: true }); const ok = new Set(tr.map((m) => m.id)); g.truques = g.truques.filter((i) => ok.has(i));
  for (const m of tr.slice().sort((a, b) => nota(b) - nota(a))) if (g.truques.length < maxTruques(h) && !g.truques.includes(m.id)) g.truques.push(m.id);
  const disp = magiasDisponiveis(h); const sempre = new Set(sempreProntas(h));
  if (usaGrimorio(h.cls)) { const alvo = 6 + 2 * (h.nivel - 1); for (const m of disp.slice().sort((a, b) => nota(b) - nota(a))) if (g.livro.length < alvo && !g.livro.includes(m.id)) g.livro.push(m.id); }
  const fonte = usaGrimorio(h.cls) ? disp.filter((m) => g.livro.includes(m.id)) : disp; const okp = new Set(fonte.map((m) => m.id));
  g.prep = g.prep.filter((i) => okp.has(i) && !sempre.has(i)); const max = maxPreparadas(h);
  for (const m of fonte.slice().sort((a, b) => nota(b) - nota(a))) if (g.prep.length < max && !g.prep.includes(m.id) && !sempre.has(m.id)) g.prep.push(m.id);
}
// magias que o herói pode conjurar agora (preparadas + sempre preparadas + truques + arcanum)
export function magiasProntas(h) {
  const g = h.mag || {}; const s = new Set([...(g.truques || []), ...(g.prep || []), ...sempreProntas(h)]);
  if (h.cls === 'bruxo' && h.esc && h.esc.arcanum) for (const id of Object.values(h.esc.arcanum)) s.add(id);
  return s;
}

// ---------------- atributos de subida (Aumento no Valor de Atributo / bênçãos) ----------------
export function bonusAtributos(h) {
  const o = {}; const e = h.esc || {}; const add = (a, v) => { if (a) o[a] = (o[a] || 0) + v; };
  for (const [L, x] of Object.entries(h.asiEsc || {})) { if (+L > h.nivel || !x) continue; if (x.tipo === 'asi') for (const [a, v] of Object.entries(x.a || {})) add(a, v); else if (x.tipo === 'talento' && x.atr) add(x.atr, 1); }
  if (e.epica && h.nivel >= 19) add(e.epicaAtr, 1);
  for (const [a, v] of Object.entries(h.asi || {})) add(a, v); // legado
  return o;
}
export const talentosDe = (h) => Object.entries(h.asiEsc || {}).filter(([L, x]) => +L <= h.nivel && x && x.tipo === 'talento').map(([, x]) => x.id);
export function limiteAtributo(h, a) { const e = h.esc || {}; if (e.epica && e.epicaAtr === a && h.nivel >= 19) return 30; return 20; }
