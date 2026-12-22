// Craft that left the Earth for good, with a word on each. Their paths come from JPL Horizons; this file only says who they are. State of play on 21 December 2026.
export interface Probe { tag: string; code: string; no: string; name: string; cc: string; who: string; /** last day it travels as a point of its own: later it is down, burnt or silent where it arrived */ until?: string; now: boolean; text: string; /** world it circles, or shares its path with */ at?: string }
// launch number | plate | name | flag | who | until | ! still working | at | text
const T = `
1962 A RHO|MR 2|Mariner 2|US|NASA JPL||||The first visit to another planet. It passed Venus in December 1962 and found it scorching. It has been silent since, going round the Sun.
1965-105|PN 6|Pioneer 6|US|NASA Ames||||Built to last six months, it was still heard 35 years later. The place shown is worked out from its last known path.
1972-012|PN 10|Pioneer 10|US|NASA Ames||||First through the asteroid belt and first past Jupiter. Last heard in January 2003.
1973-019|PN 11|Pioneer 11|US|NASA Ames||||First past Saturn, in 1979. Last heard in November 1995.
1977-076|VG 2|Voyager 2|US|NASA JPL||!||The only craft to have seen all four giant planets, and still the only visitor to Uranus and Neptune. Left the bubble of the solar wind in 2018.
1977-084|VG 1|Voyager 1|US|NASA JPL||!||The furthest thing people have ever made. Since November 2026 a radio signal has needed more than a day to reach it.
1989-084|GL|Galileo|US|NASA JPL|2003-09-21|||Orbited Jupiter for eight years with a main antenna that never opened. Ended by diving into the planet, to keep Europa clean.
1990-090|UL|Ulysses|EU|ESA and NASA||||Swung over Jupiter to climb out of the plane of the planets and saw both poles of the Sun.
1994-071|WD|Wind|US|NASA||!|L1|Has tasted the solar wind since 1994. It has fuel for decades.
1995-065|SH|SOHO|EU|ESA and NASA||!|L1|Watches the Sun without a break and has found more than 5,000 comets by the way, more than anything or anyone else.
1996-008|NR|NEAR Shoemaker|US|NASA and APL|2001-02-12|||The first to orbit an asteroid and the first to land on one, though it was not made for that. It rests on Eros.
1996-068|MP|Mars Pathfinder|US|NASA JPL|1997-07-04|||Bounced down on airbags and let out the first rover on Mars, as large as a microwave oven.
1997-045|AC|ACE|US|NASA||!|L1|Warns of storms from the Sun up to an hour before they arrive.
1997-061|CS|Cassini–Huygens|US|NASA, ESA and ASI|2017-09-15|||Thirteen years round Saturn, a landing on Titan and a flight through the spray of Enceladus. Burnt up in Saturn on purpose.
1998-041|NZ|Nozomi|JP|ISAS||||Japan's Mars craft lost too much fuel and flew past in 2003.
1998-061|DS 1|Deep Space 1|US|NASA JPL||||Tried an ion engine and eleven other new things, then met a comet.
1999-003|SD|Stardust|US|NASA JPL||||Caught comet dust in a foam lighter than air, sent it home, and later looked at the crater that Deep Impact had made.
2001-013|MO|Mars Odyssey|US|NASA JPL||!|Mars|The oldest working craft at Mars. It found ice under the ground and passes on calls from the rovers.
2001-027|WM|WMAP|US|NASA||||Measured the age of the universe from the afterglow of its birth: 13.8 billion years.
2001-034|GN|Genesis|US|NASA JPL|2004-09-08|||Caught bits of the Sun. Its capsule crashed in Utah, but the samples could still be used.
2003-019|HB 1|Hayabusa|JP|JAXA|2010-06-13|||Limped home from the asteroid Itokawa with the first grains ever taken from one.
2003-022|MX|Mars Express|EU|ESA||!|Mars|Has mapped Mars in 3D since 2003.
2003-027|SP|Spirit|US|NASA JPL|2004-01-04|||A rover meant for 90 days that drove for six years until it got stuck in sand.
2003-032|OP|Opportunity|US|NASA JPL|2004-01-25|||Meant for 90 days, it drove 45 km in 14 years. A dust storm ended it in 2018.
2003-038|SZ|Spitzer|US|NASA JPL||||A telescope for heat. It trails the Earth and falls further behind each year.
2004-006|RS|Rosetta|EU|ESA|2016-09-30|||The first to orbit a comet and to put a lander on one. It rests on Churyumov-Gerasimenko.
2004-030|MS|MESSENGER|US|NASA and APL|2015-04-30|||The first to orbit Mercury. When the fuel ran out it made a new crater.
2005-001|DI|Deep Impact|US|NASA JPL||||Shot a comet in 2005, met another in 2010 and was lost to a clock fault in 2013.
2005-029|MR|Mars Reconnaissance Orbiter|US|NASA JPL||!|Mars|Its camera sees things the size of a desk on Mars. It has sent more data than all other planet craft together.
2005-045|VX|Venus Express|EU|ESA|2014-12-15|||Eight years round Venus, until it dipped into the air.
2006-001|NH|New Horizons|US|NASA and APL||!||Left the Earth faster than anything before it, flew past Pluto in 2015 and past Arrokoth in 2019.
2006-047|ST|STEREO-A|US|NASA||!||Sees the Sun from the side. It passed the Earth in 2023 and is pulling ahead again. Its twin is lost.
2007-034|PX|Phoenix|US|NASA and University of Arizona|2008-05-25|||Landed near the north pole of Mars, scraped the soil and found ice.
2007-043|DN|Dawn|US|NASA JPL|2018-10-30|||The only craft that has orbited two worlds beyond the Earth and Moon: Vesta, then Ceres. It still circles Ceres, silent.
2009-011|KP|Kepler|US|NASA Ames||||Found more than 2,700 planets of other stars by watching them wink.
2009-026|HE|Herschel|EU|ESA||||The largest mirror of its time in space, for the cold and dusty parts of the sky.
2010-020|AK|Akatsuki|JP|JAXA|2024-04-15||Venus|Missed Venus in 2010, waited five years and got into orbit with its small thrusters.
2011-040|JN|Juno|US|NASA JPL||!|Jupiter|Skims the cloud tops of Jupiter from pole to pole and dives through the worst radiation there is.
2011-070|CU|Curiosity|US|NASA JPL|2012-08-06|||A rover the size of a car, set down on ropes from a hovering crane. Still climbing Mount Sharp.
2013-060|MG|Mangalyaan|IN|ISRO|2022-04-15||Mars|India reached Mars at its first try, for less than the price of some films about space.
2013-063|MV|MAVEN|US|NASA|2025-12-06||Mars|Showed how the Sun stripped Mars of its air. Contact was lost in December 2025.
2013-074|GA|Gaia|EU|ESA||||Measured the places of nearly two billion stars. Switched off in March 2025.
2014-076|HB 2|Hayabusa2|JP|JAXA||!||Brought home 5 grams of the asteroid Ryugu and flew on. It passed the asteroid Torifune in July 2026 and meets a tiny one in 2031.
2015-007|DV|DSCOVR|US|NOAA||!|L1|Looks at the sunlit side of the Earth, always the whole disc.
2015-070|LP|LISA Pathfinder|EU|ESA||||Kept two gold cubes in perfect free fall, a trial for hearing gravity waves from space.
2016-017|TG|Trace Gas Orbiter|EU|ESA||!|Mars|Sniffs the air of Mars and passes on more than half of what the rovers send.
2016-055|OX|OSIRIS-APEX|US|NASA||!||Brought home a piece of Bennu in 2023. Now on its way to Apophis for the close pass of 2029.
2018-017|TR|Tesla Roadster|US|SpaceX||||A red car with a dummy at the wheel, sent out on the first Falcon Heavy. Nobody tracks it; this is where its path leads.
2018-042|IS|InSight|US|NASA JPL|2018-11-26|||Listened to 1,300 marsquakes and so weighed the core of Mars.
2018-065|PK|Parker Solar Probe|US|NASA and APL||!||The fastest thing people have made: 192 km/s. At its closest it is 6 million km from the face of the Sun, inside its outer air.
2020-010|SO|Solar Orbiter|EU|ESA||!||Took the closest pictures of the Sun and is climbing to look at its poles.
2020-047|HP|Hope|AE|UAE Space Agency||!|Mars|The first Arab planet craft. It watches the weather all over Mars at once.
2020-049|TW 1|Tianwen-1|CN|CNSA|2021-02-10||Mars|China went into orbit, landed and drove a rover at its first try.
2020-052|PV|Perseverance|US|NASA JPL|2021-02-18|||Collects rock cores in an old river delta and brought a helicopter that flew 72 times.
2021-093|LY|Lucy|US|NASA||!||On a tour of the Trojan asteroids that share the path of Jupiter. The first one comes in August 2027.
2021-110|DT|DART|US|NASA and APL|2022-09-26|||Hit the small moon of Didymos head on and shortened its path by 33 minutes. Asteroids can be pushed.
2021-130|WB|James Webb Space Telescope|US|NASA, ESA and CSA||!|L2|A gold mirror 6.5 m wide behind a sunshield the size of a tennis court. It sees galaxies from the first few hundred million years.
2023-053|JC|JUICE|EU|ESA||!||On the long road to the icy moons of Jupiter: past the Earth and Venus first, there in 2031.
2023-092|EC|Euclid|EU|ESA||!|L2|Maps a third of the sky in 3D to find out what dark matter and dark energy do.
2023-132|AD|Aditya-L1|IN|ISRO||!|L1|India's first Sun watcher.
2023-157|PY|Psyche|US|NASA JPL||!||On an ion engine to the metal asteroid of the same name, there in 2029. It passed Mars in May 2026.
2024-180|HR|Hera|EU|ESA||!||Arrived at Didymos in November 2026 to see what DART did, with two small satellites to let go.
2024-182|EL|Europa Clipper|US|NASA JPL||!||The largest planet craft NASA has built. In 2030 it starts 49 close passes of Europa to find out whether something could live there.
2026-199|NG|Nancy Grace Roman|US|NASA||!|L2|As sharp as Hubble with a view a hundred times as wide. Launched at the end of August 2026.
2026-236|MM|MMX|JP|JAXA||!||Launched in October 2026 to bring home a piece of the moon Phobos in 2031.`;
export const PROBES: Probe[] = T.trim().split('\n').map(l => { const [tag, pl, name, cc, who, until, now, at, text] = l.split('|'), [code, no = ''] = pl.split(' '); return { tag, code, no, name, cc, who, until: until || undefined, now: now === '!', at: at || undefined, text }; });
/** Craft without a published path in the file: circling a world on a path of known height, or keeping it company. */
export interface Guest { tag: string; code: string; no: string; name: string; cc: string; who: string; at: string; lo: number; hi: number; inc: number; from: string; now: boolean; text: string }
export const GUESTS: Guest[] = [
  { tag: '2018-080', code: 'BC', no: 'M', name: 'BepiColombo MPO', cc: 'EU', who: 'ESA', at: 'Mercury', lo: 590, hi: 11640, inc: 90, from: '2026-11-21', now: true, text: 'Got into orbit round Mercury on 21 November 2026 after eight years on the way. It is spiralling down to its working orbit, which it reaches in March 2027. The heights shown are rough.' },
  { tag: '2018-080', code: 'BC', no: 'J', name: 'BepiColombo Mio', cc: 'JP', who: 'JAXA', at: 'Mercury', lo: 590, hi: 11640, inc: 90, from: '2026-12-09', now: true, text: 'Let go by its European partner on 9 December 2026, to study the magnetic field of Mercury.' },
  { tag: '2025-114', code: 'TW', no: '2', name: 'Tianwen-2', cc: 'CN', who: 'CNSA', at: 'Kamo`oalewa', lo: 0.6, hi: 2, inc: 20, from: '2026-07-02', now: true, text: 'Took its first samples of the asteroid Kamoʻoalewa on 5 December 2026. A capsule should bring them home in 2027, and the craft flies on to a comet. The path shown is only a sketch.' },
  { tag: '2007-043', code: 'DN', no: '', name: 'Dawn', cc: 'US', who: 'NASA JPL', at: 'Ceres', lo: 35, hi: 4000, inc: 85, from: '2018-11-01', now: false, text: 'Out of fuel and silent since 2018, but still circling Ceres for decades to come. Where on its path it is, nobody knows.' },
];
/** What stands, or lies, on worlds other than the Moon. */
export interface Lander { world: string; code: string; no: string; name: string; lat: number; lon: number; day: string; tag: string; cc: string; state: 'done' | 'part' | 'lost' | 'now'; text: string }
const L = `
Venus|VN 4|Venera 4|19,38|1967-10-18|1967-058|SU|~|Measured the air of another planet for the first time, until the pressure crushed it high up.
Venus|VN 7|Venera 7|-5,-9|1970-12-15|1970-060|SU|+|The first soft landing on another planet. The parachute tore, it fell on its side and still whispered for 23 minutes.
Venus|VN 8|Venera 8|-10.7,-24.8|1972-07-22|1972-021|SU|+|Found that there is enough light under the clouds for pictures.
Venus|VN 9|Venera 9|31.7,-69.2|1975-10-22|1975-050|SU|+|Sent the first picture from the surface of another planet: sharp rocks under a dim sky.
Venus|VN 10|Venera 10|16.03,-69|1975-10-25|1975-054|SU|+|Landed three days after its twin and saw flat, worn slabs.
Venus|PV D|Pioneer Venus Day probe|-32.4,-41.6|1978-12-09|1978-078|US|+|Was not made to survive the fall, but went on sending from the ground for 67 minutes.
Venus|VN 11|Venera 11|-14,-61|1978-12-25|1978-084|SU|~|Heard lightning. The covers of its cameras did not come off.
Venus|VN 12|Venera 12|-7,-66|1978-12-21|1978-086|SU|~|Lasted 110 minutes on the ground.
Venus|VN 13|Venera 13|-7.5,-56.9|1982-03-01|1981-106|SU|+|The first colour pictures from Venus and the first sound. It lived for 127 minutes at 457 °C.
Venus|VN 14|Venera 14|-13.25,-49.85|1982-03-05|1981-110|SU|+|Its arm came down to test the soil and tested its own lens cap instead.
Venus|VG 1|Vega 1|7.18,177.8|1985-06-11|1984-125|SU|~|Let go a balloon that flew in the clouds for two days, then went on to Halley's comet.
Venus|VG 2|Vega 2|-6.45,-178.92|1985-06-15|1984-128|SU|+|The last landing on Venus so far. Its balloon crossed a third of the planet.
Mars|MA 2|Mars 2|-44.2,46.8|1971-11-27|1971-045|SU|-|Crashed in the middle of a dust storm: the first thing from Earth on Mars.
Mars|MA 3|Mars 3|-45.045,-157.977|1971-12-02|1971-049|SU|~|The first soft landing on Mars. It fell silent after less than two minutes.
Mars|MA 6|Mars 6|-23.9,-19.5|1974-03-12|1973-052|SU|~|Sent readings on the way down and stopped just before the ground.
Mars|VK 1|Viking 1|22.48,-49.97|1976-07-20|1975-075|US|+|The first to land and stay alive, for more than six years. It looked for life and got an answer that is still argued about.
Mars|VK 2|Viking 2|47.67,134.28|1976-09-03|1975-083|US|+|Woke up to frost on the ground in winter.
Mars|MP|Pathfinder and Sojourner|19.33,-33.55|1997-07-04|1996-068|US|+|Bounced fifteen times in its airbags. The little rover worked for 83 days.
Mars|PL|Mars Polar Lander|-76.1,164.7|1999-12-03|1999-001|US|-|Its legs snapped open, the computer took that for the ground and shut the engines down 40 m up.
Mars|BG|Beagle 2|11.5265,90.4295|2003-12-25|2003-022|EU|-|Missing for eleven years until a picture from orbit showed that it had landed well. One solar panel had not unfolded.
Mars|SP|Spirit|-14.5719,175.4785|2004-01-04|2003-027|US|+|Drove for six years. A stuck wheel dug up nearly pure silica, a sign of hot springs.
Mars|OP|Opportunity|-1.9483,-5.5258|2004-01-25|2003-032|US|+|Rolled into a small crater at landing and found the bed of an old sea. Drove 45 km in 14 years.
Mars|PX|Phoenix|68.219,-125.752|2008-05-25|2007-034|US|+|Its landing engines blew the dust off a sheet of ice.
Mars|CU|Curiosity|-4.5895,137.4417|2012-08-06|2011-070|US|!|Works in the crater Gale. It found that a lake stood here for millions of years, good enough to live in.
Mars|SC|Schiaparelli|-2.07,-6.21|2016-10-19|2016-017|EU|-|Thought it was already down when it was still 3.7 km up.
Mars|IS|InSight|4.552,135.618|2018-11-26|2018-042|US|+|Felt more than 1,300 marsquakes until dust covered its panels.
Mars|PV|Perseverance|18.4446,77.4508|2021-02-18|2020-052|US|!|Fills tubes with rock at the crater Jezero for a trip home that nobody has paid for yet. Its helicopter Ingenuity made 72 flights.
Mars|ZR|Zhurong|25.066,109.925|2021-05-14|2020-049|CN|+|China's first Mars rover. It went to sleep for the winter and did not wake up.
Titan|HU|Huygens|-10.3,167.7|2005-01-14|1997-061|EU|+|The most distant landing ever. It fell for two and a half hours through orange haze and set down on wet sand and ice pebbles.
Mercury|MS|MESSENGER|54.44,-149.89|2015-04-30|2004-030|US|+|Hit the ground at 14,000 km/h when its fuel had run out and left a crater 16 m wide.`;
const S: Record<string, Lander['state']> = { '+': 'done', '~': 'part', '-': 'lost', '!': 'now' };
export const LANDERS: Lander[] = L.trim().split('\n').map(l => { const [world, pl, name, ll, day, tag, cc, st, text] = l.split('|'), [code, no = ''] = pl.split(' '), [lat, lon] = ll.split(',').map(Number); return { world, code, no, name, lat, lon, day, tag, cc, state: S[st], text }; });
