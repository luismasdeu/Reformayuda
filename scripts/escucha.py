#!/usr/bin/env python3
"""Radar de preguntas: busca en internet a gente que pregunta por ayudas para obras en casa.

Lo lanza .github/workflows/escucha.yml una vez al día (desde el Reloj).

1. Busca las frases de scripts/escucha.json en:
     · Reddit (publicaciones recientes; buscador público, sin cuenta)
     · los feeds RSS de la lista (Alertas de Google, foros…)
     · comentarios recientes de vídeos de YouTube sobre ayudas (solo si hay YOUTUBE_API_KEY)
2. Se queda con lo que parece una pregunta y la IA descarta lo que no encaja (noticias, anuncios,
   temas que no son obras en vivienda…).
3. A cada pregunta que encaja le prepara una respuesta: primero resuelve la duda y al final menciona
   Obrayuda diciendo que es un proyecto propio.
4. Lo deja en revision/escucha.json y te lo manda por Telegram: abres
   el enlace, copias la respuesta, la retocas y la publicas TÚ. Nada se publica solo.

Necesita ANTHROPIC_API_KEY. Opcional: REDDIT_CLIENT_ID y REDDIT_CLIENT_SECRET, YOUTUBE_API_KEY, FIREBASE_SERVICE_ACCOUNT (aviso al móvil).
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
import xml.etree.ElementTree as ET
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CONFIG = json.loads((RAIZ / "scripts" / "escucha.json").read_text(encoding="utf-8"))
SALIDA = RAIZ / "revision" / "escucha.json"
ADMIN = RAIZ / "revision" / "admin.json"
GASTO = RAIZ / "revision" / "gasto-ia.json"
MODELO = os.environ.get("ESCUCHA_MODEL") or "claude-haiku-5-5"
PRECIO = {"claude-opus-5-5": (4, 20), "claude-sonnet-5-5": (2, 10), "claude-haiku-5-5": (0.10, 0.50)}
UA = "Mozilla/5.0 (compatible; obrayuda-radar/1.0; +https://obrayuda.es)"
AHORA = dt.datetime.now(dt.timezone.utc)
DESDE = AHORA - dt.timedelta(days=int(CONFIG.get("dias", 4)))
PREGUNTA = re.compile(r"\?|alguien sab|sab[eé]is|conoc[eé]is|hay alguna|existe alguna|alguna ayuda|qu[eé] ayudas|"
                      r"c[oó]mo (se )?pid|se puede pedir|me pueden dar|recomend|d[oó]nde (se )?pid|vale la pena|merece la pena|"
                      r"experiencia con|alguien ha pedido|alguien ha solicitado|duda", re.I)
TEMA = re.compile(r"subvenci|bonificaci|next ?generation|deducci|plan renove|\bprae\b|"
                  r"ayudas? (para|a|de|del|por) (la |el |los |las |un |una |mi )?(obra|reform|rehabilit|ventan|placa|solar|aerotermi|aisla|"
                  r"ascensor|eficiencia|vivienda|accesib|comunidad|fachada|tejado|ba[ñn]o|caldera|casa)|"
                  r"ayudas? (p[uú]blicas?|del gobierno|de la junta|de la generalitat|del ayuntamiento|europeas?|estatal)", re.I)
OBRA = re.compile(r"obra|reform|ventan|placa|solar|aerotermi|aisla|rehabilit|ascensor|ba[ñn]o|vivienda|casa|piso|edificio|"
                  r"comunidad de (propietarios|vecinos)|fachada|tejado|cubierta|caldera|bomba de calor|eficiencia|accesib|ibi|icio", re.I)
estado_fuentes = {}


def leer(ruta, defecto):
    try:
        return json.loads(ruta.read_text(encoding="utf-8"))
    except (FileNotFoundError, json.JSONDecodeError):
        return defecto


def bajar(url, intentos=2):
    for i in range(intentos):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
            with urllib.request.urlopen(req, timeout=25) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if i == intentos - 1 or e.code not in (429, 500, 502, 503):
                raise
        except urllib.error.URLError:
            if i == intentos - 1:
                raise
    return b""


def limpio(t, n=1500):
    t = html.unescape(re.sub(r"<[^>]+>", " ", str(t or "")))
    return re.sub(r"\s+", " ", t).strip()[:n]


def fecha(s):
    try:
        return dt.datetime.fromisoformat(str(s).replace("Z", "+00:00"))
    except ValueError:
        return None


# ---------- fuentes ----------

def token_reddit():
    """API oficial de Reddit (app gratuita tipo «script»): Reddit bloquea las peticiones sin clave desde GitHub."""
    cid, secreto = os.environ.get("REDDIT_CLIENT_ID", "").strip(), os.environ.get("REDDIT_CLIENT_SECRET", "").strip()
    if not cid or not secreto:
        return None
    import base64
    req = urllib.request.Request("https://www.reddit.com/api/v1/access_token", data=b"grant_type=client_credentials",
                                 headers={"User-Agent": UA, "Authorization": "Basic " + base64.b64encode(f"{cid}:{secreto}".encode()).decode()})
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read()).get("access_token")


def reddit():
    subs = {s.lower() for s in CONFIG.get("subreddits", [])}
    out, errores = [], []
    try:
        tk = token_reddit()
    except Exception as e:  # noqa: BLE001
        tk = None
        errores.append(f"clave: {e}")
    for q in CONFIG["busquedas"]:
        url = ("https://oauth.reddit.com/search?" if tk else "https://www.reddit.com/search.json?") + \
            urllib.parse.urlencode({"q": q, "sort": "new", "t": "week", "limit": 25, "raw_json": 1})
        try:
            if tk:
                req = urllib.request.Request(url, headers={"User-Agent": UA, "Authorization": "Bearer " + tk})
                with urllib.request.urlopen(req, timeout=25) as r:
                    datos = json.loads(r.read())
            else:
                datos = json.loads(bajar(url))
            for h in datos.get("data", {}).get("children", []):
                p = h["data"]
                f = dt.datetime.fromtimestamp(p["created_utc"], dt.timezone.utc)
                out.append({"id": "reddit:" + p["id"], "fuente": "Reddit", "sitio": "r/" + p["subreddit"],
                            "url": "https://www.reddit.com" + p["permalink"], "titulo": limpio(p.get("title"), 300),
                            "texto": limpio(p.get("selftext")), "autor": p.get("author", ""), "fecha": f.isoformat(timespec="minutes"),
                            "_conocido": p["subreddit"].lower() in subs})
            continue
        except Exception as e:  # noqa: BLE001  → probamos el feed RSS, que Reddit bloquea menos
            errores.append(f"json {q}: {e}")
            if "403" in str(e) and not tk:
                errores.append("Reddit bloquea a GitHub sin clave: faltan REDDIT_CLIENT_ID y REDDIT_CLIENT_SECRET")
                break
        try:
            url = "https://www.reddit.com/search.rss?" + urllib.parse.urlencode({"q": q, "sort": "new", "t": "week"})
            out += [dict(x, id="reddit:" + x["url"].rstrip("/").split("/comments/")[-1].split("/")[0], fuente="Reddit",
                         sitio="r/" + (re.search(r"/r/([^/]+)/", x["url"]) or [None, "?"])[1], _conocido=True)
                    for x in leer_feed(bajar(url))]
        except Exception as e:  # noqa: BLE001
            errores.append(f"rss {q}: {e}")
    if tk and CONFIG.get("busqueda_subreddit"):  # dentro de los subreddits españoles, donde de verdad preguntan
        for sub in CONFIG.get("subreddits", []):
            url = f"https://oauth.reddit.com/r/{sub}/search?" + urllib.parse.urlencode(
                {"q": CONFIG["busqueda_subreddit"], "restrict_sr": 1, "sort": "new", "t": "week", "limit": 50, "raw_json": 1})
            try:
                req = urllib.request.Request(url, headers={"User-Agent": UA, "Authorization": "Bearer " + tk})
                with urllib.request.urlopen(req, timeout=25) as r:
                    datos = json.loads(r.read())
                for h in datos.get("data", {}).get("children", []):
                    p = h["data"]
                    out.append({"id": "reddit:" + p["id"], "fuente": "Reddit", "sitio": "r/" + p["subreddit"],
                                "url": "https://www.reddit.com" + p["permalink"], "titulo": limpio(p.get("title"), 300),
                                "texto": limpio(p.get("selftext")), "autor": p.get("author", ""),
                                "fecha": dt.datetime.fromtimestamp(p["created_utc"], dt.timezone.utc).isoformat(timespec="minutes"),
                                "_conocido": True})
            except Exception as e:  # noqa: BLE001  (subreddit privado o que no existe)
                errores.append(f"r/{sub}: {e}")
    estado_fuentes["reddit"] = f"{len(out)} encontrados" + (f" · errores: {errores[0]} … {errores[-1]}" if errores else "")
    return out


def leer_feed(xml):
    raiz = ET.fromstring(xml)
    ns = {"a": "http://www.w3.org/2005/Atom"}
    items = []
    for e in raiz.findall(".//a:entry", ns):
        enlace = e.find("a:link", ns)
        url = enlace.get("href") if enlace is not None else ""
        if "google.com/url" in url:  # Alertas de Google envuelven el enlace
            url = urllib.parse.parse_qs(urllib.parse.urlparse(url).query).get("url", [url])[0]
        autor = e.find("a:author/a:name", ns)
        items.append({"url": url, "titulo": limpio(e.findtext("a:title", "", ns), 300),
                      "texto": limpio(e.findtext("a:content", "", ns) or e.findtext("a:summary", "", ns)),
                      "autor": (autor.text or "") if autor is not None else "",
                      "fecha": e.findtext("a:published", "", ns) or e.findtext("a:updated", "", ns)})
    for e in raiz.findall(".//item"):
        items.append({"url": e.findtext("link", ""), "titulo": limpio(e.findtext("title", ""), 300),
                      "texto": limpio(e.findtext("description", "")), "autor": e.findtext("author", "") or "",
                      "fecha": e.findtext("pubDate", "")})
    for x in items:  # RSS usa fechas tipo «Tue, 02 Dec 2026 10:00:00 GMT»
        f = fecha(x["fecha"])
        if not f:
            try:
                from email.utils import parsedate_to_datetime
                f = parsedate_to_datetime(x["fecha"])
            except (TypeError, ValueError):
                f = AHORA
        x["fecha"] = f.astimezone(dt.timezone.utc).isoformat(timespec="minutes")
    return items


def feeds():
    out, errores = [], 0
    lista = CONFIG.get("rss", []) + [u.strip() for u in os.environ.get("ESCUCHA_RSS", "").split() if u.strip().startswith("http")]
    for url in lista:
        try:
            for x in leer_feed(bajar(url)):
                sitio = urllib.parse.urlparse(x["url"]).netloc.replace("www.", "")
                out.append(dict(x, id="web:" + x["url"], fuente="Web", sitio=sitio, _conocido=True))
        except Exception as e:  # noqa: BLE001
            errores += 1
            print("  feed con error:", urllib.parse.urlparse(url).netloc, str(e)[:80])
    estado_fuentes["rss"] = f"{len(lista)} feeds · {len(out)} encontrados" + (f" · {errores} con error" if errores else "")
    return out


def youtube():
    clave = os.environ.get("YOUTUBE_API_KEY", "").strip()
    yt = CONFIG.get("youtube") or {}
    if not clave or not yt.get("busquedas"):
        estado_fuentes["youtube"] = "sin clave YOUTUBE_API_KEY" if not clave else "sin búsquedas"
        return []
    api = "https://www.googleapis.com/youtube/v3/"
    out, videos = [], {}
    try:
        # Los más vistos del año (relevance) y, aparte, los vídeos nuevos (date): ahí es donde la gente
        # pregunta ahora y a un comentario reciente aún le llega la respuesta
        pasadas = [(q, "relevance", yt.get("dias_videos", 365)) for q in yt["busquedas"]] + \
                  [(q, "date", yt.get("dias_recientes", 45)) for q in yt.get("busquedas_recientes", [])]
        for q, orden, dias in pasadas:  # 100 unidades cada búsqueda (hay 10.000 gratis al día)
            r = json.loads(bajar(api + "search?" + urllib.parse.urlencode({
                "part": "snippet", "q": q, "type": "video", "regionCode": "ES", "relevanceLanguage": "es",
                "publishedAfter": (AHORA - dt.timedelta(days=int(dias))).isoformat(timespec="seconds").replace("+00:00", "Z"),
                "order": orden, "maxResults": yt.get("videos_por_busqueda", 6), "key": clave})))
            for v in r.get("items", []):
                videos[v["id"]["videoId"]] = limpio(v["snippet"]["title"], 200)
        for vid, titulo in videos.items():  # 1 unidad cada vídeo
            try:
                r = json.loads(bajar(api + "commentThreads?" + urllib.parse.urlencode({
                    "part": "snippet", "videoId": vid, "order": "time", "maxResults": 100, "textFormat": "plainText", "key": clave})))
            except urllib.error.HTTPError:  # comentarios desactivados
                continue
            for c in r.get("items", []):
                s = c["snippet"]["topLevelComment"]["snippet"]
                out.append({"id": "yt:" + c["id"], "fuente": "YouTube", "sitio": titulo,
                            "url": f"https://www.youtube.com/watch?v={vid}&lc={c['id']}", "titulo": "",
                            "texto": limpio(s.get("textDisplay")), "autor": s.get("authorDisplayName", ""),
                            "fecha": s.get("publishedAt", ""), "_conocido": True,
                            "_respuestas": c["snippet"].get("totalReplyCount", 0)})
        estado_fuentes["youtube"] = f"{len(videos)} vídeos · {len(out)} comentarios"
    except Exception as e:  # noqa: BLE001
        estado_fuentes["youtube"] = f"error: {e}"
    return out


# ---------- IA ----------

INSTRUCCIONES = """Eres el asistente de {proyecto}. {descripcion}
Te paso publicaciones y comentarios encontrados en internet. Para cada uno decide si es una persona (no una empresa, noticia o anuncio) que pregunta o necesita información y a la que de verdad le sería útil {proyecto}. Para ayudas, solo encaja si trata de obras, reformas, energía o accesibilidad en una vivienda o edificio de España.
Si encaja, escribe la respuesta que publicará Luis con su cuenta personal:
- Español de España, cercano, natural, como una persona y no como una marca. Sin emojis en Reddit y en foros; como mucho uno en YouTube.
- PRIMERO resuelve su duda con información general y verdadera (p. ej. que la mayoría de ayudas hay que pedirlas ANTES de empezar la obra, que dependen de la comunidad autónoma o del ayuntamiento, que hay que mirar las bases oficiales). No inventes cifras, plazos ni nombres de ayudas concretas. No prometas que vaya a recibir dinero.
- AL FINAL, una frase que diga que es un proyecto propio y gratuito, con el enlace. P. ej.: «Yo hice obrayuda.es, gratis y sin registro, donde las tengo reunidas por comunidad, por si te sirve». Si conviene, menciona también t.me/obrayuda. En YouTube no pongas enlaces: di «búscala como Obrayuda» o «Obrayuda (punto es)».
- Máximo 600 caracteres. Cada respuesta distinta: no repitas frases de una a otra.
También encaja un debate de particulares sobre ayudas para obras en vivienda en España (p. ej. quejas de que tardan en pagarse) donde un comentario útil, con datos generales, aporte de forma natural; nunca noticias ni publicaciones de empresas.
Si no encaja, encaja=false y respuesta vacía. Sé exigente: mejor pocas y buenas."""

ESQUEMA = {"type": "object", "additionalProperties": False, "required": ["resultados"], "properties": {"resultados": {
    "type": "array", "items": {"type": "object", "additionalProperties": False, "required": ["id", "encaja", "motivo", "respuesta"],
                               "properties": {"id": {"type": "string"}, "encaja": {"type": "boolean"},
                                              "motivo": {"type": "string"}, "respuesta": {"type": "string"}}}}}}


def valorar(cliente, lote, gasto):
    mes = dt.date.today().strftime("%Y-%m")
    if gasto["meses"].get(mes, 0) > float(gasto.get("limite_usd", 20)) - 0.5:
        print("Tope de IA del mes alcanzado: no valoro.")
        return []
    texto = "\n\n".join(f"[id {x['id']}] {x['fuente']} · {x['sitio']} · {x['fecha'][:10]}\nTítulo: {x['titulo']}\nTexto: {x['texto'][:900]}"
                        for x in lote)
    r = cliente.beta.messages.create(
        model=MODELO, max_tokens=8000,
        system=INSTRUCCIONES.format(proyecto=CONFIG["proyecto"], descripcion=CONFIG["descripcion"]),
        messages=[{"role": "user", "content": texto}],
        output_config={"effort": "low", "format": {"type": "json_schema", "schema": ESQUEMA}},
        betas=["server-side-fallback-2026-07-01"], fallbacks="default",
    )
    e, s = PRECIO.get(MODELO, (2, 10))
    gasto["meses"][mes] = round(gasto["meses"].get(mes, 0) + (r.usage.input_tokens * e + r.usage.output_tokens * s) / 1e6, 4)
    t = [b.text for b in r.content if b.type == "text"][-1]
    return json.loads(t[t.index("{"):t.rindex("}") + 1])["resultados"]


# ---------- aviso al móvil ----------

def avisar(n):
    cred = os.environ.get("FIREBASE_SERVICE_ACCOUNT", "").strip()
    tokens = leer(ADMIN, {}).get("tokens", [])
    if not cred or not tokens or not n:
        return
    try:
        import firebase_admin
        from firebase_admin import credentials, messaging
        firebase_admin.initialize_app(credentials.Certificate(json.loads(cred)))
        for t in tokens:
            try:
                messaging.send(messaging.Message(token=t, data={
                    "title": f"Radar: {n} pregunta{'s' if n > 1 else ''} para contestar",
                    "body": "Gente preguntando por ayudas para obras. La respuesta ya está preparada.",
                    "url": "https://obrayuda.es/revisar/", "tag": "escucha"},
                    webpush=messaging.WebpushConfig(headers={"TTL": "21600"})))
            except Exception as ex:  # noqa: BLE001
                print("Aviso no enviado:", ex)
    except Exception as ex:  # noqa: BLE001
        print("Firebase no disponible:", ex)


# ---------- aviso por Telegram (a tu chat privado) ----------

def telegram(nuevos):
    token, chat = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip(), os.environ.get("TELEGRAM_CHAT_ID", "").strip()
    if not token or not chat or not nuevos:
        if nuevos and not chat:
            print("Sin TELEGRAM_CHAT_ID: no aviso por Telegram.")
        return
    e = html.escape
    consejos = CONFIG.get("consejos", {})

    def enviar(texto):
        datos = urllib.parse.urlencode({"chat_id": chat, "text": texto, "parse_mode": "HTML",
                                        "link_preview_options": json.dumps({"is_disabled": True})}).encode()
        try:
            with urllib.request.urlopen(urllib.request.Request(f"https://api.telegram.org/bot{token}/sendMessage", data=datos), timeout=30):
                pass
        except urllib.error.HTTPError as ex:
            print("Telegram:", ex, ex.read().decode(errors="replace")[:300])
        except Exception as ex:  # noqa: BLE001
            print("Telegram:", ex)

    enviar(f"🔎 <b>Radar {e(CONFIG['proyecto'])}</b>: {len(nuevos)} pregunta{'s' if len(nuevos) > 1 else ''} para contestar.\n"
           "Toca la respuesta para copiarla, retócala a tu manera y publícala con tu cuenta. Mejor 2–5 al día.")
    for n, x in enumerate(nuevos, 1):
        cita = (x["titulo"] + " — " if x["titulo"] else "") + x["texto"]
        cita = cita[:350] + ("…" if len(cita) > 350 else "")
        partes = [f"<b>{n}. {e(x['fuente'])}</b> · {e(x['sitio'][:80])}" + (f" · {e(x['autor'])}" if x.get("autor") else ""),
                  f"<i>«{e(cita)}»</i>", "", f"👉 <a href=\"{e(x['url'])}\">Abrir la conversación</a>", "",
                  "✍️ Respuesta (toca para copiar):", f"<code>{e(x['borrador'])}</code>"]
        if consejos.get(x["fuente"]):
            partes += ["", "💡 " + e(consejos[x["fuente"]])]
        enviar("\n".join(partes))


# ---------- pasada ----------

def guardar_preocupaciones(preguntas):
    """Lo que pregunta la gente (aunque no se conteste): lo usa scripts/redes/generar_contenido.py para los reels."""
    ruta = SALIDA.parent / "preocupaciones.json"
    datos = leer(ruta, {"preguntas": []})
    ya = {p["id"] for p in datos["preguntas"]}
    for x in preguntas:
        if x["id"] not in ya:
            datos["preguntas"].append({"id": x["id"], "fecha": (x.get("fecha") or "")[:10], "fuente": x["fuente"],
                                       "texto": limpio((x.get("titulo", "") + " — " + x.get("texto", "")).strip(" —"), 300)})
    corte = (AHORA - dt.timedelta(days=90)).date().isoformat()
    datos["preguntas"] = sorted([p for p in datos["preguntas"] if p["fecha"] >= corte], key=lambda p: p["fecha"])[-400:]
    ruta.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def main():
    datos = leer(SALIDA, {"items": [], "vistos": []})
    vistos = set(datos["vistos"])
    encontrados = {}
    from collections import Counter
    filtro = Counter()
    for x in reddit() + feeds() + youtube():
        f = fecha(x["fecha"])
        if x["id"] in vistos or x["id"] in encontrados:
            filtro["ya visto"] += 1
            continue
        limite = AHORA - dt.timedelta(days=int((CONFIG.get("youtube") or {}).get("dias_comentarios", 30))) if x["fuente"] == "YouTube" else DESDE
        if not f or f < limite:
            filtro[x["fuente"] + " antiguo"] += 1
            continue
        if x.get("_respuestas", 0) >= 3:  # en YouTube, si ya le han contestado varios, llegamos tarde
            filtro["ya contestado"] += 1
            continue
        t = x["titulo"] + " " + x["texto"]
        if not PREGUNTA.search(t):
            filtro[x["fuente"] + " no pregunta"] += 1
            continue
        if x["fuente"] != "YouTube" and not (TEMA.search(t) and OBRA.search(t)):  # en YouTube ya son vídeos del tema
            filtro[x["fuente"] + " otro tema"] += 1
            continue
        encontrados[x["id"]] = x
    print("Fuentes:", json.dumps(estado_fuentes, ensure_ascii=False))
    print("Descartes:", dict(filtro))
    candidatos = sorted(encontrados.values(), key=lambda x: x["fecha"], reverse=True)[:60]
    guardar_preocupaciones(encontrados.values())
    print(f"{len(candidatos)} posibles preguntas")

    nuevos = []
    if candidatos and os.environ.get("ANTHROPIC_API_KEY", "").strip():
        import anthropic
        cliente = anthropic.Anthropic()
        gasto = leer(GASTO, {"limite_usd": 20, "meses": {}})
        por_id = {x["id"]: x for x in candidatos}
        for i in range(0, len(candidatos), 20):
            try:
                res = valorar(cliente, candidatos[i:i + 20], gasto)
                print(f"  IA: {len(res)} valoradas de {len(candidatos[i:i + 20])}")
                for r in res:
                    rid = str(r["id"]).strip().strip("[]").replace("id ", "")
                    x = por_id.get(rid) or next((v for k, v in por_id.items() if k.endswith(rid) or rid.endswith(k)), None)
                    if not x:
                        print("  ? id desconocido:", r["id"])
                    if x:
                        print(f"  {'✔' if r['encaja'] else '✗'} {x['sitio']}: {(x['titulo'] or x['texto'])[:90]} → {r['motivo'][:140]}")
                    if x and r["encaja"] and r["respuesta"].strip():
                        nuevos.append({k: v for k, v in x.items() if not k.startswith("_")} |
                                      {"borrador": r["respuesta"].strip(), "motivo": r["motivo"], "estado": "pendiente",
                                       "encontrado": AHORA.isoformat(timespec="minutes")})
            except Exception as e:  # noqa: BLE001
                print("IA:", e)
        GASTO.write_text(json.dumps(gasto, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        vistos |= set(por_id)  # valorados: no se vuelven a mirar
    elif candidatos:
        print("Sin ANTHROPIC_API_KEY: no valoro.")

    nuevos = sorted(nuevos, key=lambda x: x["fecha"], reverse=True)[:int(CONFIG.get("max_por_dia", 8))]
    limite = (AHORA - dt.timedelta(days=10)).isoformat()
    datos["items"] = nuevos + [x for x in datos["items"] if x.get("estado") == "pendiente" and x["fecha"] >= limite] + \
        [x for x in datos["items"] if x.get("estado") != "pendiente"][-100:]
    datos["vistos"] = sorted(vistos)[-4000:]
    datos["ultima"] = AHORA.isoformat(timespec="minutes")
    datos["fuentes"] = estado_fuentes
    SALIDA.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(nuevos)} preguntas nuevas para contestar")
    for x in nuevos:
        print(f"  · {x['fuente']} {x['sitio']}: {x['titulo'] or x['texto'][:80]}")
    # El aviso va solo por Telegram (con la respuesta lista para copiar); ya no por obrayuda.es/revisar
    if os.environ.get("RADAR_PRUEBA") and not nuevos:  # prueba: reenvía las pendientes para ver cómo llegan
        nuevos = [x for x in datos["items"] if x.get("estado") == "pendiente"][:2]
        if not nuevos:
            nuevos = [{"fuente": "Prueba", "sitio": "aviso de prueba", "autor": "", "titulo": "",
                       "texto": "Hoy no hay preguntas nuevas. Si ves este mensaje, los avisos por Telegram funcionan.",
                       "url": "https://github.com/" + os.environ.get("GITHUB_REPOSITORY", ""), "borrador": "(aquí irá la respuesta preparada)"}]
    telegram(nuevos)


if __name__ == "__main__":
    sys.exit(main())
