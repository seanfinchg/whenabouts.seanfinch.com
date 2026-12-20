import { useEffect, useMemo, useRef, useState } from "react";
import { FaPlane, FaSearchMinus, FaSearchPlus } from "react-icons/fa";
import type { Plan } from "../lib/trip.ts";
import { homeMarkers } from "../lib/trip.ts";
import {
  HOUR,
  clockLabel,
  dayLabel,
  isNight,
  localMidnights,
  nightSpans,
  offsetLabel,
  wallClock,
  zonedToUtc,
} from "../lib/tz.ts";

const ZOOMED = 14; // px per hour when zoomed in
const MIN_FIT = 4; // the fitted view never squeezes below this
const LANE = 76; // lane height in px
const LABEL_W = 132;
const PAD = 8 * HOUR;

type Props = {
  plan: Plan;
  now: number;
};

/** One horizontal lane per time zone, home pinned on top, with a "you are here" band. */
function Timeline({ plan, now }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const [zoomed, setZoomed] = useState(false);
  const [viewW, setViewW] = useState(1000);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      setViewW(el.clientWidth);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, []);
  const from = Math.floor((plan.start - PAD) / HOUR) * HOUR;
  const to = Math.ceil((plan.end + PAD) / HOUR) * HOUR;
  const hoursShown = (to - from) / HOUR;
  const pxPerHour = zoomed ? ZOOMED : Math.max(MIN_FIT, (viewW - LABEL_W - 2) / hoursShown);
  const width = hoursShown * pxPerHour;
  const x = (ms: number): number => ((ms - from) / HOUR) * pxPerHour;
  const laneIndex = (zone: string): number => plan.lanes.findIndex((l) => l.zone === zone);
  const markers = useMemo(() => homeMarkers(plan), [plan]);

  // Keep the now band in view: scroll so it sits about a third of the way in.
  const nowX = x(now);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const visible = el.clientWidth - LABEL_W;
    const left = el.scrollLeft;
    if (nowX < left + 40 || nowX > left + visible - 40) {
      el.scrollTo({ left: Math.max(0, nowX - visible / 3), behavior: "smooth" });
    }
  }, [nowX]);

  const height = plan.lanes.length * LANE;

  return (
    <div className="relative rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-ultra-dark-mode overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-2 border-b border-slate-200 dark:border-slate-700">
        <h2 className="font-jost text-lg font-bold">Every clock, the whole trip</h2>
        <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
          <span className="hidden sm:inline-flex items-center gap-1">
            <span className="inline-block h-3 w-4 rounded-sm bg-indigo-950/15 dark:bg-indigo-400/20" />{" "}
            night (10 pm-7 am)
          </span>
          <span className="hidden sm:inline-flex items-center gap-1">
            <span className="inline-block h-3 w-4 rounded-sm bg-rose-600" /> night at home
          </span>
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-600 px-2 py-1 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
            onClick={() => {
              setZoomed((z) => !z);
            }}
          >
            {zoomed ? <FaSearchMinus aria-hidden="true" /> : <FaSearchPlus aria-hidden="true" />}
            {zoomed ? "Whole trip" : "Zoom in"}
          </button>
        </div>
      </div>
      <div ref={scroller} className="overflow-x-auto" data-testid="timeline-scroller">
        <div className="relative flex" style={{ width: width + LABEL_W }}>
          {/* Lane labels stay put while the lanes scroll. */}
          <div
            className="sticky left-0 z-20 shrink-0 bg-white/95 dark:bg-ultra-dark-mode/95 border-r border-slate-200 dark:border-slate-700"
            style={{ width: LABEL_W }}
          >
            {plan.lanes.map((lane) => (
              <div
                key={lane.zone}
                className="flex flex-col justify-center px-3 border-b border-slate-100 dark:border-slate-800"
                style={{ height: LANE }}
              >
                <span
                  className="font-jost font-bold text-sm leading-tight truncate"
                  title={lane.labels.join(", ")}
                >
                  {lane.labels.join(", ")}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {lane.isHome && (
                    <span className="mr-1 rounded bg-emerald-600 px-1 text-[10px] font-bold text-white">
                      HOME
                    </span>
                  )}
                  {offsetLabel(lane.zone, now)}
                </span>
                <span
                  className={`mt-0.5 font-roboto-slab text-base font-semibold ${isNight(lane.zone, now) ? "text-indigo-600 dark:text-indigo-300" : "text-amber-700 dark:text-amber-300"}`}
                >
                  {clockLabel(lane.zone, now)}
                </span>
              </div>
            ))}
          </div>

          <div className="relative shrink-0" style={{ width, height }}>
            {plan.lanes.map((lane, i) => (
              <LaneRow
                key={lane.zone}
                plan={plan}
                zone={lane.zone}
                top={i * LANE}
                from={from}
                to={to}
                x={x}
              />
            ))}

            {/* Flights: a line from the departure lane to the arrival lane. */}
            <svg
              className="absolute inset-0 pointer-events-none"
              width={width}
              height={height}
              aria-hidden="true"
            >
              {plan.flights.map((f) => {
                const y1 = laneIndex(f.from.zone) * LANE + LANE / 2;
                const y2 = laneIndex(f.to.zone) * LANE + LANE / 2;
                return (
                  <g key={`${f.depart}`} className="text-sky-600 dark:text-sky-400">
                    <line
                      x1={x(f.depart)}
                      y1={y1}
                      x2={x(f.arrive)}
                      y2={y2}
                      stroke="currentColor"
                      strokeWidth={2.5}
                      strokeDasharray="6 4"
                    />
                    <circle cx={x(f.depart)} cy={y1} r={4} fill="currentColor" />
                    <circle cx={x(f.arrive)} cy={y2} r={4} fill="currentColor" />
                  </g>
                );
              })}
            </svg>
            {plan.flights.map((f) => {
              const mid = (x(f.depart) + x(f.arrive)) / 2;
              const y = ((laneIndex(f.from.zone) + laneIndex(f.to.zone)) / 2) * LANE + LANE / 2;
              const hours = (f.arrive - f.depart) / HOUR;
              return (
                <div
                  key={`label-${f.depart}`}
                  className="absolute z-10 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 rounded-full bg-sky-600 text-white px-2 py-0.5 text-[11px] font-semibold shadow whitespace-nowrap"
                  style={{ left: mid, top: y }}
                >
                  <FaPlane aria-hidden="true" />
                  {Math.floor(hours)}h {Math.round((hours % 1) * 60)}m
                </div>
              );
            })}

            {/* "It's 3:10 am at home" pins on the home lane. */}
            {markers.map((m, i) => (
              <div
                key={`${m.what}-${m.at}`}
                className={`absolute z-10 -translate-x-1/2 rounded-md px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap shadow ${m.night ? "bg-rose-600 text-white" : "bg-emerald-600 text-white"}`}
                style={{ left: x(m.at), top: i % 2 === 0 ? 3 : 52 }}
                title={`${m.what}: ${m.homeTime} at home`}
              >
                {zoomed ? `${m.what}: ${m.homeTime} at home` : m.homeTime}
              </div>
            ))}

            {/* You are here. */}
            <div
              className="absolute top-0 z-10 pointer-events-none"
              style={{ left: nowX - 1, height, width: 3 }}
              data-testid="now-band"
            >
              <div className="h-full w-full bg-fuchsia-500 shadow-[0_0_14px_4px_rgba(217,70,239,0.45)]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

type LaneProps = {
  plan: Plan;
  zone: string;
  top: number;
  from: number;
  to: number;
  x: (ms: number) => number;
};

function LaneRow({ plan, zone, top, from, to, x }: LaneProps) {
  const nights = nightSpans(zone, from, to);
  const midnights = localMidnights(zone, from, to).filter((m) => m >= from);
  const noons = midnights
    .map((m) => {
      const w = wallClock(zone, m);
      return zonedToUtc({ year: w.year, month: w.month, day: w.day, hour: 12, minute: 0 }, zone);
    })
    .filter((n) => n < to);
  const isHome = zone === plan.home.zone;
  const stays = plan.stays.filter((s) => s.place.zone === zone);
  const first = plan.flights[0];
  const last = plan.flights[plan.flights.length - 1];

  return (
    <div
      className="absolute left-0 right-0 border-b border-slate-100 dark:border-slate-800"
      style={{ top, height: LANE }}
    >
      {nights.map(([a, b]) => (
        <div
          key={a}
          className="absolute top-0 bottom-0 bg-indigo-950/10 dark:bg-indigo-400/10"
          style={{ left: x(a), width: x(b) - x(a) }}
        />
      ))}
      {midnights.map((m) => (
        <div
          key={m}
          className="absolute top-0 bottom-0 border-l border-slate-300 dark:border-slate-600"
          style={{ left: x(m) }}
        >
          <span className="absolute left-1 bottom-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {dayLabel(zone, m)}
          </span>
        </div>
      ))}
      {noons.map((n) => (
        <div
          key={n}
          className="absolute bottom-0 h-2 border-l border-slate-300 dark:border-slate-600"
          style={{ left: x(n) }}
        ></div>
      ))}
      {stays.map((s) => (
        <div
          key={s.start}
          className="absolute rounded-md bg-amber-400/80 dark:bg-amber-400/70 text-amber-950 text-[11px] font-semibold px-2 flex items-center overflow-hidden whitespace-nowrap"
          style={{
            left: x(s.start),
            width: Math.max(4, x(s.end) - x(s.start)),
            top: LANE / 2 - 11,
            height: 22,
          }}
        >
          {s.place.label}
        </div>
      ))}
      {isHome && first && last && (
        <>
          <div
            className="absolute rounded-md bg-emerald-500/30 text-[11px] font-semibold px-2 flex items-center whitespace-nowrap"
            style={{ left: 0, width: x(first.depart), top: LANE / 2 - 11, height: 22 }}
          >
            Home
          </div>
          {last.to.zone === zone && (
            <div
              className="absolute rounded-md bg-emerald-500/30 text-[11px] font-semibold px-2 flex items-center whitespace-nowrap"
              style={{ left: x(last.arrive), right: 0, top: LANE / 2 - 11, height: 22 }}
            >
              Home
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Timeline;
