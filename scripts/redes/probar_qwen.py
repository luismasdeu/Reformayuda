# Muestras con Qwen3-TTS (Apache 2.0): la voz se describe con palabras.
import subprocess, time
from pathlib import Path
import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

TEXTO = "¿Frío en tu propio salón? Mira hacia arriba. ¡Se te está escapando el calor por el tejado! Aíslalo, y puede que hasta te desgrave en la renta. Comenta aislar, ¡y mira las ayudas de tu zona!"
BASE = "Speaks Spanish from Spain (Castilian accent, peninsular). "
VOCES = {
    "A-chico-energico": BASE + "Young man, about 28, warm and energetic content creator. Very natural and conversational, strong emphasis on key words, lively intonation, short dramatic pauses.",
    "B-chica-cercana": BASE + "Young woman, about 27, bright, friendly and expressive, like telling a friend a great tip. Natural rhythm, smiling voice, emphatic.",
    "C-locutor-intriga": BASE + "Adult man, deep and confident storyteller voice. Starts intriguing and low, then builds excitement, clear emphasis, cinematic.",
    "D-chica-urgente": BASE + "Woman in her thirties, dynamic social media narrator, fast, urgent and enthusiastic, punchy emphasis, very human.",
}
salida = Path("docs/redes/pruebas/qwen"); salida.mkdir(parents=True, exist_ok=True)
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
