// Motor de conversa: monta a cena de diálogo de cada NPC (só opções de fala), com reações à aparência, raça e classe do herói,
// tópicos que apontam o mapa e o Rei, missões ativas/concluídas e a afinidade crescente. Também roda visitas do Rei, sonhos, dádivas e Teo.
import * as St from './store.js';
import * as Camp from './campanha.js';
import * as R from './rules.js';
import { NPCS } from './story.js';
import { NPC_PERFIL, AFIN_RECOMPENSAS } from './personalidade.js';
import { ITENS } from './srd.js';
import { RACAS, MARCAS, ACESSORIOS } from './cosmeticos.js';
import { ATIT, RACA_L, MARCA_L, ACESS_L, CLASSE_L, QFALAS, VISITAS, DADIVAS, TEO, TOPICOS, SONHOS_INTRO } from './historia2.js';
import * as Au from './audio.js';
import { rel as relR, IMUNES, podeRomance, menuRomance, menuRude, modoInimigo, ehInimigo, estaPerdido, bomDia, mudarAfin, perderNpc, reiSabe } from './romance.js';

import { Dados } from './dados.js';
import * as Rc from './recrutas.js';
import { VISITAS_21, TOPICOS_MISSAO } from './missoes21.js';
const ATR_ROT = { FOR: 'Força', DES: 'Destreza', CON: 'Constituição', INT: 'Inteligência', SAB: 'Sabedoria', CAR: 'Carisma' };
const S = () => St.S; const rnd = (n) => Math.floor(Math.random() * n);
function ctx() {
  const s = S(), h = s.heroi, ap = h.ap || {}; const d = R.derivar(s);
  return { s, h, ap, raca: ap.raca || 'humano', cls: h.cls, cap: s.historia.cap, nivel: h.nivel, inercia: St.inerciaEf(s), moral: s.historia.moral, mod: d.M || {}, marca: MARCAS[ap.marca | 0] || 'Nenhuma', acess: ACESSORIOS[ap.acess | 0] || 'Nenhum', flags: s.historia.flags };
}
const rel = (id) => (S().npcs[id] ||= { afin: 0, ultimo: null });
const vistos = (id) => (rel(id).v ||= {});
const efeito = (G, e) => {
  if (!e) return; const s = S(), H = s.historia;
  if (e.moral) H.moral = Math.max(0, Math.min(100, H.moral + e.moral)); if (e.inercia) H.inercia = Math.max(0, Math.min(10, H.inercia + e.inercia));
  if (e.lore) { const p = Camp.lerPagina(s, e.lore); if (p) G.ui.toast(`📖 Nova página do Diário: ${p.t}`, 4200); } if (e.flag) H.flags[e.flag] = true; if (e.perde) perderNpc(e.perde); if (e.insp) s.heroi.insp = Math.min(3, (s.heroi.insp || 0) + e.insp); if (e.ouro) St.ganharOuro(e.ouro);
  if (e.flag) St.salvaEmite(); else St.salvar(); G.ui.hud && G.ui.hud();
};
function teste(c, atr, dc) { const r = 1 + rnd(20), m = (c.mod && c.mod[atr]) || 0, t = r + m; Dados.teste20(r, { mod: m, dc, rot: ATR_ROT[atr] || atr, ok: t >= dc }); return { r, m, t, ok: t >= dc, txt: `* d20 ${r}${m >= 0 ? '+' : ''}${m} = ${t} contra CD ${dc} — ${t >= dc ? 'sucesso' : 'falha'}` }; }

// opções "Sobre mim…": cada item usa a personalização do herói e rende afinidade na primeira vez
function sobreMim(id, c) {
  const att = ATIT[id] === 'desconfia' ? 1 : 0, out = [];
  out.push({ id: 'm_raca', rot: `Sou ${RACAS[c.raca] ? RACAS[c.raca].nome.toLowerCase() : 'viajante'}.`, tom: 'Raça', npc: [(RACA_L[c.raca] || RACA_L.humano)[att]] });
  if (c.marca !== 'Nenhuma' && MARCA_L[c.marca]) out.push({ id: 'm_marca', rot: `Esta marca (${c.marca.toLowerCase()})…`, tom: 'Aparência', npc: [MARCA_L[c.marca]] });
  if (c.acess !== 'Nenhum' && ACESS_L[c.acess]) out.push({ id: 'm_acess', rot: `Gostou do meu acessório?`, tom: 'Aparência', npc: [ACESS_L[c.acess]] });
  const cl = CLASSE_L[c.cls]; if (cl) out.push({ id: 'm_cls', rot: `(${cl[0]})`, tom: 'Classe', npc: [cl[1]] });
  if (c.ap.altura >= 2) out.push({ id: 'm_alt', rot: 'Sim, sou alto.', tom: 'Aparência', npc: ['Alto como a ponte da Garganta! Cuidado com os tetos baixos da estalagem.'] }); else if (c.ap.altura <= -2) out.push({ id: 'm_alt', rot: 'Sim, sou baixo.', tom: 'Aparência', npc: ['Baixinho e teimoso: a combinação que mais me incomoda e mais respeito.'] });
  if (c.ap.chifre !== undefined && c.raca === 'tiefling') out.push({ id: 'm_chifre', rot: 'Sobre meus chifres...', tom: 'Raça', npc: ['Chifres. O Vale não julga. Julga só quem para.'] });
  if (c.raca === 'draconato') out.push({ id: 'm_dra', rot: 'Posso soltar uma faísca. Quer ver?', tom: 'Raça', npc: ['Guarde o fôlego para a Inércia. Mas obrigado pela oferta.'] });
  return out;
}
const respFalas = (v, c) => (typeof v === 'function' ? v(c) : v);

export async function conversar(G, n, def, pf, ret, nome, extra) {
  const s = S(), id = n.id, ui = G.ui; const r = rel(id); const c = ctx(); const hoje = St.hoje(); const att = ATIT[id] === 'desconfia' ? 1 : 0;
  const di = (txt, extra = {}) => ui.dialogo(nome, Array.isArray(txt) ? txt : [txt], { retrato: ret, ...extra });
  // Abertura: primeira vez reage à aparência; depois, fala o contexto do dia
  const falas = def.falas || ['...']; const primeira = !r.viu; r.viu = true; if (primeira) St.memorizar(id, 'Vocês se conheceram.');
  const aberto = [];
  if (primeira) aberto.push((RACA_L[c.raca] || RACA_L.humano)[att]); else aberto.push(falas[rnd(falas.length)]);
  if (!primeira && extra && rnd(2) === 0) aberto.push(extra);
  if (!primeira && c.inercia >= 7 && rnd(3) === 0) aberto.push('A Névoa está pesada hoje. Respire fundo antes de seguir.');
  if (estaPerdido(id) || ehInimigo(id)) { Au.sfx('select'); await modoInimigo(G, id, ret, nome); St.salvar(); return false; }
  Au.sfx('select'); await di(aberto); await bomDia(G, id, ret, nome);
  // quests deste NPC
  const qs = () => Camp.QUESTS.filter((q) => q.npc === id && s.campanha.q[q.id]);
  const pred = n.painel ? { nome: (G.NOME_PAINEL && G.NOME_PAINEL[n.painel]) || 'o balcão' } : null; let abrir = false, sair = false, volta = 0;
  while (!sair) {
    const opc = []; const topicos = [...(TOPICOS_MISSAO[id] || []), ...(TOPICOS[id] || [])].filter((t) => !t.req || t.req(c));
    for (const t of topicos) opc.push({ id: 't:' + t.id, rot: t.rot, tom: t.tom || (t.id.startsWith('m_') ? (t.teste ? `Investigar · ${t.teste.atr} CD ${t.teste.dc}` : 'Investigar') : undefined), sub: vistos(id)[t.id] ? 'já conversado' : '' });
    for (const q of qs()) { const e = s.campanha.q[q.id]; opc.push({ id: 'q:' + q.id, rot: e.est === 'feita' ? `Sobre «${q.titulo}» (concluída)` : `Sobre «${q.titulo}»`, tom: q.tipo === 'principal' ? 'Missão' : 'Missão extra' }); }
    if (pred) opc.push({ id: 'serv', rot: serviçoFala(n.painel), tom: 'Serviço' });
    if (id === 'safira' && G.lojaSafira && c.flags.rei_derrotado) opc.push({ id: 'lojaS', rot: 'Ver as mercadorias de cura.', tom: 'Serviço' });
    if (id === 'tavi' || n.painel === 'taverna') opc.push({ id: 'merc', rot: 'Tem gente procurando trabalho?', tom: 'Contratar', sub: 'mercenários por semana' });
    if (Rc.RECRUTAS[id] && Rc.RECRUTAS[id].tipo === 'afinidade') { const ativo = Rc.ativos(s).includes(id); const pv = Rc.podeVirPorAfinidade(s, id, r.afin | 0); opc.push(ativo ? { id: 'rec-sai', rot: 'Fique por aqui um tempo.', tom: 'Grupo' } : { id: 'rec', rot: 'Venha comigo.', tom: 'Recrutar', sub: pv.ok ? `${Rc.RECRUTAS[id].cls} · ${Rc.RECRUTAS[id].sub}` : `precisa: ${pv.falta}` }); }
    opc.push({ id: 'eu', rot: 'Falar de mim…', tom: 'Você' });
    if (podeRomance(id)) opc.push({ id: 'rom', rot: 'Romance…', tom: '💞', sub: `Romance ${r.rom | 0}/15 · Afinidade ${r.afin}${S().historia.par && S().historia.par.id === id ? (S().historia.par.tipo === 'casado' ? ' · 💍 casados' : ' · 💞 namorando') : ''}` });
    if (pf && pf.afin) opc.push({ id: 'papo', rot: 'Bater um papo.', sub: r.ultimo === hoje ? `Afinidade ${r.afin} ♥ (já conversaram hoje)` : `Afinidade ${r.afin} ♥ · +1 por dia`, tom: 'Relação' });
    if (!IMUNES.has(id)) opc.push({ id: 'rude', rot: 'Ser grosseiro…', tom: 'Risco' });
    opc.push({ id: 'sair', rot: 'Até logo.' });
    const resp = await ui.dialogoEscolha({ nome, retrato: ret, texto: volta++ ? (pf && pf.gosta ? pf.gosta : 'Algo mais?') : (pf && pf.gosta ? pf.gosta : 'No que posso ajudar?'), opcoes: opc });
    if (resp === 'sair') { sair = true; await di(['» Até logo.', att ? 'Vá com cuidado.' : 'Volte sempre.']); }
    else if (resp === 'serv') { abrir = true; sair = true; await di([`» ${serviçoFala(n.painel)}`, 'Claro. Fique à vontade.']); }
    else if (resp === 'lojaS') await G.lojaSafira(G, ret, nome);
    else if (resp === 'papo') await papo(G, n, def, pf, ret, nome);
    else if (resp === 'eu') await menuEu(G, id, c, ret, nome);
    else if (resp === 'merc') await menuMercenarios(G, ret, nome);
    else if (resp === 'rec') { const d = Rc.RECRUTAS[id]; const rr = St.recrutarAfinidade(id, r.afin | 0); if (rr.ok) { Au.sfx('pr'); await di(['» Venha comigo.', d.frase, `* ${d.nome} (${d.cls}, ${d.sub}) se junta ao grupo. Vai lutar ao seu lado e subir de nível com você.`]); sair = true; } else await di(['» Venha comigo.', ...(RECUSA[id] || ['Ainda não. Não te conheço o bastante para morrer do seu lado.']), `(${rr.erro})`]); }
    else if (resp === 'rec-sai') { St.dispensar(id); await di(['» Fique por aqui um tempo.', 'Tudo bem. Quando precisar, sabe onde me achar.']); }
    else if (resp === 'rom') await menuRomance(G, id, ret, nome);
    else if (resp === 'rude') { await menuRude(G, id, ret, nome); if (ehInimigo(id)) sair = true; }
    else if (resp.startsWith('t:')) {
      const t = topicos.find((x) => 't:' + x.id === resp); if (!t) continue; vistos(id)[t.id] = true;
      if (t.teste) { const tt = teste(c, t.teste.atr, t.teste.dc); await di([`» ${t.rot}`, tt.txt, ...(tt.ok ? t.ok : t.falha)]); if (tt.ok) efeito(G, t.ef); }
      else { await di([`» ${t.rot}`, ...respFalas(t.npc, c)]); efeito(G, t.ef); }
    } else if (resp.startsWith('q:')) await falarMissao(G, id, resp.slice(2), c, ret, nome);
  }
  r.ultimo = r.ultimo || null; St.salvar(); return abrir;
}
const serviçoFala = (p) => ({ forja: 'Preciso da forja.', loja: 'Quero ver o que você vende.', mercador: 'Quero ver o que você vende.', arena: 'Quero treinar na Arena.', biblioteca: 'Vim estudar.', templo: 'Vim buscar a bênção.', taverna: 'Quero uma refeição.', alquimista: 'Preciso de poções.', guarda: 'Vim falar com a guarda.', estalagem: 'Preciso de um quarto.', trilha: 'Quero correr na trilha.', prefeitura: 'Tenho algo a tratar com o prefeito.', igreja: 'Vim ao descanso sagrado.', abadia: 'Preciso de um cuidado.' }[p] || 'Preciso do seu serviço.');
async function menuEu(G, id, c, ret, nome) {
  const ops = sobreMim(id, c); const v = vistos(id); const r = rel(id);
  const op = await G.ui.dialogoEscolha({ nome, retrato: ret, texto: 'O que você quer me contar?', opcoes: [...ops.map((o) => ({ id: o.id, rot: o.rot, tom: o.tom, sub: v[o.id] ? 'já falei' : '' })), { id: 'volta', rot: 'Deixa pra lá.' }] });
  const o = ops.find((x) => x.id === op); if (!o) return;
  await G.ui.dialogo(nome, [`» ${o.rot}`, ...o.npc], { retrato: ret });
  if (!v[o.id]) { v[o.id] = true; r.afin = Math.min(12, r.afin + 1); G.ui.toast(`${nome.split(' · ')[0]} gostou de saber mais sobre você (Afinidade ${r.afin} ♥)`); darRecompensaAfin(G, r.afin, id, nome, ret); St.salvar(); }
}
async function darRecompensaAfin(G, afin, id, nome, ret) {
  const rec = AFIN_RECOMPENSAS[afin]; if (!rec) return; if (rec.ouro) St.ganharOuro(rec.ouro); if (rec.item) St.invAdd(rec.item); Au.sfx('coin');
  await G.ui.dialogo(nome, [`(${(NPCS[id] || {}).nome || 'Alguém'} ${rec.txt})`, `Afinidade ${afin} ♥ ${rec.ouro ? `+${rec.ouro} ouro` : ''}${rec.item ? ` + ${ITENS[rec.item] ? ITENS[rec.item].nome : rec.item}` : ''}`], { retrato: ret }); G.ui.hud();
}
async function papo(G, n, def, pf, ret, nome) {
  const a = rel(n.id), hoje = St.hoje();
  if (a.ultimo === hoje) { await G.ui.dialogo(nome, ['» Podemos conversar mais?', 'Já conversamos hoje. Volte amanhã — sempre tenho mais uma história.'], { retrato: ret }); return; }
  a.ultimo = hoje; a.afin = Math.min(12, a.afin + 1); St.memorizar(n.id, 'Você ouviu uma história pessoal dele(a).'); const linha = pf.afin[((Math.max(1, a.afin) - 1) % pf.afin.length)]; await G.ui.dialogo(nome, ['» Me conta mais sobre você.', linha], { retrato: ret });
  await darRecompensaAfin(G, a.afin, n.id, nome, ret); St.salvar(); G.ui.hud();
}
async function falarMissao(G, npcId, qid, c, ret, nome) {
  const q = Camp.QUEST_POR_ID[qid], e = c.s.campanha.q[qid], F = QFALAS[qid] || {}; const pr = Camp.progressoQuest(c.s, q);
  if (e.est === 'feita') { await G.ui.dialogo(nome, [`» Sobre «${q.titulo}»…`, ...(F.feita || ['Você já cumpriu. Obrigado.'])], { retrato: ret }); return; }
  const linhas = [`» Sobre «${q.titulo}»…`, ...(F.ativa || [q.resumo])]; if (pr) linhas.push(`* Objetivo: ${pr.txt} (${pr.a}/${pr.n}) — passo ${pr.passo + 1}/${pr.de}.`);
  await G.ui.dialogo(nome, linhas, { retrato: ret });
}

// ---- Visitas do Rei ----
// v21: o Rei visita em conversas de várias rodadas, usando o que sabe do jogador; lembra das respostas anteriores
function diasParado(s) { const hoje = St.hoje(); const ds = Object.keys(s.dias || {}).filter((d) => d < hoje && (s.dias[d].xp || 0) > 0).sort(); if (!ds.length) return 0; const a = new Date(ds[ds.length - 1] + 'T12:00:00'), b = new Date(hoje + 'T12:00:00'); return Math.max(0, Math.round((b - a) / 864e5) - 1); }
function ctxRei(s) { const ids = Rc.ativos(s); const comp = ids.length ? Rc.RECRUTAS[ids[0]].nome : (s.companheiros || [])[0] ? s.companheiros[0].nome : null; return { nome: s.heroi.nome, nivel: s.heroi.nivel, inercia: St.inerciaEf(s), diasParado: diasParado(s), companheiro: comp, moral: s.historia.moral }; }
export function visitaPendente() {
  const s = S(); if (!s) return null; const H = s.historia; const v = (H.vistos ||= {}); const hoje = St.hoje();
  if (v.visitaDia !== hoje) { const esp = reiSabe(); if (esp) return esp; }
  const st = s.stats || {}; if (!(st.series || st.cardioMin || st.estudoMin || (H.limpos && H.limpos.length))) return null;
  if (v.visitaDia === hoje || H.cap > 20) return null; const c = ctxRei(s); const feitas = (v.rei21 ||= []);
  if (feitas.length && c.inercia < 4 && (hoje.charCodeAt(hoje.length - 1) % 2)) return null;
  const i = VISITAS_21.findIndex((V, k) => !feitas.includes(k) && V.quando(c)); if (i < 0) return null; return { v21: i, ...VISITAS_21[i] };
}
const LEMBRA = { ceder: ['"Da última vez você me deu razão. Lembra como foi bom? Como o peito afrouxou?"'], firme: ['"Da última vez você me mandou embora. E, ainda assim, aqui estou. Eu sempre volto. Você não vai ter forças para sempre."'], duvida: ['"Você ficou pensando no que eu disse. Eu sei. Eu estava lá, no escuro, vendo você pensar."'] };
export async function visitaDoRei(G) {
  const V = visitaPendente(); if (!V) return false; const s = S(), H = s.historia, v = H.vistos; v.visitaDia = St.hoje(); St.salvar(); G.ocupado = true;
  Au.tocarMusica && Au.tocarMusica('chefe'); const nome = 'Nhor-Kaal · Rei da Inércia'; const ret = (G.retratoNhor && G.retratoNhor()) || null;
  if (V.especial) { H.flags[V.flag] = true; await G.ui.dialogo(nome, V.txt, { retrato: ret }); const op = await G.ui.dialogoEscolha({ nome, retrato: ret, texto: '...e então? Diga algo.', opcoes: V.op.map((o, i) => ({ id: String(i), rot: o.rot, tom: o.tom })) }); const o = V.op[+op]; await G.ui.dialogo(nome, [`» ${o.rot}`, ...o.resp], { retrato: ret }); efeito(G, o.ef); }
  else {
    const c = ctxRei(s); (v.rei21 ||= []).push(V.v21); const ult = v.reiUlt;
    for (let r = 0; r < V.rodadas.length; r++) { const R0 = V.rodadas[r]; const txt = R0.txt(c); if (r === 0 && ult && LEMBRA[ult]) txt.splice(1, 0, ...LEMBRA[ult]);
      await G.ui.dialogo(nome, txt, { retrato: ret });
      const op = await G.ui.dialogoEscolha({ nome, retrato: ret, texto: 'Ele espera, paciente como uma pedra.', opcoes: R0.op.map((o) => ({ id: o.id, rot: o.rot, tom: { ceder: 'Ceder', firme: 'Resistir', duvida: 'Questionar' }[o.tom] })) });
      const o = R0.op.find((x) => x.id === op) || R0.op[0]; await G.ui.dialogo(nome, [`» ${o.rot}`, ...o.resp], { retrato: ret }); v.reiUlt = o.tom; (v.reiTom ||= { ceder: 0, firme: 0, duvida: 0 })[o.tom]++;
      if (o.tom === 'ceder') efeito(G, { inercia: 0.5, moral: -2 }); else if (o.tom === 'firme') efeito(G, { moral: 3 });
      if (o.tom === 'ceder' && r < V.rodadas.length - 1) break; }
  }
  Au.tocarMusica && Au.tocarMusica(G.modo === 'vale' ? 'mundo' : 'vila'); G.ocupado = false; return true;
}
// ---- Sonhos: ao dormir em casa, revê uma página do Diário ----
export async function sonho(G) {
  const s = S(), C = s.campanha, H = s.historia; const v = (H.vistos ||= {}); v.sonhos = v.sonhos || {}; const pg = C.lore.find((id) => !v.sonhos[id]); if (!pg) return false;
  const p = Camp.PAGINAS.find((x) => x.id === pg); v.sonhos[pg] = true; St.salvar();
  await G.ui.dialogo('Sonho', [...SONHOS_INTRO, `* «${p.t}»`, `* ${p.txt}`], { retrato: null });
  const op = await G.ui.dialogoEscolha({ nome: 'Sonho', texto: 'Você acorda com o coração acelerado. O que você pensa?', opcoes: [{ id: 'a', rot: 'Ele merecia piedade.', tom: 'Compaixão' }, { id: 'b', rot: 'Ele fez as próprias escolhas.', tom: 'Firmeza' }, { id: 'c', rot: 'Preciso treinar. Agora.', tom: 'Ação' }] });
  efeito(G, op === 'a' ? { moral: 2 } : op === 'b' ? { moral: 1 } : { moral: 2, insp: 0 }); G.ui.toast(op === 'c' ? 'Você acorda com vontade de se mexer.' : 'O sonho se desfaz, mas a ideia fica.'); return true;
}
// ---- Templo Âmbar ----
export async function dadiva(G) {
  const s = S(), H = s.historia; const v = (H.vistos ||= {}); v.ambar = v.ambar || { rec: 0, dia: '' }; const hoje = St.hoje();
  if (v.ambar.dia === hoje) { await G.ui.dialogo('Templo Âmbar', ['* Os altares estão apagados. Só voltam a brilhar amanhã.']); return; }
  const nome = 'Altar de Âmbar'; const ops = [...DADIVAS.map((d) => ({ id: d.id, rot: d.nome, sub: d.desc, tom: 'Aceitar' })), { id: 'recusa', rot: 'Recusar todas.', tom: 'Vitória' }];
  await G.ui.dialogo(nome, ['* O ar tem cheiro de resina. Três altares brilham em silêncio.', 'Poder sem suor. Basta tocar. Ninguém o saberá.'], { retrato: null });
  const op = await G.ui.dialogoEscolha({ nome, texto: 'O Emissário sussurra pela pedra: escolha.', opcoes: ops }); v.ambar.dia = hoje;
  if (op === 'recusa') { v.ambar.rec++; efeito(G, { moral: 4, insp: 1 }); await G.ui.dialogo(nome, ['» Não preciso de atalhos.', '* O âmbar racha. Nhor, de longe, desvia o olhar.'], { retrato: null });
    if (v.ambar.rec >= 3 && !H.flags.ambar_campeao) { efeito(G, { flag: 'ambar_campeao', lore: 'pg13', ouro: 120 }); await G.ui.dialogo(nome, ['* Três recusas. O templo inteiro estremece e um altar escondido se abre: dentro há uma bolsa pesada e uma página do Diário.'], { retrato: null }); } return; }
  const d = DADIVAS.find((x) => x.id === op); Au.sfx('coin'); const h = s.heroi; if (d.pega.tochas) h.tochas = Math.min(15, h.tochas + d.pega.tochas); if (d.pega.ouro) St.ganharOuro(d.pega.ouro); if (d.pega.cura) h.hp = R.derivar(s).hpMax;
  efeito(G, { inercia: 1, moral: -5 }); await G.ui.dialogo(nome, [`» Aceitar: ${d.nome}.`, '* O âmbar se derrete em você, quente. Depois o calor some, e fica um vazio.', 'Viu como é fácil? Volte amanhã.'], { retrato: null });
}
// ---- Teo ----
export async function teo(G) {
  const s = S(), H = s.historia; const nome = 'Teo · Menino da Casa Velha'; if (H.flags.teo_levantou) { await G.ui.dialogo(nome, ['* A cama está vazia e arrumada. Do lado de fora, ouve-se uma risada de criança.']); return; }
  const D = St.dia(); const ativo = !!(D && (D.series > 0 || D.cardio > 0 || D.estudo > 0));
  if (!ativo) { await G.ui.dialogo(nome, TEO.frio); await G.ui.dialogo('Dica', ['* Teo só vai levantar por quem se levantou hoje. Registre uma atividade (série, aeróbico ou estudo) e volte.']); return; }
  await G.ui.dialogo(nome, TEO.quente);
  const op = await G.ui.dialogoEscolha({ nome, texto: 'Se eu levantar só até a janela... você fica comigo?', opcoes: [{ id: 's', rot: 'Fico. Um passo de cada vez.', tom: 'Cuidar' }, { id: 'b', rot: 'Vou te contar de uma corrida que fiz hoje.', tom: 'Inspirar' }, { id: 'n', rot: 'Anda logo, levanta!', tom: 'Pressionar' }] });
  if (op === 'n') { await G.ui.dialogo(nome, ['» Anda logo, levanta!', '* Teo puxa o cobertor até os olhos.', '(A pressa só aumentou o peso. Tente com mais calma.)']); efeito(G, { moral: -1 }); return; }
  await G.ui.dialogo(nome, [op === 's' ? '» Fico. Um passo de cada vez.' : '» Hoje eu corri e quase desisti no meio. Mas dei mais um passo.', ...TEO.fim]); efeito(G, { flag: 'teo_levantou', moral: 4 });
}

// ---- v21: recrutamento ----
const RECUSA = {
  lucia: ['Eu juro proteger quem fica. Você ainda é alguém que passa.', 'Mostre que volta. Muitas vezes.'],
  ferrao: ['Lutar do seu lado? Você ainda treme quando a grade bate.', 'Volte mais vezes. Converse comigo como gente.'],
  aurora: ['Minhas preces ainda não sabem seu nome inteiro.'],
  eruvim: ['Os livros dizem que gente como você morre cedo. Quero ter certeza de que estão errados antes de ir.'],
  ilara: ['Se eu parar de correr para te esperar, ele me alcança. Ainda não.'],
  hornfel: ['Um juramento é coisa séria. Prove que o seu também é.'],
};
async function menuMercenarios(G, ret, nome) {
  const s = S(); const L = s.heroi.nivel; const ids = Object.keys(Rc.RECRUTAS).filter((k) => Rc.RECRUTAS[k].tipo === 'contrato');
  await G.ui.dialogo(nome, ['» Tem gente procurando trabalho?', 'Sempre tem. Gente desesperada é o que mais sobra no Vale. Pagamento adiantado, por semana — e não me peça para cobrar quando alguém não voltar.'], { retrato: ret });
  for (;;) {
    const ops = ids.map((k) => { const d = Rc.RECRUTAS[k]; const st = Rc.estado(s)[k]; const at = st && st.ativo; return { id: k, rot: `${d.nome} — ${d.papel}`, tom: at ? 'No grupo' : 'Contratar', sub: `${d.cls} · ${d.sub} · nível ${L} · ${Rc.precoContrato(k, L)} ouro / ${Rc.DIAS_CONTRATO} dias${at ? ` · até ${st.ate.slice(8)}/${st.ate.slice(5, 7)}` : ''}` }; });
    const op = await G.ui.dialogoEscolha({ nome, retrato: ret, texto: `Você tem ${s.heroi.ouro} de ouro. Quem te interessa?`, opcoes: [...ops, { id: 'v', rot: 'Ninguém, por enquanto.' }] }); if (op === 'v') return;
    const d = Rc.RECRUTAS[op], f = Rc.fichaRecruta(op, L), preco = Rc.precoContrato(op, L); const st = Rc.estado(s)[op]; const at = st && st.ativo;
    const c2 = await G.ui.dialogoEscolha({ nome: d.nome, retrato: ret, texto: `${d.bio} "${d.frase}" — PV ${f.hp}, CA ${f.ca}, ${f.atq.length} ataque(s)${f.esp.sopro ? `, ${f.esp.sopro.n}` : ''}.`, opcoes: [{ id: 's', rot: at ? `Renovar por mais ${Rc.DIAS_CONTRATO} dias (${preco} ouro)` : `Contratar por ${Rc.DIAS_CONTRATO} dias (${preco} ouro)`, tom: 'Ouro' }, ...(at ? [{ id: 'd', rot: 'Dispensar.', tom: 'Grupo' }] : []), { id: 'v', rot: 'Voltar.' }] });
    if (c2 === 's') { const rr = St.contratar(op); if (rr.ok) { Au.sfx('coin'); await G.ui.dialogo(d.nome, [d.frase, `* ${d.nome} vai com você. Contrato até ${Rc.estado(s)[op].ate.slice(8)}/${Rc.estado(s)[op].ate.slice(5, 7)}.`], { retrato: ret }); } else await G.ui.dialogo(nome, [rr.erro], { retrato: ret }); G.ui.hud(); }
    else if (c2 === 'd') { St.dispensar(op); await G.ui.dialogo(d.nome, ['Sem rancor. O ouro que já paguei você não vê de volta.'], { retrato: ret }); }
  }
}
