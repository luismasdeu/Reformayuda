#!/usr/bin/env python3
"""Escribe con IA nuevos guiones de reels y carruseles de consejos cuando quedan pocos.

Lo lanza .github/workflows/redes-generar.yml cada semana. Si quedan menos de MIN_REELS reels
o MIN_CARRUSELES carruseles sin publicar (y no hay ya propuestas esperando), pide a Claude
una tanda nueva y la deja en revision/redes-propuestas.json con estado «pendiente».
Se aprueban o descartan en obrayuda.es/revisar/; las aprobadas pasan a docs/redes/ con
`python scripts/redes/redes.py incorporar` (lo hace solo el workflow de redes).

Usa el mismo tope mensual de gasto que el resto de la IA (revision/gasto-ia.json).
"""
import datetime as dt
import json
import os
import re
import sys
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import redes  # noqa: E402

PALABRAS = json.loads((redes.RAIZ / "docs" / "redes" / "palabras-clave.json").read_text(encoding="utf-8"))["principales"]

PROPUESTAS = RAIZ / "revision" / "redes-propuestas.json"
GASTO = RAIZ / "revision" / "gasto-ia.json"
MODELO = os.environ.get("CLAUDE_MODEL") or "claude-sonnet-5-5"
PRECIO = {"claude-opus-5-5": (4, 20), "claude-sonnet-5-5": (2, 10), "claude-haiku-5-5": (0.10, 0.50)}
MIN_REELS, MIN_CARRUSELES = 10, 6
TANDA_REELS, TANDA_CARRUSELES = 14, 6

INSTRUCCIONES = """Eres el responsable de redes sociales de Obrayuda, una app gratuita (no oficial) que reúne las ayudas públicas españolas para reformar, rehabilitar, mejorar la eficiencia o la accesibilidad, o construir una vivienda o un edificio de viviendas. Revisa cada mañana el BOE y los boletines oficiales. Web: obrayuda.es. Canal de Telegram: t.me/obrayuda.

Escribes en español de España, cercano y claro, para personas de 30 a 65 años que van a hacer obra en casa o en su comunidad. Sin tecnicismos.

Reglas que no se pueden saltar:
- Solo datos verdaderos y generales que se puedan comprobar en fuentes oficiales (leyes, Agencia Tributaria, BOE, convocatorias). Si no estás seguro de una cifra, no la pongas. Nada de prometer dinero a todo el mundo: di «puede», «muchas», «según la convocatoria».
- Contenido ATEMPORAL: consejos, errores, trámites, mitos, tipos de obra. NO hagas piezas sobre una ayuda concreta con plazo (esas se publican solas en otro formato) y no pongas fechas de cierre: se pueden publicar semanas después.
- No te inventes cifras, normas ni plazos. No cites números de leyes o reales decretos. Las únicas cifras permitidas son las de la lista de datos fiables que te paso.
- Nada sobre comprar una casa ya construida, alquiler, recibos o ayudas sociales: Obrayuda es solo de obras.
- No repitas temas ni ganchos de la lista de ya publicados o preparados.
- Cuando una pieza acaba invitando a comentar una PALABRA en mayúsculas, usa SOLO una de esta lista (la que mejor encaje con el tema; varía, no pongas siempre AYUDA): @PALABRAS@.

Reels (vídeos verticales de 20-30 s con voz y texto grande):
- PARTE DE LO QUE PREOCUPA DE VERDAD A LA GENTE: te paso preguntas reales de Reddit, foros y YouTube. La mayoría de los reels (al menos 2 de cada 3) deben responder a una de esas dudas o miedos, con sus mismas palabras.
- El GANCHO es una pregunta potente que da ganas de ver el vídeo hasta el final: que la persona se reconozca y deje algo pendiente que solo se resuelve al final («¿Sabes cuál es el papel que hace que te denieguen la ayuda? Casi nadie lo pide a tiempo», «¿Cambias las ventanas y Hacienda no te devuelve nada? Te falta esto»). Nada de ganchos genéricos.
- El GUION, con palabras sencillas, como si se lo explicaras a un vecino: frases cortas, sin tecnicismos (si sale uno, explícalo en 3 palabras). Cada escena tiene que dar un motivo para seguir viendo la siguiente («y lo peor viene ahora», «pero hay un truco»), y la respuesta prometida en el gancho llega en la última escena de desarrollo.
- El FINAL («final»): en unos 2 de cada 3 reels, «pregunta»: una pregunta sencilla para que la gente comente su caso («¿Tú pediste alguna ayuda para tu obra? Cuéntamelo», «¿Qué obra tienes pendiente en casa?»), en «pregunta_final» y «voz_pregunta_final»; deja «cta» y «voz_cta» vacíos. En el resto, «palabra»: invitar a comentar la PALABRA con «cta» y «voz_cta». En «texto_publicacion» acaba con la misma pregunta o con la llamada a comentar la palabra.
- El gancho son DOS clips con letra enorme. «pregunta» (máximo 80 caracteres): la persona se reconoce en 1 segundo y sabe de qué va («¿Vas a cambiar las ventanas este año?», «¿Pensabas pedir una subvención para tu reforma… y ya has empezado la obra?»). «golpe» (máximo 55 caracteres): lo que se juega («Puede que ya hayas **perdido la ayuda**», «Hacienda te devuelve hasta **3.000 €**»). Sigue las fórmulas virales de abajo. Resalta 1-3 palabras con **dobles asteriscos**.
- 3 escenas de desarrollo, cada una con una idea. «texto» es lo que se ve (máximo 90 caracteres, con **resaltado**); «voz» es lo que se dice (natural, máximo 160 caracteres; escribe los números como se dicen si son porcentajes o cifras grandes).
- Escena final de llamada a la acción.
- «texto_publicacion»: el texto que acompaña al reel en Instagram: primera línea gancho con un emoji, 3 viñetas, una línea «Cada ayuda tiene sus bases: revisa siempre la convocatoria oficial.», la llamada a comentar, «🔎 Busca las ayudas de tu zona en obrayuda.es (enlace en el perfil)» y como máximo 5 hashtags en una línea.

Estilos de reel (reparte la tanda entre todos, y haz más de los que mejor funcionen según las métricas que te paso):
- "subtitulos": consejo directo. Gancho fuerte y 3 escenas.
- "noticia": algo que la gente debe saber ya (un plazo general, una norma, un error muy común). Banner de 2-3 palabras en "banner" (por ejemplo «⚠️ OJO», «🚨 IMPORTANTE»). Nunca inventes noticias ni fechas.
- "mito": 3 escenas, cada una una creencia falsa o verdadera sobre ayudas u obras; pon en "veredicto" MITO o VERDAD y explica por qué en la voz.
- "lista": «3 cosas que…», cuenta atrás: pon "n" = 3, 2, 1 en las escenas.
- "pov": el gancho es una situación con la que la gente se identifica («POV: te enteras de la ayuda el día después de que cierre»). Texto del gancho en primera persona y corto.
- "error": escenas alternas del error y de lo correcto; pon "marca" = "mal" o "bien".
En los campos que no apliquen al estilo, deja cadena vacía ("") o 0.

Memes de Obri (la mascota, una casita con casco): escenas dibujadas a pantalla completa, con texto arriba («meme_texto» o «texto», máximo 60 caracteres, estilo meme: «Cuando…», «Yo…», «Tu cara al…») y remate abajo («abajo», máximo 40 caracteres). Son muy buen gancho y hacen gracia. Escenas disponibles:
congelado (helado: te enteras tarde, la ayuda ya cerró, faltaba un papel), impacto (cara de asombro: una cifra, algo inesperado), fiesta (gafas de sol y confeti: te pagan, lo hiciste bien), brindis (en el sofá con una copa, chulito: el que sí se enteró), llora (llorando: perdiste la ayuda, cerró ayer), lupa (de noche leyendo: bases, letra pequeña), espera (telarañas y reloj: esperar el pago o la respuesta), papeleo (le llueven papeles: documentación), pantalla (web oficial con error: sede electrónica, Cl@ve), boletines (rodeado de BOE, BOJA…: enterarse de las ayudas).
Varía de un reel a otro: unos SIN memes, otros con 1 (como gancho, en «meme_gancho»: sustituye al golpe) y otros con 2 o 3 (gancho y alguna escena con «meme»). Nunca dos memes seguidos con la misma escena. Usa sobre todo situaciones reales: lo difícil que es enterarse de las ayudas, los papeles, las webs oficiales, los plazos, esperar el pago.

Carruseles (4-6 imágenes): portada con gancho, 2-4 diapositivas de lista (3 puntos cada una, máximo 90 caracteres) o de texto (máximo 300 caracteres), y llamada final. «texto_publicacion» como en los reels.
""".replace("@PALABRAS@", ", ".join(PALABRAS))

TEXTO = {"type": "string"}
MEME = {"type": "string", "enum": ["", "congelado", "impacto", "fiesta", "brindis", "llora", "lupa", "espera", "papeleo", "pantalla", "boletines"],
        "description": "escena de meme de Obri, o vacío si no hay meme"}
ESQUEMA = {
    "type": "object", "additionalProperties": False, "required": ["reels", "carruseles"],
    "properties": {
        "reels": {"type": "array", "items": {
            "type": "object", "additionalProperties": False,
            "required": ["nombre", "estilo", "banner", "emoji", "pregunta", "voz_pregunta", "golpe", "voz_golpe", "meme_gancho", "meme_texto", "meme_abajo", "escenas", "palabra", "final", "pregunta_final", "voz_pregunta_final", "cta", "voz_cta", "texto_publicacion"],
            "properties": {
                "nombre": {"type": "string", "description": "slug corto en minúsculas con guiones"},
                "emoji": TEXTO, "pregunta": TEXTO, "voz_pregunta": TEXTO, "golpe": TEXTO, "voz_golpe": TEXTO,
                "estilo": {"type": "string", "enum": ["subtitulos", "noticia", "mito", "lista", "pov", "error"]},
                "meme_gancho": MEME, "meme_texto": TEXTO, "meme_abajo": TEXTO,
                "banner": TEXTO,
                "escenas": {"type": "array", "items": {"type": "object", "additionalProperties": False,
                            "required": ["texto", "voz", "emoji", "veredicto", "marca", "n", "meme", "abajo"],
                            "properties": {"texto": TEXTO, "voz": TEXTO, "emoji": TEXTO, "veredicto": TEXTO, "marca": TEXTO, "n": {"type": "integer"}, "meme": MEME, "abajo": TEXTO}}},
                "palabra": {"type": "string", "enum": PALABRAS}, "final": {"type": "string", "enum": ["pregunta", "palabra"]},
                "pregunta_final": TEXTO, "voz_pregunta_final": TEXTO, "cta": TEXTO, "voz_cta": TEXTO, "texto_publicacion": TEXTO}}},
        "carruseles": {"type": "array", "items": {
            "type": "object", "additionalProperties": False,
            "required": ["nombre", "ceja", "titulo", "subtitulo", "diapositivas", "cta", "texto_publicacion"],
            "properties": {
                "nombre": TEXTO, "ceja": TEXTO, "titulo": TEXTO, "subtitulo": TEXTO,
                "diapositivas": {"type": "array", "items": {"type": "object", "additionalProperties": False,
                                 "required": ["tipo", "ceja", "titulo", "puntos", "texto"],
                                 "properties": {"tipo": {"type": "string", "enum": ["lista", "texto"]}, "ceja": TEXTO, "titulo": TEXTO,
                                                "puntos": {"type": "array", "items": TEXTO}, "texto": TEXTO}}},
                "cta": TEXTO, "texto_publicacion": TEXTO}}},
    },
}


def slug(t):
    t = unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")[:40] or "pieza"


def existentes():
    """Ganchos y títulos ya preparados o publicados, para no repetir."""
    out = []
    for f in sorted(redes.REELS.glob("*.json")):
        out.append("REEL: " + json.loads(f.read_text(encoding="utf-8"))["escenas"][0]["texto"].replace("**", ""))
    for f in sorted(redes.BANCO.glob("*.json")):
        out.append("CARRUSEL: " + json.loads(f.read_text(encoding="utf-8"))["slides"][0]["titulo"].replace("**", "").replace("\n", " "))
    return out


def pendientes_de_publicar():
    reg = redes.leer_registro()
    hechos_r = {p["nombre"] for p in redes.hechas(reg, "reel") if p.get("tipo") == "guion"}
    hechos_c = {p["nombre"] for p in redes.hechas(reg, "carrusel") if p.get("tipo") == "consejo"}
    reels = [f for f in redes.REELS.glob("*.json") if f.stem not in hechos_r]
    carr = [f for f in redes.BANCO.glob("*.json") if f.stem not in hechos_c]
    return len(reels), len(carr)


def a_guion(r):
    pregunta = {"tipo": "pregunta", "texto": r["pregunta"], "voz": r["voz_pregunta"]}
    if r.get("banner"):
        pregunta["banner"] = r["banner"]
    if r.get("meme_gancho"):  # el gancho es un meme de Obri: lleva también lo que se decía en el golpe
        esc = [{"tipo": "golpe", "meme": r["meme_gancho"], "texto": r.get("meme_texto") or r["golpe"], "abajo": r.get("meme_abajo", ""),
                "voz": f"{r['voz_pregunta']} {r['voz_golpe']}".strip()}]
    else:
        esc = [pregunta, {"tipo": "golpe", "texto": r["golpe"], "voz": r["voz_golpe"]}]
    for e in r["escenas"][:4]:
        if e.get("meme"):
            esc.append({"tipo": "golpe", "meme": e["meme"], "texto": e["texto"], "abajo": e.get("abajo", ""), "voz": e["voz"]})
            continue
        x = {"tipo": "punto", "emoji": e["emoji"], "texto": e["texto"], "voz": e["voz"]}
        for k in ("veredicto", "marca"):
            if e.get(k):
                x[k] = e[k]
        if e.get("n"):
            x["n"] = e["n"]
        esc.append(x)
    if r.get("final") == "pregunta" and r.get("pregunta_final"):
        esc.append({"tipo": "cta", "comentario": True, "texto": r["pregunta_final"], "voz": r.get("voz_pregunta_final") or r["pregunta_final"].replace("**", "")})
    else:
        esc.append({"tipo": "cta", "texto": r["cta"], "voz": r["voz_cta"], "palabra": r["palabra"].upper()})
    return {"voz": "es-ES-XimenaNeural", "estilo": r.get("estilo", "subtitulos"), "escenas": esc, "texto": r["texto_publicacion"]}


def metricas():
    """Visualizaciones, alcance, guardados y compartidos de cada publicación (Instagram), para aprender qué funciona."""
    token = os.environ.get("META_PAGE_TOKEN", "").strip()
    if not token:
        return []
    out = []
    for p in redes.leer_registro()["publicadas"]:
        if not p.get("instagram") or p["fecha"] < (dt.date.today() - dt.timedelta(days=60)).isoformat():
            continue
        try:
            datos = redes.graph("GET", f"{p['instagram']}/insights", token, metric="views,reach,saved,shares,comments,likes").get("data", [])
        except RuntimeError:
            continue
        m = {d["name"]: (d.get("values") or [{}])[0].get("value", d.get("total_value", {}).get("value", 0)) for d in datos}
        out.append({"fecha": p["fecha"], "formato": p.get("formato", "carrusel"), "nombre": p["nombre"], **m})
    return out


def resumen_metricas(ms):
    if not ms:
        return "Aún no hay métricas: reparte la tanda entre todos los estilos para probar."
    estilos = {}
    for f in list(redes.REELS.glob("*.json")) + list(redes.BANCO.glob("*.json")):
        d = json.loads(f.read_text(encoding="utf-8"))
        estilos[f.stem] = (d.get("estilo") or ("carrusel" if "slides" in d else "subtitulos"),
                           (d.get("escenas") or d.get("slides"))[0].get("texto") or d["slides"][0].get("titulo", ""))
    filas = []
    for m in sorted(ms, key=lambda x: -(x.get("shares", 0) * 3 + x.get("saved", 0) * 2 + x.get("views", 0) / 100)):
        est, gancho = estilos.get(m["nombre"], ("ayuda concreta", m["nombre"]))
        filas.append(f"{m['formato']} · estilo {est} · vistas {m.get('views', 0)} · guardados {m.get('saved', 0)} · "
                     f"compartidos {m.get('shares', 0)} · «{str(gancho).replace('**', '')[:90]}»")
    return "Métricas de lo publicado (de mejor a peor):\n" + "\n".join(filas[:25])


def a_carrusel(c):
    s = [{"tipo": "portada", "ceja": c["ceja"], "titulo": c["titulo"], "sub": c["subtitulo"]}]
    for d in c["diapositivas"][:4]:
        if d["tipo"] == "lista":
            s.append({"tipo": "lista", "ceja": d["ceja"], "titulo": d["titulo"], "marcas": "check", "puntos": d["puntos"][:4]})
        else:
            s.append({"tipo": "texto", "ceja": d["ceja"], "titulo": d["titulo"], "texto": d["texto"]})
    s.append({"tipo": "cta", "titulo": c["cta"], "sub": "Guárdalo para cuando vayas a hacer obra."})
    return {"slides": s, "texto": c["texto_publicacion"]}


def memes_recientes():
    """Para que el meme del principio no se repita de un reel al siguiente."""
    usados = []
    for f in sorted((RAIZ / "docs" / "redes" / "publicadas").glob("*reel*/spec.json"))[-6:]:
        try:
            e = (json.loads(f.read_text(encoding="utf-8")).get("escenas") or [{}])[0]
        except (ValueError, OSError):
            continue
        if e.get("meme"):
            usados.append(e["meme"])
    if not usados:
        return ""
    return ("Los últimos reels empezaron con estos memes: " + ", ".join(usados) +
            ". No uses esas escenas como «meme_gancho» y no pongas la misma escena de gancho en dos reels de esta tanda.\n\n")


def preocupaciones():
    """Preguntas reales recientes (las guarda el radar, scripts/escucha.py) para que los reels respondan a dudas de verdad."""
    ruta = RAIZ / "revision" / "preocupaciones.json"
    if not ruta.exists():
        return ""
    ps = json.loads(ruta.read_text(encoding="utf-8"))["preguntas"][-80:]
    if not ps:
        return ""
    return ("Lo que pregunta y preocupa a la gente estos días (Reddit, foros y YouTube; úsalo como base de la mayoría de reels, "
            "sin copiar datos personales):\n" + "\n".join(f"- [{p['fuente']}] {p['texto']}" for p in ps) + "\n\n")


def main():
    forzar = "--forzar" in sys.argv
    props = json.loads(PROPUESTAS.read_text(encoding="utf-8")) if PROPUESTAS.exists() else {"propuestas": []}
    esperando = [p for p in props["propuestas"] if p.get("estado", "pendiente") == "pendiente"]
    n_reels, n_carr = pendientes_de_publicar()
    print(f"Sin publicar: {n_reels} reels y {n_carr} carruseles. Propuestas esperando revisión: {len(esperando)}.")
    if not forzar and (esperando or (n_reels >= MIN_REELS and n_carr >= MIN_CARRUSELES)):
        print("No hace falta generar contenido nuevo.")
        return
    if not os.environ.get("ANTHROPIC_API_KEY", "").strip():
        print("Sin ANTHROPIC_API_KEY: no genero contenido.")
        return
    mes = dt.date.today().strftime("%Y-%m")
    gasto = json.loads(GASTO.read_text(encoding="utf-8")) if GASTO.exists() else {"limite_usd": 20, "meses": {}}
    if gasto["meses"].get(mes, 0) > float(gasto.get("limite_usd", 20)) - 1:
        print("Tope mensual de IA casi alcanzado: no genero contenido este mes.")
        return

    ms = metricas()
    if ms:
        (RAIZ / "revision" / "redes-metricas.json").write_text(json.dumps({"fecha": dt.date.today().isoformat(), "publicaciones": ms},
                                                                         ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    pedir_r = TANDA_REELS if n_reels < MIN_REELS or forzar else 0
    pedir_c = TANDA_CARRUSELES if n_carr < MIN_CARRUSELES or forzar else 0
    peticion = (f"Escribe {pedir_r} reels y {pedir_c} carruseles nuevos.\n\n" + preocupaciones() +
                memes_recientes() + "Ya publicados o preparados (no repitas tema ni gancho):\n" + "\n".join(existentes()) +
                "\n\n" + resumen_metricas(ms) +
                "\n\nDatos fiables que puedes usar: deducción del IRPF por obras de eficiencia energética en vivienda del 20 % "
                "(hasta 1.000 € al año) o del 40 % (hasta 3.000 € al año), y del 60 % en obras del edificio (hasta 9.000 € en total); "
                "exige certificado energético antes y después, factura a tu nombre y pago no en efectivo. Bonificaciones municipales: "
                "IBI hasta el 50 % por placas solares e ICIO hasta el 95 % en obras de eficiencia, renovables o accesibilidad, según cada ayuntamiento." +
                "\n\nVaría los temas: tipos de obra (ventanas, aislamiento, cubierta, aerotermia, placas, baño, cocina adaptada, ascensor, fachada, humedades, autoconstrucción), "
                "trámites (certificados, licencias, plazos, justificación), errores frecuentes, mitos, comunidades de vecinos, casas de pueblo y zonas rurales.")

    import anthropic
    cliente = anthropic.Anthropic()
    formulas = (RAIZ / "docs" / "redes" / "ganchos.md").read_text(encoding="utf-8") if (RAIZ / "docs" / "redes" / "ganchos.md").exists() else ""
    with cliente.beta.messages.stream(
        model=MODELO, max_tokens=32000, system=INSTRUCCIONES + "\n\n" + formulas,
        messages=[{"role": "user", "content": peticion}],
        output_config={"effort": "medium", "format": {"type": "json_schema", "schema": ESQUEMA}},
        betas=["server-side-fallback-2026-07-01"], fallbacks="default",
    ) as flujo:
        r = flujo.get_final_message()
    if r.stop_reason in ("refusal", "max_tokens"):
        raise SystemExit(f"Respuesta incompleta ({r.stop_reason})")
    texto = [b.text for b in r.content if b.type == "text"][-1]
    datos = json.loads(texto[texto.index("{"):texto.rindex("}") + 1])
    entrada, salida = PRECIO.get(MODELO, (2, 10))
    coste = round((r.usage.input_tokens * entrada + r.usage.output_tokens * salida) / 1e6, 3)
    gasto["meses"][mes] = round(gasto["meses"].get(mes, 0) + coste, 3)
    GASTO.write_text(json.dumps(gasto, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    hoy = dt.date.today().isoformat()
    nuevas = []
    for x in datos.get("reels", [])[:pedir_r]:
        nuevas.append({"id": f"{hoy}-r-{slug(x['nombre'])}", "formato": "reel", "nombre": slug(x["nombre"]),
                       "estado": "pendiente", "fecha": hoy, "contenido": a_guion(x)})
    for x in datos.get("carruseles", [])[:pedir_c]:
        nuevas.append({"id": f"{hoy}-c-{slug(x['nombre'])}", "formato": "carrusel", "nombre": slug(x["nombre"]),
                       "estado": "pendiente", "fecha": hoy, "contenido": a_carrusel(x)})
    props["propuestas"] += nuevas
    PROPUESTAS.write_text(json.dumps(props, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Propuestas nuevas: {len(nuevas)} · coste {coste} $ · gasto del mes {gasto['meses'][mes]} $")


if __name__ == "__main__":
    main()
