"""Look up the game's speech in English print of 1580 to 1605.

    node scripts/speech/words.mjs lines.json cheap/ talks    lines to check, by file, or all of them
    python scripts/speech/corpus.py check lines.json         rare words, and pairs of words never found
    python scripts/speech/corpus.py near 1590 1600 'cloak pawn' 'pawn.{0,40}cloak'

It reads the Early English Books text in EEBO (see below), which is not part
of the game, and needs numpy. The first check makes an index in CACHE. That
takes about eight minutes and 0.5 GB. After that a check of every line takes
about a minute. What to do with the result is in src/audio/Speech.md.
"""
import array, collections, json, multiprocessing as mp, os, re, sqlite3, sys
import numpy as np

EEBO = os.environ.get('EEBO', os.path.expanduser('~/Code/Talkie Harness/data/eebo.sqlite'))
CACHE = os.environ.get('SPEECH_CACHE', os.path.expanduser('~/.cache/shakespeare-speech'))
YEARS = (1580, 1605)
FEW = 6  # a word in fewer books than this is worth a second look

# --- One spelling for each word -------------------------------------------
# Rough, but the same for old print and for the game. It parts the words that
# the rule for doubled and final letters would run together (here and her).
APART = {
    'her': 'HER', 'hir': 'HER', 'here': 'HERE', 'heere': 'HERE', 'heer': 'HERE', 'on': 'ON', 'one': 'ONE',
    'of': 'OF', 'off': 'OFF', 'the': 'THE', 'thee': 'THEE', 'not': 'NOT', 'note': 'NOTE', 'then': 'THAN',
    'than': 'THAN', 'ile': 'ILL', 'yle': 'ILL', 'bin': 'been', 'beene': 'been', 'bene': 'been', 'hee': 'h',
    'he': 'h', 'wee': 'w', 'we': 'w', 'to': 'TO', 'too': 'TOO', 'tis': 'TIS', 'yt': 'it', 'vs': 'us',
    'god': 'GOD', 'good': 'GOOD', 'goode': 'GOOD',
}
known = {}
def key(word):
    k = known.get(word)
    if k is None:
        w = word.replace('ſ', 's').replace('vv', 'w')
        k = APART.get(w)
        if not k:
            k = w.replace('v', 'u').replace('j', 'i').replace('uu', 'w').replace('y', 'i')
            k = re.sub(r'([b-df-hj-np-tv-z])\1', r'\1', k)
            k = re.sub(r'es$', 's', k)
            k = re.sub(r'(?<=.)e+$', '', k).replace('ck', 'k')
            k = re.sub(r'ie$', 'i', k)
        known[word] = k
    return k
def keys(text):
    text = re.sub(r"[’'](d|t|s|st)\b", lambda m: 'ed' if m[1] == 'd' else m[1], text.lower().replace('•', ''))
    return [key(w) for w in re.findall(r'[a-zà-ÿſ]+', text)]

OPEN = [
    (r"\bI['’]ll\b", 'ile'), (r"['’]ll\b", ' will'),
    (r"\b([Hh]e|[Ss]he|[Tt]hat|[Tt]here|[Ww]hat|[Ww]ho|[Hh]ere|[Ww]here)['’]s\b", r'\1 is'),
]
# The words of a line by sentence. A name is None, and is not looked up.
def sentences(line):
    for a, b in OPEN:
        line = re.sub(a, b, line)
    for s in re.split(r'[.?!;:—–…\n]+', line):
        out = []
        for i, w in enumerate(re.findall(r"[A-Za-zÀ-ÿſ'’]+", s)):
            out += [None if i and w[0].isupper() and w != 'I' else k for k in keys(w)]
        if out:
            yield out
def runs(said, n):
    for s in said:
        for i in range(len(s) - n + 1):
            if None not in s[i:i + n]:
                yield tuple(s[i:i + n])

# --- The index ------------------------------------------------------------
def store():
    return sqlite3.connect('file:' + EEBO + '?mode=ro', uri=True)
def read(ids):
    db, words, text, ends = store(), {}, array.array('I'), []
    for b in ids:
        for (t,) in db.execute('select text from passages where book=?', (b,)):
            for k in keys(t):
                text.append(words.setdefault(k, len(words) + 1))
        text.append(0)
        ends.append(len(text))
    return list(words), text.tobytes(), ends
def build():
    os.makedirs(CACHE, exist_ok=True)
    ids = [i for (i,) in store().execute('select id from books where year between ? and ?', YEARS)]
    print('Reading', len(ids), 'books. This is done once.')
    every, parts, ends, at = {}, [], [], 0
    with mp.get_context('fork').Pool(8) as pool:
        for words, raw, stops in pool.imap(read, [ids[i:i + 60] for i in range(0, len(ids), 60)]):
            to = np.array([0] + [every.setdefault(w, len(every) + 1) for w in words], np.uint32)
            parts.append(to[np.frombuffer(raw, np.uint32)])
            ends += [at + e for e in stops]
            at += len(parts[-1])
    np.save(CACHE + '/text.npy', np.concatenate(parts))
    np.save(CACHE + '/ends.npy', np.array(ends, np.int64))
    json.dump(list(every), open(CACHE + '/words.json', 'w'))

# --- Checking -------------------------------------------------------------
MUL, ALL, BITS = 1000003, (1 << 64) - 1, 22
def scan(span):
    lo, hi = span
    a = text[lo:min(hi + 1, len(text))].astype(np.uint64)
    found = {}
    for n in (1, 2):
        h = a if n == 1 else a[:-1] * np.uint64(MUL) + a[1:]
        want, table = sought[n]
        h = h[:hi - lo]
        at = np.flatnonzero(table[(h ^ (h >> np.uint64(29))) & np.uint64((1 << BITS) - 1)])
        i = np.searchsorted(want, h[at])
        i[i == len(want)] = 0
        ok = want[i] == h[at]
        book = np.searchsorted(ends, at[ok] + lo, side='right')
        found[n] = np.unique(i[ok].astype(np.int64) * 100000 + book)
    return found
def check(path):
    global text, ends, sought
    if not os.path.exists(CACHE + '/words.json'):
        build()
    text, ends = np.load(CACHE + '/text.npy', mmap_mode='r'), np.load(CACHE + '/ends.npy')
    number = {w: i + 1 for i, w in enumerate(json.load(open(CACHE + '/words.json')))}
    lines = [(l, list(sentences(l))) for l in json.load(open(path))]
    books, asked, sought = {}, {1: {}, 2: {}}, {}
    for _, said in lines:
        for n in (1, 2):
            for g in runs(said, n):
                ids = [number.get(w, 0) for w in g]
                books[g] = 0
                if 0 not in ids:
                    h = 0
                    for i in ids:
                        h = (h * MUL + i) & ALL
                    asked[n][h] = g
    for n in (1, 2):
        want, table = np.array(sorted(asked[n]), np.uint64), np.zeros(1 << BITS, bool)
        table[(want ^ (want >> np.uint64(29))) & np.uint64((1 << BITS) - 1)] = True
        sought[n] = want, table
    step = 4_000_000
    with mp.get_context('fork').Pool(5) as pool:
        found = pool.map(scan, [(i, min(i + step, len(text))) for i in range(0, len(text), step)], chunksize=1)
    for n in (1, 2):
        count = np.bincount(np.unique(np.concatenate([f[n] for f in found])) // 100000, minlength=len(sought[n][0]))
        for h, c in zip(sought[n][0], count):
            books[asked[n][int(h)]] = int(c)
    total = collections.Counter()
    for line, said in lines:
        rare = [g[0] + ' (' + str(books[g]) + ')' for g in runs(said, 1) if books[g] < FEW]
        never = [' '.join(g) for g in runs(said, 2) if not books[g]]
        for n in (1, 2):
            for g in runs(said, n):
                total[n, books[g] > 0] += 1
        if rare or never:
            print(line, '\n   ', '; '.join((['rare: ' + ', '.join(rare)] if rare else []) + (['never: ' + ', '.join(never)] if never else [])))
    for n, what in ((1, 'words'), (2, 'pairs')):
        print(f'{what}: {100 * total[n, True] / max(1, total[n, True] + total[n, False]):.0f}% found')

def near(first, last, words, pattern):
    seen = 0
    for year, title, passage in store().execute(
        'select b.year, b.title, p.text from fts f join passages p on p.id=f.rowid join books b on b.id=p.book '
        'where fts match ? and b.year between ? and ? limit 400', (words.translate(str.maketrans('vj', 'ui')), int(first), int(last))):
        passage = ' '.join(passage.split())
        m = re.search(pattern, passage, re.I)
        if m:
            print(f'[{year} {title[:50]}] {passage[max(0, m.start() - 120):m.end() + 200]}\n')
            seen += 1
            if seen == 8:
                return

if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == 'check':
        check(sys.argv[2])
    elif len(sys.argv) == 6 and sys.argv[1] == 'near':
        near(*sys.argv[2:])
    else:
        print(__doc__)
