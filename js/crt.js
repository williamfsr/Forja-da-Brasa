// Filtro de televisão antiga (CRT) sobre o mapa do jogo: shader de Timothy Lottes (domínio público), adaptado do
// efeito "Lottes CRT" para WebGL puro. O mapa é reduzido a uma "resolução de TV", depois redesenhado com linhas de
// varredura, máscara de abertura (RGB), leve desfoque horizontal e curvatura da tela — o que esconde a baixa resolução.
// Níveis: 0 = desligado, 1 = suave, 2 = forte (forte também põe linhas finas sobre a interface).
const VS = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FS = `precision mediump float;
uniform sampler2D tex; uniform vec2 res; uniform float crtOn; uniform float relevo; uniform vec3 sol; uniform float molhado; uniform vec4 luzP[8]; uniform vec3 luzC[8]; uniform float aspecto; uniform vec2 outRes; uniform float hardScan; uniform float hardPix; uniform vec2 warp; uniform float maskDark; uniform float maskLight; uniform float maskEsc; uniform float brilho; uniform vec4 grade; uniform float cinza; uniform float contr; uniform float bloom; uniform float dof; uniform float leite;
vec3 ToLinear(vec3 c){ return pow(c, vec3(2.2)); }
vec3 ToSrgb(vec3 c){ return pow(max(c, 0.0), vec3(1.0/2.2)); }
vec3 Fetch(vec2 pos, vec2 off){ pos = (floor(pos*res + off) + 0.5)/res; if (max(abs(pos.x-0.5), abs(pos.y-0.5)) > 0.5) return vec3(0.0); return ToLinear(texture2D(tex, pos).rgb); }
vec2 Dist(vec2 pos){ pos = pos*res; return -((pos - floor(pos)) - vec2(0.5)); }
float Gaus(float pos, float scale){ return exp2(scale*pos*pos); }
vec3 Horz3(vec2 pos, float off){ vec3 b=Fetch(pos,vec2(-1.0,off)); vec3 c=Fetch(pos,vec2(0.0,off)); vec3 d=Fetch(pos,vec2(1.0,off)); float dst=Dist(pos).x; float wb=Gaus(dst-1.0,hardPix); float wc=Gaus(dst,hardPix); float wd=Gaus(dst+1.0,hardPix); return (b*wb+c*wc+d*wd)/(wb+wc+wd); }
vec3 Horz5(vec2 pos, float off){ vec3 a=Fetch(pos,vec2(-2.0,off)); vec3 b=Fetch(pos,vec2(-1.0,off)); vec3 c=Fetch(pos,vec2(0.0,off)); vec3 d=Fetch(pos,vec2(1.0,off)); vec3 e=Fetch(pos,vec2(2.0,off)); float dst=Dist(pos).x; float wa=Gaus(dst-2.0,hardPix); float wb=Gaus(dst-1.0,hardPix); float wc=Gaus(dst,hardPix); float wd=Gaus(dst+1.0,hardPix); float we=Gaus(dst+2.0,hardPix); return (a*wa+b*wb+c*wc+d*wd+e*we)/(wa+wb+wc+wd+we); }
float Scan(vec2 pos, float off){ return Gaus(Dist(pos).y + off, hardScan); }
vec3 Tri(vec2 pos){ return Horz3(pos,-1.0)*Scan(pos,-1.0) + Horz5(pos,0.0)*Scan(pos,0.0) + Horz3(pos,1.0)*Scan(pos,1.0); }
vec2 Warp(vec2 pos){ pos = pos*2.0-1.0; pos *= vec2(1.0+(pos.y*pos.y)*warp.x, 1.0+(pos.x*pos.x)*warp.y); return pos*0.5+0.5; }
vec3 Mask(vec2 pos){ pos.x = fract(pos.x/(3.0*maskEsc)); vec3 m = vec3(maskDark); if (pos.x < 0.333) m.r = maskLight; else if (pos.x < 0.666) m.g = maskLight; else m.b = maskLight; return m; }
float Lum(vec2 p){ return dot(texture2D(tex, p).rgb, vec3(0.3, 0.59, 0.11)); }
// relevo: normal estimada pelo gradiente de luminância (normal map automático) iluminada pelo sol e pelas luzes do quadro
vec3 Relevo(vec2 pos, vec3 c){
  vec2 e = 1.0/res; float l = Lum(pos); float dx = Lum(pos+vec2(e.x,0.0)) - Lum(pos-vec2(e.x,0.0)); float dy = Lum(pos+vec2(0.0,e.y)) - Lum(pos-vec2(0.0,e.y));
  vec3 n = normalize(vec3(-dx*3.2, dy*3.2, 1.0)); float f = 1.0; float spec = 0.0;
  if (sol.z > 0.0) { vec3 L = normalize(vec3(-sol.x, sol.y, 1.1)); f += sol.z * (dot(n, L) - L.z) * 1.6; spec += pow(max(dot(reflect(-L, n), vec3(0.0,0.0,1.0)), 0.0), 18.0) * sol.z * molhado * 0.5; }
  for (int i = 0; i < 8; i++) { vec4 P = luzP[i]; if (P.w <= 0.0) continue; vec2 d = (P.xy - pos) * vec2(aspecto, 1.0); float dist = length(d); if (dist > P.z) continue; float at = 1.0 - dist/P.z; at *= at;
    vec3 L = normalize(vec3(d.x, -d.y, 0.06)); f += P.w * at * (dot(n, L) - L.z) * 2.2; spec += pow(max(dot(reflect(-L, n), vec3(0.0,0.0,1.0)), 0.0), 14.0) * P.w * at * (0.25 + molhado); c += luzC[i] * at * P.w * 0.0; }
  f = clamp(f, 0.55, 1.6); return c * mix(1.0, f, relevo) + vec3(spec) * relevo * 0.6 * (0.3 + l);
}
// pós-processamento (v17, antes feito em canvas 2D com várias cópias de tela inteira): contraste, gradação de cor por hora/clima,
// dessaturação na chuva, brilho difuso (bloom) e desfoque de profundidade nas bordas — tudo num só passe na GPU
vec3 Borrado(vec2 p){ vec2 e = 7.0/res; vec3 s = texture2D(tex, p).rgb*0.2;
  s += (texture2D(tex, p+vec2(e.x,0.0)).rgb + texture2D(tex, p-vec2(e.x,0.0)).rgb + texture2D(tex, p+vec2(0.0,e.y)).rgb + texture2D(tex, p-vec2(0.0,e.y)).rgb)*0.12;
  s += (texture2D(tex, p+e).rgb + texture2D(tex, p-e).rgb + texture2D(tex, p+vec2(e.x,-e.y)).rgb + texture2D(tex, p+vec2(-e.x,e.y)).rgb)*0.08; return s; }
vec3 SoftLight(vec3 b, vec3 s){ return mix(2.0*b*s + b*b*(1.0-2.0*s), sqrt(b)*(2.0*s-1.0) + 2.0*b*(1.0-s), step(0.5, s)); }
vec3 Overlay(vec3 b){ return mix(2.0*b*b, 1.0-2.0*(1.0-b)*(1.0-b), step(0.5, b)); }
vec3 Pos(vec2 p, vec3 c){ // c em sRGB
  if (contr > 0.0) c = mix(c, Overlay(c), contr);
  if (grade.a > 0.0) c = mix(c, SoftLight(c, grade.rgb), grade.a);
  if (cinza > 0.0) { float l = dot(c, vec3(0.3,0.59,0.11)); c = mix(c, vec3(l), cinza); }
  if (bloom > 0.0 || dof > 0.0) { vec3 bl = Borrado(p);
    if (bloom > 0.0) c = mix(c, SoftLight(c, bl), bloom);
    if (dof > 0.0) { float y = p.y; float w = y < 0.2 ? (0.2-y)/0.2*0.85 : (y > 0.78 ? (y-0.78)/0.22*0.7 : 0.0); c = mix(c, bl, w*dof); } }
  if (leite > 0.0) c *= mix(vec3(1.0), vec3(0.275,0.314,0.47), leite);
  return clamp(c, 0.0, 1.0); }
void main(){
  vec2 uv = gl_FragCoord.xy / outRes; uv.y = 1.0 - uv.y;
  if (crtOn < 0.5) { vec3 c = Pos(uv, texture2D(tex, uv).rgb); c = ToLinear(c); if (relevo > 0.0) c = Relevo(uv, c); gl_FragColor = vec4(ToSrgb(c), 1.0); return; }
  vec2 pos = Warp(uv);
  vec3 c = Tri(pos); c = ToLinear(Pos(pos, ToSrgb(c))); if (relevo > 0.0) c = Relevo(pos, c); c = c * Mask(gl_FragCoord.xy) * brilho;
  vec2 v = pos*(1.0-pos.yx); float vig = clamp(pow(v.x*v.y*15.0, 0.14), 0.0, 1.0);
  gl_FragColor = vec4(ToSrgb(c)*vig, 1.0);
}`;
const NIVEIS = {
  1: { px: 1.6, hardScan: -10.0, hardPix: -4.5, curva: 0.4, maskDark: 0.85, maskLight: 1.15, brilho: 1.2 },
  2: { px: 2.2, hardScan: -8.0, hardPix: -3.0, curva: 0.9, maskDark: 0.65, maskLight: 1.35, brilho: 1.38 },
};
const lp = new Float32Array(32), lc = new Float32Array(24);
let gl = null, cv = null, prog = null, tex = null, buf = null, bx = null, U = {}, nivel = 0, tela = null, falhou = false;

function compilar(tipo, src) { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
function iniciar() {
  if (gl || falhou) return !!gl; tela = document.getElementById('tela'); if (!tela) return false;
  try {
    cv = document.createElement('canvas'); cv.id = 'crt'; cv.setAttribute('aria-hidden', 'true'); tela.after(cv);
    gl = cv.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('sem WebGL');
    prog = gl.createProgram(); gl.attachShader(prog, compilar(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, compilar(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['tex', 'res', 'outRes', 'hardScan', 'hardPix', 'warp', 'maskDark', 'maskLight', 'maskEsc', 'brilho', 'crtOn', 'relevo', 'sol', 'molhado', 'luzP', 'luzC', 'aspecto', 'grade', 'cinza', 'contr', 'bloom', 'dof', 'leite']) U[n] = gl.getUniformLocation(prog, n);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    buf = document.createElement('canvas'); bx = buf.getContext('2d', { alpha: false });
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); desligarTudo(); });
    return true;
  } catch (e) { console.warn('CRT indisponível:', e); falhou = true; desligarTudo(); return false; }
}
function desligarTudo() { if (cv) cv.remove(); cv = null; gl = null; if (tela) tela.style.opacity = ''; }

// aplica o nível salvo nas configurações
let relevoOn = false, posOn = false;
// pos: efeitos de pós-processamento ligados (Efeitos 3D); com eles o passe na GPU roda mesmo sem CRT e sem relevo
export function aplicar(n, relevo = relevoOn, pos = posOn) {
  nivel = n | 0; relevoOn = !!relevo; posOn = !!pos; document.body.classList.toggle('crt-ui', nivel === 2);
  if ((nivel || relevoOn || posOn) && iniciar()) { cv.style.display = 'block'; tela.style.opacity = '0'; }
  else { if (cv) cv.style.display = 'none'; if (tela) tela.style.opacity = ''; }
}
export const ativo = () => !!((nivel || relevoOn || posOn) && gl);
export const posGPU = () => !!(posOn && gl); // o jogo pula o pós-processamento em canvas 2D

// chamado ao fim de cada quadro do jogo
export function quadro(info = {}) {
  if ((!nivel && !relevoOn && !posOn) || !gl) return; const P = NIVEIS[nivel] || NIVEIS[1];
  const r = tela.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2); const k = nivel ? Math.min(dpr, 1.5) : Math.min(dpr, 2);
  const ow = Math.round(r.width * k), oh = Math.round(r.height * k);
  if (cv.width !== ow || cv.height !== oh) { cv.width = ow; cv.height = oh; }
  let bw, bh, fonte;
  // v17: sem cópia reduzida em canvas 2D; a textura é a tela inteira e o shader amostra no centro de cada "pixel de TV"
  fonte = tela; if (nivel) { bw = Math.max(80, Math.round(r.width / P.px)); bh = Math.max(60, Math.round(r.height / P.px)); } else { bw = tela.width; bh = tela.height; }
  gl.viewport(0, 0, ow, oh); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, fonte);
  gl.uniform1i(U.tex, 0); gl.uniform2f(U.res, bw, bh); gl.uniform2f(U.outRes, ow, oh); gl.uniform1f(U.hardScan, P.hardScan); gl.uniform1f(U.hardPix, P.hardPix);
  gl.uniform2f(U.warp, P.curva / 64, P.curva / 24); gl.uniform1f(U.maskDark, P.maskDark); gl.uniform1f(U.maskLight, P.maskLight); gl.uniform1f(U.maskEsc, Math.max(1, ow / r.width)); gl.uniform1f(U.brilho, P.brilho);
  gl.uniform1f(U.crtOn, nivel ? 1 : 0); gl.uniform1f(U.relevo, relevoOn ? (info.relevo ?? 0.7) : 0); gl.uniform1f(U.aspecto, r.width / r.height);
  const s = info.sol || [0, 0, 0]; gl.uniform3f(U.sol, s[0], s[1], s[2]); gl.uniform1f(U.molhado, info.molhado || 0);
  lp.fill(0); lc.fill(0); (info.luzes || []).slice(0, 8).forEach((L, i) => { lp.set([L.u, L.v, L.r, L.a], i * 4); lc.set(L.c || [1, 0.8, 0.6], i * 3); });
  const g = (posOn && info.pos) || {}; const gr = g.grade || [0, 0, 0, 0]; gl.uniform4f(U.grade, gr[0], gr[1], gr[2], gr[3]); gl.uniform1f(U.cinza, g.cinza || 0); gl.uniform1f(U.contr, g.contr || 0); gl.uniform1f(U.bloom, g.bloom || 0); gl.uniform1f(U.dof, g.dof || 0); gl.uniform1f(U.leite, g.leite || 0);
  gl.uniform4fv(U.luzP, lp); gl.uniform3fv(U.luzC, lc);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
