// What the page shows, worked out from a trip: stays, lanes, where you are, call windows and a
// jet-lag plan. Pure functions of UTC instants, so the tests can pin "now".
import type { Place } from "./cities.ts";
import { flightTimes } from "./itinerary.ts";
import type { Trip } from "./itinerary.ts";
import {
  DAY,
  HOUR,
  clockLabel,
  isNight,
  localHour,
  localMidnights,
  offsetMinutes,
  wallClock,
  zonedToUtc,
} from "./tz.ts";

export interface FlightSpan {
  from: Place;
  to: Place;
  depart: number;
  arrive: number;
}

export interface Stay {
  place: Place;
  start: number;
  end: number;
}

export interface Lane {
  zone: string;
  labels: string[];
  isHome: boolean;
}

export interface Plan {
  home: Place;
  flights: FlightSpan[];
  stays: Stay[];
  lanes: Lane[];
  start: number;
  end: number;
}

/** Flights in order with their instants, the stays between them, and one lane per zone. */
export const planTrip = (trip: Trip): Plan | null => {
  const flights: FlightSpan[] = [];
  for (const f of trip.flights) {
    const t = flightTimes(f);
    if (t) flights.push({ from: f.from, to: f.to, ...t });
  }
  flights.sort((a, b) => a.depart - b.depart);
  const first = flights[0];
  const last = flights[flights.length - 1];
  if (!first || !last) return null;

  const stays: Stay[] = [];
  flights.forEach((f, i) => {
    const next = flights[i + 1];
    if (next) stays.push({ place: f.to, start: f.arrive, end: next.depart });
    else if (f.to.zone !== trip.home.zone)
      stays.push({ place: f.to, start: f.arrive, end: f.arrive + DAY });
  });

  const lanes: Lane[] = [{ zone: trip.home.zone, labels: [trip.home.label], isHome: true }];
  const addPlace = (p: Place) => {
    const lane = lanes.find((l) => l.zone === p.zone);
    if (!lane) lanes.push({ zone: p.zone, labels: [p.label], isHome: false });
    else if (!lane.labels.includes(p.label)) lane.labels.push(p.label);
  };
  for (const f of flights) {
    addPlace(f.from);
    addPlace(f.to);
  }

  const end = Math.max(last.arrive, ...stays.map((s) => s.end));
  return { home: trip.home, flights, stays, lanes, start: first.depart, end };
};

export type Whereabouts =
  | { kind: "before"; place: Place }
  | { kind: "air"; flight: FlightSpan }
  | { kind: "stay"; place: Place }
  | { kind: "after"; place: Place };

/** Where the traveller is at instant `now`. */
export const whereabouts = (plan: Plan, now: number): Whereabouts => {
  const first = plan.flights[0];
  if (first && now < first.depart) return { kind: "before", place: first.from };
  for (const f of plan.flights) {
    if (now >= f.depart && now < f.arrive) return { kind: "air", flight: f };
  }
  for (const s of plan.stays) {
    if (now >= s.start && now < s.end) return { kind: "stay", place: s.place };
  }
  const last = plan.flights[plan.flights.length - 1];
  return { kind: "after", place: last ? last.to : plan.home };
};

/** Where "now" should start: the real time inside the trip, else 40% of the way through. */
export const defaultNow = (plan: Plan, realNow: number): number =>
  realNow >= plan.start && realNow <= plan.end
    ? realNow
    : Math.round(plan.start + (plan.end - plan.start) * 0.4);

export interface HomeMarker {
  at: number;
  what: string; // "Leave London", "Land in Singapore"
  homeTime: string; // "3:10 am"
  night: boolean;
}

/** The home-zone time of every departure and landing, flagged when it's night at home. */
export const homeMarkers = (plan: Plan): HomeMarker[] =>
  plan.flights
    .flatMap((f) => [
      { at: f.depart, what: `Leave ${f.from.label}` },
      { at: f.arrive, what: `Land in ${f.to.label}` },
    ])
    .map((m) => ({
      ...m,
      homeTime: clockLabel(plan.home.zone, m.at),
      night: isNight(plan.home.zone, m.at),
    }));

export const CALL_HOURS = { from: 8, to: 21 } as const; // both sides awake and reachable
const STRETCH_HOURS = { from: 7, to: 23 } as const;
const STEP = 15 * 60_000;

export interface CallWindow {
  place: Place;
  day: number; // local midnight of the day, in the stay's zone
  start: number;
  end: number;
  stretch: boolean; // true when only an early-or-late window exists
}

const longestRun = (
  from: number,
  to: number,
  ok: (ms: number) => boolean,
): [number, number] | null => {
  let best: [number, number] | null = null;
  let runStart: number | null = null;
  for (let t = from; t <= to; t += STEP) {
    const good = t < to && ok(t);
    if (good && runStart === null) runStart = t;
    if (!good && runStart !== null) {
      if (!best || t - runStart > best[1] - best[0]) best = [runStart, t];
      runStart = null;
    }
  }
  return best;
};

const within = (zone: string, ms: number, hours: { from: number; to: number }): boolean => {
  const h = localHour(zone, ms);
  return h >= hours.from && h < hours.to;
};

/**
 * For each local day of each stay away from home, the longest window when it is between
 * 08:00 and 21:00 both at home and where you are. Falls back to 07:00-23:00 (stretch) when
 * there is none, and skips the day when even that fails.
 */
export const callWindows = (plan: Plan): CallWindow[] => {
  const home = plan.home.zone;
  const out: CallWindow[] = [];
  for (const stay of plan.stays) {
    const zone = stay.place.zone;
    if (offsetMinutes(zone, stay.start) === offsetMinutes(home, stay.start)) continue;
    for (const midnight of localMidnights(zone, stay.start, stay.end)) {
      const next = zonedToUtc(
        { ...wallClock(zone, midnight + DAY + 2 * HOUR), hour: 0, minute: 0 },
        zone,
      );
      const from = Math.max(midnight, stay.start);
      const to = Math.min(next, stay.end);
      if (to - from < HOUR) continue;
      const normal = longestRun(
        from,
        to,
        (t) => within(home, t, CALL_HOURS) && within(zone, t, CALL_HOURS),
      );
      const run =
        normal ??
        longestRun(
          from,
          to,
          (t) => within(home, t, STRETCH_HOURS) && within(zone, t, STRETCH_HOURS),
        );
      if (run)
        out.push({
          place: stay.place,
          day: midnight,
          start: run[0],
          end: run[1],
          stretch: !normal,
        });
    }
  }
  return out;
};

/** Hours `zone` is ahead of `home` at `ms`, folded into -12..12 (16 ahead is 8 behind). */
export const shiftHours = (home: string, zone: string, ms: number): number => {
  let diff = (offsetMinutes(zone, ms) - offsetMinutes(home, ms)) / 60;
  while (diff > 12) diff -= 24;
  while (diff <= -12) diff += 24;
  return diff;
};

export interface JetLagStep {
  label: string; // "3 days before", "Travel day", "On arrival"
  day: number; // an instant on that day
  bed: string; // in home time before travel, local time after
  wake: string;
  note: string;
}

export interface JetLagPlan {
  destination: Place;
  hours: number; // signed, + is east
  steps: JetLagStep[];
}

const USUAL_BED = 23;
const USUAL_WAKE = 7;

const hourLabel = (h: number): string => {
  const x = ((h % 24) + 24) % 24;
  const whole = Math.floor(x);
  const mins = Math.round((x - whole) * 60);
  const h12 = whole % 12 === 0 ? 12 : whole % 12;
  return `${h12}:${String(mins).padStart(2, "0")} ${whole < 12 ? "am" : "pm"}`;
};

/**
 * A simple pre-trip shift for the first long-haul stay (5+ hours from home, else 3+): move sleep an hour a
 * day toward the destination for up to 3 days, then switch to local time on arrival. General
 * guidance, not medical advice.
 */
export const jetLagPlan = (plan: Plan): JetLagPlan | null => {
  const size = (s: Stay): number => Math.abs(shiftHours(plan.home.zone, s.place.zone, s.start));
  const target = plan.stays.find((s) => size(s) >= 5) ?? plan.stays.find((s) => size(s) >= 3);
  const firstFlight = plan.flights[0];
  if (!target || !firstFlight) return null;
  const hours = shiftHours(plan.home.zone, target.place.zone, target.start);
  const days = Math.min(3, Math.round(Math.abs(hours)));
  const dir = hours > 0 ? -1 : 1; // east: earlier; west: later
  const steps: JetLagStep[] = [];
  for (let i = days; i >= 1; i--) {
    const shift = dir * (days - i + 1);
    steps.push({
      label: `${i} day${i === 1 ? "" : "s"} before`,
      day: firstFlight.depart - i * DAY,
      bed: hourLabel(USUAL_BED + shift),
      wake: hourLabel(USUAL_WAKE + shift),
      note:
        dir < 0
          ? "Bright light soon after waking; dim the evening."
          : "Light in the evening; keep mornings dim.",
    });
  }
  steps.push({
    label: "Travel day",
    day: firstFlight.depart,
    bed: hourLabel(USUAL_BED + dir * days),
    wake: hourLabel(USUAL_WAKE + dir * days),
    note: `Set your watch to ${target.place.label} time when you board. Sleep on the plane only if it's night there.`,
  });
  steps.push({
    label: "On arrival",
    day: target.start,
    bed: hourLabel(USUAL_BED),
    wake: hourLabel(USUAL_WAKE),
    note: `Live on ${target.place.label} time: daylight outside, meals at local hours, nap 20 minutes at most.`,
  });
  return { destination: target.place, hours, steps };
};
