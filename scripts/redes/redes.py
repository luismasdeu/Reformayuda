#!/usr/bin/env python3
"""Publicaciones automáticas de Obrayuda en Instagram y Facebook.

Lo lanza .github/workflows/redes.yml una vez al día:

  python scripts/redes/redes.py planificar   → decide qué toca hoy y deja su spec en
                                              docs/redes/publicadas/<fecha>-<nombre>/
  (node scripts/redes/carrusel.mjs genera las imágenes y el workflow las sube al repositorio)
  python scripts/redes/redes.py publicar DIR → publica ese carrusel en Instagram y Facebook

Calendario:
  Carrusel (mediodía):
    lunes, miércoles y viernes → una ayuda abierta (la mejor que aún no se haya publicado)
    martes, jueves y sábado    → un consejo del banco (docs/redes/banco/, en orden)
    domingo                    → descanso
  Reel (tarde), todos los días: se alternan los guiones de docs/redes/reels/ (en orden)
    y reels hechos solos con una ayuda abierta («Si vives en…, esto te interesa»).
Si un día no hay de un tipo, se usa el otro.

Una ayuda puede tener un carrusel hecho a mano en docs/redes/ayudas/<id>.json; si no,
se genera solo con sus datos. Todo queda apuntado en revision/redes.json.

Necesita el secreto META_PAGE_TOKEN (token de la página de Facebook con permisos de
Instagram). Sin él no hace nada.
"""
import datetime as dt
import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RAIZ / "scripts"))
from telegram import fecha, lugar  # noqa: E402

sys.path.insert(0, str(RAIZ / "scripts" / "redes"))
import voz_gemini  # noqa: E402

AYUDAS = RAIZ / "web" / "data" / "ayudas.json"
REGISTRO = RAIZ / "revision" / "redes.json"
BANCO = RAIZ / "docs" / "redes" / "banco"
HECHAS_A_MANO = RAIZ / "docs" / "redes" / "ayudas"
REELS = RAIZ / "docs" / "redes" / "reels"
PUBLICADAS = RAIZ / "docs" / "redes" / "publicadas"
API = "https://graph.facebook.com/" + (os.environ.get("META_API_VERSION") or "v27.0")
DIAS_AYUDA, DIAS_CONSEJO = {0, 2, 4}, {1, 3, 5}
GENERICO = re.compile(r"^consulta (los|la) ", re.I)


def hoy():
    return dt.date.fromisoformat(os.environ["HOY"]) if os.environ.get("HOY") else dt.date.today()


def leer_registro():
    if REGISTRO.exists():
        return json.loads(REGISTRO.read_text(encoding="utf-8"))
    return {"publicadas": []}


def guardar_registro(r):
    REGISTRO.write_text(json.dumps(r, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def corta(texto, limite):
    texto = texto.strip().rstrip(".")
    return texto if len(texto) <= limite else texto[:limite].rsplit(" ", 1)[0] + "…"


def slug(texto):
    t = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "", t)


# ---------- qué toca hoy ----------

def completa(a):
    """En redes solo salen ayudas con los datos completos (sin «pendiente de las bases»)."""
    if a.get("pendiente_bases") or "pendiente" in a.get("imp", "").lower():
        return False
    return "no he podido" not in a.get("resumen", "").lower() and len(a.get("req", [])) >= 2


def candidatas(ayudas, ya, d):
    limite = (d + dt.timedelta(days=7)).isoformat()  # que dé tiempo a pedirla
    peso = {"estatal": 3, "autonomica": 2, "provincial": 1}
    out = [a for a in ayudas if a["id"] not in ya and a["abre"] <= d.isoformat()
           and (not a.get("cierra") or a["cierra"] >= limite) and completa(a)]
    out.sort(key=lambda a: ((HECHAS_A_MANO / f"{a['id']}.json").exists(), a.get("importe", 0) > 0,
                            peso.get(a.get("scope"), 0), a.get("importe", 0)), reverse=True)
    return out


def cifra(a):
    m = re.search(r"(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?\s?€", a.get("imp", ""))
    return f"Hasta {m.group(1)} €" if m else None


def plazo_texto(a, d):
    if a.get("cierra"):
        fin = dt.date.fromisoformat(a["cierra"])
        ano = f" de {fin.year}" if (fin - d).days > 330 else ""  # sin el año, «31 de enero» parecería el que viene
        return f"Plazo hasta el {fecha(a['cierra'])}{ano}"
    return "Plazo abierto"


def hashtags(a):
    por_tipo = {"rehabilitacion": "#rehabilitacion", "eficiencia": "#eficienciaenergetica",
                "accesibilidad": "#accesibilidad", "solar": "#placassolares", "ventanas": "#ventanas",
                "aerotermia": "#aerotermia"}
    tags = ["#ayudasvivienda", "#subvenciones"]
    tags += [por_tipo[t] for t in a.get("tipo", []) if t in por_tipo][:1]
    zona = a.get("muni") or a.get("prov") or ("" if a["ccaa"] == "all" else a["ccaa"])
    if zona:
        tags.append("#" + slug(zona))
    tags.append("#reformas")
    return " ".join(list(dict.fromkeys(tags))[:5])


# Todos los reels y carruseles acaban pidiendo la GUÍA por mensaje privado (es lo que se puede mandar solo).
# La frase es siempre la misma: su voz se graba una vez y sirve para todos (voz_gemini.py).
CTA_GUIA = {"tipo": "cta", "palabra": "GUÍA", "texto": "Mándame **GUÍA** por mensaje",
            "voz": "Mándame guía por mensaje y te enseño a encontrar tu ayuda."}
PIE_GUIA = "📘 Mándame GUÍA por mensaje y te enseño a encontrar tu ayuda.\n💬 ¿Qué obra quieres hacer? Cuéntamelo aquí."


def con_guia(texto):
    """Cambia la línea de «Comenta PALABRA…» de un texto de publicación por la de la guía."""
    return re.sub(r"(?m)^.*\b[Cc]omenta [A-ZÁÉÍÓÚÑ]{3,}\b.*$", lambda _: PIE_GUIA, texto, count=1)


def spec_de_ayuda(a, d):
    """Carrusel generado con los datos de la ayuda."""
    sitio = lugar(a)
    zona = a.get("muni") or a.get("prov") or ("Toda España" if a["ccaa"] == "all" else a["ccaa"])
    portada = {"tipo": "portada", "ceja": corta(f"Ayuda abierta · {zona}", 48), "titulo": a["title"],
               "sub": plazo_texto(a, d)}
    if cifra(a):
        portada["cifra"] = cifra(a)
    else:
        portada["sub"] = corta(a.get("imp", ""), 90) + " · " + plazo_texto(a, d)
    slides = [portada]
    reqs = [r for r in a.get("req", []) if not GENERICO.match(r)]
    if len(reqs) >= 2:
        slides.append({"tipo": "lista", "ceja": "Quién puede pedirla", "titulo": "Requisitos", "marcas": "check",
                       "puntos": [corta(r, 110) for r in reqs[:4]]})
    elif a.get("resumen"):
        slides.append({"tipo": "texto", "ceja": "En qué consiste", "titulo": "Lo importante",
                       "texto": corta(a["resumen"], 330)})
    pasos = [p for p in a.get("pasos", []) if not GENERICO.match(p)]
    if pasos:
        slides.append({"tipo": "lista", "ceja": "Cómo pedirla", "titulo": "Paso a paso",
                       "puntos": [corta(p, 100) for p in pasos[:4]],
                       "nota": f"Fuente: {a.get('fuente', 'convocatoria oficial')}. Obrayuda no es un organismo público."})
    slides.append({"tipo": "cta", "titulo": "Mándanos **GUÍA**\npor mensaje",
                   "sub": "Y te enseñamos a encontrar tu ayuda."})
    bloques = [
        f"🏠 {a['title']}",
        "\n".join(filter(None, [f"📍 {sitio}", f"💶 {a['imp']}" if a.get("imp") else "", f"📅 {plazo_texto(a, d)}"])),
        corta(a["resumen"], 600) + "." if a.get("resumen") else "",
        PIE_GUIA + "\n🔎 Más ayudas de tu zona: obrayuda.es (enlace en el perfil)",
        f"Fuente: {a.get('fuente', 'convocatoria oficial')}. Obrayuda no es un organismo público.",
        hashtags(a)]
    texto = "\n\n".join(b for b in bloques if b)
    return {"slides": slides, "texto": texto}


def hechas(reg, formato):
    return [p for p in reg["publicadas"] if p.get("formato", "carrusel") == formato and p.get("instagram")]


def salida(carpeta):
    print("Carpeta:", carpeta.relative_to(RAIZ))
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as f:
            f.write(f"carpeta={carpeta.relative_to(RAIZ)}\n")


def planificar():
    d = hoy()
    reg = leer_registro()
    previas = hechas(reg, "carrusel")
    if any(p["fecha"] == d.isoformat() for p in previas):
        print("Hoy ya se ha publicado el carrusel.")
        return
    ya_ayudas = {p["ayuda"] for p in previas if p.get("ayuda")}
    ya_banco = {p["nombre"] for p in previas if p.get("tipo") == "consejo"}
    banco = [f for f in sorted(BANCO.glob("*.json")) if f.stem not in ya_banco]
    ayudas = candidatas(json.loads(AYUDAS.read_text(encoding="utf-8"))["ayudas"], ya_ayudas, d)

    eleccion = None
    if not previas and banco:
        eleccion = ("consejo", banco[0])  # la primera publicación: qué es Obrayuda
    elif d.weekday() == 6 and not os.environ.get("FORZAR"):
        print("Domingo: descanso.")
        return
    elif d.weekday() in DIAS_AYUDA:
        eleccion = ("ayuda", ayudas[0]) if ayudas else (("consejo", banco[0]) if banco else None)
    else:
        eleccion = ("consejo", banco[0]) if banco else (("ayuda", ayudas[0]) if ayudas else None)
    if not eleccion:
        print("No hay nada nuevo que publicar.")
        return

    tipo, cosa = eleccion
    if tipo == "consejo":
        nombre, spec, ayuda = cosa.stem, json.loads(cosa.read_text(encoding="utf-8")), None
    else:
        nombre, ayuda = cosa["id"], cosa["id"]
        a_mano = HECHAS_A_MANO / f"{cosa['id']}.json"
        spec = json.loads(a_mano.read_text(encoding="utf-8")) if a_mano.exists() else spec_de_ayuda(cosa, d)
    carpeta = PUBLICADAS / f"{d.isoformat()}-{nombre}"
    carpeta.mkdir(parents=True, exist_ok=True)
    spec.update({"formato": "carrusel", "tipo": tipo, "nombre": nombre, "ayuda": ayuda, "fecha": d.isoformat()})
    (carpeta / "spec.json").write_text(json.dumps(spec, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Hoy toca carrusel ({tipo}): {nombre}")
    salida(carpeta)


# ---------- reels ----------

def memes_de_inicio():
    """Escena del meme con el que empezó cada reel publicado (de más antiguo a más reciente)."""
    out = []
    for f in sorted((RAIZ / "docs" / "redes" / "publicadas").glob("*reel*/spec.json")):
        try:
            e = (json.loads(f.read_text(encoding="utf-8")).get("escenas") or [{}])[0]
        except (ValueError, OSError):
            continue
        if e.get("meme"):
            out.append(e["meme"])
    return out


def portada_de_ayuda(a):
    """Portada del reel: cuánto, para qué y para quién (y hasta cuándo), que se entienda de un vistazo."""
    importe = f"{a['importe']:,}".replace(",", ".") if a.get("importe") else ""
    c = f"Hasta {importe} €" if importe and importe in a.get("imp", "") else cifra(a)
    tipos = a.get("tipo", [])
    uno = {"ventanas": "cambiar las ventanas", "solar": "poner placas solares", "aerotermia": "cambiar la calefacción",
           "accesibilidad": "hacer accesible tu casa", "eficiencia": "gastar menos energía", "construccion": "construir tu casa"}
    para = uno.get(tipos[0], "reformar tu casa") if len(tipos) == 1 else "reformar tu casa"
    if a.get("dest", [])[:1] == ["edificio"] and "rehabilitacion" in tipos and "por vivienda" in a.get("imp", ""):
        para = "rehabilitar tu edificio"
    zona = a.get("muni") or a.get("prov") or ("España" if a["ccaa"] == "all" else a["ccaa"])
    quien = f"Comunidades de vecinos de {zona}" if a.get("dest") == ["edificio"] else f"En {zona}"
    # El requisito que más gente descarta se dice en la portada
    if "rural" in a.get("title", "").lower():
        quien = f"En el rural de {zona}"
    elif "discapacidad" in a.get("title", "").lower():
        quien = f"Con discapacidad o dependencia · {zona}"
    elif "vacías" in a.get("title", "").lower():
        quien = f"Viviendas vacías · {zona}"
    edad = a.get("edad") or {}
    if edad.get("max"):
        quien += f" · hasta {edad['max']} años"
    plazo = ""
    if a.get("abre") and a["abre"] > hoy().isoformat():
        plazo = f"Se abre el {fecha(a['abre'])}"
    elif a.get("cierra"):
        plazo = f"Hasta el {fecha(a['cierra'])}"
    return {"cifra": c.replace("Hasta ", "") if c else "", "para": f"por vivienda para {para}" if para == "rehabilitar tu edificio" else f"para {para}", "quien": quien, "plazo": plazo}


# Cada requisito con su rótulo y su dibujo (antes salía «Requisito» dos veces y un dibujo al azar)
REQUISITOS = (
    (r"menos de ([\d.]+) habitantes", "Menos de **{}** habitantes", "casa-pueblo"),
    (r"terminad[oa]s? antes de (\d{4})", "Edificio de **antes de {}**", "plano"),
    (r"propietari|usufructu", "Ser **propietario**", "llaves"),
    (r"discapacidad|dependencia", "**Discapacidad** o dependencia", "rampa"),
    (r"empadron", "Estar **empadronado**", "dni"),
    (r"(empezad|iniciad).{0,30}antes del? \d", "La **fecha** de la obra", "calendario-obra"),
    (r"antes de (empezar|iniciar)|no (haber )?(empezad|iniciad)", "Antes de **empezar**", "stop"),
    (r"ingresos|iprem|renta", "Tus **ingresos**", "calculadora"),
    (r"antig|construid[ao] antes", "La **antigüedad**", "lupa-casa"),
    (r"años de edad|menor|joven", "La **edad**", "dni"),
    (r"habitual|residencia", "Tu casa **habitual**", "llaves"),
    (r"deuda|al corriente", "Estar **al día**", "sello"),
    (r"licencia", "La **licencia**", "plano"),
)


def titular_requisito(r):
    for patron, rotulo, dibujo in REQUISITOS:
        m = re.search(patron, r.lower())
        if m:
            return rotulo.format(*m.groups()[:1]), dibujo
    return "Otro **requisito**", "lista-bases"


def reel_de_ayuda(a, d):
    """Reel corto hecho solo con los datos de una ayuda."""
    zona = a.get("muni") or a.get("prov") or ("España" if a["ccaa"] == "all" else a["ccaa"])
    obra = {"ventanas": "cambiar las ventanas", "solar": "poner placas solares", "aerotermia": "cambiar la calefacción",
            "accesibilidad": "adaptar tu casa", "eficiencia": "mejorar el aislamiento", "construccion": "construir tu casa"}
    que = next((obra[x] for x in a.get("tipo", []) if x in obra), "reformar tu casa") if len(a.get("tipo", [])) == 1 else "reformar tu casa"
    # Si todavía no se puede pedir, no se dice que está abierta
    abre = fecha(a["abre"]) if a.get("abre") and a["abre"] > d.isoformat() else ""
    hay = f"se abre una ayuda el {abre}" if abre else "hay una ayuda abierta"
    # El gancho cambia de un reel a otro (según la ayuda) para que no empiecen todos igual
    en = "" if a["ccaa"] == "all" else f" en {zona}"
    ganchos = [f"¿Vas a {que}?" if not en else f"¿Vives en {zona} y vas a {que}?",
               f"Si vas a {que}{en}, mira esto",
               f"¿Sabías que{en} te ayudan a {que}?",
               f"Antes de {que}{en}, para un momento",
               f"Ojo{(', ' + zona) if en else ''}: hay dinero para {que}"]
    pregunta = ganchos[sum(map(ord, a["id"])) % len(ganchos)]
    cub = portada_de_ayuda(a)
    c0 = f"Hasta {cub['cifra']}" if cub["cifra"] else None  # la voz dice la misma cifra que la portada
    golpes = [f"Te pueden dar **{c0.replace('Hasta ', 'hasta ')}**", f"Hasta **{c0.replace('Hasta ', '')}** para tu obra",
              f"**{c0}** para hacer la obra"] if c0 else [f"**{hay.capitalize()}**"]
    golpe = golpes[sum(map(ord, a["id"][::-1])) % len(golpes)]
    # Empieza con un meme de Obri (dibujo a pantalla completa): engancha más que una pregunta sola
    cuanto = c0.replace("Hasta ", "hasta ") if c0 else "dinero"
    pregunta = pregunta if pregunta[-1] in "?.!" else pregunta + "."
    memes = [{"meme": "impacto", "texto": f"Tu cara al saber que te dan **{cuanto}**", "abajo": f"por {que}",
              "voz": f"{pregunta} Te pueden dar {cuanto}."},
             {"meme": "lupa", "texto": f"Yo buscando ayudas para **{que}**", "abajo": f"y{en or ' en España'}: {hay}",
              "voz": f"{pregunta} Pues{en} {hay}."},
             {"meme": "fiesta", "texto": f"Cuando descubres que te pagan **parte de la obra**", "abajo": f"{c0}" if c0 else hay,
              "voz": f"{pregunta} {golpe.replace('**', '')}."},
             {"meme": "brindis", "texto": f"Yo, que pedí la ayuda **antes** de la obra", "abajo": f"para {que}",
              "voz": f"{pregunta} {golpe.replace('**', '')}."},
             {"meme": "boletines", "texto": f"Buscando ayudas para **{que}** boletín a boletín", "abajo": "o mirarlo en un solo sitio",
              "voz": f"{pregunta} Pues{en} {hay}."}]
    # Sin repetir el meme con el que empezaron los últimos reels; y aunque se repita la escena otro día,
    # el dibujo cambia (variante: colores, postura, accesorios)
    recientes = memes_de_inicio()
    orden = sorted(range(len(memes)), key=lambda k: (memes[k]["meme"] in recientes[-4:], (k - sum(map(ord, a["id"]))) % len(memes)))
    gancho = dict(memes[orden[0]])
    gancho["variante"] = recientes.count(gancho["meme"]) + 1
    if cub["cifra"]:  # con cifra, el principio es corto y directo: no se repite en una segunda escena
        quien = cub["quien"].split(" · ")[0]
        gancho["voz"] = f"Hasta {cub['cifra']} {cub['para']}{' ' + quien[0].lower() + quien[1:] if quien.startswith('En ') else ''}."
    escenas = [{"tipo": "golpe", **gancho, "cubierta": cub}]
    # A partir de aquí también cambia de un reel a otro: iconos, cómo se cuenta el plazo, si hay meme
    # en medio y con qué se cierra (todo según la ayuda, para que dos reels no salgan iguales)
    h = sum((k + 1) * ord(ch) for k, ch in enumerate(a["id"]))
    tipos = a.get("tipo", [])
    if not c0:
        escenas.append({"tipo": "punto", "emoji": ["💶", "💰", "🏦"][h % 3], "texto": a["title"], "voz": a["title"] + "."})
    iconos = ["✅", "📌", "👉", "☑️", "🏠", "🔎"]
    reqs = [r for r in a.get("req", []) if not GENERICO.match(r)][:2 if h % 4 else 1]
    for k, r in enumerate(reqs):
        corto = re.sub(r"\s*\([^)]*\)", "", r).rstrip(". ")
        escenas.append({"tipo": "punto", "emoji": iconos[(h + k) % len(iconos)], "titular": titular_requisito(r)[0], "dibujo": titular_requisito(r)[1],
                        "texto": corta(corto, 95), "voz": corta(corto, 160) + "."})
    papeles = bool(a.get("docs")) and h % 3 == 0
    if papeles:  # a veces, los papeles con Obri sepultado
        escenas.append({"tipo": "golpe", "meme": "papeleo", "variante": h % 50 + 1, "dibujo": "montana-papeles", "texto": f"Los papeles: **{len(a['docs'])} documentos**",
                        "abajo": "prepáralos antes de empezar", "voz": f"Te pedirán {len(a['docs'])} documentos: prepáralos antes de empezar la obra."})
    if a.get("cierra"):
        pt = plazo_texto(a, d)
        forma = 2 if papeles else h % 3  # nunca dos memes seguidos en medio
        if forma == 0:
            escenas.append({"tipo": "golpe", "meme": "espera", "variante": h % 40 + 1, "texto": pt, "abajo": "no lo dejes para el último día",
                            "voz": pt + ". No lo dejes para el último día."})
        elif forma == 1:
            escenas.append({"tipo": "golpe", "meme": "congelado", "variante": h % 40 + 1, "texto": "Tú si te enteras **tarde**", "abajo": pt,
                            "voz": pt + ". Que no te pille tarde."})
        else:
            escenas.append({"tipo": "punto", "emoji": ["📅", "⏳", "🗓️"][h % 3], "texto": pt, "voz": pt + ". Mejor no esperes al último día."})
    cta = dict(CTA_GUIA)
    if h % 3 == 1:  # a veces se cierra con Obri en vez del móvil
        cta.update({"meme": ["brindis", "fiesta", "telediario"][h % 2 if h % 5 else 2], "variante": h % 30 + 1})
    escenas.append(cta)
    texto = spec_de_ayuda(a, d)["texto"]
    return {"voz": "es-ES-XimenaNeural", "escenas": escenas, "texto": texto}


def planificar_reel():
    # Reels reservados para una fecha (docs/redes/programados.json): salen ese día en el turno de la tarde
    prog = RAIZ / "docs" / "redes" / "programados.json"
    prog = json.loads(prog.read_text(encoding="utf-8")) if prog.exists() else {}
    elegido = os.environ.get("NOMBRE")
    if not elegido and os.environ.get("MODO_REEL") == "normal":
        ya = {p["nombre"] for p in hechas(leer_registro(), "reel")}
        elegido = next((n for n, dia in prog.items() if dia == hoy().isoformat() and n not in ya), None)
    if elegido:  # un guion concreto (programado o lanzado a mano)
        f = REELS / f"{elegido}.json"
        if not f.exists():
            sys.exit(f"No existe el guion {f.name}")
        d = hoy()
        guion = json.loads(f.read_text(encoding="utf-8"))
        carpeta = PUBLICADAS / f"{d.isoformat()}-reel-{f.stem}"
        carpeta.mkdir(parents=True, exist_ok=True)
        guion.update({"formato": "reel", "tipo": "guion", "nombre": f.stem, "ayuda": None, "fecha": d.isoformat()})
        (carpeta / "spec.json").write_text(json.dumps(guion, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(f"Reel elegido a mano: {f.stem}")
        salida(carpeta)
        return
    if (RAIZ / "docs" / "redes" / "PAUSA_REELS").exists() and not os.environ.get("FORZAR"):
        print("Reels en pausa (borra docs/redes/PAUSA_REELS para reanudarlos).")
        return
    d = hoy()
    reg = leer_registro()
    previas = hechas(reg, "reel")
    modo = os.environ.get("MODO_REEL", "alternos")  # prueba (a mediodía) · normal (por la tarde) · alternos
    if any(p["fecha"] == d.isoformat() and (modo == "alternos" or bool(p.get("prueba")) == (modo == "prueba")) for p in previas):
        print(f"Hoy ya se ha publicado el reel ({modo}).")
        return
    ya_guion = {p["nombre"] for p in previas if p.get("tipo") == "guion"}
    ya_ayuda = {p["ayuda"] for p in previas if p.get("ayuda")}
    guiones = [f for f in sorted(REELS.glob("*.json")) if f.stem not in ya_guion and prog.get(f.stem, "") < d.isoformat()]  # los programados esperan su día
    ayudas = candidatas(json.loads(AYUDAS.read_text(encoding="utf-8"))["ayudas"], ya_ayuda, d)
    toca_guion = not previas or len(previas) % 2 == 0  # alterna: guion, ayuda, guion…
    if guiones and (toca_guion or not ayudas):
        nombre, guion, tipo, ayuda = guiones[0].stem, json.loads(guiones[0].read_text(encoding="utf-8")), "guion", None
    elif ayudas:
        a = ayudas[0]
        nombre, guion, tipo, ayuda = a["id"], reel_de_ayuda(a, d), "ayuda", a["id"]
    else:
        print("No hay reel nuevo que publicar.")
        return
    try:
        voz_gemini.asegurar(guion)
    except voz_gemini.SinVoz as e:
        print("Hoy no se puede generar la voz:", e)
        listos = [f for f in guiones if voz_gemini.ruta_voz(json.loads(f.read_text(encoding="utf-8"))).exists()]
        if not listos:
            sys.exit("No hay ningún reel con la voz preparada: hoy no se publica reel.")
        nombre, guion, tipo, ayuda = listos[0].stem, json.loads(listos[0].read_text(encoding="utf-8")), "guion", None
    carpeta = PUBLICADAS / f"{d.isoformat()}-reel-{nombre}"
    carpeta.mkdir(parents=True, exist_ok=True)
    guion.update({"formato": "reel", "tipo": tipo, "nombre": nombre, "ayuda": ayuda, "fecha": d.isoformat()})
    (carpeta / "spec.json").write_text(json.dumps(guion, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Hoy toca reel ({tipo}): {nombre}")
    salida(carpeta)


# ---------- publicar en Meta ----------

def graph(metodo, ruta, token, **datos):
    datos["access_token"] = token
    if metodo == "GET":
        req = urllib.request.Request(f"{API}/{ruta}?{urllib.parse.urlencode(datos)}")
    else:
        req = urllib.request.Request(f"{API}/{ruta}", data=urllib.parse.urlencode(datos).encode(), method=metodo)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as ex:
        raise RuntimeError(f"{ruta}: {ex.code} {ex.read().decode('utf-8', 'replace')[:400]}") from None


def esperar_url(url):
    for _ in range(20):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, method="HEAD"), timeout=20) as r:
                if r.status == 200:
                    return
        except urllib.error.URLError:
            pass
        time.sleep(6)
    raise RuntimeError(f"La imagen no está disponible: {url}")


def textos_alternativos(spec):
    """Descripción de cada imagen del carrusel (accesibilidad y para que Instagram entienda de qué va)."""
    limpio = lambda s: re.sub(r"\s+", " ", str(s or "").replace("**", "")).strip()
    out = []
    for s in spec.get("slides", []):
        partes = [limpio(s.get("ceja")), limpio(s.get("titulo")), limpio(s.get("cifra")), limpio(s.get("sub")),
                  limpio(s.get("texto")), "; ".join(limpio(p) for p in s.get("puntos", []))]
        if s.get("tipo") == "cta":
            partes.append("Busca las ayudas de tu zona en obrayuda.es")
        texto = ". ".join(x for x in partes if x)
        out.append(("Imagen de Obrayuda con el texto: " + texto)[:990])
    return out


def crear_hijo(token, ig, url, alt):
    try:
        return graph("POST", f"{ig}/media", token, image_url=url, is_carousel_item="true", alt_text=alt)["id"]
    except RuntimeError as ex:  # si la API no acepta el texto alternativo, sin él
        print("Sin texto alternativo:", str(ex)[:150])
        return graph("POST", f"{ig}/media", token, image_url=url, is_carousel_item="true")["id"]


def publicar_instagram(token, ig, urls, texto, alts=None):
    alts = alts or [""] * len(urls)
    hijos = []
    for u, a in zip(urls, alts):
        hijos.append(crear_hijo(token, ig, u, a) if a else graph("POST", f"{ig}/media", token, image_url=u, is_carousel_item="true")["id"])
        time.sleep(2)  # sin prisas: Meta corta si se le piden muchas cosas seguidas
    for h in hijos:  # cada imagen tiene que estar lista antes de montar el carrusel
        esperar_contenedor(token, h, intentos=30, pausa=5, que="la imagen")
    contenedor = graph("POST", f"{ig}/media", token, media_type="CAROUSEL", children=",".join(hijos),
                       caption=texto)["id"]
    esperar_contenedor(token, contenedor, intentos=40, pausa=6, que="el carrusel")
    return publicar_contenedor(token, ig, contenedor)


def publicar_contenedor(token, ig, contenedor):
    """media_publish con reintentos: a veces Instagram dice «Media ID is not available» aunque esté casi listo,
    o corta por límite de peticiones; esperar un poco y volver a intentarlo suele bastar."""
    for intento in range(4):
        try:
            return graph("POST", f"{ig}/media_publish", token, creation_id=contenedor)["id"]
        except RuntimeError as ex:
            if intento == 3 or not re.search(r"not available|request limit|2207051|2207027|try again|temporarily", str(ex), re.I):
                raise
            pausa = 60 * (intento + 1)
            print(f"Instagram aún no deja publicar (intento {intento + 1}), espero {pausa} s:", str(ex)[:150])
            time.sleep(pausa)


def esperar_contenedor(token, contenedor, intentos=60, pausa=10, que="el vídeo"):
    for _ in range(intentos):
        estado = graph("GET", contenedor, token, fields="status_code").get("status_code")
        if estado == "FINISHED":
            return
        if estado in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"Instagram no pudo procesar {que} ({estado})")
        time.sleep(pausa)
    raise RuntimeError(f"Instagram tarda demasiado en procesar {que}")


def url_portada(ruta_video):
    """Imagen propia para el perfil (portada.jpg junto al vídeo), si el reel la trae."""
    portada = Path(ruta_video).resolve().parent / "portada.jpg"
    if not portada.exists():
        return {}
    repo = os.environ.get("GITHUB_REPOSITORY", "luismasdeu/Reformayuda")
    url = f"https://raw.githubusercontent.com/{repo}/main/{portada.relative_to(RAIZ.resolve()).as_posix()}"
    esperar_url(url)
    return {"cover_url": url}


def publicar_reel_instagram(token, ig, video, texto, prueba=False):
    # Instagram a veces falla al procesar un vídeo sin motivo («ProcessingFailedError»): se reintenta con otra subida
    for intento in range(3):
        try:
            return _subir_reel_instagram(token, ig, video, texto, prueba)
        except RuntimeError as ex:
            if intento == 2 or not re.search(r"ProcessingFailed|processing failed|no pudo procesar|retriable|tarda demasiado", str(ex), re.I):
                raise
            print(f"Instagram falló al procesar el vídeo (intento {intento + 1}), vuelvo a subirlo en 1 minuto:", str(ex)[:150])
            time.sleep(60)


def _subir_reel_instagram(token, ig, video, texto, prueba=False):
    base = dict(media_type="REELS", upload_type="resumable", caption=texto, share_to_feed="true", thumb_offset="300", **url_portada(video))
    datos = None
    if prueba:
        # Reel de prueba: Instagram lo enseña primero solo a quien no te sigue y, si funciona, lo pasa al perfil solo
        try:
            datos = graph("POST", f"{ig}/media", token, **base, trial_params=json.dumps({"graduation_strategy": "SS_PERFORMANCE"}))
            print("Reel de prueba (primero a quien no sigue la cuenta)")
        except RuntimeError as ex:
            print("No se pudo hacer como reel de prueba, se publica normal:", str(ex)[:150])
    if datos is None:
        datos = graph("POST", f"{ig}/media", token, **base)
    cuerpo = video.read_bytes()
    req = urllib.request.Request(datos["uri"], data=cuerpo, method="POST", headers={
        "Authorization": f"OAuth {token}", "offset": "0", "file_size": str(len(cuerpo))})
    try:
        urllib.request.urlopen(req, timeout=300).read()
    except urllib.error.HTTPError as ex:
        raise RuntimeError(f"subida del vídeo: {ex.code} {ex.read().decode('utf-8', 'replace')[:300]}") from None
    esperar_contenedor(token, datos["id"])
    return publicar_contenedor(token, ig, datos["id"])


def publicar_reel_por_url(token, ig, ruta, texto):
    """Plan B: Instagram se descarga el vídeo desde GitHub, cuando la subida directa da «ProcessingFailedError»."""
    repo = os.environ.get("GITHUB_REPOSITORY", "luismasdeu/Reformayuda")
    url = f"https://raw.githubusercontent.com/{repo}/main/{ruta}"
    esperar_url(url)
    cont = graph("POST", f"{ig}/media", token, media_type="REELS", video_url=url, caption=texto,
                 share_to_feed="true", thumb_offset="300", **url_portada(RAIZ / ruta))["id"]
    esperar_contenedor(token, cont)
    return publicar_contenedor(token, ig, cont)


def publicar_video_facebook(token, pagina, video, texto):
    limite = "----obrayuda" + str(int(time.time()))
    partes = []
    for k, v in (("access_token", token), ("description", texto)):
        partes.append(f'--{limite}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    partes.append(f'--{limite}\r\nContent-Disposition: form-data; name="source"; filename="reel.mp4"\r\n'
                  f'Content-Type: video/mp4\r\n\r\n'.encode() + video.read_bytes() + b"\r\n")
    partes.append(f"--{limite}--\r\n".encode())
    url = API.replace("graph.facebook.com", "graph-video.facebook.com") + f"/{pagina}/videos"
    req = urllib.request.Request(url, data=b"".join(partes),
                                 headers={"Content-Type": f"multipart/form-data; boundary={limite}"})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return json.loads(r.read())["id"]
    except urllib.error.HTTPError as ex:
        raise RuntimeError(f"vídeo de Facebook: {ex.code} {ex.read().decode('utf-8', 'replace')[:300]}") from None


def publicar_facebook(token, pagina, urls, texto, alts=None):
    alts = alts or [""] * len(urls)
    fotos = []
    for u, a in zip(urls, alts):
        try:
            fotos.append(graph("POST", f"{pagina}/photos", token, url=u, published="false", **({"alt_text_custom": a} if a else {}))["id"])
        except RuntimeError:
            fotos.append(graph("POST", f"{pagina}/photos", token, url=u, published="false")["id"])
    datos = {f"attached_media[{i}]": json.dumps({"media_fbid": f}) for i, f in enumerate(fotos)}
    return graph("POST", f"{pagina}/feed", token, message=texto, **datos)["id"]


def _inicio(texto):
    return re.sub(r"\s+", " ", (texto or "")).strip()[:80]


def ya_en_instagram(token, ig, texto):
    """Id de una publicación reciente de Instagram con el mismo texto, o None.

    A veces Instagram da error («se ha bloqueado la acción») pero la publicación sale igual; así no
    se publica dos veces al reintentarlo."""
    try:
        for m in graph("GET", f"{ig}/media", token, fields="id,caption", limit=15).get("data", []):
            if _inicio(m.get("caption")) and _inicio(m.get("caption")) == _inicio(texto):
                return m["id"]
    except RuntimeError as ex:
        print("No he podido mirar las publicaciones recientes de Instagram:", ex)
    return None


def texto_para(red, texto):
    """Una sola petición por publicación: en Instagram, «mándame GUÍA»; en Facebook, el enlace directo."""
    web = "https://obrayuda.es"
    if "GUÍA" not in texto:
        return texto if red == "instagram" else re.sub(r"(obrayuda\.es)? ?\(?enlace (en el|del) perfil\)?", web, texto, flags=re.I)
    lineas = []
    for l in texto.split("\n"):
        if l.startswith(("💬", "🔎", "🔔")) or (red == "facebook" and "GUÍA" in l):
            continue
        lineas.append(l)
    t = "\n".join(lineas)
    if red == "facebook":
        partes = t.rstrip().split("\n\n")
        i = len(partes) - 1 if partes[-1].startswith("#") else len(partes)
        partes.insert(i, f"🔎 Busca las ayudas de tu zona, gratis: {web}")
        t = "\n\n".join(partes)
    return re.sub(r"\n{3,}", "\n\n", t).strip()


def publicar(carpeta):
    token = os.environ.get("META_PAGE_TOKEN", "").strip()
    carpeta = RAIZ / carpeta
    spec = json.loads((carpeta / "spec.json").read_text(encoding="utf-8"))
    video = carpeta / "reel.mp4"
    es_reel = spec.get("formato") == "reel"
    urls = []
    if not es_reel:
        repo = os.environ.get("GITHUB_REPOSITORY", "luismasdeu/Reformayuda")
        base = f"https://raw.githubusercontent.com/{repo}/main/{carpeta.relative_to(RAIZ).as_posix()}"
        urls = [f"{base}/{f.name}" for f in sorted(carpeta.glob("slide-*.jpg"))]
        for u in urls:
            esperar_url(u)
    yo = graph("GET", "me", token, fields="id,name")
    esperada = os.environ.get("META_PAGINA") or "Obrayuda"
    if esperada.lower() not in yo.get("name", "").lower():
        print(f"El token es de la página «{yo.get('name')}», no de «{esperada}». No publico nada.")
        sys.exit(1)
    pagina = yo["id"]
    ig = graph("GET", pagina, token, fields="instagram_business_account").get("instagram_business_account", {}).get("id")
    entrada = {"fecha": spec["fecha"], "formato": spec.get("formato", "carrusel"), "nombre": spec["nombre"], "tipo": spec["tipo"]}
    if spec.get("ayuda"):
        entrada["ayuda"] = spec["ayuda"]
    errores = []
    texto_ig, texto_fb = texto_para("instagram", spec["texto"]), texto_para("facebook", spec["texto"])
    # Si es un reintento (la vez anterior falló una de las redes), no se vuelve a publicar donde ya salió
    previas = [p for p in leer_registro()["publicadas"]
               if p.get("nombre") == spec["nombre"] and p.get("formato", "carrusel") == entrada["formato"]]
    ya_ig = next((p["instagram"] for p in previas if p.get("instagram")), None) or (ig and ya_en_instagram(token, ig, texto_ig))
    ya_fb = next((p["facebook"] for p in previas if p.get("facebook")), None)
    if ya_ig:
        entrada["instagram"] = ya_ig
        print("Ya estaba en Instagram:", ya_ig)
    elif ig:
        try:
            if es_reel:
                # MODO_REEL=prueba: reel de prueba (a mediodía) · normal: al perfil (por la tarde) · alternos: uno y uno
                n = len([p for p in leer_registro()["publicadas"] if p.get("formato") == "reel" and p.get("instagram")])
                modo = os.environ.get("MODO_REEL", "alternos")
                prueba = modo == "prueba" or (modo == "alternos" and n % 2 == 1)
                try:
                    entrada["instagram"] = publicar_reel_instagram(token, ig, video, texto_ig, prueba)
                except RuntimeError as ex:
                    if not spec.get("video") or "ProcessingFailed" not in str(ex):
                        raise
                    print("Subida directa fallida, pruebo con la dirección del vídeo")
                    entrada["instagram"] = publicar_reel_por_url(token, ig, spec["video"], texto_ig)
                    prueba = False
                entrada["prueba"] = prueba
            else:
                entrada["instagram"] = publicar_instagram(token, ig, urls, texto_ig, textos_alternativos(spec))
            print("Publicado en Instagram:", entrada["instagram"])
        except RuntimeError as ex:
            errores.append(f"Instagram: {ex}")
    else:
        errores.append("Instagram: la página no tiene una cuenta de Instagram vinculada")
    try:
        if ya_fb:
            entrada["facebook"] = ya_fb
            raise FileExistsError
        if es_reel and entrada.get("prueba"):
            # El reel de prueba de Instagram solo lo ve quien no te sigue; en Facebook saldría a los seguidores
            # como un segundo reel del día, así que allí no se publica
            raise LookupError
        entrada["facebook"] = (publicar_video_facebook(token, pagina, video, texto_fb) if es_reel
                               else publicar_facebook(token, pagina, urls, texto_fb, textos_alternativos(spec)))
        print("Publicado en Facebook:", entrada["facebook"])
    except FileExistsError:
        print("Ya estaba en Facebook:", ya_fb)
    except LookupError:
        print("Reel de prueba: solo en Instagram (no en Facebook)")
    except RuntimeError as ex:
        errores.append(f"Facebook: {ex}")
    if errores:
        entrada["error"] = " | ".join(errores)
    reg = leer_registro()
    reg["publicadas"].append(entrada)
    guardar_registro(reg)
    if errores:
        print("\n".join(errores))
        sys.exit(1)


def incorporar():
    """Pasa a docs/redes/ las propuestas de contenido aprobadas en /revisar/ y las quita de la lista."""
    ruta = RAIZ / "revision" / "redes-propuestas.json"
    if not ruta.exists():
        return
    props = json.loads(ruta.read_text(encoding="utf-8"))
    quedan, hechas_ahora = [], 0
    for p in props["propuestas"]:
        if p.get("estado") == "aprobada":
            carpeta = REELS if p["formato"] == "reel" else BANCO
            n = max([int(f.stem[:2]) for f in carpeta.glob("[0-9][0-9]-*.json")] or [0]) + 1
            (carpeta / f"{n:02d}-{p['nombre']}.json").write_text(
                json.dumps(p["contenido"], ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
            hechas_ahora += 1
        elif p.get("estado") == "descartada":
            props["descartadas"] = props.get("descartadas", 0) + 1
        else:
            quedan.append(p)
    props["propuestas"] = quedan
    ruta.write_text(json.dumps(props, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Incorporadas {hechas_ahora} propuestas aprobadas.")


def comprobar():
    """Muestra qué ve Meta en la cuenta: publicaciones de Instagram y de la página."""
    token = os.environ["META_PAGE_TOKEN"].strip()
    pagina = graph("GET", "me", token, fields="id,name")
    print("Página:", pagina["name"], pagina["id"])
    ig = graph("GET", pagina["id"], token, fields="instagram_business_account{id,username,media_count}")
    print("Instagram:", json.dumps(ig.get("instagram_business_account"), ensure_ascii=False))
    cuenta = ig.get("instagram_business_account", {}).get("id")
    if cuenta:
        for m in graph("GET", f"{cuenta}/media", token, fields="id,media_type,permalink,timestamp").get("data", [])[:5]:
            print("  IG:", m)
    for p in graph("GET", f"{pagina['id']}/posts", token, fields="id,permalink_url,created_time,is_published").get("data", [])[:5]:
        print("  FB:", p)


def reiniciar(solo=None):
    """Empezar de cero: borra de Facebook lo publicado y deja el calendario vacío.
    Con «solo» quita únicamente las publicaciones con ese nombre (para rehacerlas).
    En Instagram se archiva a mano desde la app (el API no deja archivar)."""
    token = os.environ["META_PAGE_TOKEN"]
    yo = graph("GET", "me", token, fields="name")
    if "obrayuda" not in yo.get("name", "").lower():
        sys.exit(f"El token es de «{yo.get('name')}», no de Obrayuda. No borro nada.")
    reg = leer_registro()
    quitar = [p for p in reg["publicadas"] if not solo or p.get("nombre") == solo]
    if not quitar:
        sys.exit(f"No hay nada publicado con el nombre {solo}")
    for p in quitar:
        if p.get("facebook"):
            try:
                graph("DELETE", p["facebook"], token)
                print("Borrado de Facebook:", p["facebook"], p["nombre"])
                p["facebook_borrado"] = True
            except RuntimeError as ex:
                print("No se pudo borrar", p["facebook"], str(ex)[:200])
        p["motivo"] = "rehecho con una versión mejor" if solo else "reinicio del perfil (Instagram archivado a mano)"
    reg.setdefault("archivadas", []).extend(quitar)
    reg["publicadas"] = [p for p in reg["publicadas"] if p not in quitar]
    REGISTRO.write_text(json.dumps(reg, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("Calendario reiniciado.")


def duplicados(nombres):
    """Borra de Facebook las copias repetidas de una misma publicación (de reintentos tras un fallo).

    De cada nombre se queda la última que salió en Instagram (o la última, si ninguna salió) y se borran
    de Facebook las demás. Sin nombres solo enseña lo que borraría. Instagram se borra a mano desde la app."""
    reg = leer_registro()
    grupos = {}
    for p in reg["publicadas"]:
        grupos.setdefault((p.get("formato", "carrusel"), p["nombre"]), []).append(p)
    planes = []
    for (formato, nombre), ps in grupos.items():
        if len(ps) < 2:
            continue
        queda = ([p for p in ps if p.get("instagram")] or ps)[-1]
        sobran = [p for p in ps if p is not queda and p.get("facebook") and p["facebook"] != queda.get("facebook")
                  and not p.get("facebook_borrado")]
        if sobran:
            planes.append((nombre, queda, sobran))
            print(f"{formato} {nombre}: se queda {queda['fecha']} · copias en Facebook: {[p['facebook'] for p in sobran]}")
    if not nombres:
        print("Sin nombres: no borro nada.")
        return
    token = os.environ["META_PAGE_TOKEN"]
    yo = graph("GET", "me", token, fields="name")
    if "obrayuda" not in yo.get("name", "").lower():
        sys.exit(f"El token es de «{yo.get('name')}», no de Obrayuda. No borro nada.")
    for nombre, queda, sobran in planes:
        if nombre not in nombres:
            continue
        for p in sobran:
            try:
                graph("DELETE", p["facebook"], token)
                print("Borrada de Facebook la copia repetida:", p["facebook"], nombre, p["fecha"])
                p["facebook_borrado"] = True
                p["motivo"] = "copia repetida por un reintento"
                reg.setdefault("archivadas", []).append(p)
                reg["publicadas"].remove(p)
            except RuntimeError as ex:
                print("No se pudo borrar", p["facebook"], str(ex)[:200])
    guardar_registro(reg)


if __name__ == "__main__":
    if sys.argv[1:2] == ["duplicados"]:
        duplicados(sys.argv[2:])
        sys.exit(0)
    if sys.argv[1:2] == ["reiniciar"]:
        reiniciar(sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else None)
        sys.exit(0)
    if sys.argv[1:2] == ["incorporar"]:
        incorporar()
        sys.exit(0)
    if sys.argv[1:2] == ["comprobar"]:
        comprobar()
        sys.exit(0)
    if len(sys.argv) >= 2 and sys.argv[1] == "planificar":
        planificar_reel() if sys.argv[2:3] == ["reel"] else planificar()
    elif len(sys.argv) >= 3 and sys.argv[1] == "publicar":
        publicar(sys.argv[2])
    else:
        sys.exit(__doc__)
