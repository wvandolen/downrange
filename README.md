# Downrange

Fly rocket launches, past and coming, from their real pads, under the right sun and sky.

![A departures board of launches beside the Earth](docs/board.jpg)

| | |
|---|---|
| ![Starship at Max Q with the line map and telemetry](docs/max-q.jpg) | ![Super Heavy turning back after hot staging](docs/staging.jpg) |
| ![Shock diamonds under Super Heavy during its landing burn](docs/diamonds.jpg) | ![Ship re-entering with a glowing heat shield](docs/re-entry.jpg) |
| ![Delta IV Heavy lifting off at night](docs/night.jpg) | ![Rockets side by side, all to the same scale](docs/line-up.jpg) |
| ![The operator's console with the flight as a moving line drawing](docs/operator.jpg) | ![Satellites leaving Starship through the slot in its side](docs/deploy.jpg) |

## What is in it

- **A departures board** of coming launches, with the Earth turning beside it.
- **Every orbital launch attempt since Sputnik**, 7,416 of them up to 27 October 2026. Each one can be flown.
- **27 famous flights** steered to match their published timelines, from Sputnik 1 to Starship Flight 16. The Timetable panel shows the simulated time next to the real one.
- **44 rockets** built from code, on **45 launch sites** with real coastlines, from Starbase and Baikonur to Tanegashima and a converted oil rig on the equator.
- **Staging, fairings, booster landings, tower catches and re-entry**, with smoke, shock diamonds, vapour cones and plasma. Spacecraft let go of their last stage, open their solar wings and drop off their satellites.
- **Telemetry**: speed in km/h, mph, knots, m/s and Mach, altitude, engines lit, propellant, air load, felt weight, orbit, and estimated skin temperature from nose to engine bay.
- **Sound from where the camera stands.** Three miles out the roar arrives fifteen seconds late and drops in pitch as the rocket runs away. Boosters that come home bring their sonic booms with them. On board you hear the hull shake; outside, above the air, a mutter or nothing at all.
- **Mission control** calls the flight as it happens, in the words of each control room, with captions.
- **Operator mode**: a console for the same flight. The camera draws in lines, a cut-open rocket shows its tanks running down, and every chart, map and lamp is fed by the simulation.
- **Four looks**: light, dark, operator, or automatic, which goes dark with your device and at night launches.
- **Your flight**: pick a rocket, a site, a payload and an orbit, and see if it gets there.

## Run it

**Desktop app.** Download a build from the [releases page](../../releases) if there is one. The apps are not signed, so the first start needs a yes: on a Mac open System Settings, Privacy & Security, and choose Open Anyway; on Windows choose More info, then Run anyway.

**From source.** You need [Node](https://nodejs.org) 22 or newer.

```sh
git clone https://github.com/wvandolen/downrange.git
cd downrange
npm install
npm run dev      # in the browser, at http://localhost:5199
npm run app      # in its own window
```

It needs WebGL 2. The picture quality is chosen from your graphics card and can be changed during a flight.

## Controls

| | |
|---|---|
| Look around | Drag |
| Zoom | Scroll or pinch |
| Travel in time | Drag the line map, or tap a stop |
| Play and pause | Space |
| Previous and next stop | Left and right arrows |
| Slower and faster | `[` and `]` |
| Cameras | `1` to `7`, or double-tap for the automatic one |
| Operator mode | `O` |
| Look and picture quality | The half-black circle |
| Hide everything but the picture | `H` |
| Sound off and on | `M` |
| Loudness, captions, silence in space, headphones | The speaker |

## How it works

The whole flight is worked out before it is shown. The simulator integrates each vehicle in three dimensions around a turning, flattened Earth, through the 1976 standard atmosphere, with thrust, mass and drag for every stage. It finds the pitch-over and the steering that put the last stage into the target orbit, then solves the way home for boosters that come back. Where event times were published, it trims throttle settings until its own times agree.

Everything on screen, from smoke to engine flames to the pelicans over the pad, is a function of mission time. That is why you can scrub backwards.

So is the sound. For a camera on the ground the app works out when the noise that arrives now left the engines, which gives the delay and the falling pitch; how loud it is follows from thrust, exhaust speed, distance, thin air and the angle to the jet. The roar and crackle are computed noise, not recordings of real launches. Mission control has 454 lines, each hung on something in the simulation, so a rocket you made up gets a call sheet too.

The Earth is a single shader: scattering in the air from precomputed tables, clouds marched as a volume, coastlines from vector data near each pad, city lights at night, and the Sun, Moon and stars where they were at that moment.

### How far to trust it

- Vehicle figures are rounded public numbers. Expect plausible, not exact.
- Launches without a published timeline fly a standard profile into a parking orbit at the logged inclination. Rockets without a model of their own are drawn with a relative, and the screen says so.
- Skin temperature is an estimate from textbook heating formulas at eight points.
- When a spacecraft separates and opens its wings is on record for some flights. For the rest it is a typical time.
- What mission control says is written for this app, after the way each control room talks. It is no recording, and the voices are synthetic. Crews who did not come home are given no lines.
- Weather is invented. Launch failures are flown as planned, not as they ended.

## Where things are

```
src/sim    flight dynamics, atmosphere, heating
src/gfx    Earth, clouds, flames, smoke, rockets, pads, cameras
src/ui     board, line map, instruments, signs
src/data   vehicles, missions, sites, schedule
src/audio  what the camera hears, the mixing desk, mission control's lines and cues
src/app    loading, archive, main loop
tools      scripts that built public/ from open data
electron   desktop window
tests      flies missions and checks them against real timelines
```

`npm test` flies every curated mission, the schedule and a slice of the archive. With the dev server running and `playwright-core` installed, `node tools/scan.mjs starship-16` plays a flight frame by frame in Chrome and reports frames that go dark for no reason; `node tools/film.mjs` does the same with the page as it is shown, while it changes size and the phone turns. `node tools/listen.mjs falcon-heavy-1 448 500` writes a flight's sound to a WAV file. `npm run app:dist` builds an installer for the machine you are on. To build all three on GitHub, open the Actions tab, choose Desktop builds and press Run workflow. The apps land on the releases page.

## Credits

See [CREDITS.md](CREDITS.md). The code is under the [MIT licence](LICENSE). Downrange is not connected to any space agency or launch company.
