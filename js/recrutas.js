// v21: companheiros recrutáveis. Uns trabalham por contrato (ouro por semana), outros só vêm com afinidade (os mais fortes).
// Todos sobem de nível junto com o herói, com a ficha montada pela classe e subclasse do SRD; seguem o herói pelo mapa e lutam ao lado dele.
import { ouroPorDia } from './economia.js';

export const LIMITE_GRUPO = 3;
const HD = { barbaro: 12, guerreiro: 10, paladino: 10, patrulheiro: 10, clerigo: 8, druida: 8, ladino: 8, monge: 8, bardo: 8, bruxo: 8, mago: 6, feiticeiro: 6 };
// tipo: 'contrato' (paga-se por semana de jogo real) | 'afinidade' (exige afinidade e, às vezes, um marcador da história)
export const RECRUTAS = {
  // ---- mercenários (Taverna de Forjaluz) ----
  bento: { nome: 'Bento Ferro-Velho', papel: 'Mercenário da estrada', cls: 'guerreiro', sub: 'Campeão', raca: 'humano', topo: 'veteran', roupa: '#4a3a2a', pele: '#b88a6a', tipo: 'contrato', taxa: 1, arma: ['Espada Longa', '1d8'], frase: 'Pago, eu fico. Atrasou, eu vou. Sem rancor.', bio: 'Desertor da guarda de Marcha-Lenta. Não fala do que viu nas celas.' },
  mira: { nome: 'Mira Sete-Dedos', papel: 'Batedora e arrombadora', cls: 'ladino', sub: 'Ladrão', raca: 'halfling', topo: 'spy', roupa: '#2e2a26', pele: '#c89a78', tipo: 'contrato', taxa: 1.1, arma: ['Espada Curta', '1d6'], frase: 'Eu entro primeiro. Se eu gritar, você corre.', bio: 'Perdeu três dedos para um cofre que mordia. Conta como piada; não é.' },
  oswin: { nome: 'Irmão Oswin', papel: 'Capelão de aluguel', cls: 'clerigo', sub: 'Domínio da Vida', raca: 'humano', topo: 'acolyte', roupa: '#5a5040', pele: '#d8b090', tipo: 'contrato', taxa: 1.2, arma: ['Maça', '1d6'], frase: 'Rezo por moedas. Os deuses entendem; a fome também.', bio: 'Expulso da abadia por cobrar bênçãos. Mesmo assim, cura de verdade.' },
  grael: { nome: 'Grael Mão-de-Cinza', papel: 'Arcanista falido', cls: 'mago', sub: 'Escola de Evocação', raca: 'meioelfo', topo: 'cultist', roupa: '#3a2a44', pele: '#c8a88a', tipo: 'contrato', taxa: 1.4, arma: ['Adaga', '1d4'], frase: 'O fogo é honesto. As pessoas, não.', bio: 'Queimou a própria biblioteca para aquecer a família num inverno da Névoa.' },
  // ---- afinidade (personagens da história) ----
  lucia: { nome: 'Capitã Lúcia', papel: 'Capitã da guarda', cls: 'paladino', sub: 'Juramento de Devoção', raca: 'humano', topo: 'knight', roupa: '#2a3a5a', pele: '#c89a78', tipo: 'afinidade', afin: 7, arma: ['Espada Longa', '1d8'], elite: true, frase: 'Eu protejo Forjaluz. Se Forjaluz é você agora, eu vou.', bio: 'Enterrou a própria tropa no inverno em que a Névoa avançou. Não dorme sem a espada.' },
  ferrao: { nome: 'Mestre Ferrão', papel: 'Mestre da Arena de Ferro', cls: 'barbaro', sub: 'Caminho do Furioso', raca: 'meioorc', topo: 'berserker', roupa: '#4a3424', pele: '#7a9a6a', tipo: 'afinidade', afin: 6, arma: ['Machado Grande', '1d12'], elite: true, frase: 'Chega de ver pela grade. Hoje eu sangro com você.', bio: 'Venceu cem lutas na arena; perdeu a única que importava, para a própria filha que adormeceu.' },
  aurora: { nome: 'Irmã Aurora', papel: 'Sacerdotisa do Templo', cls: 'clerigo', sub: 'Domínio da Luz', raca: 'meioelfo', topo: 'priest', roupa: '#8a7a5a', pele: '#e8c4a0', tipo: 'afinidade', afin: 7, arma: ['Maça', '1d6'], elite: true, frase: 'Minha fé nunca foi silêncio. Leve-me até onde ela grite.', bio: 'Ouviu a voz do Rei nas preces. Desde então, reza de olhos abertos.' },
  eruvim: { nome: 'Eruvim', papel: 'Sábio da Biblioteca', cls: 'mago', sub: 'Escola de Adivinhação', raca: 'elfo', topo: 'archmage', roupa: '#2e3a5e', pele: '#e0c8b0', tipo: 'afinidade', afin: 9, arma: ['Cajado', '1d6'], elite: true, frase: 'Li sobre o fim do Vale trezentas vezes. Nunca com você nele.', bio: 'Guarda livros que ninguém deveria ler. Às vezes, eles o leem de volta.' },
  ilara: { nome: 'Ilara Venn', papel: 'Corredora', cls: 'monge', sub: 'Caminho da Mão Aberta', raca: 'humano', topo: 'tribal_warrior', roupa: '#5a3a2a', pele: '#c8946a', tipo: 'afinidade', afin: 9, flag: 'ilara_salva', arma: ['Golpe Desarmado', '1d6'], elite: true, frase: 'Se eu parar, ele me alcança. Então não paro. Venha.', bio: 'A Névoa a devolve ao Vale a cada geração com outro rosto. Ela lembra de tudo.' },
  hornfel: { nome: 'General Aldric Hornfel', papel: 'Último da Chama Prateada', cls: 'paladino', sub: 'Juramento de Vingança', raca: 'anao', topo: 'knight', roupa: '#5a1e1a', pele: '#b07850', tipo: 'afinidade', afin: 10, flag: 'hornfel_jurou', arma: ['Martelo de Guerra', '1d8'], elite: true, frase: 'Quinhentos anos sem dormir. Que seja por uma boa causa.', bio: 'Comandante morto-vivo de uma ordem extinta. Seu juramento é a única coisa que o mantém inteiro.' },
};
export const ehRecrutavel = (id) => !!RECRUTAS[id];
const modAtr = (L, elite) => (L >= 8 ? 5 : L >= 4 ? 4 : 3) + (elite && L >= 12 ? 0 : 0);
const prof = (L) => 2 + Math.floor((L - 1) / 4);
const cantrip = (L) => (L >= 17 ? 4 : L >= 11 ? 3 : L >= 5 ? 2 : 1);
// Ficha de combate no formato de monstro do jogo (atq = ataques por turno; esp.sopro = magia em área, 1×/combate)
export function fichaRecruta(id, L) {
  const d = RECRUTAS[id]; if (!d) return null; L = Math.max(1, Math.min(20, L | 0)); const m = modAtr(L, d.elite), p = prof(L), con = d.cls === 'barbaro' || d.cls === 'guerreiro' ? 3 : 2; const hd = HD[d.cls] || 8;
  let hp = hd + con + (L - 1) * (hd / 2 + 1 + con); if (d.elite) hp = Math.round(hp * 1.15); if (d.sub === 'Domínio da Vida' || d.sub === 'Juramento de Devoção') hp += L;
  const CA = { guerreiro: L >= 7 ? 18 : 16, paladino: L >= 7 ? 19 : 17, barbaro: 13 + Math.min(4, Math.floor(L / 4)), clerigo: L >= 6 ? 18 : 16, ladino: 14 + (L >= 10 ? 1 : 0), monge: 15 + Math.floor(L / 6), mago: 12 + (L >= 9 ? 1 : 0), patrulheiro: 15, druida: 14, bardo: 14, bruxo: 13, feiticeiro: 12 }[d.cls] || 13;
  const b = p + m; const atq = []; const esp = {}; const [an, ad] = d.arma; const fis = (n, dado, extra = 0) => ({ n, b, d: `${dado}+${m + extra}`, t: 'fis' });
  const mag = (n, dado, t, r = 8) => ({ n, b, d: dado, t, r, m: 1 });
  const cd = 8 + p + m;
  switch (d.cls) {
    case 'guerreiro': { const n = 1 + (L >= 5) + (L >= 11) + (L >= 20); for (let i = 0; i < n; i++) atq.push(fis(an, ad, 2)); break; } // estilo Duelo
    case 'paladino': { const n = 1 + (L >= 5); for (let i = 0; i < n; i++) atq.push(fis(an, ad + (L >= 11 ? '+1d8' : ''), 2)); if (L >= 2) atq[0] = { ...atq[0], n: an + ' (Destruição)', d: `${ad}+${Math.min(5, 1 + Math.ceil(L / 4))}d8+${m + 2}`, t: 'radiante' }; if (d.sub === 'Juramento de Vingança' && L >= 3) atq.forEach((a) => (a.b += 2)); break; }
    case 'barbaro': { const n = 1 + (L >= 5); const furia = L >= 16 ? 4 : L >= 9 ? 3 : 2; for (let i = 0; i < n; i++) atq.push(fis(an, ad, furia)); if (d.sub === 'Caminho do Furioso' && L >= 3) atq.push(fis('Frenesi', '1d8', furia)); hp += L; break; }
    case 'ladino': atq.push(fis(an, `${ad}+${Math.ceil(L / 2)}d6`)); atq.push({ n: 'Besta Leve', b, d: `1d8+${m}`, t: 'fis', r: 8 }); break;
    case 'monge': { const ma = L >= 17 ? '1d10' : L >= 11 ? '1d8' : L >= 5 ? '1d6' : '1d4'; const n = 2 + (L >= 5); for (let i = 0; i < n; i++) atq.push(fis('Golpe Desarmado', ma)); break; }
    case 'clerigo': atq.push(mag('Chama Sagrada', `${cantrip(L)}d8${d.sub === 'Domínio da Luz' ? '' : ''}`, 'radiante', 6)); atq[0].m = 1; if (L >= 5) esp.sopro = { n: 'Guardiões Espirituais', dc: cd, atr: 'SAB', d: `${3 + Math.max(0, Math.floor((L - 5) / 2))}d8`, t: 'radiante', forma: 'bola', tam: 3, meio: true }; else if (L >= 1 && d.sub === 'Domínio da Luz') esp.sopro = { n: 'Labareda Sagrada', dc: cd, atr: 'CON', d: `${2 + Math.floor(L / 3)}d6`, t: 'fogo', forma: 'cone', tam: 3, meio: true }; break;
    case 'mago': atq.push(mag('Raio de Fogo', `${cantrip(L)}d10${d.sub === 'Escola de Evocação' && L >= 10 ? '+' + m : ''}`, 'fogo')); if (L >= 5) esp.sopro = { n: L >= 9 ? 'Cone de Frio' : 'Bola de Fogo', dc: cd + (d.sub === 'Escola de Adivinhação' ? 1 : 0), atr: L >= 9 ? 'CON' : 'DES', d: L >= 9 ? `${8 + Math.floor((L - 9) / 3)}d8` : `${8 + Math.floor((L - 5) / 2)}d6`, t: L >= 9 ? 'gelo' : 'fogo', forma: L >= 9 ? 'cone' : 'bola', tam: L >= 9 ? 6 : 4, meio: true }; else esp.sopro = { n: 'Mãos Flamejantes', dc: cd, atr: 'DES', d: `${3 + (L - 1)}d6`, t: 'fogo', forma: 'cone', tam: 3, meio: true }; break;
    default: atq.push(fis(an, ad));
  }
  return { n: d.nome, cr: Math.max(0.25, L / 2), hp: Math.round(hp), ca: CA, vel: d.cls === 'monge' ? 6 + Math.floor(L / 6) : d.raca === 'halfling' || d.raca === 'anao' ? 5 : 6, tam: d.raca === 'halfling' ? 'peq' : 'med', tp: 'humanoide', f: [10, 10, 10, 10, 10, 10], atq, esp, tags: ['humanoide'], cls: d.cls, sub: d.sub, nivel: L };
}
// preço de uma semana de contrato (diária de mercenário treinado crescendo com o nível; ver economia)
export const precoContrato = (id, L) => { const d = RECRUTAS[id]; return Math.max(8, Math.round((14 + ouroPorDia(L) * 2.2) * (d.taxa || 1) / 1) ); };
export const DIAS_CONTRATO = 7;
// traços para o retrato pintado (sexo, cabelo, barba) — cada recruta tem um rosto próprio
const VISUAL = { bento: { barba: 2, cabelo: 1, cabeloCor: '#5a5048' }, mira: { fem: true, cabelo: 3, cabeloCor: '#2a1a12' }, oswin: { cabelo: 0, barba: 1, cabeloCor: '#6a5a4a' }, grael: { cabelo: 2, cabeloCor: '#8a8a88' },
  lucia: { fem: true, cabelo: 2, cabeloCor: '#4a2a18' }, ferrao: { cabelo: 0, barba: 2, cabeloCor: '#1a1410' }, aurora: { fem: true, cabelo: 3, cabeloCor: '#d8b878' }, eruvim: { cabelo: 3, cabeloCor: '#d8d8d0' }, ilara: { fem: true, cabelo: 1, cabeloCor: '#1a1210' }, hornfel: { cabelo: 1, barba: 3, cabeloCor: '#b8b0a8' } };
export function apDeRecruta(id, apPadrao) {
  const d = RECRUTAS[id]; const v = VISUAL[id] || {}; const ap = Object.assign(apPadrao(d.cls, d.raca), { pele: d.pele, roupa1: d.roupa, topo: d.topo, __id: 'rec-' + id }, v); return ap;
}
// estado salvo: S.recrutas = { id: { ativo, ate (data ISO, contratos), desde } }
export const estado = (S) => (S.recrutas ||= {});
export const ativos = (S) => Object.entries(estado(S)).filter(([id, r]) => r.ativo && RECRUTAS[id]).map(([id]) => id);
export const vagas = (S) => LIMITE_GRUPO - ativos(S).length - (S.companheiros || []).length;
export function podeVirPorAfinidade(S, id, afin) { const d = RECRUTAS[id]; if (!d || d.tipo !== 'afinidade') return { ok: false }; if (afin < d.afin) return { ok: false, falta: `Afinidade ${afin}/${d.afin}` }; if (d.flag && !(S.historia.flags || {})[d.flag]) return { ok: false, falta: 'ainda não confia o bastante (missão pendente)' }; return { ok: true }; }
export function somarDias(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
// contratos vencidos: o mercenário vai embora (devolve a lista de quem saiu)
export function vencer(S, hoje) { const out = []; for (const [id, r] of Object.entries(estado(S))) if (r.ativo && RECRUTAS[id].tipo === 'contrato' && r.ate && r.ate < hoje) { r.ativo = false; out.push(id); } return out; }
