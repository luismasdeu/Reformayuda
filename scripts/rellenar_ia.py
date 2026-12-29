#!/usr/bin/env python3
"""Rellena las candidatas con la API de Claude leyendo la ficha de la BDNS y las bases oficiales.

Para cada candidata pendiente que aún no se ha procesado:
  1. Descarga la ficha de la BDNS, sus documentos adjuntos (convocatoria, bases) y el enlace de bases.
  2. Pide a Claude que extraiga título claro, importe, plazo, requisitos, documentos, pasos,
     tipo de obra, edad, etc., y que diga si de verdad es una ayuda para obras en una vivienda.
  3. Lo guarda en la candidata, con lo que no ha podido confirmar en «_revisar.confirmar».
Tú sigues decidiendo: en obrayuda.es/revisar/ ves su recomendación y pulsas Publicar o Descartar.

Uso:
  python scripts/rellenar_ia.py                       candidatas pendientes (máx. IA_MAX, 15 por defecto)
                                                      y ayudas publicadas que aún tienen datos genéricos
  python scripts/rellenar_ia.py --publicadas id1,id2  corrige ayudas ya publicadas con datos genéricos

Necesita el secreto ANTHROPIC_API_KEY. Si no está, no hace nada.
"""
import base64
import datetime as dt
import io
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from actualizar import BDNS_BASES, USER_AGENT, pedir_json  # noqa: E402
from textos_ficha import neutralizar  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
CANDIDATAS = RAIZ / "revision" / "candidatas.json"
AYUDAS = RAIZ / "web" / "data" / "ayudas.json"
DIAGNOSTICO = RAIZ / "revision" / "diagnostico-ia.json"
GASTO = RAIZ / "revision" / "gasto-ia.json"  # gasto por mes y tope mensual (limite_usd)
MARGEN_POR_AYUDA = 0.60  # lo máximo que suele costar una ayuda: no se empieza otra si no cabe en el tope
MODELO = os.environ.get("CLAUDE_MODEL") or "claude-sonnet-5-5"
PRECIO = {"claude-opus-5-5": (4, 20), "claude-sonnet-5-5": (2, 10), "claude-haiku-5-5": (0.10, 0.50)}  # $ por millón (entrada, salida)
MAX_PDF_PAGINAS = 40      # más páginas (p. ej. un boletín entero): solo se envía el texto de las páginas que hablan de la ayuda
MAX_TEXTO = 80_000        # caracteres (unos 20.000 tokens)
MAX_ADJUNTOS = 150_000    # caracteres entre todos los documentos adjuntos en la BDNS
TIPOS = ["eficiencia", "solar", "aerotermia", "ventanas", "accesibilidad", "rehabilitacion", "construccion"]

INSTRUCCIONES = """Ayudas a Obrayuda, una web gratuita que explica en lenguaje sencillo las ayudas públicas españolas para reformar o construir una vivienda. Recibes la ficha de la Base de Datos Nacional de Subvenciones (BDNS) de una convocatoria y, si se ha podido descargar, el texto de sus bases o del anuncio oficial.

Extrae los datos para una ficha que leerán particulares sin conocimientos legales:
- Usa solo fuentes oficiales: boletines oficiales (BOE, boletines autonómicos y provinciales), la BDNS y webs o sedes electrónicas de las administraciones. Nunca uses prensa, blogs, webs de empresas ni redes sociales, aunque den cifras: si un dato solo aparece ahí, déjalo vacío, apúntalo en «dudas» y marca «datos_no_oficiales».
- Usa solo lo que dicen los documentos. Si un dato no aparece, deja el texto vacío (o 0 en los números) y apúntalo en «dudas». Nunca inventes importes, fechas ni requisitos.
- Escribe en español claro, frases cortas, tuteando («Vivir en…», «Presenta…»). Nada de jerga administrativa.
- La ficha la lee el público: nunca hables de ti ni de lo que has podido leer o no («No he podido leer las bases», «no he visto…», «en el texto leído»). Si falta un dato, dilo de forma neutra («El importe por vivienda está pendiente de confirmar en las bases») y apunta el motivo en «dudas», que solo ve quien revisa.
- «es_ayuda_para_obras_en_vivienda»: true SOLO si la ayuda paga obras de reforma, rehabilitación, mejora, eficiencia energética, energía renovable, accesibilidad o construcción en una vivienda o en un edificio de viviendas (comunidad de propietarios), o si es una rebaja de impuestos (IBI, ICIO) por hacer esas obras. También es true si ayuda a construir o autoconstruir la propia vivienda: honorarios del proyecto técnico, licencias, o préstamos, hipotecas, avales o ayudas a los intereses para construir, autoconstruir o rehabilitar (si mezcla compra y construcción o autopromoción, es true, pero escribe la ficha solo para la parte de construir: título, resumen y requisitos sin hablar de comprar). Es false en todo lo demás: pagar el alquiler, recibos, suministros, el IBI u otros gastos de la vivienda; la hipoteca o la compra de una casa ya construida; ayudas sociales para vivir; ayudas solo para empresas, entidades o ayuntamientos; y ayudas para un edificio o beneficiario concreto ya decidido (no abiertas al público). Ante la duda, false. Explica el motivo en una frase.
- «title»: máximo 70 caracteres, que diga qué se paga y dónde (p. ej. «Rehabilitación de viviendas en Tazacorte»).
- «imp»: cuánto da a cada persona o vivienda, en palabras (p. ej. «Hasta 6.000 € por vivienda (el 50 % de la obra)»). «importe»: ese máximo en euros, o 0 si no hay cifra por vivienda.
- Fechas en formato AAAA-MM-DD. «cierra» vacío si no hay fecha final (por ejemplo, hasta agotar fondos) y explícalo en «plazo».
- «req», «docs», «pasos»: listas de 3 a 7 frases cortas. En «pasos», el último suele ser justificar la obra.
- «tipo»: elige entre """ + ", ".join(TIPOS) + """. «dest»: «vivienda» (particulares), «edificio» (comunidades de propietarios) o ambos.
- «edad_min», «edad_max», «max_habitantes»: 0 si no hay límite.
- «url_solicitud»: lo más importante para quien la pide: la dirección para SOLICITARLA directamente. Busca, por este orden: 1) la página concreta del trámite en la sede electrónica (la ficha del procedimiento o el formulario donde se inicia la solicitud de ESTA ayuda); 2) si el organismo no tiene trámite propio para ella, el trámite general de «solicitud de subvención» o «instancia general» de esa sede; 3) el catálogo de trámites de la sede; 4) solo si no hay nada de eso, la portada de la sede. Nunca la BDNS ni el boletín. Solo de fuentes oficiales; si no la encuentras, vacío.
- «tipo_url_solicitud»: qué es esa dirección: «tramite» (1 o 2), «catalogo» (3), «portada» (4) o «ninguna» (vacía).
- «dudas»: lo que la persona que revisa debe comprobar en las bases (máximo 4 frases).
- «referencia_bases»: si el documento es solo un extracto que remite a las bases publicadas en otro sitio (p. ej. «texto íntegro en el BOP nº 126 de 16/10/2026»), escribe dónde están (boletín, número y fecha). Si no, vacío.
- «datos_no_oficiales»: true si algún dato de la ficha (importe, plazo, requisitos…) lo has sacado de prensa, blogs o webs no oficiales, o si solo lo has encontrado ahí.
- «documento_corresponde»: false si ninguno de los documentos adjuntos contiene las bases, la convocatoria ni el extracto de ESTA ayuda (por ejemplo, un boletín que solo nombra al municipio por otro asunto). En ese caso no saques datos de él.
- «pendiente_publicacion»: true si el plazo empieza cuando se publique el extracto o la convocatoria en un boletín y no has visto esa publicación con su fecha (aunque se conozca la fecha de cierre), de modo que no se sabe con certeza el día de apertura. false si el plazo ya está abierto o tiene fecha de apertura conocida.
- Si el plazo de la BDNS no cuadra con el de la convocatoria o el extracto (p. ej. «20 días hábiles»), manda el documento oficial: apunta la diferencia en «dudas».
- «comunidad»: la comunidad autónoma donde está el organismo que la convoca (p. ej. Villa del Prado → «Comunidad de Madrid»). Vacío solo si es estatal.
- «claridad»: «clara» solo si has leído las bases o la convocatoria oficial y en ellas constan el importe por vivienda (o el porcentaje con su máximo), el plazo (fecha final o «hasta agotar fondos»), los requisitos y cómo se pide, y no hay nada importante que dudar. Si te falta cualquiera de esas cosas o has tenido que suponer algo, «dudosa». Las claras se publican sin revisión humana: ante la duda, «dudosa»."""

# Programas con página propia en /programas/: si la ayuda es una convocatoria de uno de ellos, la página
# del programa se actualiza sola al publicarla (estado «abierto», plazo y enlace a la ficha).
PROGRAMAS = json.loads((RAIZ / "web" / "data" / "programas.json").read_text(encoding="utf-8"))["programas"] \
    if (RAIZ / "web" / "data" / "programas.json").exists() else []
INSTRUCCIONES += ("\n- «programa»: si esta convocatoria es una edición de uno de estos programas, pon su clave; si no, vacío. "
                  + "; ".join(f"{p['slug']} = {p['nombre']} ({p['ambito']})" for p in PROGRAMAS))

ESQUEMA = {
    "type": "object",
    "properties": {
        "es_ayuda_para_obras_en_vivienda": {"type": "boolean"},
        "motivo": {"type": "string"},
        "title": {"type": "string"},
        "resumen": {"type": "string"},
        "imp": {"type": "string"},
        "importe": {"type": "integer"},
        "abre": {"type": "string"},
        "cierra": {"type": "string"},
        "plazo": {"type": "string"},
        "req": {"type": "array", "items": {"type": "string"}},
        "docs": {"type": "array", "items": {"type": "string"}},
        "pasos": {"type": "array", "items": {"type": "string"}},
        "tipo": {"type": "array", "items": {"type": "string", "enum": TIPOS}},
        "dest": {"type": "array", "items": {"type": "string", "enum": ["vivienda", "edificio"]}},
        "edad_min": {"type": "integer"},
        "edad_max": {"type": "integer"},
        "max_habitantes": {"type": "integer"},
        "irpf": {"type": "boolean"},
        "url_solicitud": {"type": "string"},
        "tipo_url_solicitud": {"type": "string", "enum": ["tramite", "catalogo", "portada", "ninguna"]},
        "dudas": {"type": "array", "items": {"type": "string"}},
        "claridad": {"type": "string", "enum": ["clara", "dudosa"]},
        "pendiente_publicacion": {"type": "boolean"},
        "programa": {"type": "string", "enum": [""] + [p["slug"] for p in PROGRAMAS]},
        "datos_no_oficiales": {"type": "boolean"},
        "documento_corresponde": {"type": "boolean"},
        "referencia_bases": {"type": "string"},
        "comunidad": {"type": "string", "enum": ["", "Andalucía", "Aragón", "Asturias", "Illes Balears", "Canarias", "Cantabria",
                      "Castilla y León", "Castilla-La Mancha", "Cataluña", "Comunitat Valenciana", "Extremadura", "Galicia",
                      "Comunidad de Madrid", "Región de Murcia", "Navarra", "País Vasco", "La Rioja", "Ceuta", "Melilla"]},
    },
    "required": ["es_ayuda_para_obras_en_vivienda", "motivo", "title", "resumen", "imp", "importe", "abre", "cierra",
                 "plazo", "req", "docs", "pasos", "tipo", "dest", "edad_min", "edad_max", "max_habitantes", "irpf",
                 "url_solicitud", "tipo_url_solicitud", "dudas", "claridad", "documento_corresponde", "referencia_bases", "pendiente_publicacion", "datos_no_oficiales", "programa", "comunidad"],
    "additionalProperties": False,
}


def descargar(url):
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read(25_000_000)


def texto_html(datos):
    t = datos.decode("utf-8", "ignore")
    t = re.sub(r"(?is)<(script|style).*?</\1>", " ", t)
    t = re.sub(r"<[^>]+>", " ", t)
    return re.sub(r"\s+", " ", t).strip()


# Muchas fichas de la BDNS ponen como «bases» un enlace que no lo es: una ley general, una ordenanza
# general de subvenciones, el presupuesto municipal o la portada de una sede o boletín.
GENERICOS = re.compile(r"boe\.es/eli/es/(l|rd|lo)/|BOE-A-2003-20977|BOE-A-2006-13371|BOE-A-2015-1056[56]|"
                       r"pressupost|presupuesto[-+ _]general|ordenanza[-+ _]general|reguladora\+de\+subvenciones|"
                       r"index\.php$|/info\.0$|BOP\.jsp$|becas-y-subvenciones/?$", re.I)


def enlace_generico(url):
    from urllib.parse import urlparse
    u = urlparse(url or "")
    return bool(GENERICOS.search(url or "")) or u.path.strip("/") == ""


def enlace_roto(url):
    """True solo si la página no existe (404/410) o el dominio no responde. Si bloquea a los robots
    (403, tiempo de espera desde fuera de España…) se da por buena: no sabemos que esté mal."""
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124"})
        with urllib.request.urlopen(req, timeout=20):
            return False
    except urllib.error.HTTPError as e:
        return e.code in (404, 410)
    except urllib.error.URLError as e:
        return "Name or service not known" in str(e.reason) or "nodename" in str(e.reason)
    except Exception:  # noqa: BLE001
        return False


def bloques_documento(url, pistas):
    """Contenido de las bases para el mensaje: el PDF entero si es corto; si no, solo las páginas útiles."""
    if not url or not url.startswith("http"):
        return [], "sin enlace a las bases"
    if enlace_generico(url):
        return [], "el enlace de bases de la BDNS es genérico (ley, ordenanza general o portada)"
    try:
        datos = descargar(url)
    except Exception as e:
        return [], f"no se pudo descargar ({e})"
    if datos[:4] != b"%PDF":
        texto = texto_html(datos)[:MAX_TEXTO]
        return ([{"type": "text", "text": f"Texto de la página de las bases ({url}):\n\n{texto}"}] if len(texto) > 200 else []), "página web"
    from pypdf import PdfReader
    pdf = PdfReader(io.BytesIO(datos))
    if len(pdf.pages) <= MAX_PDF_PAGINAS:
        # Si el PDF tiene texto, se manda solo el texto: enviarlo como documento incluye la imagen de cada
        # página y cuesta varias veces más. Solo los PDF escaneados (sin texto) van como documento.
        texto = "\n\n".join(f"[Página {i + 1}]\n{(pg.extract_text() or '').strip()}" for i, pg in enumerate(pdf.pages))
        if len(texto.replace("[Página", "")) > 1500 * min(len(pdf.pages), 3):
            return [{"type": "text", "text": f"Texto de las bases ({url}):\n\n{texto[:MAX_TEXTO]}"}], f"PDF de {len(pdf.pages)} páginas (texto)"
    if len(pdf.pages) <= MAX_PDF_PAGINAS and len(datos) < 20_000_000:
        return [{"type": "document", "source": {"type": "base64", "media_type": "application/pdf",
                                                "data": base64.standard_b64encode(datos).decode()}}], f"PDF de {len(pdf.pages)} páginas"
    # Boletín entero: se buscan las páginas que nombran al organismo o al municipio (y la siguiente).
    paginas = [(p.extract_text() or "") for p in pdf.pages]
    claves = [k.lower() for k in pistas if k and len(k) > 3]
    tema = re.compile(r"subvenci|ayuda|rehabilit|vivienda|bases reguladoras|convocatoria", re.I)
    elegidas = sorted({j for i, t in enumerate(paginas) if any(k in t.lower() for k in claves) and tema.search(t)
                       for j in (i, i + 1) if j < len(paginas)})
    texto = "\n\n".join(f"[Página {i + 1}]\n{paginas[i]}" for i in elegidas)[:MAX_TEXTO]
    if not texto:
        return [], f"PDF de {len(pdf.pages)} páginas sin texto útil"
    return [{"type": "text", "text": f"Páginas del boletín ({url}) que mencionan la convocatoria:\n\n{texto}"}], f"{len(elegidas)} de {len(pdf.pages)} páginas"


# Formularios para rellenar y certificados: no explican la ayuda. Y no hace falta la copia en otro idioma.
FORMULARIO = re.compile(r"anexo|annex|modelo|model\b|formulari|solicitud|sol.licitud|eskaera|certificat", re.I)
NORMA = re.compile(r"bases|convocat|extracto|extracte|decreto|decret|anunci|edicto|edicte|ordenanza|dog|boletin|acuerdo", re.I)
OTRO_IDIOMA = re.compile(r"_gal|_catala|_cat\b|\bcat\.pdf|euskera|valencia", re.I)
CASTELLANO = re.compile(r"_cas|castell|\bcast\b|español", re.I)


def elegir_adjuntos(docs):
    """De los documentos de la ficha BDNS, los que pueden decir qué se paga, a quién y cuándo."""
    utiles = [d for d in docs or [] if NORMA.search(d.get("nombreFic") or "") or not FORMULARIO.search(d.get("nombreFic") or "")]
    if any(CASTELLANO.search(d.get("nombreFic") or "") for d in utiles):
        utiles = [d for d in utiles if not OTRO_IDIOMA.search(d.get("nombreFic") or "")]
    return utiles[:4]


def bloques_adjuntos(ficha):
    """Los documentos oficiales adjuntos en la propia BDNS. Es la fuente que casi nunca falla,
    aunque el enlace de «bases reguladoras» sea genérico o la web del organismo no responda."""
    bloques, leidos, vistos, queda = [], 0, set(), MAX_ADJUNTOS
    for d in elegir_adjuntos((ficha or {}).get("documentos")):
        datos = None
        for base in BDNS_BASES:
            try:
                datos = descargar(f"{base}/convocatorias/documentos?idDocumento={d['id']}")
                break
            except Exception:  # noqa: BLE001
                continue
        if not datos or datos[:4] != b"%PDF" or queda <= 0:
            continue
        try:
            from pypdf import PdfReader
            pdf = PdfReader(io.BytesIO(datos))
            texto = "\n\n".join((pg.extract_text() or "").strip() for pg in pdf.pages).strip()
        except Exception:  # noqa: BLE001
            continue
        if len(texto) > 500:
            if texto in vistos:  # el mismo documento subido dos veces
                continue
            vistos.add(texto)
            bloques.append({"type": "text", "text": f"Documento oficial adjunto en la BDNS «{d.get('nombreFic')}»:\n\n{texto[:queda]}"})
            queda -= len(texto)
            leidos += 1
        elif len(pdf.pages) <= 10 and len(datos) < 5_000_000:  # escaneado: va como imagen
            bloques.append({"type": "document", "source": {"type": "base64", "media_type": "application/pdf",
                                                           "data": base64.standard_b64encode(datos).decode()}})
            leidos += 1
    return bloques, leidos


def ficha_bdns(c):
    m = re.search(r"(\d{5,})", c.get("fuente", "") + " " + c.get("url", ""))
    if not m:
        return None
    for base in BDNS_BASES:
        try:
            return pedir_json(f"{base}/convocatorias", {"vpd": "GE", "numConv": m.group(1)}, intentos=2)
        except Exception:
            continue
    return None


# Si las bases descargadas no bastan (enlace a una portada, web que no se deja leer…), la IA puede
# buscar la convocatoria oficial en internet. Se limita el número de búsquedas para controlar el coste.
# Solo se ofrece cuando no se han podido leer bases útiles, porque es lo que más encarece cada ayuda.
HERRAMIENTAS = [{"type": "web_search_20260209", "name": "web_search", "max_uses": 2},
                {"type": "web_fetch_20260209", "name": "web_fetch", "max_uses": 3}]


def bases_utiles(bloques):
    return any(b["type"] == "document" or len(b.get("text", "")) > 4000 for b in bloques)


CLASIFICAR = {"type": "object", "properties": {"es_ayuda_para_obras_en_vivienda": {"type": "boolean"}, "motivo": {"type": "string"}},
              "required": ["es_ayuda_para_obras_en_vivienda", "motivo"], "additionalProperties": False}


def clasificar(cliente, c, ficha):
    """Pregunta rápida y barata (solo la ficha de la BDNS, sin buscar en internet): ¿es de obras?
    Se hace antes de buscar en internet, que es lo que encarece cada ayuda."""
    criterio = [l for l in INSTRUCCIONES.split("\n") if l.startswith("- «es_ayuda_para_obras_en_vivienda»")][0]
    datos = {k: c.get(k) for k in ("title", "org", "resumen", "ccaa", "muni")}
    r = cliente.beta.messages.create(
        model=MODELO, max_tokens=2000,
        messages=[{"role": "user", "content": "Decide si esta convocatoria entra en Obrayuda, con este criterio:\n" + criterio +
                   "\n\nSi con estos datos no está claro, responde true (se estudiará con más detalle).\n\nDatos:\n" +
                   json.dumps(datos, ensure_ascii=False) + "\n\nFicha de la BDNS:\n" + json.dumps(ficha or {}, ensure_ascii=False)[:8000]}],
        output_config={"effort": "low", "format": {"type": "json_schema", "schema": CLASIFICAR}},
        betas=["server-side-fallback-2026-07-01"], fallbacks="default",
    )
    texto = [b.text for b in r.content if b.type == "text"][-1]
    return json.loads(texto[texto.index("{"):texto.rindex("}") + 1]), {"entrada": r.usage.input_tokens, "salida": r.usage.output_tokens, "busquedas": 0}


def preguntar(cliente, c, ficha, bloques, buscar=None, pista=""):
    if buscar is None:
        buscar = not bases_utiles(bloques)
    contexto = {k: c.get(k) for k in ("title", "org", "ccaa", "prov", "muni", "abre", "cierra", "url")}
    mensajes = [{"role": "user", "content": bloques + [{"type": "text", "text": (
        "Datos que ya tenemos de la convocatoria:\n" + json.dumps(contexto, ensure_ascii=False) +
        "\n\nFicha de la BDNS:\n" + json.dumps(ficha or {}, ensure_ascii=False)[:15_000] +
        ("\n\nNo se han podido leer las bases. Busca en internet la convocatoria o las bases oficiales (boletín "
         "oficial o sede del organismo) y léelas; usa solo fuentes oficiales y busca lo justo." if buscar else "") +
        (f"\n\nSegún el extracto, las bases completas están en: {pista}. Búscalas y léelas; complementa con ellas "
         "lo que ya sabes del extracto." if pista else "") +
        "\n\nExtrae los datos de la ficha de Obrayuda.")}]}]
    uso = {"entrada": 0, "salida": 0, "busquedas": 0}
    for _ in range(4):
        r = cliente.beta.messages.create(
            model=MODELO, max_tokens=16000, system=INSTRUCCIONES, messages=mensajes, **({"tools": HERRAMIENTAS} if buscar else {}),
            output_config={"effort": "medium", "format": {"type": "json_schema", "schema": ESQUEMA}},
            betas=["server-side-fallback-2026-07-01"], fallbacks="default",
        )
        uso["entrada"] += r.usage.input_tokens
        uso["salida"] += r.usage.output_tokens
        stu = getattr(r.usage, "server_tool_use", None)
        uso["busquedas"] += getattr(stu, "web_search_requests", 0) or 0
        if r.stop_reason != "pause_turn":
            break
        mensajes.append({"role": "assistant", "content": r.content})  # la búsqueda sigue en el servidor
    if r.stop_reason == "refusal":
        raise RuntimeError("la API rechazó la petición")
    if r.stop_reason in ("max_tokens", "pause_turn"):
        raise RuntimeError(f"respuesta incompleta ({r.stop_reason})")
    texto = [b.text for b in r.content if b.type == "text"][-1]
    return json.loads(texto[texto.index("{"):texto.rindex("}") + 1]), uso


def fecha_ok(v):
    try:
        return dt.date.fromisoformat(v).isoformat()
    except (TypeError, ValueError):
        return None


def aplicar(c, d, completa):
    """Pasa los datos extraídos a la ayuda. Con completa=False (ayudas ya publicadas) se mantienen título,
    resumen, tipo y destinatarios, y el resto se sustituye por lo que diga la convocatoria."""
    try:
        _aplicar(c, d, completa)
    finally:
        neutralizar(c)  # nunca se publica una frase en primera persona de la IA


def _aplicar(c, d, completa):
    if d.get("programa"):
        c["programa"] = d["programa"]
    # Si la BDNS no dijo la comunidad, una ayuda que no es estatal no puede quedar como «toda España»
    if c.get("ccaa") == "all" and c.get("scope") != "estatal" and (c.get("muni") or c.get("prov")) and d.get("comunidad"):
        c["ccaa"] = d["comunidad"]
    for k in ("title", "resumen") if completa else ():
        if d.get(k):
            c[k] = d[k].strip()
    for k in ("imp", "plazo"):
        if d.get(k):
            c[k] = d[k].strip()
    if d.get("importe"):
        c["importe"] = int(d["importe"])
    for k in ("abre", "cierra"):
        f = fecha_ok(d.get(k))
        if f:
            c[k] = f
    for k in ("req", "docs", "pasos"):
        lista = [x.strip() for x in d.get(k) or [] if x.strip()]
        if len(lista) >= 2:
            c[k] = lista[:8]
    if completa:
        if d.get("tipo"):
            c["tipo"] = [t for t in TIPOS if t in d["tipo"]]
        if d.get("dest"):
            c["dest"] = d["dest"]
        c["irpf"] = bool(d.get("irpf"))
    edad = {k: v for k, v in (("min", d.get("edad_min")), ("max", d.get("edad_max"))) if v}
    if edad:
        c["edad"] = edad
    if d.get("max_habitantes"):
        c["maxHab"] = int(d["max_habitantes"])
    if not c.get("sedeOk"):  # sedeOk: enlace comprobado a mano, no se toca
        url = (d.get("url_solicitud") or "").strip()
        if url.startswith("http") and enlace_roto(url):
            url = ""
        if url.startswith("http"):
            c["sede"] = url
            tipo = d.get("tipo_url_solicitud") or "tramite"
            c["sedeTipo"] = "portada" if enlace_generico(url) else ("tramite" if tipo == "ninguna" else tipo)
        elif not c.get("sede"):
            c["sedeTipo"] = "ninguna"


# «Esperando al boletín»: convocatorias registradas en la BDNS cuyo plazo empieza cuando se publique el
# extracto, que aún no ha salido. Se vuelven a mirar pasados estos días; tras el último intento, se descartan.
ESPERAS_DIAS = [3, 5, 7, 10, 14, 21]


DEPENDE = re.compile(r"(desde|tras|después de|siguiente a|a partir de)[^.]{0,60}(publicaci|publicar|publique)", re.I)


def depende_de_publicacion(c, d):
    """Comprobación propia, por si la IA no lo marca: el plazo cuenta desde una publicación en el boletín
    y no hemos podido confirmar nada de las bases (sin importe por vivienda)."""
    texto = " ".join([d.get("plazo", "")] + list(d.get("dudas") or []))
    return bool(DEPENDE.search(texto)) and not c.get("importe")


NO_OFICIAL = re.compile(r"prensa|noticia|periódic|según (los )?medios|nota de prensa|blog|redes sociales", re.I)


def de_fuente_no_oficial(c, d):
    """La IA lo marca, o algún texto de la ficha dice que el dato viene de la prensa u otra fuente no oficial."""
    texto = " ".join(str(v) for v in [c.get("imp"), c.get("plazo"), c.get("resumen")] + list(c.get("req") or [])
                     + list(c.get("pasos") or []))
    return bool(d.get("datos_no_oficiales")) or bool(NO_OFICIAL.search(texto))


def quitar_no_oficial(c):
    """Lo que viene de la prensa no se publica: se deja el importe sin confirmar hasta que salgan las bases."""
    c["imp"] = "Importe pendiente de publicar en las bases oficiales"
    c["importe"] = 0
    for k in ("req", "docs", "pasos"):
        lista = [x for x in c.get(k) or [] if not NO_OFICIAL.search(x)]
        c[k] = lista or ["Consulta la convocatoria oficial"]
    if NO_OFICIAL.search(c.get("plazo", "")):
        c["plazo"] = "Pendiente de publicar en el boletín oficial"


def aun_no_abre_sin_datos(c):
    """Todavía no se puede pedir (abre más adelante) y no se han podido leer las bases (sin importe):
    se espera a que se publiquen. Cuando llega la fecha de apertura deja de cumplirse y pasa a tu lista."""
    return bool(c.get("abre")) and c["abre"] > dt.date.today().isoformat() and not c.get("importe")


BASES_DIAS = [4, 7, 10, 14]  # cuándo volver a mirar una ayuda publicada sin bases


def abierta_sin_bases(c):
    hoy = dt.date.today().isoformat()
    return (bool(c.get("abre")) and c["abre"] <= hoy and (not c.get("cierra") or c["cierra"] >= hoy)
            and not c.get("importe") and bool(c.get("tipo")))


def programar_bases(c):
    e = c["pendiente_bases"]
    e["intentos"] += 1
    if e["intentos"] > len(BASES_DIAS):
        c.pop("pendiente_bases")  # se deja como está; la ficha ya dice que se consulte la convocatoria
        return
    e["proxima"] = (dt.date.today() + dt.timedelta(days=BASES_DIAS[e["intentos"] - 1])).isoformat()


def esperar(c, r):
    e = r.get("espera") or {"desde": dt.date.today().isoformat(), "intentos": 0}
    e["intentos"] += 1
    if c.get("cierra") and c["cierra"] < dt.date.today().isoformat():
        c["estado"] = "descartada"
        r["ia"]["recomendacion"] = "descartar"
        r["ia"]["motivo"] = f"Cerró el {c['cierra']} sin que llegara a confirmarse la apertura."
        return
    if e["intentos"] > len(ESPERAS_DIAS):
        c["estado"] = "descartada"
        r["ia"]["recomendacion"] = "descartar"
        r["ia"]["motivo"] = f"Esperaba al boletín desde el {e['desde']} y no se ha publicado la fecha de apertura."
        return
    e["proxima"] = (dt.date.today() + dt.timedelta(days=ESPERAS_DIAS[e["intentos"] - 1])).isoformat()
    r["espera"] = e
    c["estado"] = "espera"


def muy_clara(c, d, bloques):
    """Solo se publica sin revisión si la IA la ve clara y además están todos los datos importantes."""
    hoy = dt.date.today().isoformat()
    return (d.get("claridad") == "clara" and (bloques or d.get("url_solicitud")) and c.get("importe", 0) > 0
            and not str(c.get("imp", "")).startswith(("Consulta", "No consta"))
            and (not c.get("cierra") or c["cierra"] >= hoy) and c.get("tipo")
            and all(len(c.get(k) or []) >= 2 for k in ("req", "docs", "pasos")))


def procesar(cliente, c, completa, informe):
    r = c.get("_revisar") or {}
    ficha = ficha_bdns(c)
    url_bases = r.get("bases_reguladoras") or (ficha or {}).get("urlBasesReguladoras") or ""
    bloques, como = bloques_documento(url_bases, [c.get("muni"), c.get("org", "").split("·")[0].strip(), c.get("title", "")[:40]])
    if enlace_generico(url_bases):
        r["bases_no_corresponden"] = True
    adjuntos, n = bloques_adjuntos(ficha)
    if adjuntos:
        bloques = adjuntos + bloques
        como = f"{n} documentos de la BDNS; enlace de bases: {como}"
    ya_clasificada = (r.get("ia") or {}).get("recomendacion") in ("publicar", "recuperada", "publicada sola")
    if completa and not bases_utiles(bloques) and not ya_clasificada:
        k, uso = clasificar(cliente, c, ficha)
        if not k["es_ayuda_para_obras_en_vivienda"]:
            d = {"es_ayuda_para_obras_en_vivienda": False, "motivo": k.get("motivo", ""), "dudas": []}
            return cerrar(c, r, d, uso, como + " (descartada con la pregunta rápida)", completa, informe, bloques)
    else:
        uso = {"entrada": 0, "salida": 0, "busquedas": 0}
    d, uso1 = preguntar(cliente, c, ficha, bloques)
    uso = {k: uso[k] + uso1[k] for k in uso}
    if not d["es_ayuda_para_obras_en_vivienda"]:
        pass  # no es de obras: no merece la pena buscar más
    elif bloques and not d.get("documento_corresponde", True):
        # El enlace de bases de la BDNS lleva a otro documento: se busca la convocatoria buena.
        como += " (no eran las bases de esta ayuda: buscada en internet)"
        r["bases_no_corresponden"] = True
        d, uso2 = preguntar(cliente, c, ficha, adjuntos, buscar=True)
        uso = {k: uso[k] + uso2[k] for k in uso}
    elif d.get("referencia_bases") and not d.get("importe") and sum(len(b.get("text", "")) for b in adjuntos) < 25_000:
        # Era solo el extracto: las bases están en otro boletín. Se buscan una vez para sacar importe y requisitos.
        r["referencia_bases"] = d["referencia_bases"]
        como += f" (extracto; bases en {d['referencia_bases']})"
        d2, uso2 = preguntar(cliente, c, ficha, bloques, buscar=True, pista=d["referencia_bases"])
        uso = {k: uso[k] + uso2[k] for k in uso}
        if d2.get("importe") or len(d2.get("req") or []) >= len(d.get("req") or []):
            d = d2
    return cerrar(c, r, d, uso, como, completa, informe, bloques)


def cerrar(c, r, d, uso, como, completa, informe, bloques):
    entrada, salida = PRECIO.get(MODELO, (2, 10))
    coste = (uso["entrada"] * entrada + uso["salida"] * salida) / 1e6 + uso["busquedas"] * 0.01  # 10 $ por 1.000 búsquedas
    informe["coste_usd"] += coste
    if d["es_ayuda_para_obras_en_vivienda"]:
        aplicar(c, d, completa)
    if completa:
        r["ia"] = {"fecha": dt.date.today().isoformat(), "documento": como,
                   "recomendacion": "publicar" if d["es_ayuda_para_obras_en_vivienda"] else "descartar",
                   "motivo": d.get("motivo", "")}
        r["confirmar"] = [x for x in d.get("dudas") or [] if x.strip()][:4]
        c["_revisar"] = r
        if not d["es_ayuda_para_obras_en_vivienda"]:
            c["estado"] = "descartada"  # no es de obras: no llega a tu lista (se puede recuperar en /revisar/)
        elif de_fuente_no_oficial(c, d):
            # Datos de la prensa: se espera a que salga en el boletín oficial.
            quitar_no_oficial(c)
            r["datos_no_oficiales"] = True
            esperar(c, r)
        elif d.get("pendiente_publicacion") or depende_de_publicacion(c, d) or aun_no_abre_sin_datos(c):
            esperar(c, r)
        elif not r.get("no_auto") and muy_clara(c, d, bloques):
            c["estado"] = "aprobada"  # se publica sola; se puede retirar desde /revisar/
            r["ia"]["recomendacion"] = "publicada sola"
        elif not r.get("no_auto") and abierta_sin_bases(c):
            # Ya se puede pedir, pero las bases aún no están: se publica con lo que se sabe
            # y se vuelve a mirar cada pocos días para completarla cuando salgan.
            c["imp"] = "Importe pendiente de publicar en las bases"
            c["pendiente_bases"] = {"intentos": 0, "proxima": dt.date.today().isoformat()}
            programar_bases(c)
            c["estado"] = "aprobada"
            r["ia"]["recomendacion"] = "publicada sola (sin bases)"
        else:
            c["estado"] = "pendiente"  # también cuando sale de «espera»: ya tiene fecha
        if c["estado"] != "espera":
            r.pop("espera", None)
        if not r.get("datos_no_oficiales") or c["estado"] != "espera":
            r.pop("datos_no_oficiales", None)
    else:
        c["ia"] = dt.date.today().isoformat()
        if d["es_ayuda_para_obras_en_vivienda"] and de_fuente_no_oficial(c, d):
            quitar_no_oficial(c)  # ya publicada: se queda, pero sin los datos de la prensa
        if c.get("pendiente_bases"):
            if c.get("importe"):
                c.pop("pendiente_bases")  # ya han salido las bases: completada
            else:
                programar_bases(c)
    informe["procesadas"].append({"id": c["id"], "documento": como, "coste_usd": round(coste, 4),
                                  "recomendacion": (r.get("ia") or {}).get("recomendacion") if completa else "corregida"})
    print(f"  {c['id']}: {como} · {informe['procesadas'][-1]['recomendacion']} · {coste:.3f} $")


def main():
    if not os.environ.get("ANTHROPIC_API_KEY", "").strip():
        print("Sin ANTHROPIC_API_KEY: no se rellenan las candidatas con IA.")
        return
    import anthropic
    cliente = anthropic.Anthropic()
    mes = dt.date.today().strftime("%Y-%m")
    gasto = json.loads(GASTO.read_text(encoding="utf-8")) if GASTO.exists() else {"limite_usd": 20, "meses": {}}
    limite = float(os.environ.get("IA_LIMITE_MES") or gasto.get("limite_usd", 20))
    ya = gasto["meses"].get(mes, 0.0)
    informe = {"fecha": dt.datetime.now().isoformat(timespec="minutes"), "modelo": MODELO,
               "procesadas": [], "errores": [], "coste_usd": 0.0, "pendientes_por_tope": 0}

    def cabe():
        """Tope mensual: si no cabe una ayuda más, se deja para el mes siguiente (o para revisar a mano)."""
        return ya + informe["coste_usd"] + MARGEN_POR_AYUDA <= limite

    if "--publicadas" in sys.argv:
        ids = sys.argv[sys.argv.index("--publicadas") + 1].split(",")
        datos = json.loads(AYUDAS.read_text(encoding="utf-8"))
        for a in datos["ayudas"]:
            if a["id"] in ids and cabe():
                try:
                    procesar(cliente, a, False, informe)
                except Exception as e:
                    informe["errores"].append(f"{a['id']}: {type(e).__name__}: {str(e)[:200]}")
        AYUDAS.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    else:
        # Ayudas publicadas con datos genéricos («Consulta…», «confírmalo…»): se completan una vez.
        datos = json.loads(AYUDAS.read_text(encoding="utf-8"))
        incompletas = [a for a in datos["ayudas"] if a["id"].startswith("bdns-") and not a.get("ia")
                       and any(str(v).startswith("Consulta") or "confírma" in str(v).lower() for v in [a.get("imp")] + a.get("req", []))]
        hoy = dt.date.today().isoformat()
        incompletas += [a for a in datos["ayudas"] if a.get("pendiente_bases") and a["pendiente_bases"].get("proxima", hoy) <= hoy
                        and (not a.get("cierra") or a["cierra"] >= hoy) and a not in incompletas]
        for a in incompletas[:8]:
            if not cabe():
                informe["pendientes_por_tope"] += 1
                continue
            try:
                procesar(cliente, a, False, informe)
            except Exception as e:
                informe["errores"].append(f"{a['id']}: {type(e).__name__}: {str(e)[:200]}")
        if incompletas:
            AYUDAS.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        rev = json.loads(CANDIDATAS.read_text(encoding="utf-8"))
        hoy = dt.date.today().isoformat()
        cola = [c for c in rev["candidatas"] if c.get("estado", "pendiente") == "pendiente"
                and not (c.get("_revisar") or {}).get("ia") and not (c.get("_revisar") or {}).get("confirmar")]
        cola += [c for c in rev["candidatas"] if c.get("estado") == "espera"
                 and (c.get("_revisar") or {}).get("espera", {}).get("proxima", hoy) <= hoy]
        for c in cola[:int(os.environ.get("IA_MAX", "15"))]:
            if not cabe():
                informe["pendientes_por_tope"] += 1
                continue
            try:
                procesar(cliente, c, True, informe)
            except Exception as e:
                informe["errores"].append(f"{c['id']}: {type(e).__name__}: {str(e)[:200]}")
            CANDIDATAS.write_text(json.dumps(rev, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    informe["coste_usd"] = round(informe["coste_usd"], 3)
    gasto["meses"][mes] = round(ya + informe["coste_usd"], 3)
    gasto["limite_usd"] = gasto.get("limite_usd", 20)
    GASTO.write_text(json.dumps(gasto, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    informe["gasto_mes_usd"], informe["limite_mes_usd"] = gasto["meses"][mes], limite
    if informe["pendientes_por_tope"]:
        print(f"Tope mensual de {limite} $ alcanzado: {informe['pendientes_por_tope']} se quedan sin rellenar (revísalas a mano).")
    DIAGNOSTICO.write_text(json.dumps(informe, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Procesadas: {len(informe['procesadas'])}. Errores: {len(informe['errores'])}. Coste aproximado: {informe['coste_usd']} $")
    for e in informe["errores"]:
        print("  error", e, file=sys.stderr)


if __name__ == "__main__":
    main()
