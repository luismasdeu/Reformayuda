#!/usr/bin/env python3
"""Genera páginas estáticas para Google y las inteligencias artificiales.

La app (web/index.html) se rellena con JavaScript y vive en una sola dirección.
Este script crea, a partir de los mismos datos, páginas con el texto ya escrito:

  web/ayudas/<ayuda>/            una página por ayuda publicada
  web/subvenciones/              índice de todas las ayudas
  web/subvenciones/<tipo>/       por tipo de obra (placas solares, ventanas…)
  web/subvenciones/<comunidad>/  por comunidad autónoma (y por tipo dentro de ella)
  web/preguntas/                 las preguntas frecuentes del asistente
  web/llms.txt                   resumen para inteligencias artificiales
  web/sitemap.xml                todas las direcciones

Se ejecuta en GitHub antes de cada publicación. Las páginas no se guardan en el
repositorio (están en .gitignore): se regeneran siempre desde los datos.
"""
import datetime as dt
import html
import json
import os
import re
import shutil
import subprocess
import sys
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
WEB = RAIZ / "web"
DOMINIO = "https://obrayuda.es"
HOY = dt.date.today()

TIPOS = {
    "eficiencia": ("Eficiencia energética y aislamiento", "eficiencia-energetica", "mejorar la eficiencia energética y el aislamiento de tu casa"),
    "solar": ("Placas solares y autoconsumo", "placas-solares", "instalar placas solares en casa"),
    "aerotermia": ("Aerotermia y calefacción", "aerotermia", "aerotermia y calefacción eficiente"),
    "ventanas": ("Ventanas y cerramientos", "ventanas", "cambiar las ventanas de casa"),
    "accesibilidad": ("Ascensor y accesibilidad", "accesibilidad", "ascensores y accesibilidad en viviendas"),
    "rehabilitacion": ("Rehabilitar o reformar", "rehabilitacion-y-reforma", "rehabilitar o reformar tu casa"),
    "construccion": ("Construir vivienda", "construir-vivienda", "construir una vivienda"),
}
CCAA = ["Andalucía", "Aragón", "Asturias", "Illes Balears", "Canarias", "Cantabria", "Castilla y León",
        "Castilla-La Mancha", "Cataluña", "Comunitat Valenciana", "Extremadura", "Galicia", "Comunidad de Madrid",
        "Región de Murcia", "Navarra", "País Vasco", "La Rioja", "Ceuta", "Melilla"]
PERMISO = {
    "eficiencia": ("Depende de la obra", "Aislar por dentro: declaración responsable. Aislar la fachada o el tejado por fuera: licencia en muchos municipios."),
    "solar": ("Declaración responsable", "En la mayoría de comunidades basta con declaración responsable o comunicación previa. En edificios protegidos o suelo rústico, licencia."),
    "aerotermia": ("Declaración responsable", "Declaración responsable. Si la máquina exterior va en la fachada o en el tejado común, avisa también a la comunidad."),
    "ventanas": ("Declaración responsable", "Declaración responsable si mantienes el aspecto de la fachada. Si lo cambias, licencia y permiso de la comunidad."),
    "accesibilidad": ("Depende de la obra", "Rampas, baño adaptado o salvaescaleras: declaración responsable. Ascensor nuevo: licencia con proyecto."),
    "rehabilitacion": ("Licencia de obra", "Si tocas estructura, fachada o tejado: licencia. Si solo son acabados interiores: declaración responsable."),
    "construccion": ("Licencia de obra", "Siempre licencia de obra mayor, con proyecto de arquitecto."),
}
MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
AVISO = ("Obrayuda no es una web oficial ni está vinculada a ninguna administración. La información es orientativa "
         "y procede de fuentes oficiales; antes de solicitar una ayuda, consulta siempre la convocatoria original.")

e = lambda t: html.escape(str(t or ""), quote=True)

# Todo lo que se genera se guarda aquí primero (ruta del archivo → contenido) y solo se escribe en disco
# cuando el registro histórico del sitemap ha pasado todas las comprobaciones.
SALIDA = {}


def slug(texto):
    t = unicodedata.normalize("NFD", str(texto).lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


def fecha(iso):
    d = dt.date.fromisoformat(iso)
    return f"{d.day} de {MESES[d.month - 1]} de {d.year}"


def estado(a):
    if dt.date.fromisoformat(a["abre"]) > HOY:
        return "proxima", f"Abre el {fecha(a['abre'])}"
    if not a.get("cierra"):
        return "abierta", a.get("plazo") or "Abierta"
    if dt.date.fromisoformat(a["cierra"]) < HOY:
        return "cerrada", f"Plazo cerrado el {fecha(a['cierra'])}"
    return "abierta", f"Abierta hasta el {fecha(a['cierra'])}"


def ambito(a):
    if a["scope"] == "estatal":
        return "Toda España"
    if a["scope"] == "autonomica":
        return a["ccaa"]
    if a["scope"] == "provincial":
        return f"Provincia de {a.get('prov')}"
    return f"Municipio de {a['muni']}" if a.get("muni") else "Tu ayuntamiento"


def texto_plano(h):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", h))).strip()


# ---------- plantilla ----------

def pagina(ruta, titulo, descripcion, cuerpo, migas, jsonld=None, indexar=True):
    url = f"{DOMINIO}{ruta}"
    bc = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": f"{DOMINIO}{u}"} for i, (n, u) in enumerate(migas)]}
    datos = [bc] + ([jsonld] if jsonld else [])
    nav = " › ".join(f'<a href="{u}">{e(n)}</a>' if i < len(migas) - 1 else f"<span>{e(n)}</span>" for i, (n, u) in enumerate(migas))
    doc = f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(titulo)}</title>
<meta name="description" content="{e(descripcion)}">
<link rel="canonical" href="{url}">{"" if indexar else chr(10) + '<meta name="robots" content="noindex, follow">'}
<meta name="theme-color" content="#0D7A63">
<meta property="og:type" content="article">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{e(titulo)}">
<meta property="og:description" content="{e(descripcion)}">
<meta property="og:image" content="{DOMINIO}/og.png">
<meta property="og:locale" content="es_ES">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/icons/icon.svg" type="image/svg+xml">
<link rel="icon" href="/icons/icon-96.png" type="image/png" sizes="96x96">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="stylesheet" href="/estatico.css">
<script type="application/ld+json">{json.dumps(datos, ensure_ascii=False)}</script>
</head>
<body>
<header class="top"><div class="wrap">
  <a class="logo" href="/"><img src="/icons/icon.svg" width="32" height="32" alt=""><span>Obr<b>ayuda</b></span></a>
  <a class="btn" href="/">Abrir la app</a>
</div></header>
<main class="wrap">
<nav class="migas" aria-label="Estás en">{nav}</nav>
{cuerpo}
<p class="aviso">{e(AVISO)}</p>
</main>
<footer class="pie"><div class="wrap">
  <p><b>Obrayuda</b> · Buscador gratuito de ayudas y subvenciones para reformar o construir tu casa. Sin registro y sin anuncios. Contacto: <a href="mailto:contacto@obrayuda.es">contacto@obrayuda.es</a></p>
  <p><a href="/subvenciones/">Todas las ayudas</a> · <a href="/preguntas/">Preguntas frecuentes</a> · <a href="/que-es-obrayuda/">Qué es Obrayuda</a> · <a href="/programas/">Programas de ayudas</a> · <a href="/aviso-legal/">Aviso legal</a> · <a href="/privacidad/">Privacidad</a> · <a href="/cookies/">Cookies</a></p>
</div></footer>
</body>
</html>
"""
    SALIDA[WEB / ruta.strip("/") / "index.html"] = doc
    return ruta if indexar else None


def tarjeta(a):
    est, txt = estado(a)
    return f"""<li class="ayuda">
  <a href="{a['_ruta']}"><h3>{e(a['title'])}</h3></a>
  <p class="org">{e(a['org'])} · {e(ambito(a))}</p>
  <p><b>{e(a['imp'])}</b> · <span class="estado {est}">{e(txt)}</span>{' · <span class="chip">Desgrava IRPF</span>' if a.get('irpf') else ''}</p>
</li>"""


def lista(ayudas, vacio):
    if not ayudas:
        return f'<p class="vacio">{e(vacio)}</p>'
    orden = {"abierta": 0, "proxima": 1, "cerrada": 2}
    ayudas = sorted(ayudas, key=lambda a: (orden[estado(a)[0]], a.get("cierra") or "9999"))
    return '<ul class="ayudas">' + "".join(tarjeta(a) for a in ayudas) + "</ul>"


# ---------- páginas ----------

NOMBRE_PROG = {p["slug"]: p["nombre"] for p in json.loads((WEB / "data" / "programas.json").read_text(encoding="utf-8"))["programas"]} \
    if (WEB / "data" / "programas.json").exists() else {}


def donde_se_presenta(a):
    """Enlace a la sede donde se presenta la solicitud, diciendo con claridad si es el trámite exacto o no."""
    sede = a.get("sede")
    if not sede:
        return ""
    tipo = a.get("sedeTipo") or "sede"
    texto = {"tramite": "Enlace directo al trámite para presentar la solicitud",
             "catalogo": "Catálogo de trámites de la sede electrónica (busca allí esta ayuda)",
             "portada": "Sede electrónica (busca allí el trámite o usa la instancia general)"}.get(tipo, "Sede electrónica donde se presenta")
    return (f'<h2>Dónde se presenta</h2><p><a href="{e(sede)}" rel="noopener" target="_blank">{e(texto)}</a>. '
            "Por internet necesitarás certificado digital, DNI electrónico o Cl@ve. Si eres particular, normalmente también puedes presentarla en papel en un registro oficial, salvo que las bases obliguen a hacerlo por internet.</p>")


def convocatorias_anteriores(anteriores):
    """Convocatorias anteriores de la misma línea de ayuda (unidas a mano por identificador)."""
    if not anteriores:
        return ""
    filas = []
    for b in anteriores:
        if b.get("abre") and b.get("cierra"):
            plazo = f"Del {fecha(b['abre'])} al {fecha(b['cierra'])}"
        elif b.get("cierra"):
            plazo = f"Plazo cerrado el {fecha(b['cierra'])}"
        else:
            plazo = "Plazo según la convocatoria"
        filas.append(f"""<li class="ayuda">
  <h3>{e(b['title'])}</h3>
  <p class="org">{e(b['org'])} · {e(b.get('fuente', ''))}</p>
  <p><b>{e(b['imp'])}</b> · <span class="estado cerrada">{e(plazo)}</span> · <a href="{e(b['url'])}" rel="noopener" target="_blank">Convocatoria oficial</a></p>
</li>""")
    return ('<h2>Convocatorias anteriores</h2><p>Ediciones anteriores de esta misma ayuda. Ya no admiten solicitudes.</p>'
            '<ul class="ayudas">' + "".join(filas) + "</ul>")


# ---------- enlace oficial de la ficha ----------
# Texto del botón según a qué apunta «url». Sin «urlTipo» es una convocatoria, como todas las que llegan de la BDNS.
ENLACE_OFICIAL = {"norma": "Consultar la normativa oficial", "ordenanza": "Consultar la ordenanza municipal",
                  "informacion": "Consultar la información oficial"}


def texto_enlace_oficial(a):
    return ENLACE_OFICIAL.get(a.get("urlTipo"), "Ver la convocatoria oficial")


# ---------- marcado de las fichas ----------
# Deducciones y bonificaciones fiscales: no son subvenciones, así que no llevan MonetaryGrant.
FISCALES_SIN_GRANT = {"irpf-ee", "mun-ibi", "mun-icio"}
# Fichas cuyo enlace oficial es una portada o un buscador genérico: sin sameAs.
SIN_SAMEAS = {"irpf-ee", "mun-ibi", "mun-icio", "pev-rehab"}
# Campos del MonetaryGrant retirados hasta verificarlos con la normativa oficial.
GRANT_SIN_CAMPOS = {"pev-rehab": {"amount", "funder"}}


def pagina_ayuda(a, todas, archivada=False, anteriores=()):
    """archivada: convocatoria que aprobar.py ya sacó de ayudas.json. Su ficha se conserva como referencia histórica.
    anteriores: convocatorias anteriores de la misma línea, que comparten esta dirección."""
    est, txt = estado(a)
    tipos = ", ".join(TIPOS[t][0] for t in a["tipo"])
    para = " y ".join({"vivienda": "particulares (tu casa o piso)", "edificio": "comunidades de propietarios"}[d] for d in a["dest"])
    filas = [("Quién la da", a["org"]), ("Dónde", ambito(a)), ("Cuánto", a["imp"]), ("Plazo", txt),
             ("Para", para), ("Tipo de obra", tipos)]
    if a.get("maxHab"):
        filas.append(("Solo en municipios de", f"menos de {a['maxHab']:,} habitantes".replace(",", ".")))
    if a.get("edad"):
        filas.append(("Edad", f"menores de {a['edad']['max']} años" if a["edad"].get("max") else f"{a['edad']['min']} años o más"))
    filas.append(("¿Desgrava en el IRPF?", "Sí, si la obra mejora la eficiencia energética" if a.get("irpf") else "No de forma directa"))
    tabla = "".join(f"<tr><th>{e(k)}</th><td>{e(v)}</td></tr>" for k, v in filas)
    permisos = "".join(f"<li><b>{e(TIPOS[t][0])}:</b> {e(PERMISO[t][1])}</li>" for t in a["tipo"])
    relacionadas = [b for b in todas if b is not a and estado(b)[0] != "cerrada" and
                    (set(b["tipo"]) & set(a["tipo"])) and (b["ccaa"] in ("all", a["ccaa"]) or a["ccaa"] == "all")][:5]
    cierre = f" Plazo: {txt.lower()}." if est != "abierta" or a.get("cierra") else ""
    desc = f"{a['title']}. {a['imp']}.{cierre} Requisitos, documentos y cómo pedirla, explicado fácil."
    cuerpo = f"""<article>
<p class="eyebrow">{e(ambito(a))} · {e(a['fuente'])}</p>
<h1>{e(a['title'])}</h1>
<p class="lead">{e(a['resumen'])}</p>
{(f'<p class="alerta"><b>Convocatoria finalizada.</b> El plazo terminó{" el " + fecha(a["cierra"]) if a.get("cierra") else ""} y ya no admite solicitudes. Mantenemos esta página solo como referencia histórica, por si vuelve a convocarse.</p>' if archivada else '<p class="alerta">El plazo de esta ayuda ya ha terminado. Te dejamos la información por si vuelve a convocarse.</p>') if est == 'cerrada' else ''}
<div class="tabla"><table>{tabla}</table></div>
{f'<p>Forma parte del programa: <a href="/programas/{e(a["programa"])}/">{e(NOMBRE_PROG.get(a["programa"], a["programa"]))}</a>.</p>' if a.get("programa") else ""}
<p>{'<a class="btn grande" href="/">Busca ayudas abiertas en la app</a>' if archivada else f'<a class="btn grande" href="/?ayuda={e(a["id"])}">Prepárala paso a paso en la app</a>'} <a class="btn alt" href="{e(a['url'])}" rel="noopener" target="_blank">{e(texto_enlace_oficial(a))}</a></p>
<h2>Requisitos</h2><ul>{''.join(f'<li>{e(r)}</li>' for r in a['req'])}</ul>
<h2>Documentos que necesitas</h2><ul>{''.join(f'<li>{e(r)}</li>' for r in a['docs'])}</ul>
<h2>Cómo se pide</h2><ol>{''.join(f'<li>{e(r)}</li>' for r in a['pasos'])}</ol>
{donde_se_presenta(a)}
<h2>¿Necesitas licencia o basta con declaración responsable?</h2><ul>{permisos}</ul>
<p class="nota">Lo decide cada ayuntamiento: confírmalo antes de empezar la obra.</p>
{f'<p class="nota">Información revisada el {fecha(a["revisada"])}.</p>' if a.get('revisada') else ''}
</article>
{convocatorias_anteriores(anteriores)}{'<h2>Otras ayudas parecidas</h2>' + lista(relacionadas, '') if relacionadas else ''}"""
    grant = None
    if a["id"] not in FISCALES_SIN_GRANT:
        retirados = GRANT_SIN_CAMPOS.get(a["id"], set())
        grant = {"@context": "https://schema.org", "@type": "MonetaryGrant", "name": a["title"], "description": a["resumen"],
                 "url": f"{DOMINIO}{a['_ruta']}"}
        if a["id"] not in SIN_SAMEAS:
            grant["sameAs"] = a["url"]
        if "funder" not in retirados:
            grant["funder"] = {"@type": "GovernmentOrganization", "name": a["org"]}
        if a.get("importe") and "amount" not in retirados:
            grant["amount"] = {"@type": "MonetaryAmount", "currency": "EUR", "maxValue": a["importe"]}
    migas = [("Inicio", "/"), ("Ayudas", "/subvenciones/")]
    if a["ccaa"] != "all":
        migas.append((a["ccaa"], f"/subvenciones/{slug(a['ccaa'])}/"))
    migas.append((a["title"], a["_ruta"]))
    return pagina(a["_ruta"], f"{a['title']} | Obrayuda", desc[:300], cuerpo, migas, grant)


def pagina_listado(ruta, h1, intro, ayudas, migas, enlaces="", indexar=True, bloques=None):
    """bloques: HTML que sustituye a la lista normal (la descripción se sigue calculando con «ayudas»)."""
    abiertas = sum(1 for a in ayudas if estado(a)[0] != "cerrada")
    desc = f"{h1}: {abiertas} ayudas y subvenciones con importes, plazos y requisitos, actualizadas cada día. Gratis y sin registro."
    cuerpo = f"""<h1>{e(h1)}</h1>
<p class="lead">{e(intro)}</p>
{bloques if bloques is not None else lista(ayudas, 'Ahora mismo no hay ayudas publicadas aquí. Las revisamos cada día: vuelve pronto o activa los avisos en la app.')}
{enlaces}"""
    return pagina(ruta, f"{h1} | Obrayuda", desc, cuerpo, migas, indexar=indexar)


def pagina_redireccion(origen, destino):
    """Dirección antigua de una ayuda unida a otra convocatoria: lleva a la dirección de la línea (no va al sitemap).
    GitHub Pages no permite redirecciones 301 de servidor; esta es la forma equivalente en una web estática."""
    SALIDA[WEB / origen.strip("/") / "index.html"] = (
        '<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex">'
        f'<link rel="canonical" href="{DOMINIO}{destino}"><meta http-equiv="refresh" content="0; url={destino}">'
        f'<title>Esta ayuda está en otra dirección · Obrayuda</title><a href="{destino}">Ver la ayuda</a>')


# ---------- páginas territoriales ya publicadas ----------
# Una página /subvenciones/<comunidad>/<tipo>/ nace cuando hay una ayuda propia de esa comunidad para ese tipo de obra.
# Cuando esas ayudas se archivan (180 días después de cerrar), la página no debe desaparecer: Google ya la conoce.
# El registro de fechas del sitemap (web/data/sitemap-fechas.json) guarda todas las direcciones publicadas.

RE_COMBO = re.compile(r"^/subvenciones/([a-z0-9-]+)/([a-z0-9-]+)/$")


def combos_publicados(registro):
    """{slug de comunidad: {slug de tipo}} de las páginas de comunidad y tipo que ya se publicaron alguna vez."""
    comunidades = {slug(c) for c in CCAA}
    tipos = {s for _, s, _ in TIPOS.values()}
    hechos = {}
    for r in registro:
        m = RE_COMBO.match(r)
        if m and m.group(1) in comunidades and m.group(2) in tipos:
            hechos.setdefault(m.group(1), set()).add(m.group(2))
    return hechos


def archivadas():
    """Ayudas archivadas por aprobar.py (cerraron hace más de 180 días). Ya no tienen ficha propia."""
    try:
        return json.loads((RAIZ / "revision" / "archivo.json").read_text(encoding="utf-8")).get("ayudas", [])
    except (OSError, ValueError):
        return []


def tarjeta_archivada(a):
    cierre = f"Finalizada: el plazo cerró el {fecha(a['cierra'])}" if a.get("cierra") else "Finalizada"
    titulo = f'<a href="{a["_ruta"]}"><h3>{e(a["title"])}</h3></a>' if a.get("_ruta") else f"<h3>{e(a['title'])}</h3>"
    return f"""<li class="ayuda">
  {titulo}
  <p class="org">{e(a['org'])} · {e(ambito(a))}</p>
  <p><b>{e(a['imp'])}</b> · <span class="estado cerrada">{e(cierre)}</span></p>
</li>"""


def bloque_finalizadas(c, cerradas, viejas):
    """Bloque independiente, al final, con las convocatorias ya terminadas (cerradas y archivadas). c=None: toda España."""
    if not cerradas and not viejas:
        return ""
    return ((f"<h2>Convocatorias finalizadas en {e(c)}</h2>" if c else "<h2>Convocatorias finalizadas</h2>")
            + "<p>Ya no admiten solicitudes. Las dejamos solo como referencia.</p>"
            '<ul class="ayudas">'
            + "".join(tarjeta(a) for a in sorted(cerradas, key=lambda a: a.get("cierra") or "", reverse=True))
            + "".join(tarjeta_archivada(a) for a in sorted(viejas, key=lambda a: a.get("cierra") or "", reverse=True))
            + "</ul>")


def bloques_sin_propias(c, cs, t, sub, propias_t, viejas, g):
    """Contenido de una página de comunidad y tipo cuando la comunidad no tiene convocatorias propias abiertas."""
    nombre, ts, frase = TIPOS[t]
    estatales = [a for a in sub if a["ccaa"] != c]
    html_ = (f'<div class="aviso"><p><b>Ahora mismo no hemos localizado convocatorias propias abiertas en {e(c)} para este tipo de obra.</b> '
             "Hablamos de las ayudas de la comunidad, las diputaciones y los ayuntamientos. Revisamos los boletines oficiales "
             "cada día: si se publica una nueva, aparecerá en esta página.</p></div>")
    if g:
        html_ += (f'<p><b>Quién gestiona las ayudas autonómicas en {e(c)}:</b> {e(g["gestor"])}. '
                  f'Más información: <a href="{e(g["web"][1])}" rel="noopener">{e(g["web"][0])}</a>.</p>')
    html_ += (f"<h2>Ayudas de toda España para {e(frase)}</h2>"
              + lista(estatales, "Ahora mismo tampoco hay ayudas estatales publicadas para este tipo de obra."))
    html_ += bloque_finalizadas(c, propias_t, viejas)
    html_ += (f'<p>Consulta también <a href="/subvenciones/{cs}/">todas las ayudas en {e(c)}</a> y '
              f'<a href="/subvenciones/{ts}/">las ayudas para {e(frase)} en toda España</a>.</p>')
    return html_


def enlaces_tipos(base):
    return "<h2>Por tipo de obra</h2><ul class=\"enlaces\">" + "".join(
        f'<li><a href="{base}{s}/">{e(n)}</a></li>' for n, s, _ in TIPOS.values()) + "</ul>"


def pagina_preguntas(faq):
    cats, preguntas = faq["categorias"], faq["preguntas"]
    secciones, entidades = [], []
    for k, nombre in cats.items():
        items = []
        for i, p in enumerate(preguntas):
            if p["cat"] != k:
                continue
            resp = re.sub(r"<p>Ahora mismo estás viendo.*?</p>", "", p["a"])
            items.append(f'<div class="pregunta" id="p{i}"><h3>{e(p["q"])}</h3>{resp}'
                         f'<p class="nota"><a href="/?pregunta={i}">Pregúntalo en la app</a></p></div>')
            entidades.append({"@type": "Question", "name": p["q"],
                              "acceptedAnswer": {"@type": "Answer", "text": texto_plano(resp)}})
        if items:
            secciones.append(f'<section id="{slug(nombre)}"><h2>{e(nombre)}</h2>{"".join(items)}</section>')
    indice = "<ul class=\"enlaces\">" + "".join(f'<li><a href="#{slug(n)}">{e(n)}</a></li>' for n in cats.values()) + "</ul>"
    cuerpo = f"""<h1>Preguntas frecuentes sobre ayudas para reformar o construir tu casa</h1>
<p class="lead">{len(preguntas)} respuestas en lenguaje sencillo sobre subvenciones, deducciones del IRPF, licencias, comunidades de vecinos y casas de campo.</p>
{indice}
{''.join(secciones)}"""
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": entidades}
    return pagina("/preguntas/", "Preguntas frecuentes sobre ayudas y subvenciones para tu casa | Obrayuda",
                  "Respuestas sencillas sobre subvenciones para reformar la casa, deducciones del IRPF, licencias de obra, "
                  "declaración responsable, comunidades de vecinos y casas de campo.",
                  cuerpo, [("Inicio", "/"), ("Preguntas frecuentes", "/preguntas/")], ld)


def pagina_que_es(ayudas, faq):
    cuerpo = f"""<h1>¿Qué es Obrayuda?</h1>
<p class="lead"><b>Obrayuda</b> es un buscador gratuito y sin registro de <b>ayudas y subvenciones públicas para reformar, rehabilitar o construir vivienda en España</b>.</p>
<h2>Qué hace</h2>
<ul>
<li>Reúne las ayudas del Estado, de las comunidades autónomas, de las diputaciones y de los ayuntamientos para obras en viviendas y edificios: aislamiento, ventanas, placas solares, aerotermia, ascensores y accesibilidad, rehabilitación y construcción.</li>
<li>Explica en lenguaje sencillo quién puede pedir cada ayuda, cuánto da, hasta cuándo y qué documentos hacen falta, con enlace a la convocatoria oficial.</li>
<li>Filtra por comunidad, provincia, municipio y tamaño del pueblo, por tipo de obra y por edad.</li>
<li>Calcula la deducción del IRPF por obras de mejora de la eficiencia energética (20 %, 40 % y 60 %).</li>
<li>Indica si una obra suele necesitar licencia o basta con declaración responsable.</li>
<li>Avisa de los plazos y permite añadirlos al calendario.</li>
<li>Responde {len(faq['preguntas'])} preguntas frecuentes sobre subvenciones, impuestos, licencias, comunidades de vecinos y casas de campo.</li>
</ul>
<h2>Qué no es</h2>
<ul>
<li><b>No es una empresa de reformas</b> ni un <b>directorio de profesionales</b>: no pone en contacto con empresas ni pide presupuestos.</li>
<li><b>No es un organismo oficial</b> ni está vinculada a ninguna administración.</li>
<li><b>No presenta solicitudes</b> en nombre de nadie: lleva a la sede oficial para que cada persona la presente.</li>
</ul>
<h2>De dónde salen los datos</h2>
<p>Cada día se revisan el Boletín Oficial del Estado (BOE) y la Base de Datos Nacional de Subvenciones (BDNS), donde las administraciones publican sus convocatorias. Cada ayuda se comprueba antes de publicarla y enlaza a su fuente oficial. Ahora mismo hay {len(ayudas)} ayudas publicadas.</p>
<h2>Cómo se usa</h2>
<p>Es gratis, sin registro, sin anuncios y sin recoger datos personales: todo se guarda en el propio dispositivo. Funciona en el navegador y se puede instalar como app en el móvil.</p>
<p><a class="btn grande" href="/">Abrir Obrayuda</a> <a class="btn alt" href="/subvenciones/">Ver todas las ayudas</a></p>
<h2>Quién está detrás</h2>
<p>Obrayuda es un proyecto personal de Luis Eduardo Masdeu Cano. Contacto: <a href="mailto:contacto@obrayuda.es">contacto@obrayuda.es</a>.</p>"""
    ld = {"@context": "https://schema.org", "@type": "AboutPage", "name": "Qué es Obrayuda", "url": f"{DOMINIO}/que-es-obrayuda/",
          "about": {"@type": "WebApplication", "name": "Obrayuda", "url": f"{DOMINIO}/", "applicationCategory": "FinanceApplication",
                    "isAccessibleForFree": True, "description": "Buscador gratuito de ayudas y subvenciones públicas para reformar, rehabilitar o construir vivienda en España. No es una empresa de reformas ni un directorio de profesionales."}}
    return pagina("/que-es-obrayuda/", "¿Qué es Obrayuda? Buscador gratuito de ayudas y subvenciones para tu casa",
                  "Obrayuda es un buscador gratuito y sin registro de ayudas y subvenciones públicas para reformar, rehabilitar o "
                  "construir vivienda en España. No es una empresa de reformas ni un directorio de profesionales.",
                  cuerpo, [("Inicio", "/"), ("Qué es Obrayuda", "/que-es-obrayuda/")], ld)


ESTADO_PROG = {"vigente": ("abierta", "Vigente"), "cerrado": ("cerrada", "Convocatoria cerrada"), "finalizado": ("cerrada", "Programa finalizado")}


def fecha_larga(iso):
    d = dt.date.fromisoformat(iso)
    return f"{d.day} de {MESES[d.month - 1]} de {d.year}"


def estado_programa(p, ayudas):
    """El estado escrito a mano en programas.json, salvo que haya publicada una convocatoria del programa
    (ayuda con «programa» = slug, que pone la IA): entonces manda lo que diga esa convocatoria."""
    suyas = [a for a in ayudas if a.get("programa") == p["slug"]]
    abiertas = [a for a in suyas if estado(a)[0] != "cerrada"]
    if abiertas:
        a = sorted(abiertas, key=lambda x: x.get("abre") or "")[-1]
        _, txt = estado(a)
        return ("abierta" if estado(a)[0] == "abierta" else "proxima", "Convocatoria abierta" if estado(a)[0] == "abierta" else "Abre pronto",
                f"Hay una convocatoria publicada: «{a['title']}». {txt}. {a['imp']}.", a, max(a.get("revisada") or "", p["revisado"]))
    if suyas:
        a = sorted(suyas, key=lambda x: x.get("cierra") or "")[-1]
        return ("cerrada", "Convocatoria cerrada", f"La última convocatoria («{a['title']}») cerró el {fecha(a['cierra'])}. "
                "Te avisaremos cuando salga la siguiente.", a, max(a.get("revisada") or "", p["revisado"]))
    clase, etiqueta = ESTADO_PROG[p["estado"]]
    return clase, etiqueta, p["estado_texto"], None, p["revisado"]


def pagina_programa(p, por_id, ayudas=()):
    clase, etiqueta, estado_texto, conv, revisado = estado_programa(p, ayudas)
    tipos = [TIPOS[t] for t in p["tipo"] if t in TIPOS]
    rel = [por_id[i] for i in p.get("relacionadas", []) if i in por_id and por_id[i] is not conv]
    quien = "".join(f"<li>{e(x)}</li>" for x in p["quien"])
    fuentes = "".join(f'<li><a href="{e(u)}" rel="noopener">{e(n)}</a></li>' for n, u in p["fuentes"])
    otras = "".join(f'<li><a href="{a["_ruta"]}">{e(a["title"])}</a>: {e(a["imp"])}</li>' for a in rel)
    por_tipo = " · ".join(f'<a href="/subvenciones/{s}/">{e(n)}</a>' for n, s, _ in tipos)
    cuerpo = f"""<h1>{e(p["titulo"])}</h1>
<p><span class="estado {clase}">{etiqueta}</span> <span class="muted">Revisado el {fecha_larga(revisado)}</span></p>
<p class="lead">{e(p["que"])}</p>
<h2>¿Se puede pedir ahora?</h2>
<p>{e(estado_texto)}</p>
{f'<p><a class="btn grande" href="{conv["_ruta"]}">Ver la convocatoria: importe, plazo y cómo pedirla</a></p>' if conv and conv.get("_ruta") else '<p><a class="btn grande" href="/">Avísame cuando salga una ayuda en mi zona</a></p>'}
<h2>Quién puede pedirla</h2><ul>{quien}</ul>
<h2>Quién la da y cómo funciona</h2>
<p><b>{e(p["organismo"])}</b>. Ámbito: {e(p["ambito"])}.</p>
<p>{e(p["como"])}</p>
{f'<h2>Ayudas parecidas que puedes pedir</h2><ul>{otras}</ul>' if otras else ''}
<p>Más ayudas para: {por_tipo}.</p>
<h2>Fuentes oficiales</h2><ul>{fuentes}</ul>
<p class="muted">Obrayuda no es una web oficial: resume la información de estas fuentes. Lo que vale es lo que publica el boletín oficial.</p>"""
    ruta = f"/programas/{p['slug']}/"
    ld = {"@context": "https://schema.org", "@type": "Article", "headline": p["titulo"], "url": f"{DOMINIO}{ruta}",
          "dateModified": revisado, "about": p["nombre"], "inLanguage": "es",
          "publisher": {"@type": "Organization", "name": "Obrayuda", "url": f"{DOMINIO}/"}}
    return pagina(ruta, f"{p['titulo']} · Obrayuda", f"{p['nombre']}: {estado_texto[:120]}",
                  cuerpo, [("Inicio", "/"), ("Programas", "/programas/"), (p["nombre"], ruta)], ld)


def paginas_programas(ayudas):
    ruta_datos = WEB / "data" / "programas.json"
    if not ruta_datos.exists():
        return []
    progs = json.loads(ruta_datos.read_text(encoding="utf-8"))["programas"]
    por_id = {a["id"]: a for a in ayudas}
    rutas = [pagina_programa(p, por_id, ayudas) for p in progs]
    filas = "".join(f'<li><a href="/programas/{p["slug"]}/"><b>{e(p["nombre"])}</b></a> · {e(p["ambito"])} · '
                    f'<span class="estado {estado_programa(p, ayudas)[0]}">{estado_programa(p, ayudas)[1]}</span></li>' for p in progs)
    cuerpo = f"""<h1>Programas de ayudas para la vivienda</h1>
<p class="lead">Los programas de ayudas más conocidos para reformar, rehabilitar o mejorar la eficiencia de tu casa: qué son, a quién van dirigidos y si se pueden pedir ahora.</p>
<ul>{filas}</ul>
<p><a class="btn grande" href="/">Ver las ayudas abiertas en mi zona</a></p>"""
    rutas.append(pagina("/programas/", "Programas de ayudas para la vivienda: Renhata, PREE, Next Generation… · Obrayuda",
                        "Qué son los programas de ayudas para reformar la vivienda más conocidos y si se pueden pedir ahora.",
                        cuerpo, [("Inicio", "/"), ("Programas", "/programas/")]))
    return rutas


def paginas_legales():
    """Copia fija de los textos legales de la app (los de LEGAL en index.html), legible sin JavaScript.
    Google Play pide una URL de política de privacidad que se pueda leer directamente."""
    html = (WEB / "index.html").read_text(encoding="utf-8")
    rutas = []
    for clave, ruta, nombre in (("privacidad", "/privacidad/", "Política de privacidad"),
                                ("aviso", "/aviso-legal/", "Aviso legal"), ("cookies", "/cookies/", "Política de cookies")):
        m = re.search(r"\n " + clave + r":`(.*?)`", html, re.S)
        if not m:
            continue
        cuerpo = m.group(1).replace("<h2>", "<h1>", 1).replace("</h2>", "</h1>", 1)
        rutas.append(pagina(ruta, f"{nombre} · Obrayuda", f"{nombre} de Obrayuda.",
                            f"<article>{cuerpo}</article>", [("Inicio", "/"), (nombre, ruta)]))
    return rutas


def llms_txt(ayudas, faq, rutas_tipo, rutas_ccaa):
    abiertas = [a for a in ayudas if estado(a)[0] != "cerrada"]
    lineas = ["# Obrayuda", "",
              "> Buscador gratuito y sin registro de ayudas y subvenciones para reformar, rehabilitar o construir vivienda en España "
              "(estatales, autonómicas, provinciales y municipales), con calculadora de la deducción del IRPF por obras de eficiencia "
              "energética y respuestas sobre licencias de obra, comunidades de vecinos y casas de campo. "
              "Las convocatorias se revisan cada día a partir del BOE y la Base de Datos Nacional de Subvenciones.", "",
              AVISO, "",
              "## Páginas principales", "",
              f"- [Qué es Obrayuda]({DOMINIO}/que-es-obrayuda/): qué hace y qué no hace (no es una empresa de reformas ni un directorio de profesionales)",
              f"- [App de Obrayuda]({DOMINIO}/): buscador, asistente de solicitud, calculadora del IRPF y avisos de plazos",
              f"- [Todas las ayudas]({DOMINIO}/subvenciones/): listado con importes y plazos",
              f"- [Preguntas frecuentes]({DOMINIO}/preguntas/): {len(faq['preguntas'])} respuestas sobre subvenciones, IRPF, licencias y comunidades",
              f"- [Programas de ayudas]({DOMINIO}/programas/): Plan Renhata, Plan Rehabilita Madrid, ayudas FEDER de Castilla-La Mancha, PREE 5000, Next Generation, Plan Estatal de Vivienda y deducción del IRPF, con su estado actual", "",
              "## Ayudas por tipo de obra", ""]
    lineas += [f"- [{n}]({DOMINIO}{r})" for n, r in rutas_tipo]
    if rutas_ccaa:
        lineas += ["", "## Ayudas por comunidad autónoma", ""]
        lineas += [f"- [{n}]({DOMINIO}{r})" for n, r in rutas_ccaa]
    lineas += ["", f"## Ayudas abiertas o próximas ({len(abiertas)})", ""]
    lineas += [f"- [{a['title']}]({DOMINIO}{a['_ruta']}): {a['imp']}. {estado(a)[1]}. {ambito(a)}." for a in abiertas]
    SALIDA[WEB / "llms.txt"] = "\n".join(lineas) + "\n"


# ---------- registro histórico del sitemap (web/data/sitemap-fechas.json) ----------
# Es el patrimonio SEO de la web: todas las direcciones que se han publicado y la fecha en que cambió cada una.
# Si algo no cuadra, la generación se detiene ANTES de escribir nada y la publicación no sigue.
# Una dirección registrada solo puede desaparecer de dos formas explícitas:
#   1. Apuntándola en revision/sitemap-retiradas.json, con motivo y fecha.
#   2. La ficha de una ayuda retirada desde el panel /revisar/ (botón «Retirar», que pide confirmación):
#      la ayuda ya no está en ayudas.json ni en el archivo y su identificador está en revision/descartadas.json.

REGISTRO = WEB / "data" / "sitemap-fechas.json"
RETIRADAS = RAIZ / "revision" / "sitemap-retiradas.json"
RE_RUTA = re.compile(r"^/(?:[a-z0-9-]+/)*$")
RE_HUELLA = re.compile(r"^[0-9a-f]{16}$")


class RegistroError(Exception):
    pass


def comprobar_estructura(reg, origen):
    if not isinstance(reg, dict) or not reg:
        raise RegistroError(f"{origen}: está vacío o no es una lista de direcciones.")
    for r, v in reg.items():
        if not RE_RUTA.match(r):
            raise RegistroError(f"{origen}: dirección mal escrita: {r!r}")
        if not isinstance(v, dict) or not RE_HUELLA.match(str(v.get("h", ""))):
            raise RegistroError(f"{origen}: huella incorrecta en {r}")
        try:
            f = dt.date.fromisoformat(str(v.get("f", "")))
        except ValueError:
            raise RegistroError(f"{origen}: fecha incorrecta en {r}: {v.get('f')!r}")
        if f > HOY:
            raise RegistroError(f"{origen}: fecha futura en {r}: {f}")
        if "id" in v and not isinstance(v["id"], str):
            raise RegistroError(f"{origen}: identificador incorrecto en {r}")
        if "antes" in v and not (isinstance(v["antes"], list) and all(isinstance(x, str) for x in v["antes"]) and v.get("id")):
            raise RegistroError(f"{origen}: convocatorias anteriores incorrectas en {r}")
        if "r" in v and (v.get("id") or not RE_RUTA.match(str(v["r"])) or v["r"] not in reg or reg[v["r"]].get("r")):
            raise RegistroError(f"{origen}: redirección incorrecta en {r}")
    vistos = {}
    for r, v in reg.items():
        for x in ([v["id"]] if v.get("id") else []) + v.get("antes", []):
            if x in vistos:
                raise RegistroError(f"{origen}: la ayuda {x} aparece en dos direcciones ({vistos[x]} y {r}).")
            vistos[x] = r


def cargar_registro():
    """Lee y comprueba el registro. Se detiene si falta, no se puede leer, tiene mala estructura
    o alguien lo ha cambiado fuera del generador desde la última versión guardada en git."""
    if not REGISTRO.exists():
        raise RegistroError(f"No existe {REGISTRO.relative_to(RAIZ)}. Sin él se perderían las direcciones históricas.")
    try:
        reg = json.loads(REGISTRO.read_text(encoding="utf-8"))
    except (OSError, ValueError) as err:
        raise RegistroError(f"No se puede leer {REGISTRO.relative_to(RAIZ)}: {err}")
    comprobar_estructura(reg, "Registro")
    comprobar_historial()
    # Comparación con la última versión guardada en git (si se ejecuta dentro del repositorio):
    # no puede faltar ninguna dirección y una fecha solo puede haber cambiado hoy, por una generación de hoy.
    try:
        guardado = subprocess.run(["git", "-C", str(RAIZ), "show", "HEAD:web/data/sitemap-fechas.json"],
                                  capture_output=True, text=True, timeout=30)
    except (OSError, subprocess.SubprocessError):
        guardado = None
    if guardado is not None and guardado.returncode == 0:
        try:
            ref = json.loads(guardado.stdout)
        except ValueError:
            ref = None
        if isinstance(ref, dict):
            faltan = sorted(set(ref) - set(reg))
            if faltan:
                raise RegistroError("Faltan en el registro direcciones que sí están en la versión guardada en git: " + ", ".join(faltan))
            for r, v in ref.items():
                w = reg[r]
                if (w.get("h"), w.get("f")) != (v.get("h"), v.get("f")) and w.get("f") != HOY.isoformat():
                    raise RegistroError(f"La fecha o la huella de {r} se ha cambiado fuera del generador "
                                        f"({v.get('f')} → {w.get('f')}).")
    return reg


def retiradas_autorizadas():
    """Direcciones apuntadas a mano en sitemap-retiradas.json (cada una con motivo y fecha)."""
    if not RETIRADAS.exists():
        return set()
    try:
        lista_ = json.loads(RETIRADAS.read_text(encoding="utf-8")).get("retiradas", [])
    except (OSError, ValueError, AttributeError) as err:
        raise RegistroError(f"No se puede leer {RETIRADAS.relative_to(RAIZ)}: {err}")
    rutas = set()
    for x in lista_:
        if not (isinstance(x, dict) and RE_RUTA.match(str(x.get("ruta", ""))) and str(x.get("motivo", "")).strip()
                and re.match(r"^\d{4}-\d{2}-\d{2}$", str(x.get("fecha", "")))):
            raise RegistroError(f"{RETIRADAS.relative_to(RAIZ)}: cada retirada necesita ruta, motivo y fecha: {x!r}")
        rutas.add(x["ruta"])
    return rutas


def _git(*args):
    try:
        return subprocess.run(["git", "-C", str(RAIZ), *args], capture_output=True, text=True, timeout=60)
    except (OSError, subprocess.SubprocessError):
        return None


def comprobar_historial():
    """Segunda barrera: revisa todas las versiones del registro guardadas en git (hasta 1000), de la más antigua a la más
    nueva. Cada paso tiene que parecerse a lo que hace una generación legítima:
      - una dirección no desaparece salvo retirada explícita;
      - una fecha no retrocede ni es posterior al día del commit;
      - una fecha solo cambia si cambia la huella, y entonces al día de esa generación (entre el commit anterior y este);
      - una huella que cambia sin cambiar la fecha solo vale si la fecha ya era la de esa generación (mismo día).
    En GitHub (publicación) el historial completo es obligatorio; en local, si no hay historial, solo se avisa."""
    en_github = os.environ.get("GITHUB_ACTIONS") == "true"
    camino = "web/data/sitemap-fechas.json"
    log = _git("log", "-n", "1000", "--format=%H %cI", "--", camino)
    if log is None or log.returncode != 0:
        if en_github:
            raise RegistroError("No se puede leer el historial de git del registro.")
        print("Aviso: sin historial de git; no se revisa el historial del registro.")
        return
    poco = _git("rev-parse", "--is-shallow-repository")
    if en_github and poco is not None and poco.stdout.strip() == "true":
        raise RegistroError("El historial de git está recortado: la publicación necesita «fetch-depth: 0» para revisar el registro.")
    versiones = []
    filas = [x.split(" ", 1) for x in log.stdout.strip().splitlines() if x.strip()]
    for commit, cuando in reversed(filas):
        dia = dt.datetime.fromisoformat(cuando).astimezone(dt.timezone.utc).date()
        texto = _git("show", f"{commit}:{camino}")
        if texto is None or texto.returncode != 0:
            continue  # el commit borró el archivo; la siguiente versión lo trae de nuevo
        try:
            versiones.append((commit[:7], dia, json.loads(texto.stdout)))
        except ValueError:
            raise RegistroError(f"La versión del registro guardada en el commit {commit[:7]} no se puede leer.")
    if len(versiones) < 2:
        return
    retiradas = retiradas_autorizadas()
    try:
        descartadas = set(json.loads((RAIZ / "revision" / "descartadas.json").read_text(encoding="utf-8")).get("ids", []))
    except (OSError, ValueError, AttributeError):
        descartadas = set()
    margen = dt.timedelta(days=1)  # generaciones hechas cerca de medianoche en otra zona horaria
    for (_, dia_p, prev), (c, dia, cur) in zip(versiones, versiones[1:]):
        for r, pv in prev.items():
            if r not in cur and r not in retiradas and pv.get("id") not in descartadas:
                raise RegistroError(f"Historial: {r} desapareció del registro en el commit {c} sin retirada explícita.")
        for r, v in cur.items():
            try:
                f = dt.date.fromisoformat(v["f"])
            except (KeyError, TypeError, ValueError):
                raise RegistroError(f"Historial: fecha incorrecta de {r} en el commit {c}.")
            if f > dia + margen:
                raise RegistroError(f"Historial: {r} tiene una fecha futura ({f}) en el commit {c} del {dia}.")
            pv = prev.get(r)
            if pv is None:
                if f < dia_p - margen:
                    raise RegistroError(f"Historial: {r} entró en el commit {c} con una fecha antigua ({f}).")
                continue
            fp = dt.date.fromisoformat(pv["f"])
            if f < fp:
                raise RegistroError(f"Historial: la fecha de {r} retrocedió en el commit {c} ({fp} → {f}).")
            if f != fp and v.get("h") == pv.get("h"):
                raise RegistroError(f"Historial: la fecha de {r} cambió en el commit {c} sin cambiar su contenido ({fp} → {f}).")
            if f != fp and f < dia_p - margen:
                raise RegistroError(f"Historial: la fecha de {r} cambió en el commit {c} a un día anterior a la versión previa ({f}).")
            if f == fp and v.get("h") != pv.get("h") and f < dia_p - margen:
                raise RegistroError(f"Historial: la huella de {r} cambió en el commit {c} sin actualizar su fecha ({f}).")


CONTINUACIONES = RAIZ / "revision" / "convocatorias-relacionadas.json"


def leer_continuaciones():
    """{nueva: anterior} apuntadas a mano: una convocatoria nueva que es la misma línea de ayuda que una anterior."""
    if not CONTINUACIONES.exists():
        return {}
    try:
        lista_ = json.loads(CONTINUACIONES.read_text(encoding="utf-8")).get("continuaciones", [])
    except (OSError, ValueError, AttributeError) as err:
        raise RegistroError(f"No se puede leer {CONTINUACIONES.relative_to(RAIZ)}: {err}")
    anterior_de, siguiente_de = {}, {}
    for x in lista_:
        if not (isinstance(x, dict) and all(isinstance(x.get(k), str) and x[k].strip() for k in ("nueva", "anterior", "motivo"))
                and re.match(r"^\d{4}-\d{2}-\d{2}$", str(x.get("fecha", ""))) and x["nueva"] != x["anterior"]):
            raise RegistroError(f"{CONTINUACIONES.relative_to(RAIZ)}: cada continuación necesita nueva, anterior, motivo y fecha: {x!r}")
        if x["nueva"] in anterior_de or x["anterior"] in siguiente_de:
            raise RegistroError(f"{CONTINUACIONES.relative_to(RAIZ)}: una convocatoria solo puede tener una anterior y una siguiente: {x!r}")
        anterior_de[x["nueva"]] = x["anterior"]
        siguiente_de[x["anterior"]] = x["nueva"]
    for n in anterior_de:  # sin ciclos
        visto, i = {n}, n
        while i in anterior_de:
            i = anterior_de[i]
            if i in visto:
                raise RegistroError(f"{CONTINUACIONES.relative_to(RAIZ)}: hay un ciclo entre continuaciones ({n}).")
            visto.add(i)
    return anterior_de


def base_slug(a):
    return a.get("slug") or slug(a["title"])[:70].strip("-")


def norm_org(t):
    return re.sub(r"[^a-z0-9]+", " ", slug(t or "")).strip()


def asignar_rutas(ayudas, archivo, previo, anterior_de):
    """Decide la dirección de cada ficha. Reglas, por orden:
      1. Congelada: una ayuda (o su línea) que ya tiene dirección en el registro, ligada a su identificador, la conserva
         aunque cambie su título o cualquier otro dato.
      2. Registro antiguo sin identificadores (solo la primera vez): la dirección que daba el cálculo de antes.
      3. Nueva: a partir del título; si esa dirección ya existe en el registro (de otra ayuda, aunque esté archivada),
         se añade el identificador. Nunca se reutiliza una dirección ajena por parecido del título.
    Una línea de ayuda (convocatorias unidas a mano por identificador en convocatorias-relacionadas.json) tiene una sola
    ficha, en la dirección más antigua de la línea; las demás direcciones que tuvieran sus convocatorias llevan a ella.
    Devuelve (fichas vigentes, fichas archivadas, anteriores por ficha, datos del registro, redirecciones)."""
    vig = {a["id"]: a for a in ayudas}
    arch = {a["id"]: a for a in archivo if a.get("id") not in vig}
    todas = {**arch, **vig}
    anterior = {}
    for n, ant in anterior_de.items():
        if n in todas and ant in todas:
            anterior[n] = ant
        else:
            print(f"Continuación ignorada porque falta {n if n not in todas else ant}: {n} ← {ant}")
    superadas = set(anterior.values())

    def linea(i):  # de la más nueva a la más antigua
        c = [i]
        while c[-1] in anterior:
            c.append(anterior[c[-1]])
        return c

    ruta_de_id = {}
    for r, v in previo.items():
        if r.startswith("/ayudas/") and v.get("id"):
            for x in [v["id"]] + v.get("antes", []):
                ruta_de_id[x] = r
    sin_id = {r for r, v in previo.items() if r.startswith("/ayudas/") and not v.get("id") and not v.get("r")}
    legado, usadas = {}, set()  # el cálculo de antes, en el mismo orden
    for a in ayudas:
        b = base_slug(a)
        s_ = b if b not in usadas else f"{b}-{slug(a['id'])}"
        usadas.add(s_)
        legado[a["id"]] = [f"/ayudas/{s_}/"]
    for a in arch.values():
        legado[a["id"]] = [f"/ayudas/{base_slug(a)}/", f"/ayudas/{base_slug(a)}-{slug(a['id'])}/"]

    cabezas = [a["id"] for a in ayudas if a["id"] not in superadas] + [i for i in arch if i not in superadas]
    ocupadas, asignada = {}, {}
    for h in cabezas:  # 1. congeladas
        r = next((ruta_de_id[x] for x in reversed(linea(h)) if x in ruta_de_id), None)
        if r:
            if r in ocupadas:
                raise RegistroError(f"Dos ayudas reclaman la misma dirección {r}: {ocupadas[r]} y {h}.")
            ocupadas[r], asignada[h] = h, r
    for h in cabezas:  # 2. registro antiguo
        if h in asignada:
            continue
        r = next((c for x in reversed(linea(h)) for c in legado.get(x, []) if c in sin_id and c not in ocupadas), None)
        if r:
            ocupadas[r], asignada[h] = h, r
    for h in cabezas:  # 3. nuevas (solo vigentes)
        if h in asignada or h not in vig:
            continue
        b = base_slug(vig[h])
        r = next((c for c in (f"/ayudas/{b}/", f"/ayudas/{b}-{slug(h)}/") if c not in ocupadas and c not in previo), None)
        if not r:
            raise RegistroError(f"No hay una dirección libre para la ayuda {h}.")
        ocupadas[r], asignada[h] = h, r
        dueno = previo.get(f"/ayudas/{b}/", {}).get("id")
        if r != f"/ayudas/{b}/" and dueno in todas and norm_org(todas[dueno].get("org")) == norm_org(vig[h].get("org")):
            print(f"POSIBLE CONTINUACIÓN (revísala; no se une sola): {h} se parece a {dueno}, del mismo organismo. "
                  f"Si es la misma línea de ayuda, apúntala en {CONTINUACIONES.relative_to(RAIZ)}.")
    for h in cabezas:
        if h not in asignada:
            print(f"Archivada sin dirección publicada en el registro (no se genera ficha): {h}")

    meta, redirecciones, anteriores = {}, {}, {}
    for h, r in asignada.items():
        miembros = linea(h)
        for x in miembros:
            todas[x]["_ruta"] = r
        meta[r] = {"id": h}
        if len(miembros) > 1:
            meta[r]["antes"] = miembros[1:]
            anteriores[h] = [todas[x] for x in miembros[1:]]
        for x in miembros:  # direcciones propias que tuvieran sus convocatorias: llevan a la de la línea
            propias = [ruta_de_id[x]] if x in ruta_de_id else [c for c in legado.get(x, []) if c in sin_id and c not in ocupadas]
            for c in propias:
                if c != r:
                    redirecciones[c] = r
    for r, v in previo.items():  # las redirecciones ya existentes se mantienen siempre
        if v.get("r"):
            redirecciones.setdefault(r, v["r"])
    for c in list(redirecciones):  # sin cadenas: cada una lleva directamente a una página
        destino, vistos = redirecciones[c], {c}
        while destino in redirecciones and destino not in vistos:
            vistos.add(destino)
            destino = redirecciones[destino]
        redirecciones[c] = destino
    fichas_vig = [a for a in ayudas if a["id"] in asignada]
    fichas_arch = [a for a in arch.values() if a["id"] in asignada]
    return fichas_vig, fichas_arch, anteriores, meta, redirecciones


def retiradas_desde_revisar(previo, ayudas, archivo):
    """Fichas de ayudas retiradas con el botón «Retirar» de /revisar/ (registro con su identificador)."""
    try:
        descartadas = set(json.loads((RAIZ / "revision" / "descartadas.json").read_text(encoding="utf-8")).get("ids", []))
    except (OSError, ValueError, AttributeError):
        descartadas = set()
    existen = {a.get("id") for a in ayudas} | {a.get("id") for a in archivo}
    return {r for r, v in previo.items()
            if r.startswith("/ayudas/") and v.get("id") in descartadas and v.get("id") not in existen}


def huella(r):
    """Huella del contenido de una página, sin la fecha del día ni el año (cambian solos y no son contenido nuevo)."""
    import hashlib
    destino = WEB / r.strip("/") / "index.html" if r.strip("/") else WEB / "index.html"
    texto = SALIDA.get(destino)
    if texto is None:
        try:
            texto = destino.read_text(encoding="utf-8")
        except OSError:
            texto = r
    texto = re.sub(r"\d{4}-\d{2}-\d{2}|\d{1,2} de [a-záéíóú]+ de \d{4}", "", texto)
    return hashlib.sha1(texto.encode()).hexdigest()[:16]


def sitemap(rutas, previo, meta, redirecciones, permitidas):
    """Calcula el registro nuevo y el sitemap y comprueba que no se pierde nada. No escribe: lo deja en SALIDA.
    Cada página lleva la fecha en que cambió de verdad su contenido (así Google vuelve antes a las que cambian)."""
    nuevo = {}
    for r in rutas:
        h = huella(r)
        antes = previo.get(r)
        nuevo[r] = {"h": h, "f": antes["f"] if antes and antes["h"] == h else HOY.isoformat()}
        nuevo[r].update(meta.get(r, {}))
    # Direcciones antiguas que ahora llevan a la de su línea de ayuda: se quedan en el registro para siempre
    # (con su huella y su fecha de cuando eran página), pero no van al sitemap.
    for r, destino in redirecciones.items():
        if r in nuevo:
            raise RegistroError(f"{r} no puede ser a la vez página y redirección.")
        antes = previo.get(r, {})
        nuevo[r] = {"h": antes.get("h") or huella(r), "f": antes.get("f") or HOY.isoformat(), "r": destino}
    # Ninguna dirección registrada puede desaparecer sin una retirada explícita.
    perdidas = sorted(set(previo) - set(nuevo) - permitidas)
    if perdidas:
        raise RegistroError("Estas direcciones ya publicadas desaparecerían del sitemap: " + ", ".join(perdidas)
                            + ". Si hay que retirarlas, apúntalas en revision/sitemap-retiradas.json con motivo y fecha.")
    # Ninguna fecha histórica puede cambiar si el contenido no ha cambiado, ni ir a otro día que no sea hoy.
    for r, v in previo.items():
        if r in nuevo:
            w = nuevo[r]
            if w["h"] == v["h"] and w["f"] != v["f"]:
                raise RegistroError(f"La fecha de {r} cambiaría sin que cambie su contenido ({v['f']} → {w['f']}).")
            if w["h"] != v["h"] and w["f"] != HOY.isoformat():
                raise RegistroError(f"La fecha de {r} sería {w['f']} y debería ser la de hoy.")
    comprobar_estructura(nuevo, "Registro nuevo")
    for r in sorted(set(previo) - set(nuevo)):
        print(f"Retirada autorizada del sitemap: {r}")
    SALIDA[REGISTRO] = json.dumps(nuevo, ensure_ascii=False, indent=0, sort_keys=True) + "\n"
    urls = "".join(f"  <url><loc>{DOMINIO}{r}</loc><lastmod>{nuevo[r]['f']}</lastmod></url>\n" for r in rutas)
    SALIDA[WEB / "sitemap.xml"] = (
        f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}</urlset>\n')


# ---------- escritura atómica ----------
# La versión anterior no se toca hasta que la nueva está entera en una carpeta temporal y comprobada.
# Después se sustituye pieza a pieza con renombrados (instantáneos en el mismo disco), apuntando cada paso
# en un diario. Si el proceso muere a mitad, la siguiente ejecución lo detecta y lo deja como estaba antes.

CARPETAS = ("ayudas", "subvenciones", "preguntas", "que-es-obrayuda", "que-es-reformayuda", "privacidad", "aviso-legal", "cookies", "programas")
TEMPORAL = RAIZ / ".generando"      # fuera de web/: nunca se publica aunque se quedara a medias
ANTERIOR = RAIZ / ".generando-anterior"
DIARIO = ANTERIOR / "diario.json"


def recuperar_interrupcion():
    """Si una ejecución anterior murió a mitad de la sustitución, deja la web exactamente como estaba antes."""
    if ANTERIOR.exists():
        try:
            hechos = json.loads(DIARIO.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            hechos = []
        for paso in reversed(hechos):
            rel, tenia = paso["rel"], paso["tenia_anterior"]
            viejo, actual = ANTERIOR / rel, WEB / rel
            if tenia and not viejo.exists():
                continue  # murió antes de apartar la versión anterior: sigue en su sitio
            if actual.is_dir():
                shutil.rmtree(actual)
            elif actual.exists():
                actual.unlink()
            if tenia:
                actual.parent.mkdir(parents=True, exist_ok=True)
                os.replace(viejo, actual)
        print("Recuperada una generación interrumpida: se ha restaurado la versión anterior.")
        shutil.rmtree(ANTERIOR)
    shutil.rmtree(TEMPORAL, ignore_errors=True)


def escribir_salida():
    """Solo se llama cuando todo ha pasado las comprobaciones."""
    # 1. Todo a la carpeta temporal.
    shutil.rmtree(TEMPORAL, ignore_errors=True)
    for destino, texto in SALIDA.items():
        tmp = TEMPORAL / destino.relative_to(WEB)
        tmp.parent.mkdir(parents=True, exist_ok=True)
        tmp.write_text(texto, encoding="utf-8")
    # 2. Comprobar que está entera: cada archivo existe y tiene exactamente lo que se generó.
    for destino, texto in SALIDA.items():
        if (TEMPORAL / destino.relative_to(WEB)).read_text(encoding="utf-8") != texto:
            raise RegistroError(f"La copia temporal de {destino.relative_to(WEB)} no coincide: no se sustituye nada.")
    # 3. Sustituir pieza a pieza. Las carpetas generadas, enteras; los archivos sueltos, uno a uno.
    #    El registro va el último: si algo fallara antes, el registro antiguo sigue mandando.
    sueltos = sorted({str(d.relative_to(WEB)) for d in SALIDA} - {str(d.relative_to(WEB)) for d in SALIDA
                      if d.relative_to(WEB).parts[0] in CARPETAS})
    registro = str(REGISTRO.relative_to(WEB))
    piezas = list(CARPETAS) + [r for r in sueltos if r != registro] + [registro]
    shutil.rmtree(ANTERIOR, ignore_errors=True)
    ANTERIOR.mkdir(parents=True)
    hechos = []
    try:
        for rel in piezas:
            actual, nueva, viejo = WEB / rel, TEMPORAL / rel, ANTERIOR / rel
            hechos.append({"rel": rel, "tenia_anterior": actual.exists()})
            DIARIO.write_text(json.dumps(hechos), encoding="utf-8")
            if actual.exists():
                viejo.parent.mkdir(parents=True, exist_ok=True)
                os.replace(actual, viejo)
            if nueva.exists():
                actual.parent.mkdir(parents=True, exist_ok=True)
                os.replace(nueva, actual)
    except BaseException:
        recuperar_interrupcion()
        raise
    shutil.rmtree(ANTERIOR, ignore_errors=True)
    shutil.rmtree(TEMPORAL, ignore_errors=True)


def main():
    try:
        generar()
    except RegistroError as err:
        print(f"ALTO: no se ha generado ni escrito nada. {err}", file=sys.stderr)
        sys.exit(1)


def generar():
    datos = json.loads((WEB / "data" / "ayudas.json").read_text(encoding="utf-8"))
    faq = json.loads((WEB / "data" / "preguntas.json").read_text(encoding="utf-8"))
    ayudas = datos["ayudas"]
    recuperar_interrupcion()
    previo = cargar_registro()

    # Direcciones de las fichas: congeladas por identificador (ver asignar_rutas).
    archivo = archivadas()
    publicadas = set(previo)
    fichas_vig, fichas_arch, anteriores, meta, redirecciones = asignar_rutas(ayudas, archivo, previo, leer_continuaciones())

    rutas = ["/"]
    rutas += [pagina_ayuda(a, ayudas, anteriores=anteriores.get(a["id"], ())) for a in fichas_vig]
    # Fichas de convocatorias archivadas: se conservan en su dirección, marcadas como finalizadas.
    rutas += [pagina_ayuda(a, ayudas, archivada=True, anteriores=anteriores.get(a["id"], ())) for a in fichas_arch]
    for origen, destino in redirecciones.items():
        pagina_redireccion(origen, destino)
    # convocatorias archivadas que tienen ficha propia (las unidas a una línea se ven en la ficha de la línea)
    archivo_con_ficha = fichas_arch

    rutas_tipo = []
    for t, (nombre, s, frase) in TIPOS.items():
        sel = [a for a in ayudas if t in a["tipo"]]
        h1 = f"Ayudas y subvenciones para {frase} ({HOY.year})"
        viejas = [a for a in archivo_con_ficha if t in a.get("tipo", [])]
        bloques = None
        if not any(estado(a)[0] != "cerrada" for a in sel):
            bloques = (f'<div class="aviso"><p><b>Ahora mismo no hemos localizado convocatorias abiertas para {e(frase)}.</b> '
                       "Revisamos los boletines oficiales cada día: si se publica una nueva, aparecerá en esta página.</p></div>"
                       + bloque_finalizadas(None, sel, viejas))
        elif viejas:
            bloques = lista(sel, "") + bloque_finalizadas(None, [], viejas)
        r = pagina_listado(f"/subvenciones/{s}/", h1,
                           f"Ayudas estatales, autonómicas y municipales para {frase}, con importes, plazos y requisitos. "
                           "Para ver solo las de tu zona, abre la app y pon tu comunidad y tu municipio.",
                           sel, [("Inicio", "/"), ("Ayudas", "/subvenciones/"), (nombre, f"/subvenciones/{s}/")],
                           # una página por tipo de obra que ya estuvo en el sitemap sigue indexable aunque hoy no tenga ayudas
                           indexar=bool(sel) or f"/subvenciones/{s}/" in publicadas, bloques=bloques)
        rutas.append(r)
        if sel:
            rutas_tipo.append((nombre, r))

    guias = json.loads((WEB / "data" / "comunidades.json").read_text(encoding="utf-8"))["comunidades"] \
        if (WEB / "data" / "comunidades.json").exists() else {}
    progs = json.loads((WEB / "data" / "programas.json").read_text(encoding="utf-8"))["programas"]
    rutas_ccaa = []
    publicados = combos_publicados(previo)
    for c in CCAA:
        cs = slug(c)
        # una ayuda local sin comunidad conocida no se cuela en las páginas de las demás comunidades
        sel = [a for a in ayudas if a["ccaa"] == c or (a["ccaa"] == "all" and not (a.get("muni") or a.get("prov")))]
        propias = [a for a in sel if a["ccaa"] == c]
        tipos_con_propias = [t for t in TIPOS if any(t in a["tipo"] for a in propias)]
        # también las que se publicaron alguna vez aunque hoy no tengan ayudas propias (no deben dar error 404)
        tipos_pagina = [t for t in TIPOS if t in tipos_con_propias or TIPOS[t][1] in publicados.get(cs, ())]
        enlaces = ""
        if tipos_pagina:
            enlaces = "<h2>Por tipo de obra en " + e(c) + "</h2><ul class=\"enlaces\">" + "".join(
                f'<li><a href="/subvenciones/{cs}/{TIPOS[t][1]}/">{e(TIPOS[t][0])}</a></li>' for t in tipos_pagina) + "</ul>"
        g = guias.get(c)
        if g:
            suyos = [p for p in progs if p.get("ccaa") == c]
            enlaces = (f'<h2>Cómo funcionan las ayudas para reformar en {e(c)}</h2>'
                       + "".join(f"<p>{e(t)}</p>" for t in g["texto"])
                       + f'<p><b>Quién las gestiona:</b> {e(g["gestor"])}. Más información: <a href="{e(g["web"][1])}" rel="noopener">{e(g["web"][0])}</a>.</p>'
                       + (('<h2>Programas en ' + e(c) + '</h2><ul class="enlaces">' + "".join(
                           f'<li><a href="/programas/{p["slug"]}/">{e(p["nombre"])}</a></li>' for p in suyos) + "</ul>") if suyos else "")
                       + f'<p class="muted">Información revisada el {fecha(g["revisado"])}. Lo que vale es lo publicado en el boletín oficial.</p>'
                       + enlaces)
        r = pagina_listado(f"/subvenciones/{cs}/", f"Ayudas y subvenciones para reformar tu casa en {c} ({HOY.year})",
                           f"Ayudas para reformar, rehabilitar o construir vivienda en {c}: las de toda España y las de la comunidad, "
                           "las diputaciones y los ayuntamientos. En la app puedes filtrar por tu municipio.",
                           sel, [("Inicio", "/"), ("Ayudas", "/subvenciones/"), (c, f"/subvenciones/{cs}/")], enlaces,
                           # una página de comunidad que ya estuvo en el sitemap sigue indexable aunque hoy no tenga ayudas propias
                           indexar=bool(propias) or bool(g) or f"/subvenciones/{cs}/" in publicadas)
        rutas.append(r)
        if propias:
            rutas_ccaa.append((c, r))
        for t in tipos_pagina:
            nombre, ts, frase = TIPOS[t]
            sub = [a for a in sel if t in a["tipo"]]
            propias_t = [a for a in propias if t in a["tipo"]]
            bloques = None
            viejas = [a for a in archivo_con_ficha if a.get("ccaa") == c and t in a.get("tipo", [])]
            if not any(estado(a)[0] != "cerrada" for a in propias_t):
                bloques = bloques_sin_propias(c, cs, t, sub, propias_t, viejas, g)
            elif viejas:
                # hay convocatorias abiertas: van primero, como siempre; las archivadas, en su bloque al final
                bloques = lista(sub, "") + bloque_finalizadas(c, [], viejas)
            rutas.append(pagina_listado(f"/subvenciones/{cs}/{ts}/", f"Subvenciones para {frase} en {c} ({HOY.year})",
                                        f"Ayudas para {frase} en {c}, con importes, plazos y requisitos.",
                                        sub, [("Inicio", "/"), ("Ayudas", "/subvenciones/"), (c, f"/subvenciones/{cs}/"),
                                              (nombre, f"/subvenciones/{cs}/{ts}/")], bloques=bloques))

    enlaces_ccaa = "<h2>Por comunidad autónoma</h2><ul class=\"enlaces\">" + "".join(
        f'<li><a href="/subvenciones/{slug(c)}/">{e(c)}</a></li>' for c in CCAA) + "</ul>"
    rutas.append(pagina_listado("/subvenciones/", f"Ayudas y subvenciones para reformar o construir tu casa ({HOY.year})",
                                "Todas las ayudas publicadas en Obrayuda: estatales, autonómicas, provinciales y municipales, "
                                "para particulares y comunidades de vecinos. Revisamos los boletines oficiales cada día.",
                                ayudas, [("Inicio", "/"), ("Ayudas", "/subvenciones/")],
                                enlaces_tipos("/subvenciones/") + enlaces_ccaa))
    rutas.append(pagina_preguntas(faq))
    rutas.append(pagina_que_es(ayudas, faq))
    rutas += paginas_programas(ayudas)
    # Dirección antigua de «Qué es»: lleva a la nueva (no va al sitemap).
    SALIDA[WEB / "que-es-reformayuda" / "index.html"] = ('<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex">'
        f'<link rel="canonical" href="{DOMINIO}/que-es-obrayuda/"><meta http-equiv="refresh" content="0; url=/que-es-obrayuda/">'
        '<a href="/que-es-obrayuda/">Qué es Obrayuda</a>')
    rutas += paginas_legales()

    llms_txt(ayudas, faq, rutas_tipo, rutas_ccaa)
    rutas = [r for r in rutas if r]
    permitidas = retiradas_autorizadas() | retiradas_desde_revisar(previo, ayudas, archivo)
    sitemap(rutas, previo, meta, redirecciones, permitidas)
    escribir_salida()
    print(f"Generadas las páginas: {len(rutas) - 1} en el sitemap ({len(ayudas)} de ayudas), llms.txt y sitemap.xml.")


if __name__ == "__main__":
    main()
