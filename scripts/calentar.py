#!/usr/bin/env python3
"""Calentar cuentas: cada mañana te manda por Telegram qué hacer hoy para ganar presencia.

Lo lanza .github/workflows/calentar.yml (desde el Reloj). Configuración en scripts/calentar.json.

· Reddit (tu cuenta personal): 2-3 publicaciones recientes de subreddits españoles sobre obras, casa o energía
  donde puedes ayudar, con un comentario preparado SIN enlaces, y qué votar.
· Instagram (@obrayuda): las últimas publicaciones de cuentas del tema (cuentas profesionales de la lista),
  para darles «me gusta» y dejar un comentario útil, sin promoción.
· Facebook: una tarea sencilla del día (grupos, páginas oficiales, compartir).

Las primeras semanas (dias_sin_enlaces) todo va sin enlaces ni promoción: solo participar y ayudar.
Nada se publica solo: lo haces tú, a mano.

Necesita TELEGRAM_BOT_TOKEN y TELEGRAM_CHAT_ID; ANTHROPIC_API_KEY para los comentarios; REDDIT_CLIENT_ID y
REDDIT_CLIENT_SECRET; META_PAGE_TOKEN para Instagram.
"""
import datetime as dt
import html
import json
import os
import random
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent / "redes"))
import escucha as E  # noqa: E402  (Reddit, descarga, limpieza de texto)

RAIZ = Path(__file__).resolve().parent.parent
CONFIG = json.loads((RAIZ / "scripts" / "calentar.json").read_text(encoding="utf-8"))
GASTO = RAIZ / "revision" / "gasto-ia.json"
HECHOS = RAIZ / "revision" / "calentar.json"
MODELO = os.environ.get("ESCUCHA_MODEL") or "claude-haiku-5-5"
AHORA = dt.datetime.now(dt.timezone.utc)
HOY = dt.date.today()
DIA = (HOY - dt.date.fromisoformat(CONFIG["inicio"])).days + 1
SIN_ENLACES = DIA <= int(CONFIG.get("dias_sin_enlaces", 14))


def leer(ruta, defecto):
    try:
        return json.loads(ruta.read_text(encoding="utf-8"))
    except (FileNotFoundError, json.JSONDecodeError):
        return defecto


# ---------- Reddit ----------

def reddit(vistos):
    cfg = CONFIG["reddit"]
    tema = re.compile(cfg["tema"], re.I)
    try:
        tk = E.token_reddit()
    except Exception as e:  # noqa: BLE001
        print("Reddit sin clave:", e)
        return []
    if not tk:
        print("Reddit: faltan REDDIT_CLIENT_ID y REDDIT_CLIENT_SECRET")
        return []
    out = []
    for sub in cfg["subreddits"]:
        try:
            req = urllib.request.Request(f"https://oauth.reddit.com/r/{sub}/new?limit=50&raw_json=1",
                                         headers={"User-Agent": E.UA, "Authorization": "Bearer " + tk})
            with urllib.request.urlopen(req, timeout=25) as r:
                datos = json.loads(r.read())
        except Exception as e:  # noqa: BLE001
            print(f"r/{sub}:", e)
            continue
        for h in datos.get("data", {}).get("children", []):
            p = h["data"]
            f = dt.datetime.fromtimestamp(p["created_utc"], dt.timezone.utc)
            t = (p.get("title") or "") + " " + (p.get("selftext") or "")
            if ("reddit:" + p["id"]) in vistos or AHORA - f > dt.timedelta(hours=36) or not tema.search(t):
                continue
            if p.get("over_18") or p.get("locked") or p.get("num_comments", 0) > 40:  # muy llenos: tu comentario se pierde
                continue
            out.append({"id": "reddit:" + p["id"], "sitio": "r/" + p["subreddit"], "url": "https://www.reddit.com" + p["permalink"],
                        "titulo": E.limpio(p.get("title"), 300), "texto": E.limpio(p.get("selftext"), 900),
                        "comentarios": p.get("num_comments", 0)})
    print(f"Reddit: {len(out)} publicaciones del tema")
    return out[:40]


# ---------- Instagram ----------

def instagram(vistos):
    token = os.environ.get("META_PAGE_TOKEN", "").strip()
    if not token:
        print("Instagram: falta META_PAGE_TOKEN")
        return []
    from redes import graph
    try:
        yo = graph("GET", "me", token, fields="id,name,instagram_business_account{id,username}")
        ig = yo["instagram_business_account"]["id"]
    except Exception as e:  # noqa: BLE001
        print("Instagram:", e)
        return []
    out, dias = [], int(CONFIG["instagram"].get("dias", 3))
    for cuenta in CONFIG["instagram"]["cuentas"]:
        try:
            r = graph("GET", ig, token, fields=f"business_discovery.username({cuenta})"
                      "{username,followers_count,media.limit(4){id,caption,permalink,timestamp,comments_count,like_count}}")
        except RuntimeError as e:  # cuenta personal, privada o que no existe
            print(f"@{cuenta}: no se puede consultar ({str(e)[:90]})")
            continue
        bd = r.get("business_discovery", {})
        for m in bd.get("media", {}).get("data", []):
            f = E.fecha(m.get("timestamp", "").replace("+0000", "+00:00"))
            if ("ig:" + m["id"]) in vistos or not f or AHORA - f > dt.timedelta(days=dias):
                continue
            out.append({"id": "ig:" + m["id"], "sitio": "@" + bd.get("username", cuenta), "url": m["permalink"],
                        "titulo": "", "texto": E.limpio(m.get("caption"), 700), "comentarios": m.get("comments_count", 0)})
    print(f"Instagram: {len(out)} publicaciones recientes")
    return out


# ---------- IA: elegir y preparar comentarios ----------

INSTRUCCIONES = """Ayudas a Luis a ganar presencia en redes sin hacer spam. Luis lleva Obrayuda (obrayuda.es), una web gratuita con las ayudas públicas para obras en vivienda en España, y sabe de reformas, eficiencia energética, comunidades de vecinos y subvenciones.
Te paso publicaciones recientes de Reddit (cuenta personal de Luis) y de Instagram (cuenta @obrayuda). Elige las mejores para participar hoy (como mucho {max_r} de Reddit y {max_i} de Instagram) y escribe un comentario para cada una:
- Elige aquellas donde Luis pueda aportar algo útil de verdad: una duda que sabe resolver, un consejo práctico, una experiencia. Descarta polémicas, política, temas personales delicados y publicaciones de empresas vendiendo algo.
- Español de España, natural, como una persona; nada de tono de marca. Reddit: sin emojis, 2-4 frases. Instagram: 1-2 frases, cercano, como mucho un emoji, que aporte algo (no «¡Qué buen post!»).
- {enlaces}
- No inventes cifras, plazos ni nombres de ayudas. Si la duda depende de la comunidad autónoma o de la convocatoria, dilo.
Devuelve solo las elegidas."""

ESQUEMA = {"type": "object", "additionalProperties": False, "required": ["elegidas"], "properties": {"elegidas": {
    "type": "array", "items": {"type": "object", "additionalProperties": False, "required": ["id", "comentario"],
                               "properties": {"id": {"type": "string"}, "comentario": {"type": "string"}}}}}}


def elegir(rd, ins):
    if not (rd or ins) or not os.environ.get("ANTHROPIC_API_KEY", "").strip():
        return {}
    gasto = leer(GASTO, {"limite_usd": 20, "meses": {}})
    mes = HOY.strftime("%Y-%m")
    if gasto["meses"].get(mes, 0) > float(gasto.get("limite_usd", 20)) - 0.5:
        print("Tope de IA del mes alcanzado")
        return {}
    import anthropic
    enlaces = ("SIN enlaces y SIN mencionar Obrayuda: estas semanas solo se trata de ayudar y que la cuenta coja confianza."
               if SIN_ENLACES else
               "Normalmente sin enlaces ni promoción. Solo si alguien pregunta justo por ayudas para obras, puede terminar con «yo hice obrayuda.es, gratis, por si te sirve».")
    texto = "\n\n".join(f"[id {x['id']}] {x['sitio']} · {x['comentarios']} comentarios\nTítulo: {x['titulo']}\nTexto: {x['texto']}"
                        for x in rd + ins)
    r = anthropic.Anthropic().beta.messages.create(
        model=MODELO, max_tokens=6000,
        system=INSTRUCCIONES.format(max_r=CONFIG["reddit"]["max"], max_i=CONFIG["instagram"]["max"], enlaces=enlaces),
        messages=[{"role": "user", "content": texto}],
        output_config={"effort": "low", "format": {"type": "json_schema", "schema": ESQUEMA}},
        betas=["server-side-fallback-2026-07-01"], fallbacks="default",
    )
    precio = {"claude-haiku-5-5": (0.10, 0.50)}.get(MODELO, (2, 10))
    gasto["meses"][mes] = round(gasto["meses"].get(mes, 0) + (r.usage.input_tokens * precio[0] + r.usage.output_tokens * precio[1]) / 1e6, 4)
    GASTO.write_text(json.dumps(gasto, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    t = [b.text for b in r.content if b.type == "text"][-1]
    return {str(x["id"]).strip("[] ").replace("id ", ""): x["comentario"] for x in json.loads(t[t.index("{"):t.rindex("}") + 1])["elegidas"]}


# ---------- Telegram ----------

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


def main():
    hechos = leer(HECHOS, {"vistos": []})
    vistos = set(hechos["vistos"])
    rd, ins = reddit(vistos), instagram(vistos)
    try:
        coment = elegir(rd, ins)
    except Exception as e:  # noqa: BLE001
        print("IA:", e)
        coment = {}
    e = html.escape
    fase = ("🌱 Fase de calentar: <b>sin enlaces</b>, solo ayudar y participar." if SIN_ENLACES else
            "🌿 Ya puedes mencionar Obrayuda cuando encaje (las preguntas buenas te llegan por el radar).")
    enviar(f"☀️ <b>Calentar cuentas · día {DIA}</b>\n{fase}\nUnos 10 minutos. Retoca los comentarios a tu manera.")

    elegidos_r = [x for x in rd if x["id"] in coment]
    if elegidos_r:
        enviar("🟠 <b>Reddit</b> (tu cuenta personal)\nVota a favor la publicación y deja el comentario. "
               "Vota también 2-3 comentarios buenos de otros: suma karma y Reddit te ve como usuario normal.")
        for x in elegidos_r:
            enviar(f"<b>{e(x['sitio'])}</b> · {e(x['titulo'][:200])}\n👉 <a href=\"{e(x['url'])}\">Abrir</a>\n\n"
                   f"✍️ Comentario (toca para copiar):\n<code>{e(coment[x['id']])}</code>")
    else:
        enviar("🟠 <b>Reddit</b>: hoy no hay nada bueno para comentar. Entra en r/askspain o r/bricolaje, "
               "vota 5 publicaciones o comentarios útiles y únete a los subreddits de tu ciudad.")

    elegidos_i = [x for x in ins if x["id"] in coment]
    if elegidos_i:
        enviar("📸 <b>Instagram</b> (con @obrayuda)\nDale «me gusta», deja el comentario y, si te aporta, sigue la cuenta.")
        for x in elegidos_i:
            enviar(f"<b>{e(x['sitio'])}</b> · {e(x['texto'][:160])}…\n👉 <a href=\"{e(x['url'])}\">Abrir</a>\n\n"
                   f"✍️ Comentario (toca para copiar):\n<code>{e(coment[x['id']])}</code>")
    else:
        enviar("📸 <b>Instagram</b>: hoy entra 5 minutos en la pestaña Explorar con @obrayuda, busca #reformas o "
               "#ahorroenergetico y da «me gusta» a 10 publicaciones y comenta 2 de cuentas pequeñas del tema.")

    tareas = CONFIG.get("facebook", [])
    if tareas:
        enviar("📘 <b>Facebook</b>: " + e(tareas[(DIA - 1) % len(tareas)]))

    hechos["vistos"] = sorted(vistos | {x["id"] for x in elegidos_r + elegidos_i})[-3000:]
    hechos["ultimo"] = AHORA.isoformat(timespec="minutes")
    HECHOS.write_text(json.dumps(hechos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Día {DIA}: {len(elegidos_r)} Reddit, {len(elegidos_i)} Instagram")


if __name__ == "__main__":
    sys.exit(main())
