// Every mission sent to the Moon that left the pad, what is there now, and what is planned. State of play on 21 December 2026.
// Dates, coordinates and outcomes follow GCAT (J. McDowell, planet4589.org/space/gcat, CC BY 4.0). Plans change; the words are ours.
import type { Up } from './upcoming';
/** crew, land, rover, sample (brought back), orbit, flyby, hit (struck the ground on purpose), relay or test */
export type MoonKind = 'crew' | 'land' | 'rover' | 'sample' | 'orbit' | 'flyby' | 'hit' | 'test';
export type MoonState = 'done' | 'part' | 'lost' | 'now' | 'soon';
export interface MoonShot { id: string; code: string; no: string; name: string; /** launch, seconds */ t: number; /** how well the date is known */ prec: 'min' | 'day' | 'month' | 'quarter' | 'year'; tag: string; cc: string; who: string; kind: MoonKind[]; state: MoonState; lat?: number; lon?: number; /** touchdown or impact, seconds */ at?: number; /** the spot is only roughly known */ near?: boolean; text: string; up?: Up }
const K: Record<string, MoonKind> = { C: 'crew', L: 'land', R: 'rover', S: 'sample', O: 'orbit', F: 'flyby', H: 'hit', T: 'test' }, S: Record<string, MoonState> = { '+': 'done', '~': 'part', '-': 'lost', '!': 'now' };
// plate | name | launch day | launch number | flag | who | kinds | result | lat, lon | touchdown or impact (UTC) | text
const FLOWN = `
PN 0|Pioneer 0|1958-08-17|1958-F09|US|US Air Force|O|-|||The first try by anyone to reach the Moon. The Thor blew up 77 seconds after liftoff.
E1 1|Luna E-1 No. 1|1958-09-23|1958-F15|SU|OKB-1|H|-|||The first Soviet Moon shot. The rocket shook itself apart after a minute and a half.
PN 1|Pioneer 1|1958-10-11|1958 ETA|US|NASA|O|~|||Fell short of the Moon but climbed to about 114,000 km, further than anything before it.
E1 2|Luna E-1 No. 2|1958-10-11|1958-F17|SU|OKB-1|H|-|||Lost in the first two minutes to the same shaking as the one before.
PN 2|Pioneer 2|1958-11-08|1958-F19|US|NASA|O|-|||The third stage never lit.
E1 3|Luna E-1 No. 3|1958-12-04|1958-F20|SU|OKB-1|H|-|||The engine of the core stage failed about four minutes into the flight.
PN 3|Pioneer 3|1958-12-06|1958 THE|US|NASA and US Army|F|~|||Ran out of speed at 102,000 km, but its counters showed that the Earth has two radiation belts.
LN 1|Luna 1|1959-01-02|1959 MU|SU|OKB-1|H|~|||Meant to hit the Moon. It missed by about 6,000 km and became the first thing made by people to circle the Sun.
PN 4|Pioneer 4|1959-03-03|1959 NU|US|NASA and US Army|F|~|||The first American craft to escape the Earth. Passed the Moon at 60,000 km, too far for its camera trigger.
E1 5|Luna E-1A No. 1|1959-06-18|1959-F06|SU|OKB-1|H|-|||A gyroscope failed and the rocket was destroyed on the way up.
LN 2|Luna 2|1959-09-12|1959 XI|SU|OKB-1|H|+|30.0,0.0|1959-09-13T21:02|The first object from Earth to reach another world. It carried metal pennants that scattered where it struck.
LN 3|Luna 3|1959-10-04|1959 THE|SU|OKB-1|F|+|||Took the first pictures of the far side, on film that was developed on board and scanned back to Earth.
PN P3|Pioneer P-3|1959-11-26|1959-F09|US|NASA|O|-|||The nose cone broke off 45 seconds after liftoff.
E3 1|Luna E-3 No. 1|1960-04-15|1960-U01|SU|OKB-1|F|-|||Was to photograph the far side better than Luna 3. The upper stage shut down early and it fell back.
E3 2|Luna E-3 No. 2|1960-04-16|1960-F06|SU|OKB-1|F|-|||One booster was weak from the start and the rocket came apart over the pad.
PN P30|Pioneer P-30|1960-09-25|1960-F11|US|NASA|O|-|||The second stage misfired.
PN P31|Pioneer P-31|1960-12-15|1960-F18|US|NASA|O|-|||Exploded 68 seconds after liftoff. The last of the early Pioneer Moon craft.
RG 3|Ranger 3|1962-01-26|1962 ALP|US|NASA JPL|H|-|||Was to drop a seismometer in a ball of balsa wood. Its rocket pushed too hard and it missed by 36,800 km.
RG 4|Ranger 4|1962-04-23|1962 MU|US|NASA JPL|H|-|-15.5,-130.5|1962-04-26T12:50|The computer had stopped, but it hit the far side all the same: the first American craft on another world.
RG 5|Ranger 5|1962-10-18|1962 B ETA|US|NASA JPL|H|-|||Lost power and drifted past at 725 km.
E6 2|Luna E-6 No. 2|1963-01-04|1963-001|SU|OKB-1|L|-|||The first try at a soft landing. It never left its parking orbit.
E6 3|Luna E-6 No. 3|1963-02-03|1963-F01|SU|OKB-1|L|-|||Fell into the Pacific after a steering fault.
LN 4|Luna 4|1963-04-02|1963-008|SU|OKB-1|L|-|||Missed the Moon by 8,500 km when it could not correct its course.
RG 6|Ranger 6|1964-01-30|1964-007|US|NASA JPL|H|~|9.3866,21.4806|1964-02-02T09:24|Flew a perfect path into the Sea of Tranquility with cameras that did not turn on.
E6 6|Luna E-6 No. 6|1964-03-21|1964-F03|SU|OKB-1|L|-|||A valve in the third stage did not open.
E6 5|Luna E-6 No. 5|1964-04-20|1964-F05|SU|OKB-1|L|-|||Lost power between two stages.
RG 7|Ranger 7|1964-07-28|1964-041|US|NASA JPL|H|+|-10.634,-20.6771|1964-07-31T13:25|Sent 4,300 pictures on the way down, the first close look at the Moon. The place is now called the Known Sea.
RG 8|Ranger 8|1965-02-17|1965-010|US|NASA JPL|H|+|2.6377,24.7881|1965-02-20T09:57|Photographed the Sea of Tranquility, not far from where Apollo 11 would land.
K 60|Kosmos 60|1965-03-12|1965-018|SU|OKB-1|L|-|||Another lander stuck in parking orbit, given a number to hide what it was.
RG 9|Ranger 9|1965-03-21|1965-023|US|NASA JPL|H|+|-12.8281,-2.3884|1965-03-24T14:08|Its pictures went out on live television until it hit the floor of the crater Alphonsus.
E6 8|Luna E-6 No. 8|1965-04-10|1965-F05|SU|OKB-1|L|-|||The third stage lost pressure and never started.
LN 5|Luna 5|1965-05-09|1965-036|SU|OKB-1|L|-|-31.0,-8.0|1965-05-12T19:13|Spun out of control before the landing burn and crashed.
LN 6|Luna 6|1965-06-08|1965-044|SU|OKB-1|L|-|||The engine for a small course correction would not stop. It missed by 160,000 km.
ZD 3|Zond 3|1965-07-18|1965-056|SU|OKB-1|F|+|||A Mars probe without a launch window, sent past the Moon to try its camera. It filled most of the gaps in the map of the far side.
LN 7|Luna 7|1965-10-04|1965-077|SU|OKB-1|L|-|9.0,-49.0|1965-10-07T22:08|Pointed the wrong way at the last moment, so the landing engine never fired.
LN 8|Luna 8|1965-12-03|1965-099|SU|OKB-1|L|-|9.13,-63.3|1965-12-06T21:51|An airbag was holed, the craft tumbled and the engine lit too late.
LN 9|Luna 9|1966-01-31|1966-006|SU|Lavochkin|L|+|7.6816,-63.8556|1966-02-03T18:45|The first soft landing on another world, and the first pictures from its surface. It showed that a lander does not sink into dust.
K 111|Kosmos 111|1966-03-01|1966-017|SU|Lavochkin|O|-|||A Moon orbiter that lost its grip on direction in parking orbit.
LN 10|Luna 10|1966-03-31|1966-027|SU|Lavochkin|O|+|||The first craft to orbit another world. It played a tune, the Internationale, to a congress in Moscow.
SV 1|Surveyor 1|1966-05-30|1966-045|US|NASA JPL|L|+|2.4745,-43.3398|1966-06-02T06:17|The first American soft landing, at the first try. It sent back 11,000 pictures.
LO 1|Lunar Orbiter 1|1966-08-10|1966-073|US|NASA|O|+|6.7,162.0|1966-10-29T13:30|Looked for flat ground for Apollo and took the first picture of the Earth from the Moon. Sent into the ground when done.
LN 11|Luna 11|1966-08-24|1966-078|SU|Lavochkin|O|~|||Reached orbit, but a stuck thruster left its cameras pointing at nothing.
SV 2|Surveyor 2|1966-09-20|1966-084|US|NASA JPL|L|-|4.0,-11.0|1966-09-23T03:18|One of three small engines did not light during a course correction. It tumbled all the way down.
LN 12|Luna 12|1966-10-22|1966-094|SU|Lavochkin|O|+|||The first Soviet pictures of the Moon taken from orbit round it.
LO 2|Lunar Orbiter 2|1966-11-06|1966-100|US|NASA|O|+|2.96,119.13|1967-10-11T07:12|Took the slanting view across the crater Copernicus that papers called the picture of the century.
LN 13|Luna 13|1966-12-21|1966-116|SU|Lavochkin|L|+|18.87,-62.05|1966-12-24T18:01|Poked the soil with a rod to find out how firm it is.
LO 3|Lunar Orbiter 3|1967-02-05|1967-008|US|NASA|O|+|14.32,-92.7|1967-10-09T10:27|Checked the best Apollo sites and found Surveyor 1 standing on the plain.
SV 3|Surveyor 3|1967-04-17|1967-035|US|NASA JPL|L|+|-3.0163,-23.418|1967-04-20T00:04|Bounced twice before it settled, then dug trenches. Two and a half years later Apollo 12 landed next to it and took its camera home.
LO 4|Lunar Orbiter 4|1967-05-04|1967-041|US|NASA|O|+|-3.0,-26.0|1967-10-31T00:00|Photographed nearly the whole near side.
SV 4|Surveyor 4|1967-07-14|1967-068|US|NASA JPL|L|-|0.47,-1.44|1967-07-17T02:03|The signal stopped two and a half minutes before landing. Nobody knows why for certain.
EX 35|Explorer 35|1967-07-19|1967-070|US|NASA|O|+|||Measured the solar wind and magnetic field from Moon orbit for six years.
LO 5|Lunar Orbiter 5|1967-08-01|1967-075|US|NASA|O|+|-2.79,-83.04|1968-01-31T07:58|Finished the map: 99 per cent of the Moon photographed by five craft in one year.
SV 5|Surveyor 5|1967-09-08|1967-084|US|NASA JPL|L|+|1.455,23.1944|1967-09-11T00:46|Landed safely with a leaking tank by braking very late. The first chemistry done on another world.
L1 4|Zond 1967A|1967-09-27|1967-F11|SU|OKB-1|T|-|||A round-the-Moon ship without crew. One Proton engine did not start.
SV 6|Surveyor 6|1967-11-07|1967-112|US|NASA JPL|L|+|0.4743,-1.4275|1967-11-10T01:01|Fired its engines again and hopped 2.5 metres to the side: the first launch from the Moon.
L1 5|Zond 1967B|1967-11-22|1967-F12|SU|OKB-1|T|-|||The Proton's second stage failed.
SV 7|Surveyor 7|1968-01-07|1968-001|US|NASA JPL|L|+|-40.9811,-11.5127|1968-01-10T01:05|Landed among the boulders on the rim of Tycho, just for science, and saw laser beams sent from Earth.
E6 112|Luna E-6LS No. 112|1968-02-07|1968-F01|SU|Lavochkin|O|-|||The third stage ran dry too soon.
LN 14|Luna 14|1968-04-07|1968-027|SU|Lavochkin|O|+|||Tested the radio link and gravity models that a crew would need.
L1 7|Zond 1968A|1968-04-22|1968-F03|SU|OKB-1|T|-|||The escape system fired by mistake and pulled the ship off a healthy rocket.
ZD 5|Zond 5|1968-09-14|1968-076|SU|OKB-1|F|+|||The first round trip. Two tortoises, some flies and a lot of seeds flew round the Moon and came home alive.
ZD 6|Zond 6|1968-11-10|1968-101|SU|OKB-1|F|~|||Flew round the Moon and skipped off the air to come down at home, but the parachute was cut loose too early.
AP 8|Apollo 8|1968-12-21|1968-118|US|NASA|C O|+|||Borman, Lovell and Anders: the first people to leave the Earth behind. Ten times round the Moon, and the picture of the Earth rising.
L1 13|Zond 1969A|1969-01-20|1969-F01|SU|OKB-1|T|-|||Two stages of the Proton failed one after the other.
E8 1|Luna E-8 No. 201|1969-02-19|1969-F04|SU|Lavochkin|L R|-|||The first Lunokhod. The nose cone broke up 51 seconds after liftoff.
N1 1|First N1|1969-02-21|1969-F05|SU|OKB-1|T|-|||The Soviet answer to the Saturn V. Fire broke out among its 30 engines and the computer shut them all down at 68 seconds.
AP 10|Apollo 10|1969-05-18|1969-043|US|NASA|C O|+|||The dress rehearsal. Stafford and Cernan flew the lander down to 14 km while Young waited in orbit.
E8 2|Luna E-8-5 No. 402|1969-06-14|1969-F08|SU|Lavochkin|L S|-|||A sample catcher meant to beat Apollo 11. The upper stage did not light.
N1 2|Second N1|1969-07-03|1969-F10|SU|OKB-1|T|-|||Fell back on its pad seconds after liftoff, one of the largest explosions of the space age. Nobody was hurt.
LN 15|Luna 15|1969-07-13|1969-058|SU|Lavochkin|L S|-|17.0,60.0|1969-07-21T15:52|Circled the Moon while Apollo 11 was there and crashed into the Sea of Crises as Armstrong and Aldrin prepared to leave.
AP 11|Apollo 11|1969-07-16|1969-059|US|NASA|C L S|+|0.6741,23.4731|1969-07-20T20:17|Armstrong and Aldrin walk on the Moon for two and a half hours. Collins keeps watch above. The mirror they set up still sends laser light back.
ZD 7|Zond 7|1969-08-07|1969-067|SU|OKB-1|F|+|||The one Zond flight that went right from start to finish. Colour pictures of the Earth and Moon, and a landing in Kazakhstan.
K 300|Kosmos 300|1969-09-23|1969-080|SU|Lavochkin|L S|-|||A sample catcher left in Earth orbit by an empty upper stage.
K 305|Kosmos 305|1969-10-22|1969-092|SU|Lavochkin|L S|-|||Stranded in Earth orbit like the one a month before.
AP 12|Apollo 12|1969-11-14|1969-099|US|NASA|C L S|+|-3.0124,-23.4216|1969-11-19T06:54|Struck by lightning on the way up, then landed 160 metres from Surveyor 3. Conrad and Bean brought parts of it home.
E8 5|Luna E-8-5 No. 405|1970-02-06|1970-F02|SU|Lavochkin|L S|-|||A bad pressure sensor shut the first stage down.
AP 13|Apollo 13|1970-04-11|1970-029|US|NASA|C F|~|||An oxygen tank burst on the way. Lovell, Swigert and Haise used the lander as a lifeboat, swung round the Moon and came home.
LN 16|Luna 16|1970-09-12|1970-072|SU|Lavochkin|L S|+|-0.5137,56.3638|1970-09-20T05:17|The first robot to bring back a piece of another world: 101 grams.
ZD 8|Zond 8|1970-10-20|1970-088|SU|OKB-1|F|+|||The last of the round-the-Moon test ships. Came down in the Indian Ocean.
LN 17|Luna 17 and Lunokhod 1|1970-11-10|1970-095|SU|Lavochkin|L R|+|38.2376,-35.0016|1970-11-17T03:47|The first rover on another world, driven from Earth for ten months over 10.5 km. Its mirror was lost for 40 years, then found again.
AP 14|Apollo 14|1971-01-31|1971-008|US|NASA|C L S|+|-3.6459,-17.4719|1971-02-05T09:18|Shepard and Mitchell land where Apollo 13 was meant to, and pull a cart. Shepard hits two golf balls.
N1 3|Third N1|1971-06-26|1971-F06|SU|TsKBEM|T|-|||Began to roll soon after liftoff and broke up at 51 seconds.
AP 15|Apollo 15|1971-07-26|1971-063|US|NASA|C L R S|+|26.1323,3.6333|1971-07-30T22:16|The first car on the Moon. Scott and Irwin drive to the edge of Hadley Rille and find a piece of the first crust.
LN 18|Luna 18|1971-09-02|1971-073|SU|Lavochkin|L S|-|3.57,56.5|1971-09-11T07:47|Went silent as it touched down in rough hills.
LN 19|Luna 19|1971-09-28|1971-082|SU|Lavochkin|O|+|||Mapped the lumps of heavy rock under the seas that pull orbits out of shape.
LN 20|Luna 20|1972-02-14|1972-007|SU|Lavochkin|L S|+|3.7863,56.6242|1972-02-21T19:18|Landed two kilometres from the wreck of Luna 18 and brought back 55 grams of highland soil.
AP 16|Apollo 16|1972-04-16|1972-031|US|NASA|C L R S|+|-8.9734,15.5011|1972-04-21T02:23|Young and Duke in the highlands. They expected volcanic rock and found that nearly all of it was broken by impacts.
N1 4|Fourth N1|1972-11-23|1972-F07|SU|TsKBEM|T|-|||Got furthest of the four: 107 seconds, just before the first stage was due to drop. The programme ended there.
AP 17|Apollo 17|1972-12-07|1972-096|US|NASA|C L R S|+|20.1911,30.7723|1972-12-11T19:54|The longest stay. Cernan and Schmitt, the only geologist to walk there, find orange glass and leave the last footprints so far.
LN 21|Luna 21 and Lunokhod 2|1973-01-08|1973-001|SU|Lavochkin|L R|+|25.9994,30.4077|1973-01-15T22:35|Drove 39 km in four months, a record on another world for more than 40 years.
EX 49|Explorer 49|1973-06-10|1973-039|US|NASA|O|+|||A radio telescope with aerials 460 metres from tip to tip, hiding behind the Moon from the noise of the Earth.
LN 22|Luna 22|1974-05-29|1974-037|SU|Lavochkin|O|+|||Orbited for a year and a half, at times only 25 km up.
LN 23|Luna 23|1974-10-28|1974-084|SU|Lavochkin|L S|~|12.6669,62.1511|1974-11-06T05:37|Came down hard and fell on its side with a broken drill.
E8 12|Luna E-8-5M No. 412|1975-10-16|1975-F05|SU|Lavochkin|L S|-|||The upper stage failed.
LN 24|Luna 24|1976-08-09|1976-081|SU|Lavochkin|L S|+|12.7145,62.2129|1976-08-18T06:36|Drilled two metres down and brought back 170 grams. Nothing landed softly here again for 37 years.
HT|Hiten|1990-01-24|1990-007|JP|ISAS|O T|+|-34.0,55.3|1993-04-10T18:03|Japan's first craft at the Moon. It used the pull of the Sun to get into orbit with hardly any fuel, a trick many have copied.
CL|Clementine|1994-01-25|1994-004|US|US Department of Defense and NASA|O|+|||Mapped the whole Moon in colour in two months and found the first hint of ice at the poles.
HGS 1|AsiaSat 3|1997-12-24|1997-086|US|Hughes|F T|+|||A television satellite stranded by its rocket. Its owners swung it round the Moon twice to put its orbit right.
LP|Lunar Prospector|1998-01-07|1998-001|US|NASA|O|+|-87.7,42.1|1999-07-31T09:52|Found hydrogen at both poles, a strong sign of ice. It carried some of the ashes of the geologist Eugene Shoemaker into a polar crater.
S1|SMART-1|2003-09-27|2003-043|EU|ESA|O T|+|-34.262,-46.193|2006-09-03T05:42|Europe's first Moon craft spiralled out for 13 months on an ion engine that used 80 kg of xenon.
KG|Kaguya|2007-09-14|2007-039|JP|JAXA|O|+|-65.5,80.4|2009-06-10T18:25|Filmed the Moon in high definition and mapped the gravity of the far side with two small helpers.
CE 1|Chang'e 1|2007-10-24|2007-051|CN|CNSA|O|+|-1.5,52.36|2009-03-01T08:13|China's first Moon craft. Made a full map, then was steered into the Sea of Fertility.
CH 1|Chandrayaan-1|2008-10-22|2008-052|IN|ISRO|O H|+|-89.55,-122.93|2008-11-14T15:01|India's first Moon craft. An instrument from NASA on board found water in the soil all over the Moon. Its probe struck near Shackleton.
LC|LCROSS|2009-06-18|2009-031|US|NASA|H|+|-84.729,-49.36|2009-10-09T11:35|Followed its own empty rocket stage into a crater that has not seen the Sun for billions of years, and found water ice in the dust.
CE 2|Chang'e 2|2010-10-01|2010-050|CN|CNSA|O|+|||Mapped the Moon to seven metres, then left for a deep-space tour and flew past the asteroid Toutatis.
GR|GRAIL|2011-09-10|2011-046|US|NASA JPL|O|+|75.62,-26.63|2012-12-17T22:28|Ebb and Flow, two craft in line, felt the gravity of the Moon by the changes in the gap between them.
LD|LADEE|2013-09-07|2013-047|US|NASA Ames|O|+|12.0,-93.2|2014-04-18T04:31|Sniffed the wisp of gas and dust that passes for air on the Moon.
CE 3|Chang'e 3 and Yutu|2013-12-01|2013-070|CN|CNSA|L R|+|44.1214,-19.5116|2013-12-14T13:11|The first soft landing since 1976. The rover stuck after 114 metres, but the lander's telescope went on working for years.
T1|Chang'e 5-T1|2014-10-23|2014-065|CN|CNSA|F T|+|||A trial of the capsule that would bring samples home. A small craft from Luxembourg rode along on the rocket.
QQ 1|Queqiao|2018-05-20|2018-045|CN|CNSA|T|+|||A relay beyond the Moon, so that a lander on the far side can talk to Earth.
CE 4|Chang'e 4 and Yutu-2|2018-12-07|2018-103|CN|CNSA|L R|+|-45.457,177.589|2019-01-03T02:26|The first landing on the far side. A cotton seed sprouted on board, and the rover worked for years.
BS|Beresheet|2019-02-22|2019-009|IL|SpaceIL|L|-|32.5956,19.3496|2019-04-11T19:23|The first private lander. Its engine cut out near the ground. It carried a library and a few thousand tardigrades.
VK|Vikram and Pragyan|2019-07-22|2019-042|IN|ISRO|L R|-|-70.881,22.784|2019-09-06T20:23|The lander of Chandrayaan-2. It braked too hard, lost its way in the last kilometres and crashed.
CE 5|Chang'e 5|2020-11-23|2020-087|CN|CNSA|L S|+|43.0576,-51.9161|2020-12-01T15:11|The first samples since 1976: 1.7 kg of lava two billion years old, much younger than any brought back before.
AR 1|Artemis I|2022-11-16|2022-156|US|NASA|O T|+|||Orion without a crew, in a wide orbit round the Moon and back in 25 days.
HR 1|Hakuto-R Mission 1|2022-12-11|2022-168|JP|ispace|L R|-|47.581,44.094|2023-04-25T16:40|Took the drop at a crater rim for a mistake in its altimeter, hovered 5 km up until it ran out of fuel, and fell.
CH 3|Chandrayaan-3|2023-07-14|2023-098|IN|ISRO|L R|+|-69.3733,32.3189|2023-08-23T12:32|The first landing near the south pole, by India. The place is called Shiv Shakti. The lander hopped before it was put to sleep.
LN 25|Luna 25|2023-08-10|2023-118|RU|Roscosmos|L|-|-57.865,60.36|2023-08-19T11:57|Russia's return after 47 years. A burn ran half as long again as it should and drove it into the ground.
SL|SLIM|2023-09-06|2023-137|JP|JAXA|L R|+|-13.3154,25.2508|2024-01-19T15:19|Landed within 55 metres of its mark, on its nose, after an engine fell off. It woke up after three lunar nights.
PG 1|Peregrine Mission One|2024-01-08|2024-006|US|Astrobotic|L|-|||A burst tank ended the landing on the first day. It was steered back to burn up over the Pacific.
IM 1|IM-1 Odysseus|2024-02-15|2024-030|US|Intuitive Machines|L|~|-80.13,1.44|2024-02-22T23:23|The first private landing, and the first by an American craft since Apollo 17. It tipped over but went on working.
CE 6|Chang'e 6|2024-05-03|2024-083|CN|CNSA|L S|+|-41.6385,-153.9852|2024-06-01T22:23|The only samples from the far side: 1.9 kg from the Apollo basin.
BG 1|Blue Ghost Mission 1|2025-01-15|2025-010|US|Firefly Aerospace|L|+|18.5623,61.8103|2025-03-02T08:34|The first private lander to stand upright and do all of its work. It filmed an eclipse of the Sun by the Earth.
HR 2|Hakuto-R Mission 2|2025-01-15|2025-010|JP|ispace|L R|-|60.5,-4.6|2025-06-05T19:17|Resilience flew with Blue Ghost and took the long way. Its laser altimeter was late and it hit the ground.
IM 2|IM-2 Athena|2025-02-27|2025-038|US|Intuitive Machines|L R|~|-84.7906,-29.1957|2025-03-06T17:28|The landing closest to the south pole so far. It fell over inside a crater and lived for half a day.
TB|Lunar Trailblazer|2025-02-27|2025-038|US|NASA|O|-|||A small water mapper. Contact was lost the day after launch.
AR 2|Artemis II|2026-04-01|2026-069|US|NASA|C F|+|||Wiseman, Glover, Koch and Hansen fly round the Moon: the first people there since 1972.
CZ|Long March 3C stage|2014-10-23|2014-065|CN|CASC|H|~|5.226,-125.514|2022-03-04T12:25|Another stray. The stage that sent off Chang'e 5-T1 hit the far side after more than seven years and left a double crater that nobody has fully explained.
F9|Falcon 9 upper stage|2025-01-15|2025-010|US|SpaceX|H|~|17.3,-88.2|2026-08-05T06:44|Nobody planned this one. The stage that sent off Blue Ghost drifted for a year and a half and hit near the crater Einstein. LRO found a hole 18 metres wide.`;
const NOW = `
LR|Lunar Reconnaissance Orbiter|2009-06-18|2009-031|US|NASA|O|!|||Has mapped the Moon since 2009, down to half a metre. The ground you are looking at here is mostly its work.
TH|ARTEMIS P1 and P2|2007-02-17|2007-004|US|NASA and UC Berkeley|O|!|||Two of the five THEMIS craft, moved from Earth orbit to the Moon in 2011 to watch the solar wind.
CH 2|Chandrayaan-2 orbiter|2019-07-22|2019-042|IN|ISRO|O|!|||The lander crashed, the orbiter never stopped. Its camera and radar help to choose landing sites at the south pole.
CP|CAPSTONE|2022-06-28|2022-070|US|Advanced Space|O T|!|||The size of a microwave oven. First to fly the long looping orbit once meant for the Gateway station. NASA's part ended in June 2026; its owner flies on.
DN|Danuri|2022-08-04|2022-094|KR|KASA|O|!|||South Korea's first Moon craft. An American camera on board sees into craters that never get sunlight.
DR|DRO-A and DRO-B|2024-03-13|2024-048|CN|Chinese Academy of Sciences|T|!|||A failed upper stage left them spinning. They were nursed out over months and now test navigation far from Earth.
QQ 2|Queqiao-2|2024-03-20|2024-051|CN|CNSA|T|!|||The relay for landings on the far side and at the south pole.`;
const MONTH = 86400 * 30, D = (s: string) => Date.parse(s) / 1000;
const parse = (src: string): MoonShot[] => src.trim().split('\n').map(l => { const [pl, name, day, tag, cc, who, kinds, res, ll, at, text] = l.split('|'), [code, no = ''] = pl.split(' '), p = ll ? ll.split(',').map(Number) : null; return { id: tag.replace(/[^\w-]+/g, '-') + '-' + pl.replace(' ', '').toLowerCase(), code, no, name, t: D(day + 'T12:00:00Z'), prec: 'day' as const, tag, cc, who, kind: kinds.split(' ').map(k => K[k]), state: S[res], lat: p?.[0], lon: p?.[1], at: at ? D(at + ':00Z') : undefined, near: /^(17\.3|30\.0|-31\.0|9\.0|17\.0|4\.0)/.test(ll) || undefined, text }; });
// what is planned: plate | name | date | precision | flag | who | kinds | lat, lon (roughly) | rocket | model | site | pad | exact model | payload t | text
const SOON = `
GM 1|Griffin Mission One|2027-01-31|month|US|Astrobotic|L R|-85.3,53|Falcon Heavy|falconheavy|cape|39A|1|6|A lander the size of a small lorry with the FLIP rover on board, for the Nobile region near the south pole.
BM 1|Blue Moon Pathfinder|2027-04-15|quarter|US|Blue Origin|L|-89.45,-137.3|New Glenn|newglenn|cape|36|1|21|The largest lander yet, eight metres tall and named Endurance. It is to try the ridge next to Shackleton without a crew. New Glenn has to fly again first.
BG 2|Blue Ghost Mission 2|2027-04-30|quarter|US|Firefly Aerospace|L|-23.814,-177.742|Falcon 9|falcon9|cape|40|1|4|To the far side with LuSEE-Night, a radio telescope that listens for the time before the first stars. Europe's Lunar Pathfinder relay rides along.
IM 3|IM-3|2027-09-30|year|US|Intuitive Machines|L R|7.5,-59|Falcon 9|falcon9|cape|39A|1|2|To Reiner Gamma, a bright swirl on the ground with its own magnetic field.
CE 7|Chang'e 7|2027-09-30|year|CN|CNSA|O L R|-88.8,123.4|Long March 5|cz5|wenchang|101|1|8.2|An orbiter, a lander, a rover and a hopper that is to jump into a dark crater to look for ice. It was on the pad in August 2026 when the launch was called off.
IM 4|IM-4|2027-12-01|year|US|Intuitive Machines|L|-84.6,31|Falcon 9|falcon9|cape|39A|1|2|To the south polar region with a European drill and two relay satellites.
BM 2|Blue Moon with VIPER|2027-12-15|year|US|Blue Origin and NASA|L R|-85.4,31.7|New Glenn|newglenn|cape|36|1|21|Is to set down NASA's ice prospecting rover VIPER, once cancelled and then given a new ride.
AR 3|Artemis III|2027-12-20|year|US|NASA|C T||SLS|sls|cape|39B|1|26.5|Not to the Moon after all: a crew tries docking with the new landers in low Earth orbit first.
AR 4|Artemis IV|2028-03-31|quarter|US|NASA|C L|-89,-130|SLS|sls|cape|39B|1|26.5|The first landing with people since 1972, planned for early 2028. It will be near the south pole; the exact place is still open.
CH 4|Chandrayaan-4|2028-06-30|year|IN|ISRO|L S|-84.3,32.8|LVM3|lvm3|sriharikota|2|1|7|India's first sample return. Two launches, dockings in orbit, and 3 kg of soil from Mons Mouton.
BG 3|Blue Ghost Mission 3|2028-06-30|year|US|Firefly Aerospace|L R|36.3,-40.2|Falcon 9|falcon9|cape|40|1|4|To the Gruithuisen domes, hills of a sticky lava that should not be there.
HR 3|ispace Mission 3|2028-09-30|year|JP|ispace|L||Falcon 9|falcon9|cape|40|1|2|The third try of the Japanese company, with a larger lander.
LX|LUPEX|2028-12-01|year|JP|JAXA and ISRO|L R|-89.4,-137|H3|h3|tanegashima|2|1|6|A Japanese rover on an Indian lander, to drill for ice at the south pole.
AR 5|Artemis V|2028-12-15|year|US|NASA|C L||SLS|sls|cape|39B|1|26.5|The second landing of the programme, planned for late 2028.
LN 26|Luna 26|2028-12-20|year|RU|Roscosmos|O||Soyuz-2.1b|soyuz|vostochny|1S|1|2.2|An orbiter to choose sites for the Russian landers after it.
CE 8|Chang'e 8|2029-06-30|year|CN|CNSA|L R|-84.6,30|Long March 5|cz5|wenchang|101|1|8.2|Is to print bricks from Moon soil, a first test for a research station.
BG 4|Blue Ghost Mission 4|2029-07-31|year|US|Firefly Aerospace|L R||Falcon 9|falcon9|cape|40|1|4|Rovers and instruments for the south polar region.
LN 27|Luna 27|2030-03-31|year|RU|Roscosmos|L||Soyuz-2.1b|soyuz|vostochny|1S|1|2.2|A lander with a drill for the south pole.
CN|First Chinese crew|2030-09-30|year|CN|CMSA|C L||Long March 10|falconheavy|wenchang|101|0|27|Two rockets, the ship Mengzhou and the lander Lanyue. China aims to have people on the Moon before 2030 is out.
AG|Argonaut|2031-06-30|year|EU|ESA|L||Ariane 64|ariane6|kourou|4|1|10|Europe's own cargo lander, for a tonne and a half of supplies a trip.
KR|Korean lander|2032-06-30|year|KR|KASA|L||KSLV-III|falcon9|naro|2|0|1.8|South Korea's first lander, on a rocket of its own.`;
export const MOON_NOW = parse(NOW), MOON_FLOWN = parse(FLOWN).sort((a, b) => b.t - a.t);
export const MOON_SOON: MoonShot[] = SOON.trim().split('\n').map(l => { const [pl, name, day, prec, cc, who, kinds, ll, rocket, model, site, pad, exact, pay, text] = l.split('|'), [code, no = ''] = pl.split(' '), p = ll ? ll.split(',').map(Number) : null, id = 'moon-' + pl.replace(' ', '').toLowerCase(); return { id, code, no, name, t: D(day + 'T12:00:00Z'), prec: prec as MoonShot['prec'], tag: '', cc, who, kind: kinds.split(' ').map(k => K[k]), state: 'soon' as const, lat: p?.[0], lon: p?.[1], near: true, text, up: { id, name, rocket, model, site, pad, t: day + 'T00:00:00Z', prec: prec === 'month' ? 'month' : 'quarter', orbit: 'LEO', inc: site === 'cape' ? 28.6 : undefined, exact: exact === '1', note: text, who, pay: +pay } }; });
export const MOON = [...MOON_SOON, ...MOON_NOW, ...MOON_FLOWN]; void MONTH;
/** The date as well as it is known. */
export const moonDate = (m: MoonShot) => { const d = new Date(m.t * 1000), y = d.getUTCFullYear(), M = d.getUTCMonth(); return m.prec === 'month' ? `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][M]} ${y}` : m.prec === 'quarter' ? `${M < 4 ? 'Early' : M < 8 ? 'Mid' : 'Late'} ${y}` : m.prec === 'year' ? String(y) : `${d.getUTCDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][M]} ${y}`; };
export const KIND_NAME: Record<MoonKind, string> = { crew: 'Crewed', land: 'Landers', rover: 'Rovers', sample: 'Samples', orbit: 'Orbiters', flyby: 'Flybys', hit: 'Impacts', test: 'Tests and relays' };
