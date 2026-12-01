# v16: perfis de silhueta (extremos esquerdo/direito por linha) de corpos, roupas e calças, para vestir a roupa
# linha a linha sobre o corpo (a borda da roupa coincide com a borda do corpo em cada altura).
import json, numpy as np
from PIL import Image
J = 'js/dados/tokpecas.js'; A = 'assets/tokens/td/'; N = 64
s = open(J).read(); M = json.loads(s[s.index('=') + 1:].strip().rstrip(';'))
def perfil(path):
    a = np.array(Image.open(path).convert('RGBA')); m = a[..., 3] > 90; H, W = m.shape; out = []
    for i in range(N):
        y0, y1 = int(i * H / N), max(int(i * H / N) + 1, int((i + 1) * H / N)); r = m[y0:y1].any(0); xs = np.nonzero(r)[0]
        out.append([round(xs.min() / W, 3), round((xs.max() + 1) / W, 3)] if len(xs) else [-1, -1])
    # filtro de mediana (3 linhas): tiras finas (cinto, franjas) não puxam a borda
    sm = []
    for i in range(N):
        v = [out[j] for j in range(max(0, i - 1), min(N, i + 2)) if out[j][0] >= 0]
        sm.append([sorted(a[0] for a in v)[len(v) // 2], sorted(a[1] for a in v)[len(v) // 2]] if v and out[i][0] >= 0 else out[i])
    out = sm
    ws = [(r - l) if l >= 0 else 0 for l, r in out]; omb = int(np.argmax(ws[:int(N * 0.45)]))
    fim = omb
    while fim + 1 < N and ws[fim + 1] >= 0.8 * ws[omb]: fim += 1
    return out, omb, fim
for k in ('corpo', 'roupa', 'calca'):
    for e in M[k]:
        p, omb, fim = perfil(f'{A}{k}/{e["id"]}.webp'); e['pf'] = p; e['omb'] = omb; e['manga'] = fim
open(J, 'w').write(s[:s.index('export const TD')] + 'export const TD = ' + json.dumps(M, separators=(',', ':')) + ';\n')
print('ok', len(s), '->', len(open(J).read()))
