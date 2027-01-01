# Sonido del reel: música con ritmo sintetizada aquí y efectos con grabaciones reales CC0 (efectos.py).
# Uso: python sonido.py <escenas.json> <salida.wav>   escenas: {"total", "escenas": [{"a","d","amb":[...]}], "pops": [...]}
import json, sys, wave
import numpy as np

SR = 44100
d = json.load(open(sys.argv[1])); total = d["total"]; N = int(total * SR)
mix = np.zeros(N)
rng = np.random.default_rng(3)
t_ = lambda dur: np.arange(int(dur * SR)) / SR

def pon(x, en, vol=1.0):
    i = int(max(en, 0) * SR)
    if i < N:
        x = x[: N - i]; mix[i:i + len(x)] += x * vol

def filtro(x, bajo=0, alto=20000):  # paso banda por FFT
    f = np.fft.rfftfreq(len(x), 1 / SR); X = np.fft.rfft(x)
    X *= 1 / (1 + (f / max(alto, 1)) ** 6)
    if bajo: X *= 1 - 1 / (1 + (f / bajo) ** 6)
    return np.fft.irfft(X, len(x))

def ruido(dur, bajo, alto): return filtro(rng.standard_normal(int(dur * SR)), bajo, alto)
def nota(f, dur, caida, arm=(1, .4, .2)):
    t = t_(dur); x = sum(a * np.sin(2 * np.pi * f * (k + 1) * t) for k, a in enumerate(arm))
    return x * np.exp(-t * caida) * np.minimum(1, t * 300)

def whoosh():
    t = t_(.55); return ruido(.55, 600, 6000) * np.sin(np.pi * np.clip(t / .55, 0, 1)) ** 3
def golpe():
    t = t_(1.1); return np.sin(2 * np.pi * (62 * t - 14 * t * t)) * np.exp(-t * 4) + ruido(1.1, 0, 700) * np.exp(-t * 14) * .7
def subida(dur):
    t = t_(dur); return (ruido(dur, 1200, 9000) * .6 + np.sin(2 * np.pi * (200 * t + 260 * t * t / dur)) * .25) * (t / dur) ** 2
def pop(f): t = t_(.14); return np.sin(2 * np.pi * (f * t + 900 * t * t)) * np.exp(-t * 32)
def moneda(): return nota(1975, .5, 9) * .6 + np.pad(nota(2637, .45, 9), (int(.05 * SR), 0))[: int(.5 * SR)] * .6
def brillo():
    x = np.zeros(int(1.4 * SR))
    for k, f in enumerate([1047, 1319, 1568, 2093, 2637]):
        n = nota(f, .7, 6); i = int(k * .09 * SR); x[i:i + len(n)] += n[: len(x) - i]
    return x
def viento(dur):
    t = t_(dur); return ruido(dur, 180, 900) * (.6 + .4 * np.sin(2 * np.pi * .45 * t) * np.sin(2 * np.pi * .17 * t + 1)) * np.minimum(1, t * 3) * np.minimum(1, (dur - t) * 3)
def fuego(dur):
    x = ruido(dur, 0, 500) * .35
    for _ in range(int(dur * 14)):
        n = ruido(.02, 1500, 8000) * np.exp(-t_(.02) * 260); i = rng.integers(0, len(x) - len(n)); x[i:i + len(n)] += n * rng.uniform(.3, 1.2)
    return x

# música: 112 pulsos por minuto; en menor mientras hace frío y en mayor cuando entra en calor
paso = 60 / 112
calor = next((e["a"] for e in d["escenas"] if "calor" in e.get("amb", [])), total)
menor = [[220.0, 261.6, 329.6], [174.6, 220.0, 261.6], [196.0, 246.9, 293.7], [164.8, 196.0, 246.9]]
mayor = [[261.6, 329.6, 392.0], [196.0, 246.9, 293.7], [220.0, 261.6, 329.6], [174.6, 220.0, 261.6]]
musica = np.zeros(N); guardado = mix; mix = musica
for b in range(int(total / paso) + 1):
    en = b * paso; ac = (mayor if en >= calor else menor)[(b // 4) % 4]
    k = t_(.25); pon(np.sin(2 * np.pi * (55 * k + 45 * (1 - np.exp(-k * 30)) / 30)) * np.exp(-k * 16), en, .55)   # bombo
    pon(ruido(.07, 6000, 16000) * np.exp(-t_(.07) * 70), en + paso / 2, .16)                                      # platillo
    if b % 2: pon(ruido(.16, 900, 5000) * np.exp(-t_(.16) * 30), en, .22)                                         # palmada
    pon(nota(ac[0] / 2, paso * .9, 4, (1, .3)), en, .3)                                                           # bajo
    for j in range(2): pon(nota(ac[(b * 2 + j) % 3] * 2, .4, 9), en + j * paso / 2, .09)                          # arpegio
mix = guardado
musica *= np.minimum(1, t_(total)[:N] * 1.2) * np.minimum(1, (total - t_(total)[:N]) * 1.0)

def sinteticos():
    """Efectos fabricados de antes: quedan de reserva por si fallan las grabaciones."""
    for i, e in enumerate(d["escenas"]):
        a, dur, amb = e["a"], e["d"], e.get("amb", [])
        if i: pon(whoosh(), a - .28, .45)
        if "golpe" in amb: pon(golpe(), a, .8)
        if "viento" in amb: pon(viento(dur), a, .9)
        if "calor" in amb: pon(fuego(dur), a, .25)
        if "subida" in amb: pon(subida(1.3), a - 1.3, .5)
        if "caida" in amb: pon(golpe(), a + .55, .6); pon(brillo(), a + dur * .65, .18)
        if "monedas" in amb:
            for k in range(min(3, int(dur / .32))): pon(moneda(), a + .4 + k * .32 + rng.uniform(0, .1), .12)
        if "fiesta" in amb: pon(golpe(), a + .05, .5); pon(brillo(), a + .15, .35)
    for k, x in enumerate(d.get("pops", [])): pon(pop(420 + 90 * (k % 4)), x, .5)

try:
    from efectos import efectos
    mix += efectos(d)
except Exception as ex:  # noqa: BLE001 — el reel diario no se queda sin publicar por un sonido
    print("::warning::Efectos reales no disponibles, se usan los sintéticos:", repr(ex)[:200], file=sys.stderr)
    sinteticos()

def graba(ruta, x):
    x = np.tanh(x * .9)
    with wave.open(ruta, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32000).astype("<i2").tobytes())
graba(sys.argv[2], mix)
graba(sys.argv[2].replace(".wav", "-musica.wav"), musica * .6)
