# Efectos de los reels con grabaciones reales (scripts/redes/sonidos, CC0): cada dibujo suena a lo que se ve y justo cuando aparece.
# Lo usa sonido.py. Qué suena en cada dibujo se decide en sonidos/dibujos.txt.
import subprocess
from pathlib import Path
import numpy as np

SR = 44100
AQUI = Path(__file__).resolve().parent / "sonidos"
# Volumen en dB de los que ya aprobó el autor; el resto se iguala solo a lo que se oye en un móvil
DB = {"cambio1": -13, "cambio2": -13, "cambio3": -13, "viento": -15, "fuego": -19, "vapor": -19, "papel": -9, "pop": -15, "madera": -3, "cristal": -7,
      "flecha": -15, "encaja": -8, "ding": -19, "piel": -7, "moneda": -13, "monedas": -12, "ladrillo": -9, "tela": -8, "yeso": -10, "caja": -10,
      "petardo": -3, "aplausos": -12, "agua": -20, "lluvia": -20}
MOVIL = -25  # nivel objetivo de los demás, midiendo solo lo que reproduce un móvil (más de 250 Hz)
_guardados = {}


def carga(nombre):
    if nombre not in _guardados:
        x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(AQUI / f"{nombre}.ogg"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                                         check=True, capture_output=True).stdout, np.float32).astype(float)
        x = x / np.abs(x).max()
        db = DB.get(nombre)
        if db is None:
            X = np.fft.rfft(x, max(len(x), SR)); X[np.fft.rfftfreq(max(len(x), SR), 1 / SR) < 250] = 0
            y = np.fft.irfft(X, max(len(x), SR)) ** 2; n = SR // 20
            db = min(-4, MOVIL - 10 * np.log10(np.convolve(y, np.ones(n) / n, "same").max() + 1e-9))
        _guardados[nombre] = x * 10 ** (db / 20)
    return _guardados[nombre]


def dibujos():
    tabla = {}
    for linea in (AQUI / "dibujos.txt").read_text(encoding="utf-8").splitlines():
        if linea.strip() and not linea.startswith("#"):
            concepto, resto = linea.split(":", 1)
            for k, v in enumerate(resto.split("|")):
                tabla[concepto + (f"~{k + 1}" if k else "")] = v.split()
    return tabla


def efectos(d):
    total = d["total"]; mix = np.zeros(int(total * SR)); tabla = dibujos()

    def pon(nombre, en, db=0, hasta=None, entra=.003, pico=True):
        """Suena en el segundo «en» (ahí cae el golpe del sonido) y se apaga al llegar a «hasta»."""
        x = carga(nombre)
        if pico and np.abs(x).argmax() < .3 * SR: en -= np.abs(x).argmax() / SR
        i = max(0, int(en * SR)); fin = len(mix) if hasta is None else min(len(mix), int(hasta * SR))
        if fin <= i: return
        largo = fin - i
        if len(x) > largo or nombre in ("viento", "fuego", "agua", "lluvia"):
            x = np.resize(x, largo).copy(); f = min(largo, int(.3 * SR)); x[-f:] *= np.linspace(1, 0, f)
        else: x = x.copy()
        e = min(len(x), int(entra * SR)); x[:e] *= np.linspace(0, 1, e)
        mix[i:i + len(x)] += x * 10 ** (db / 20)

    for i, e in enumerate(d["escenas"]):
        a, dur, amb = e["a"], e["d"], set(e.get("amb") or []); fin = a + dur
        v = e.get("visual") or {}; nombres = tabla.get(v.get("dibujo"), []); tipo = v.get("tipo")
        if i: pon(f"cambio{i % 3 + 1}", a, hasta=fin)
        fondo = {n[1:] for n in nombres if n[0] == "@"} | {b for x, b in (("viento", "viento"),) if x in amb}
        for n in sorted(fondo): pon(n, a + .1, hasta=fin + .15, entra=.4, pico=False)
        piezas = [n for n in nombres if n[0] != "@"]
        for k in v.get("piezas") or []:
            n = piezas[k] if k < len(piezas) else "."
            if n != "-": pon("pop" if n == "." else n, a + min(.55, k * .11) * dur + .1, hasta=fin + .25)
        if tipo == "cta":
            pon("petardo", a + .08); pon("aplausos", a + .15, pico=False)
        elif tipo == "cubierta":  # la portada tapa el dibujo: Obri celebra y caen monedas
            pon("pop", a + .35)
            for k in range(3 if v.get("dinero") else 0): pon("moneda" if k % 2 == 0 else "monedas", a + .7 + k * .55, hasta=fin)
        elif tipo == "cifra":
            pon("pop", a + .05 * dur + .08); pon("caja" if v.get("dinero") else "ding", a + .05 * dur + .85, hasta=fin + .3)
        if v.get("veredicto"): pon("sello", a + .45 * dur + .1); pon(v["veredicto"], a + .45 * dur + .35, hasta=fin + .3)
        if v.get("marca"): pon(v["marca"], a + .35 * dur + .1, hasta=fin + .3)
        if "monedas" in amb and tipo not in ("cifra", "cubierta") and not {"moneda", "monedas"} & set(piezas):
            for k in range(min(3, int(dur / .55))): pon("moneda" if k % 2 == 0 else "monedas", a + .4 + k * .55, hasta=fin)
        if not v:  # motor de historias: sin dibujos de la biblioteca
            if amb & {"golpe", "caida"}: pon("madera", a + (.55 if "caida" in amb else .05), hasta=fin)
            if "fiesta" in amb: pon("petardo", a + .08); pon("aplausos", a + .15, hasta=fin + .3, pico=False)
    if not any(e.get("visual") for e in d["escenas"]):
        for x in d.get("pops", []): pon("pop", x)
    return mix
