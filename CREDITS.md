# Credits

| What | From | Licence |
|---|---|---|
| Launch log, `public/data/launches.json` | Data from GCAT (J. McDowell, [planet4589.org/space/gcat](https://planet4589.org/space/gcat)), by way of [Up and down](https://maps.tristanhotham.com/rocket-launches/) by Tristan Hotham | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Shortened and regrouped for this app |
| Coastlines, lakes and rivers, `public/data/coast`, `public/tex/coast_*` | GSHHG by Paul Wessel and Walter H. F. Smith, by way of [basemap-data-hires](https://pypi.org/project/basemap-data-hires/) | LGPL 3 or later |
| Towns, airfields, lakes and country outlines | [Natural Earth](https://www.naturalearthdata.com/) | Public domain |
| Earth by day and night, cloud cover, relief, `public/tex` | NASA Visible Earth and Black Marble, by way of [threejs-earth](https://github.com/franky-adl/threejs-earth) | NASA imagery, free to use |
| Moon in the sky of a flight | [three.js](https://threejs.org) example textures | MIT |
| The Moon up close, `public/space/maps/moon*` | [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720) by NASA's Scientific Visualization Studio: colour from the Lunar Reconnaissance Orbiter camera, relief from its laser altimeter, by way of [moon-mission](https://github.com/kvsankar/moon-mission) | NASA imagery, free to use |
| Moon missions, landing sites and deep-space craft | Data from GCAT (J. McDowell, [planet4589.org/space/gcat](https://planet4589.org/space/gcat)), agency pages and news up to 22 December 2026. The texts are written for this app | CC BY 4.0 |
| Orbits of satellites, `public/space/sats.json` | [CelesTrak](https://celestrak.org), 22 December 2026 for those at work (by way of [tle-cache](https://github.com/boyan-chen/tle-cache)) and 5 August 2026 for the rest (by way of [SSCore](https://github.com/timmyd7777/SSCore)). Names, owners, launches and weights from GCAT | Free to use; GCAT CC BY 4.0 |
| Moons, asteroids and comets, `public/space/moons.json`, `rocks.json` | JPL and the Minor Planet Center, collected in [SSCore](https://github.com/timmyd7777/SSCore) by Tim DeBenedictis, Southern Stars | "Free of charge for any purpose" |
| Paths of probes, `public/space/probes.json` | [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/), by way of [satellite-tracker](https://github.com/haoenandrew/satellite-tracker) | Public data |
| Names on the Moon, the planets and other moons, `public/space/names*.json` | [Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov) by the IAU and the USGS, by way of SSCore | Public domain |
| Maps of Venus, Mars, Jupiter, Saturn, Uranus, Neptune and Ganymede | [Solar System Scope](https://www.solarsystemscope.com/textures/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Resized, colours toned |
| Maps of Mercury, Phobos, the moons of Uranus and others, radar map of Venus | [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources) and mosaics by NASA, JPL and the USGS | NASA imagery, free to use |
| Colours of Io, Europa, Titan, Deimos, Charon, Pluto, Ceres, Vesta and the moons of Saturn | Planet maps made for [Stellarium](https://stellarium.org) by Oleg Pluton (Helleformer), Kexitt, Snowfall, FarGetaNik, MrSpace43 and Magenta Meteorite | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Mixed with NASA mosaics for detail |
| Rings of Saturn | Cassini, NASA PIA11142, as a strip from [Pulsar4x](https://github.com/Pulsar4xDevs/Pulsar4x) | NASA imagery, free to use |
| Places of the planets and the Moon | [Astronomy Engine](https://github.com/cosinekitty/astronomy) by Don Cross | MIT |
| Stars, `public/data/stars.json` | [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn | BSD 3-Clause |
| Type | "Downrange Sans" and "Downrange Figures", changed and renamed versions of D-DIN PRO by Datto Inc. | [SIL Open Font License 1.1](public/fonts/OFL.txt) |
| Voices of mission control in English, Mandarin and Hebrew, `public/sound/voice-*.mp3` | Spoken by the synthetic voices of [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) by hexgrad, run with [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx). The lines are written for this app | Apache 2.0 |
| Voices in Russian, French, Japanese, Hindi, Korean, Italian and Portuguese | Spoken by the synthetic voices of [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) by Supertone, run with sherpa-onnx | Code MIT, model OpenRAIL-M |
| Voices in Persian | Spoken by [Piper](https://github.com/OHF-Voice/piper1-gpl) with its voices amir and reza_ibrahim | Voices made from CC0 recordings |
| Who flew on what, `src/data/crews.ts` | Written for this app and checked against the [astronaut database](https://doi.org/10.17632/86tsnnbv2w.1) of Mariya Stavnichuk and Tatsuya Corlett up to 2019, and against the agencies' announcements after that | Database [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| All other sound, `public/sound` | Computed by `tools/noise.py` | MIT, as the rest of the app |
| 3D library | [three.js](https://threejs.org) | MIT |
| Live schedule | [Launch Library 2](https://thespacedevs.com/llapi) by The Space Devs | Their free API |

The schedule built into the app was put together from public launch calendars on 21 December 2026.

The models of satellites and probes are simple shapes drawn for this app, and the colours of satellite groups are its own.

The flame is measured with textbook gas dynamics: the state of the gas at the nozzle follows from thrust, specific impulse, nozzle size and flame temperature, the first shock cell from the crossing of the Mach lines, and in thin air from the Mach disk formula of Lewis and Carlson (1964).

Blast waves follow the formula of Kinney and Graham, *Explosive Shocks in Air* (1985). The size and life of a fireball come from Gayle and Bransford, *Size and Duration of Fireballs from Propellant Explosions*, NASA TM X-53314 (1965); how it grows in thinner air is worked out for this app from the pressure alone. What a pressure does to buildings from the [table of overpressures](https://response.restoration.noaa.gov/node/371) of NOAA. Sonic booms use Carlson's simplified method, NASA TP-1122 (1978). The noise of a launch is set against what Brigham Young University measured at Starbase: Gee and others (2024), Hart and others (2026).

How the eight lost launches ended is told after the inquiry board of Ariane 501, the accident board of Titan IV A-20, NASA's safety office on GPS IIR-1, and what the launch companies and the press reported about the others.

Air scattering follows the approach of Sébastien Hillaire, *A Scalable and Production Ready Sky and Atmosphere Rendering Technique* (2020). The atmosphere model is the US Standard Atmosphere, 1976.
