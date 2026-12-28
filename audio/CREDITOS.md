# Voces

| Carpeta | Voz | Origen |
|---|---|---|
| `mx/` | Español de Latinoamérica: «Daniela - Warm, Emotional & Dynamic» | Generada con [ElevenLabs](https://elevenlabs.io), voz de su biblioteca (`2aDqA8lxxUgkAZpuP7vg`), modelo `eleven_v4` |
| `en/` | Inglés de EE. UU.: mezcla de «af_heart» (60 %) y «af_sarah» (40 %) | Generada con [Kokoro v1.0](https://github.com/hexgrad/kokoro) (Apache 2.0), sin conexión, con `tools/voces-en.py` |

Las dos son voces sintéticas. Cada frase se eligió entre varias tomas con reconocedores de voz. Las españolas se vuelven a crear con `tools/once.py` y las inglesas con `tools/voces-en.py`.

La primera versión del juego usaba [Piper](https://github.com/OHF-Voice/piper1-gpl), que funciona sin conexión ni cuenta: `tools/voces.py todo`.
