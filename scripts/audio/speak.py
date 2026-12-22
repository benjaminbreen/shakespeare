"""Speak every line in script.json, in the voices of cast.mjs.

  python scripts/audio/speak.py <folder for the recordings> [part] [of]

Needs mlx-audio (an Apple machine), faster-whisper, soundfile and lame, and
the two Qwen3-TTS 1.7B models: Base, and VoiceDesign for what is shouted.

Each reading is listened to by a speech recogniser. One that comes back with
the wrong words, runs on too long or breaks off is spoken again, up to four
times, and the best is kept. What was heard goes to a log beside the
recordings. Run it again after a change: only what is missing is spoken.
"""
import json, os, re, subprocess, sys, tempfile, time
import numpy as np

here = os.path.dirname(os.path.abspath(__file__))
out = sys.argv[1]
part, of = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (0, 1)
script = json.load(open(here + '/script.json'))
voices = json.load(open(here + '/voices/voices.json'))
RATE = 24000

import mlx.core as mx
import soundfile as sf
from faster_whisper import WhisperModel
from mlx_audio.tts.utils import load_model
from scipy.signal import resample_poly

BASE = 'mlx-community/Qwen3-TTS-12Hz-1.7B-Base-bf16'
DESIGN = 'mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-bf16'
ears = WhisperModel(os.environ.get('EARS', 'small.en'), device=os.environ.get('EARS_ON', 'cpu'), compute_type='float16' if os.environ.get('EARS_ON') else 'int8')
abroad = None

def plain(s):
    return re.sub(r"[^a-z ]", '', s.lower().replace('-', ' ').replace("’", '').replace("'", '')).split()

def wrong(a, b):
    """The share of the words that were not heard as written."""
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1] / max(1, len(a))

def tidy(a):
    """Cut the silence at both ends, and bring every voice to one loudness."""
    n = RATE // 100
    f = np.array([np.sqrt((a[i:i + n] ** 2).mean() + 1e-12) for i in range(0, len(a) - n, n)])
    if not len(f): return a
    on = np.where(f > max(f.max() * 0.018, 0.0012))[0]
    if not len(on): return a
    a = a[max(0, (on[0] - 4) * n):min(len(a), (on[-1] + 14) * n)].copy()
    loud = f[f > f.max() * 0.12]
    a *= 0.115 / max(1e-5, np.sqrt((loud ** 2).mean()))
    top = np.abs(a).max()
    if top > 0.9: a = np.tanh(a / top * 1.25) / np.tanh(1.25) * 0.9
    k = RATE // 200
    a[:k] *= np.linspace(0, 1, k); a[-3 * k:] *= np.linspace(1, 0, 3 * k)
    return a

def hear(a, lang):
    y = resample_poly(a, 2, 3).astype('float32')
    seg, _ = ears.transcribe(y, beam_size=2, without_timestamps=True, language='en', condition_on_previous_text=False)
    return ' '.join(s.text for s in seg)

mine = [l for i, l in enumerate(script) if i % of == part and not os.path.exists(f"{out}/{l['id']}.mp3")]
# One voice at a time, and lines of a length together, so that several can be
# spoken at once.
mine.sort(key=lambda l: (not l.get('first'), l.get('how', ''), l.get('lang', ''), l['voice'], len(l['say'])))
log = open(f'{out}/heard-{part}.jsonl', 'a')
model = held = None
t0 = time.time(); total = 0
AT_ONCE = 8
early = {}
def together(n):
    """The first try at the next few lines of the same voice, all at once."""
    l = mine[n]
    few = [k for k in mine[n:n + AT_ONCE] if k['voice'] == l['voice'] and k.get('lang') == l.get('lang') and k.get('how') == l.get('how')]
    if len(few) < 2: return
    v = voices[l['voice']]
    mx.random.seed(1593 + len(l['say']))
    got = {}
    for r in model.batch_generate([k['say'] for k in few], ref_audio=f"{here}/voices/{l['voice']}.flac", ref_text=v['said'], lang_code=l.get('lang', 'english'), verbose=False):
        got.setdefault(r.sequence_idx, []).append(np.array(r.audio))
    for i, k in enumerate(few):
        if i in got: early[k['id']] = np.concatenate(got[i])
for n, l in enumerate(mine):
    want = DESIGN if l.get('how') == 'shout' else BASE
    if held != want:
        model = None; mx.clear_cache()
        model = load_model(want); held = want
    v = voices[l['voice']]
    lang = l.get('lang', 'english')
    words = plain(l['say'])
    best = None
    for go in range(4):
        mx.random.seed(1593 + go * 97 + len(l['say']))
        if held == BASE and not go and l['id'] not in early: together(n)
        if not go and l['id'] in early:
            r = None
        elif held == DESIGN:
            how = v['loud'] + '. Calling out loudly across a crowded street, projecting, quick and lively.'
            r = model.generate_voice_design(text=l['say'], instruct=how, language='English', verbose=False)
        else:
            r = model.generate(text=l['say'], ref_audio=f"{here}/voices/{l['voice']}.flac", ref_text=v['said'], lang_code=lang, verbose=False)
        got = [early.pop(l['id'])] if r is None else [np.array(x.audio) for x in r]
        if not got or sum(map(len, got)) < RATE // 5: continue   # It said nothing.
        a = tidy(np.concatenate(got).astype('float32'))
        long = len(a) / RATE
        fit = 0.55 + len(l['say']) * 0.062
        odd = max(0, long / fit - 1.7) + max(0, 0.42 - long / fit) * 2
        said = hear(a, lang) if lang == 'english' else ''
        bad = (wrong(words, plain(said)) if lang == 'english' else 0) + odd
        if best is None or bad < best[0]: best = (bad, a, said, long)
        # Whisper mishears a word here and there, and spells old ones its own way.
        if bad <= (0.34 if len(words) < 6 else 0.2): break
    if best is None:
        print('nothing said', l['id'], l['say'], flush=True)
        continue
    bad, a, said, long = best
    total += long
    path = f"{out}/{l['id']}.mp3"
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.wav') as w:
        sf.write(w.name, a, RATE)
        subprocess.run(['lame', '--quiet', '-m', 'm', '-b', '40', '--resample', '24', '-q', '2', w.name, path], check=True)
    log.write(json.dumps({'id': l['id'], 'bad': round(bad, 2), 'goes': go + 1, 's': round(long, 2), 'say': l['say'], 'heard': said.strip()}) + '\n'); log.flush()
    if n % 50 == 49: print(f'{n + 1}/{len(mine)}  {total / 60:.1f} min of speech in {(time.time() - t0) / 60:.1f}', flush=True)
print('done', len(mine), round(total / 60, 1), flush=True)
