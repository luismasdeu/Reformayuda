#!/usr/bin/env python3
"""Historias de memes de Obrayuda (Instagram y Facebook). Lo lanza .github/workflows/historias.yml.

  python scripts/redes/historias.py planificar      → elige el siguiente meme de Obri de docs/redes/memes.json
                                                     y deja docs/redes/historias/<fecha>-<id>/meme.json
  (node scripts/redes/historia.mjs hace la imagen y el workflow la sube al repositorio)
  python scripts/redes/historias.py publicar DIR    → la publica como historia en Instagram y Facebook
  python scripts/redes/historias.py idea            → manda por Telegram una idea de meme de película para
                                                     hacerla a mano (imagen fija + música de la biblioteca de Instagram)

Cuando se acaban los memes de Obri vuelve a empezar por el primero. Todo queda en revision/historias.json.
"""
import datetime as dt
import html
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
from redes import graph, esperar_url, publicar_contenedor  # noqa: E402

MEMES = RAIZ / "docs" / "redes" / "memes.json"
CARPETA = RAIZ / "docs" / "redes" / "historias"
REGISTRO = RAIZ / "revision" / "historias.json"


def hoy():
    return dt.date.fromisoformat(os.environ["HOY"]) if os.environ.get("HOY") else dt.date.today()


def registro():
    if REGISTRO.exists():
        return json.loads(REGISTRO.read_text(encoding="utf-8"))
    return {"publicadas": [], "ideas": 0}


def guardar(r):
    REGISTRO.parent.mkdir(parents=True, exist_ok=True)
    REGISTRO.write_text(json.dumps(r, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def planificar():
    memes = json.loads(MEMES.read_text(encoding="utf-8"))["obri"]
    r = registro()
    escena_de = {m["id"]: m["escena"] for m in memes}
    elegido = os.environ.get("MEME", "").strip()
    if elegido:
        meme = next(m for m in memes if m["id"] == elegido)
    else:
        # El que hace más tiempo que no sale, sin repetir dibujo (escena) de las últimas historias
        ultima = {}
        for i, p in enumerate(r["publicadas"]):
            ultima[p["id"]] = i
        recientes = {escena_de.get(p["id"]) for p in r["publicadas"][-6:]}
        meme = min(memes, key=lambda m: (m["escena"] in recientes, ultima.get(m["id"], -1), memes.index(m)))
    # Cada vez que se repite una escena, el dibujo cambia (colores, postura, accesorios): nunca dos iguales
    meme = dict(meme, variante=sum(1 for p in r["publicadas"] if escena_de.get(p["id"]) == meme["escena"]))
    CELEBRAS = ("salto", "cobrado", "fiesta", "brindis")
    if meme["escena"] in CELEBRAS:  # las celebraciones se van turnando: nunca dos seguidas iguales
        n = sum(1 for p in r["publicadas"] if escena_de.get(p["id"]) in CELEBRAS)
        meme.update(escena=CELEBRAS[n % len(CELEBRAS)], variante=n // len(CELEBRAS))
    carpeta = CARPETA / f"{hoy().isoformat()}-{meme['id']}"
    carpeta.mkdir(parents=True, exist_ok=True)
    (carpeta / "meme.json").write_text(json.dumps(meme, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    rel = carpeta.relative_to(RAIZ).as_posix()
    print("Historia de hoy:", meme["id"], "→", rel)
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as f:
            f.write(f"carpeta={rel}\n")


def esperar(token, contenedor):
    for _ in range(30):
        estado = graph("GET", contenedor, token, fields="status_code").get("status_code")
        if estado == "FINISHED":
            return
        if estado in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"Instagram no pudo preparar la historia ({estado})")
        time.sleep(5)


def publicar(carpeta):
    token = os.environ.get("META_PAGE_TOKEN", "").strip()
    carpeta = RAIZ / carpeta
    meme = json.loads((carpeta / "meme.json").read_text(encoding="utf-8"))
    repo = os.environ.get("GITHUB_REPOSITORY", "luismasdeu/Reformayuda")
    url = f"https://raw.githubusercontent.com/{repo}/main/{carpeta.relative_to(RAIZ).as_posix()}/historia.jpg"
    esperar_url(url)
    yo = graph("GET", "me", token, fields="id,name")
    if "obrayuda" not in yo.get("name", "").lower():
        print(f"El token es de la página «{yo.get('name')}», no de Obrayuda. No publico nada.")
        sys.exit(1)
    pagina = yo["id"]
    ig = graph("GET", pagina, token, fields="instagram_business_account").get("instagram_business_account", {}).get("id")
    entrada = {"fecha": hoy().isoformat(), "id": meme["id"]}
    errores = []
    if ig:
        try:
            c = graph("POST", f"{ig}/media", token, image_url=url, media_type="STORIES")["id"]
            esperar(token, c)
            entrada["instagram"] = publicar_contenedor(token, ig, c)
            print("Historia en Instagram:", entrada["instagram"])
        except RuntimeError as ex:
            errores.append(f"Instagram: {ex}")
    try:
        foto = graph("POST", f"{pagina}/photos", token, url=url, published="false")["id"]
        entrada["facebook"] = graph("POST", f"{pagina}/photo_stories", token, photo_id=foto).get("post_id") or foto
        print("Historia en Facebook:", entrada["facebook"])
    except RuntimeError as ex:
        errores.append(f"Facebook: {ex}")
    if errores:
        entrada["error"] = " | ".join(errores)
        print("\n".join(errores))
    r = registro()
    r["publicadas"].append(entrada)
    guardar(r)
    if len(errores) == 2:
        sys.exit(1)


def enviar(texto):
    token, chat = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip(), os.environ.get("TELEGRAM_CHAT_ID", "").strip()
    if not token or not chat:
        print(texto)
        return
    datos = urllib.parse.urlencode({"chat_id": chat, "text": texto, "parse_mode": "HTML",
                                    "link_preview_options": json.dumps({"is_disabled": True})}).encode()
    try:
        with urllib.request.urlopen(urllib.request.Request(f"https://api.telegram.org/bot{token}/sendMessage", data=datos), timeout=30):
            pass
    except urllib.error.HTTPError as ex:
        print("Telegram:", ex, ex.read().decode(errors="replace")[:300])


def idea():
    """Idea de meme de película para hacer a mano (cada día la siguiente de la lista)."""
    pelis = json.loads(MEMES.read_text(encoding="utf-8"))["peliculas"]
    r = registro()
    n = r.get("ideas", 0)
    p = pelis[n % len(pelis)]
    e = html.escape
    buscar = "https://www.google.com/search?tbm=isch&q=" + urllib.parse.quote(p["buscar"])
    hecha = next((x for x in reversed(r["publicadas"]) if x.get("fecha") == hoy().isoformat()), None)
    cab = "😎 <b>Historia de hoy</b>\n"
    if hecha and not hecha.get("error"):
        cab += "La de Obri ya está publicada sola en Instagram y Facebook ✅\n"
    enviar(cab + "\n🎬 <b>Si te apetece, sube también este meme a mano</b> (2 minutos):\n\n"
           f"🖼 Imagen: <b>{e(p['imagen'])}</b>\n"
           f"🔎 <a href=\"{e(buscar)}\">Buscarla en Google Imágenes</a> y guárdala en el móvil\n\n"
           f"✍️ Texto (tócalo para copiarlo):\n<code>{e(p['texto'])}</code>\n\n"
           f"🎵 Música: en la historia, «Música» → {e(p['musica'])}\n\n"
           "Cómo: Instagram → + → Historia → elige la imagen → «Aa» pega el texto → pegatina «Música».\n"
           "⚠️ Solo imagen fija, nada de vídeos ni sonido de la película. Comparte también en Facebook al publicarla.")
    r["ideas"] = n + 1
    guardar(r)


if __name__ == "__main__":
    orden = sys.argv[1] if len(sys.argv) > 1 else ""
    if orden == "planificar":
        planificar()
    elif orden == "publicar":
        publicar(sys.argv[2])
    elif orden == "idea":
        idea()
    else:
        print(__doc__)
        sys.exit(1)
