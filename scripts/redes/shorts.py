#!/usr/bin/env python3
"""Shorts de YouTube: manda por Telegram cada reel publicado, con el título y la descripción listos para copiar,
para subirlo al canal @Obrayuda desde el móvil en un minuto (YouTube → + → Short).

  python scripts/redes/shorts.py telegram docs/redes/publicadas/<carpeta>

Cuando Google apruebe la subida automática (revisión de la API de YouTube), este paso se cambiará por la subida directa.
"""
import html
import json
import os
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
LIMITE = 48 * 1024 * 1024  # los bots de Telegram pueden mandar archivos de hasta 50 MB


def titulo(spec):
    e = spec["escenas"][0]
    t = re.sub(r"\*\*", "", e.get("texto", "")).strip()
    if e.get("abajo"):
        t = f"{t.rstrip('…. ')}… {e['abajo']}"
    t = re.sub(r"\s+", " ", t)
    if spec.get("noticia"):
        t = "🚨 Nueva ayuda: " + spec["escenas"][1].get("texto", t).replace("**", "")
    return (t[:88].rsplit(" ", 1)[0] + "…" if len(t) > 90 else t) + " #shorts"


def descripcion(spec):
    t = spec.get("texto", "")
    t = re.sub(r"\(enlace en el perfil\)", "", t)
    t = t.replace("💬 Comenta AYUDA y tu provincia y te digo cuáles hay.", "💬 Pregunta en los comentarios por tu provincia.")
    return (t.strip() + "\n\n🔎 https://obrayuda.es\n🔔 https://t.me/obrayuda")[:4900]


def multipart(campos, archivo):
    limite = "----obrayuda" + str(int(time.time()))
    partes = [f'--{limite}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode() for k, v in campos.items()]
    partes.append(f'--{limite}\r\nContent-Disposition: form-data; name="video"; filename="short.mp4"\r\nContent-Type: video/mp4\r\n\r\n'.encode()
                  + archivo.read_bytes() + b"\r\n")
    partes.append(f"--{limite}--\r\n".encode())
    return b"".join(partes), f"multipart/form-data; boundary={limite}"


def telegram(carpeta):
    token, chat = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip(), os.environ.get("TELEGRAM_CHAT_ID", "").strip()
    carpeta = RAIZ / carpeta
    spec = json.loads((carpeta / "spec.json").read_text(encoding="utf-8"))
    video = carpeta / "reel.mp4"
    if not video.exists():
        print("No hay vídeo:", video)
        return
    if video.stat().st_size > LIMITE:  # se comprime para que quepa en Telegram (YouTube lo vuelve a comprimir igual)
        pequeno = Path(tempfile.mkdtemp()) / "short.mp4"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(video), "-c:v", "libx264", "-crf", "24", "-preset", "medium",
                        "-r", "30", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", str(pequeno)], check=True)
        video = pequeno
    t, d = titulo(spec), descripcion(spec)
    if not token or not chat:
        print(t, "\n\n", d)
        return
    e = html.escape
    try:
        cuerpo, tipo = multipart({"chat_id": chat, "supports_streaming": "true",
                                  "caption": "▶️ Short para YouTube: guárdalo y súbelo en @Obrayuda (YouTube → + → Short)."}, video)
        urllib.request.urlopen(urllib.request.Request(f"https://api.telegram.org/bot{token}/sendVideo", data=cuerpo,
                                                      headers={"Content-Type": tipo}), timeout=300).read()
        datos = urllib.parse.urlencode({"chat_id": chat, "parse_mode": "HTML", "text":
            f"📝 <b>Título</b> (tócalo para copiar):\n<code>{e(t)}</code>\n\n"
            f"📄 <b>Descripción</b> (en «Añadir descripción»):\n<code>{e(d)}</code>\n\n"
            "Cómo: abre el vídeo de arriba → ⋮ → Guardar en la galería. En YouTube: + → Short → (abajo a la izquierda) "
            "elige el vídeo → Siguiente → pega el título → Subir Short."}).encode()
        urllib.request.urlopen(urllib.request.Request(f"https://api.telegram.org/bot{token}/sendMessage", data=datos), timeout=60).read()
        print("Short enviado por Telegram:", t)
    except urllib.error.HTTPError as ex:
        print("Telegram:", ex, ex.read().decode(errors="replace")[:300])


if __name__ == "__main__":
    if sys.argv[1:2] == ["telegram"] and len(sys.argv) > 2:
        telegram(sys.argv[2])
    else:
        sys.exit(__doc__)
