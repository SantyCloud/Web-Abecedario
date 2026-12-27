# Voces

Locuciones generadas con [Piper](https://github.com/OHF-Voice/piper1-gpl) (síntesis neuronal, sin conexión) y comprobadas con reconocimiento de voz. Se vuelven a crear con `tools/voces.py`.

| Carpeta | Voz | Licencia y origen |
|---|---|---|
| `mx/` | Español de Latinoamérica: `es_MX-claude-high` | Apache 2.0. [Piper TTS Spanish, HirCoir](https://huggingface.co/spaces/HirCoir/Piper-TTS-Spanish) |
| `es/` | Español de España: `es_ES-sharvard-medium`, voz femenina | Datos: [Sharvard Corpus](https://datashare.ed.ac.uk/handle/10283/574), Universidad de Edimburgo, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Se ajustaron tono, ritmo y volumen |

Los dos modelos vienen de [rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices).
