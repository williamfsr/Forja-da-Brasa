// Analógico virtual (celular/tablet): substitui o direcional. Dá um vetor contínuo (−1..1) com zona morta;
// o mapa anda em 8 direções e, no combate, o herói anda casa a casa dentro do deslocamento que resta.
export const Joy = { x: 0, y: 0, on: false, mag: 0 };
const ZM = 0.26; // zona morta
let el = null, base = null, pino = null, id = null, cx = 0, cy = 0, raio = 50;

function atualizarVetor(px, py) {
  let dx = (px - cx) / raio, dy = (py - cy) / raio; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
  const mm = Math.min(1, m); pino.style.transform = `translate(${dx * raio * 0.62}px, ${dy * raio * 0.62}px)`;
  if (mm < ZM) { Joy.x = 0; Joy.y = 0; Joy.mag = 0; return; } Joy.x = dx; Joy.y = dy; Joy.mag = (mm - ZM) / (1 - ZM);
}
function soltar() { id = null; Joy.on = false; Joy.x = 0; Joy.y = 0; Joy.mag = 0; if (pino) pino.style.transform = ''; if (el) el.classList.remove('ativo'); }

export function instalar() {
  if (el || typeof document === 'undefined') return; const ctr = document.getElementById('controles'); if (!ctr) return;
  el = document.createElement('div'); el.id = 'analog'; el.setAttribute('aria-label', 'Analógico: arraste para andar');
  el.innerHTML = '<div class="an-base"><i class="an-seta c"></i><i class="an-seta b"></i><i class="an-seta e"></i><i class="an-seta d"></i><div class="an-pino"></div></div>';
  ctr.prepend(el); base = el.querySelector('.an-base'); pino = el.querySelector('.an-pino');
  el.addEventListener('pointerdown', (e) => {
    if (id !== null) return; e.preventDefault(); id = e.pointerId; try { el.setPointerCapture(id); } catch (x) { /* ok */ }
    const r = base.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; raio = r.width / 2; Joy.on = true; el.classList.add('ativo'); atualizarVetor(e.clientX, e.clientY);
  });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === id) { e.preventDefault(); atualizarVetor(e.clientX, e.clientY); } });
  const fim = (e) => { if (e.pointerId === id) soltar(); };
  el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim); el.addEventListener('lostpointercapture', fim);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('blur', soltar);
}
// direção em 8 setores → [dx, dy]
export function dir8(x = Joy.x, y = Joy.y) {
  if (!x && !y) return null; const a = Math.atan2(y, x); const s = Math.round(a / (Math.PI / 4)); const t = ((s % 8) + 8) % 8;
  return [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]][t];
}
// posiciona o analógico no combate logo acima dos painéis de baixo (só celular/tablet)
export function posicionarBatalha(bottomPx) { if (el) el.style.setProperty('--an-bottom', Math.round(bottomPx) + 'px'); }
