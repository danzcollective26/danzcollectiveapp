#!/usr/bin/env python3
"""Transcribe audio or video locally with Whisper (faster-whisper). Nothing leaves the machine.

Usage: python3 scripts/transcribir.py archivo.mp3 [archivo2.m4a ...] [--modelo small|medium] [--srt]
Writes <archivo>.txt (and .srt with --srt) next to each input. Requires ffmpeg.
"""
import subprocess, sys
import numpy as np
from faster_whisper import WhisperModel

args = [a for a in sys.argv[1:] if not a.startswith('--')]
model_name = next((sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == '--modelo' and i + 1 < len(sys.argv)), 'small')
args = [a for a in args if a != model_name] if '--modelo' in sys.argv else args
want_srt = '--srt' in sys.argv

def load(path):
    # Decode with the ffmpeg CLI: avoids PyAV version mismatches.
    raw = subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32)

def stamp(t):
    h, rest = divmod(t, 3600); m, s = divmod(rest, 60)
    return f'{int(h):02d}:{int(m):02d}:{int(s):02d},{int((s % 1) * 1000):03d}'

model = WhisperModel(model_name, device='cpu', compute_type='int8')
for path in args:
    segments, info = model.transcribe(load(path), language=None, vad_filter=True)
    segments = list(segments)
    base = path.rsplit('.', 1)[0]
    with open(base + '.txt', 'w') as out: out.write(' '.join(s.text.strip() for s in segments) + '\n')
    if want_srt:
        with open(base + '.srt', 'w') as out:
            for i, s in enumerate(segments, 1): out.write(f'{i}\n{stamp(s.start)} --> {stamp(s.end)}\n{s.text.strip()}\n\n')
    print(f'✓ {path} ({info.language}, {info.duration:.0f} s) → {base}.txt' + (' y .srt' if want_srt else ''))
