// Time-zone maths on the browser's Intl API only. All instants are UTC milliseconds.

export interface WallClock {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number; // 0-23
  minute: number;
  weekday: number; // 0 = Sunday
}

const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const formatters = new Map<string, Intl.DateTimeFormat>();
const formatter = (zone: string): Intl.DateTimeFormat => {
  let f = formatters.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      weekday: "short",
    });
    formatters.set(zone, f);
  }
  return f;
};

/** The wall-clock reading in `zone` at instant `ms`. */
export const wallClock = (zone: string, ms: number): WallClock => {
  const parts: Record<string, string> = {};
  for (const p of formatter(zone).formatToParts(new Date(ms))) parts[p.type] = p.value;
  const num = (k: string): number => Number(parts[k] ?? "0");
  return {
    year: num("year"),
    month: num("month"),
    day: num("day"),
    hour: num("hour") % 24,
    minute: num("minute"),
    weekday: WEEKDAYS.indexOf((parts["weekday"] ?? "Sun") as (typeof WEEKDAYS)[number]),
  };
};

/** Minutes the zone is ahead of UTC at instant `ms` (London summer: 60, San Francisco: -480). */
export const offsetMinutes = (zone: string, ms: number): number => {
  const w = wallClock(zone, ms);
  const asUtc = Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute);
  return Math.round((asUtc - Math.floor(ms / MINUTE) * MINUTE) / MINUTE);
};

export interface LocalDateTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

/**
 * The instant a wall-clock time happens in `zone`. Tries the offsets a day either side (which
 * covers any DST change in between) and keeps the candidate whose wall clock matches. An
 * ambiguous fall-back time takes the earlier instant; a time a spring-forward skips lands an
 * hour later, as clocks do.
 */
export const zonedToUtc = (t: LocalDateTime, zone: string): number => {
  const naive = Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute);
  const candidates = [
    naive - offsetMinutes(zone, naive - DAY) * MINUTE,
    naive - offsetMinutes(zone, naive + DAY) * MINUTE,
  ];
  const matching = candidates.filter((ms) => {
    const w = wallClock(zone, ms);
    return w.day === t.day && w.hour === t.hour && w.minute === t.minute;
  });
  return matching.length > 0 ? Math.min(...matching) : Math.max(...candidates);
};

/** "2027-03-08T09:00" -> parts, or null if malformed. */
export const parseLocal = (s: string): LocalDateTime | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{1,2}):(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi] = m.map(Number) as [number, number, number, number, number, number];
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) return null;
  return { year: y, month: mo, day: d, hour: h, minute: mi };
};

const pad = (n: number): string => String(n).padStart(2, "0");

/** Parts -> "2027-03-08T09:00". */
export const formatLocal = (t: LocalDateTime): string =>
  `${t.year}-${pad(t.month)}-${pad(t.day)}T${pad(t.hour)}:${pad(t.minute)}`;

/** The local wall clock at `ms` as "2027-03-08T09:00". */
export const localIso = (zone: string, ms: number): string => formatLocal(wallClock(zone, ms));

/** "3:10 am" style. */
export const clockLabel = (zone: string, ms: number): string => {
  const { hour, minute } = wallClock(zone, ms);
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${pad(minute)} ${hour < 12 ? "am" : "pm"}`;
};

/** "Tue 9 Mar" style. */
export const dayLabel = (zone: string, ms: number): string => {
  const w = wallClock(zone, ms);
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${WEEKDAYS[w.weekday] ?? ""} ${w.day} ${months[w.month - 1] ?? ""}`;
};

/** Local hour as a fraction (9:30 -> 9.5). */
export const localHour = (zone: string, ms: number): number => {
  const { hour, minute } = wallClock(zone, ms);
  return hour + minute / 60;
};

/** Night is 22:00 to 07:00 local. */
export const isNight = (zone: string, ms: number): boolean => {
  const h = localHour(zone, ms);
  return h >= 22 || h < 7;
};

/** "UTC+5:30" style. */
export const offsetLabel = (zone: string, ms: number): string => {
  const off = offsetMinutes(zone, ms);
  const sign = off < 0 ? "-" : "+";
  const abs = Math.abs(off);
  const mins = abs % 60;
  return `UTC${sign}${Math.floor(abs / 60)}${mins ? `:${pad(mins)}` : ""}`;
};

/** Local midnights (as instants) in `zone` between start and end, inclusive of the first. */
export const localMidnights = (zone: string, start: number, end: number): number[] => {
  const out: number[] = [];
  const w = wallClock(zone, start);
  let y = w.year;
  let mo = w.month;
  let d = w.day;
  for (let i = 0; i < 400; i++) {
    const ms = zonedToUtc({ year: y, month: mo, day: d, hour: 0, minute: 0 }, zone);
    if (ms > end) break;
    out.push(ms);
    const next = new Date(Date.UTC(y, mo - 1, d + 1));
    y = next.getUTCFullYear();
    mo = next.getUTCMonth() + 1;
    d = next.getUTCDate();
  }
  return out;
};

/** Spans of local night (22:00-07:00) in `zone` that overlap [start, end]. */
export const nightSpans = (zone: string, start: number, end: number): [number, number][] => {
  const spans: [number, number][] = [];
  for (const midnight of localMidnights(zone, start - DAY, end + DAY)) {
    const w = wallClock(zone, midnight);
    const date = { year: w.year, month: w.month, day: w.day };
    const from = zonedToUtc({ ...date, hour: 22, minute: 0 }, zone);
    const nextDay = new Date(Date.UTC(w.year, w.month - 1, w.day + 1));
    const to = zonedToUtc(
      {
        year: nextDay.getUTCFullYear(),
        month: nextDay.getUTCMonth() + 1,
        day: nextDay.getUTCDate(),
        hour: 7,
        minute: 0,
      },
      zone,
    );
    if (to > start && from < end) spans.push([Math.max(from, start), Math.min(to, end)]);
  }
  return spans;
};
