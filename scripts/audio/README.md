# The voices

`calls.py` made the street calls. See `public/art/calls.txt`. Everything else that is spoken comes from the files below.

| File | What it does |
| --- | --- |
| `lines.mjs` | Collects every line the game can speak, into `lines.json` |
| `cast.mjs` | The voices, and which of them can say a line |
| `script.mjs` | Writes `script.json`, the list to be recorded, and `src/audio/spoken.js`, the list of what has been |
| `speak.py` | Records what is in `script.json` |
| `voices/` | One reading for each voice, which the rest imitate |

## How they were made

The voices are synthetic. Each was described in words and invented by Qwen3-TTS VoiceDesign. No real person’s voice was used. `voices/voices.json` has each description and the words of its reading. Qwen3-TTS Base then spoke every line in imitation of that reading. Shouted lines were spoken by VoiceDesign from a description. The accents are modern British ones. Nobody in 1593 sounded like this.

`speak.py` listens to each recording with a speech recogniser and tries again, up to four times, if the words are wrong. The best is kept, and what was heard is logged beside it. All recordings are brought to one loudness and saved as mono MP3 at 40 kbps.

## Adding or changing lines

1. `node scripts/audio/lines.mjs`
2. `node scripts/audio/script.mjs`
3. `python scripts/audio/speak.py <folder>`. It needs an Apple computer, `mlx-audio`, `faster-whisper`, `soundfile` and `lame`. It downloads about 8 GB of models on first use. It speaks only what is missing from the folder.
4. Copy the MP3s to `public/voices/` and run step 2 again.
5. `node tests/world/ideas.mjs`

A recording is named from the words of its line (`src/audio/voice-key.js`). If a line changes, its old recording is no longer used and the new line is silent until it is recorded.

In the game `src/audio/reading.js` picks the recording that suits the speaker’s sex and age, fetches it when it is first wanted and plays it from where they stand. Pages opened from the disk cannot fetch recordings, so the offline copies have none.
