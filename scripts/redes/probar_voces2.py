# Muestras de voces: la misma entradilla, con velocidad y tono distintos en cada frase para dar énfasis.
import asyncio, subprocess, tempfile
from pathlib import Path
import edge_tts

FRASES = [("¿Frío en tu propio salón?", "+4%", "+6Hz"),
          ("Mira… hacia arriba.", "-8%", "-4Hz"),
          ("¡Se te está escapando el calor por el tejado!", "+12%", "+10Hz"),
          ("Aíslalo, y puede que hasta te desgrave en la renta.", "+4%", "+0Hz"),
          ("Comenta aislar, ¡y mira las ayudas de tu zona!", "+10%", "+8Hz")]
VOCES = ["es-ES-XimenaNeural", "en-US-AvaMultilingualNeural", "en-US-EmmaMultilingualNeural", "fr-FR-VivienneMultilingualNeural",
         "de-DE-SeraphinaMultilingualNeural", "en-US-AndrewMultilingualNeural", "en-US-BrianMultilingualNeural", "fr-FR-RemyMultilingualNeural"]
salida = Path("docs/redes/pruebas/voces2"); salida.mkdir(parents=True, exist_ok=True)

async def main():
    for n, voz in enumerate(VOCES, 1):
        tmp = Path(tempfile.mkdtemp())
        try:
            for k, (texto, ritmo, tono) in enumerate(FRASES):
                await edge_tts.Communicate(texto, voz, rate=ritmo, pitch=tono).save(str(tmp / f"{k}.mp3"))
        except Exception as ex:  # noqa: BLE001
            print("FALLA", voz, ex); continue
        (tmp / "l.txt").write_text("".join(f"file '{tmp}/{k}.mp3'\n" for k in range(len(FRASES))))
        nombre = f"voz{n}-{voz.split('-')[2].replace('Neural', '').replace('Multilingual', '')}.mp3"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(tmp / "l.txt"), str(salida / nombre)], check=True)
        print("OK", nombre)

asyncio.run(main())
