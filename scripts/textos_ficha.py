"""Evita que una ficha publicada hable en primera persona de la IA («No he podido leer las bases…»).

Se usa al rellenar fichas con la IA (rellenar_ia.py), al aprobar candidatas (aprobar.py) y al validar (validar.py).
Quita las frases en primera persona y, si faltaba información, pone un aviso neutro. No inventa ningún dato."""
import re

PRIMERA_PERSONA = re.compile(
    r"\b(no he|he podido|he leído|he visto|he encontrado|he revisado|he consultado|hemos|no pude|no puedo|"
    r"texto leído|documento leído|lo que he)\b", re.I)
AVISO_RESUMEN = ("Algunos datos (como el importe por vivienda, los requisitos o los trámites) aún no figuran en esta "
                 "ficha: confírmalos en las bases oficiales de la convocatoria.")
AVISO_LISTA = "Consulta el resto en las bases oficiales de la convocatoria."
VACIO = {"imp": "Importe pendiente de confirmar en las bases oficiales",
         "plazo": "Plazo pendiente de confirmar en la convocatoria oficial"}


def _frases(texto):
    return [f for f in re.split(r"(?<=[.!?])\s+", (texto or "").strip()) if f]


def en_primera_persona(a):
    """Lista de campos de la ficha que hablan en primera persona."""
    campos = [k for k in ("title", "resumen", "imp", "plazo") if PRIMERA_PERSONA.search(a.get(k) or "")]
    campos += [k for k in ("req", "docs", "pasos") if any(PRIMERA_PERSONA.search(x or "") for x in a.get(k) or [])]
    return campos


def neutralizar(a):
    """Corrige la ficha en el sitio. Devuelve los campos que ha cambiado."""
    cambiados = []
    if PRIMERA_PERSONA.search(a.get("resumen") or ""):
        buenas = [f for f in _frases(a["resumen"]) if not PRIMERA_PERSONA.search(f)]
        a["resumen"] = " ".join(buenas + [AVISO_RESUMEN])
        cambiados.append("resumen")
    for k in ("imp", "plazo"):
        if PRIMERA_PERSONA.search(a.get(k) or ""):
            buenas = [f for f in _frases(a[k]) if not PRIMERA_PERSONA.search(f)]
            a[k] = " ".join(buenas) or VACIO[k]
            cambiados.append(k)
    for k in ("req", "docs", "pasos"):
        lista = a.get(k) or []
        if any(PRIMERA_PERSONA.search(x or "") for x in lista):
            nueva = []
            for x in lista:
                x = AVISO_LISTA if PRIMERA_PERSONA.search(x or "") else x
                if x not in nueva:
                    nueva.append(x)
            a[k] = nueva
            cambiados.append(k)
    return cambiados
