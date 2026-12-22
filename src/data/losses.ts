// Launches without anybody on board that ended in an explosion and hurt nobody. They end here as they did then: the simulated rocket comes apart at the second at which the real one was lost.
export interface Loss { /** seconds after liftoff */ t: number; name?: string; why: string; /** parts of the timetable that lead up to it */ times?: { meco?: number; sep?: number; ses?: number; seco?: number } }
/** By the number the launch has in the archive (GCAT). */
export const LOSSES: Record<string, Loss> = {
  '1996-F03': { t: 32, why: 'Software from the older Ariane 4 choked on a number that was too big. The guidance went blind, the rocket swerved, broke up and set off its own charges.' },
  '1997-F01': { t: 13, why: 'The casing of one of the nine solid boosters split. The rocket set off its own destruct charges right above the pad.' },
  '1998-F02': { t: 41, why: 'A frayed wire shorted out the power, and the guidance restarted with a wrong idea of where it was pointing. The rocket pitched over and tore itself apart.' },
  '2007-F01': { t: 0.6, why: 'A loose bit of metal caught fire in the oxygen pump at ignition. The rocket sank back through the launch platform. The crew of the platform was on another ship.' },
  '2014-F02': { t: 15, why: 'An engine blew up 15 seconds after liftoff. The real rocket fell back beside the pad and burst there; this one comes apart where it is.' },
  '2015-F02': { t: 139, why: 'A strut in the oxygen tank of the second stage snapped, and the tank burst while the first stage was still running.' },
  '2025-F01': { t: 507, why: 'A fire in the tail of the ship took out its engines one by one. The booster had been caught by the tower a minute and a half before.', times: { seco: 534 } },
  '2025-F03': { t: 570, why: 'Several engines failed near the end of the burn, the ship began to tumble, and contact was lost.', times: { seco: 575 } },
};
