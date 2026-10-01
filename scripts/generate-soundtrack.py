"""Original Missão COMETA instrumentals. Requires numpy and ffmpeg; no samples.
Run: python scripts/generate-soundtrack.py
All melodies, harmonies and percussion are synthesized here, deterministically.
"""
from pathlib import Path
import subprocess
import tempfile
import wave
import numpy as np

RATE = 44100
OUT = Path(__file__).resolve().parents[1] / 'public' / 'audio'


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def compose(name, bpm, root, progression, seed):
    rng = np.random.default_rng(seed)
    beat = 60 / bpm
    duration = 64 * beat + 1.5  # sixteen bars, then a gentle tail
    song = np.zeros((int(duration * RATE), 2))

    def put(at, signal, gain=1, pan=0):
        start = int(at * RATE)
        count = min(len(signal), len(song) - start)
        if count <= 0:
            return
        song[start:start + count, 0] += signal[:count] * gain * np.sqrt((1 - pan) / 2)
        song[start:start + count, 1] += signal[:count] * gain * np.sqrt((1 + pan) / 2)

    def tone(note, at, length, gain, kind='bell', pan=0):
        t = np.arange(int(length * RATE)) / RATE
        f = hz(note)
        attack = np.minimum(t / .008, 1)
        release = np.minimum((length - t) / .045, 1)
        if kind == 'bass':
            signal = (np.sin(2 * np.pi * f * t) + .16 * np.sin(4 * np.pi * f * t))
            env = attack * release * np.exp(-t * 3)
        elif kind == 'pad':
            signal = sum(np.sin(2 * np.pi * f * d * t) for d in [.998, 1, 1.002]) / 3
            env = np.minimum(t / .07, 1) * np.minimum((length - t) / .15, 1)
        else:
            signal = (np.sin(2 * np.pi * f * t) + .32 * np.sin(4 * np.pi * f * t) * np.exp(-t * 6)
                      + .1 * np.sin(6 * np.pi * f * t) * np.exp(-t * 10))
            env = attack * release * np.exp(-t * (5 if kind == 'bell' else 3))
        put(at, signal * env, gain, pan)
        if kind == 'bell':
            put(at + .75 * beat, signal * env, gain * .13, -pan)

    def drum(at, kind, gain):
        length = .23 if kind in ('kick', 'snare') else .07
        t = np.arange(int(length * RATE)) / RATE
        noise = rng.normal(0, 1, len(t))
        if kind == 'kick':
            signal = np.sin(2 * np.pi * (48 * t + 70 * .026 * (1 - np.exp(-t / .026)))) * np.exp(-t * 23)
        elif kind == 'snare':
            bright = noise - np.roll(noise, 1)
            signal = (.65 * bright + .35 * np.sin(2 * np.pi * 180 * t)) * np.exp(-t * 26)
        else:
            signal = (noise - np.roll(noise, 1)) * np.exp(-t * 80)
        signal *= np.minimum(t / .003, 1)
        put(at, signal, gain, .12 if kind == 'hat' else 0)

    motifs = [
        [(0, 0), (.5, 4), (1, 7), (1.75, 9), (2.5, 7), (3, 4), (3.5, 2)],
        [(0, 7), (.75, 9), (1.25, 12), (2, 9), (2.75, 7), (3.5, 4)],
        [(0, 4), (.5, 7), (1.5, 12), (2.25, 7), (3, 9), (3.5, 7)],
        [(0, 9), (.5, 7), (1.25, 4), (2, 2), (2.75, 4), (3.5, 0)],
    ]
    for bar in range(16):
        chord_root, minor = progression[bar % len(progression)]
        r = root + chord_root
        third = 3 if minor else 4
        for b in range(4):
            at = (bar * 4 + b) * beat
            drum(at, 'kick', .24 if b in (0, 2) else .11)
            if b in (1, 3):
                drum(at, 'snare', .08)
            drum(at, 'hat', .025)
            drum(at + beat / 2, 'hat', .018)
            tone(r - 24 if b in (0, 2) else r - 17, at, beat * .55, .26, 'bass')
            # Upbeat, bouncing off-beat chords.
            for j, interval in enumerate([0, third, 7]):
                tone(r + interval, at + .5 * beat, .32, .065, 'bell', (j - 1) * .4)
        for j, interval in enumerate([0, third, 7]):
            tone(r + interval, bar * 4 * beat, 3.8 * beat, .025, 'pad', (j - 1) * .5)
        motif = motifs[(bar + seed) % len(motifs)]
        for offset, interval in motif:
            if minor and interval == 4:
                interval = 3
            # Keep the recurring melody recognizable, with an octave lift in the second half.
            note = r + 12 + interval + (12 if bar in (10, 14) else 0)
            tone(note, (bar * 4 + offset) * beat, beat * .65, .14, 'bell', -.2 if bar % 2 else .2)
        if bar % 4 == 3:
            for step in range(4):
                drum((bar * 4 + 3 + step * .25) * beat, 'snare', .035 + step * .008)
    song *= np.minimum(np.arange(len(song))[:, None] / (RATE * .08), 1)
    tail = int(RATE * 1.5)
    song[-tail:] *= np.linspace(1, 0, tail)[:, None]
    # Peak headroom, no hard clipping, gentle dynamics.
    song = np.tanh(song * 1.2)
    song *= .78 / max(np.max(np.abs(song)), .01)
    pcm = (song * 32767).astype('<i2')
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        wav_path = Path(tmp) / 'track.wav'
        with wave.open(str(wav_path), 'wb') as wav:
            wav.setnchannels(2)
            wav.setsampwidth(2)
            wav.setframerate(RATE)
            wav.writeframes(pcm.tobytes())
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(wav_path),
                        '-codec:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', str(OUT / f'{name}.mp3')], check=True)
    print(f'{name}: {duration:.1f}s, {bpm} BPM, stereo, peak {np.max(np.abs(song)):.2f}')


if __name__ == '__main__':
    compose('orbita', 118, 60, [(0, False), (9, True), (5, False), (7, False)], 3)
    compose('estrelas', 132, 62, [(0, False), (7, False), (9, True), (5, False)], 7)
    compose('cometa', 126, 65, [(0, False), (5, False), (2, True), (7, False)], 11)
