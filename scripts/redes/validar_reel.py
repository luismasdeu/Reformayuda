#!/usr/bin/env python3
"""Revisa un reel ya montado antes de publicarlo. Si algo falla, no se publica.

  python validar_reel.py <carpeta con spec.json, reel.mp4 y visuales.json>

Cada regla viene de un fallo que se vio en un reel: al añadir una nueva, apuntarla aquí.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

FPS = 10
QUIETO_MAX = 1.2      # segundos seguidos sin que se mueva el dibujo (quitando la foto inicial)
MONEDAS_MAX = 3       # segundos seguidos de tintineo
DURACION = (12, 45)


def ffmpeg(video, *args):
    return subprocess.run(["ffmpeg", "-v", "error", "-i", str(video), *args, "-"], capture_output=True, check=True).stdout


def racha(marcas):
    mejor = actual = 0
    inicio = donde = 0
    for i, m in enumerate(marcas):
        if m:
            inicio = i if not actual else inicio
            actual += 1
            if actual > mejor:
                mejor, donde = actual, inicio
        else:
            actual = 0
    return mejor, donde


def revisar(carpeta):
    fallos = []
    spec = json.loads((carpeta / "spec.json").read_text(encoding="utf-8"))
    video = carpeta / "reel.mp4"
    escenas = spec["escenas"]

    # Imagen: la zona del dibujo (sin la barra de arriba ni los subtítulos de abajo)
    f = np.frombuffer(ffmpeg(video, "-vf", f"fps={FPS},scale=108:192,format=gray", "-f", "rawvideo"), np.uint8)
    f = f.reshape(-1, 192, 108).astype(np.int16)
    dur = len(f) / FPS
    if not DURACION[0] <= dur <= DURACION[1]:
        fallos.append(f"Dura {dur:.0f} s (debe durar entre {DURACION[0]} y {DURACION[1]} s)")
    zona = f[:, 4:150]
    cambia = (np.abs(np.diff(zona, axis=0)) > 12).mean(axis=(1, 2))
    n, i = racha(cambia[int(0.6 * FPS):] < 0.002)
    if n / FPS > QUIETO_MAX:
        fallos.append(f"Imagen quieta {n / FPS:.1f} s desde el segundo {0.6 + i / FPS:.1f}")
    if f[0].std() < 15:
        fallos.append("La primera imagen (foto del perfil) está casi vacía")

    # Sonido: tintineo de monedas (dos tonos muy concretos) demasiado largo
    # Se mira en la pista de efectos: la música tiene notas en esos mismos tonos
    efectos = carpeta / "fx.wav"
    a = np.frombuffer(ffmpeg(efectos if efectos.exists() else video, "-ac", "1", "-ar", "22050", "-f", "s16le"), np.int16).astype(float)
    paso = 2205
    tono = []
    for k in range(len(a) // paso):
        e = np.abs(np.fft.rfft(a[k * paso:(k + 1) * paso] * np.hanning(paso))) ** 2
        fr = np.fft.rfftfreq(paso, 1 / 22050)
        pico = lambda hz: e[(fr > hz - 15) & (fr < hz + 15)].max() / (np.median(e[(fr > hz - 250) & (fr < hz + 250)]) + 1)
        tono.append(max(pico(1975), pico(2637)) > 150)
    segundos = [sum(tono[k:k + 10]) >= 3 for k in range(0, len(tono), 10)]
    n, i = racha(segundos)
    if n > MONEDAS_MAX:
        fallos.append(f"Las monedas suenan {n} s seguidos desde el segundo {i}")

    # Guion
    voces = [s.get("voz") or s.get("texto", "") for s in escenas]
    if not re.search(r"gu[ií]a|comenta|cu[ée]ntame|abajo", f"{voces[-1]} {escenas[-1].get('palabra', '')}", re.I):
        fallos.append("No termina pidiendo nada (GUÍA o comentario)")
    rotulos = [s["titular"] for s in escenas if s.get("titular")]
    if len(rotulos) != len(set(rotulos)):
        fallos.append("Hay un rótulo repetido")
    dibujos = [v for v in json.loads((carpeta / "visuales.json").read_text(encoding="utf-8")) if v and v.startswith("d:")]
    if len(dibujos) != len(set(dibujos)):
        fallos.append("Hay un dibujo repetido")
    cub = escenas[0].get("cubierta")
    if cub:
        if cub["cifra"] and cub["cifra"] not in voces[0]:
            fallos.append("La voz no dice la misma cifra que la portada")
        if cub["plazo"].startswith("Se abre") and re.search(r"abierta|ya puedes pedir", " ".join(voces), re.I):
            fallos.append("Dice que está abierta y todavía no se puede pedir")
    return fallos


if __name__ == "__main__":
    fallos = revisar(Path(sys.argv[1]))
    (Path(sys.argv[1]) / "fx.wav").unlink(missing_ok=True)
    for x in fallos:
        print(f"::error::Reel: {x}")
    if fallos:
        sys.exit(1)
    print("Reel revisado: sin fallos.")
