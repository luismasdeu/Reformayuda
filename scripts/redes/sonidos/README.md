# Sonidos de los reels

`dibujos.txt` dice qué suena en cada dibujo, pieza a pieza. `efectos.py` los coloca y `sonido.py` pone la música. Si una grabación falla, se usan los efectos sintéticos de antes y el reel se publica igual.

- **Dibujo nuevo:** añadir su línea en `dibujos.txt`. Sin línea, suena un pop suave por pieza.
- **Sonido nuevo:** comprobarlo con un reconocedor de audio y escucharlo; el nombre del archivo no basta. Debe oírse en el altavoz de un móvil (energía por encima de 250 Hz).

Todas las grabaciones se distribuyen como CC0 (dominio público). Unas son de Kenney (kenney.nl) y del paquete npm `media-cut-workbench-sounds-sfx`; otras, del paquete npm `game-sound-effects`, que recopila OpenGameArt y Freesound sin decir el autor de cada archivo. No hay nada de la biblioteca de vidIQ: este repositorio es público y no se ha podido comprobar si su licencia deja redistribuirlos.
