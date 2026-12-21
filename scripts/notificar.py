#!/usr/bin/env python3
"""Envía las notificaciones push de Obrayuda.

Se ejecuta en GitHub después de cada publicación (y por tanto cada mañana). Para cada
persona suscrita (colección «suscripciones» de Firestore) decide si tiene algo que contarle:

  1. Plazos: una ayuda que guardó cierra dentro de 7 días o mañana.
  2. Ayudas nuevas en su comunidad o provincia que encajan con sus tipos de obra.

Como mucho envía una notificación por persona y día. Las ayudas ya avisadas se apuntan
en revision/notificadas.json para no repetirlas. La primera vez solo apunta las que ya
existen, sin enviar nada, para no avisar de golpe de ayudas antiguas.

Necesita el secreto FIREBASE_SERVICE_ACCOUNT (el JSON de la cuenta de servicio). Si no
está, no hace nada: así la publicación funciona antes de configurar Firebase.
"""
import datetime as dt
import json
import re
import os
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
AYUDAS = RAIZ / "web" / "data" / "ayudas.json"
NOTIFICADAS = RAIZ / "revision" / "notificadas.json"
CANDIDATAS = RAIZ / "revision" / "candidatas.json"
ADMIN = RAIZ / "revision" / "admin.json"  # móviles del responsable, añadidos desde /revisar/
DOMINIO = "https://obrayuda.es"


def estado_abierto(a, hoy):
    if a.get("cierra") and a["cierra"] < hoy.isoformat():
        return False
    return dt.date.fromisoformat(a["abre"]) <= hoy + dt.timedelta(days=30)


def zona(sub):
    return sub.get("prov") or sub.get("ccaa") or "tu zona"


def encaja(a, sub):
    if a["ccaa"] not in ("all", sub.get("ccaa")):
        return False
    if a.get("prov") and sub.get("prov") and a["prov"] != sub["prov"]:
        return False
    tipos = sub.get("tipos") or []
    return not tipos or bool(set(tipos) & set(a["tipo"]))


def planificar(ayudas, subs, avisadas, hoy):
    """Devuelve (envíos, ids_nuevas_avisadas). Cada envío: (id_doc, token, datos)."""
    nuevas = [a for a in ayudas if a["id"] not in avisadas and estado_abierto(a, hoy)]
    por_id = {a["id"]: a for a in ayudas}
    en7, en1 = (hoy + dt.timedelta(days=7)).isoformat(), (hoy + dt.timedelta(days=1)).isoformat()
    envios = []
    for doc_id, sub in subs:
        token = sub.get("token")
        if not token:
            continue
        datos = None
        if sub.get("plazos", True):
            for gid in sub.get("guardadas") or []:
                a = por_id.get(gid)
                if a and a.get("cierra") in (en7, en1):
                    dias = 7 if a["cierra"] == en7 else 1
                    datos = {"title": f"Queda{'n 7 días' if dias == 7 else ' 1 día'}: {a['title']}"[:110],
                             "body": f"{a['imp']}. Plazo hasta el {dt.date.fromisoformat(a['cierra']).strftime('%d/%m/%Y')}.",
                             "url": f"{DOMINIO}/?ayuda={a['id']}", "tag": f"plazo-{a['id']}"}
                    break
        if not datos and sub.get("nuevas", True):
            suyas = [a for a in nuevas if encaja(a, sub)]
            if len(suyas) == 1:
                a = suyas[0]
                datos = {"title": f"Nueva ayuda en {zona(sub)}"[:110],
                         "body": f"{a['title']} · {a['imp']}"[:180],
                         "url": f"{DOMINIO}/?ayuda={a['id']}", "tag": "nuevas"}
            elif suyas:
                datos = {"title": f"{len(suyas)} ayudas nuevas en {zona(sub)}"[:110],
                         "body": " · ".join(a["title"] for a in suyas[:2])[:180] + ("…" if len(suyas) > 2 else ""),
                         "url": f"{DOMINIO}/#ayudas", "tag": "nuevas"}
        if datos:
            envios.append((doc_id, token, datos))
    return envios, [a["id"] for a in nuevas]


def aviso_ia(registro, tokens):
    """Aviso al responsable cuando la IA se para: tope mensual alcanzado o sin saldo en la API de Claude.
    Una vez por motivo y mes."""
    diag = RAIZ / "revision" / "diagnostico-ia.json"
    if not diag.exists() or not tokens:
        return []
    d = json.loads(diag.read_text(encoding="utf-8"))
    sin_saldo = any("credit" in e.lower() or "saldo" in e.lower() or "billing" in e.lower() for e in d.get("errores", []))
    # Límite de gasto de la cuenta de Anthropic (console.anthropic.com → Settings → Limits), distinto del tope de Obrayuda
    limite = next((e for e in d.get("errores", []) if "usage limit" in e.lower()), None)
    tope = d.get("pendientes_por_tope", 0) > 0
    if not (sin_saldo or limite or tope):
        return []
    clave = ("saldo" if sin_saldo else "limite" if limite else "tope") + "-" + dt.date.today().strftime("%Y-%m")
    if clave in registro.get("avisos_ia", []):
        return []
    registro["avisos_ia"] = (registro.get("avisos_ia", []) + [clave])[-12:]
    if limite and not sin_saldo:
        vuelve = re.search(r"regain access on (\d{4})-(\d{2})-(\d{2})", limite)
        cuando = f"hasta el {int(vuelve.group(3))}/{int(vuelve.group(2))}" if vuelve else "hasta que se renueve"
        datos = {"title": "La IA ha llegado al límite de gasto de la cuenta",
                 "body": f"Ayudas nuevas sin rellenar y respuestas automáticas paradas {cuando}. "
                         "Si quieres que siga, sube el límite en console.anthropic.com (Settings → Limits).",
                 "url": "https://console.anthropic.com/settings/limits", "tag": "ia"}
    elif sin_saldo:
        datos = {"title": "La IA se ha quedado sin saldo",
                 "body": "Las ayudas nuevas te llegarán sin rellenar. Recarga en console.anthropic.com (Billing) si quieres que siga.",
                 "url": "https://console.anthropic.com/settings/billing", "tag": "ia"}
    else:
        datos = {"title": f"La IA ha llegado al tope del mes ({d.get('gasto_mes_usd')} de {d.get('limite_mes_usd')} $)",
                 "body": "Hasta el día 1, las ayudas nuevas te llegarán sin rellenar. Si quieres subir el tope, cambia limite_usd en revision/gasto-ia.json.",
                 "url": f"{DOMINIO}/revisar/", "tag": "ia"}
    return [(None, t, datos) for t in tokens]


def aviso_revision(registro, ayudas):
    """Aviso al responsable cuando hay candidatas nuevas por revisar o ayudas publicadas solas por la IA."""
    if not ADMIN.exists() or not CANDIDATAS.exists():
        return []
    tokens = json.loads(ADMIN.read_text(encoding="utf-8")).get("tokens", [])
    pend = [c for c in json.loads(CANDIDATAS.read_text(encoding="utf-8")).get("candidatas", [])
            if c.get("estado", "pendiente") == "pendiente"]
    ya = set(registro.get("revision_avisadas", []))
    registro["revision_avisadas"] = sorted(c["id"] for c in pend)
    nuevas = [c for c in pend if c["id"] not in ya]
    ya_auto = set(registro.get("auto_avisadas", []))
    auto = [a for a in ayudas if a.get("auto") and a["id"] not in ya_auto]
    registro["auto_avisadas"] = sorted(ya_auto | {a["id"] for a in auto})
    if not (nuevas or auto) or not tokens:
        return []
    partes = []
    if auto:
        partes.append(f"{len(auto)} publicada{'s' if len(auto) > 1 else ''} sola{'s' if len(auto) > 1 else ''}")
    if nuevas:
        partes.append(f"{len(nuevas)} por revisar")
    lugares = [c.get("muni") or c.get("ccaa") or c["title"][:40] for c in auto + nuevas]
    datos = {"title": "Ayudas nuevas: " + " y ".join(partes),
             "body": " · ".join(lugares[:4])[:180] + (f" y {len(lugares) - 4} más" if len(lugares) > 4 else "")
                     + f". Pendientes de revisar: {len(pend)}.",
             "url": f"{DOMINIO}/revisar/", "tag": "revisar"}
    return [(None, t, datos) for t in tokens]


def aviso_redes(registro):
    """Aviso al responsable cuando la IA deja contenido nuevo para redes por revisar."""
    ruta = RAIZ / "revision" / "redes-propuestas.json"
    if not ADMIN.exists() or not ruta.exists():
        return []
    tokens = json.loads(ADMIN.read_text(encoding="utf-8")).get("tokens", [])
    pend = [p["id"] for p in json.loads(ruta.read_text(encoding="utf-8")).get("propuestas", [])
            if p.get("estado", "pendiente") == "pendiente"]
    nuevas = [i for i in pend if i not in set(registro.get("redes_avisadas", []))]
    registro["redes_avisadas"] = pend
    if not nuevas or not tokens:
        return []
    datos = {"title": f"Contenido nuevo para redes: {len(nuevas)} por revisar",
             "body": "La IA ha preparado reels y carruseles. Apruébalos para que entren en el calendario.",
             "url": f"{DOMINIO}/revisar/", "tag": "redes"}
    return [(None, t, datos) for t in tokens]


def estadisticas(db, hoy):
    """Copia los contadores anónimos de los últimos 60 días (colección «visitas») a revision/estadisticas.json,
    para verlos en /revisar/. Son solo totales por día: no hay datos de nadie."""
    desde = (hoy - dt.timedelta(days=60)).isoformat()
    try:
        dias = {d.id: {k: int(v) for k, v in (d.to_dict() or {}).items()}
                for d in db.collection("visitas").stream() if d.id >= desde}
    except Exception as e:  # sin permisos o sin colección: no para las notificaciones
        print(f"Estadísticas no disponibles: {e}", file=sys.stderr)
        return
    (RAIZ / "revision" / "estadisticas.json").write_text(json.dumps(
        {"_leeme": "Contadores anónimos por día (solo de quien acepta la medición anónima).",
         "actualizado": dt.datetime.now().isoformat(timespec="minutes"), "dias": dict(sorted(dias.items()))},
        ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def main():
    hoy = dt.date.today()
    ayudas = json.loads(AYUDAS.read_text(encoding="utf-8"))["ayudas"]
    registro = json.loads(NOTIFICADAS.read_text(encoding="utf-8")) if NOTIFICADAS.exists() else None

    if registro is None:
        NOTIFICADAS.write_text(json.dumps({"_leeme": "Ayudas de las que ya se ha avisado por notificación.",
                                           "ids": sorted(a["id"] for a in ayudas)}, ensure_ascii=False, indent=1) + "\n",
                               encoding="utf-8")
        print("Primera ejecución: apuntadas las ayudas actuales sin enviar nada.")
        return

    credenciales = os.environ.get("FIREBASE_SERVICE_ACCOUNT", "").strip()
    if not credenciales:
        print("Firebase sin configurar (falta FIREBASE_SERVICE_ACCOUNT): no se envían notificaciones.")
        return

    import firebase_admin
    from firebase_admin import credentials, firestore, messaging

    firebase_admin.initialize_app(credentials.Certificate(json.loads(credenciales)))
    db = firestore.client()
    subs = [(d.id, d.to_dict()) for d in db.collection("suscripciones").stream()]
    estadisticas(db, hoy)
    if "--prueba" in sys.argv:
        envios = [(i, s["token"], {"title": "Prueba de Obrayuda", "body": "Las notificaciones funcionan. Te avisaremos de las ayudas nuevas en tu zona.",
                                   "url": f"{DOMINIO}/", "tag": "prueba"}) for i, s in subs if s.get("token")]
        avisadas = []
    else:
        envios, avisadas = planificar(ayudas, subs, set(registro["ids"]), hoy)
        envios += aviso_revision(registro, ayudas)
        envios += aviso_redes(registro)
        if ADMIN.exists():
            envios += aviso_ia(registro, json.loads(ADMIN.read_text(encoding="utf-8")).get("tokens", []))

    ok = borradas = 0
    errores = []
    for doc_id, token, datos in envios:
        msg = messaging.Message(token=token, data=datos,
                                webpush=messaging.WebpushConfig(headers={"TTL": "86400", "Urgency": "normal"}))
        try:
            messaging.send(msg)
            ok += 1
        except (messaging.UnregisteredError, messaging.SenderIdMismatchError) as e:
            if doc_id:
                db.collection("suscripciones").document(doc_id).delete()
            else:  # móvil del responsable que ya no recibe avisos: se quita y se vuelve a avisar de lo pendiente
                admin = json.loads(ADMIN.read_text(encoding="utf-8"))
                admin["tokens"] = [t for t in admin.get("tokens", []) if t != token]
                ADMIN.write_text(json.dumps(admin, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
                registro["revision_avisadas"] = []
            borradas += 1
            errores.append(f"{type(e).__name__}: {str(e)[:200]}")
        except Exception as e:  # un fallo con una persona no para el resto
            print(f"  error con {doc_id[:8]}…: {e}", file=sys.stderr)
            errores.append(f"{type(e).__name__}: {str(e)[:300]}")

    registro["ids"] = sorted(set(registro["ids"]) | set(avisadas))
    NOTIFICADAS.write_text(json.dumps(registro, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Suscripciones: {len(subs)}. Notificaciones enviadas: {ok}. Suscripciones caducadas borradas: {borradas}.")
    # Informe sin datos personales, para revisar desde el repositorio si algo falla.
    (RAIZ / "revision" / "diagnostico-notificaciones.json").write_text(json.dumps({
        "fecha": dt.datetime.now().isoformat(timespec="minutes"), "modo": "prueba" if "--prueba" in sys.argv else "diario",
        "suscripciones": len(subs), "con_algo_que_enviar": len(envios), "enviadas": ok, "caducadas_borradas": borradas,
        "zonas": sorted({f"{s.get('ccaa')}/{s.get('prov')}" for _, s in subs}), "errores": errores[:10]},
        ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
