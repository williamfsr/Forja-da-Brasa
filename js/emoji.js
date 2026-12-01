// v22: tira o ar de "app genérico" dos emojis — cada emoji em texto vira <span class="emo">, que o CSS deixa com cor de metal/pergaminho.
const RE = /(\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*)/u;
const RE_G = /(\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*)/gu;
function embrulhar(raiz) {
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (RE.test(n.nodeValue) && !(n.parentElement && (n.parentElement.closest('.emo,textarea,input,option,svg,canvas')))) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  const nos = []; while (w.nextNode()) nos.push(w.currentNode);
  for (const n of nos) { const f = document.createDocumentFragment(); for (const parte of n.nodeValue.split(RE_G)) { if (!parte) continue; if (RE.test(parte)) { const s = document.createElement('span'); s.className = 'emo'; s.textContent = parte; f.append(s); } else f.append(parte); } n.replaceWith(f); }
}
export function instalarEmojis() {
  const alvos = ['painel', 'hud', 'dialogo', 'popup', 'toast', 'bt'].map((id) => document.getElementById(id)).filter(Boolean);
  let pend = false; const obs = new MutationObserver(() => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; obs.disconnect(); try { alvos.forEach(embrulhar); } catch (e) { /* */ } alvos.forEach((a) => obs.observe(a, { childList: true, subtree: true, characterData: true })); }); });
  alvos.forEach((a) => { embrulhar(a); obs.observe(a, { childList: true, subtree: true, characterData: true }); });
}
