export const DAY_MS = 22 * 60 * 1000;
export const NIGHT_MS = 15 * 60 * 1000;
export const DUSK_MS = 45 * 1000;
export const DAWN_MS = 45 * 1000;
export const CYCLE_MS = DAY_MS + NIGHT_MS;

export function wrapDayTime(timeMs = 0) {
  const cycle = CYCLE_MS;
  return ((timeMs % cycle) + cycle) % cycle;
}

export function cycleInfo(timeMs = 0) {
  const time = wrapDayTime(timeMs);
  let phase = 'day';
  let label = 'Jour';
  if (time >= DAY_MS - DUSK_MS && time < DAY_MS) {
    phase = 'dusk';
    label = 'Crépuscule';
  } else if (time >= DAY_MS && time < CYCLE_MS - DAWN_MS) {
    phase = 'night';
    label = 'Nuit';
  } else if (time >= CYCLE_MS - DAWN_MS) {
    phase = 'dawn';
    label = 'Aube';
  }

  const canSleep = phase === 'dusk' || phase === 'night';
  let sun = 1;
  let night = 0;
  if (phase === 'dusk') {
    const t = (time - (DAY_MS - DUSK_MS)) / DUSK_MS;
    sun = 1 - t;
    night = t;
  } else if (phase === 'night') {
    sun = 0;
    night = 1;
  } else if (phase === 'dawn') {
    const t = (time - (CYCLE_MS - DAWN_MS)) / DAWN_MS;
    sun = t;
    night = 1 - t;
  }

  return { time, phase, label, canSleep, sun, night };
}
