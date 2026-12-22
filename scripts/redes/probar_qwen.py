# Muestras con Qwen3-TTS (Apache 2.0): la voz se describe con palabras.
import subprocess, time
from pathlib import Path
import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

TEXTO = "¿Frío en tu propio salón? Mira hacia arriba. ¡Se te está escapando el calor por el tejado! Aíslalo, y puede que hasta te desgrave en la renta. Comenta aislar, ¡y mira las ayudas de tu zona!"
# Descripción sacada de cómo habla la narración de referencia (estilo, no la voz de nadie: no se clona nada).
BASE = ("Native Spaniard from Madrid speaking Castilian Spanish, with distinction between s and z; no foreign or Latin American accent. "
        "Friendly educational content creator, like a relatable tutor. Medium to medium-low pitch, warm, clear and rounded timbre, not a radio announcer. "
        "Audible smile, reassuring and optimistic. Moderately high energy, never salesy, never anxious, never dramatic. Brisk but relaxed pace, about 155 words per minute. "
        "Conversational intonation: rises on questions, settles calmly on facts. Moderate, natural emphasis only on key words. Short pauses between ideas. "
        "Close microphone, dry studio sound. ")
VOCES = {
    "E-hombre-30": "Male, about 30 years old. " + BASE,
    "F-hombre-joven": "Young male, about 23 years old, a bit lighter and fresher voice. " + BASE,
    "G-mujer": "Female, about 28 years old. " + BASE,
}
salida = Path("docs/redes/pruebas/qwen2"); salida.mkdir(parents=True, exist_ok=True)
modelo = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", device_map="cpu", dtype=torch.float32)
for nombre, desc in VOCES.items():
    t0 = time.time()
    torch.manual_seed(7)
    wavs, sr = modelo.generate_voice_design(text=TEXTO, language="Spanish", instruct=desc, max_new_tokens=600)
    sf.write("/tmp/v.wav", wavs[0], sr)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "/tmp/v.wav", "-b:a", "160k", str(salida / f"{nombre}.mp3")], check=True)
    print("OK", nombre, f"{len(wavs[0]) / sr:.1f}s en {time.time() - t0:.0f}s", flush=True)
    # se guarda cada muestra según sale, por si se agota el tiempo
    subprocess.run(f"git add -f {salida} && git commit -qm 'Redes: muestra de voz' && git push -q", shell=True)
