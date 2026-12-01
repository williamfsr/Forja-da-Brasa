// v22: ícones gravados em metal (SVG em traço, cor herdada) para HUD, abas e botões — substituem os emojis genéricos.
const eng = (n, r1, r2) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n - Math.PI / 2, r = i % 2 ? r2 : r1, a2 = a + Math.PI / n * 0.55; d += `${i ? 'L' : 'M'}${(12 + Math.cos(a) * r).toFixed(2)} ${(12 + Math.sin(a) * r).toFixed(2)}L${(12 + Math.cos(a2) * r).toFixed(2)} ${(12 + Math.sin(a2) * r).toFixed(2)}`; } return d + 'Z'; };
const P = {
  mapa: '<path d="M3 6.5l5.5-2 7 2 5.5-2v13l-5.5 2-7-2-5.5 2z"/><path d="M8.5 4.5v13M15.5 6.5v13"/><path class="f" d="M11 10.5l1.5 1.5 1.5-1.5-1.5-1.5z"/>',
  missoes: '<path d="M6 4.5h11.5a2 2 0 0 1 0 4H17v9.5a2 2 0 0 1-2 2H5.5a2 2 0 0 1 0-4H6z"/><path d="M6 16.5V6.5a2 2 0 0 1 2-2M9 9h5.5M9 12h5.5M9 15h3.5"/>',
  pessoas: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19.5c.6-3.6 2.7-5.5 5.5-5.5s4.9 1.9 5.5 5.5"/><circle cx="16.5" cy="7.5" r="2.4"/><path d="M15.5 12.4c2.6-.4 4.6 1.2 5.2 4.6"/>',
  glos: '<path d="M12 6.5c-2.2-1.6-5-2-8.5-1.5v13c3.5-.5 6.3-.1 8.5 1.5 2.2-1.6 5-2 8.5-1.5V5c-3.5-.5-6.3-.1-8.5 1.5z"/><path d="M12 6.5v13M6 8.5c1.6-.2 3 0 4 .6M6 11.5c1.6-.2 3 0 4 .6M14 9.1c1-.6 2.4-.8 4-.6M14 12.1c1-.6 2.4-.8 4-.6"/>',
  heroi: '<path d="M12 3.2l7.5 2.6v5.6c0 4.6-3.1 8.2-7.5 9.4-4.4-1.2-7.5-4.8-7.5-9.4V5.8z"/><path d="M12 6.5v11M8 10.5h8"/>',
  grupo: '<path d="M4.5 4.5l9.5 9.5M19.5 4.5L10 14"/><path d="M4.5 4.5l3.2.6M4.5 4.5l.6 3.2M19.5 4.5l-3.2.6M19.5 4.5l-.6 3.2"/><path d="M12.2 15.8l3.6-3.6M11.8 15.8l-3.6-3.6M16.6 16.6l2.9 2.9M7.4 16.6l-2.9 2.9"/>',
  cronica: '<path d="M9 10h6v9.5H9z"/><path d="M7 19.5h10"/><path class="f" d="M12 3.5c1.6 2 2.2 3.3 1.4 4.6-.4.7-.9 1-1.4 1s-1-.3-1.4-1c-.8-1.3-.2-2.6 1.4-4.6z"/><path d="M12 9.1V10"/>',
  sistema: `<path d="${eng(8, 9.2, 7.2)}"/><circle cx="12" cy="12" r="3"/>`,
  diario: '<path d="M6 3.5h11a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H6z"/><path d="M8.5 3.5v17M18.5 10h2v4h-2"/><path class="f" d="M12 8l1 2 2 .3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1L9 10.3l2-.3z"/>',
  ouro: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="5.4"/><path d="M12 9v6M10.2 10.3h3.1a1.2 1.2 0 0 1 0 2.4h-2.6a1.2 1.2 0 0 0 0 2.4h3.1"/>',
  tocha: '<path d="M10 11.5h4l-1 9h-2z"/><path d="M9.2 11.5h5.6"/><path class="f" d="M12 2.8c2.3 2.6 3 4.4 2 6.3-.5.9-1.2 1.4-2 1.4s-1.5-.5-2-1.4c-1-1.9-.3-3.7 2-6.3z"/>',
  chama: '<path class="f" d="M12 3c3.6 3.9 5.6 6.9 5.2 10.2C16.8 17 14.6 20 12 20s-4.8-3-5.2-6.8c-.2-2 .6-3.6 2-5.1.2 1.6.9 2.6 1.9 3.1C10.2 8.4 10.6 5.8 12 3z"/>',
  lua: '<path class="f" d="M15.5 3.8a8.5 8.5 0 1 0 4.7 12.8 7 7 0 0 1-4.7-12.8z"/>',
  casa: '<path d="M3.5 11.5L12 4l8.5 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5.5h4V20"/>',
  exaust: '<path class="f" d="M12 3.5c3 4 5 6.9 5 9.7a5 5 0 0 1-10 0c0-2.8 2-5.7 5-9.7z"/>',
  sono: '<path d="M14.5 4.5h5l-5 6h5"/><path d="M5.5 10.5h4l-4 5h4"/>',
  insp: '<path class="f" d="M12 2.5l2.1 6.9 6.9 2.1-6.9 2.1L12 20.5l-2.1-6.9-6.9-2.1 6.9-2.1z"/>',
  coracao: '<path class="f" d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
};
export function ico(nome, cls = '') { const p = P[nome]; return p ? `<svg class="ico ico-${nome} ${cls}" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>` : ''; }
export const ICONES = Object.keys(P);
