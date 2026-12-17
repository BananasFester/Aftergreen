#!/usr/bin/env python3
"""Compose and mix the six Aftergreen pieces. Real instrument samples (GeneralUser GS via FluidSynth).
The valley has one theme ("come home"): minor on the dry road, gentle at first green, full when the valley is home.
Run: python3 tools/audio/compose.py assets/music [track ...]"""
import os
import pathlib
import random
import subprocess
import sys
import tempfile
import warnings

import mido
import numpy as np
import pyloudnorm
from scipy import signal
from scipy.io import wavfile

warnings.filterwarnings("ignore", category=wavfile.WavFileWarning)
VENDOR = pathlib.Path(__file__).resolve().parents[2] / "vendor"
SF2 = os.environ.get("SF2") or str(VENDOR / "GeneralUser-GS" / "GeneralUser-GS.sf2")
SR = 44100
TPB = 480

PC = {"C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3, "E": 4, "F": 5, "F#": 6, "Gb": 6,
      "G": 7, "G#": 8, "Ab": 8, "A": 9, "A#": 10, "Bb": 10, "B": 11}


def note(n):
    name, octave = n[:-1], int(n[-1])
    return 12 * (octave + 1) + PC[name]


CHORDS = {"": (0, 4, 7), "m": (0, 3, 7), "7": (0, 4, 7, 10), "m7": (0, 3, 7, 10)}


def chord(sym):
    root = sym[:2] if len(sym) > 1 and sym[1] in "#b" else sym[:1]
    q = sym[len(root):]
    r = PC[root]
    return r, [(r + i) % 12 for i in CHORDS[q]]


def voicing(sym, low, n=3):
    """n chord tones ascending from the lowest one at or above low."""
    _, pcs = chord(sym)
    out, p = [], low
    while len(out) < n:
        if p % 12 in pcs:
            out.append(p)
        p += 1
    return out


def root_at(sym, low):
    r, _ = chord(sym)
    p = low
    while p % 12 != r:
        p += 1
    return p


# name: bank, program, pan(-1..1), reverb send
INST = {
    "guitar": (0, 24, -0.25, 0.28), "harp": (0, 46, 0.3, 0.42), "flute": (0, 73, 0.05, 0.4),
    "recorder": (0, 74, 0.12, 0.38), "cello": (0, 42, -0.15, 0.36), "bass": (0, 43, 0.0, 0.18),
    "strings": (0, 49, 0.0, 0.5), "pizz": (0, 45, 0.2, 0.3), "celeste": (0, 8, 0.2, 0.5),
    "harmonica": (0, 22, 0.05, 0.4), "oboe": (0, 68, 0.1, 0.38), "clarinet": (0, 71, -0.1, 0.38),
    "bassoon": (0, 70, -0.2, 0.3), "fiddle": (0, 110, -0.1, 0.3), "whistle": (24, 75, 0.2, 0.36),
    "mandolin": (16, 25, 0.35, 0.3), "vibes": (0, 11, 0.15, 0.5), "timp": (0, 47, 0.0, 0.45),
    "drums": (0, 0, 0.0, 0.2),
}


class Song:
    def __init__(self, bpm, bar, strong, seed=1):
        self.bpm, self.bar, self.strong = bpm, bar, strong
        self.chart = []
        self.stems = {}  # (inst, role) -> {level, notes, arcs}
        self.tempo = []  # (beat, bpm)
        self.rng = random.Random(seed)

    def chords(self, text):
        for tok in text.split():
            self.chart.append(tok.split("|"))

    def chord_at(self, beat):
        b = int(beat // self.bar)
        ch = self.chart[min(b, len(self.chart) - 1)]
        return ch[int((beat % self.bar) / self.bar * len(ch))]

    def stem(self, inst, role, level):
        key = (inst, role)
        if key not in self.stems:
            self.stems[key] = {"level": level, "notes": [], "arcs": []}
        return self.stems[key]

    def put(self, st, beat, dur, pitch, vel, human=True):
        if human:
            beat = max(0.0, beat + self.rng.uniform(-0.012, 0.012) * self.bpm / 60)
            vel = max(1, min(127, int(vel + self.rng.randint(-5, 5))))
        st["notes"].append((beat, max(0.05, dur), pitch, vel))

    def melody(self, inst, role, level, at_bar, text, shift=0, vel=88, legato=0.97, arc=True, check=True, grace=False):
        st = self.stem(inst, role, level)
        bars = [b.split() for b in text.strip().strip("|").split("|")]
        for i, toks in enumerate(bars):
            beat = (at_bar + i) * self.bar
            total = 0.0
            for tok in toks:
                n, d = tok.split(":")
                d = float(d)
                if n != "r":
                    p = note(n) + shift
                    pos = total
                    accent = 6 if pos in self.strong else 0
                    if check and pos in self.strong and d >= 1.5:
                        sym = self.chord_at(beat + total)
                        if p % 12 not in chord(sym)[1]:
                            print("  chord check: bar %d %s %s over %s" % (at_bar + i + 1, inst, n, sym))
                    if grace and d >= 2 and self.rng.random() < 0.6:
                        self.put(st, beat + total, 0.18, p + 2, vel - 14)
                        self.put(st, beat + total + 0.18, d * legato - 0.18, p, vel + accent)
                    else:
                        self.put(st, beat + total, d * legato, p, vel + accent)
                total += d
            assert abs(total - self.bar) < 1e-6, "bar %d of %s is %s beats: %s" % (i + 1, inst, total, toks)
        if arc:
            for k in range(0, len(bars), 4):
                st["arcs"].append(((at_bar + k) * self.bar, min(4, len(bars) - k) * self.bar))

    def each_bar(self, a, b):
        for i in range(a, b):
            yield i, i * self.bar, self.chart[i]

    def arp(self, inst, role, level, a, b, low, pattern, vel=62, ring=1.8):
        """pattern: list of (beat offset, chord tone index)."""
        st = self.stem(inst, role, level)
        for _, beat, ch in self.each_bar(a, b):
            for off, k in pattern:
                sym = self.chord_at(beat + off)
                tones = voicing(sym, low, 6)
                self.put(st, beat + off, ring, tones[k], vel + (8 if off == 0 else 0))

    def bass(self, inst, role, level, a, b, low, pattern, vel=70):
        """pattern: list of (beat offset, 'r' root or '5' fifth, duration)."""
        st = self.stem(inst, role, level)
        for _, beat, ch in self.each_bar(a, b):
            for off, what, dur in pattern:
                sym = self.chord_at(beat + off)
                p = root_at(sym, low)
                if what == "5":
                    p += 7
                self.put(st, beat + off, dur, p, vel + (6 if off == 0 else 0))

    def pad(self, inst, role, level, a, b, low, vel=56, n=3):
        """sustained chords; repeated pitches are tied across bars."""
        st = self.stem(inst, role, level)
        spans = []
        for _, beat, ch in self.each_bar(a, b):
            w = self.bar / len(ch)
            for j, sym in enumerate(ch):
                spans.append((beat + j * w, w, voicing(sym, low, n)))
        held = {}
        for beat, w, tones in spans:
            for p in list(held):
                if p not in tones:
                    s, e = held.pop(p)
                    self.put(st, s, e - s, p, vel, False)
            for p in tones:
                held[p] = (held[p][0] if p in held else beat, beat + w)
        for p, (s, e) in held.items():
            self.put(st, s, e - s, p, vel, False)
        for k in range(a, b, 4):
            st["arcs"].append((k * self.bar, min(4, b - k) * self.bar))

    def strum(self, inst, role, level, a, b, low, pattern, vel=60):
        """pattern: list of (beat offset, down?, duration, velocity delta)."""
        st = self.stem(inst, role, level)
        for _, beat, ch in self.each_bar(a, b):
            for off, down, dur, dv in pattern:
                tones = voicing(self.chord_at(beat + off), low, 4)
                if not down:
                    tones = tones[::-1][:3]
                for j, p in enumerate(tones):
                    self.put(st, beat + off + j * 0.045, dur, p, vel + dv - j * 2)

    def perc(self, role, level, a, b, pattern, vel=56):
        """pattern: list of (beat offset, drum key, velocity delta)."""
        st = self.stem("drums", role, level)
        for _, beat, _c in self.each_bar(a, b):
            for off, key, dv in pattern:
                self.put(st, beat + off, 0.25, key, vel + dv)

    def hit(self, inst, role, level, bar_i, beat_off, pitch, dur, vel):
        self.put(self.stem(inst, role, level), bar_i * self.bar + beat_off, dur, pitch, vel)

    def gliss(self, inst, role, level, beat, low, sym, count, step=0.11, vel=52):
        st = self.stem(inst, role, level)
        for j, p in enumerate(voicing(sym, low, count)):
            self.put(st, beat + j * step, 3.0, p, vel + j * 2, False)

    def slow(self, from_bar, bars, end_factor=0.78):
        steps = 8
        for i in range(steps):
            f = 1 - (1 - end_factor) * (i + 1) / steps
            self.tempo.append(((from_bar + bars * i / steps) * self.bar, self.bpm * f))

    # ---------- render ----------
    def midi_for(self, inst, st, path):
        bank, prog, pan, _ = INST[inst]
        ch = 9 if inst == "drums" else 0
        ev = []
        if ch == 0:
            ev.append((0, 0, mido.Message("control_change", channel=ch, control=0, value=bank)))
        ev.append((0, 1, mido.Message("program_change", channel=ch, program=prog)))
        ev.append((0, 2, mido.Message("control_change", channel=ch, control=10, value=int(64 + pan * 48))))
        last = 0
        for beat, dur, pitch, vel in st["notes"]:
            a, b = int(beat * TPB), int((beat + dur) * TPB)
            ev.append((a, 4, mido.Message("note_on", channel=ch, note=pitch, velocity=vel)))
            ev.append((b, 3, mido.Message("note_off", channel=ch, note=pitch, velocity=0)))
            last = max(last, b)
        for start, length in st["arcs"]:
            for i in range(9):
                x = i / 8
                v = int(84 + 34 * np.sin(np.pi * (0.1 + x * 0.8)) ** 2)
                ev.append((int((start + length * x * 0.98) * TPB), 2, mido.Message("control_change", channel=ch, control=11, value=min(127, v))))
        ev.append((last + 8 * TPB, 5, mido.Message("control_change", channel=ch, control=64, value=0)))
        tempo = [(0, self.bpm)] + self.tempo
        for beat, bpm in tempo:
            ev.append((int(beat * TPB), -1, mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(bpm))))
        ev.sort(key=lambda e: (e[0], e[1]))
        mf = mido.MidiFile(ticks_per_beat=TPB)
        tr = mido.MidiTrack()
        mf.tracks.append(tr)
        now = 0
        for t, _, msg in ev:
            tr.append(msg.copy(time=max(0, t - now)))
            now = max(now, t)
        mf.save(path)


def render_stem(song, inst, st, tmp, tag):
    mid, wav = os.path.join(tmp, tag + ".mid"), os.path.join(tmp, tag + ".wav")
    song.midi_for(inst, st, mid)
    subprocess.run(["fluidsynth", "-ni", "-q", "-R", "0", "-C", "0", "-g", "0.45", "-r", str(SR), "-O", "float",
                    "-T", "wav", "-o", "synth.polyphony=512", "-F", wav, SF2, mid], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    sr, data = wavfile.read(wav)
    assert sr == SR
    return data.astype(np.float32)


def impulse(rt, seed=5):
    rng = np.random.default_rng(seed)
    n = int(SR * rt)
    t = np.arange(n) / SR
    ir = np.zeros((n, 2), np.float32)
    lo_b, lo_a = signal.butter(2, 2200 / (SR / 2))
    hi_b, hi_a = signal.butter(2, 2200 / (SR / 2), "high")
    for c in range(2):
        noise = rng.standard_normal(n)
        low = signal.lfilter(lo_b, lo_a, noise) * np.exp(-6.9 * t / rt)
        high = signal.lfilter(hi_b, hi_a, noise) * np.exp(-6.9 * t / (rt * 0.5))
        tail = (low + high * 0.6) * np.minimum(1, t / 0.012)
        for _ in range(9):
            k = int(SR * rng.uniform(0.006, 0.06))
            tail[k] += rng.uniform(-4, 4) * np.exp(-k / SR * 30)
        ir[:, c] = tail
    pre = int(SR * 0.018)
    ir = np.concatenate([np.zeros((pre, 2), np.float32), ir])
    return ir / np.sqrt((ir ** 2).sum(axis=0, keepdims=True))


def loud(x, block=0.4):
    meter = pyloudnorm.Meter(SR, block_size=block)
    return meter.integrated_loudness(x)


def limit(x, ceiling_db=-1.5):
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    ceil = 10 ** (ceiling_db / 20)
    peak = maximum_filter1d(np.abs(x).max(axis=1), int(SR * 0.006))
    gain = np.minimum(1.0, ceil / np.maximum(peak, 1e-9))
    gain = -maximum_filter1d(-gain, int(SR * 0.004))
    gain = uniform_filter1d(gain, int(SR * 0.004))
    return np.clip(x * gain[:, None], -ceil, ceil)


def master(song, outpath, target=-18.0, wet=0.28, rt=2.2):
    stems, sends = [], []
    with tempfile.TemporaryDirectory() as tmp:
        for i, ((inst, role), st) in enumerate(song.stems.items()):
            if not st["notes"]:
                continue
            a = render_stem(song, inst, st, tmp, "s%d" % i)
            active = a[np.abs(a).max(axis=1) > 1e-4]
            if not len(active):
                print("  silent stem", inst, role)
                continue
            lv = loud(a, 0.1 if inst in ("drums", "pizz", "timp") else 0.4)
            gain = 10 ** ((-20 + st["level"] - lv) / 20)
            stems.append(a * gain)
            sends.append(a * gain * INST[inst][3])
    n = max(len(s) for s in stems)
    dry = np.zeros((n, 2), np.float32)
    send = np.zeros((n, 2), np.float32)
    for s, v in zip(stems, sends):
        dry[:len(s)] += s
        send[:len(v)] += v
    ir = impulse(rt)
    tail = np.stack([signal.fftconvolve(send[:, c], ir[:, c]) for c in range(2)], axis=1).astype(np.float32)
    mix = np.zeros((len(tail), 2), np.float32)
    mix[:n] += dry
    mix += tail * wet * 3.2
    b, a = signal.butter(2, 32 / (SR / 2), "high")
    mix = signal.lfilter(b, a, mix, axis=0)
    mix *= 10 ** ((target - loud(mix)) / 20)
    # gentle bus compression
    env = np.sqrt(signal.lfilter([0.0006], [1, -0.9994], (mix.mean(axis=1)) ** 2) + 1e-12)
    over = np.maximum(0, 20 * np.log10(env) - (target + 2))
    mix *= (10 ** (-over * 0.35 / 20))[:, None]
    mix *= 10 ** ((target - loud(mix)) / 20)
    mix = limit(mix)
    loudest = np.where(np.abs(mix).max(axis=1) > 10 ** (-55 / 20))[0]
    end = min(len(mix), loudest[-1] + int(SR * 0.4))
    mix = mix[:end]
    fade = min(len(mix), int(SR * 2.0))
    mix[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
    wav = outpath + ".wav"
    wavfile.write(wav, SR, (mix * 32767).astype(np.int16))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-c:a", "libmp3lame", "-q:a", "5", outpath], check=True)
    os.remove(wav)
    step = SR * 6
    curve = [round(20 * np.log10(np.sqrt((mix[i:i + step] ** 2).mean()) + 1e-9)) for i in range(0, len(mix), step)]
    print("  %.1f s, %.1f LUFS, peak %.1f dB, %d KB" % (len(mix) / SR, loud(mix), 20 * np.log10(np.abs(mix).max()), os.path.getsize(outpath) // 1024))
    print("  level every 6 s:", curve)


# =====================================================================
# the valley theme, "come home"
THEME_D = ("A4:1 D5:1.5 E5:.5 F#5:1 | E5:2 D5:1 B4:1 | A4:1 D5:1.5 E5:.5 F#5:1 | A5:3 r:1 |"
           "B5:1.5 A5:.5 F#5:1 D5:1 | E5:1.5 F#5:.5 E5:1 B4:1 | D5:1 F#5:1 E5:1 C#5:1 | D5:4")
THEME_D_CH = "D Em7 D A Bm Em D|A D"
ANSWER_D = ("B4:1 D5:1 G5:1.5 F#5:.5 | F#5:2 D5:1 A4:1 | G4:1 B4:1 E5:1.5 D5:.5 | C#5:3 r:1 |"
            "D5:1 F#5:1 B5:1.5 A5:.5 | G5:2 E5:1 D5:1 | E5:1.5 F#5:.5 E5:1 C#5:1 | D5:4")
ANSWER_D_CH = "G D Em A Bm G A7 D"


def title():
    s = Song(76, 4, (0, 2), seed=11)
    s.chords("D Bm G A " + THEME_D_CH + " " + ANSWER_D_CH + " " + THEME_D_CH + " D Bm G D")
    pick = [(0, 0), (.5, 2), (1, 3), (1.5, 4), (2, 5), (2.5, 4), (3, 3), (3.5, 2)]
    s.arp("guitar", "arp", -7, 0, 32, note("D3"), pick, vel=56)
    for bar, p in ((1, "F#5"), (2, "D5"), (3, "E5")):
        s.hit("celeste", "glint", -13, bar, 2, note(p), 2, 48)
    s.melody("cello", "lead", 0, 4, THEME_D, shift=-12, vel=84)
    s.pad("strings", "pad", -15, 8, 12, note("A3"), vel=44)
    s.melody("flute", "lead", -1, 12, ANSWER_D, vel=82)
    s.pad("strings", "pad", -13, 12, 28, note("A3"), vel=50)
    s.bass("bass", "root", -9, 12, 28, note("D2"), [(0, "r", 2), (2, "5", 2)], vel=58)
    s.melody("flute", "lead", -1, 20, THEME_D, vel=90)
    s.melody("celeste", "double", -11, 20, THEME_D, shift=0, vel=50, arc=False, check=False)
    s.pad("cello", "counter", -9, 20, 28, note("D3"), vel=52, n=1)
    s.gliss("harp", "roll", -9, 20 * 4 - 0.6, note("A3"), "A", 8)
    s.bass("bass", "root", -9, 28, 31, note("D2"), [(0, "r", 4)], vel=50)
    s.gliss("harp", "roll", -7, 31 * 4, note("D3"), "D", 10, step=0.16)
    s.hit("celeste", "glint", -11, 31, 2, note("A5"), 3, 52)
    s.slow(28, 4)
    return s, dict(target=-18.5, wet=0.34, rt=2.8)


DUST_A = ("A4:1 D5:1.5 E5:.5 F5:1 | E5:2 D5:1 C5:1 | A4:1 D5:1.5 E5:.5 F5:1 | E5:3 r:1 |"
          "D5:1.5 E5:.5 D5:1 B4:1 | A4:1 D5:1 F5:1.5 E5:.5 | E5:1.5 D5:.5 C5:1 A4:1 | D5:4")
DUST_A_CH = "Dm C Dm Am G Dm C|Am Dm"
DUST_B = ("F5:2 C5:1 A4:1 | D5:2 B4:2 | F5:1 E5:1 D5:1 A4:1 | C5:3 r:1 |"
          "D5:1.5 C5:.5 A#4:1 D5:1 | C5:2 A4:2 | B4:1 D5:1 G5:1 E5:1 | D5:4")
DUST_B_CH = "F G Dm Am Bb F G Dm"


def dust():
    s = Song(84, 4, (0, 2), seed=23)
    s.chords("Dm G Dm C " + DUST_A_CH + " " + DUST_B_CH + " Dm G Dm C " + DUST_A_CH + " Dm G Dm Dm")
    pick = [(0, 0), (1, 3), (1.5, 2), (2, 1), (2.5, 4), (3, 3), (3.5, 2)]
    s.arp("guitar", "arp", -5, 0, 36, note("D3"), pick, vel=62, ring=1.4)
    s.perc("shaker", -19, 2, 34, [(i * .5, 70, 8 if i % 2 else -6) for i in range(8)], vel=46)
    s.melody("harmonica", "lead", 0, 4, DUST_A, vel=80, legato=1.0)
    s.bass("bass", "root", -8, 4, 36, note("D2"), [(0, "r", 1.6), (2.5, "5", 1.2)], vel=60)
    s.melody("oboe", "lead", -1, 12, DUST_B, vel=78)
    s.pad("strings", "pad", -15, 12, 20, note("A3"), vel=44)
    s.perc("frame", -15, 12, 34, [(0, 64, 4), (1.5, 62, -10), (2, 64, -4), (3.5, 62, -12)], vel=48)
    s.arp("mandolin", "answer", -11, 20, 24, note("D4"), [(1.5, 2), (2, 3), (3.5, 1)], vel=54, ring=.6)
    s.melody("harmonica", "lead", 0, 24, DUST_A, vel=88, legato=1.0)
    s.pad("cello", "counter", -10, 24, 32, note("D3"), vel=50, n=1)
    s.arp("mandolin", "answer", -11, 24, 32, note("D4"), [(2, 2), (2.25, 2), (2.5, 2), (3, 3)], vel=46, ring=.4)
    s.slow(32, 4)
    s.gliss("guitar", "final", -6, 35 * 4, note("D3"), "Dm", 6, step=0.12)
    return s, dict(target=-18.0, wet=0.26, rt=2.2)


GREEN_A = ("D5:1 G5:1.5 A5:.5 B5:1 | A5:2 G5:1 E5:1 | D5:1 G5:1.5 A5:.5 B5:1 | D6:3 r:1 |"
           "E6:1.5 D6:.5 B5:1 G5:1 | A5:1.5 B5:.5 A5:1 E5:1 | G5:1 B5:1 A5:1 F#5:1 | G5:4")
GREEN_A_CH = "G Am7 G D Em Am G|D G"
GREEN_B = ("E5:1 G5:1 C6:1.5 B5:.5 | B5:2 G5:1 D5:1 | C5:1 E5:1 A5:1.5 G5:.5 | F#5:3 r:1 |"
           "G5:1 B5:1 E6:1.5 D6:.5 | C6:2 G5:1 E5:1 | F#5:1.5 G5:.5 A5:1 F#5:1 | G5:4")
GREEN_B_CH = "C G Am D Em C D7 G"


def green():
    s = Song(92, 4, (0, 2), seed=37)
    s.chords("G Em C D " + GREEN_A_CH + " " + GREEN_B_CH + " " + GREEN_A_CH + " " + GREEN_B_CH + " C D G G")
    roll = [(0, 0), (.5, 1), (1, 2), (1.5, 3), (2, 4), (2.5, 3), (3, 2), (3.5, 1)]
    s.arp("harp", "arp", -7, 0, 40, note("G3"), roll, vel=54, ring=1.2)
    s.melody("flute", "lead", 0, 4, GREEN_A, vel=82)
    s.bass("pizz", "bass", -8, 4, 40, note("G2"), [(0, "r", .8), (2, "5", .8)], vel=72)
    s.melody("recorder", "lead", -1, 12, GREEN_B, vel=80)
    s.pad("strings", "pad", -15, 12, 20, note("B3"), vel=44)
    s.melody("flute", "lead", 0, 20, GREEN_A, vel=88)
    s.pad("clarinet", "counter", -9, 20, 28, note("G3"), vel=54, n=1)
    s.perc("soft", -18, 20, 36, [(0, 64, 0), (1, 54, -10), (2, 62, -4), (3, 54, -10)], vel=46)
    s.melody("oboe", "lead", -1, 28, GREEN_B, vel=82)
    s.melody("flute", "under", -9, 28, GREEN_B, shift=-12, vel=60, check=False)
    s.pad("strings", "pad", -13, 28, 36, note("B3"), vel=50)
    s.gliss("harp", "final", -6, 39 * 4, note("G3"), "G", 10, step=0.14)
    s.hit("celeste", "glint", -10, 39, 2, note("D6"), 3, 54)
    s.slow(36, 4)
    return s, dict(target=-18.0, wet=0.28, rt=2.2)


HOME_A = ("A4:1 D5:2 E5:1 F#5:2 | E5:2 F#5:1 D5:2 B4:1 | A4:1 D5:2 E5:1 F#5:2 | A5:5 r:1 |"
          "B5:2 A5:1 F#5:2 D5:1 | E5:2 F#5:1 E5:2 B4:1 | D5:2 F#5:1 E5:2 C#5:1 | D5:5 r:1")
HOME_A_CH = "D Em7 D A Bm Em D|A D"
HOME_B = ("G5:1 B5:1 G5:1 D5:2 G5:1 | F#5:1 A5:1 F#5:1 D5:3 | E5:1 G5:1 B5:1 G5:2 E5:1 | C#5:1 E5:1 A5:1 E5:3 |"
          "G5:1 A5:1 B5:1 D6:2 B5:1 | A5:1 F#5:1 D5:1 F#5:2 A5:1 | G5:1 F#5:1 E5:1 C#5:2 E5:1 | D5:5 r:1")
HOME_B_CH = "G D Em A G D A7 D"


def home():
    s = Song(264, 6, (0, 3), seed=41)
    s.chords("D D G D Em A D A " + " ".join([HOME_A_CH, HOME_A_CH, HOME_B_CH, HOME_B_CH, HOME_A_CH, HOME_B_CH, HOME_A_CH]) + " G A D Bm Em A D D")
    strum = [(0, True, 1.6, 8), (2, False, .9, -10), (3, True, 1.6, 0), (5, False, .9, -10)]
    drum = [(0, 87, 8), (2, 64, -10), (3, 64, 0), (5, 62, -8)]
    s.strum("guitar", "strum", -9, 0, 72, note("D3"), strum, vel=58)
    s.arp("harp", "intro", -8, 0, 8, note("D4"), [(0, 0), (1, 1), (2, 2), (3, 3), (4, 2), (5, 1)], vel=50, ring=3)
    s.bass("bass", "root", -8, 8, 72, note("D2"), [(0, "r", 2.4), (3, "5", 2.4)], vel=66)
    s.melody("fiddle", "lead", -1, 8, HOME_A, vel=78, legato=.95)
    s.melody("whistle", "lead", -1, 16, HOME_A, vel=74, grace=True)
    s.perc("frame", -14, 16, 64, drum, vel=52)
    s.melody("fiddle", "lead", -1, 24, HOME_B, vel=84)
    s.melody("whistle", "lead", -1, 32, HOME_B, vel=78)
    s.melody("fiddle", "under", -8, 32, HOME_B, shift=-12, vel=60, check=False, arc=False)
    s.melody("flute", "lead", -1, 40, HOME_A, vel=84)
    s.pad("strings", "pad", -13, 40, 64, note("A3"), vel=50)
    s.melody("fiddle", "lead", -1, 48, HOME_B, vel=92)
    s.melody("whistle", "top", -5, 48, HOME_B, vel=72, check=False)
    s.melody("fiddle", "lead", -1, 56, HOME_A, vel=94)
    s.melody("whistle", "top", -5, 56, HOME_A, vel=76, grace=True, check=False)
    s.melody("cello", "under", -7, 56, HOME_A, shift=-12, vel=70, check=False)
    s.perc("tamb", -20, 48, 64, [(0, 54, 0), (3, 54, -6)], vel=50)
    s.pad("strings", "pad", -15, 64, 72, note("A3"), vel=44)
    s.pad("cello", "outro", -8, 64, 72, note("D3"), vel=56, n=1)
    s.gliss("harp", "final", -6, 71 * 6, note("D3"), "D", 11, step=0.3)
    s.slow(68, 4, 0.7)
    return s, dict(target=-17.5, wet=0.22, rt=1.8)


NIGHT_A = ("A4:1 D5:2 | E5:1 F#5:2 | E5:1.5 D5:.5 B4:1 | A4:3 | B4:1 D5:1 F#5:1 | G5:2 F#5:.5 E5:.5 | E5:1.5 D5:.5 C#5:1 | D5:3")
NIGHT_A_CH = "D D G A Bm G A D"
NIGHT_B = ("B5:2 A5:1 | F#5:3 | G5:2 F#5:1 | D5:3 | E5:1 F#5:1 G5:1 | A5:2 F#5:1 | E5:2 C#5:1 | D5:3")
NIGHT_B_CH = "G D Em Bm G D A7 D"


def night():
    s = Song(66, 3, (0,), seed=53)
    s.chords("D Bm G A " + NIGHT_A_CH + " " + NIGHT_B_CH + " " + NIGHT_A_CH + " " + NIGHT_B_CH + " G A D D")
    s.arp("harp", "arp", -5, 0, 39, note("D3"), [(0, 0), (.5, 1), (1, 2), (1.5, 3), (2, 2), (2.5, 1)], vel=46, ring=1.6)
    s.melody("celeste", "lead", -1, 4, NIGHT_A, vel=60, arc=False)
    s.melody("flute", "lead", -2, 12, NIGHT_B, vel=64)
    s.pad("strings", "pad", -13, 12, 36, note("A3"), vel=40)
    s.melody("celeste", "lead", -1, 20, NIGHT_A, vel=64, arc=False)
    s.melody("cello", "under", -6, 20, NIGHT_A, shift=-12, vel=58, check=False)
    s.melody("cello", "lead", -2, 28, NIGHT_B, shift=-12, vel=68)
    s.melody("celeste", "glint", -12, 28, NIGHT_B, vel=42, arc=False, check=False)
    s.bass("bass", "root", -11, 12, 39, note("D2"), [(0, "r", 2.8)], vel=46)
    s.gliss("harp", "final", -5, 39 * 3, note("D3"), "D", 9, step=0.22)
    s.hit("celeste", "glint", -8, 39, 2, note("D6"), 3, 46)
    s.slow(36, 4, 0.72)
    return s, dict(target=-19.0, wet=0.36, rt=3.0)


RUIN_A = ("E4:1.5 F#4:.5 G4:2 | B4:1 A4:1 G4:1 E4:1 | C5:1.5 B4:.5 G4:2 | F#4:3 r:1 |"
          "A4:1 C5:1 E5:1.5 D5:.5 | B4:2 G4:2 | F#4:1 A4:1 D#5:1 B4:1 | E4:3 r:1")
RUIN_A_CH = "Em Em C B7 Am Em B7 Em"
RUIN_B = ("E5:2 C5:1 A4:1 | D5:2 B4:2 | C5:2 A4:1 F4:1 | B4:3 r:1 |"
          "A4:1 C5:1 E5:1 A5:1 | G5:2 E5:2 | F#5:1 D#5:1 B4:1 F#4:1 | E4:4")
RUIN_B_CH = "Am G F B7 Am C B7 Em"


def ruins():
    s = Song(92, 4, (0, 2), seed=67)
    s.chords("Em Em C B7 " + RUIN_A_CH + " " + RUIN_B_CH + " " + RUIN_A_CH + " " + RUIN_B_CH + " Em C B7 Em")
    ost = [(0, 0), (.5, 2), (1, 3), (1.5, 2), (2, 0), (2.5, 2), (3, 3), (3.5, 1)]
    s.arp("cello", "ost", -9, 0, 36, note("E3"), ost, vel=58, ring=.45)
    s.perc("tick", -20, 0, 39, [(1, 76, 0), (2.5, 77, -10), (3, 76, -6)], vel=44)
    for bar in range(0, 40, 4):
        s.hit("timp", "low", -12, bar, 0, note("E3") if bar < 36 else note("B2"), 2, 54)
    s.melody("bassoon", "lead", 0, 4, RUIN_A, vel=82)
    s.melody("vibes", "lead", -2, 12, RUIN_B, vel=68, arc=False)
    s.arp("pizz", "off", -12, 12, 36, note("E4"), [(1.5, 1), (3.5, 2)], vel=54, ring=.4)
    s.melody("oboe", "lead", -1, 20, RUIN_A, vel=72)
    s.melody("bassoon", "under", -8, 20, RUIN_A, shift=-12, vel=62, check=False)
    s.pad("strings", "pad", -15, 20, 36, note("B3"), vel=40)
    s.melody("clarinet", "lead", -1, 28, RUIN_B, vel=72)
    s.pad("strings", "tail", -13, 36, 40, note("B3"), vel=38)
    s.melody("vibes", "lead", -2, 36, "E5:4 | E5:4 | D#5:4 | E5:4", vel=50, arc=False, check=False)
    s.slow(36, 4)
    return s, dict(target=-19.0, wet=0.34, rt=2.6)


SONGS = {"title": title, "dust": dust, "green": green, "home": home, "night": night, "ruins": ruins}


def main():
    if not os.path.exists(SF2):
        sys.exit("Soundfont not found. Run: python3 tools/audio/fetch_assets.py")
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for name in (sys.argv[2:] or SONGS):
        print(name)
        song, opts = SONGS[name]()
        print("  %d bars" % len(song.chart))
        master(song, os.path.join(out, name + ".mp3"), **opts)


if __name__ == "__main__":
    main()
