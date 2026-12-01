// v22: trilha sintetizada em tempo real (WebAudio) com banda de metal + orquestra, em três fases que seguem a Inércia.
//  • Sombria (inércia ≥ 7): mi frígio / menor harmônico, arpejos limpos e sinos de luto na exploração; no combate guitarras
//    distorcidas em galope abafado, power chords cromáticos e marcha pesada em meio-tempo.
//  • Gótica (5–7): ré menor harmônico barroco/sinfônico — cravo em arpejos de semicolcheias, órgão, coro, violino solista;
//    no combate metal neoclássico (bumbo duplo, guitarra em síncope, corridas descendentes no menor harmônico).
//  • Heroica (< 5): ré maior/mixolídio, power metal — cordas, harpa e glockenspiel na exploração; no combate galope,
//    progressões vitoriosas (I–♭VI–♭VII–I, I–V–vi–IV), solo em terças e coro.
// Tudo é composto aqui (motivos, contornos e progressões próprios); as referências são de gênero, não de melodias.

const MIDI = (n) => 440 * Math.pow(2, (n - 69) / 12);
const hash = (n) => { let h = Math.imul((n | 0) ^ 0x9e3779b9, 2654435761); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const ESC = { harm: [0, 2, 3, 5, 7, 8, 11], frig: [0, 1, 3, 5, 7, 8, 10], maior: [0, 2, 4, 5, 7, 9, 11], menor: [0, 2, 3, 5, 7, 8, 10] };
const TRI = { m: [0, 3, 7], M: [0, 4, 7], 7: [0, 4, 7, 10], d: [0, 3, 6], s: [0, 5, 7] };

// ---------------- composição ----------------
// progressões: [raiz em semitons a partir da tônica, qualidade]
const PROG = {
  sombria: { exp: [[0, 'm'], [1, 'M'], [0, 'm'], [-2, 'M'], [-4, 'M'], [-5, 'M'], [0, 'm'], [1, 'M']],
    cmb: [[0, 's'], [0, 's'], [1, 's'], [0, 's'], [3, 's'], [2, 's'], [1, 's'], [-1, 'M']] },
  gotica: { exp: [[0, 'm'], [5, 'm'], [7, '7'], [0, 'm'], [-4, 'M'], [5, 'm'], [7, '7'], [0, 'm']],
    cmb: [[0, 'm'], [-4, 'M'], [5, 'm'], [7, '7'], [0, 'm'], [-2, 'M'], [-4, 'M'], [7, '7']] },
  heroica: { exp: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M'], [0, 'M'], [5, 'M'], [7, 'M'], [7, 'M']],
    cmb: [[0, 'M'], [-4, 'M'], [-2, 'M'], [0, 'M'], [0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']] },
};
const FASE = {
  sombria: { tonica: 40, esc: 'frig', bpmE: 66, bpmC: 126 },
  gotica: { tonica: 50, esc: 'harm', bpmE: 92, bpmC: 150 },
  heroica: { tonica: 50, esc: 'maior', bpmE: 104, bpmC: 168 },
};
// contornos melódicos (passos na escala) — dois motivos, A e B, cada um com sua variação
const CONTORNO = {
  sombria: [[0, -1, -1, 1, 0, -2, 1, -1], [0, 1, 1, -1, -1, -1, 0, -1]],
  gotica: [[0, 2, -1, -1, 1, 2, -3, 1], [0, -1, -1, -1, 4, -1, -1, -1]],
  heroica: [[0, 1, 1, 1, -2, 1, 2, -1], [0, 2, 1, -1, 1, 1, -2, 0]],
};
// ritmos da melodia (1 = ataque) em 16 semicolcheias
const RITMO = {
  sombria: { exp: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0], cmb: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0] },
  gotica: { exp: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0], cmb: [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1] },
  heroica: { exp: [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0], cmb: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0] },
};
function acorde(fase, ch) { const F = FASE[fase]; return { raiz: F.tonica + ch[0], tons: TRI[ch[1]].map((i) => ch[0] + i) }; }
// melodia de um compasso: ataques em tempos fortes caem em notas do acorde, os demais andam pela escala
function melodiaCompasso(fase, modo, compasso, ch, reg, ultimo) {
  const F = FASE[fase], esc = ESC[F.esc], rit = RITMO[fase][modo]; const motivo = Math.floor(compasso / 2) % 2, cont = CONTORNO[fase][motivo];
  const lista = []; for (let o = -1; o < 3; o++) for (const g of esc) { const m = F.tonica + 12 * o + g + 12; if (m >= reg && m <= reg + 21) lista.push(m); }
  const tons = new Set(TRI[ch[1]].map((i) => (((ch[0] + i) % 12) + 12) % 12)); const ehTom = (m) => tons.has((((m - F.tonica) % 12) + 12) % 12);
  const perto = (m, soTom) => { let best = 0, bd = 1e9; lista.forEach((x, i) => { if (soTom && !ehTom(x)) return; const d = Math.abs(x - m) + (soTom ? 0 : 0); if (d < bd) { bd = d; best = i; } }); return best; };
  let idx = perto(ultimo || reg + 7, true); const out = new Array(16).fill(0); let j = (compasso % 2) * 3;
  const fimFrase = compasso % 4 === 3;
  for (let s = 0; s < 16; s++) { if (!rit[s]) continue; if (fimFrase && s >= 8) { if (s === 8) out[s] = lista[perto(F.tonica + ch[0] + 12 * Math.round((lista[idx] - F.tonica - ch[0]) / 12), true)]; continue; }
    idx = Math.max(0, Math.min(lista.length - 1, idx + cont[j % cont.length] + (hash(compasso * 31 + s) > 0.85 ? 1 : 0))); j++;
    if (s % 4 === 0 && !ehTom(lista[idx])) idx = perto(lista[idx], true); out[s] = lista[idx]; }
  return out;
}

// ---------------- motor ----------------
export function criarMotor(ctx, saida) {
  const bus = ctx.createGain(); bus.gain.value = 0.85;
  const filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 12000; filtro.Q.value = 0.5;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3.5; comp.attack.value = 0.01; comp.release.value = 0.2;
  const rev = ctx.createConvolver(); rev.buffer = impulso(ctx, 2.6); const revG = ctx.createGain(); revG.gain.value = 0.28; const envio = ctx.createGain(); envio.gain.value = 1;
  bus.connect(filtro); filtro.connect(comp); comp.connect(saida); envio.connect(rev); rev.connect(revG); revG.connect(filtro);
  // guitarra: pré-ganho → distorção (curva suave assimétrica) → gabinete (passa-altas, ressonância de médio, passa-baixas)
  const gIn = ctx.createGain(); gIn.gain.value = 1; const dist = ctx.createWaveShaper(); dist.curve = curvaDist(180); dist.oversample = '2x';
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 95; const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1600; pk.gain.value = 4; pk.Q.value = 0.8;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600; lp.Q.value = 0.9; const gOut = ctx.createGain(); gOut.gain.value = 0.16;
  gIn.connect(dist); dist.connect(hp); hp.connect(pk); pk.connect(lp); lp.connect(gOut); gOut.connect(bus); const gRev = ctx.createGain(); gRev.gain.value = 0.25; gOut.connect(gRev); gRev.connect(envio);
  const ruidoB = (() => { const n = ctx.sampleRate, b = ctx.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b; })();

  // ---- utilitários de voz
  function env(g, t, a, pico, d, sus = 0.0001) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pico, t + a); g.gain.exponentialRampToValueAtTime(Math.max(0.0001, sus), t + a + d); }
  function osc(tipo, f, t, dur, destino, det = 0) { const o = ctx.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(destino); o.start(t); o.stop(t + dur + 0.05); return o; }
  function saidaCom(vol, rv = 0.3) { const g = ctx.createGain(); g.connect(bus); if (rv) { const s = ctx.createGain(); s.gain.value = rv; g.connect(s); s.connect(envio); } g.gain.value = vol; return g; }
  function ruido(t, dur, tipo, f, q, vol, decai, dest = bus) { const s = ctx.createBufferSource(); s.buffer = ruidoB; const fl = ctx.createBiquadFilter(); fl.type = tipo; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); env(g, t, 0.002, vol, decai); s.connect(fl); fl.connect(g); g.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05); }

  // ---- instrumentos
  const I = {
    guitarra(notas, t, dur, abafada = false, vol = 0.5) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = abafada ? 750 : 5200; const g = ctx.createGain(); f.connect(g); g.connect(gIn);
      env(g, t, 0.004, vol, abafada ? Math.min(dur, 0.12) : dur * 0.95, abafada ? 0.0001 : vol * 0.45);
      g.gain.setTargetAtTime(0.0001, t + dur, 0.03); for (const n of notas) { osc('sawtooth', MIDI(n), t, dur + 0.1, f, -7); osc('sawtooth', MIDI(n), t, dur + 0.1, f, 8); } },
    limpa(n, t, dur, vol = 0.12) { const g = saidaCom(1, 0.45); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(900, t + dur); f.connect(g); const e = ctx.createGain(); env(e, t, 0.003, vol, Math.max(0.4, dur * 1.4)); e.connect(f);
      osc('triangle', MIDI(n), t, dur * 1.5, e); osc('sawtooth', MIDI(n), t, dur * 1.5, e, 4); },
    cravo(n, t, vol = 0.05) { const g = saidaCom(1, 0.35); const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 400; f.connect(g); const e = ctx.createGain(); env(e, t, 0.001, vol, 0.35); e.connect(f);
      osc('sawtooth', MIDI(n), t, 0.45, e); osc('square', MIDI(n + 12), t, 0.3, e, 3); },
    orgao(notas, t, dur, vol = 0.03) { const g = saidaCom(1, 0.5); const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(vol, t + 0.05); e.gain.setValueAtTime(vol, t + dur - 0.05); e.gain.linearRampToValueAtTime(0.0001, t + dur + 0.15); e.connect(g);
      for (const n of notas) for (const [h, a] of [[1, 1], [2, 0.6], [3, 0.25], [4, 0.35]]) { const ga = ctx.createGain(); ga.gain.value = a; ga.connect(e); osc('sine', MIDI(n) * h, t, dur + 0.2, ga); } },
    cordas(notas, t, dur, vol = 0.035, brilho = 1400) { const g = saidaCom(1, 0.55); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = brilho; f.connect(g); const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(vol, t + Math.min(0.5, dur * 0.4)); e.gain.setValueAtTime(vol, t + dur * 0.85); e.gain.linearRampToValueAtTime(0.0001, t + dur + 0.4); e.connect(f);
      for (const n of notas) { osc('sawtooth', MIDI(n), t, dur + 0.5, e, -9); osc('sawtooth', MIDI(n), t, dur + 0.5, e, 10); } },
    coro(notas, t, dur, vol = 0.05) { const g = saidaCom(1, 0.6); const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(vol, t + 0.35); e.gain.setValueAtTime(vol, t + dur * 0.85); e.gain.linearRampToValueAtTime(0.0001, t + dur + 0.5);
      for (const [fq, q, a] of [[700, 6, 1], [1150, 7, 0.7], [2600, 9, 0.25]]) { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fq; b.Q.value = q; const ga = ctx.createGain(); ga.gain.value = a * 3; e.connect(b); b.connect(ga); ga.connect(g); }
      for (const n of notas) { osc('sawtooth', MIDI(n), t, dur + 0.6, e, -12); osc('sawtooth', MIDI(n), t, dur + 0.6, e, 11); } },
    sino(n, t, vol = 0.08) { const g = saidaCom(1, 0.7); for (const [r, a, d] of [[0.5, 0.5, 5], [1, 1, 4], [2, 0.5, 2.5], [2.76, 0.4, 2], [5.4, 0.22, 1.2], [8.9, 0.1, 0.6]]) { const e = ctx.createGain(); env(e, t, 0.002, vol * a, d); e.connect(g); osc('sine', MIDI(n) * r, t, d + 0.1, e); } },
    glock(n, t, vol = 0.05) { const g = saidaCom(1, 0.5); for (const [r, a, d] of [[1, 1, 1.2], [2.76, 0.3, 0.4], [5.4, 0.12, 0.2]]) { const e = ctx.createGain(); env(e, t, 0.001, vol * a, d); e.connect(g); osc('sine', MIDI(n) * r, t, d + 0.1, e); } },
    harpa(n, t, vol = 0.07) { const g = saidaCom(1, 0.5); const e = ctx.createGain(); env(e, t, 0.002, vol, 1.4); e.connect(g); osc('triangle', MIDI(n), t, 1.5, e); const e2 = ctx.createGain(); env(e2, t, 0.002, vol * 0.3, 0.3); e2.connect(g); osc('sine', MIDI(n) * 2, t, 0.4, e2); },
    violino(n, t, dur, vol = 0.045) { const g = saidaCom(1, 0.5); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3000; f.connect(g); const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(vol, t + 0.06); e.gain.setValueAtTime(vol * 0.85, t + dur * 0.8); e.gain.linearRampToValueAtTime(0.0001, t + dur + 0.08); e.connect(f);
      const o = osc('sawtooth', MIDI(n), t, dur + 0.1, e); const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(14, t + Math.min(0.4, dur)); lfo.connect(lg); lg.connect(o.detune); lfo.start(t); lfo.stop(t + dur + 0.1); },
    solo(n, t, dur, vol = 0.32) { const g = ctx.createGain(); g.connect(gIn); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.setValueAtTime(vol * 0.8, t + dur * 0.85); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.05);
      const o = osc('sawtooth', MIDI(n + 12), t, dur + 0.1, g); const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(dur > 0.3 ? 22 : 0, t + Math.min(0.35, dur)); lfo.connect(lg); lg.connect(o.detune); lfo.start(t); lfo.stop(t + dur + 0.1); },
    baixo(n, t, dur, vol = 0.16) { const g = saidaCom(1, 0); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; f.connect(g); const e = ctx.createGain(); env(e, t, 0.004, vol, dur, vol * 0.3); e.gain.setTargetAtTime(0.0001, t + dur, 0.04); e.connect(f); osc('square', MIDI(n), t, dur + 0.2, e); osc('sine', MIDI(n - 12), t, dur + 0.2, e); },
    bumbo(t, vol = 0.5) { const g = saidaCom(1, 0); const e = ctx.createGain(); env(e, t, 0.001, vol, 0.28); e.connect(g); const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); o.connect(e); o.start(t); o.stop(t + 0.35); ruido(t, 0.02, 'lowpass', 3000, 0.5, vol * 0.25, 0.015, g); },
    caixa(t, vol = 0.3) { const g = saidaCom(1, 0.35); ruido(t, 0.25, 'bandpass', 2200, 0.7, vol, 0.18, g); const e = ctx.createGain(); env(e, t, 0.001, vol * 0.6, 0.09); e.connect(g); osc('triangle', 190, t, 0.12, e); },
    chimbal(t, vol = 0.06, aberto = false) { ruido(t, aberto ? 0.35 : 0.06, 'highpass', 7500, 0.6, vol, aberto ? 0.3 : 0.04); },
    prato(t, vol = 0.12) { const g = saidaCom(1, 0.4); ruido(t, 1.6, 'highpass', 5200, 0.4, vol * 0.7, 1.3, g); },
    tambor(n, t, vol = 0.3) { const g = saidaCom(1, 0.5); const e = ctx.createGain(); env(e, t, 0.002, vol, 0.9); e.connect(g); const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(MIDI(n) * 1.15, t); o.frequency.exponentialRampToValueAtTime(MIDI(n), t + 0.08); o.connect(e); o.start(t); o.stop(t + 1); ruido(t, 0.15, 'lowpass', 500, 0.7, vol * 0.3, 0.12, g); },
  };

  // ---- arranjos: cada um toca uma semicolcheia s (0–15) do compasso c
  const ARR = {
    sombria: {
      exp(t, s, c, ch, d, st) { const A = acorde('sombria', ch); const r = A.raiz; // arpejo limpo (raiz, quinta, oitava, terça)
        const arp = [0, 7, 12, A.tons[1] - ch[0] + 12, 19, 12, 7, A.tons[1] - ch[0] + 12]; if (s % 2 === 0) I.limpa(r + 12 + arp[(s / 2) % 8], t, d * 3, 0.07);
        if (s === 0) { I.sino(r + 24, t, 0.05); I.cordas([r, r + 7], t, d * 16, 0.02, 700); I.baixo(r, t, d * 14, 0.09); }
        if (s === 0 && c % 2 === 0) I.tambor(r - 12, t, 0.22);
        if (c % 8 >= 4 && st.mel[s]) I.violino(st.mel[s] - 12, t, d * st.dur[s], 0.03); },
      cmb(t, s, c, ch, d, st) { const r = FASE.sombria.tonica + ch[0]; const gal = s % 4 === 0 || s % 4 === 2 || s % 4 === 3;
        if (s === 0 || s === 8) { I.guitarra([r, r + 7, r + 12], t, d * (s === 0 ? 3 : 2), false, 0.45); } else if (gal) I.guitarra([FASE.sombria.tonica, FASE.sombria.tonica + 7], t, d * 0.9, true, 0.42);
        if (gal) I.baixo(s === 0 || s === 8 ? r : FASE.sombria.tonica, t, d * 0.9, 0.12);
        if (s % 4 === 0 || s % 4 === 3) I.bumbo(t, 0.42); if (s === 8) I.caixa(t, 0.34); if (s % 2 === 0) I.chimbal(t, 0.035);
        if (s === 0 && c % 2 === 0) { I.prato(t, 0.1); I.sino(FASE.sombria.tonica + 36, t, 0.05); }
        if (c % 8 >= 4 && st.mel[s]) I.solo(st.mel[s], t, d * st.dur[s], 0.22); },
    },
    gotica: {
      exp(t, s, c, ch, d, st) { const A = acorde('gotica', ch); const r = A.raiz; const tons = A.tons.map((x) => FASE.gotica.tonica + x);
        const pad = [0, 1, 2, 1, 0, 1, 2, 3]; const n = tons[pad[s % 8] % tons.length] + (pad[s % 8] === 3 ? 12 : 0) + 12; I.cravo(n, t, 0.04);
        if (s === 0) { I.orgao(tons.map((x) => x), t, d * 16, 0.018); I.baixo(r - 12, t, d * 7, 0.1); I.tambor(r - 12, t, 0.18); if (c % 4 === 0) I.coro([tons[0] + 12, tons[2]], t, d * 30, 0.03); }
        if (s === 8) I.baixo(r - 12 + 7, t, d * 7, 0.08);
        if (st.mel[s] && c % 8 >= 2) I.violino(st.mel[s], t, d * st.dur[s], 0.04); },
      cmb(t, s, c, ch, d, st) { const A = acorde('gotica', ch); const r = A.raiz; const tons = A.tons.map((x) => FASE.gotica.tonica + x);
        const arp = [0, 1, 2, 3, 2, 1]; I.cravo(tons[arp[s % 6] % tons.length] + (arp[s % 6] === 3 ? 12 : 0) + 12, t, 0.035);
        const gr = r - 12; if (s === 0 || s === 6 || s === 12) I.guitarra([gr, gr + 7, gr + 12], t, d * (s === 12 ? 4 : 5), false, 0.42); else if (s % 2 === 0) I.guitarra([gr, gr + 7], t, d * 0.9, true, 0.35);
        if (s % 2 === 0) I.baixo(gr, t, d * 1.8, 0.11); I.bumbo(t, s % 2 ? 0.3 : 0.4); if (s === 4 || s === 12) I.caixa(t, 0.32); if (s % 2 === 0) I.chimbal(t, 0.03);
        if (s === 0) { I.orgao([tons[0], tons[1], tons[2]], t, d * 15, 0.012); if (c % 2 === 0) I.prato(t, 0.09); if (c % 4 === 0) I.coro([tons[0] + 12, tons[2] + 12], t, d * 30, 0.035); }
        if (c % 4 >= 2 && st.mel[s]) I.solo(st.mel[s], t, d * st.dur[s], 0.22); },
    },
    heroica: {
      exp(t, s, c, ch, d, st) { const A = acorde('heroica', ch); const r = A.raiz; const tons = A.tons.map((x) => FASE.heroica.tonica + x);
        if (s % 2 === 0) { const arp = [0, 1, 2, 1, 2, 3, 2, 1]; const k = arp[(s / 2) % 8]; I.harpa(tons[k % 3] + (k === 3 ? 12 : 0), t, 0.05); }
        if (s === 0) { I.cordas([tons[0], tons[1], tons[2] + 12], t, d * 16, 0.03, 2200); I.baixo(r - 12, t, d * 7, 0.09); I.bumbo(t, 0.22); }
        if (s === 8) { I.baixo(r - 12 + 7, t, d * 7, 0.07); I.bumbo(t, 0.14); }
        if (st.mel[s] && c % 8 >= 2) { I.glock(st.mel[s] + 12, t, 0.035); I.violino(st.mel[s], t, d * st.dur[s], 0.03); } },
      cmb(t, s, c, ch, d, st) { const A = acorde('heroica', ch); const r = A.raiz; const tons = A.tons.map((x) => FASE.heroica.tonica + x); const gr = r - 12;
        const gal = s % 4 === 0 || s % 4 === 2 || s % 4 === 3; if (s % 4 === 0) I.guitarra([gr, gr + 7, gr + 12], t, d * 1.9, false, 0.4); else if (gal) I.guitarra([gr, gr + 7], t, d * 0.9, true, 0.32);
        if (gal) { I.bumbo(t, 0.36); I.baixo(gr, t, d * 0.9, 0.1); } if (s === 4 || s === 12) I.caixa(t, 0.36); if (s % 2 === 0) I.chimbal(t, 0.035, s === 14);
        if (s === 0) { I.prato(t, 0.11); I.cordas([tons[0] + 12, tons[1] + 12, tons[2] + 12], t, d * 16, 0.02, 3000); I.coro([tons[0] + 12, tons[2] + 12], t, d * 15, 0.03); }
        if (st.mel[s]) { I.solo(st.mel[s], t, d * st.dur[s], 0.2); const esc = ESC.maior; const g = esc.findIndex((x) => x === (((st.mel[s] - FASE.heroica.tonica) % 12) + 12) % 12); if (g >= 0) { const g2 = esc[(g + 2) % 7] + (g + 2 >= 7 ? 12 : 0) - esc[g]; I.solo(st.mel[s] + g2, t, d * st.dur[s], 0.14); } } },
    },
  };

  // ---- sequenciador
  let timer = null, faixa = null, inercia = 3, fase = 'heroica', passo = 0, prox = 0, compasso = 0, st = null, ultimoMel = 0;
  const faseDe = (v) => (v >= 7 ? 'sombria' : v >= 5 ? 'gotica' : 'heroica');
  function preparaCompasso(modo) { const ch = PROG[fase][modo][compasso % 8]; const reg = modo === 'cmb' ? 60 : fase === 'sombria' ? 64 : 67;
    const mel = melodiaCompasso(fase, modo, compasso, ch, reg, ultimoMel); const dur = new Array(16).fill(0);
    for (let s = 0; s < 16; s++) if (mel[s]) { let k = 1; while (s + k < 16 && !mel[s + k]) k++; dur[s] = Math.max(1, k * 0.92); ultimoMel = mel[s]; }
    st = { ch, mel, dur }; }
  function tocar(id, offline = 0) {
    if (timer && faixa === id) return; parar(); faixa = id; const modo = id === 'batalha' || id === 'chefe' ? 'cmb' : 'exp'; passo = 0; compasso = 0; fase = faseDe(inercia);
    prox = ctx.currentTime + 0.08;
    const tickAte = (lim) => { while (prox < lim) { const s = passo % 16; if (s === 0) { fase = faseDe(inercia); preparaCompasso(modo); }
        const F = FASE[fase]; let bpm = modo === 'cmb' ? F.bpmC : F.bpmE; if (id === 'masmorra') bpm *= 0.88; if (id === 'chefe') bpm *= 1.05; const d = 60 / bpm / 4;
        try { ARR[fase][modo](prox, s, compasso, st.ch, d, st); if (id === 'chefe' && s === 0 && compasso % 2 === 0) I.coro([FASE[fase].tonica, FASE[fase].tonica + 7], prox, d * 30, 0.03); } catch (e) { /* */ }
        prox += d; passo++; if (passo % 16 === 0) compasso++; } };
    const tick = () => tickAte(ctx.currentTime + 0.35);
    if (offline) { tickAte(offline); return; }
    tick(); timer = setInterval(tick, 100);
    bus.gain.cancelScheduledValues(ctx.currentTime); bus.gain.setValueAtTime(0.0001, ctx.currentTime); bus.gain.linearRampToValueAtTime(id === 'vila' ? 0.7 : 0.85, ctx.currentTime + 1.2);
  }
  function parar() { if (timer) clearInterval(timer); timer = null; faixa = null; }
  function definirInercia(v) { inercia = v; if (!filtro.frequency.setTargetAtTime) return; filtro.frequency.setTargetAtTime(v >= 8.5 ? 3800 : 12000, ctx.currentTime, 1.2); }
  return { tocar, parar, definirInercia, faseDe, I };
}
function impulso(ctx, seg) { const n = Math.floor(ctx.sampleRate * seg), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2) * (i < 200 ? i / 200 : 1); } return b; }
function curvaDist(k) { const n = 2048, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / n) * 2 - 1; c[i] = ((1 + k) * x) / (1 + k * Math.abs(x)) * (x > 0 ? 1 : 0.92); } return c; }
export const FASES = FASE;
