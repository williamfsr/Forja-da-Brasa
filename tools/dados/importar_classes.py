#!/usr/bin/env python3
"""Importa as 12 classes e subclasses do SRD 5.2 (dnd5e 6.1.x classes24, CC-BY-4.0) com nomes/textos da tradução comunitária dnd5e-pt-br.
Gera js/dados/classes_srd.js: características por nível, subclasse, escalas (Fúrias, dado de Artes Marciais, magias preparadas…).
Uso: importar_classes.py <packs/_source> <compendium pt-BR> <saida.js>"""
import sys, re, json, glob, yaml, os
SRC, PT, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
tr = json.load(open(f'{PT}/dnd5e.classes24.json'))['entries']
ID = {'barbarian': 'barbaro', 'bard': 'bardo', 'cleric': 'clerigo', 'druid': 'druida', 'fighter': 'guerreiro', 'monk': 'monge', 'paladin': 'paladino',
      'ranger': 'patrulheiro', 'rogue': 'ladino', 'sorcerer': 'feiticeiro', 'warlock': 'bruxo', 'wizard': 'mago'}
ATR = {'str': 'FOR', 'dex': 'DES', 'con': 'CON', 'int': 'INT', 'wis': 'SAB', 'cha': 'CAR'}
def limpa(h):
    h = h or ''
    h = re.sub(r'\[\[lookup @scale\.[\w-]+\.([\w-]+)[^\]]*\]\]', r'(\1)', h)
    h = re.sub(r'\[\[/[a-z]+ ([^\]]+)\]\]\{([^}]*)\}', r'\2', h); h = re.sub(r'\[\[/[a-z]+ ([^\]]+)\]\]', r'\1', h)
    h = re.sub(r'&(?:amp;)?Reference\[([^\] =]+)[^\]]*\](?:\{([^}]*)\})?', lambda m: m.group(2) or m.group(1), h)
    h = re.sub(r'@\w+\[[^\]]*\]\{([^}]*)\}', r'\1', h); h = re.sub(r'@\w+\[([^\]]*)\]', lambda m: m.group(1).split('.')[-1], h)
    h = re.sub(r'</p>|<br ?/?>|</li>|</h\d>', '\n', h); h = re.sub(r'<li>', '• ', h)
    h = re.sub(r'<[^>]+>', '', h); h = re.sub(r'&nbsp;', ' ', h); h = re.sub(r'&amp;', '&', h); h = re.sub(r'&[a-z]+;', ' ', h)
    h = re.split(r'Nota do Foundry|Foundry Note', h)[0]; h = re.sub(r'[ \t]+', ' ', h); h = re.sub(r'\n\s*\n+', '\n', h); return h.strip()
FEAT = {}; IDX = {}
for f in glob.glob(f'{SRC}/classes24/**/*.yml', recursive=True):
    if os.path.basename(f).startswith('_'): continue
    y = yaml.load(open(f), Loader=yaml.CSafeLoader); IDX[y['_id']] = y
def feat(uuid):
    fid = uuid.split('.')[-1]
    if fid in FEAT: return fid
    y = IDX.get(fid)
    if not y: return None
    t = tr.get(fid) or {}; FEAT[fid] = {'n': NOMES.get(fid) or t.get('name') or y['name'], 'en': y['name'], 'd': limpa(t.get('description') or y['system']['description']['value'])[:1400]}
    return fid
NOMES = {'phbbrbPersistent': 'Fúria Persistente', 'phbftrImprovedCr': 'Crítico Aprimorado', 'phbscrSorcerousR': 'Restauração Feiticeira', 'phbscrSorceryInc': 'Feitiçaria Encarnada', 'phbmnkAcrobaticM': 'Movimento Acrobático', 'phbmnkSelfrestor': 'Autorrestauração'}
def niveis(adv):
    out = {}
    for a in adv.values():
        if a['type'] == 'ItemGrant': out.setdefault(str(a['level']), []).extend(x for x in (feat(i['uuid']) for i in a['configuration']['items']) if x)
    return out
C = {}
for f in sorted(glob.glob(f'{SRC}/classes24/*/*.yml')):
    if os.path.basename(f).startswith('_'): continue
    y = yaml.load(open(f), Loader=yaml.CSafeLoader); s = y['system']
    if y['type'] == 'class':
        cid = ID[s['identifier']]; adv = s['advancement']; esc = {}
        for a in adv.values():
            if a['type'] == 'ScaleValue':
                k = a['configuration'].get('identifier') or ('movimento' if a['configuration']['type'] == 'distance' else 'escala')
                esc[k] = {L: (v.get('value') if 'value' in v else v.get('number', 1) if 'faces' not in v else v['faces']) for L, v in a['configuration']['scale'].items()}
        asi = sorted(a['level'] for a in adv.values() if a['type'] == 'AbilityScoreImprovement')
        sub = next(a['level'] for a in adv.values() if a['type'] == 'Subclass')
        tr_ = [a for a in adv.values() if a['type'] == 'Trait']; salv = []
        for a in tr_:
            for g in a['configuration'].get('grants', []):
                if g.startswith('saves:'): salv.append(ATR[g.split(':')[1]])
        t = tr.get(y['_id']) or {}
        C[cid] = {'en': y['name'], 'nome': t.get('name') or y['name'], 'dado': int(s['hd']['denomination'][1:]), 'prim': [ATR[x] for x in s['primaryAbility']['value']], 'salv': salv,
                  'conj': {'prog': s['spellcasting']['progression'], 'atr': ATR.get(s['spellcasting']['ability'], None)}, 'esc': esc, 'asi': asi, 'subNv': sub, 'niveis': niveis(adv), 'desc': limpa(t.get('description') or '')[:2500]}
for f in sorted(glob.glob(f'{SRC}/classes24/*/*.yml')):
    if os.path.basename(f).startswith('_'): continue
    y = yaml.load(open(f), Loader=yaml.CSafeLoader); s = y['system']
    if y['type'] == 'subclass':
        cid = ID[s['classIdentifier']]; t = tr.get(y['_id']) or {}
        C[cid]['sub'] = {'id': s['identifier'], 'en': y['name'], 'nome': t.get('name') or y['name'], 'desc': limpa(t.get('description') or s['description']['value'])[:900], 'niveis': niveis(s['advancement'])}
# talentos (SRD 5.2)
FT = {}
trf = json.load(open(f'{PT}/dnd5e.feats24.json'))['entries']
for f in sorted(glob.glob(f'{SRC}/feats24/*/*.yml')):
    if os.path.basename(f).startswith('_'): continue
    y = yaml.load(open(f), Loader=yaml.CSafeLoader); t = trf.get(y['_id']) or {}; cat = os.path.basename(os.path.dirname(f)).replace('-feats', '')
    FT[y['_id']] = {'n': t.get('name') or y['name'], 'en': y['name'], 'cat': cat, 'd': limpa(t.get('description') or y['system']['description']['value'])[:900]}
open(OUT, 'w').write('// gerado por tools/dados/importar_classes.py — classes, subclasses e talentos do SRD 5.2 (CC-BY-4.0), textos da tradução comunitária dnd5e-pt-br\n'
    'export const CLS_SRD = ' + json.dumps(C, ensure_ascii=False, separators=(',', ':')) + ';\nexport const CARAC = ' + json.dumps(FEAT, ensure_ascii=False, separators=(',', ':')) + ';\nexport const TALENTOS_SRD = ' + json.dumps(FT, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(C), len(FEAT), len(FT), os.path.getsize(OUT))
