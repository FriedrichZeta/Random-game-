#!/usr/bin/env python3
"""Synthesises the 25 Zombie Ruins gun sounds (notes section 4) with pure Python
and encodes them with ffmpeg (libvorbis) into tools/sounds/out/.

Usage (from roblox/): python3 tools/sounds/make_sounds.py [name ...]
"""

import array
import math
import os
import random
import subprocess
import sys
import wave
import zlib

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
PEAK = 0.891  # -1 dBFS
TAU2 = 2 * math.pi


def ft(x):
    if abs(x) < 3:
        return x * (27 + x * x) / (27 + 9 * x * x)
    return 1.0 if x > 0 else -1.0


class Ctx:
    """Holds the rng of the file being rendered, plus the float buffer."""

    def __init__(self, name, seconds):
        self.rng = random.Random(zlib.crc32(name.encode()))
        self.buf = [0.0] * (int(seconds * SR) + 1)

    def U(self, a, b):
        return self.rng.uniform(a, b)

    def add(self, t0, samples, gain=1.0):
        i0 = int(round(t0 * SR))
        buf = self.buf
        n = len(buf)
        for j, v in enumerate(samples):
            k = i0 + j
            if k >= n:
                break
            if k >= 0:
                buf[k] += v * gain


# ---------------------------------------------------------------- primitives

def _env(n, att, dec):
    """Envelope list: linear rise over att, then exponential decay (time constant dec)."""
    na = int(att * SR)
    d = math.exp(-1.0 / (max(dec, 1e-6) * SR))
    out = []
    e = 1.0
    for i in range(n):
        if i < na:
            out.append(i / na)
        else:
            out.append(e)
            e *= d
    return out


def svf_noise(rng, n, freq_fn, Q, typ):
    """White noise through a TPT state-variable filter; freq_fn(t) every 32 samples."""
    k = 1.0 / Q
    ic1 = ic2 = 0.0
    out = [0.0] * n
    a1 = a2 = a3 = 0.0
    rnd = rng.random
    for i in range(n):
        if i % 32 == 0:
            f = min(0.45 * SR, freq_fn(i / SR))
            g = math.tan(math.pi * f / SR)
            a1 = 1.0 / (1.0 + g * (g + k))
            a2 = g * a1
            a3 = g * a2
        x = rnd() * 2 - 1
        v3 = x - ic2
        v1 = a1 * ic1 + a2 * v3
        v2 = ic2 + a2 * ic1 + a3 * v3
        ic1 = 2 * v1 - ic1
        ic2 = 2 * v2 - ic2
        if typ == "LP":
            out[i] = v2
        elif typ == "BP":
            out[i] = k * v1
        else:
            out[i] = x - k * v1 - v2
    return out


def N(c, t0, amp, att, dec, f0, f1, fT, Q, typ):
    n = int((att + 6 * dec) * SR)
    y = svf_noise(c.rng, n, lambda t: f1 + (f0 - f1) * math.exp(-t / fT), Q, typ)
    e = _env(n, att, dec)
    c.add(t0, [amp * y[i] * e[i] for i in range(n)])


W = N  # whoosh: the same call


def T(c, t0, amp, att, dec, f0, f1, fT, drive, wave_="sin"):
    n = int((att + 6 * dec) * SR)
    e = _env(n, att, dec)
    df = f0 - f1
    dk = math.exp(-1.0 / (fT * SR))
    ph = 0.0
    inv = amp / ft(drive)
    out = [0.0] * n
    for i in range(n):
        ph += (f1 + df) / SR
        df *= dk
        if wave_ == "tri":
            w = 4 * abs((ph % 1.0) - 0.5) - 1
        else:
            w = math.sin(TAU2 * ph)
        out[i] = inv * ft(drive * w * e[i])
    c.add(t0, out)


def _res(rng_unused, n, w, r, a):
    out = [0.0] * n
    y1 = a * math.sin(w)
    y2 = 0.0
    if n > 0:
        out[0] = y1
    c2 = 2 * r * math.cos(w)
    rr = r * r
    for i in range(1, n):
        y = c2 * y1 - rr * y2
        out[i] = y
        y2 = y1
        y1 = y
    return out


def M(c, t0, amp, freqs, tau):
    for i, f in enumerate(freqs):
        w = TAU2 * f * c.U(0.92, 1.08) / SR
        r = math.exp(-1.0 / (tau * c.U(0.7, 1.3) * SR))
        a = amp if i == 0 else amp * 0.7 / i
        c.add(t0, _res(None, int(9 * tau * SR), w, r, a))


def C(c, t0, amp, w):
    W_ = max(2, int(w * SR))
    c.add(t0, [amp * (1 - 2 * j / W_) for j in range(W_)])


def B(c, t0, tau, amp, hp=0.0, lp=0.0):
    n = int(7 * tau * SR)
    ah = math.exp(-TAU2 * hp / SR) if hp else 0.0
    bl = 1 - math.exp(-TAU2 * lp / SR) if lp else 0.0
    x1 = y = yl = 0.0
    out = [0.0] * n
    for i in range(n):
        x = (c.rng.random() * 2 - 1) * amp * math.exp(-i / SR / tau)
        v = x
        if hp:
            y = ah * (y + x - x1)
            x1 = x
            v = y
        if lp:
            yl += bl * (v - yl)
            v = yl
        out[i] = v
    c.add(t0, out)


def Mo(c, t0, ex, modes, amp=1.0):
    m = max(1, int(ex * SR))
    E = [1.0] + [
        (c.rng.random() * 2 - 1) * 0.6 / math.sqrt(m) * math.exp(-3 * i / m) for i in range(1, m)
    ]
    for f, tau, a in modes:
        if f >= 0.45 * SR:
            continue
        w = TAU2 * f / SR
        r = math.exp(-1.0 / (tau * SR))
        n = int(5 * tau * SR)
        c2 = 2 * r * math.cos(w)
        rr = r * r
        sw = math.sin(w) * a * amp
        y1 = y2 = 0.0
        out = [0.0] * n
        for i in range(n):
            y = c2 * y1 - rr * y2 + (E[i] * sw if i < m else 0.0)
            out[i] = y
            y2 = y1
            y1 = y
        c.add(t0, out)


def K(c, t0, amp, freqs, dec):
    B(c, t0, 0.0005, amp * 0.5, hp=2500)
    Mo(c, t0, 0.0004, [[f * c.U(0.96, 1.04), dec * c.U(0.75, 1.25), amp * c.U(0.45, 1)] for f in freqs])


def Th(c, t0, f0, f1, d, amp):
    n = int(d * SR)
    ph = 0.0
    na = max(1, int(0.0005 * SR))
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        f = f1 + (f0 - f1) * math.exp(-t / (0.3 * d))
        ph += TAU2 * f / SR
        a = amp * math.exp(-5 * t / d) * min(1.0, i / na)
        out[i] = a * math.sin(ph)
    c.add(t0, out)


def S(c, t0, d, f0, f1, Q, amp, grit):
    n = int(d * SR)
    rnd = c.rng.random
    x1 = x2 = y1 = y2 = 0.0
    b0 = b2 = a1 = a2 = 0.0
    rg = 1.0
    out = [0.0] * n
    sq = math.sqrt(Q)
    for i in range(n):
        tp = i / SR
        if i % 16 == 0:
            f = f0 * (f1 / f0) ** (tp / d)
            w0 = TAU2 * f / SR
            al = math.sin(w0) / (2 * Q)
            a0 = 1 + al
            b0 = al / a0
            b2 = -al / a0
            a1 = -2 * math.cos(w0) / a0
            a2 = (1 - al) / a0
            rg += (0.4 + rnd() * 1.2 - rg) * 0.5
        z = rnd() * 2 - 1
        x = z * (1 - grit)
        if z > 0.96:
            x += (rnd() * 2 - 1) * grit * 5
        y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2
        x2 = x1
        x1 = x
        y2 = y1
        y1 = y
        if tp < 0.2 * d:
            env = tp / (0.2 * d)
        else:
            u = 1 - (tp - 0.2 * d) / (0.8 * d)
            env = u * math.sqrt(max(u, 0.0))
        out[i] = env * rg * amp * 1.6 * sq * y
    c.add(t0, out)


def Z(c, t0, amp, f0, f1, fT, dur, fm, fmd):
    n = int(dur * SR)
    ph = 0.0
    na = max(1, int(0.002 * SR))
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        f = (f1 + (f0 - f1) * math.exp(-t / fT)) * (1 + fmd * math.sin(TAU2 * fm * t))
        ph += TAU2 * f / SR
        out[i] = amp * math.sin(ph) * math.exp(-5 * t / dur) * min(1.0, i / na)
    c.add(t0, out)


def Ck(c, t0, dur, rate, tau, fLo, fHi, amp, d0, d1):
    n = int(dur * SR)
    out = [0.0] * (n + int(12 * d1 * SR) + 2)
    for i in range(n):
        t = i / SR
        if c.rng.random() < rate * math.exp(-t / tau) / SR:
            f = math.exp(c.U(math.log(fLo), math.log(fHi)))
            a = amp * math.exp(-t / tau) * c.U(0.25, 1) * c.rng.choice((-1, 1))
            dc = c.U(d0, d1)
            w = TAU2 * f / SR
            r = math.exp(-1.0 / (dc * SR))
            for j, v in enumerate(_res(None, int(9 * dc * SR), w, r, a)):
                if i + j < len(out):
                    out[i + j] += v
    c.add(t0, out)


def Rs(x, r):
    n = int((len(x) - 1) / r)
    out = []
    for i in range(n):
        p = i * r
        j = int(p)
        fr = p - j
        out.append(x[j] * (1 - fr) + x[min(j + 1, len(x) - 1)] * fr)
    return out


def Nz(c, t0, dur, typ, fa, fb, Q, amp, atk, dec):
    n = int(dur * SR)
    fc0 = fa
    y = svf_noise(c.rng, n, lambda t: fa * (fb / fa) ** (min(t / dur, 1.0)), Q, typ)
    e = _env(n, atk, dec)
    fc = math.sqrt(fa * fb)
    bw = fc if typ == "LP" else (fc / Q if typ == "BP" else SR / 2 - fc)
    comp = 0.87 * math.sqrt((SR / 2) / bw)
    c.add(t0, [amp * comp * y[i] * e[i] for i in range(n)])


def Sn(c, t0, dur, f0, f1, tau, amp, atk, dec):
    n = int(dur * SR)
    e = _env(n, atk, dec)
    ph = 0.0
    out = [0.0] * n
    for i in range(n):
        f = f1 + (f0 - f1) * math.exp(-(i / SR) / tau)
        ph += TAU2 * f / SR
        out[i] = amp * math.sin(ph) * e[i]
    c.add(t0, out)


# ------------------------------------------------------------------ finishing

def dc_block(x, R):
    y = []
    x1 = y1 = 0.0
    for v in x:
        o = v - x1 + R * y1
        y.append(o)
        x1 = v
        y1 = o
    return y


def normalise(x, peak=1.0):
    m = max(abs(v) for v in x) or 1.0
    return [v * peak / m for v in x]


def fade_out(x, seconds, power=1):
    n = min(len(x), int(seconds * SR))
    for i in range(n):
        k = len(x) - n + i
        g = 1 - (i + 1) / n
        x[k] *= g ** power


def lp1(x, f):
    a = 1 - math.exp(-TAU2 * f / SR)
    y = 0.0
    out = []
    for v in x:
        y += a * (v - y)
        out.append(y)
    return out


def finish_shot(c, length, glue, slap):
    x = dc_block(c.buf, 1 - TAU2 * 25 / SR)
    pk = max(abs(v) for v in x)
    x = [ft(v * glue) for v in normalise(x, 1.0)] if pk > 0 else x
    x = normalise(x, 1.0)
    n = int(length * SR)
    y = x[:] + [0.0] * max(0, n - len(x))
    for d, f, g in slap:
        lx = lp1(x, f)
        off = int(d * SR)
        for i in range(len(lx)):
            if i + off < len(y):
                y[i + off] += g * lx[i]
    y = y[:n]
    fade_out(y, 0.030)
    return normalise(y, PEAK)


def finish_foley(c, length):
    n = int(length * SR)
    x = c.buf[:n] + [0.0] * max(0, n - len(c.buf))
    x = dc_block(x, 1 - TAU2 * 30 / SR)
    fade_out(x, 0.003)
    return normalise(x, 1.0)


# ------------------------------------------------------------------ foley pieces
# Each: name -> (length, builder(c)); `c` is a fresh buffer sharing the file's rng.

def p_rus(c):
    S(c, 0, .25, c.U(700, 900), c.U(1500, 1900), .7, .6, .15)
    S(c, .03, .18, c.U(2500, 3000), c.U(3500, 4200), .9, .25, .3)

def p_magRel(c):
    K(c, .002, 1, [2900, 4300, 6100, 8200], .012)
    Mo(c, .002, .0003, [[c.U(5000, 5400), .05, .06]])
    Th(c, .002, 420, 300, .02, .2)

def p_magOut(c):
    S(c, 0, .15, c.U(1500, 1900), c.U(1100, 1300), 2, .6, .5)
    K(c, .15, .7, [1500, 2600, 3900], .02)
    Th(c, .15, 260, 190, .05, .45)
    Mo(c, .15, .002, [[c.U(380, 450), .035, .35], [c.U(900, 1000), .025, .25]])

def p_magDrop(c):
    b = c.U(.06, .09)
    Th(c, 0, 150, 95, .12, .8)
    Mo(c, 0, .003, [[c.U(480, 560), .04, .4], [c.U(1200, 1400), .025, .25]])
    B(c, 0, .008, .4, lp=1200)
    Th(c, b, 140, 95, .08, .35)
    Mo(c, b, .003, [[c.U(480, 560), .03, .15]])

def p_magIn(c):
    cc = .055
    s = cc + c.U(.028, .045)
    S(c, 0, cc, c.U(1300, 1500), c.U(2000, 2400), 2, .45, .6)
    Th(c, cc, 200, 140, .07, .85)
    Mo(c, cc, .0015, [[c.U(400, 450), .035, .5], [c.U(950, 1050), .028, .45], [c.U(1700, 1800), .02, .35]])
    K(c, cc, .75, [2600, 4100, 5900], .02)
    B(c, cc, .004, .35, lp=3000)
    K(c, s, .55, [3300, 5200, 7400], .012)
    Th(c, s, 320, 240, .03, .25)

def p_slideBack(c):
    e = .07
    K(c, .002, .4, [3500, 5600], .008)
    S(c, .004, .065, c.U(2300, 2700), c.U(3500, 4000), 3, .5, .6)
    Mo(c, e, .0008, [[c.U(1200, 1300), .05, .6], [c.U(2300, 2400), .04, .7],
                     [c.U(3600, 3700), .03, .5], [c.U(5000, 5200), .02, .4]])
    Th(c, e, 300, 220, .04, .3)
    B(c, e, .0015, .4, hp=2000)

def p_slideFwd(c):
    e = .026
    S(c, 0, e, c.U(3400, 3800), c.U(2400, 2800), 3, .45, .5)
    Mo(c, e, .0008, [[c.U(860, 900), .07, .6], [c.U(1620, 1680), .06, .7], [c.U(2700, 2800), .05, .6],
                     [c.U(4250, 4400), .03, .5], [c.U(6100, 6300), .015, .3]])
    Th(c, e, 150, 90, .08, .75)
    B(c, e, .002, .6, hp=1500)

def p_dry(c):
    t = c.U(.012, .018)
    K(c, .001, .25, [3800, 6000], .006)
    B(c, t, .0006, .8, hp=3000)
    Mo(c, t, .0004, [[c.U(2600, 2800), .018, .7], [c.U(4200, 4400), .012, .6],
                     [c.U(6800, 7000), .008, .4], [c.U(1450, 1550), .025, .25]])
    Th(c, t, 380, 300, .02, .25)

def p_hit(c):
    B(c, 0, .0012, 1, hp=3000)
    Mo(c, 0, .0004, [[c.U(1950, 2050), .012, .6], [c.U(3150, 3250), .009, .5], [5200, .006, .4]])
    Th(c, 0, 700, 480, .018, .3)

def p_hitH(c):
    B(c, 0, .0012, 1, hp=3000)
    Mo(c, 0, .0004, [[c.U(1950, 2050), .012, .5], [c.U(3150, 3250), .009, .4]])
    Mo(c, .003, .0003, [[c.U(2950, 3050), .09, .6], [c.U(4650, 4750), .06, .45], [c.U(7250, 7350), .03, .3]])
    Th(c, 0, 500, 300, .03, .4)

def p_latch(c):
    K(c, .002, .8, [1800, 3000, 4600], .015)
    Th(c, .002, 200, 130, .05, .6)

def p_shellIn(c):
    K(c, 0, .6, [2600, 4200], .012)
    Mo(c, 0, .002, [[c.U(700, 800), .04, .5], [c.U(1500, 1700), .03, .4]])
    Th(c, 0, 230, 150, .04, .55)

def p_rnd(c):
    K(c, .001, .6, [3400, 5200, 7000], .008)
    Mo(c, 0, .0005, [[c.U(1500, 1700), .015, .35]])
    Th(c, 0, 330, 260, .02, .2)

def p_pumpBack(c):
    M(c, 0, .20, [900, 1800, 3000, 4600], .012)
    Th(c, 0, 200, 140, .04, .4)
    B(c, 0, .002, .4, hp=1800)

def p_pumpFwd(c):
    M(c, 0, .22, [700, 1500, 2600, 4200], .014)
    Th(c, 0, 160, 90, .07, .7)
    B(c, 0, .002, .5, hp=1500)

def p_boltUp(c):
    K(c, 0, .7, [2200, 3600, 5200], .012)
    Th(c, 0, 240, 180, .03, .4)

def p_boltBack(c):
    M(c, 0, .16, [800, 1700, 2900, 4400], .012)
    Th(c, 0, 210, 150, .04, .4)
    B(c, 0, .002, .4, hp=1800)

def p_boltFwd(c):
    M(c, 0, .18, [700, 1500, 2600, 4200], .014)
    Th(c, 0, 160, 90, .07, .7)
    B(c, 0, .002, .5, hp=1500)

def p_boltDown(c):
    K(c, 0, .9, [2000, 3300, 4800], .014)
    Th(c, 0, 170, 100, .06, .7)
    Mo(c, 0, .002, [[c.U(800, 900), .05, .5], [c.U(1700, 1800), .04, .5]])

def p_cylOpen(c):
    K(c, .002, .8, [2800, 4400, 6300], .012)
    S(c, .01, .06, c.U(1800, 2200), c.U(1200, 1500), 2, .5, .5)
    Mo(c, .07, .002, [[c.U(1000, 1100), .05, .6], [c.U(2300, 2500), .035, .5]])
    Th(c, .07, 260, 180, .05, .5)

def p_ejectRod(c):
    S(c, 0, .12, 1400, 2400, 2, .5, .6)
    t = .14
    for i in range(6):
        Mo(c, t, .0006, [[c.U(3300, 3700), .03, .6], [c.U(5200, 5800), .02, .4]], 1 - .1 * i)
        Th(c, t, 180, 120, .03, .3)
        t += c.U(.05, .09)

def p_cylClose(c):
    K(c, 0, .9, [2400, 3900, 5600], .015)
    Mo(c, 0, .002, [[c.U(850, 950), .05, .7], [c.U(1800, 1900), .04, .6], [c.U(3000, 3100), .03, .4]])
    Th(c, 0, 170, 100, .07, .7)
    for t in (.08, .12, .17, .23, .30, .38):
        K(c, t, .2, [4200], .004)

def p_ventHiss(c):
    B(c, 0, .07, .7, hp=3000, lp=9000)

def p_cellOut(c):
    Th(c, 0, 200, 120, .05, .7)
    K(c, 0, .7, [2000, 3400, 5400], .015)
    Mo(c, 0, .002, [[c.U(580, 620), .05, .6]])

def p_cellIn(c):
    Th(c, 0, 150, 90, .07, .85)
    K(c, 0, .8, [1800, 3000, 4800], .02)

def p_chargeWhine(c):
    Z(c, 0, .5, 300, 2400, .3, .75, 6, .02)

def p_readyDing(c):
    Z(c, 0, .5, 1900, 1900, 1, .35, 0, 0)
    Z(c, .01, .25, 2850, 2850, 1, .30, 0, 0)
    K(c, 0, .4, [3000, 4800], .008)

def p_rocketSlide(c):
    S(c, 0, .8, c.U(600, 800), c.U(1100, 1400), 1.2, .55, .55)
    Mo(c, 0, .003, [[c.U(380, 420), .08, .4]])
    Th(c, .80, 120, 70, .1, .9)
    K(c, .80, .7, [1500, 2400, 3800], .02)
    Mo(c, .80, .003, [[c.U(380, 420), .08, .6], [c.U(900, 1000), .05, .5]])

def p_breechLock(c):
    K(c, 0, .9, [2200, 3600, 5400], .015)
    Th(c, 0, 150, 80, .08, .8)
    Mo(c, 0, .002, [[c.U(800, 900), .06, .7], [c.U(1700, 1800), .045, .6]])
    K(c, .18, .6, [3000, 4800], .01)

PIECES = {
    "rus": (.30, p_rus), "magRel": (.09, p_magRel), "magOut": (.26, p_magOut), "magDrop": (.25, p_magDrop),
    "magIn": (.30, p_magIn), "slideBack": (.20, p_slideBack), "slideFwd": (.24, p_slideFwd),
    "dry": (.09, p_dry), "hit": (.06, p_hit), "hitH": (.22, p_hitH),
    "latch": (.15, p_latch), "shellIn": (.15, p_shellIn), "rnd": (.08, p_rnd), "pumpBack": (.20, p_pumpBack),
    "pumpFwd": (.24, p_pumpFwd), "boltUp": (.12, p_boltUp), "boltBack": (.24, p_boltBack),
    "boltFwd": (.24, p_boltFwd), "boltDown": (.22, p_boltDown), "cylOpen": (.30, p_cylOpen),
    "ejectRod": (.80, p_ejectRod), "cylClose": (.50, p_cylClose), "ventHiss": (.50, p_ventHiss),
    "cellOut": (.30, p_cellOut), "cellIn": (.30, p_cellIn), "chargeWhine": (.75, p_chargeWhine),
    "readyDing": (.35, p_readyDing), "rocketSlide": (.85, p_rocketSlide), "breechLock": (.30, p_breechLock),
}


def piece(c, name):
    length, fn = PIECES[name]
    sub = Ctx("x", length)
    sub.rng = c.rng
    fn(sub)
    return finish_foley(sub, length)


# ------------------------------------------------------------------ shots

def shot_pistol(c):
    U = c.U
    C(c, 0, .9, U(.0004, .0006))
    N(c, 0, .8, .0003, U(.004, .007), 7000, 3500, .01, .7, "HP")
    N(c, 0, .95, .0008, U(.024, .034), U(1600, 2000), 500, .03, 1, "BP")
    T(c, 0, .95, .001, U(.03, .04), U(180, 205), 60, .025, 2.6)
    M(c, U(.012, .02), .13, [2300, 3700, 5900], .006)
    N(c, .005, .22, .004, .09, 2500, 300, .12, .6, "LP")
    T(c, .004, .16, .01, .12, 75, 45, .1, 1)

def shot_revolver(c):
    U = c.U
    C(c, 0, .95, U(.0005, .0007))
    N(c, 0, .8, .0003, U(.005, .008), 6500, 3000, .01, .7, "HP")
    N(c, 0, 1, .0008, U(.05, .065), U(1100, 1400), 350, .04, .9, "BP")
    T(c, 0, 1, .001, U(.07, .09), U(130, 150), 48, .035, 3.2)
    T(c, 0, .35, .001, .04, 210, 70, .03, 2, "tri")
    N(c, .008, .35, .006, .22, 1800, 220, .25, .6, "LP")
    T(c, .008, .25, .02, .25, 58, 38, .18, 1)
    M(c, .17, .10, [1800, 2900, 4300], .007)

def shot_smg(c):
    U = c.U
    C(c, 0, .85, U(.0003, .0005))
    N(c, 0, .8, .0003, U(.003, .005), 7500, 4000, .01, .7, "HP")
    N(c, 0, .95, .0006, U(.018, .026), U(1800, 2300), 600, .025, 1, "BP")
    T(c, 0, .9, .001, U(.02, .03), U(200, 240), 70, .02, 2.2)
    M(c, U(.008, .012), .10, [2600, 4100, 6200], .005)
    N(c, .004, .18, .003, .05, 2800, 400, .08, .6, "LP")
    T(c, .004, .12, .008, .06, 90, 55, .06, 1)

def shot_shotgun(c):
    U = c.U
    N(c, 0, 1, .0004, U(.008, .012), 5500, 2000, .02, .6, "HP")
    N(c, 0, 1, .001, U(.07, .09), U(900, 1200), 250, .06, .8, "BP")
    T(c, 0, 1, .001, U(.09, .12), U(110, 130), 40, .04, 3.5)
    T(c, 0, .4, .001, .05, 180, 60, .04, 2, "tri")
    N(c, .01, .5, .008, .30, 1500, 150, .3, .5, "LP")
    T(c, .01, .3, .02, .35, 50, 32, .25, 1)
    M(c, .46, .20, [900, 1800, 3000, 4600], .012); Th(c, .46, 200, 140, .04, .4); B(c, .46, .002, .4, hp=1800)
    M(c, .62, .22, [700, 1500, 2600, 4200], .014); Th(c, .62, 160, 90, .07, .7); B(c, .62, .002, .5, hp=1500)

def shot_ar(c):
    U = c.U
    C(c, 0, .95, U(.0005, .0007))
    N(c, 0, .8, .0003, U(.005, .007), 7000, 3000, .01, .7, "HP")
    N(c, 0, 1, .0008, U(.035, .045), U(1300, 1600), 400, .035, .9, "BP")
    T(c, 0, 1, .001, U(.045, .055), U(140, 160), 50, .03, 3)
    T(c, 0, .3, .001, .03, 220, 80, .03, 2, "tri")
    M(c, U(.013, .018), .12, [1900, 3100, 4600], .006)
    N(c, .006, .3, .005, .16, 2000, 250, .2, .6, "LP")
    T(c, .006, .2, .015, .2, 62, 40, .15, 1)

def shot_sniper(c):
    U = c.U
    C(c, 0, 1, U(.0007, .0009))
    N(c, 0, .8, .0003, U(.006, .008), 6000, 2500, .012, .7, "HP")
    N(c, 0, 1, .001, U(.08, .10), U(800, 1000), 250, .06, .8, "BP")
    T(c, 0, 1, .001, U(.10, .13), U(100, 120), 38, .045, 3.8)
    T(c, 0, .4, .001, .05, 160, 55, .04, 2, "tri")
    N(c, .01, .55, .01, .45, 1400, 120, .4, .5, "LP")
    T(c, .01, .3, .03, .5, 45, 30, .35, 1)
    M(c, .55, .14, [800, 1600, 2800, 4400], .012); Th(c, .55, 220, 150, .04, .4)
    M(c, .80, .16, [700, 1500, 2600, 4200], .014); Th(c, .80, 170, 90, .07, .7)

def shot_plasma(c):
    Z(c, 0, .9, 2400, 420, .045, .30, 53, .35)
    Z(c, 0, .5, 4800, 900, .03, .20, 0, 0)
    T(c, 0, .8, .001, .07, 150, 60, .03, 2)
    N(c, 0, .4, .001, .04, 6000, 1500, .04, 1.5, "BP")
    N(c, .02, .25, .004, .18, 3500, 600, .15, 2, "BP")

def shot_rocket_launch(c):
    T(c, 0, 1, .001, .14, 95, 38, .06, 3.5)
    N(c, 0, .9, .002, .12, 2500, 300, .1, .7, "BP")
    W(c, .03, .8, .10, .35, 500, 3000, .35, 1.2, "BP")
    N(c, .03, .5, .02, .30, 1200, 150, .3, .5, "LP")
    T(c, .01, .4, .02, .25, 60, 40, .2, 1)

SHOTS = {
    # name: (length, glue, builder, slapback)
    "pistol_shot": (0.60, 1.6, shot_pistol, [(.075, 2000, .22), (.16, 1500, .12), (.29, 1000, .06)]),
    "revolver_shot": (0.90, 1.9, shot_revolver, [(.075, 2000, .26), (.16, 1500, .15), (.29, 1000, .08)]),
    "smg_shot": (0.30, 1.5, shot_smg, [(.075, 2000, .14), (.14, 1500, .07)]),
    "shotgun_shot": (1.00, 2.0, shot_shotgun,
                     [(.075, 2000, .28), (.16, 1500, .16), (.29, 1000, .09), (.45, 900, .05)]),
    "ar_shot": (0.45, 1.8, shot_ar, [(.075, 2000, .18), (.16, 1500, .10), (.29, 1000, .05)]),
    "sniper_shot": (1.60, 2.0, shot_sniper, [(.12, 2000, .30), (.26, 1400, .18), (.48, 900, .10), (.85, 700, .05)]),
    "plasma_shot": (0.40, 1.4, shot_plasma, [(.06, 3000, .12)]),
    "rocket_launch": (1.20, 1.8, shot_rocket_launch, [(.10, 1500, .15), (.25, 1000, .08)]),
}


def make_shot(name):
    length, glue, fn, slap = SHOTS[name]
    c = Ctx(name, length + 0.5)
    fn(c)
    return finish_shot(c, length, glue, slap)


def make_rocket_explode():
    name = "rocket_explode"
    c = Ctx(name, 1.8)
    T(c, 0, 1, .002, .35, 80, 28, .12, 4)
    T(c, 0, .5, .002, .25, 160, 50, .10, 3, "tri")
    N(c, 0, 1, .001, .30, 2200, 150, .15, .6, "LP")
    N(c, 0, .7, .0005, .01, 7000, 3000, .01, .7, "HP")
    N(c, .03, .6, .01, .80, 900, 120, .7, .5, "LP")
    Ck(c, .25, 1.2, 90, .4, 1500, 6000, .2, .0007, .003)
    x = c.buf[:int(1.8 * SR)]
    x = normalise(x, 1.0)
    fade_out(x, 0.12 * 1.8, power=2)
    return normalise(x, PEAK)


def make_rocket_loop():
    name = "rocket_loop"
    c = Ctx(name, 1.0)
    L = SR
    X = int(0.04 * SR)
    n = L + X
    bp = svf_noise(c.rng, n, lambda t: 1100, .8, "BP")
    lp = svf_noise(c.rng, n, lambda t: 250, 0.7071, "LP")
    x = []
    for i in range(n):
        t = i / SR
        m = 1 + .25 * math.sin(TAU2 * 23 * t) + .15 * math.sin(TAU2 * 37 * t)
        x.append((.8 * bp[i] + .6 * lp[i]) * m)
    out = []
    for i in range(L):
        if i < X:
            w = i / X
            out.append(x[i] * w + x[L + i] * (1 - w))
        else:
            out.append(x[i])
    out = dc_block(out, 1 - TAU2 * 20 / SR)
    return normalise(out, PEAK)


# ------------------------------------------------------------------ reloads
# (piece, start time, gain, rate)
def R(piece_name, t, g, rate=None):
    return (piece_name, t, g, rate)

RELOADS = {
    "reload_pistol": (1.30, [R("rus", 0, .06), R("magRel", .12, .16), R("magOut", .16, .20), R("magDrop", .48, .06, "d"),
                             R("magIn", .70, .26), R("slideBack", .96, .24), R("slideFwd", 1.06, .25)]),
    "reload_revolver": (2.60, [R("cylOpen", .20, .24), R("ejectRod", .60, .20)] +
                        [R("rnd", t, .20) for t in (1.30, 1.42, 1.54, 1.66, 1.78, 1.90)] +
                        [R("cylClose", 2.05, .26)]),
    "reload_smg": (1.70, [R("rus", 0, .06), R("magRel", .15, .16), R("magOut", .20, .20), R("magDrop", .55, .06, "d"),
                          R("magIn", .95, .26), R("slideBack", 1.30, .24), R("slideFwd", 1.40, .25)]),
    "reload_shotgun": (3.20, [R("rus", 0, .06), R("latch", .12, .16)] +
                       [R("shellIn", t, .22) for t in (.45, .83, 1.21, 1.59, 1.97, 2.35)] +
                       [R("pumpBack", 2.62, .24), R("pumpFwd", 2.80, .25)]),
    "reload_ar": (2.00, [R("rus", 0, .06), R("magRel", .20, .16), R("magOut", .26, .20), R("magDrop", .80, .06, "d"),
                         R("magIn", 1.145, .26), R("slideBack", 1.47, .24), R("slideFwd", 1.574, .25)]),
    "reload_sniper": (3.00, [R("boltUp", .20, .22), R("boltBack", .45, .24), R("magRel", .85, .16),
                             R("magOut", .90, .20), R("magDrop", 1.30, .06, "d"), R("magIn", 1.75, .26),
                             R("boltFwd", 2.20, .25), R("boltDown", 2.50, .26)]),
    "reload_plasma": (2.20, [R("ventHiss", .10, .30), R("cellOut", .15, .40), R("cellIn", 1.00, .45),
                             R("chargeWhine", 1.05, .20), R("readyDing", 1.80, .30)]),
    "reload_rocket": (2.80, [R("rus", 0, .06), R("latch", .20, .30), R("rocketSlide", .60, .35),
                             R("breechLock", 2.30, .35)]),
}


def make_reload(name):
    length, events = RELOADS[name]
    c = Ctx(name, length)
    cache = {}
    for pn, t, g, rate in events:
        if pn not in cache:
            cache[pn] = None
        p = piece(c, pn)
        if rate == "d":
            p = Rs(p, c.U(.9, 1.1))
        c.add(t, p, g)
    x = c.buf[:int(length * SR)]
    fade_out(x, 0.003)
    return normalise(x, PEAK)


# ------------------------------------------------------------------ other

def make_other(name):
    c = Ctx(name, 0.6)
    U = c.U
    if name == "empty_click":
        return normalise(piece(c, "dry"), PEAK)
    if name == "hit_tick":
        return normalise(piece(c, "hit"), PEAK)
    if name == "hit_head":
        return normalise(piece(c, "hitH"), PEAK)
    if name == "equip_light":
        K(c, 0, .7, [2600, 4200], .01)
        S(c, .01, .12, U(2000, 2400), U(3000, 3400), 2, .4, .4)
        Th(c, .12, 200, 140, .04, .4)
        K(c, .13, .5, [3000, 4800], .008)
        return normalise(finish_foley(c, .25), PEAK)
    if name == "equip_heavy":
        S(c, 0, .2, U(900, 1200), U(1500, 1900), 1.5, .55, .5)
        K(c, .2, .8, [1600, 2600, 4000], .02)
        Th(c, .2, 180, 100, .07, .8)
        K(c, .26, .5, [2800, 4400], .01)
        return normalise(finish_foley(c, .40), PEAK)
    if name == "equip_plasma":
        Z(c, 0, .5, 400, 1800, .12, .25, 0, 0)
        K(c, .30, .5, [2000, 3400], .01)
        Z(c, .30, .3, 2400, 2400, 1, .08, 0, 0)
        return normalise(finish_foley(c, .45), PEAK)
    if name == "impact_concrete":
        c = Ctx(name, .37)
        fb = c.U(.85, 1.2)
        Nz(c, 0, .016, "HP", 3600, 3600, .7, 1, .0002, .0018)
        Nz(c, 0, .15, "BP", 2700 * fb, 1100, 1, .7, .0004, .022)
        Sn(c, 0, .10, 190 * fb, 90, .02, .3, .0005, .022)
        Ck(c, .012, .30, c.U(110, 170), .08, 2000, 7000, .22, .0007, .003)
        Nz(c, .004, .30, "HP", 4200, 4200, .7, .07, .012, .07)
        x = c.buf[:int(.37 * SR)]
        x = normalise(x, 1.0)
        fade_out(x, .12 * .37, power=2)
        return normalise(x, PEAK)
    raise KeyError(name)


OTHERS = ["empty_click", "equip_light", "equip_heavy", "equip_plasma", "hit_tick", "hit_head", "impact_concrete"]
ALL = list(SHOTS) + ["rocket_explode", "rocket_loop"] + list(RELOADS) + OTHERS
LENGTHS = {n: v[0] for n, v in SHOTS.items()}
LENGTHS.update({n: v[0] for n, v in RELOADS.items()})
LENGTHS.update({"rocket_explode": 1.8, "rocket_loop": 1.0, "empty_click": .09, "equip_light": .25,
                "equip_heavy": .40, "equip_plasma": .45, "hit_tick": .06, "hit_head": .22,
                "impact_concrete": .37})


def render(name):
    if name in SHOTS:
        return make_shot(name)
    if name == "rocket_explode":
        return make_rocket_explode()
    if name == "rocket_loop":
        return make_rocket_loop()
    if name in RELOADS:
        return make_reload(name)
    return make_other(name)


def write(name, x):
    wav = os.path.join(OUT, name + ".wav")
    ogg = os.path.join(OUT, name + ".ogg")
    a = array.array("h", [max(-32767, min(32767, int(round(v * 32767)))) for v in x])
    with wave.open(wav, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(a.tobytes())
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-ac", "1", "-ar", "44100",
                    "-c:a", "libvorbis", "-q:a", "4", ogg], check=True)
    os.remove(wav)
    return ogg


def main():
    os.makedirs(OUT, exist_ok=True)
    names = sys.argv[1:] or ALL
    for name in names:
        x = render(name)
        want = LENGTHS[name]
        write(name, x)
        print(f"{name}: {len(x) / SR:.4f} s (spec {want}), peak {max(abs(v) for v in x):.3f}", flush=True)


if __name__ == "__main__":
    main()
