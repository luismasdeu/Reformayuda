#!/usr/bin/env python3
"""Reel de «Última hora» cuando sale una ayuda grande. Lo lanza .github/workflows/noticia.yml cada tarde.

  python scripts/redes/noticias.py detectar      → si hay una ayuda GRANDE nueva (estatal, autonómica o de
                                                   10.000 € o más) que aún se pueda pedir, deja su guion en
                                                   docs/redes/publicadas/<fecha>-reel-noticia-<id>/spec.json
  (node scripts/redes/reel_hf.mjs hace el vídeo, con el estilo de noticia: telediario de Obri, destello y rótulo)
  python scripts/redes/redes.py publicar DIR     → lo publica en Instagram y Facebook
  python scripts/redes/noticias.py avisar DIR    → te avisa por Telegram

Como mucho una noticia al día (si salen varias grandes, las demás quedan para los días siguientes).
La primera vez solo apunta las ayudas que ya existen, para no anunciar como nuevas las de siempre.
Lo ya visto queda en revision/noticias.json.
"""
import datetime as dt
import html
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import redes  # noqa: E402
from telegram import lugar, publicable  # noqa: E402

REGISTRO = redes.RAIZ / "revision" / "noticias.json"
MINIMO = 10000
OBRA = {"ventanas": "cambiar las ventanas", "solar": "poner placas solares", "aerotermia": "cambiar la calefacción",
        "accesibilidad": "hacer accesible tu casa", "eficiencia": "mejorar el aislamiento", "construccion": "construir tu casa",
        "rehabilitacion": "rehabilitar tu casa o tu edificio"}


def leer():
    if REGISTRO.exists():
        return json.loads(REGISTRO.read_text(encoding="utf-8"))
    return None


def guardar(r):
    REGISTRO.write_text(json.dumps(r, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def grande(a):
    return a.get("scope") in ("estatal", "autonomica") or (a.get("importe") or 0) >= MINIMO


def guion(a, d):
    zona = lugar(a)
    en = "" if a["ccaa"] == "all" else f" en {a.get('muni') or a.get('prov') or a['ccaa']}"
    tipos = sorted(a.get("tipo", []), key=lambda x: x != "rehabilitacion")  # una rehabilitación no se anuncia como «aislamiento»
    que = next((OBRA[x] for x in tipos if x in OBRA), "reformar tu casa")
    c = redes.cifra(a)
    escenas = [{"tipo": "golpe", "meme": "telediario", "texto": "Ha salido una **ayuda nueva**", "abajo": redes.corta(a.get("muni") or a.get("prov") or ("Para toda España" if a["ccaa"] == "all" else a["ccaa"]), 34),
                "voz": f"Última hora: ha salido una nueva ayuda para {que}{en}."}]
    # La misma portada que los demás reels de ayudas; con cifra, no se repite en una segunda escena
    cub = redes.portada_de_ayuda(a)
    escenas[0]["cubierta"] = cub
    if cub["cifra"]:
        escenas[0]["voz"] = f"Última hora: hasta {cub['cifra']} {cub['para']}{en}."
    else:
        escenas.append({"tipo": "punto", "texto": a["title"], "voz": a["title"] + "."})
    reqs = [r for r in a.get("req", []) if not redes.GENERICO.match(r) and not r.startswith("Ser persona física")]
    reqs.sort(key=lambda r: "vacía" not in r)  # lo que más descarta, primero
    for r in reqs[:2]:
        rotulo_r, dibujo = redes.titular_requisito(r)
        corto = re.sub(r"\s*\([^)]*\)", "", r).rstrip(". ")
        escenas.append({"tipo": "punto", "marca": "bien", "titular": rotulo_r, "dibujo": dibujo,
                        "texto": redes.corta(corto, 95), "voz": redes.corta(corto, 160) + "."})
    if a.get("cierra"):
        escenas.append({"tipo": "punto", "titular": "El **plazo**", "dibujo": "reloj-arena", "texto": f"**{redes.plazo_texto(a, d)}**", "voz": redes.plazo_texto(a, d) + ". No lo dejes para el final."})
    escenas.append({"tipo": "golpe", "meme": "congelado", "titular": "No te **confíes**", "dibujo": "despertador", "texto": "Cuando te enteras de esta ayuda…", "abajo": "y ya ha cerrado",
                    "voz": "Estas ayudas vuelan: muchas cierran en semanas o cuando se acaba el dinero. Que no te pase."})
    escenas.append(dict(redes.CTA_GUIA))
    rotulo = " · ".join(x for x in ["NUEVA AYUDA", a["title"].upper(), zona.upper(), (c or "").upper(), "OBRAYUDA.ES"] if x)
    texto = "🚨 ÚLTIMA HORA: ha salido una ayuda nueva\n\n" + redes.spec_de_ayuda(a, d)["texto"]
    return {"voz": "es-ES-XimenaNeural", "noticia": True, "rotulo": rotulo, "escenas": escenas, "texto": texto}


def detectar():
    d = redes.hoy()
    ayudas = json.loads(redes.AYUDAS.read_text(encoding="utf-8"))["ayudas"]
    r = leer()
    if r is None:
        guardar({"vistas": sorted(a["id"] for a in ayudas), "publicadas": []})
        print(f"Primera vez: apunto las {len(ayudas)} ayudas que ya hay. Desde ahora se anuncian solo las nuevas.")
        return
    if any(p["fecha"] == d.isoformat() for p in r["publicadas"]) and not os.environ.get("FORZAR"):
        print("Hoy ya se ha publicado una noticia.")
        return
    vistas = set(r["vistas"])
    nuevas = [a for a in ayudas if a["id"] not in vistas]
    elegibles = [a for a in nuevas if grande(a) and publicable(a, d)]
    # Las pequeñas o ya cerradas se apuntan como vistas: no son noticia. Las grandes que abren dentro
    # de más de un mes se quedan sin apuntar y se anuncian cuando falten 30 días.
    for a in nuevas:
        lejos = grande(a) and a.get("abre", "") > (d + dt.timedelta(days=30)).isoformat()
        if a not in elegibles and not lejos:
            vistas.add(a["id"])
    if not elegibles:
        r["vistas"] = sorted(vistas)
        guardar(r)
        print(f"Sin noticias grandes hoy ({len(nuevas)} ayudas nuevas, ninguna grande y abierta).")
        return
    orden = {"estatal": 0, "autonomica": 1}
    a = sorted(elegibles, key=lambda x: (orden.get(x.get("scope"), 2), -(x.get("importe") or 0)))[0]
    vistas.add(a["id"])
    r["vistas"] = sorted(vistas)
    r["publicadas"].append({"fecha": d.isoformat(), "id": a["id"]})
    guardar(r)
    g = guion(a, d)
    carpeta = redes.PUBLICADAS / f"{d.isoformat()}-reel-noticia-{a['id']}"
    carpeta.mkdir(parents=True, exist_ok=True)
    g.update({"formato": "reel", "tipo": "noticia", "nombre": f"noticia-{a['id']}", "ayuda": a["id"], "fecha": d.isoformat()})
    (carpeta / "spec.json").write_text(json.dumps(g, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("Noticia de hoy:", a["title"])
    redes.salida(carpeta)


def avisar(carpeta):
    token, chat = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip(), os.environ.get("TELEGRAM_CHAT_ID", "").strip()
    spec = json.loads((redes.RAIZ / carpeta / "spec.json").read_text(encoding="utf-8"))
    reg = redes.leer_registro()
    p = next((x for x in reversed(reg["publicadas"]) if x.get("nombre") == spec["nombre"]), {})
    a = next((x for x in json.loads(redes.AYUDAS.read_text(encoding="utf-8"))["ayudas"] if x["id"] == spec["ayuda"]), {})
    ok = p.get("instagram") or p.get("facebook")
    texto = (f"🚨 <b>Reel de última hora {'publicado' if ok else 'NO publicado'}</b>\n\n"
             f"{html.escape(a.get('title', spec['nombre']))}\n{html.escape(a.get('imp', ''))}\n\n"
             + ("Compártelo en tus historias ahora: las noticias se mueven sobre todo las primeras horas. 🔥" if ok
                else f"Error: {html.escape(p.get('error', 'desconocido'))[:300]}"))
    if not token or not chat:
        print(texto)
        return
    datos = urllib.parse.urlencode({"chat_id": chat, "text": texto, "parse_mode": "HTML"}).encode()
    try:
        urllib.request.urlopen(urllib.request.Request(f"https://api.telegram.org/bot{token}/sendMessage", data=datos), timeout=30).read()
    except urllib.error.HTTPError as ex:
        print("Telegram:", ex, ex.read().decode(errors="replace")[:300])


if __name__ == "__main__":
    orden = sys.argv[1] if len(sys.argv) > 1 else ""
    if orden == "detectar":
        detectar()
    elif orden == "avisar":
        avisar(sys.argv[2])
    else:
        sys.exit(__doc__)
