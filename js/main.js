// Ponto de entrada: monta a interface, o motor do jogo e registra o service worker.
import { iniciarJogo } from './game.js';
import { instalarUi, montarTitulo } from './ui.js';
import { precarregarHeroi } from './tokens.js';
import { instalarZoom } from './zoom.js';

function iniciar() {
  precarregarHeroi();
  instalarUi();
  iniciarJogo(document.getElementById('tela'));
  instalarZoom();
  montarTitulo();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      const tinha = !!navigator.serviceWorker.controller; let recarregou = false;
      // quando uma versão nova assume, recarrega uma vez para não ficar rodando o código antigo
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (!tinha || recarregou) return; recarregou = true; try { if (window.__salvarAgora) window.__salvarAgora(); } catch (x) { /* ok */ } location.reload(); });
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => { r.update().catch(() => {}); setInterval(() => r.update().catch(() => {}), 30 * 60 * 1000); }).catch(() => { /* offline indisponível */ });
    });
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
