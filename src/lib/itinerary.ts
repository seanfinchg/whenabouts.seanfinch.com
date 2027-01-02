// The itinerary model and the paste-text parser.
// A trip is a home place plus flights; each flight's times are wall-clock times in its own
// departure and arrival zones, as printed on a boarding pass.
//
// Paste syntax, legs separated by ";" or new lines:
//   SFO Mon 9:00 → JFK Mon 17:30; JFK Wed 8:00 -> LHR Wed 20:00
// A place is a city, an IATA code or an IANA zone. A date is optional: YYYY-MM-DD, a weekday
// (the next one on or after the previous date), "Mar 8" or "8 Mar". A time is 9:00, 17:30,
// 9am or 9:15 pm, with an optional "+1" for the next day. An arrival with no date that would
// land before its departure is taken as the next day.
import { lookupPlace } from "./cities.ts";
import type { Place } from "./cities.ts";
import { DAY, formatLocal, parseLocal, wallClock, zonedToUtc } from "./tz.ts";
import type { LocalDateTime } from "./tz.ts";

export interface Flight {
  from: Place;
  to: Place;
  depart: string; // "2027-03-08T07:00", local to from.zone
  arrive: string; // local to to.zone
}

export interface Trip {
  home: Place;
  flights: Flight[];
}

export interface ParseError {
  leg: number; // 1-based
  text: string;
  message: string;
}

export interface ParseResult {
  flights: Flight[];
  errors: ParseError[];
}

const WEEKDAY_NAMES = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const MONTH_NAMES = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];

const DATE_RE =
  /(\d{4}-\d{2}-\d{2})|((?:sun|mon|tue|wed|thu|fri|sat)[a-z]*\.?)|((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2})|(\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?)/
    .source;
const TIME_RE = /(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?\s*(?:\+(\d))?/.source;
const SIDE_RE = new RegExp(`^(.+?)\\s+(?:(?:${DATE_RE})\\s+)?${TIME_RE}$`, "i");

interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

const addDays = (d: CalendarDate, n: number): CalendarDate => {
  const x = new Date(Date.UTC(d.year, d.month - 1, d.day + n));
  return { year: x.getUTCFullYear(), month: x.getUTCMonth() + 1, day: x.getUTCDate() };
};

const weekdayOf = (d: CalendarDate): number =>
  new Date(Date.UTC(d.year, d.month - 1, d.day)).getUTCDay();

const compareDates = (a: CalendarDate, b: CalendarDate): number =>
  Date.UTC(a.year, a.month - 1, a.day) - Date.UTC(b.year, b.month - 1, b.day);

const monthIndex = (word: string): number => MONTH_NAMES.indexOf(word.slice(0, 3).toLowerCase());

interface Side {
  place: Place;
  time: LocalDateTime;
  hadDate: boolean;
}

/** Parse one side ("JFK Wed 8:00"), moving the date cursor forward. */
const parseSide = (
  raw: string,
  cursor: CalendarDate,
): { side: Side; cursor: CalendarDate } | string => {
  const m = SIDE_RE.exec(raw.trim());
  if (!m) return `Can't read "${raw.trim()}". Try "LHR Wed 20:00".`;
  const [, placeRaw = "", iso, weekday, monthDay, dayMonth, hourText = "", minText, ampm, plus] = m;
  const place = lookupPlace(placeRaw);
  if (!place) return `Unknown place "${placeRaw.trim()}". Use a city, airport code or zone.`;

  let date = cursor;
  let hadDate = true;
  if (iso) {
    const parsed = parseLocal(`${iso}T00:00`);
    if (!parsed) return `Bad date "${iso}".`;
    date = parsed;
  } else if (weekday) {
    const want = WEEKDAY_NAMES.indexOf(weekday.slice(0, 3).toLowerCase());
    date = addDays(cursor, (want - weekdayOf(cursor) + 7) % 7);
  } else if (monthDay || dayMonth) {
    const text = (monthDay ?? dayMonth ?? "").replace(".", "");
    const word = /[a-z]+/i.exec(text)?.[0] ?? "";
    const num = Number(/\d+/.exec(text)?.[0] ?? "0");
    date = { year: cursor.year, month: monthIndex(word) + 1, day: num };
    if (compareDates(date, cursor) < 0) date = { ...date, year: date.year + 1 };
  } else {
    hadDate = false;
  }

  let hour = Number(hourText);
  const minute = Number(minText ?? "0");
  const meridiem = ampm?.toLowerCase().replace(/\./g, "");
  if (meridiem) {
    if (hour < 1 || hour > 12) return `Bad time "${hourText}${ampm ?? ""}".`;
    hour = (hour % 12) + (meridiem === "pm" ? 12 : 0);
  }
  if (hour > 23 || minute > 59) return `Bad time "${hourText}:${minText ?? "00"}".`;
  if (plus) {
    date = addDays(date, Number(plus));
    hadDate = true;
  }

  return {
    side: { place, time: { ...date, hour, minute }, hadDate },
    cursor: date,
  };
};

const ARROW = /\s*(?:→|->|=>|–>|—>|\bto\b)\s*/i;

/** Parse pasted text. `anchor` ("2027-03-08") is the date a leading weekday counts from. */
export const parseItinerary = (text: string, anchor: string): ParseResult => {
  const flights: Flight[] = [];
  const errors: ParseError[] = [];
  const start = parseLocal(`${anchor}T00:00`);
  let cursor: CalendarDate = start ?? { year: 2027, month: 1, day: 1 };

  const legs = text
    .split(/[;\n]/)
    .map((s) => s.trim())
    .filter((s) => s !== "");

  legs.forEach((leg, i) => {
    const fail = (message: string) => {
      errors.push({ leg: i + 1, text: leg, message });
    };
    const halves = leg.split(ARROW);
    if (halves.length !== 2) {
      fail('Each leg needs one arrow: "SFO Mon 9:00 → JFK Mon 17:30".');
      return;
    }
    const [left = "", right = ""] = halves;
    const dep = parseSide(left, cursor);
    if (typeof dep === "string") {
      fail(dep);
      return;
    }
    const arr = parseSide(right, dep.cursor);
    if (typeof arr === "string") {
      fail(arr);
      return;
    }
    let arrive = arr.side.time;
    const departMs = zonedToUtc(dep.side.time, dep.side.place.zone);
    let arriveMs = zonedToUtc(arrive, arr.side.place.zone);
    if (!arr.side.hadDate && arriveMs <= departMs) {
      arrive = { ...arrive, ...addDays(arrive, 1) };
      arriveMs = zonedToUtc(arrive, arr.side.place.zone);
    }
    if (arriveMs <= departMs) {
      fail("Arrives before it departs. Check the dates.");
      return;
    }
    if (arriveMs - departMs > 2 * DAY) {
      fail("That flight is over 48 hours. Check the dates.");
      return;
    }
    flights.push({
      from: dep.side.place,
      to: arr.side.place,
      depart: formatLocal(dep.side.time),
      arrive: formatLocal(arrive),
    });
    cursor = { year: arrive.year, month: arrive.month, day: arrive.day };
  });

  return { flights, errors };
};

/** Departure and arrival instants of a flight, or null if its times are malformed. */
export const flightTimes = (f: Flight): { depart: number; arrive: number } | null => {
  const d = parseLocal(f.depart);
  const a = parseLocal(f.arrive);
  if (!d || !a) return null;
  return { depart: zonedToUtc(d, f.from.zone), arrive: zonedToUtc(a, f.to.zone) };
};

/** A place as paste text: the label if it resolves back to the same zone, else the zone. */
const placeText = (p: Place): string => (lookupPlace(p.label)?.zone === p.zone ? p.label : p.zone);

/** The trip's flights as paste text with full dates, which parses back to the same flights. */
export const flightsToText = (flights: readonly Flight[]): string =>
  flights
    .map((f) => {
      const d = f.depart.replace("T", " ");
      const a = f.arrive.replace("T", " ");
      return `${placeText(f.from)} ${d} → ${placeText(f.to)} ${a}`;
    })
    .join("\n");

/** The local calendar date ("2027-03-08") of an instant in a zone. */
export const localDate = (zone: string, ms: number): string => {
  const w = wallClock(zone, ms);
  return formatLocal({ ...w, hour: 0, minute: 0 }).slice(0, 10);
};
