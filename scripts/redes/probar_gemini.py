# Muestras con las voces de Google (Gemini TTS) pidiendo español de España. La clave va en GEMINI_API_KEY.
import base64, json, os, subprocess, sys, time, urllib.request, urllib.error
from pathlib import Path

CLAVE = os.environ.get("GEMINI_API_KEY", "").strip()
if not CLAVE: sys.exit("NO-CLAVE: falta el secreto GEMINI_API_KEY")
API = "https://generativelanguage.googleapis.com/v1beta"
ESTILO = ("Español de España, acento de Madrid. Creador de unos 30 años que explica con cercanía: cálido, natural, sonriente, "
          "ritmo ágil, énfasis moderado, sin dramatismo ni prisas.")
TEXTO = "¿Frío en tu propio salón? Mira hacia arriba. ¡Se te está escapando el calor por el tejado! Aíslalo, y puede que hasta te desgrave en la renta. Comenta aislar, y mira las ayudas de tu zona."
VOCES = {"H-hombre-Achird": "Achird", "I-hombre-Puck": "Puck", "J-mujer-Sulafat": "Sulafat", "K-mujer-Aoede": "Aoede"}

def pide(ruta, cuerpo=None):
    r = urllib.request.Request(API + ruta, data=json.dumps(cuerpo).encode() if cuerpo else None,
                               headers={"x-goog-api-key": CLAVE, "content-type": "application/json"})
    with urllib.request.urlopen(r, timeout=180) as x: return json.load(x)

try: modelos = [m["name"] for m in pide("/models?pageSize=200")["models"] if "tts" in m["name"]]
except urllib.error.HTTPError as e: sys.exit(f"ERROR-CLAVE {e.code}: {e.read().decode()[:300]}")
print("MODELOS", modelos, flush=True)
# el «flash» más nuevo (no «lite»), que es el que entra en el nivel gratuito
orden = sorted(modelos, key=lambda n: ("flash" in n, "lite" not in n, n), reverse=True)
salida = Path("docs/redes/pruebas/gemini"); salida.mkdir(parents=True, exist_ok=True)
modelo = None
for nombre, voz in VOCES.items():
    cuerpo = {"contents": [{"parts": [{"text": TEXTO, "speech_metadata": {"style": ESTILO}}]}], "generationConfig": {"responseModalities": ["AUDIO"],
              "speechConfig": {"languageCode": "es-ES", "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voz}}}}}
    hecho = False
    for m in ([modelo] if modelo else orden):
        for intento in range(3):
            try:
                p = pide(f"/{m}:generateContent", cuerpo)["candidates"][0]["content"]["parts"][0]["inlineData"]
                datos = base64.b64decode(p["data"]); tipo = p.get("mimeType", "")
                crudo = Path("/tmp/v.bin"); crudo.write_bytes(datos)
                entrada = ["-f", "s16le", "-ar", "24000", "-ac", "1"] if ("L16" in tipo or "pcm" in tipo) else []
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *entrada, "-i", str(crudo), "-b:a", "160k", str(salida / f"{nombre}.mp3")], check=True)
                print("OK", nombre, m, tipo, flush=True); modelo = m; hecho = True; break
            except urllib.error.HTTPError as e:
                detalle = e.read().decode()[:300].replace("\n", " ")
                print("ERROR", nombre, m, e.code, detalle, flush=True)
                if e.code == 429 or e.code >= 500: time.sleep(45); continue
                break
            except Exception as e:  # noqa: BLE001
                print("ERROR", nombre, m, str(e)[:200], flush=True); break
        if hecho: break
    time.sleep(25)  # el nivel gratuito admite pocas peticiones por minuto

# se transcribe cada muestra para comprobar que dice el guion y nada más (si falla, las muestras se guardan igual)
try:
    from faster_whisper import WhisperModel
    w = WhisperModel("small", device="cpu", compute_type="int8")
    for f in sorted(salida.glob("*.mp3")):
        seg, info = w.transcribe(str(f))
        print("TRANSCRIPCION", f.stem, f"{info.duration:.1f}s", info.language, "|", " ".join(x.text.strip() for x in seg), flush=True)
except Exception as e:  # noqa: BLE001
    print("ERROR transcripcion", str(e)[:200])
