"""Voz de los reels con Gemini TTS (voz «Puck», español de España). Siempre la misma voz.

  python voz_gemini.py <guion.json> <carpeta>   deja e0.mp3, e0.json, e1.mp3… (una por escena, con sus palabras)
  python voz_gemini.py preparar [buffer] [max]  deja hechas las voces de los próximos reels de la cola

Cada guion es UNA petición (el cupo gratuito es pequeño) y se guarda en docs/redes/voz-cache/.
"""
import datetime as dt
import base64, difflib, hashlib, io, json, os, re, subprocess, sys, time, unicodedata, urllib.error, urllib.request, wave
from pathlib import Path

MODELO = "models/gemini-3.8-flash-tts"
VOZ = "Puck"
ESTILO = ("Español de España, acento de Madrid. Creador de unos 30 años que explica con cercanía: cálido, natural, sonriente, "
          "ritmo ágil, énfasis moderado, sin dramatismo ni prisas. Pausa breve entre párrafos.")
RAIZ = Path(__file__).resolve().parents[2]
CACHE = RAIZ / "docs/redes/voz-cache"


class SinVoz(RuntimeError):
    pass


def pedir(texto):
    clave = os.environ.get("GEMINI_API_KEY", "").strip()
    if not clave:
        raise SinVoz("Falta el secreto GEMINI_API_KEY")
    cuerpo = {"contents": [{"parts": [{"text": texto, "speech_metadata": {"style": ESTILO}}]}],
              "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": {"languageCode": "es-ES", "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": VOZ}}}}}
    for intento in range(4):
        r = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/{MODELO}:generateContent", data=json.dumps(cuerpo).encode(),
                                   headers={"x-goog-api-key": clave, "content-type": "application/json"})
        try:
            with urllib.request.urlopen(r, timeout=300) as x:
                p = json.load(x)["candidates"][0]["content"]["parts"][0]["inlineData"]
            return base64.b64decode(p["data"]), p.get("mimeType", "")
        except urllib.error.HTTPError as e:
            error, repetir = f"Gemini TTS {e.code}: {e.read().decode()[:300]}", e.code in (429, 500, 503)
        except (urllib.error.URLError, TimeoutError, KeyError, IndexError, ValueError) as e:
            error, repetir = f"Gemini TTS: {str(e)[:200]}", True
        if intento == 3 or not repetir:
            raise SinVoz(error)
        time.sleep(60)


# El cierre «Mándame GUÍA» es igual en todos: se graba una sola vez y no gasta cupo en cada reel
CTA_VOZ = "Mándame guía por mensaje y te enseño a encontrar tu ayuda."
CTA_SUELTO = {"escenas": [{"voz": CTA_VOZ}]}


def es_cierre(s):
    return s.get("voz") == CTA_VOZ and len(s) > 1


def textos_de(guion):
    return [s.get("voz") or s["texto"].replace("**", "") for s in guion["escenas"] if not es_cierre(s)]


def ruta_voz(guion):
    completo = "\n\n".join(textos_de(guion))
    return CACHE / (hashlib.sha1(f"{MODELO}|{VOZ}|{ESTILO}|{completo}".encode()).hexdigest()[:16] + ".wav")


def asegurar(guion):
    """Deja la voz del guion en la caché (si no estaba) y devuelve su ruta. Lanza SinVoz si no se puede."""
    wav = ruta_voz(guion)
    if not wav.exists():
        datos, tipo = pedir("\n\n".join(textos_de(guion)))
        if not datos.startswith(b"RIFF"):  # audio en bruto (PCM de 24 kHz): se le pone la cabecera
            b = io.BytesIO()
            with wave.open(b, "wb") as w:
                w.setnchannels(1), w.setsampwidth(2), w.setframerate(24000), w.writeframes(datos)
            datos = b.getvalue()
        CACHE.mkdir(parents=True, exist_ok=True)
        wav.write_bytes(datos)
    return wav


def pendientes():
    """Guiones de la cola que aún no se han publicado, en orden."""
    registro = RAIZ / "revision" / "redes.json"
    ya = {p["nombre"] for p in json.loads(registro.read_text(encoding="utf-8"))["publicadas"] if p.get("formato") == "reel"} if registro.exists() else set()
    prog = RAIZ / "docs/redes/programados.json"
    prog = json.loads(prog.read_text(encoding="utf-8")) if prog.exists() else {}
    cola = [f for f in sorted((RAIZ / "docs/redes/reels").glob("*.json")) if f.stem not in ya and not f.stem.startswith("muestra")]
    pronto = (dt.date.today() + dt.timedelta(days=30)).isoformat()  # los que tienen fecha cercana, se graban primero
    return sorted(cola, key=lambda f: prog[f.stem] if prog.get(f.stem, "9") < pronto else "9")


def preparar(buffer=6, maximo=2):
    cola = [json.loads(f.read_text(encoding="utf-8")) for f in pendientes()]
    try:
        asegurar(CTA_SUELTO)  # el cierre común, lo primero: sin él no sale ningún reel
    except SinVoz as e:
        print("No he podido grabar el cierre:", e)
    for g in cola:
        aprovechar(g)
    vigentes = {ruta_voz(g) for g in cola} | {ruta_voz(CTA_SUELTO)} | {voz_antigua(g)[0] for g in cola if not ruta_voz(g).exists()}
    for f in CACHE.glob("*.wav"):  # las voces ya publicadas se borran para no engordar el repositorio
        if f not in vigentes:
            f.unlink()
    nuevas = 0
    for g in cola[:buffer]:
        if ruta_voz(g).exists():
            continue
        if nuevas == maximo:
            break
        try:
            asegurar(g)
            nuevas += 1
        except SinVoz as e:
            print("No he podido preparar más voces:", e)
            break
    print(f"Voces preparadas: {sum(ruta_voz(g).exists() for g in cola)} reels de la cola (nuevas: {nuevas})")


limpia = lambda w: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", w.lower()))


def alinear(textos, wav):
    """Momento en que se oye cada palabra del guion dentro del audio."""
    import numpy as np
    pcm = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(wav), "-f", "f32le", "-ar", "16000", "-ac", "1", "-"], check=True, capture_output=True).stdout
    audio = np.frombuffer(pcm, dtype=np.float32)
    total = len(audio) / 16000
    oidas = []
    for intento in range(3):  # sin transcripción los subtítulos van por reparto: peor, pero sale
        try:
            from faster_whisper import WhisperModel
            seg, _ = WhisperModel("small", device="cpu", compute_type="int8").transcribe(audio, language="es", word_timestamps=True)
            oidas = [w for s in seg for w in s.words]
            break
        except Exception as e:  # noqa: BLE001
            print("Transcripción fallida:", str(e)[:200], file=sys.stderr)
            time.sleep(20)
    print("Transcripción:", "".join(w.word for w in oidas).strip(), file=sys.stderr)

    # cada palabra del guion toma el tiempo de la que se ha oído; las que no casan se reparten entre sus vecinas
    palabras = [(i, w) for i, t in enumerate(textos) for w in t.split()]
    casan = difflib.SequenceMatcher(a=[limpia(w) for _, w in palabras], b=[limpia(w.word) for w in oidas], autojunk=False)
    ini, fin = [None] * len(palabras), [None] * len(palabras)
    for a, b, n in casan.get_matching_blocks():
        for k in range(n):
            ini[a + k], fin[a + k] = oidas[b + k].start, oidas[b + k].end
    k = 0
    while k < len(palabras):
        if ini[k] is None:
            j = k
            while j < len(palabras) and ini[j] is None:
                j += 1
            a = fin[k - 1] if k else 0.0
            b = ini[j] if j < len(palabras) else total
            for n in range(k, j):
                ini[n] = a + (b - a) * (n - k) / (j - k)
                fin[n] = a + (b - a) * (n - k + 1) / (j - k)
            k = j
        else:
            k += 1

    return palabras, ini, fin, total


def cortes_de(textos, palabras, ini, fin, total):
    cortes = [0.0]
    for i in range(1, len(textos)):
        p = next(n for n, (e, _) in enumerate(palabras) if e == i)
        cortes.append(max(cortes[-1] + 0.2, (fin[p - 1] + ini[p]) / 2))
    return cortes + [total]


def trocear(textos, wav, carpeta, numeros):
    """Un mp3 y un json de palabras por escena, con el número de escena que le toca a cada texto."""
    palabras, ini, fin, total = alinear(textos, wav)
    cortes = cortes_de(textos, palabras, ini, fin, total)
    for i, num in enumerate(numeros):
        a, b = cortes[i], cortes[i + 1]
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-ss", f"{a:.3f}", "-to", f"{b:.3f}", "-b:a", "192k", str(carpeta / f"e{num}.mp3")], check=True)
        lista = [{"w": w, "ini": round(max(ini[n] - a, 0), 3), "fin": round(max(fin[n] - a, 0), 3)} for n, (e, w) in enumerate(palabras) if e == i]
        (carpeta / f"e{num}.json").write_text(json.dumps(lista, ensure_ascii=False), encoding="utf-8")


def voz_antigua(guion):
    """La grabación de cuando el reel acababa en «Comenta…» (guardada en «voz_antes»), si sigue en la caché."""
    antes = [s["voz_antes"] for s in guion["escenas"] if s.get("voz_antes")]
    if not antes:
        return None, []
    textos = textos_de(guion) + antes
    wav = ruta_voz({"escenas": [{"voz": t} for t in textos]})
    return (wav if wav.exists() else None), textos


def aprovechar(guion):
    """Recorta el cierre viejo de una voz ya grabada, para no volver a gastar cupo."""
    vieja, textos = voz_antigua(guion)
    nueva = ruta_voz(guion)
    if vieja is None or nueva.exists():
        return
    palabras, ini, fin, total = alinear(textos, vieja)
    corte = cortes_de(textos, palabras, ini, fin, total)[-2]
    if not 0.6 * total < corte < total - 1:
        print(f"Corte dudoso en {vieja.name} ({corte:.1f} de {total:.1f} s): se grabará de nuevo")
        return
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(vieja), "-t", f"{corte:.3f}", str(nueva)], check=True)
    print(f"Voz aprovechada: {vieja.name} → {nueva.name} ({corte:.1f} de {total:.1f} s)")


def main():
    guion = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    carpeta = Path(sys.argv[2])
    aprovechar(guion)
    cuerpo_ = [i for i, s in enumerate(guion["escenas"]) if not es_cierre(s)]
    trocear(textos_de(guion), asegurar(guion), carpeta, cuerpo_)
    for i, s in enumerate(guion["escenas"]):
        if es_cierre(s):
            trocear([CTA_VOZ], asegurar(CTA_SUELTO), carpeta, [i])


if __name__ == "__main__":
    if sys.argv[1] == "preparar":
        preparar(*[int(x) for x in sys.argv[2:4]])
    else:
        try:
            main()
        except SinVoz as e:
            sys.exit(str(e))
