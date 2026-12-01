// Painel de subida de nível (abre sozinho ao subir) e de magias (preparadas / truques / grimório).
// Mostra o que o nível trouxe (características do SRD 5.2, PV, espaços, recursos) e pede as escolhas: subclasse,
// estilo de luta, ordem, invocações, metamagias, Aumento no Valor de Atributo/talento, truques e magias.
import * as St from './store.js';
import * as R from './rules.js';
import * as C5 from './classes.js';
import { CLASSES, MAGIAS, ATRIBUTOS, ATR_NOME } from './srd.js';
import { registrar, abrirPainel, fecharPainel, rerender, esc, toast, confirmar } from './uibase.js';
import * as Au from './audio.js';

const S = () => St.S;
const H = () => St.S.heroi;
let vis = { L: null, aba: 'tr', fNv: 1, abrir: {} };
const ICO = { atq: '🎯', salva: '💥', auto: '✨', cura: '💚', ctrl: '🌀', buff: '🛡️', invoca: '👥', sono: '💤', util: '📜', tele: '🌀', revive: '🕊️', muro: '🧱', limpa: '💧', dispel: '🚫', banir: '🌌', dominar: '🧠', desejo: '🌟' };
const curto = (t, n = 150) => { t = String(t || '').replace(/\s*\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; };
const paras = (t) => String(t || '').split('\n').filter(Boolean).map((x) => `<p class="peq">${esc(x)}</p>`).join('');

function nivelAlvo() { const h = H(); const p = (h.pend || []).filter((x) => x <= h.nivel); if (vis.L && vis.L <= h.nivel) return vis.L; return p.length ? Math.min(...p) : h.nivel; }
const pendente = (L) => (H().pend || []).includes(L);

// ---------------- blocos de escolha ----------------
const card = (sel, k, v, titulo, txt, off = false, extra = '') => `<button class="nv-op ${sel ? 'sel' : ''} ${off ? 'off' : ''}" data-act="esc" data-k="${k}" data-v="${esc(v)}" ${off ? 'disabled' : ''}><b>${esc(titulo)}</b><span>${esc(txt)}</span>${extra}</button>`;
function radio(k, ops, atual, titulo) { return `<h4 class="nv-h">${esc(titulo)}</h4><div class="nv-ops">${Object.entries(ops).map(([v, o]) => card(atual === v, k, v, o.n || o, o.r || '')).join('')}</div>`; }
function blocoEscolha(q, L) {
  const h = H(), e = (h.esc ||= {}), c = h.cls, info = C5.info(c);
  switch (q.tipo) {
    case 'sub': return `<h4 class="nv-h">Subclasse</h4><div class="card nv-sub"><b>◆ ${esc(info.sub.nome)}</b>${paras(curto(info.sub.desc, 420))}<p class="peq suave">O SRD traz uma subclasse por classe; ela já está escolhida e suas características aparecem marcadas com ◆.</p></div>`;
    case 'estilo': { const max = contaAte(h, 'estilo'); const lst = e.estilo || []; return `<h4 class="nv-h">Estilo de Luta <small>${lst.length}/${max}</small></h4><div class="nv-ops">${Object.entries(C5.ESTILOS).map(([v, o]) => card(lst.includes(v), 'estilo', v, o.n, o.r, !lst.includes(v) && lst.length >= max)).join('')}</div>`; }
    case 'ordem': return radio('ordem', q.cat === 'divina' ? C5.ORDEM_DIVINA : C5.ORDEM_PRIMAL, e.ordem, q.cat === 'divina' ? 'Ordem Divina' : 'Ordem Primordial');
    case 'golpes': return radio('golpes', C5.GOLPES_ABEN, e.golpes, 'Golpes Abençoados');
    case 'furia': return radio('furia', C5.FURIA_ELEM, e.furia, 'Fúria Elemental');
    case 'terra': return radio('terra', Object.fromEntries(Object.entries(C5.TERRAS).map(([k, t]) => [k, { n: t.n, r: `Resistência: ${t.el}. Magias: ${Object.values(t.mag).flat().join(', ')}` }])), e.terra, 'Tipo de Terra (Círculo da Terra)');
    case 'elemento': return radio('elemento', Object.fromEntries(Object.entries(C5.ELEMENTOS).map(([k, n]) => [k, { n, r: 'Resistência e +CAR no dano de magias desse tipo' }])), e.elemento, 'Afinidade Elemental');
    case 'resInfera': return radio('resInfera', Object.fromEntries(Object.entries(C5.RES_INFERA).map(([k, n]) => [k, { n, r: 'Resistência a esse tipo de dano' }])), e.resInfera, 'Resistência Ínfera');
    case 'presa': return radio('presa', C5.PRESA, e.presa, 'Presa do Caçador');
    case 'tatica': return radio('tatica', C5.TATICA, e.tatica, 'Táticas Defensivas');
    case 'maoEsp': return radio('maoEsp', C5.MAO_ESPALMADA, e.maoEsp, 'Técnica da Mão Espalmada (efeito na Rajada)');
    case 'metamagia': { const max = C5.metaMax(h.nivel); const lst = e.meta || []; return `<h4 class="nv-h">Metamagias <small>${lst.length}/${max}</small></h4><div class="nv-ops">${Object.entries(C5.METAMAGIAS).map(([v, o]) => card(lst.includes(v), 'meta', v, `${o.n} (${o.pf} PF)`, o.r, !lst.includes(v) && lst.length >= max)).join('')}</div>`; }
    case 'invoc': { const max = C5.esc('bruxo', 'invocations-known', h.nivel); const lst = e.invoc || []; return `<h4 class="nv-h">Invocações Místicas <small>${lst.length}/${max}</small></h4><div class="nv-ops">${Object.entries(C5.INVOCACOES).map(([v, o]) => { const trava = o.nv > h.nivel || (o.req && !lst.includes(o.req)); return card(lst.includes(v), 'invoc', v, o.n + (o.nv > 1 ? ` · nv ${o.nv}` : ''), o.r + (o.req ? ` (exige ${C5.INVOCACOES[o.req].n})` : ''), !lst.includes(v) && (trava || lst.length >= max)); }).join('')}</div>`; }
    case 'asi': return blocoAsi(L);
    case 'epica': { const atr = ATRIBUTOS.map((a) => `<button class="btn peq ${e.epicaAtr === a ? 'pri' : ''}" data-act="esc" data-k="epicaAtr" data-v="${a}">${a} +1</button>`).join(''); return radio('epica', C5.EPICAS, e.epica, 'Bênção Épica (talento de nível 19)') + `<div class="linha" style="gap:4px;flex-wrap:wrap;margin:6px 0">${atr}</div><p class="peq suave">A bênção também aumenta um atributo em 1 (máximo 30).</p>`; }
    case 'arcanum': { const ops = C5.arcanumOpcoes(q.circ); const at = (e.arcanum || {})[q.circ]; return `<h4 class="nv-h">Arcanum Místico — ${q.circ}º círculo (1×/dia, sem espaço)</h4><div class="nv-ops">${ops.map((m) => card(at === m.id, 'arcanum' + q.circ, m.id, m.nome, curto(m.desc, 110))).join('')}</div>`; }
    case 'maestriaMagia': { const lv = (h.mag && h.mag.livro) || []; const at = e.maestriaMagia || []; return `<h4 class="nv-h">Maestria de Magias (uma de 1º e uma de 2º, à vontade)</h4><div class="nv-ops">${lv.filter((i) => MAGIAS[i] && [1, 2].includes(MAGIAS[i].nv)).map((i) => card(at.includes(i), 'maestriaMagia', i, `${MAGIAS[i].nome} (${MAGIAS[i].nv}º)`, curto(MAGIAS[i].desc, 90))).join('')}</div>`; }
    case 'assinatura': { const lv = (h.mag && h.mag.livro) || []; const at = e.assinatura || []; return `<h4 class="nv-h">Assinatura Mágica (duas de 3º, sempre preparadas, 1× grátis cada)</h4><div class="nv-ops">${lv.filter((i) => MAGIAS[i] && MAGIAS[i].nv === 3).map((i) => card(at.includes(i), 'assinatura', i, MAGIAS[i].nome, curto(MAGIAS[i].desc, 90), !at.includes(i) && at.length >= 2)).join('')}</div>`; }
    default: return '';
  }
}
function contaAte(h, tipo) { let n = 0; for (let L = 1; L <= h.nivel; L++) n += C5.escolhasDoNivel(h, L).filter((q) => q.tipo === tipo).length; return n; }
function blocoAsi(L) {
  const h = H(); h.asiEsc ||= {}; const x = h.asiEsc[L] || (h.asiEsc[L] = { tipo: 'asi', a: {} }); const A = R.atributos(S());
  const pts = Object.values(x.a || {}).reduce((t, v) => t + v, 0);
  const modos = `<div class="linha" style="gap:6px;margin:4px 0"><button class="btn peq ${x.tipo === 'asi' ? 'pri' : ''}" data-act="asiModo" data-v="asi" data-l="${L}">Aumento no Valor de Atributo</button><button class="btn peq ${x.tipo === 'talento' ? 'pri' : ''}" data-act="asiModo" data-v="talento" data-l="${L}">Talento</button></div>`;
  if (x.tipo === 'asi') return `<h4 class="nv-h">Aumento no Valor de Atributo <small>${pts}/2 pontos</small></h4>${modos}<div class="nv-atr">${ATRIBUTOS.map((a) => `<button class="nv-at ${(x.a[a] || 0) ? 'sel' : ''}" data-act="asiMais" data-a="${a}" data-l="${L}"><small>${ATR_NOME[a]}</small><b>${A[a] - (x.a[a] || 0)}</b><i>${x.a[a] ? '+' + x.a[a] : ''}</i></button>`).join('')}</div><div class="linha" style="gap:6px"><button class="btn peq" data-act="asiZera" data-l="${L}">Zerar</button><span class="peq suave">Toque num atributo para somar +1 (máximo 20). Seus atributos continuam crescendo com o treino na vida real; isto soma por cima.</span></div>`;
  const tal = Object.entries(C5.TALENTOS).filter(([k]) => k !== 'asi');
  const atrIm = x.id === 'imobilizador' ? `<div class="linha" style="gap:4px">${['FOR', 'DES'].map((a) => `<button class="btn peq ${x.atr === a ? 'pri' : ''}" data-act="asiTalAtr" data-a="${a}" data-l="${L}">${a} +1</button>`).join('')}</div>` : '';
  return `<h4 class="nv-h">Talento</h4>${modos}<div class="nv-ops">${tal.map(([k, o]) => `<button class="nv-op ${x.id === k ? 'sel' : ''}" data-act="asiTal" data-v="${k}" data-l="${L}"><b>${esc(o.n)}</b><span>${esc(o.r)}</span></button>`).join('')}</div>${atrIm}`;
}

// ---------------- magias: truques, preparadas, grimório ----------------
export function secaoMagias(modoNivel) {
  const h = H(); if (!C5.conjurador(h.cls)) return ''; const g = (h.mag ||= { truques: [], prep: [], livro: [] });
  const maxT = C5.maxTruques(h), maxP = C5.maxPreparadas(h), sempre = C5.sempreProntas(h), grim = C5.usaGrimorio(h.cls); const maxLivro = 6 + 2 * (h.nivel - 1);
  const podeP = modoNivel || C5.trocaNoDescanso(h.cls); const podeT = modoNivel; const maxC = C5.maxCirculo(h);
  const abas = [['tr', `Truques ${g.truques.length}/${maxT}`], ['pr', `Preparadas ${g.prep.length}/${maxP}`]]; if (grim) abas.push(['lv', `Grimório ${g.livro.length}/${maxLivro}`]); if (sempre.length) abas.push(['sp', `Sempre prontas ${sempre.length}`]);
  if (!abas.some((a) => a[0] === vis.aba)) vis.aba = 'tr';
  let lista = [];
  if (vis.aba === 'tr') lista = C5.magiasDisponiveis(h, { truque: true });
  else if (vis.aba === 'pr') lista = (grim ? C5.magiasDisponiveis(h).filter((m) => g.livro.includes(m.id)) : C5.magiasDisponiveis(h)).filter((m) => !sempre.includes(m.id));
  else if (vis.aba === 'lv') lista = C5.magiasDisponiveis(h);
  else lista = sempre.map((id) => ({ id, ...MAGIAS[id] }));
  const nvs = [...new Set(lista.map((m) => m.nv))].sort((a, b) => a - b); if (vis.aba !== 'tr' && vis.aba !== 'sp' && !nvs.includes(vis.fNv)) vis.fNv = nvs[0] || 1;
  const filtro = vis.aba === 'tr' || vis.aba === 'sp' ? '' : `<div class="linha" style="gap:4px;flex-wrap:wrap;margin:6px 0">${nvs.map((n) => `<button class="btn peq fixo ${vis.fNv === n ? 'pri' : ''}" data-act="mfNv" data-v="${n}">${n}º</button>`).join('')}</div>`;
  const ativo = (id) => (vis.aba === 'tr' ? g.truques.includes(id) : vis.aba === 'pr' ? g.prep.includes(id) : vis.aba === 'lv' ? g.livro.includes(id) : true);
  const vistos = (vis.aba === 'tr' || vis.aba === 'sp' ? lista : lista.filter((m) => m.nv === vis.fNv)).slice().sort((a, b) => ativo(b.id) - ativo(a.id));
  const cheio = vis.aba === 'tr' ? g.truques.length >= maxT : vis.aba === 'pr' ? g.prep.length >= maxP : vis.aba === 'lv' ? g.livro.length >= maxLivro : true;
  const pode = vis.aba === 'tr' ? podeT : vis.aba === 'pr' ? podeP : vis.aba === 'lv' ? modoNivel : false;
  const regra = vis.aba === 'tr' ? (podeT ? 'Escolha seus truques (à vontade, sem gastar espaço).' : 'Truques só mudam ao subir de nível.')
    : vis.aba === 'pr' ? (podeP ? (C5.trocaNoDescanso(h.cls) ? 'Você pode refazer esta lista fora de combate (descanso longo).' : 'Bardo, Feiticeiro e Bruxo trocam magias só ao subir de nível.') : 'Bardo, Feiticeiro e Bruxo trocam magias só ao subir de nível.')
    : vis.aba === 'lv' ? 'Magias novas entram no grimório ao subir de nível (2 por nível; 6 no 1º).' : 'Concedidas pela subclasse ou característica; não contam no limite.';
  const linhas = vistos.map((m) => { const on = ativo(m.id); const off = !pode || (!on && cheio); const tag = m.nv ? `${m.nv}º` : 'truque';
    return `<div class="nv-mag ${on ? 'on' : ''}"><div class="nv-mag-t"><span class="ico">${ICO[m.tipo] || '✦'}</span><b>${esc(m.nome)}</b><small>${tag}${m.dado ? ' · ' + esc(m.dado) + (m.dano ? ' ' + esc(m.dano) : '') : ''}${m.conc ? ' · conc.' : ''}${m.util ? ' · fora de combate' : ''}</small></div><p class="peq suave">${esc(curto(m.desc, 170))}</p>${vis.aba === 'sp' ? '<span class="chip ok">sempre</span>' : `<button class="btn peq ${on ? 'pri' : ''}" data-act="mTog" data-id="${m.id}" ${off && !on ? 'disabled' : ''} ${!pode ? 'disabled' : ''}>${on ? (vis.aba === 'lv' ? '✓ No grimório' : '✓ Preparada') : vis.aba === 'lv' ? 'Copiar' : 'Preparar'}</button>`}</div>`; }).join('');
  return `<h3 class="nv-sec">Magias <small>(círculo máximo ${maxC}º)</small></h3><div class="pp-sub">${abas.map(([k, n]) => `<button class="${vis.aba === k ? 'sel' : ''}" data-act="mAba" data-k="${k}">${n}</button>`).join('')}</div><p class="peq suave">${esc(regra)}</p>${filtro}<div class="nv-mags">${linhas || '<p class="suave">Nada neste círculo.</p>'}</div>`;
}

// ---------------- painel de nível ----------------
function render() {
  const s = S(), h = H(), cls = CLASSES[h.cls], info = C5.info(h.cls); const L = nivelAlvo(); vis.L = L; const d = R.derivar(s);
  const feats = C5.caracteristicas(h.cls, L - 1, L); const qs = C5.escolhasDoNivel(h, L).filter((q) => !['truques', 'grimorio', 'preparar'].includes(q.tipo));
  const sl = C5.slotsDe(h.cls, L), slA = L > 1 ? C5.slotsDe(h.cls, L - 1) : []; const slTxt = sl.map((n, i) => (n ? `<span class="chip ${n > (slA[i] || 0) ? 'ok' : ''}">${i + 1}º ×${n}</span>` : '')).join('');
  const niveis = Array.from({ length: h.nivel }, (_, i) => i + 1);
  const pend = (h.pend || []).filter((x) => x <= h.nivel);
  const chips = `<div class="nv-niveis">${niveis.map((n) => `<button class="${n === L ? 'sel' : ''} ${pend.includes(n) ? 'pend' : ''}" data-act="nvL" data-v="${n}">${n}</button>`).join('')}</div>`;
  const ft = feats.map((f) => { const auto = C5.MEC.has(f.en); return `<details class="nv-feat" ${vis.abrir[f.id] ? 'open' : ''}><summary data-act="nvAbre" data-id="${f.id}"><b>${f.sub ? '◆ ' : ''}${esc(f.n)}</b><span class="tag ${auto ? 'auto' : 'narr'}">${auto ? '⚙️ automático no jogo' : '📜 narrativo'}</span></summary>${paras(f.d)}</details>`; }).join('');
  const prep = C5.conjurador(h.cls) ? `<span class="chip">Truques ${C5.maxTruques({ ...h, nivel: L })}</span><span class="chip">Preparadas ${C5.maxPreparadas({ ...h, nivel: L })}</span>` : '';
  return `${chips}<div class="card nv-topo"><div class="nv-tit">${cls.emoji} <b>${esc(cls.nome)}</b> · nível ${L}${L >= info.subNv ? ` · ◆ ${esc(info.sub.nome)}` : ''}${pendente(L) ? ' <span class="chip ok">novo</span>' : ''}</div>
    <div class="linha" style="gap:5px;flex-wrap:wrap"><span class="chip">PV máx atual ${d.hpMax}</span><span class="chip">Proficiência +${R.bonusProf(L)}</span>${prep}${slTxt}</div></div>
    <h3 class="nv-sec">O que este nível traz</h3>${ft || '<p class="peq suave">Nenhuma característica nova neste nível — mas PV, proficiência e magias crescem.</p>'}
    ${qs.length ? `<h3 class="nv-sec">Escolhas</h3>${qs.map((q) => blocoEscolha(q, L)).join('')}` : ''}
    ${C5.conjurador(h.cls) ? secaoMagias(true) : ''}
    <div class="nv-rodape">${pendente(L) ? `<button class="btn pri bloco" data-act="nvOk">Confirmar nível ${L}${pend.length > 1 ? ` (faltam ${pend.length - 1})` : ''}</button>` : '<button class="btn bloco" data-act="fechar">Fechar</button>'}</div>`;
}
function aplicar() { const s = S(); s.recursosMax = St.recMaxDe(s); for (const [k, v] of Object.entries(s.recursosMax.cont)) if (s.recursos.cont[k] == null) s.recursos.cont[k] = v; St.salvaEmite && St.salvaEmite(); }
const acoes = {
  nvL: (el) => { vis.L = +el.dataset.v; rerender(); },
  nvAbre: (el, e) => { e && e.preventDefault(); vis.abrir[el.dataset.id] = !vis.abrir[el.dataset.id]; rerender(); },
  esc: (el) => {
    const h = H(), e = (h.esc ||= {}); const k = el.dataset.k, v = el.dataset.v;
    const multi = (arr, max) => { const a = (e[arr] ||= []); const i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else if (a.length < max) a.push(v); else toast('Limite atingido: desmarque outra opção.'); };
    if (k === 'estilo') multi('estilo', contaAte(h, 'estilo'));
    else if (k === 'meta') multi('meta', C5.metaMax(h.nivel));
    else if (k === 'invoc') { multi('invoc', C5.esc('bruxo', 'invocations-known', h.nivel)); for (const [x, o] of Object.entries(C5.INVOCACOES)) if (o.req && e.invoc.includes(x) && !e.invoc.includes(o.req)) e.invoc.splice(e.invoc.indexOf(x), 1); C5.autoMagias(h); }
    else if (k.startsWith('arcanum')) { (e.arcanum ||= {})[k.slice(7)] = v; }
    else if (k === 'maestriaMagia') { const nv = MAGIAS[v].nv; e.maestriaMagia = (e.maestriaMagia || []).filter((i) => MAGIAS[i] && MAGIAS[i].nv !== nv); e.maestriaMagia.push(v); }
    else if (k === 'assinatura') { const a = (e.assinatura ||= []); const i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else if (a.length < 2) a.push(v); }
    else { e[k] = v; if (k === 'ordem' || k === 'terra') C5.autoMagias(h); }
    aplicar(); rerender();
  },
  asiModo: (el) => { const h = H(); const L = +el.dataset.l; h.asiEsc[L] = el.dataset.v === 'asi' ? { tipo: 'asi', a: {} } : { tipo: 'talento', id: 'alerta' }; aplicar(); rerender(); },
  asiMais: (el) => { const h = H(); const L = +el.dataset.l; const x = h.asiEsc[L]; const a = el.dataset.a; const pts = Object.values(x.a).reduce((t, v) => t + v, 0); const A = R.atributos(S()); if (pts >= 2) { toast('Já usou os 2 pontos. Toque em Zerar para refazer.'); return; } if (A[a] >= 20) { toast('Esse atributo já está em 20.'); return; } x.a[a] = (x.a[a] || 0) + 1; aplicar(); rerender(); },
  asiZera: (el) => { const h = H(); h.asiEsc[+el.dataset.l] = { tipo: 'asi', a: {} }; aplicar(); rerender(); },
  asiTal: (el) => { const h = H(); const x = h.asiEsc[+el.dataset.l]; x.id = el.dataset.v; x.atr = x.id === 'imobilizador' ? x.atr || 'FOR' : null; aplicar(); rerender(); },
  asiTalAtr: (el) => { const h = H(); h.asiEsc[+el.dataset.l].atr = el.dataset.a; aplicar(); rerender(); },
  mAba: (el) => { vis.aba = el.dataset.k; rerender(); },
  mfNv: (el) => { vis.fNv = +el.dataset.v; rerender(); },
  mTog: (el) => {
    const h = H(), g = h.mag; const id = el.dataset.id; const k = vis.aba === 'tr' ? 'truques' : vis.aba === 'pr' ? 'prep' : 'livro'; const max = k === 'truques' ? C5.maxTruques(h) : k === 'prep' ? C5.maxPreparadas(h) : 6 + 2 * (h.nivel - 1);
    const a = g[k]; const i = a.indexOf(id); if (i >= 0) { a.splice(i, 1); if (k === 'livro') g.prep = g.prep.filter((x) => x !== id); } else if (a.length < max) a.push(id); else { toast('Limite atingido: desmarque outra.'); return; }
    Au.sfx('select'); aplicar(); rerender();
  },
  nvOk: async () => {
    const h = H(); const L = nivelAlvo(); const g = h.mag || {};
    if (C5.conjurador(h.cls) && (g.prep || []).length < C5.maxPreparadas(h) && !(await confirmar('Magias por preparar', `Você preparou ${(g.prep || []).length} de ${C5.maxPreparadas(h)} magias. Confirmar assim mesmo?`, 'Confirmar', 'Voltar'))) return;
    h.pend = (h.pend || []).filter((x) => x !== L); aplicar(); Au.sfx('confirm');
    const resto = h.pend.filter((x) => x <= h.nivel); if (resto.length) { vis.L = Math.min(...resto); rerender(); return; }
    vis.L = null; fecharPainel(); toast(`Nível ${L} confirmado!`);
  },
};
registrar('nivel', { titulo: () => 'Subir de nível', render, acoes, classe: 'painel-nivel' });
registrar('magias', { titulo: 'Magias', render: () => { const h = H(); if (!C5.conjurador(h.cls)) return '<p class="suave">Sua classe não conjura magias.</p>'; return `<p class="peq suave">Na luta você só vê truques, magias preparadas e as sempre preparadas.</p>${secaoMagias(false)}`; }, acoes, classe: 'painel-nivel' });
export function abrirNivel(L = null) { vis.L = L; vis.aba = 'tr'; abrirPainel('nivel'); }
