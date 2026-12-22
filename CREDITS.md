# Credits

| What | From | Licence |
|---|---|---|
| Launch log, `public/data/launches.json` | Data from GCAT (J. McDowell, [planet4589.org/space/gcat](https://planet4589.org/space/gcat)), by way of [Up and down](https://maps.tristanhotham.com/rocket-launches/) by Tristan Hotham | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Shortened and regrouped for this app |
| Coastlines, lakes and rivers, `public/data/coast`, `public/tex/coast_*` | GSHHG by Paul Wessel and Walter H. F. Smith, by way of [basemap-data-hires](https://pypi.org/project/basemap-data-hires/) | LGPL 3 or later |
| Towns, airfields, lakes and country outlines | [Natural Earth](https://www.naturalearthdata.com/) | Public domain |
| Earth by day and night, cloud cover, relief, `public/tex` | NASA Visible Earth and Black Marble, by way of [threejs-earth](https://github.com/franky-adl/threejs-earth) | NASA imagery, free to use |
| Moon | [three.js](https://threejs.org) example textures | MIT |
| Stars, `public/data/stars.json` | [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn | BSD 3-Clause |
| Type | "Downrange Sans" and "Downrange Figures", changed and renamed versions of D-DIN PRO by Datto Inc. | [SIL Open Font License 1.1](public/fonts/OFL.txt) |
| Voices of mission control, `public/sound/voice-*.mp3` | Spoken by the synthetic voices of [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) by hexgrad, run with [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx). The lines are written for this app | Apache 2.0 |
| All other sound, `public/sound` | Computed by `tools/noise.py` | MIT, as the rest of the app |
| 3D library | [three.js](https://threejs.org) | MIT |
| Live schedule | [Launch Library 2](https://thespacedevs.com/llapi) by The Space Devs | Their free API |

The schedule built into the app was put together from public launch calendars on 21 December 2026.

Air scattering follows the approach of Sébastien Hillaire, *A Scalable and Production Ready Sky and Atmosphere Rendering Technique* (2020). The atmosphere model is the US Standard Atmosphere, 1976.
