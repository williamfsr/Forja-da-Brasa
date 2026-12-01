// v14: recalibra só o AJUSTE_CLASSE (12 classes do SRD 5.2) mantendo chefes e escala dos comuns.
import * as R from '../js/rules.js';
import { CAPITULOS } from '../js/story.js';
import { lutarT } from './simtat.mjs';
import { criaBoss } from './simlib.mjs';
const CL = (process.argv[2] || 'guerreiro,barbaro,ladino,mago,clerigo,paladino,bardo,druida,monge,patrulheiro,feiticeiro,bruxo').split(',');
const alvo = 0.62, n = +process.argv[3] || 12; const caps = CAPITULOS.filter((c, i) => i % 2 === 0);
const bis = (f, lo, hi, it = 7) => { for (let i = 0; i < it; i++) { const mid = (lo + hi) / 2; if (f(mid) > alvo) lo = mid; else hi = mid; } return (lo + hi) / 2; };
const AJ = {};
for (const c of CL) {
  const win = (m) => { let t = 0; for (const cap of caps) { const b = criaBoss(cap); b.opts.ov = { ...b.opts.ov, dm: (b.opts.ov.dm || 1) * m }; t += lutarT(c, cap.n, [], 1, n, b).win; } return t / caps.length; };
  AJ[c] = +bis(win, 0.2, 2.6).toFixed(2); console.log(c, AJ[c], 'win@1', win(1).toFixed(2));
}
console.log('AJUSTE_CLASSE=' + JSON.stringify(AJ));
