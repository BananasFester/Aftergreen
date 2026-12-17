#!/usr/bin/env python3
"""Build sfx.json: recorded foley (Kenney, CC0), a few soundfont samples, and short musical cues.
Run: python3 tools/audio/sfx.py assets/sfx.json [waveforms.png, needs matplotlib]"""
import base64, glob, io, json, os, struct, subprocess, sys, tempfile
import numpy as np
from scipy import signal
from scipy.io import wavfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import compose as C

SR = 44100
PACKS = [str(C.VENDOR / "kenney-rpg-audio" / "addons"), str(C.VENDOR / "kenney-impact-sounds" / "addons")]
FILES = {}
for d in PACKS:
    for p in glob.glob(d + "/**/*.ogg", recursive=True) + glob.glob(d + "/**/*.wav", recursive=True):
        FILES[os.path.basename(p).rsplit(".", 1)[0]] = p


def load(name):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", FILES[name], "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).copy()
    pk = np.abs(x).max()
    x /= max(pk, 1e-9)
    start = max(0, np.argmax(np.abs(x) > 0.06) - int(SR * 0.004))
    end = len(x) - np.argmax(np.abs(x[::-1]) > 0.012)
    return x[start:end]


def sf2_sample(name):
    data = open(C.SF2, "rb").read()

    def chunk(tag):
        i = data.find(tag)
        n = struct.unpack("<I", data[i + 4:i + 8])[0]
        return data[i + 8:i + 8 + n]
    shdr, smpl = chunk(b"shdr"), chunk(b"smpl")
    for k in range(0, len(shdr), 46):
        if shdr[k:k + 20].split(b"\0")[0].decode("latin1") == name:
            start, end, _, _, sr = struct.unpack("<IIIII", shdr[k + 20:k + 40])
            x = np.frombuffer(smpl[start * 2:end * 2], np.int16).astype(np.float32) / 32768
            x = signal.resample_poly(x, SR, sr).astype(np.float32)
            return x / np.abs(x).max()
    raise KeyError(name)


def pitch(x, r):
    """r > 1 is higher and shorter."""
    n = int(len(x) / r)
    return np.interp(np.arange(n) * r, np.arange(len(x)), x).astype(np.float32)


def hp(x, f, order=2):
    b, a = signal.butter(order, f / (SR / 2), "high")
    return signal.lfilter(b, a, x).astype(np.float32)


def lp(x, f, order=2):
    b, a = signal.butter(order, f / (SR / 2))
    return signal.lfilter(b, a, x).astype(np.float32)


def fade(x, out=0.04, inn=0.002, dur=None):
    if dur:
        x = x[:int(SR * dur)]
    x = x.copy()
    a, b = min(len(x), int(SR * inn)), min(len(x), int(SR * out))
    if a: x[:a] *= np.linspace(0, 1, a)
    if b: x[-b:] *= np.linspace(1, 0, b) ** 2
    return x


def mix(*layers):
    """layers: (signal, gain, delay seconds)."""
    n = max(int(SR * d) + len(s) for s, g, d in layers)
    out = np.zeros(n, np.float32)
    for s, g, d in layers:
        k = int(SR * d)
        out[k:k + len(s)] += s * g
    return out


def warm(x, drive=2.0):
    """soft saturation: gives low thumps upper partials that a phone speaker can play."""
    pk = max(np.abs(x).max(), 1e-9)
    return (np.tanh(x / pk * drive) / np.tanh(drive)).astype(np.float32)


def level(x, target_db=-15.0, ceil_db=-3.0):
    w = int(SR * 0.15)
    if len(x) <= w:
        rms = np.sqrt((x ** 2).sum() / w)
    else:
        e = np.convolve(x ** 2, np.ones(w) / w, "valid")
        rms = np.sqrt(e.max())
    g = 10 ** (target_db / 20) / max(rms, 1e-9)
    g = min(g, 10 ** (ceil_db / 20) / max(np.abs(x).max(), 1e-9))
    return x * g


def cue(parts, bpm=120, wet=0.3, rt=1.4, extra=()):
    """parts: (instrument, gain dB, [(beat, dur, note, vel)]). extra: (signal, gain, delay)."""
    stems = []
    with tempfile.TemporaryDirectory() as tmp:
        for i, (inst, db, notes) in enumerate(parts):
            s = C.Song(bpm, 4, (0,))
            st = s.stem(inst, "x", db)
            for beat, dur, n, vel in notes:
                st["notes"].append((beat, dur, C.note(n) if isinstance(n, str) else n, vel))
            a = C.render_stem(s, inst, st, tmp, "c%d" % i).mean(axis=1)
            pk = np.abs(a).max()
            stems.append((a / max(pk, 1e-9) * 10 ** (db / 20), C.INST[inst][3]))
    n = max(len(a) for a, _ in stems)
    dry = np.zeros(n, np.float32)
    send = np.zeros(n, np.float32)
    for a, s in stems:
        dry[:len(a)] += a
        send[:len(a)] += a * s
    for sig, g, d in extra:
        k = int(SR * d)
        dry[k:k + len(sig)] += sig * g
        send[k:k + len(sig)] += sig * g * 0.25
    ir = C.impulse(rt)[:, 0]
    tail = signal.fftconvolve(send, ir).astype(np.float32)
    out = np.zeros(len(tail), np.float32)
    out[:n] += dry
    out += tail * wet * 3.0
    loud = np.where(np.abs(out) > np.abs(out).max() * 0.008)[0]
    return fade(out[:loud[-1] + 1], out=0.25)


def build():
    P = {}
    # ---- footsteps and hands ----
    P["step"] = [fade(hp(load(n), 160), 0.05, dur=0.16) for n in ("footstep_1", "footstep_2", "footstep_7", "footstep_8")]
    P["tick"] = [fade(hp(pitch(load("book_flip_3"), r), 500), 0.05, dur=0.1) for r in (1.0, 1.12)]
    thud = lambda n, r: fade(hp(warm(pitch(load(n), r), 2.2), 130), 0.08, dur=0.25)
    P["hoe"] = [mix((thud("impact_soft_heavy_00%d" % i, 2.4), 0.3, 0),
                    (fade(hp(pitch(load("footstep_grass_00%d" % i), 0.95), 350), 0.08, dur=0.22), 0.9, 0.01),
                    (fade(hp(pitch(load("footstep_snow_00%d" % i), 1.45), 500), 0.08, dur=0.2), 0.8, 0.035),
                    (fade(hp(pitch(load("impact_wood_light_00%d" % i), 1.1), 250), 0.05, dur=0.12), 0.35, 0)) for i in range(3)]
    stream = sf2_sample("Stream")
    bubbles = sf2_sample("Bubbles")

    def pour(off, dur, r):
        x = hp(pitch(stream[int(SR * off):], r), 650)
        x = lp(x, 7500)[:int(SR * dur)]
        t = np.arange(len(x)) / len(x)
        env = np.minimum(1, t / 0.12) * np.minimum(1, (1 - t) / 0.45) ** 1.5
        return warm(x, 4.0) * env.astype(np.float32)
    P["water"] = [mix((pour(0.1, 0.5, 1.25), 1.0, 0), (fade(hp(pitch(bubbles, 1.5), 500), 0.1, dur=0.16), 0.25, 0.16)),
                  mix((pour(0.7, 0.55, 1.38), 1.0, 0), (fade(hp(pitch(bubbles, 1.8), 500), 0.1, dur=0.14), 0.22, 0.22)),
                  mix((pour(1.2, 0.46, 1.15), 1.0, 0), (fade(hp(pitch(bubbles, 1.35), 500), 0.1, dur=0.16), 0.25, 0.1))]

    def filling():
        base = pour(0.15, 1.25, 1.05)
        out = np.zeros_like(base)
        block = 1024
        zi = None
        for i in range(0, len(base), block):
            f = 650 + 1250 * (i / len(base)) ** 1.4
            b, a = signal.iirpeak(f / (SR / 2), 5)
            if zi is None: zi = np.zeros(2)
            out[i:i + block], zi = signal.lfilter(b, a, base[i:i + block], zi=zi)
        out /= max(np.abs(out).max(), 1e-9)
        return mix((out, 0.9, 0), (base, 0.35, 0), (fade(hp(pitch(bubbles, 1.25), 400), 0.1, dur=0.25), 0.5, 1.02))
    P["fill"] = [filling()]
    P["plant"] = [mix((thud("footstep_carpet_00%d" % i, 1.5), 0.7, 0),
                      (fade(hp(pitch(load("cloth_4"), 1.3 + i * 0.12), 500), 0.08, dur=0.18), 0.55, 0.02)) for i in range(3)]
    P["harvest"] = [mix((fade(hp(pitch(load("footstep_grass_00%d" % i), 1.2), 300), 0.1, dur=0.22), 0.8, 0),
                        (fade(hp(pitch(load("impact_generic_light_00%d" % i), 1.55), 250), 0.05, dur=0.09), 0.9, 0.085),
                        (fade(hp(load("cloth_4"), 600), 0.08, dur=0.16), 0.35, 0.06)) for i in range(3)]
    P["chop"] = [mix((fade(hp(pitch(load("chop"), r), 140), 0.08), 1.0, 0), (thud("impact_wood_heavy_00%d" % i, 1.9), 0.55, 0.004))
                 for i, r in enumerate((0.92, 1.0, 1.1))]
    P["break"] = [mix((fade(hp(warm(pitch(load("impact_mining_00%d" % i), 2.3), 2.6), 320), 0.1, dur=0.3), 0.55, 0),
                      (fade(hp(pitch(load("chop"), 0.8 + i * 0.08), 300), 0.08, dur=0.18), 0.8, 0.004),
                      (fade(hp(pitch(load("impact_plank_medium_00%d" % i), 1.9), 300), 0.1, dur=0.22), 0.45, 0.02),
                      (fade(hp(pitch(load("footstep_snow_00%d" % i), 1.35), 600), 0.1, dur=0.22), 0.75, 0.07)) for i in range(3)]
    # ---- ruins ----
    P["hit"] = [mix((thud("impact_punch_medium_00%d" % i, 1.8), 1.0, 0),
                    (fade(hp(pitch(load("impact_wood_light_00%d" % i), 1.2), 200), 0.05, dur=0.14), 0.5, 0)) for i in range(3)]
    P["poof"] = [mix((fade(hp(pitch(load("cloth_1"), 1.5 + i * 0.2), 250), 0.15, dur=0.32), 1.0, 0),
                     (thud("impact_soft_medium_00%d" % i, 1.7), 0.5, 0),
                     (fade(hp(pitch(bubbles, 0.9), 600), 0.1, dur=0.18), 0.18, 0.08)) for i in range(2)]
    P["hurt"] = [mix((thud("impact_punch_heavy_00%d" % i, 1.55), 1.0, 0),
                     (fade(hp(load("impact_plate_medium_00%d" % i), 400), 0.1, dur=0.2), 0.3, 0.01),
                     (fade(hp(load("cloth_2"), 300), 0.1, dur=0.22), 0.4, 0.05)) for i in range(2)]
    P["crate"] = [mix((thud("impact_wood_medium_00%d" % i, 1.35), 0.9, 0),
                      (fade(hp(load("metal_latch"), 800), 0.05), 0.45, 0.09),
                      (fade(hp(pitch(load("creak_3"), 1.15), 300), 0.1), 0.5, 0.15)) for i in range(2)]
    P["door"] = [fade(hp(load("door_open_1"), 160), 0.2, dur=0.8), fade(hp(load("door_open_2"), 160), 0.25, dur=0.85)]
    # ---- kitchen and camp ----
    crunch = lambda i, r: fade(hp(pitch(load("footstep_snow_00%d" % i), r), 500), 0.06, dur=0.13)
    P["eat"] = [mix((crunch(0, 1.7), 1.0, 0), (crunch(1, 1.9), 0.85, 0.17), (crunch(2, 1.6), 0.7, 0.34))]
    P["cook"] = [mix((fade(hp(load("metal_pot_2"), 300), 0.2, dur=0.6), 0.8, 0), (fade(hp(load("metal_pot_3"), 400), 0.25, dur=0.6), 0.55, 0.28))]
    P["place"] = [mix((thud("impact_wood_light_00%d" % i, 1.15), 1.0, 0), (fade(hp(load("cloth_4"), 500), 0.08, dur=0.14), 0.35, 0.03)) for i in range(2)]
    bark = sf2_sample("Dog")
    woof = lambda r: fade(hp(pitch(bark, r), 180), 0.04)
    P["dog"] = [mix((woof(1.08), 1.0, 0)), mix((woof(1.15), 0.9, 0), (woof(1.02), 1.0, 0.2))]
    # ---- musical cues ----
    P["blip"] = [cue([("vibes", 0, [(0, 0.12, n, 46)])], wet=0.05, rt=0.4)[:int(SR * 0.09)] for n in ("A5", "D6", "F#5")]
    P["blip"] = [fade(x, 0.04) for x in P["blip"]]
    s = C.INST
    s.setdefault("block", (0, 115, 0.0, 0.2))
    s.setdefault("glock", (0, 9, 0.0, 0.4))
    P["error"] = [cue([("block", 0, [(0, 0.2, "C5", 84), (0.34, 0.25, "G4", 78)])], wet=0.12, rt=0.6)]
    P["gift"] = [cue([("celeste", 0, [(0, 0.5, "E6", 76), (0.22, 0.9, "A6", 84)]),
                      ("harp", -5, [(0, 1.5, "A4", 64), (0.22, 1.5, "C#5", 64)])])]
    P["heart"] = [cue([("harp", 0, [(0, 3, "D4", 66), (0.18, 3, "A4", 68), (0.36, 3, "E5", 70), (0.54, 3, "F#5", 74)]),
                       ("celeste", -3, [(0.75, 1.2, "F#6", 72), (1.05, 1.8, "A6", 78)]),
                       ("strings", -10, [(0, 2.6, "D4", 46), (0, 2.6, "F#4", 46), (0, 2.6, "A4", 46)])], wet=0.4, rt=1.9)]
    P["goal"] = [cue([("flute", 0, [(0, 0.3, "A5", 82), (0.3, 0.55, "D6", 88), (0.86, 0.22, "E6", 82), (1.08, 1.0, "F#6", 92)]),
                      ("glock", -9, [(0.3, 0.5, "D6", 60), (1.08, 1.2, "A6", 66)]),
                      ("harp", -4, [(0.3, 2, "D4", 64), (0.34, 2, "A4", 64), (0.38, 2, "D5", 64), (1.08, 2, "F#4", 68), (1.12, 2, "A4", 68), (1.16, 2, "D5", 68)])])]
    knock = lambda i: thud("impact_wood_medium_00%d" % i, 1.45)
    P["build"] = [cue([("harp", 0, [(0.9, 3, "D4", 72), (1.02, 3, "A4", 74), (1.14, 3, "D5", 76), (1.26, 3, "F#5", 78), (1.38, 3, "A5", 82)]),
                       ("glock", -10, [(1.5, 0.5, "D6", 66), (1.74, 0.5, "F#6", 68), (1.98, 1.5, "A6", 74)]),
                       ("strings", -9, [(0.9, 2.6, "D4", 56), (0.9, 2.6, "A4", 56), (0.9, 2.6, "F#5", 56)])],
                      wet=0.34, rt=1.8, extra=[(knock(0), 2.4, 0.0), (knock(1), 2.1, 0.19)])]
    P["sleep"] = [cue([("celeste", 0, [(0, 1, "F#5", 62), (0.75, 1, "E5", 56), (1.5, 1, "D5", 52), (2.4, 2.4, "A4", 48)]),
                       ("harp", -4, [(0, 3, "D4", 50), (1.5, 3, "G3", 48), (2.4, 3.5, "D3", 48)]),
                       ("strings", -10, [(0, 4.6, "A3", 40), (0, 4.6, "D4", 40), (0, 4.6, "F#4", 40)])], bpm=100, wet=0.45, rt=2.4)]
    P["meal"] = [cue([("guitar", 0, [(0, 3, "D3", 70), (0.05, 3, "A3", 66), (0.1, 3, "E4", 64), (0.15, 3, "F#4", 66), (0.2, 3, "A4", 68),
                                     (1.2, 2.4, "G3", 62), (1.25, 2.4, "B3", 58), (1.3, 2.4, "D4", 58), (2.2, 2.6, "D3", 66), (2.25, 2.6, "A3", 62), (2.3, 2.6, "F#4", 62)]),
                      ("flute", -6, [(0.4, 0.7, "F#5", 66), (1.2, 0.9, "G5", 68), (2.2, 1.6, "A5", 72)])], wet=0.3, rt=1.7)]
    P["arrive"] = [cue([("flute", 0, [(0, 0.4, "A4", 76), (0.42, 0.62, "D5", 82), (1.06, 0.22, "E5", 76), (1.3, 0.45, "F#5", 80), (1.8, 1.6, "A5", 86)]),
                        ("guitar", -3, [(0.42, 2.4, "D3", 62), (0.62, 2.4, "A3", 58), (0.84, 2.4, "D4", 58), (1.06, 2.4, "F#4", 60), (1.8, 2.4, "D3", 64), (1.86, 2.4, "A3", 60), (1.92, 2.4, "F#4", 62)])], wet=0.3, rt=1.7)]
    # ---- levels ----
    targets = {"step": -18, "tick": -20, "blip": -20, "water": -16, "fill": -15, "goal": -15, "build": -15, "heart": -17, "gift": -16,
               "sleep": -18, "meal": -16, "arrive": -15, "error": -17, "dog": -15}
    return {k: [level(np.nan_to_num(x), targets.get(k, -14.0)) for x in v] for k, v in P.items()}


def main():
    if not FILES or not os.path.exists(C.SF2):
        sys.exit("Sound packs not found. Run: python3 tools/audio/fetch_assets.py")
    P = build()
    out = {}
    stats = []
    with tempfile.TemporaryDirectory() as tmp:
        for k, clips in P.items():
            out[k] = []
            for i, x in enumerate(clips):
                wav, mp3 = os.path.join(tmp, "a.wav"), os.path.join(tmp, "a.mp3")
                wavfile.write(wav, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))
                subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-c:a", "libmp3lame", "-q:a", "4", mp3], check=True)
                out[k].append(base64.b64encode(open(mp3, "rb").read()).decode())
                spec = np.abs(np.fft.rfft(x)) ** 2
                f = np.fft.rfftfreq(len(x), 1 / SR)
                phone = spec[f > 250].sum() / max(spec.sum(), 1e-12)
                stats.append((k, i, len(x) / SR, 20 * np.log10(np.abs(x).max() + 1e-9), (spec * f).sum() / spec.sum(), phone))
    json.dump(out, open(sys.argv[1], "w"))
    for s in stats:
        print("%-8s %d  %.2fs  peak %5.1f  centroid %5.0f Hz  above250 %3.0f%%" % (s[0], s[1], s[2], s[3], s[4], 100 * s[5]))
    print("kinds", len(out), "clips", sum(len(v) for v in out.values()), "bytes", os.path.getsize(sys.argv[1]))
    if len(sys.argv) > 2:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
        kinds = list(P)
        fig, axes = plt.subplots(len(kinds), 1, figsize=(10, 1.1 * len(kinds)))
        for ax, k in zip(axes, kinds):
            x = P[k][0]
            ax.plot(np.arange(len(x)) / SR, x, lw=0.4)
            ax.set_ylim(-1, 1)
            ax.set_xlim(0, max(1.0, len(x) / SR))
            ax.set_ylabel(k, rotation=0, ha="right")
            ax.set_yticks([])
        plt.tight_layout()
        plt.savefig(sys.argv[2], dpi=80)


if __name__ == "__main__":
    main()
