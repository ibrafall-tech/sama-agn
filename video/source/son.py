"""Music and sound effects for the video, synthesised from scratch (no samples, no rights to clear).
Usage: python son.py sons.json duree sortie.wav"""
import json, sys, wave
import numpy as np

SR = 48000
sons = json.load(open(sys.argv[1], encoding="utf-8"))
DUREE = float(sys.argv[2])
N = int(SR * (DUREE + 0.5))
rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N)

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def ajoute(sig, t, vol=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N: return
    sig = sig[: N - i]
    L[i:i + len(sig)] += sig * vol * np.sqrt(0.5 * (1 - pan))
    R[i:i + len(sig)] += sig * vol * np.sqrt(0.5 * (1 + pan))
def tps(d): return np.arange(int(d * SR)) / SR
def bruit(d): return rng.standard_normal(int(d * SR))
def passe_bas(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.zeros_like(x); acc = 0.0
    for i in range(len(x)): acc = (1 - a) * x[i] + a * acc; y[i] = acc
    return y
def passe_bande(x, fc, q=2.0):
    # simple biquad band-pass
    w = 2 * np.pi * fc / SR; al = np.sin(w) / (2 * q)
    b0, b2 = al, -al; a0, a1, a2 = 1 + al, -2 * np.cos(w), 1 - al
    y = np.zeros_like(x); x1 = x2 = y1 = y2 = 0.0
    for i in range(len(x)):
        v = (b0 * x[i] + b2 * x2 - a1 * y1 - a2 * y2) / a0
        x2, x1, y2, y1 = x1, x[i], y1, v; y[i] = v
    return y

# ── Instruments ──
def marimba(m, d=1.2):
    f = hz(m); t = tps(d)
    att = np.minimum(t / 0.003, 1)
    s = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.42) + 0.22 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t / 0.06) + 0.05 * np.sin(2 * np.pi * 9.8 * f * t) * np.exp(-t / 0.015)
    return s * att
def basse(m, d=0.55):
    f = hz(m); t = tps(d)
    s = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)
    return s * np.minimum(t / 0.01, 1) * np.exp(-t / 0.35)
def nappe(ms, d):
    t = tps(d); s = np.zeros_like(t)
    for m in ms:
        f = hz(m); s += np.sin(2 * np.pi * f * t) + 0.18 * np.sin(2 * np.pi * 2.002 * f * t)
    env = np.minimum(t / 0.6, 1) * np.minimum((d - t) / 0.6, 1)
    return s * env / len(ms)
def kick():
    t = tps(0.35); f = 120 * np.exp(-t / 0.05) + 45
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.12)
def shaker():
    x = passe_bande(bruit(0.07), 7000, 1.2); t = tps(0.07)
    return x * np.exp(-t / 0.018) * np.minimum(t / 0.004, 1)
def tic():
    t = tps(0.03); return np.sin(2 * np.pi * 2600 * t) * np.exp(-t / 0.006)

# ── Musique ──
BPM = 100; TEMPS = 60 / BPM; MES = 4 * TEMPS
DEPART = 10.25  # le groove démarre quand la mangue tombe dans l'assiette
ACC = [  # Fmaj7, Dm7, Bbmaj7, C(add9)
    [53, 57, 60, 64], [50, 53, 57, 60], [46, 50, 53, 57], [48, 52, 55, 62],
]
MOTIF = [0, 2, 1, 3, 2, 0, 3, 1]
FIN_GROOVE = 107.0
k = -int(np.ceil(DEPART / MES))
while True:
    t_mes = DEPART + k * MES
    if t_mes >= FIN_GROOVE: break
    acc = ACC[k % 4]
    intro = t_mes < DEPART - 0.01
    for i, idx in enumerate(MOTIF):
        t = t_mes + i * TEMPS / 2
        if t < 0 or t >= FIN_GROOVE: continue
        if intro and i % 2: continue  # intro : plus clairsemé
        m = acc[idx] + 12 + (12 if (i == 7 and not intro) else 0)
        ajoute(marimba(m), t, 0.16 if intro else 0.20, pan=(-0.35 if i % 2 else 0.35))
    if t_mes >= 0:
        ajoute(nappe(acc, MES + 0.4), max(t_mes, 0), 0.05 if intro else 0.07)
    if not intro:
        ajoute(basse(acc[0] - 12), t_mes, 0.42)
        ajoute(basse(acc[0] - 12, 0.4), t_mes + 1.5 * TEMPS, 0.28)
        ajoute(basse(acc[0] - 12), t_mes + 2 * TEMPS, 0.36)
        for b in range(4):
            ajoute(kick(), t_mes + b * TEMPS, 0.30 if b % 2 == 0 else 0.0)
            ajoute(shaker(), t_mes + b * TEMPS + TEMPS / 2, 0.05)
            ajoute(shaker(), t_mes + b * TEMPS + TEMPS * 0.75, 0.025)
    k += 1
# l'horloge du midi pendant le problème
t = 0.3
while t < 7.6:
    ajoute(tic(), t, 0.10, pan=0.2); t += TEMPS
# accord final qui résonne
for j, m in enumerate([53, 57, 60, 64, 67, 72]):
    ajoute(marimba(m + 12, 3.5), FIN_GROOVE + 0.04 * j, 0.15, pan=(j % 2 - 0.5) * 0.6)
ajoute(nappe([41, 53, 57, 60, 64], 4.0), FIN_GROOVE, 0.10)

# ── Bruitages ──
def sfx(type_):
    if type_ == "tap":
        t = tps(0.05); return 0.9 * np.sin(2 * np.pi * 1500 * t) * np.exp(-t / 0.008) + 0.3 * passe_bande(bruit(0.05), 4000) * np.exp(-t / 0.005)
    if type_ == "touche":
        t = tps(0.025); f = rng.uniform(2600, 3400)
        return 0.5 * np.sin(2 * np.pi * f * t) * np.exp(-t / 0.004) + 0.25 * passe_bande(bruit(0.025), 5000) * np.exp(-t / 0.003)
    if type_ == "pop":
        t = tps(0.12); f = 450 + 700 * (1 - np.exp(-t / 0.03))
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.04) * np.minimum(t / 0.002, 1)
    if type_ in ("whoosh", "glisse"):
        d = 0.55; t = tps(d); x = bruit(d)
        y = passe_bande(x, 900, 0.8) * 0.6 + passe_bande(x, 2500, 1.0) * 0.4
        env = np.sin(np.pi * np.minimum(t / d, 1)) ** 2
        return y * env * 0.9
    if type_ == "rature":
        d = 0.32; t = tps(d); y = passe_bande(bruit(d), 2200, 1.5)
        return y * (0.6 + 0.4 * np.sin(2 * np.pi * 18 * t)) * np.sin(np.pi * t / d)
    if type_ == "plop":
        t = tps(0.25); f = 320 * np.exp(-t / 0.06) + 110
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.08)
    if type_ in ("ding", "ding2"):
        base = 1318.5 if type_ == "ding" else 1760.0
        t = tps(1.6)
        return (np.sin(2 * np.pi * base * t) * np.exp(-t / 0.55) + 0.5 * np.sin(2 * np.pi * base * 1.5 * t) * np.exp(-t / 0.35) + 0.2 * np.sin(2 * np.pi * base * 2.76 * t) * np.exp(-t / 0.12)) * np.minimum(t / 0.002, 1)
    if type_ == "notif":
        t = tps(1.2); a = np.sin(2 * np.pi * 880 * t) * np.exp(-t / 0.3); b = np.sin(2 * np.pi * 1318.5 * t) * np.exp(-t / 0.4)
        out = np.zeros(int(1.4 * SR)); out[: len(a)] += a; out[int(0.14 * SR): int(0.14 * SR) + len(b)] += b
        return out
    if type_ == "coche":
        t = tps(0.08); return np.sin(2 * np.pi * 2200 * t) * np.exp(-t / 0.012) * 0.7 + 0.4 * np.sin(2 * np.pi * 3300 * t) * np.exp(-t / 0.02)
    if type_ == "imprime":
        d = 0.8; t = tps(d); y = passe_bas(bruit(d), 1800)
        return y * np.sin(np.pi * t / d) * 2.2
    return np.zeros(10)

VOL = {"tap": 0.45, "touche": 0.16, "pop": 0.30, "whoosh": 0.22, "glisse": 0.20, "rature": 0.16, "plop": 0.55, "ding": 0.32, "ding2": 0.24, "notif": 0.40, "coche": 0.22, "imprime": 0.25}
for s in sons:
    ajoute(sfx(s["type"]), s["t"], VOL.get(s["type"], 0.3), pan=rng.uniform(-0.15, 0.15))

# ── Réverbération légère, fondus, limiteur ──
ir_t = np.arange(int(0.9 * SR)) / SR
ir = rng.standard_normal(len(ir_t)) * np.exp(-ir_t / 0.22); ir[0] = 0
def conv(x):
    n = 1 << int(np.ceil(np.log2(len(x) + len(ir))))
    return np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[: len(x)]
L = L + 0.06 * conv(L); R = R + 0.06 * conv(R)
t = np.arange(N) / SR
env = np.minimum(t / 0.4, 1) * np.clip((DUREE - t) / 2.6, 0, 1)
L *= env; R *= env
pic = max(np.abs(L).max(), np.abs(R).max())
L = np.tanh(L / pic * 1.3) / np.tanh(1.3) * 0.89; R = np.tanh(R / pic * 1.3) / np.tanh(1.3) * 0.89
pcm = (np.stack([L, R], 1) * 32767).astype(np.int16)
with wave.open(sys.argv[3], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print("son :", round(N / SR, 1), "s ·", len(sons), "bruitages")
