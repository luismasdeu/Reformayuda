#!/usr/bin/env python3
"""Shorts de YouTube del canal @Obrayuda: cada reel publicado se sube también como Short.

  python scripts/redes/shorts.py publicar docs/redes/publicadas/<carpeta>
      Con los secretos YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET y YOUTUBE_REFRESH_TOKEN lo sube solo y te avisa
      por Telegram. Sin ellos, o si falla, o si YouTube lo deja privado (hasta que Google apruebe la revisión de la
      API), te manda el vídeo por Telegram con el título y la descripción para subirlo a mano en un minuto.
  python scripts/redes/shorts.py telegram docs/redes/publicadas/<carpeta>   → solo lo de Telegram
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
    if spec.get("titulo"):
        return spec["titulo"][:90] + " #shorts"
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


def aviso(texto):
    token, chat = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip(), os.environ.get("TELEGRAM_CHAT_ID", "").strip()
    if not token or not chat:
        print(texto)
        return
    datos = urllib.parse.urlencode({"chat_id": chat, "parse_mode": "HTML", "text": texto}).encode()
    try:
        urllib.request.urlopen(urllib.request.Request(f"https://api.telegram.org/bot{token}/sendMessage", data=datos), timeout=60).read()
    except urllib.error.HTTPError as ex:
        print("Telegram:", ex, ex.read().decode(errors="replace")[:300])


def token_youtube():
    datos = urllib.parse.urlencode({"client_id": os.environ["YOUTUBE_CLIENT_ID"].strip(), "client_secret": os.environ["YOUTUBE_CLIENT_SECRET"].strip(),
                                    "refresh_token": os.environ["YOUTUBE_REFRESH_TOKEN"].strip(), "grant_type": "refresh_token"}).encode()
    try:
        with urllib.request.urlopen(urllib.request.Request("https://oauth2.googleapis.com/token", data=datos), timeout=30) as r:
            return json.loads(r.read())["access_token"]
    except urllib.error.HTTPError as ex:
        raise RuntimeError(f"token de YouTube: {ex.code} {ex.read().decode(errors='replace')[:300]}") from None


def subir_youtube(spec, video):
    acceso = token_youtube()
    meta = {"snippet": {"title": titulo(spec).replace("<", "").replace(">", "")[:100], "description": descripcion(spec).replace("<", "").replace(">", ""),
                        "categoryId": "26", "defaultLanguage": "es", "defaultAudioLanguage": "es",
                        "tags": ["ayudas", "subvenciones", "reformas", "obras", "vivienda", "Obrayuda"]},
            "status": {"privacyStatus": "public", "selfDeclaredMadeForKids": False, "embeddable": True}}
    cuerpo = video.read_bytes()
    req = urllib.request.Request("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
                                 data=json.dumps(meta).encode(), method="POST", headers={
                                     "Authorization": f"Bearer {acceso}", "Content-Type": "application/json; charset=UTF-8",
                                     "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(len(cuerpo))})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            destino = r.headers["Location"]
        with urllib.request.urlopen(urllib.request.Request(destino, data=cuerpo, method="PUT", headers={"Content-Type": "video/mp4"}), timeout=600) as r:
            v = json.loads(r.read())
    except urllib.error.HTTPError as ex:
        raise RuntimeError(f"subida a YouTube: {ex.code} {ex.read().decode(errors='replace')[:400]}") from None
    return v["id"], v.get("status", {}).get("privacyStatus", "?")


def apuntar(spec, video_id):
    ruta = RAIZ / "revision" / "redes.json"
    if not ruta.exists():
        return
    reg = json.loads(ruta.read_text(encoding="utf-8"))
    for p in reversed(reg.get("publicadas", [])):
        if p.get("nombre") == spec.get("nombre") and p.get("fecha") == spec.get("fecha"):
            p["youtube"] = video_id
            break
    ruta.write_text(json.dumps(reg, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def ya_en_youtube(spec):
    """El mismo reel (mismo nombre) ya se subió a YouTube otro día: no repetirlo."""
    ruta = RAIZ / "revision" / "redes.json"
    if not ruta.exists():
        return None
    reg = json.loads(ruta.read_text(encoding="utf-8"))
    for p in reg.get("publicadas", []):
        if p.get("nombre") == spec.get("nombre") and p.get("youtube"):
            return p["youtube"]
    return None


def publicar(carpeta):
    spec = json.loads((RAIZ / carpeta / "spec.json").read_text(encoding="utf-8"))
    video = RAIZ / carpeta / "reel.mp4"
    previo = ya_en_youtube(spec)
    if previo:
        print(f"Este reel ya está en YouTube ({previo}): no lo vuelvo a subir.")
        return
    if not os.environ.get("YOUTUBE_REFRESH_TOKEN", "").strip():
        print("Sin los secretos de YouTube: lo mando por Telegram para subirlo a mano.")
        return telegram(carpeta)
    try:
        vid, estado = subir_youtube(spec, video)
    except (RuntimeError, KeyError) as ex:
        print("No se pudo subir a YouTube:", ex)
        aviso(f"⚠️ No se pudo subir el Short a YouTube: {html.escape(str(ex))[:300]}\nTe lo mando para subirlo a mano.")
        return telegram(carpeta)
    apuntar(spec, vid)
    url = f"https://youtube.com/shorts/{vid}"
    print("Subido a YouTube:", url, estado)
    if estado == "public":
        aviso(f"▶️ Short subido a YouTube: {url}")
    else:
        aviso(f"▶️ Short subido a YouTube pero ha quedado <b>{html.escape(estado)}</b>: YouTube deja privados los vídeos subidos "
              f"automáticamente hasta que Google apruebe la revisión de la API. Puedes ponerlo público tú en YouTube Studio: {url}")


def comprobar():
    """Solo comprueba que los secretos de YouTube funcionan (no sube nada)."""
    faltan = [k for k in ("YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET", "YOUTUBE_REFRESH_TOKEN") if not os.environ.get(k, "").strip()]
    if faltan:
        sys.exit("Faltan los secretos: " + ", ".join(faltan))
    acceso = token_youtube()
    with urllib.request.urlopen(f"https://oauth2.googleapis.com/tokeninfo?access_token={urllib.parse.quote(acceso)}", timeout=30) as r:
        info = json.loads(r.read())
    permisos = info.get("scope", "")
    print("Permisos:", permisos)
    if "youtube.upload" not in permisos and "auth/youtube" not in permisos:
        sys.exit("El token no tiene permiso para subir vídeos (youtube.upload)")
    print("OK: los secretos de YouTube funcionan y pueden subir vídeos.")


def estado(ids):
    """Estado de los últimos Shorts subidos (procesado, privacidad, duración). No cambia nada."""
    acceso = token_youtube()
    if not ids:
        reg = json.loads((RAIZ / "revision" / "redes.json").read_text(encoding="utf-8"))
        ids = [p["youtube"] for p in reg.get("publicadas", []) if p.get("youtube")][-5:]
    url = "https://www.googleapis.com/youtube/v3/videos?" + urllib.parse.urlencode(
        {"part": "status,processingDetails,contentDetails,snippet", "id": ",".join(ids)})
    req = urllib.request.Request(url, headers={"Authorization": f"Bearer {acceso}"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            datos = json.loads(r.read())
    except urllib.error.HTTPError as e:
        if e.code == 403:
            print("El permiso de YouTube que hay guardado solo deja subir vídeos, no consultarlos: míralo en YouTube Studio.")
            return
        raise
    for v in datos.get("items", []):
        st, pr = v.get("status", {}), v.get("processingDetails", {})
        print(v["id"], "|", v["snippet"]["title"][:50], "| subida:", st.get("uploadStatus"), "| procesado:", pr.get("processingStatus"),
              pr.get("processingFailureReason", ""), "| privacidad:", st.get("privacyStatus"), "| duración:", v.get("contentDetails", {}).get("duration"))


if __name__ == "__main__":
    if sys.argv[1:2] == ["telegram"] and len(sys.argv) > 2:
        telegram(sys.argv[2])
    elif sys.argv[1:2] == ["estado"]:
        estado(sys.argv[2:])
    elif sys.argv[1:2] == ["comprobar"]:
        comprobar()
    elif sys.argv[1:2] == ["publicar"] and len(sys.argv) > 2:
        publicar(sys.argv[2])
    else:
        sys.exit(__doc__)
