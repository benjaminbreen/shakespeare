"""Build the mono street voice track. See public/art/calls.txt for the model and dependencies."""
import json
from pathlib import Path
import subprocess
import sys
from hashlib import sha1

import numpy as np
from scipy.signal import butter, sosfilt
from kokoro_onnx import Kokoro

# Assign named parts their own voices. The key is always the caption in the game.
parts = {
    'bm_fable': [
        'A song! A song of a king in pawn!',
        '…his shirt shall pay the reckoning!',
        'A new song! The king that pawned his breeches!',
        'A pennyworth of sorrow, with a merry end!',
        'I sing for pennies, sir. I never took your purse!',
        'Oars! Oars! Westward ho!',
        'Oars! Oars!', 'Westward ho!', 'Eastward ho!', 'Sculler!',
        'Eastward ho! Sculls, sculls!',
        'Oars, sir? Over the water?',
        'There he goes!',
        'Good Gascon wine, sir, step within.',
        'New fish, new fresh fish!',
        'Fresh herrings, fresh!',
        'Good whiting, good plaice!',
        'A new ballad of a monstrous fish!',
    ],
    'bf_emma': [
        'His cloak bought bread, his crown bought ale…',
        'Have a care for your purses, good people!',
        'Buy the song and carry home the tune!',
        'A ballad, a ballad! Lend us an ear!',
        'Whistle for Patch. That nose will find the leather.',
        'Bread warm from the oven!',
        'A loaf for the master! Two for his man!',
        'Hot bread!',
        'New loaves!',
        'What will you buy, mistress?',
        'Hot pies, hot!',
        'Hot mutton pies, hot!',
        'Milk, maids, milk!',
        'Buy my new milk!',
        'My purse! Stop thief!',
    ],
    'bm_george': [
        'My purse! Stop him! The red purse with the gold tassel!',
        'A red purse! Gold tassel! Did no one see?',
        'Here, Will! By the singers!',
        'A ring, sir, for your sweetheart?',
        'Plate new wrought! What do you lack?',
        'What lack you? Silver to grace your table!',
        'Step into the light and see the work!',
        'Oars! Oars! Who goes over?',
        'A boat, master? Over the water?',
        'Fine silks, fine taffetas! What do you lack?',
        'Good satin, sir, the best in London.',
        'Hang out your lights! A lantern and a whole candle!',
        'Look to your fire and your locks!',
        'Stop thief!',
        'Good ale, good beer! Step in, masters!',
        'Anon, anon, sir!',
    ],
    'bf_alice': [
        'Pippins! Try one before you take the lot!',
        'Fine pippins! Herbs for the pot!',
        'Pippins, fine pippins!',
        'Ripe costards! Who buys my costards?',
        'Sweet apples! Come taste the little ones!',
        'Apples by the cart!',
        'New books! Come look within the leaves!',
        'Who’ll read of Venus and her huntsman?',
        'New books, new ballads, new almanacs!',
        'What lack you, sir? A sermon or a merry tale?',
        'Good linen for a shift!',
        'Fine cloth for cuffs and bands!',
        'After him!',
        'Fine oysters! New oysters!',
        'Fresh herring!', 'Plaice! Fresh plaice!', 'Eels, live eels!',
        'Oysters by the hundred!',
    ],
    'bm_daniel': [
        'Remember the poor prisoners of Ludgate!',
        'Some bread for the poor debtors, for God’s sake!',
        'Good your worship, a penny for the poor!',
        'Of your charity, masters, remember the poor!',
        'What do you lack?',
        'What do you lack, sir? What is it you lack?',
        'Come near, come near, and see.',
        'What do you lack? Good beef, good mutton!',
        'Buy, buy! A fat loin of veal!',
        'Past nine of the clock, and a cold night.',
        'Look well to your fire and your candle!',
        'Thief! Cutpurse! Stop him!',
        'Sculler, sir? Sculler!',
        'Nails, locks and hinges! What do you lack?',
        'Good iron, sir, good Spanish iron!',
    ],
    'bf_lily': [
        'My father has a new air. I shall whistle it once, and you must swear you never heard it.',
        'Silk for a sleeve! Velvet for a gown!',
        'What lack you, mistress?',
        'Thread! Fine thread! Who lacks a little linen?',
        'Have a look at the blue! Hold it to the sun!',
        'Who’ll buy a pippin?',
        'Apples by the basket! Apples by the handful!',
        'Oysters, oysters, fresh this morning!',
        'New Wallfleet oysters!',
        'Small coal, small coal!',
        'Ink, good ink!',
        'My purse! Where is my purse? I’ve been robbed!',
    ],
}
# A few nonverbal sounds in the galleries. They never replace dialogue.
extras = [('bm_fable', 'Ah!'), ('bf_emma', 'Ah!'), ('bm_george', 'Hmm!'),
          ('bf_lily', 'Oh!'), ('bm_daniel', 'Shhh!'), ('bf_alice', 'Hmm?')]
# Pitch and lengthen the three lines of the ballad. The times are vowel
# onsets in the trimmed English takes. Use Praat's overlap-add resynthesis.
def sing(x, line):
    import parselmouth as pm
    from parselmouth.praat import call
    settings = {
        "A song! A song of a king in pawn!": (.316, [.02,.22,.611,.83,1.048,1.12,1.28,1.425,1.68,1.81], [50,55,57,60,59,55,57,55,52,50]),
        "His cloak bought bread, his crown bought ale…": (.316, [.06,.32,.606,.813,.96,1.26,1.48,1.8,2.013,2.211], [50,52,55,57,59,60,62,60,57,55]),
        "…his shirt shall pay the reckoning!": (.316, [.058,.32,.688,.884,1.106,1.23,1.387,1.474,1.61], [55,57,60,57,55,52,50,48,50])
    }
    if line not in settings:
        return x
    beat, starts, notes = settings[line]
    snd = pm.Sound(x, sampling_frequency=rate)
    m = call(snd, "To Manipulation", .005, 67, 420)
    pitch = call(m, "Extract pitch tier")
    duration = call(m, "Extract duration tier")
    call(pitch,"Remove points between",0,snd.duration)
    for i, note in enumerate(notes):
        t = starts[i]
        end = starts[i+1] if i+1 < len(notes) else snd.duration
        freq = 440*2**((note-69)/12)
        for fraction, factor in [(0,.979),(.25,1),(.56,1.005),(.89,.997)]:
            call(pitch, "Add point", t+fraction*(end-t), freq*factor)
        factor = min(2.15, max(.84, beat / (end-t)))
        for at in (t+.001,end-.001):
            call(duration, "Add point", at, factor)
    call([m, pitch], "Replace pitch tier")
    call([m, duration], "Replace duration tier")
    y = call(m, "Get resynthesis (overlap-add)").values[0]
    return y * .9

folder = Path(sys.argv[1])
sampler = None
rate = 24000
index = {}
data = [np.zeros(3600)]
for actor, lines in parts.items():
    for label in lines + ['@'+str(i) for i, (a, _) in enumerate(extras) if a == actor]:
        text = extras[int(label[1:])][1] if label.startswith('@') else label.replace('…', '').replace('’', "'")
        speed = .94 if label.startswith(('A song!', 'His cloak', '…his shirt')) else 1.04
        cache = folder / (sha1(f'{text}/{actor}/{speed}'.encode()).hexdigest()+'.npy')
        if not cache.exists():
            if sampler is None:
                sampler = Kokoro(str(folder/'kokoro-v1.0.onnx'), str(folder/'voices-v1.0.bin'))
            x, hz = sampler.create(text, voice=actor, speed=speed, lang='en-gb')
            assert hz == rate
            np.save(cache, x)
        x, hz = np.load(cache), rate
        x = sosfilt(butter(2, 85, 'highpass', fs=hz, output='sos'), x)
        voiced = np.where(np.abs(x) > .008)[0]
        x = x[max(0,voiced[0]-600):voiced[-1]+1440]
        x = np.tanh(x * .131 / np.sqrt(np.mean(x**2))) * .86
        x[:110] *= np.linspace(0, 1, 110)
        x[-500:] *= np.linspace(1, 0, 500)
        x = sing(x, label)
        index[label] = [round(sum(map(len,data))/hz,4), round(len(x)/hz,4)]
        data.extend([x, np.zeros(2400)])
root = Path(__file__).resolve().parents[2]
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(rate),'-ac','1','-i','pipe:0',
                '-b:a','64k',str(root/'public/art/calls.mp3')],input=np.concatenate(data).astype('<f4').tobytes(),check=True)
(root/'src/audio/calls.js').write_text('// Generated by scripts/audio/calls.py. Offset and duration in seconds.\nexport const calls = ' +
                                      json.dumps(index, ensure_ascii=False).replace('], ', '],\n  ').replace('{','{\n  ').replace('}', '\n}')+'\n')
