# Downrange

Fly rocket launches, past and coming, from their real pads, under the right sun and sky. Then follow them to the Moon and through the solar system.

![A departures board of launches beside the Earth](docs/board.jpg)

| | |
|---|---|
| ![Starship at Max Q with the line map and telemetry](docs/max-q.jpg) | ![Super Heavy turning back after hot staging](docs/staging.jpg) |
| ![Shock diamonds under Super Heavy during its landing burn](docs/diamonds.jpg) | ![Ship re-entering with a glowing heat shield](docs/re-entry.jpg) |
| ![Delta IV Heavy lifting off at night](docs/night.jpg) | ![Rockets side by side, all to the same scale](docs/line-up.jpg) |
| ![The operator's console with the flight as a moving line drawing](docs/operator.jpg) | ![Satellites leaving Starship through the slot in its side](docs/deploy.jpg) |
| ![The Moon with every landing marked, and Apollo 15 at Hadley Rille](docs/moon.jpg) | ![Thirty thousand satellites round the Earth](docs/satellites.jpg) |
| ![Saturn and its moons](docs/saturn.jpg) | ![Dimension lines on the flame of Super Heavy](docs/plume.jpg) |
| ![The push of Starship's ignition running out over Starbase as a see-through dome](docs/waves.jpg) | ![A blast wave over a launch pad, with its pressure and what it does to buildings](docs/blast.jpg) |
| ![Inside Challenger on the way up, with crash-test dummies in the seats and their names above them](docs/cabin.jpg) | ![Four explosions: over the pad, with solid boosters, in space, and the scraps falling back into the air](docs/heights.jpg) |

## What is in it

- **A departures board** of coming launches, with the Earth turning beside it.
- **Every orbital launch attempt since Sputnik**, 7,416 of them up to 27 October 2026. Each one can be flown.
- **27 famous flights** steered to match their published timelines, from Sputnik 1 to Starship Flight 16. The Timetable panel shows the simulated time next to the real one.
- **44 rockets** built from code, on **45 launch sites** with real coastlines, from Starbase and Baikonur to Tanegashima and a converted oil rig on the equator.
- **Staging, fairings, booster landings, tower catches and re-entry**, with smoke, shock diamonds, vapour cones and plasma. Spacecraft let go of their last stage, open their solar wings and drop off their satellites.
- **Telemetry**: speed in km/h, mph, knots, m/s and Mach, altitude, engines lit, propellant, air load, felt weight, orbit, and estimated skin temperature from nose to engine bay.
- **Sound from where the camera stands.** Three miles out the roar arrives fifteen seconds late and drops in pitch as the rocket runs away. Boosters that come home bring their sonic booms with them. On board you hear the hull shake; outside, above the air, a mutter or nothing at all.
- **Mission control** calls the flight as it happens, in the words of each control room and in its language: Russian at Baikonur, Mandarin at Wenchang, French at Kourou, Japanese at Tanegashima, Hindi at Sriharikota, and Korean, Italian, Portuguese, Persian and Hebrew where they belong. Small English captions run underneath.
- **Who was on board**: names, jobs and seats of all 367 crewed launches, from Yuri Gagarin to Crew-13. Search the log for an astronaut to find every flight.
- **A camera in the cabin** of every ship with a crew, in three places. The people are crash-test dummies and sit still. The sunlight, the instruments and a toy on a string do not.
- **The Moon** as a globe you can turn and zoom: 129 missions flown, those at work today and those announced, landings marked where they stand, launches ready to fly, and 9,032 official names of craters, seas, mountains and valleys.
- **The solar system** in one picture without a cut, from Neptune down to a single satellite: 33,174 satellites, rocket stages and pieces of debris round the Earth, 28,402 asteroids and comets, 461 moons, and 69 probes on the paths they really flew. Tap anything to see what it is, where it is now and how fast it goes. The clock runs forwards and backwards, to eclipses, the pass of Apophis in 2029 or the return of Halley in 2061.
- **The flame, measured**: length, radius, opening angle, shock diamonds and the state of the gas, in a drawing beside the picture and as dimension lines on the flame itself.
- **Operator mode**: a console for the same flight. The camera draws in lines, a cut-open rocket shows its tanks running down, and every chart, map and lamp is fed by the simulation.
- **Pressure waves**, for the operator's eyes only. Every ignition, sonic boom and blast runs out from its source as a thin sphere at the speed of the real shock, with pressure, distance and speed written beside it, and leaves rings where it drops below round numbers. Turn the engines down to nothing and each ring strikes a bell as the wave goes through it.
- **Explosions.** A destruct button on every flight without a crew, and eight launches that end where the real ones did. What you see goes with the height and with what was in the tanks. Low down there is fire, soot and a cloud that rises; at 30 km a short fire and a pale cloud four times as wide; in space a flash, a shell of gas that flies apart, and scraps that fall back as shooting stars. Kerosene leaves black smoke, hydrogen steam, solid boosters burning lumps that trail white.
- **Four looks**: light, dark, operator, or automatic, which goes dark with your device and at night launches.
- **Your flight**: pick a rocket, a site, a payload and an orbit, and see if it gets there.

## Run it

**Any computer, nothing to install.** Download `Downrange-…-any-computer.zip` from the [releases page](../../releases), extract it and open `index.html`. It runs from the folder in Chrome, Edge, Firefox or Safari, without internet. Phones cannot open a folder like that, but the folder works on any web host.

**Desktop app.** Download a build from the [releases page](../../releases) if there is one. The apps are not signed, so the first start needs a yes: on a Mac open System Settings, Privacy & Security, and choose Open Anyway; on Windows choose More info, then Run anyway.

**From source.** You need [Node](https://nodejs.org) 22 or newer.

```sh
git clone https://github.com/wvandolen/downrange.git
cd downrange
npm install
npm run dev      # in the browser, at http://localhost:5199
npm run app      # in its own window
npm run zip      # makes the zip that runs from a folder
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
| Into the cabin | `8`, or Cabin. Again for the commander's view, and again for the window |
| Who is on board | The number beside the name of the flight |
| Operator mode | `O` |
| Pressure waves on the picture | The Waves button in operator mode |
| Bells for the waves, destruct | The Waves tab in operator mode |
| Look and picture quality | The half-black circle |
| Hide everything but the picture | `H` |
| Sound off and on | `M` |
| Loudness, languages, captions, silence in space, headphones | The speaker |
| Dimension lines on the flame | The ruler |

The Earth on the front page turns under your finger, and keeps turning after a flick.

On the Moon and in the solar system:

| | |
|---|---|
| Turn, zoom | Drag, scroll or pinch |
| Slide sideways | Shift-drag, right-drag or two fingers |
| Learn about a thing | Tap it, or search for it |
| Go to it | Tap it twice |
| Slower and faster, also backwards | `[` and `]` |
| Stop the clock, back to now | Space, `N` |
| Another date | Tap the date |

## How it works

The whole flight is worked out before it is shown. The simulator integrates each vehicle in three dimensions around a turning, flattened Earth, through the 1976 standard atmosphere, with thrust, mass and drag for every stage. It finds the pitch-over and the steering that put the last stage into the target orbit, then solves the way home for boosters that come back. Where event times were published, it trims throttle settings until its own times agree.

Everything on screen, from smoke to engine flames to the pelicans over the pad, is a function of mission time. That is why you can scrub backwards.

So is the sound. For a camera on the ground the app works out when the noise that arrives now left the engines, which gives the delay and the falling pitch; how loud it is follows from thrust, exhaust speed, distance, thin air and the angle to the jet. The roar and crackle are computed noise, not recordings of real launches. Mission control has 465 lines in English and 1,060 in ten other languages, each hung on something in the simulation, so a rocket you made up gets a call sheet too. From inside a cabin the engines come through the wall, with the high notes gone.

Pressure waves come from the same flight. The push of an ignition follows from how fast the gas arrives, a sonic boom from the length, speed and height of what makes it, and a blast from the propellant on board, counted as TNT. Each wave is one see-through sphere that a shader draws over the finished picture, cut off by the ground and by whatever stands in front of it. When something blows up, the rest of the flight is worked out again from that second, and undoing it puts the old one back.

A fireball starts from the size and the burning time measured in tests on the ground. With less air around it, the gas swells until its pressure is that of the air, or until it is spread too thin to see, and the fire is over sooner. The cloud stops within its own width, while every scrap flies on along its own path, with its own weight and drag, all the way down.

The Earth is a single shader: scattering in the air from precomputed tables, clouds marched as a volume, coastlines from vector data near each pad, city lights at night, and the Sun, Moon and stars where they were at that moment.

The solar system has no scale tricks. Places are worked out in double precision round the Sun and handed to the graphics card relative to the eye, so a satellite and a planet fit in one picture. Every satellite and asteroid runs along its own orbit on the graphics card. Worlds are not made of triangles; each pixel asks where its line of sight meets the ball, which also gives eclipses and the shadows of rings.

### How far to trust it

- Vehicle figures are rounded public numbers. Expect plausible, not exact.
- Launches without a published timeline fly a standard profile into a parking orbit at the logged inclination. Rockets without a model of their own are drawn with a relative, and the screen says so.
- Skin temperature is an estimate from textbook heating formulas at eight points.
- When a spacecraft separates and opens its wings is on record for some flights. For the rest it is a typical time.
- What mission control says is written for this app, after the way each control room talks. It is no recording, and the voices are synthetic. A speech recogniser checked every line in every language, but no native speaker has. India's real control room speaks mostly English; here it speaks Hindi, which the Own languages switch turns off. Crews who did not come home are given no lines, and their ships no cabin camera.
- Cabins are simple shapes built from the size, the seats and the windows of each ship. They are not copies of the real panels.
- Satellites move on orbits of 22 December 2026, or of 5 August 2026 for dead ones and debris. On that day the ones checked against the standard model were within 20 km, or a few hundred for very long orbits. The further the clock is from it, the less their places mean.
- Asteroids and comets go round on simple ellipses that ignore the pull of the planets. Halley and Apophis are set to meet the published dates.
- Plans for the Moon are those of December 2026. They will slip.
- The size of a flame is that of the flame on the screen, which is drawn by the same formulas. A real one has no sharp end.
- How an explosion looks between the ground and space is worked out from the pressure of the air and drawn after films of real ones. Nobody has measured one up there.
- Pressures are estimates from short formulas, good to about a factor of two. The share of the propellant that goes off like TNT is anyone's guess: here it is 10 percent for liquids that mix on the pad, half of that in flight, and less again in thin air. A real wave is also bent by wind and warm air.
- Of the launches that failed, eight end where the real ones did: at the right second and for the right reason, at the height the simulated rocket has by then. None of them had anybody on board or hurt anyone. All others are flown as planned.
- Weather is invented.

## Where things are

```
src/sim    flight dynamics, atmosphere, heating
src/gfx    Earth, clouds, flames, smoke, rockets, pads, cameras
src/space  the Moon and the solar system: orbits, worlds, swarms, the travelling eye
src/ui     board, line map, instruments, signs
src/data   vehicles, missions, sites, schedule
src/audio  what the camera hears, the mixing desk, mission control's lines and cues
src/app    loading, archive, main loop
tools      scripts that built public/ from open data
electron   desktop window
tests      flies missions and checks them against real timelines, and the sky against known dates
```

`npm test` flies every curated mission, the schedule and a slice of the archive. With the dev server running and `playwright-core` installed, `node tools/scan.mjs starship-16` plays a flight frame by frame in Chrome and reports frames that go dark for no reason; `node tools/film.mjs` does the same with the page as it is shown, while it changes size and the phone turns. `node tools/listen.mjs falcon-heavy-1 448 500` writes a flight's sound to a WAV file. `npm run app:dist` builds an installer for the machine you are on. To build all three on GitHub together with the zip, open the Actions tab, choose Desktop builds and press Run workflow. They land on the releases page.

## Credits

See [CREDITS.md](CREDITS.md). The code is under the [MIT licence](LICENSE). Downrange is not connected to any space agency or launch company.
