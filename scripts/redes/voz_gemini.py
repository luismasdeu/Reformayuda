"""Voz de los reels con Gemini TTS (voz «Puck», español de España).

Uso: python voz_gemini.py <guion.json> <carpeta>   (misma salida que voz.py: e0.mp3, e0.json, e1.mp3…)
Pide todo el guion en UNA petición (el cupo gratuito es pequeño), la guarda en caché y la corta por escenas
con los tiempos de cada palabra que saca faster-whisper.
"""
import base64, difflib, hashlib, json, os, re, subprocess, sys, time, unicodedata, urllib.error, urllib.request
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel

MODELO = "models/gemini-3.8-flash-tts"
VOZ = "Puck"
ESTILO = ("Español de España, acento de Madrid. Creador de unos 30 años que explica con cercanía: cálido, natural, sonriente, "
          "ritmo ágil, énfasis moderado, sin dramatismo ni prisas. Pausa breve entre párrafos.")
CACHE = Path(__file__).resolve().parents[2] / "docs/redes/pruebas/voz-cache"


def pedir(texto):
    clave = os.environ.get("GEMINI_API_KEY", "").strip()
    if not clave:
        sys.exit("Falta el secreto GEMINI_API_KEY")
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
            detalle = e.read().decode()[:400]
            if intento == 3 or e.code not in (429, 500, 503):
                sys.exit(f"Gemini TTS {e.code}: {detalle}")
            time.sleep(60)


limpia = lambda w: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", w.lower()))


def main():
    guion = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    carpeta = Path(sys.argv[2])
    textos = [s.get("voz") or s["texto"].replace("**", "") for s in guion["escenas"]]
    completo = "\n\n".join(textos)
    CACHE.mkdir(parents=True, exist_ok=True)
    wav = CACHE / (hashlib.sha1(f"{MODELO}|{VOZ}|{ESTILO}|{completo}".encode()).hexdigest()[:16] + ".wav")
    if not wav.exists():
        datos, tipo = pedir(completo)
        crudo = carpeta / "crudo.bin"
        crudo.write_bytes(datos)
        entrada = ["-f", "s16le", "-ar", "24000", "-ac", "1"] if ("L16" in tipo or "pcm" in tipo) else []
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *entrada, "-i", str(crudo), str(wav)], check=True)
    pcm = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(wav), "-f", "f32le", "-ar", "16000", "-ac", "1", "-"], check=True, capture_output=True).stdout
    audio = np.frombuffer(pcm, dtype=np.float32)
    total = len(audio) / 16000
    seg, _ = WhisperModel("small", device="cpu", compute_type="int8").transcribe(audio, language="es", word_timestamps=True)
    oidas = [w for s in seg for w in s.words]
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

    cortes = [0.0]
    for i in range(1, len(textos)):
        p = next(n for n, (e, _) in enumerate(palabras) if e == i)
        cortes.append(max(cortes[-1] + 0.2, (fin[p - 1] + ini[p]) / 2))
    cortes.append(total)
    for i in range(len(textos)):
        a, b = cortes[i], cortes[i + 1]
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-ss", f"{a:.3f}", "-to", f"{b:.3f}", "-b:a", "192k", str(carpeta / f"e{i}.mp3")], check=True)
        lista = [{"w": w, "ini": round(max(ini[n] - a, 0), 3), "fin": round(max(fin[n] - a, 0), 3)} for n, (e, w) in enumerate(palabras) if e == i]
        (carpeta / f"e{i}.json").write_text(json.dumps(lista, ensure_ascii=False), encoding="utf-8")


main()
