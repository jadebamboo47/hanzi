#!/usr/bin/env python3
"""Erzeugt neu-src/units_gen.js aus den kompakten Beschreibungen in units_spec.py.
Pinyin für die eigenen Beispielsätze wird aus der Wortliste und pypinyin gebildet."""
import json, re, subprocess
from pathlib import Path
from pypinyin import pinyin, Style
R = Path(__file__).parent
src = (R.parent / 'src/data.js').read_text(encoding='utf-8')
i = src.index('window.WORDS='); j = src.index('];', i)
D = {w[0]: w for w in json.loads(src[i + 13:j + 1])}
WORDS_B1 = json.loads((R / 'words_b1.json').read_text(encoding='utf-8'))
PUNCT = {'，': ',', '。': '.', '？': '?', '！': '!', '；': ';', '、': ',', '：': ':'}
T4 = 'àèìòùǜ'
NAMES = {'安娜': ('Ānnà', 'Anna (Name)'), '李明': ('Lǐ Míng', 'Li Ming (Name)'), '李': ('Lǐ', 'Li (Familienname)'), '王': ('Wáng', 'Wang (Familienname)'),
         '她': ('tā', 'sie'), '他': ('tā', 'er'), '柏林': ('Bólín', 'Berlin'), '小王': ('Xiǎo Wáng', 'Xiao Wang (Name)'), '小李': ('Xiǎo Lǐ', 'Xiao Li (Name)'),
         '王老师': ('Wáng lǎoshī', 'Lehrer Wang'), '张': ('Zhāng', 'Zhang (Familienname)')}

def tok_py(t, extra):
    if t in extra: return extra[t][0]
    if t in NAMES: return NAMES[t][0]
    if t in D: return D[t][1].replace(' ', '')
    return ''.join(x[0] for x in pinyin(t, style=Style.TONE))

def first_tone(t, extra):
    if t in D and D[t][2]: return D[t][2].split()[0][-1]
    return pinyin(t[0], style=Style.TONE3)[0][0][-1]

def sent_py(tokens, extra):
    out = []
    for k, t in enumerate(tokens):
        if t in PUNCT:
            if out: out[-1] += PUNCT[t]
            continue
        p = tok_py(t, extra)
        if t == '不':
            nx = next((x for x in tokens[k + 1:] if x not in PUNCT), None)
            if nx and first_tone(nx, extra) == '4': p = 'bú'
        out.append(p)
    s = ' '.join(out)
    return s[:1].upper() + s[1:]

def parse_sent(spec, extra):
    """'我 是 老师 。|Ich bin Lehrer.[|Pinyin]' -> tokens, end, py, de, display"""
    parts = spec.split('|'); toks = parts[0].split(); de = parts[1]
    tiles = [t for t in toks if t not in PUNCT]
    end = toks[-1] if toks[-1] in PUNCT else ''
    py = parts[2] if len(parts) > 2 and parts[2] else sent_py(toks, extra)
    return tiles, end, py, de, ''.join(toks)

def chunk(ws, n=8):
    out = [ws[k:k + n] for k in range(0, len(ws), n)]
    if len(out) > 1 and len(out[-1]) < 4: out[-2:] = [out[-2] + out[-1]]
    if len(out) > 1:  # gleichmäßiger verteilen
        flat = [w for c in out for w in c]; k = len(out); size = -(-len(flat) // k)
        out = [flat[a:a + size] for a in range(0, len(flat), size)]
    return out

def videos():
    js = (R.parent / 'src/path.js').read_text(encoding='utf-8')
    a = js.index('const VIDEOS='); b = js.index('\n};', a)
    code = js[a:b + 3] + '\nprocess.stdout.write(JSON.stringify(VIDEOS));'
    return json.loads(subprocess.run(['node', '-e', code], capture_output=True, text=True, check=True).stdout)

def build(u, V):
    n = u['n']; uid = 'ce1-e%d' % n
    extra = dict(NAMES); extra.update({k: (v[0], v[1]) for k, v in u.get('extra', {}).items()})
    wl = []
    for zh, les in WORDS_B1[str(n)]:
        ov = u.get('words', {}).get(zh)
        if zh in u.get('skip', []): continue
        wl.append([zh, les] + (list(ov) if ov else []))
        assert zh in D or ov, ('Wort fehlt', n, zh)
    lessons = sorted({w[1] for w in wl})
    sents, gaps, picks, patterns = [], [], [], {}
    def add_s(spec, les):
        tiles, end, py, de, disp = parse_sent(spec, extra); sid = 's%d' % (len(sents) + 1)
        sents.append([sid, tiles, end, py, de, les, disp]); return sid
    def add_g(spec, les):
        zh, de, opts, why = spec.split('|'); gid = 'g%d' % (len(gaps) + 1); gaps.append([gid, zh, de, opts.split(), why, les]); return gid
    def add_k(spec, les):
        q, opts, why = spec.split('|'); kid = 'c%d' % (len(picks) + 1); picks.append([kid, q, opts.split(';'), why, les]); return kid
    sessions = []; wsents = {}
    for spec in u.get('ws', []):
        les, rest = spec.split('|', 1); wsents.setdefault(int(les), []).append(add_s(rest, int(les)))
    psess = {}
    for k, p in enumerate(u['patterns']):
        pid = 'p%d' % (k + 1)
        ex = []
        for e in p['ex']:
            tiles, end, py, de, disp = parse_sent(e, extra); ex.append([disp, py, de])
        patterns[pid] = {'title': p['t'], 'text': p['x'], 'ex': ex}
        se = {'id': 'm%d' % (k + 1), 'les': p['les'], 'kind': 'pattern', 'title': p.get('short', p['t']), 'sub': 'Satzmuster', 'icon': 'puzzle', 'patterns': [pid],
              'sents': [add_s(s, p['les']) for s in p.get('s', [])], 'gaps': [add_g(g, p['les']) for g in p.get('g', [])], 'picks': [add_k(c, p['les']) for c in p.get('k', [])]}
        if p.get('tones'): se['tones'] = list(p['tones']); se['icon'] = 'tone'
        psess.setdefault(p['les'], []).append(se)
    wn = 0
    for les in lessons:
        for c in chunk([w[0] for w in wl if w[1] == les]):
            wn += 1; pool = wsents.get(les, [])
            sessions.append({'id': 'w%d' % wn, 'les': les, 'kind': 'words', 'title': 'Wörter %d' % wn, 'sub': ' · '.join(c[:3]), 'icon': 'word', 'words': c, 'sents': [pool.pop(0) for _ in range(min(2, len(pool)))]})
        for t in u.get('texts', []):
            if t[1] == les: sessions.append({'id': 'd' + t[0][1:], 'les': les, 'kind': 'text', 'title': t[2], 'sub': t[3], 'icon': 'ear', 'text': t[0]})
        sessions += psess.get(les, [])
    last = lessons[-1]
    chars = [[c, ''.join(x[0] for x in pinyin(c, style=Style.TONE)) if c not in D else D[c][1], u['chars'][c]] for c in u['chars']]
    sessions.append({'id': 'wr', 'les': last, 'kind': 'write', 'title': 'Schreiben', 'sub': ' '.join(c[0] for c in chars), 'icon': 'pen', 'chars': [c[0] for c in chars]})
    sessions.append({'id': 'ap', 'les': last, 'kind': 'apply', 'title': 'Anwenden', 'sub': 'Mix und Video', 'icon': 'play'})
    sessions.append({'id': 'ck', 'les': last, 'kind': 'check', 'title': 'Abschluss-Check', 'sub': '15 Aufgaben', 'icon': 'star'})
    used = {t for s in sents for t in s[1]} | {o for g in gaps for o in g[3]}
    ex_list = [[k, v[0], v[1]] for k, v in extra.items() if k in used or k in u.get('extra', {})]
    miss = sorted(t for t in used if not (t in D or t in extra or re.fullmatch(r'[A-Za-z0-9 ]+', t)))
    assert not miss, ('Bausteine ohne Wörterbucheintrag', n, ' '.join(miss))
    return {'id': uid, 'band': 1, 'n': n, 'zh': u['zh'], 'title': u['title'], 'pages': u.get('pages', ''), 'goal': u['goal'], 'words': wl, 'gloss': u.get('gloss', {}),
            'extra': ex_list, 'chars': chars, 'patterns': patterns, 'sents': sents, 'gaps': gaps, 'picks': picks, 'sessions': sessions, 'videos': V.get('ce1-e%d' % n, [])}

if __name__ == '__main__':
    import importlib.util
    sp = importlib.util.spec_from_file_location('units_spec', R / 'units_spec.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
    V = videos(); out = []
    for u in m.UNITS:
        b = build(u, V); out.append('window.UNITS.push(' + json.dumps(b, ensure_ascii=False) + ');')
        print('Einheit', b['n'], '| Wörter', len(b['words']), '| Sätze', len(b['sents']), '| Lücken', len(b['gaps']), '| Auswahl', len(b['picks']), '| Schritte', len(b['sessions']), [s['id'] for s in b['sessions']])
    (R / 'units_gen.js').write_text('// Erzeugt von gen.py aus units_spec.py. Nicht von Hand ändern.\n' + '\n'.join(out) + '\n', encoding='utf-8')
