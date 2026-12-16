"""Run with ../cozycast-ps/.venv/bin/python after building the book."""
import argparse
import html
import json
import re
import subprocess
from pathlib import Path

import numpy as np
from supertonic import TTS
from narration_uk import spoken

root = Path(__file__).resolve().parents[1]
book = root / 'books/perekhid'
out = book / 'audio'
out.mkdir(exist_ok=True)
parser = argparse.ArgumentParser(description='Generate Ukrainian narration for Perekhid.')
parser.add_argument('pages', nargs='*', type=int, help='Only regenerate these page numbers')
parser.add_argument('--missing', action='store_true', help='Fill gaps in page order, rebuilding after each chapter')
args = parser.parse_args()
groups = json.loads((book / 'book.json').read_text())['toc']
pages = [item for group in groups for item in group['articles']]
if args.missing:
    if args.pages:
        parser.error('Use --missing or page numbers separately')
    args.pages = [p['page'] for p in pages if not (out / f"{p['page']:03}.mp3").exists()]
    if not args.pages:
        print('Усі сторінки вже озвучені')
        raise SystemExit()
elif not args.pages:
    args.pages = [item['page'] for item in groups[0]['articles']]
if set(args.pages) - {item['page'] for item in pages}:
    parser.error('Choose pages from the published book')
tts = TTS(model='supertonic-3', model_dir=root.parent / 'cozycast-ps/models/supertonic-3',
          auto_download=False, intra_op_num_threads=3, inter_op_num_threads=1)
voice = tts.get_voice_style('F5')
for item in pages:
    if item['page'] not in args.pages:
        continue
    number = f"{item['page']:03}"
    source = (book / 'pages' / f'{number}.html').read_text()
    article = source.split('<article ', 1)[1].split('</article>', 1)[0]
    parts = []
    for tag, body in re.findall(r'<(h[1-6]|p|tr|li)\b[^>]*>(.*?)</\1>', article, re.S):
        body = re.sub(r'</t[hd]>\s*<t[hd][^>]*>', '. ', body)
        text = html.unescape(re.sub('<[^>]+>', '', body)).strip()
        text = spoken(text)
        if text[-1] not in '?!….':
            text += '.'
        samples, _ = tts.synthesize(text, voice_style=voice, lang='uk', speed=1.0, total_steps=8)
        parts.extend([samples.flatten(), np.zeros(int(tts.sample_rate * (1.5 if tag.startswith('h') else .7)))])
    pcm = np.concatenate(parts).astype('<f4')
    temp = out / f'.{number}.tmp.mp3'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(tts.sample_rate),
                    '-ac', '1', '-i', '-', '-af', 'loudnorm=I=-18:TP=-2:LRA=9', '-ar', str(tts.sample_rate),
                    '-b:a', '96k', str(temp)], input=pcm.tobytes(), check=True)
    temp.replace(out / f'{number}.mp3')
    if args.missing:
        subprocess.run(['ffmpeg', '-v', 'error', '-xerror', '-i', str(out / f'{number}.mp3'),
                        '-f', 'null', '-'], check=True)
        if item['page'] == args.pages[-1] or any(item == g['articles'][-1] for g in groups):
            subprocess.run(['node', 'scripts/build-perekhid.js'], cwd=root, check=True)
    print(number, round(len(pcm)/tts.sample_rate), flush=True)
