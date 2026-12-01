import { prontos, carregar, pecas, peca, urlPeca, compor, escolherAuto } from './retratos.js';
// Editor de aparência do herói: raça, corpo, rosto, cabelo, barba, roupa, armadura e cores, com prévia ao vivo em 32 bits.
import { RACAS, ORDEM_RACAS, ANCESTRAIS, CORPOS, ALTURAS, ROSTOS, OLHOS, SOBRANCELHAS, BOCAS, NARIZES, CABELOS, BARBAS, MARCAS, ROUPAS, ACESSORIOS, ESTILOS_ARM, CHIFRES, CAPAS_FORMA, CORES_CABELO, CORES_OLHOS, CORES, KITS, apPadrao, sortearAp, combinacoes, normalizarAp } from './cosmeticos.js';
import { spritePessoa, retrato } from './pessoa.js';
import { tokenPessoa, ARMA_CLASSE, kitDeAp, ESTILO_TOKEN, TOPO_BASES, urlTopo, baseTopo } from './tokens.js';
import { lista as tdLista, urlTd, comporTd, selecaoTd, peca as tdPeca } from './tokpintado.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ABAS = [['retrato', '🖼 Retrato'], ['token', '🧍 Token'], ['raca', 'Raça'], ['corpo', 'Corpo'], ['rosto', 'Rosto'], ['cabelo', 'Cabelo'], ['barba', 'Barba'], ['roupa', 'Roupa'], ['arm', 'Armadura']];
const CAT_NOME = { leve: 'Leve', media: 'Média', pesada: 'Pesada', veste: 'Vestes' };
const NOME_TIPO = { tecido: 'Tecido', couro: 'Couro', pele: 'Peles', malha: 'Malha', escamas: 'Escamas', placa: 'Placas' };
const NOME_ELMO = { nenhum: 'sem elmo', aberto: 'elmo aberto', fechado: 'elmo fechado', crista: 'elmo com crista', chifres: 'elmo com chifres', capuz: 'capuz', chapeu: 'chapéu', coroa: 'coroa' };

export function expoente() { return Math.floor(Math.log10(combinacoes())); }

// host: elemento onde o editor é montado. est: { ap, cls, cat, orn, aba, aoMudar(ap) }. Devolve funções de controle.
export function montarEditor(host, est) {
  est.ap = normalizarAp(est.ap, est.cls); est.aba = est.aba || 'retrato'; if (est.orn === undefined) est.orn = 2;
  const cats = () => Object.keys(KITS[est.cls] || {}); if (est.cat === undefined) est.cat = cats()[0] || null; if (est.cat && !cats().includes(est.cat)) est.cat = cats()[0] || null;
  host.innerHTML = `<div class="ed-prev"><canvas class="ed-cv" width="330" height="160" aria-label="Prévia do herói"></canvas><div class="ed-acoes"><button class="btn peq" data-e="sorteio">🎲 Sortear tudo</button><button class="btn peq" data-e="sorteioVis">🎲 Só o visual</button><button class="btn peq" data-e="padrao">↺ Padrão</button></div><div class="ed-info" id="ed-info"></div></div><div class="abas ed-abas" id="ed-abas"></div><div id="ed-corpo"></div>`;
  const cv = host.querySelector('.ed-cv'); const cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false;
  const vis = () => ({ cls: est.cls, cat: est.cat, mag: 0, ornam: est.orn, nivel: 1 + est.orn * 4, escudo: false, capaC: '#8a2a1a', capaC2: '#5a1a10', elmo: !!est.ap.elmo });
  const sp = (d, p = 'idle') => spritePessoa(est.ap, vis(), d === 'dir' ? 'esq' : d, p);
  function prev() {
    cx.clearRect(0, 0, cv.width, cv.height); const g = cx.createRadialGradient(60, 90, 10, 60, 90, 130); g.addColorStop(0, '#4c4844'); g.addColorStop(1, '#201e1b'); cx.fillStyle = g; cx.fillRect(0, 0, cv.width, cv.height);
    cx.fillStyle = 'rgba(0,0,0,.35)'; cx.beginPath(); cx.ellipse(54, 150, 34, 7, 0, 0, 7); cx.fill();
    // token pintado (o mesmo do mapa) em destaque e espelhado; o sprite 8-bit antigo fica só como reserva
    const tkg = tokenPessoa(est.ap, { ...vis(), escudo: false }, ARMA_CLASSE[est.cls]);
    if (tkg && !tkg.__fixo) { cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; cx.drawImage(tkg, -8, -8, 136, 136); cx.save(); cx.translate(160, 64); cx.rotate(-Math.PI / 2); cx.drawImage(tkg, -40, -40, 80, 80); cx.restore(); cx.save(); cx.translate(250, 56); cx.rotate(Math.PI); cx.drawImage(tkg, -36, -36, 72, 72); cx.restore(); }
    else if (tkg && tkg.__fixo) { cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; cx.drawImage(tkg, -22, -16, 160, 160); cx.save(); cx.translate(300, 0); cx.scale(-1, 1); cx.drawImage(tkg, -48, -10, 96, 96); cx.restore(); }
    else { if (host.isConnected) setTimeout(prev, 200); }
    if (false) { cx.imageSmoothingEnabled = false; cx.drawImage(sp('baixo'), 6, 8, 96, 144); const peq = [['esq', 'idle', 112], ['cima', 'idle', 180], ['esq', 'atq', 248]]; for (const [d, p, x] of peq) cx.drawImage(sp(d, p), x, 4, 64, 96); if (!tkg && host.isConnected) setTimeout(prev, 200); }
    const ret = retrato(est.ap, vis(), 2); cx.drawImage(ret, 112, 100); cx.fillStyle = '#fff'; cx.font = '10px ui-monospace, monospace'; cx.textBaseline = 'top';
    const R = RACAS[est.ap.raca]; cx.fillText(R.nome.toUpperCase(), 184, 106); cx.fillStyle = '#b5b2ae'; cx.fillText(`${CORPOS[est.ap.corpo]} · ${ALTURAS[Math.max(0, Math.min(6, est.ap.altura + 3))]}`, 184, 122); cx.fillText(`${CABELOS[est.ap.cabelo]}`, 184, 136);
    const tkp = null; if (tkp) { cx.save(); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; cx.fillStyle = 'rgba(0,0,0,.28)'; cx.beginPath(); cx.arc(296, 130, 29, 0, 7); cx.fill(); cx.drawImage(tkp, 266, 100, 60, 60); cx.restore(); }
    const inf = host.querySelector('#ed-info'); if (inf) inf.textContent = `Mais de 10^${expoente()} combinações de estilo × cores livres`;
  }
  const mudou = () => { prev(); if (est.aoMudar) est.aoMudar(est.ap); };
  const chips = (rot, k, lista, { deslocar = 0, cols = 3 } = {}) => `<h3>${esc(rot)}</h3><div class="ed-chips c${cols}">${lista.map((n, i) => `<button class="chip-ed ${est.ap[k] === i + deslocar ? 'sel' : ''}" data-e="v" data-k="${k}" data-v="${i + deslocar}">${esc(n)}</button>`).join('')}</div>`;
  const cores = (rot, k, lista, { igual = false } = {}) => { const atual = est.ap[k]; const tem = lista.map((c) => c.toLowerCase()).includes(String(atual).toLowerCase());
    return `<h3>${esc(rot)}</h3><div class="ed-cores">${igual ? `<button class="sw sw-igual ${atual == null ? 'sel' : ''}" data-e="cor" data-k="${k}" data-v="" title="Igual ao cabelo">⟲</button>` : ''}${lista.map((c) => `<button class="sw ${String(atual).toLowerCase() === c.toLowerCase() ? 'sel' : ''}" style="background:${c}" data-e="cor" data-k="${k}" data-v="${c}" aria-label="${c}"></button>`).join('')}<label class="sw sw-livre ${!tem && atual ? 'sel' : ''}" title="Cor personalizada" ${!tem && atual ? `style="background:${atual}"` : ''}><span>＋</span><input type="color" data-e="corLivre" data-k="${k}" value="${/^#[0-9a-f]{6}$/i.test(atual || '') ? atual : '#808080'}"></label></div>`; };
  function abaRaca() {
    const a = est.ap, R = RACAS[a.raca]; const bonus = Object.entries(R.bonus).map(([k, v]) => `+${v} ${k}`).join(' ');
    let h = `<div class="ed-racas">${ORDEM_RACAS.map((id) => `<button class="raca-ed ${a.raca === id ? 'sel' : ''}" data-e="raca" data-v="${id}"><span>${RACAS[id].emoji}</span>${esc(RACAS[id].nome)}</button>`).join('')}</div>`;
    h += `<div class="card"><h4><span>${R.emoji} ${esc(R.nome)}</span><span class="tag" style="background:#ffd23f">${esc(bonus)}</span></h4><p class="peq">${esc(R.desc)}</p><ul class="peq suave ed-tracos">${R.tracos.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`;
    if (a.raca === 'draconato') h += `<h3>Linhagem do dragão</h3><div class="ed-chips c2">${Object.entries(ANCESTRAIS).map(([id, v]) => `<button class="chip-ed ${a.anc === id ? 'sel' : ''}" data-e="anc" data-v="${id}"><i class="bolinha" style="background:${v.cor}"></i>${esc(v.nome)}</button>`).join('')}</div><p class="peq suave">Seu sopro e sua resistência seguem esta linhagem.</p>`;
    if (R.chifres) h += chips('Chifres', 'chifre', CHIFRES, { cols: 4 });
    h += cores('Cor da pele / escamas', 'pele', R.pele);
    return h;
  }
  function abaCorpo() { const a = est.ap; return chips('Constituição', 'corpo', CORPOS) + `<h3>Altura: ${ALTURAS[Math.max(0, Math.min(6, a.altura + 3))]}</h3><input type="range" min="-3" max="3" step="1" value="${a.altura}" data-e="altura" class="ed-range"><p class="peq suave">A altura muda as proporções do sprite. Raças pequenas já nascem mais baixas.</p>` + cores('Tom de pele', 'pele', RACAS[a.raca].pele); }
  function abaRosto() { return chips('Formato do rosto', 'rosto', ROSTOS) + chips('Olhos', 'olhos', OLHOS) + cores('Cor dos olhos', 'olhosCor', CORES_OLHOS) + chips('Sobrancelhas', 'sobr', SOBRANCELHAS) + chips('Nariz', 'nariz', NARIZES, { cols: 4 }) + chips('Boca', 'boca', BOCAS, { cols: 4 }) + chips('Marcas e cicatrizes', 'marca', MARCAS); }
  function abaCabelo() { return chips('Estilo de cabelo', 'cabelo', CABELOS) + cores('Cor do cabelo', 'cabeloCor', CORES_CABELO); }
  function abaBarba() { return chips('Barba e bigode', 'barba', BARBAS) + cores('Cor da barba', 'barbaCor', CORES_CABELO, { igual: true }); }
  function abaRoupa() { return chips('Roupa de baixo', 'roupa', ROUPAS) + cores('Cor principal', 'roupa1', CORES) + cores('Cor secundária', 'roupa2', CORES) + chips('Acessório', 'acess', ACESSORIOS) + chips('Capa', 'capa', CAPAS_FORMA, { cols: 3 }); }
  function abaArm() {
    const a = est.ap; const lista = cats(); const kit = est.cat ? (KITS[est.cls][est.cat] || [])[a.estilo | 0] : null;
    let h = `<p class="peq suave">Cada classe tem armaduras próprias. O que aparece no jogo depende da armadura equipada; aqui você escolhe o estilo e as cores e vê uma prévia de cada categoria.</p><h3>Prévia da categoria</h3><div class="ed-chips c4"><button class="chip-ed ${!est.cat ? 'sel' : ''}" data-e="cat" data-v="">Sem armadura</button>${lista.map((c) => `<button class="chip-ed ${est.cat === c ? 'sel' : ''}" data-e="cat" data-v="${c}">${CAT_NOME[c] || c}</button>`).join('')}</div>`;
    h += `<h3>Ornamento (cresce com nível e armadura)</h3><div class="ed-chips c6">${[0, 1, 2, 3, 4, 5].map((n) => `<button class="chip-ed ${est.orn === n ? 'sel' : ''}" data-e="orn" data-v="${n}">${n}</button>`).join('')}</div>`;
    h += chips('Estilo da armadura', 'estilo', ESTILOS_ARM, { cols: 3 });
    if (kit) h += `<div class="card"><p class="peq"><b>${NOME_TIPO[kit.tipo] || kit.tipo}</b> · ombreiras ${esc(kit.ombro)} · peitoral ${esc(kit.peito)} · saia ${esc(kit.saia)} · ${esc(NOME_ELMO[kit.elmo] || kit.elmo)}</p></div>`;
    h += `<div class="linha" style="margin-top:6px"><label class="ed-check"><input type="checkbox" data-e="elmo" ${a.elmo ? 'checked' : ''}> Mostrar elmo / capuz quando a armadura tiver</label></div>`;
    h += cores('Cor da armadura', 'arm1', CORES) + cores('Cor dos detalhes', 'arm2', CORES);
    return h;
  }
  // ---- aba Retrato: peças ilustradas por camadas (estilo Picrew) ----
  const RT_SUB = [['cab', 'Rosto'], ['exp', 'Expressão'], ['cabelo', 'Cabelo'], ['barba', 'Barba'], ['rou', 'Roupa'], ['capa', 'Capa'], ['elmo', 'Elmo']];
  const selRt = () => est.ap.arte && est.ap.arte.cab ? est.ap.arte : escolherAuto(est.ap, vis(), 'heroi');
  function abaRetrato() {
    if (!prontos()) { carregar().then(() => { if (est.aba === 'retrato' && host.isConnected) { corpo(); prev(); } }); return '<p class="peq">Carregando as peças do retrato…</p>'; }
    const sel = selRt(); const cab = peca(sel.cab) || {}; est.rtSub = est.rtSub || 'cab';
    const subs = RT_SUB.filter(([k]) => (k !== 'exp' || cab.fam) && (k !== 'cabelo' || cab.calvo) && (k !== 'barba' || !cab.fem));
    if (!subs.some(([k]) => k === est.rtSub)) est.rtSub = 'cab';
    const op = (k, e) => `<button class="rt-op ${sel[k] === e.id ? 'sel' : ''}" data-e="rt" data-k="${k}" data-v="${e.id}" title="${e.id}"><img alt="" loading="lazy" src="${urlPeca(e.id)}"></button>`;
    const nada = (k, t) => `<button class="rt-op nada ${!sel[k] ? 'sel' : ''}" data-e="rt" data-k="${k}" data-v="">${t}</button>`;
    let grade = '';
    if (est.rtSub === 'cab') { const vistos = new Set(); grade = pecas('cabeca').filter((e) => { if (!e.fam) return true; if (vistos.has(e.fam)) return false; vistos.add(e.fam); return true; }).map((e) => op('cab', e)).join(''); }
    else if (est.rtSub === 'exp') grade = pecas('cabeca').filter((e) => e.fam === cab.fam).map((e) => op('cab', e)).join('');
    else if (est.rtSub === 'cabelo') grade = nada('cabelo', 'Careca') + pecas('cabelo').map((e) => op('cabelo', e)).join('');
    else if (est.rtSub === 'barba') grade = nada('barba', 'Sem barba') + pecas('barba').map((e) => op('barba', e)).join('');
    else if (est.rtSub === 'rou') grade = pecas('roupa').map((e) => op('rou', e)).join('');
    else if (est.rtSub === 'capa') grade = nada('capa', 'Sem capa') + pecas('capa').map((e) => op('capa', e)).join('');
    else if (est.rtSub === 'elmo') grade = nada('elmo', 'Sem elmo') + pecas('elmo').map((e) => op('elmo', e)).join('');
    return `<div class="rt-prev"><canvas id="rt-cv" width="300" height="345"></canvas><div class="rt-txt">Retrato do herói (diálogos, ficha e menu). Monte como no Picrew: escolha rosto, expressão, cabelo, barba, roupa, capa e elmo.<br><br><button class="btn peq" data-e="rtSortear">🎲 Sortear retrato</button></div></div>
      <div class="rt-sub">${subs.map(([k, n]) => `<button class="${est.rtSub === k ? 'sel' : ''}" data-e="rtSub" data-v="${k}">${n}</button>`).join('')}</div><div class="rt-grade">${grade}</div>`;
  }
  function desenharRt() { const c = host.querySelector('#rt-cv'); if (!c) return; const r = compor(selRt(), 300, 345); const x = c.getContext('2d'); x.clearRect(0, 0, 300, 345); if (r) x.drawImage(r, 0, 0); }
  // ---- aba Token: boneco pintado visto de cima; a roupa é ajustada ao corpo (gola, mangas e caimento) ----
  const TK_SUB = [['corpo', 'Corpo'], ['cab', 'Cabeça'], ['chap', 'Chapéu/Elmo'], ['rou', 'Roupa'], ['calca', 'Calça'], ['bota', 'Botas']];
  const TK_LISTA = { corpo: 'corpo', cab: 'cabeca', chap: 'chapeu', rou: 'roupa', calca: 'calca', bota: 'bota' };
  const selTk = () => ({ ...selecaoTd(est.ap, vis(), kitDeAp(est.ap, vis())) });
  function abaToken() {
    if (ESTILO_TOKEN.v === 'topo') { // v19: vista de cima de verdade, mesma arte dos monstros; pele e cor da roupa vêm das outras abas
      const atual = baseTopo(est.ap, vis()); const NOMES = { knight: 'Cavaleiro', veteran: 'Veterano', guard: 'Guarda', bandit_captain: 'Capitão', berserker: 'Berserker', tribal_warrior: 'Guerreiro tribal', thug: 'Brutamontes', spy: 'Espião', assassin: 'Assassino', bandit: 'Bandoleiro', noble: 'Nobre', mage: 'Mago', archmage: 'Arquimago', cult_fanatic: 'Fanático', cultist: 'Encapuzado', priest: 'Sacerdote', acolyte: 'Acólito', druid: 'Druida', scout: 'Batedor', commoner: 'Plebeu' };
      const op = (id) => `<button class="rt-op ${atual === id ? 'sel' : ''}" data-e="tkTopo" data-v="${id}" title="${NOMES[id] || id}"><img alt="${NOMES[id] || id}" loading="lazy" src="${urlTopo(id)}"></button>`;
      return `<div class="rt-prev"><canvas id="tk-cv" width="240" height="240"></canvas><div class="rt-txt">Token do herói visto de cima, no mesmo estilo pintado dos monstros. A cor da pele vem da aba Rosto/Corpo e a cor principal da roupa, da aba Roupa. O token gira para onde o herói anda.<br><br><button class="btn peq" data-e="tkTopo" data-v="">↺ Automático pela classe</button> <button class="btn peq" data-e="tkEstilo" data-v="boneco">Usar boneco montável</button></div></div>
        <div class="rt-grade">${TOPO_BASES.map(op).join('')}</div>`;
    }
    const sel = selTk(); est.tkSub = est.tkSub || 'corpo'; const k = est.tkSub; const fem = !!(tdPeca(sel.corpo) || {}).fem;
    let itens = tdLista(TK_LISTA[k]); if (k === 'corpo') itens = itens.slice().sort((a, b) => (a.fem - b.fem) || (a.porte - b.porte));
    const op = (e) => `<button class="rt-op ${sel[k] === e.id ? 'sel' : ''}" data-e="tk" data-k="${k}" data-v="${e.id}" title="${e.tipo || e.id}"><img alt="" loading="lazy" src="${urlTd(e.id)}"></button>`;
    const nada = k === 'chap' ? `<button class="rt-op nada ${!sel.chap ? 'sel' : ''}" data-e="tk" data-k="chap" data-v="">Sem chapéu</button>` : '';
    void fem;
    return `<div class="rt-prev"><canvas id="tk-cv" width="240" height="240"></canvas><div class="rt-txt">Token do herói no mapa e nas batalhas, visto de cima. As roupas se ajustam ao corpo escolhido; a cor da pele vem da aba Rosto/Corpo. A arma muda com o equipamento.<br><br><button class="btn peq" data-e="tkSortear">🎲 Sortear token</button> <button class="btn peq" data-e="tkAuto">↺ Automático</button> <button class="btn peq" data-e="tkEstilo" data-v="topo">Usar vista de cima</button></div></div>
      <div class="rt-sub">${TK_SUB.map(([kk, n]) => `<button class="${k === kk ? 'sel' : ''}" data-e="tkSub" data-v="${kk}">${n}</button>`).join('')}</div><div class="rt-grade">${nada}${itens.map(op).join('')}</div>`;
  }
  function desenharTk(n = 0) {
    const c = host.querySelector('#tk-cv'); if (!c) return; const t = ESTILO_TOKEN.v === 'topo' ? tokenPessoa(est.ap, vis(), ARMA_CLASSE[est.cls]) : comporTd(selTk(), est.ap.pele, ARMA_CLASSE[est.cls], false); const x = c.getContext('2d'); x.clearRect(0, 0, 240, 240);
    const g = x.createRadialGradient(120, 150, 10, 120, 140, 150); g.addColorStop(0, '#4e4c4a'); g.addColorStop(1, '#151414'); x.fillStyle = g; x.fillRect(0, 0, 240, 240);
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(120, 214, 46, 10, 0, 0, 7); x.fill();
    if (t) { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; if (t.__fixo) x.drawImage(t, -8, -10, 256, 256); else x.drawImage(t, 10, 6, 220, 220); } else if (n < 40) setTimeout(() => desenharTk(n + 1), 150);
  }
  const FAB = { token: abaToken, retrato: abaRetrato, raca: abaRaca, corpo: abaCorpo, rosto: abaRosto, cabelo: abaCabelo, barba: abaBarba, roupa: abaRoupa, arm: abaArm };
  function desenharAbas() { host.querySelector('#ed-abas').innerHTML = ABAS.map(([k, n]) => `<button class="${est.aba === k ? 'sel' : ''}" data-e="aba" data-v="${k}">${n}</button>`).join(''); }
  function corpo(manterRolagem = true) { const el = host.querySelector('#ed-corpo'); const topo = el.parentElement ? el.parentElement.scrollTop : 0; el.innerHTML = FAB[est.aba](); if (est.aba === 'retrato') desenharRt(); if (est.aba === 'token') desenharTk(); void manterRolagem; void topo; }
  function tudo() { desenharAbas(); corpo(); prev(); }
  const raca = (id) => { const R = RACAS[id]; if (!R) return; est.ap.raca = id; if (!R.pele.map((c) => c.toLowerCase()).includes(String(est.ap.pele).toLowerCase())) est.ap.pele = R.pele[Math.min(2, R.pele.length - 1)]; if (id === 'draconato') est.ap.pele = ANCESTRAIS[est.ap.anc || 'fogo'].cor; if (id === 'halfling' || id === 'gnomo') est.ap.altura = Math.min(est.ap.altura, 0); };
  host.onclick = (e) => {
    const b = e.target.closest('[data-e]'); if (!b || b.tagName === 'INPUT') return; const t = b.dataset.e; const v = b.dataset.v;
    if (t === 'aba') { est.aba = v; desenharAbas(); corpo(); return; }
    if (t === 'rtSub') { est.rtSub = v; corpo(); return; }
    if (t === 'tkSub') { est.tkSub = v; corpo(); return; }
    if (t === 'tkTopo') { if (v) est.ap.topo = v; else delete est.ap.topo; corpo(); mudou(); return; }
    if (t === 'tkEstilo') { ESTILO_TOKEN.v = v; try { import('./store.js').then((St) => { if (St.S && St.S.cfg) { St.S.cfg.tokEstilo = v; St.salvar(); } }); } catch (er) { /* */ } corpo(); mudou(); return; }
    if (t === 'tk' || t === 'tkSortear' || t === 'tkAuto') {
      if (t === 'tkAuto') { delete est.ap.td; corpo(); mudou(); return; }
      const sel = selTk(); const r = (a) => a[Math.floor(Math.random() * a.length)];
      if (t === 'tkSortear') { const co = r(tdLista('corpo')); Object.assign(sel, { corpo: co.id, cab: r(tdLista('cabeca').filter((e) => !!e.fem === !!co.fem || e.calvo)).id, rou: r(tdLista('roupa')).id, calca: r(tdLista('calca')).id, bota: r(tdLista('bota')).id, chap: Math.random() < 0.35 ? r(tdLista('chapeu')).id : undefined }); }
      else { const k = b.dataset.k; if (v) sel[k] = v; else delete sel[k]; }
      for (const kk of Object.keys(sel)) if (sel[kk] === undefined) delete sel[kk];
      est.ap.td = sel; if (b.dataset.k === 'corpo' || t === 'tkSortear') est.ap.fem = !!(tdPeca(sel.corpo) || {}).fem; corpo(); mudou(); return;
    }
    if (t === 'rt' || t === 'rtSortear') {
      const sel = { ...selRt() }; if (t === 'rtSortear') { const r = (a) => a[Math.floor(Math.random() * a.length)]; const c0 = r(pecas('cabeca')); Object.assign(sel, { cab: c0.id, rou: r(pecas('roupa')).id, capa: Math.random() < 0.4 ? r(pecas('capa')).id : undefined, cabelo: c0.calvo && Math.random() < 0.6 ? r(pecas('cabelo')).id : undefined, barba: !c0.fem && c0.calvo && Math.random() < 0.5 ? r(pecas('barba')).id : undefined, elmo: undefined }); }
      else { const k = b.dataset.k; if (v) sel[k] = v; else delete sel[k]; }
      const cab = peca(sel.cab) || {}; if (!cab.calvo) delete sel.cabelo; if (cab.fem) delete sel.barba; for (const k of Object.keys(sel)) if (sel[k] === undefined) delete sel[k];
      est.ap.arte = sel; est.ap.fem = !!cab.fem; corpo(); mudou(); return;
    }
    if (t === 'v') { est.ap[b.dataset.k] = +v; if (b.dataset.k === 'estilo' || b.dataset.k === 'capa') { /* mantém */ } }
    else if (t === 'cor') { est.ap[b.dataset.k] = v === '' ? null : v; }
    else if (t === 'raca') { raca(v); }
    else if (t === 'anc') { est.ap.anc = v; est.ap.pele = ANCESTRAIS[v].cor; }
    else if (t === 'cat') { est.cat = v || null; }
    else if (t === 'orn') { est.orn = +v; }
    else if (t === 'sorteio') { const a = sortearAp(Math.random, est.cls, null); Object.assign(est.ap, a); }
    else if (t === 'sorteioVis') { const a = sortearAp(Math.random, est.cls, est.ap.raca); Object.assign(est.ap, a); }
    else if (t === 'padrao') { est.ap = apPadrao(est.cls, est.ap.raca); }
    else return;
    corpo(); mudou();
  };
  host.oninput = (e) => {
    const el = e.target; const t = el.dataset && el.dataset.e; if (!t) return;
    if (t === 'corLivre') { est.ap[el.dataset.k] = el.value; const lab = el.closest('.sw-livre'); if (lab) { lab.style.background = el.value; lab.classList.add('sel'); } host.querySelectorAll(`.sw.sel[data-k="${el.dataset.k}"]`).forEach((x) => x.classList.remove('sel')); mudou(); }
    else if (t === 'altura') { est.ap.altura = +el.value; const h3 = el.previousElementSibling; if (h3) h3.textContent = `Altura: ${ALTURAS[est.ap.altura + 3]}`; mudou(); }
    else if (t === 'elmo') { est.ap.elmo = el.checked; mudou(); }
  };
  tudo();
  return { atualizar: tudo, definirClasse(cls) { est.cls = cls; const l = Object.keys(KITS[cls] || {}); est.cat = l[0] || null; tudo(); } };
}
export { apPadrao, sortearAp, normalizarAp };
