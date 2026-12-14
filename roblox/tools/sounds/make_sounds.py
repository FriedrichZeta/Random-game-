#!/usr/bin/env python3
"""Renders the 8 gun sounds of the gun polish notes (section 3) to .ogg.

docs/superpowers/specs/2026-12-14-roblox-gun-polish.md, sections 3.0 to 3.5.
Needs numpy and ffmpeg (libvorbis). Each file is 44100 Hz mono, peak -1 dBFS.
A fixed seed per file makes a re-render give the same samples.

Usage (from roblox/): python3 tools/sounds/make_sounds.py
Writes tools/sounds/out/*.ogg (git-ignored; the .wav intermediates are deleted).
"""

import math
import os
import subprocess
import sys
import wave

import numpy as np

SR = 44100
PEAK = 0.891  # -1 dBFS
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")

rng = np.random.default_rng(0)


def U(a, b):
    return float(rng.uniform(a, b))


def noise():
    return float(rng.uniform(-1.0, 1.0))


def ft(x):
    """Soft clip, scalar or array."""
    x = np.asarray(x, dtype=np.float64)
    ax = np.abs(x)
    safe = np.where(ax < 3, x, 0.0)
    return np.where(ax < 3, safe * (27 + safe * safe) / (27 + 9 * safe * safe), np.sign(x))


def ft1(x):
    return float(ft(x))


def add(buf, start_s, layer):
    i0 = int(round(start_s * SR))
    if i0 >= len(buf):
        return
    n = min(len(layer), len(buf) - i0)
    buf[i0:i0 + n] += layer[:n]


def env_lin_exp(n, att, dec):
    """Linear attack over att, then exp(-1/(dec*sr)) per sample."""
    e = np.empty(n)
    na = max(1, int(att * SR))
    k = math.exp(-1.0 / (dec * SR))
    v = 0.0
    for i in range(n):
        if i < na:
            v = (i + 1) / na
        else:
            v *= k
        e[i] = v
    return e


# ---------------------------------------------------------------------------
# 3.1 gunshot primitives


def svf_run(x, cutoff_fn, Q, mode, step=32, comp=None):
    """TPT state-variable filter. cutoff_fn(i) -> Hz, recomputed every `step` samples."""
    out = np.empty(len(x))
    k = 1.0 / Q
    ic1 = ic2 = 0.0
    a1 = a2 = a3 = 0.0
    c = 1.0
    for i in range(len(x)):
        if i % step == 0:
            f = min(0.45 * SR, cutoff_fn(i))
            g = math.tan(math.pi * f / SR)
            a1 = 1.0 / (1.0 + g * (g + k))
            a2 = g * a1
            a3 = g * a2
            if comp is not None:
                c = comp(f)
        xi = x[i]
        v3 = xi - ic2
        v1 = a1 * ic1 + a2 * v3
        v2 = ic2 + a2 * ic1 + a3 * v3
        ic1 = 2 * v1 - ic1
        ic2 = 2 * v2 - ic2
        if mode == "LP":
            y = v2
        elif mode == "BP":
            y = k * v1
        else:
            y = xi - k * v1 - v2
        out[i] = y * c
    return out


def N(buf, t0, amp, att, dec, f0, f1, fT, Q, mode):
    n = int((att + 6 * dec) * SR)
    x = rng.uniform(-1, 1, n)
    y = svf_run(x, lambda i: f1 + (f0 - f1) * math.exp(-(i / SR) / fT), Q, mode)
    add(buf, t0, amp * env_lin_exp(n, att, dec) * y)


def T(buf, t0, amp, att, dec, f0, f1, fT, drive, wave_kind="sine"):
    n = int((att + 6 * dec) * SR)
    env = env_lin_exp(n, att, dec)
    w = np.empty(n)
    ph = 0.0
    df = f0 - f1
    kd = math.exp(-1.0 / (fT * SR))
    for i in range(n):
        if wave_kind == "tri":
            p = ph % 1.0
            w[i] = 4 * p - 1 if p < 0.5 else 3 - 4 * p
        else:
            w[i] = math.sin(2 * math.pi * ph)
        ph += (f1 + df) / SR
        df *= kd
    add(buf, t0, amp / ft1(drive) * ft(drive * w * env))


def resonator(n, w, r, a):
    y = np.zeros(n)
    if n == 0:
        return y
    y[0] = a * math.sin(w)
    c = 2 * r * math.cos(w)
    r2 = r * r
    y1, y2 = y[0], 0.0
    for i in range(1, n):
        v = c * y1 - r2 * y2
        y[i] = v
        y2, y1 = y1, v
    return y


def M(buf, t0, amp, freqs, tau):
    n = int(9 * tau * SR)
    total = np.zeros(n)
    for i, f in enumerate(freqs):
        w = 2 * math.pi * f * U(0.92, 1.08) / SR
        r = math.exp(-1.0 / (tau * U(0.7, 1.3) * SR))
        a = amp if i == 0 else amp * 0.7 / i
        total += resonator(n, w, r, a)
    add(buf, t0, total)


def C(buf, t0, amp, w):
    W = max(2, int(w * SR))
    j = np.arange(W)
    add(buf, t0, amp * (1 - 2 * j / W))


def lp1(x, fc):
    a = 1 - math.exp(-2 * math.pi * fc / SR)
    y = np.empty(len(x))
    yl = 0.0
    for i in range(len(x)):
        yl += a * (x[i] - yl)
        y[i] = yl
    return y


def fade_out(x, seconds):
    n = min(len(x), int(seconds * SR))
    if n > 0:
        x[-n:] *= np.linspace(1, 0, n)
    return x


def normalise(x, peak=1.0):
    m = np.max(np.abs(x))
    return x * (peak / m) if m > 0 else x


def slapback(x):
    y = x.copy()
    for gain, fc, d in ((0.22, 2000, 0.075), (0.12, 1500, 0.16), (0.06, 1000, 0.29)):
        add(y, d, gain * lp1(x, fc))
    return normalise(fade_out(y, 0.004), PEAK)


def finish_gunshot(x, gl):
    R = 1 - 2 * math.pi * 25 / SR
    y = np.empty(len(x))
    x1 = y1 = 0.0
    for i in range(len(x)):
        v = x[i] - x1 + R * y1
        x1 = x[i]
        y1 = v
        y[i] = v
    z = ft(y * gl)
    z = fade_out(normalise(z), 0.004)
    return slapback(z)


def pistol_shot():
    b = np.zeros(int(0.80 * SR))
    C(b, 0, .9, U(.0004, .0006))
    N(b, 0, .8, .0003, U(.004, .007), 7000, 3500, .01, .7, "HP")
    N(b, 0, .95, .0008, U(.024, .034), U(1600, 2000), 500, .03, 1, "BP")
    T(b, 0, .95, .001, U(.03, .04), U(180, 205), 60, .025, 2.6)
    M(b, U(.012, .02), .13, [2300, 3700, 5900], .006)
    N(b, .005, .22, .004, .09, 2500, 300, .12, .6, "LP")
    T(b, .004, .16, .01, .12, 75, 45, .1, 1)
    return finish_gunshot(b, 1.6)


def rifle_shot():
    b = np.zeros(int(0.90 * SR))
    C(b, 0, .95, U(.0005, .0007))
    N(b, 0, .8, .0003, U(.005, .007), 7000, 3000, .01, .7, "HP")
    N(b, 0, 1, .0008, U(.035, .045), U(1300, 1600), 400, .035, .9, "BP")
    T(b, 0, 1, .001, U(.045, .055), U(140, 160), 50, .03, 3)
    T(b, 0, .3, .001, .03, 220, 80, .03, 2, "tri")
    M(b, U(.013, .018), .12, [1900, 3100, 4600], .006)
    N(b, .006, .3, .005, .16, 2000, 250, .2, .6, "LP")
    T(b, .006, .2, .015, .2, 62, 40, .15, 1)
    return finish_gunshot(b, 1.8)


# ---------------------------------------------------------------------------
# 3.3 foley primitives


def B(buf, t, tau, amp, hp=0, lp=0):
    n = int(7 * tau * SR)
    if n < 1:
        n = 1
    i = np.arange(n)
    x = rng.uniform(-1, 1, n) * amp * np.exp(-(i / SR) / tau)
    if hp:
        a = math.exp(-2 * math.pi * hp / SR)
        y = np.empty(n)
        yv = x1 = 0.0
        for k in range(n):
            yv = a * (yv + x[k] - x1)
            x1 = x[k]
            y[k] = yv
        x = y
    if lp:
        x = lp1(x, lp)
    add(buf, t, x)


def Mo(buf, t, ex, modes, amp=1.0):
    m = max(1, int(ex * SR))
    E = np.empty(m)
    for i in range(m):
        E[i] = (1.0 if i == 0 else noise() * 0.6 / math.sqrt(m)) * math.exp(-3 * i / m)
    for f, tau, a in modes:
        if f >= 0.45 * SR:
            continue
        n = max(m, int(5 * tau * SR))
        w = 2 * math.pi * f / SR
        r = math.exp(-1.0 / (tau * SR))
        c = 2 * r * math.cos(w)
        r2 = r * r
        g = a * amp * math.sin(w)
        y = np.empty(n)
        y1 = y2 = 0.0
        for i in range(n):
            v = c * y1 - r2 * y2 + (E[i] * g if i < m else 0.0)
            y[i] = v
            y2, y1 = y1, v
        add(buf, t, y)


def K(buf, t, amp, freqs, dec):
    B(buf, t, .0005, amp * .5, hp=2500)
    Mo(buf, t, .0004, [[f * U(.96, 1.04), dec * U(.75, 1.25), amp * U(.45, 1)] for f in freqs])


def Th(buf, t, f0, f1, d, amp):
    n = int(d * SR)
    y = np.empty(n)
    ph = 0.0
    na = max(1, int(0.0005 * SR))
    for i in range(n):
        tt = i / SR
        f = f1 + (f0 - f1) * math.exp(-tt / (0.3 * d))
        a = amp * math.exp(-5 * tt / d) * min(1.0, (i + 1) / na)
        y[i] = a * math.sin(ph)
        ph += 2 * math.pi * f / SR
    add(buf, t, y)


def S(buf, t, d, f0, f1, Q, amp, grit):
    n = int(d * SR)
    y = np.empty(n)
    b0 = b2 = a1 = a2 = 0.0
    x1 = x2 = y1 = y2 = 0.0
    rg = 1.0
    gain = 1.6 * math.sqrt(Q)
    for i in range(n):
        tt = i / SR
        if i % 16 == 0:
            f = min(0.45 * SR, f0 * (f1 / f0) ** (tt / d))
            w0 = 2 * math.pi * f / SR
            alpha = math.sin(w0) / (2 * Q)
            a0 = 1 + alpha
            b0 = alpha / a0
            b2 = -alpha / a0
            a1 = -2 * math.cos(w0) / a0
            a2 = (1 - alpha) / a0
            rg += (0.4 + float(rng.random()) * 1.2 - rg) * 0.5
        z = noise()
        x = z * (1 - grit)
        if z > 0.96:
            x += noise() * grit * 5
        v = b0 * x + b2 * x2 - a1 * y1 - a2 * y2
        x2, x1 = x1, x
        y2, y1 = y1, v
        if tt < 0.2 * d:
            e = tt / (0.2 * d)
        else:
            u = max(0.0, 1 - (tt - 0.2 * d) / (0.8 * d))
            e = u * math.sqrt(u)
        y[i] = v * e * rg * amp * gain
    add(buf, t, y)


def finish_foley(x):
    a = math.exp(-2 * math.pi * 30 / SR)
    y = np.empty(len(x))
    yv = x1 = 0.0
    for i in range(len(x)):
        yv = a * (yv + x[i] - x1)
        x1 = x[i]
        y[i] = yv
    return normalise(fade_out(y, 0.003))


def piece(name):
    lens = {"rus": .30, "magRel": .09, "magOut": .26, "magDrop": .25, "magIn": .30,
            "slideBack": .20, "slideFwd": .24, "dry": .09, "hit": .06, "hitH": .22}
    b = np.zeros(int(lens[name] * SR))
    if name == "rus":
        S(b, 0, .25, U(700, 900), U(1500, 1900), .7, .6, .15)
        S(b, .03, .18, U(2500, 3000), U(3500, 4200), .9, .25, .3)
    elif name == "magRel":
        K(b, .002, 1, [2900, 4300, 6100, 8200], .012)
        Mo(b, .002, .0003, [[U(5000, 5400), .05, .06]])
        Th(b, .002, 420, 300, .02, .2)
    elif name == "magOut":
        S(b, 0, .15, U(1500, 1900), U(1100, 1300), 2, .6, .5)
        K(b, .15, .7, [1500, 2600, 3900], .02)
        Th(b, .15, 260, 190, .05, .45)
        Mo(b, .15, .002, [[U(380, 450), .035, .35], [U(900, 1000), .025, .25]])
    elif name == "magDrop":
        bt = U(.06, .09)
        Th(b, 0, 150, 95, .12, .8)
        Mo(b, 0, .003, [[U(480, 560), .04, .4], [U(1200, 1400), .025, .25]])
        B(b, 0, .008, .4, lp=1200)
        Th(b, bt, 140, 95, .08, .35)
        Mo(b, bt, .003, [[U(480, 560), .03, .15]])
    elif name == "magIn":
        c = .055
        s = c + U(.028, .045)
        S(b, 0, c, U(1300, 1500), U(2000, 2400), 2, .45, .6)
        Th(b, c, 200, 140, .07, .85)
        Mo(b, c, .0015, [[U(400, 450), .035, .5], [U(950, 1050), .028, .45], [U(1700, 1800), .02, .35]])
        K(b, c, .75, [2600, 4100, 5900], .02)
        B(b, c, .004, .35, lp=3000)
        K(b, s, .55, [3300, 5200, 7400], .012)
        Th(b, s, 320, 240, .03, .25)
    elif name == "slideBack":
        e = .07
        K(b, .002, .4, [3500, 5600], .008)
        S(b, .004, .065, U(2300, 2700), U(3500, 4000), 3, .5, .6)
        Mo(b, e, .0008, [[U(1200, 1300), .05, .6], [U(2300, 2400), .04, .7], [U(3600, 3700), .03, .5], [U(5000, 5200), .02, .4]])
        Th(b, e, 300, 220, .04, .3)
        B(b, e, .0015, .4, hp=2000)
    elif name == "slideFwd":
        e = .026
        S(b, 0, e, U(3400, 3800), U(2400, 2800), 3, .45, .5)
        Mo(b, e, .0008, [[U(860, 900), .07, .6], [U(1620, 1680), .06, .7], [U(2700, 2800), .05, .6], [U(4250, 4400), .03, .5], [U(6100, 6300), .015, .3]])
        Th(b, e, 150, 90, .08, .75)
        B(b, e, .002, .6, hp=1500)
    elif name == "dry":
        t = U(.012, .018)
        K(b, .001, .25, [3800, 6000], .006)
        B(b, t, .0006, .8, hp=3000)
        Mo(b, t, .0004, [[U(2600, 2800), .018, .7], [U(4200, 4400), .012, .6], [U(6800, 7000), .008, .4], [U(1450, 1550), .025, .25]])
        Th(b, t, 380, 300, .02, .25)
    elif name == "hit":
        B(b, 0, .0012, 1, hp=3000)
        Mo(b, 0, .0004, [[U(1950, 2050), .012, .6], [U(3150, 3250), .009, .5], [5200, .006, .4]])
        Th(b, 0, 700, 480, .018, .3)
    elif name == "hitH":
        B(b, 0, .0012, 1, hp=3000)
        Mo(b, 0, .0004, [[U(1950, 2050), .012, .5], [U(3150, 3250), .009, .4]])
        Mo(b, .003, .0003, [[U(2950, 3050), .09, .6], [U(4650, 4750), .06, .45], [U(7250, 7350), .03, .3]])
        Th(b, 0, 500, 300, .03, .4)
    return finish_foley(b)


def rate_shift(x, r):
    if r == 1.0:
        return x
    m = max(1, int(round(len(x) / r)))
    return np.interp(np.linspace(0, len(x) - 1, m), np.arange(len(x)), x)


RELOAD = [  # name, web level, P start, R start
    ("rus", .06, 0.00, 0.00),
    ("magRel", .16, 0.14, 0.20),
    ("magOut", .20, 0.18, 0.26),
    ("magDrop", .06, 0.56, 0.80),
    ("magIn", .26, 0.79, 1.145),
    ("slideBack", .24, 1.03, 1.47),
    ("slideFwd", .25, 1.10, 1.574),
]


def reload(kind):
    length, r, col = (1.4, 1.12, 2) if kind == "P" else (2.0, 1.0, 3)
    b = np.zeros(int(length * SR))
    for row in RELOAD:
        name, level = row[0], row[1]
        rr = r * (U(0.9, 1.1) if name == "magDrop" else 1.0)
        add(b, row[col], level * rate_shift(piece(name), rr))
    return normalise(b, PEAK)


# ---------------------------------------------------------------------------
# 3.5 impact on concrete


def Nz(buf, t0, dur, mode, f0, f1, Q, amp, atk, dec):
    n = int(dur * SR)
    x = rng.uniform(-1, 1, n)

    def comp(fc):
        bw = fc if mode == "LP" else (fc / Q if mode == "BP" else SR / 2 - fc)
        return 0.87 * math.sqrt((SR / 2) / max(bw, 1.0))

    y = svf_run(x, lambda i: f0 * (f1 / f0) ** (i / n), Q, mode, comp=comp)
    add(buf, t0, amp * env_lin_exp(n, atk, dec) * y)


def Sn(buf, t0, dur, f0, f1, tau, amp, atk, dec):
    n = int(dur * SR)
    env = env_lin_exp(n, atk, dec)
    y = np.empty(n)
    ph = 0.0
    for i in range(n):
        y[i] = math.sin(ph)
        ph += 2 * math.pi * (f1 + (f0 - f1) * math.exp(-(i / SR) / tau)) / SR
    add(buf, t0, amp * env * y)


def Ck(buf, t0, dur, rate, tau, flo, fhi, amp, d0, d1):
    t = 0.0
    while True:
        cur = rate * math.exp(-t / tau)
        if cur < 0.5:
            break
        t += float(rng.exponential(1.0 / cur))
        if t >= dur:
            break
        f = math.exp(U(math.log(flo), math.log(fhi)))
        dec = U(d0, d1)
        a = amp * math.exp(-t / tau) * U(.25, 1) * (1 if rng.random() < 0.5 else -1)
        n = int(9 * dec * SR)
        add(buf, t0 + t, resonator(n, 2 * math.pi * f / SR, math.exp(-1.0 / (dec * SR)), a))


def impact_concrete():
    b = np.zeros(int(0.37 * SR))
    fb = U(0.85, 1.2)
    Nz(b, 0, .016, "HP", 3600, 3600, .7, 1, .0002, .0018)
    Nz(b, 0, .15, "BP", 2700 * fb, 1100, 1, .7, .0004, .022)
    Sn(b, 0, .10, 190 * fb, 90, .02, .3, .0005, .022)
    Ck(b, .012, .30, U(110, 170), .08, 2000, 7000, .22, .0007, .003)
    Nz(b, .004, .30, "HP", 4200, 4200, .7, .07, .012, .07)
    b = normalise(b, PEAK)
    n = int(len(b) * 0.12)
    b[-n:] *= np.linspace(1, 0, n) ** 2
    return b


# ---------------------------------------------------------------------------

FILES = [
    ("pistol_shot", 101, pistol_shot),
    ("rifle_shot", 102, rifle_shot),
    ("reload_pistol", 103, lambda: reload("P")),
    ("reload_rifle", 104, lambda: reload("R")),
    ("empty_click", 105, lambda: normalise(piece("dry"), PEAK)),
    ("hit_tick", 106, lambda: normalise(piece("hit"), PEAK)),
    ("hit_head", 107, lambda: normalise(piece("hitH"), PEAK)),
    ("impact_concrete", 108, impact_concrete),
]


def write_ogg(name, x):
    wav = os.path.join(OUT, name + ".wav")
    ogg = os.path.join(OUT, name + ".ogg")
    pcm = np.clip(np.round(x * 32767), -32768, 32767).astype("<i2")
    with wave.open(wav, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-c:a", "libvorbis",
                    "-q:a", "6", "-ar", str(SR), "-ac", "1", ogg], check=True)
    os.remove(wav)
    return ogg


def main():
    global rng
    os.makedirs(OUT, exist_ok=True)
    only = set(sys.argv[1:])
    for name, seed, fn in FILES:
        if only and name not in only:
            continue
        rng = np.random.default_rng(seed)
        x = fn()
        if not np.all(np.isfinite(x)):
            raise SystemExit(name + ": non-finite samples")
        path = write_ogg(name, x)
        print(f"{name}: {len(x) / SR:.2f} s, peak {np.max(np.abs(x)):.3f} -> {path}")


if __name__ == "__main__":
    main()
