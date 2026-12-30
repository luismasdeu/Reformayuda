#!/usr/bin/env python3
"""Reloj de Obrayuda: lanza cada tarea a su hora sin depender de los «cron» de GitHub,
que a veces se retrasan horas.

Lo ejecuta .github/workflows/reloj.yml. Se queda en marcha casi 6 horas (el máximo de GitHub)
y cada 15 minutos:
  · revisa comentarios y mensajes de Instagram y Facebook (scripts/redes/interacciones.py);
  · lanza, una vez al día y a partir de su hora (hora de España), las tareas de TAREAS.
Al terminar se vuelve a lanzar a sí mismo, así que nunca se para.

Lo ya lanzado cada día se apunta en revision/reloj.json.
"""
import datetime as dt
import json
import os
import subprocess
import sys
import time
import urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo

RAIZ = Path(__file__).resolve().parent.parent
ESTADO = RAIZ / "revision" / "reloj.json"
REPO = os.environ.get("GITHUB_REPOSITORY", "luismasdeu/Reformayuda")
MADRID = ZoneInfo("Europe/Madrid")
DURACION = dt.timedelta(hours=5, minutes=40)
CADA = 15 * 60
PLAN_DESDE = dt.date(2027, 1, 4)
REELS_POR_SEMANA = 4
CADA_PRIVADOS = 2 * 60  # quien pide la guía no puede esperar un cuarto de hora
ARCHIVOS_REDES = ["revision/redes-interacciones.json", "revision/redes-respuestas.json", "revision/gasto-ia.json"]

# nombre, workflow, hora (España), días de la semana (0 = lunes), datos del lanzamiento
TAREAS = [
    ("buscar", "actualizar.yml", "06:17", range(7), {}),
    ("voces", "redes-voces.yml", "09:19", range(7), {}),  # graba voces de la cola (el cupo gratuito se renueva a las 9:00)
    ("generar", "redes-generar.yml", "07:23", [0], {}),
    ("carrusel", "redes.yml", "12:17", (2,), {"formato": "carrusel"}),  # miércoles: uno por semana
    ("reel", "redes.yml", "19:43", range(7), {"formato": "reel", "modo": "normal"}),
    ("calentar", "calentar.yml", "09:53", range(7), {}),  # qué comentar hoy en Reddit, Instagram y Facebook
    ("radar", "escucha.yml", "10:41", range(7), {}),  # gente que pregunta por ayudas en Reddit, foros y YouTube
    ("historia", "historias.yml", "13:23", range(7), {}),  # meme de Obri en historias + idea de meme por Telegram
    ("noticia", "noticia.yml", "16:47", range(7), {}),  # reel de «Última hora» si ha salido una ayuda grande
]


def api(metodo, ruta, datos=None):
    req = urllib.request.Request(f"https://api.github.com/repos/{REPO}/{ruta}", method=metodo,
                                 data=json.dumps(datos).encode() if datos is not None else None,
                                 headers={"Authorization": f"Bearer {os.environ['GITHUB_TOKEN']}",
                                          "Accept": "application/vnd.github+json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        cuerpo = r.read()
        return json.loads(cuerpo) if cuerpo else {}


def lanzar(workflow, entradas):
    api("POST", f"actions/workflows/{workflow}/dispatches", {"ref": "main", "inputs": entradas})


def git(*args):
    return subprocess.run(["git", *args], cwd=RAIZ, capture_output=True, text=True)


def actualizar_repo():
    git("pull", "--rebase", "-q", "origin", "main")


def guardar_cambios(mensaje, rutas):
    git("add", *rutas)
    if git("diff", "--cached", "--quiet").returncode != 0:
        git("commit", "-q", "-m", mensaje)
        for _ in range(3):
            if git("pull", "--rebase", "-q", "origin", "main").returncode == 0 and git("push", "-q", "origin", "main").returncode == 0:
                return
            git("rebase", "--abort")
            time.sleep(5)


def ya_publicado(nombre, hoy):
    reg = RAIZ / "revision" / "redes.json"
    if not reg.exists():
        return False
    return any(p.get("fecha") == hoy and p.get("formato", "carrusel") == nombre and p.get("instagram")
               and not p.get("prueba")
               for p in json.loads(reg.read_text(encoding="utf-8"))["publicadas"])


def reels_de_la_semana(dia):
    reg = RAIZ / "revision" / "redes.json"
    if not reg.exists():
        return 0
    lunes = (dia - dt.timedelta(days=dia.weekday())).isoformat()
    return len({p.get("nombre") for p in json.loads(reg.read_text(encoding="utf-8"))["publicadas"]
                if p.get("fecha", "") >= lunes and p.get("formato") == "reel" and p.get("instagram")})


def toca(nombre, dia):
    """Desde el 4/1/2027: 4 reels por semana (lunes, martes, jueves y viernes; las noticias cuentan) y 1 carrusel."""
    if dia < PLAN_DESDE:
        return True
    if nombre == "reel" and dia.weekday() not in (0, 1, 3, 4):
        return False
    return nombre not in ("reel", "noticia") or reels_de_la_semana(dia) < REELS_POR_SEMANA


def tareas_del_dia(estado):
    ahora = dt.datetime.now(MADRID)
    hoy = ahora.date().isoformat()
    hechas = estado.setdefault(hoy, {})
    for nombre, workflow, hora, dias, entradas in TAREAS:
        if nombre in hechas or ahora.weekday() not in dias or ahora.strftime("%H:%M") < hora:
            continue
        if not toca(nombre, ahora.date()):
            continue
        if nombre in ("carrusel", "reel") and ya_publicado(nombre, hoy):
            hechas[nombre] = "ya publicado"
            continue
        try:
            lanzar(workflow, entradas)
            hechas[nombre] = ahora.strftime("%H:%M")
            print(f"{ahora:%H:%M} · lanzada la tarea «{nombre}» ({workflow})")
        except Exception as ex:  # noqa: BLE001 — se reintenta en la siguiente vuelta
            print(f"No se pudo lanzar «{nombre}»: {ex}")
    for d in [d for d in estado if d < (ahora.date() - dt.timedelta(days=7)).isoformat()]:
        del estado[d]


def atender(*modo):
    if os.environ.get("META_PAGE_TOKEN"):
        r = subprocess.run([sys.executable, "scripts/redes/interacciones.py", *modo], cwd=RAIZ, capture_output=True, text=True)
        salida = (r.stdout + r.stderr).strip()
        if salida:
            print(salida[-1500:], flush=True)


def main():
    fin = dt.datetime.now(dt.timezone.utc) + DURACION
    while True:
        actualizar_repo()
        estado = json.loads(ESTADO.read_text(encoding="utf-8")) if ESTADO.exists() else {}
        tareas_del_dia(estado)
        ESTADO.write_text(json.dumps(estado, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        atender()
        guardar_cambios("Reloj: tareas, comentarios y mensajes", ["revision/reloj.json", *ARCHIVOS_REDES])
        if dt.datetime.now(dt.timezone.utc) + dt.timedelta(seconds=CADA) > fin:
            break
        siguiente = time.monotonic() + CADA
        while siguiente - time.monotonic() > CADA_PRIVADOS:
            time.sleep(CADA_PRIVADOS)
            actualizar_repo()
            atender("mensajes")
            guardar_cambios("Reloj: mensajes", ARCHIVOS_REDES)
        time.sleep(max(0, siguiente - time.monotonic()))
    lanzar("reloj.yml", {})
    print("Relevo: lanzado el siguiente reloj.")


if __name__ == "__main__":
    main()
