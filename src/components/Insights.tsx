import { FaMoon, FaPhone } from "react-icons/fa";
import type { Plan } from "../lib/trip.ts";
import { CALL_HOURS, callWindows, jetLagPlan } from "../lib/trip.ts";
import { clockLabel, dayLabel } from "../lib/tz.ts";

const card =
  "rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-ultra-dark-mode p-5";

/** The best call windows between home and wherever you are, day by day. */
export function CallWindows({ plan }: { plan: Plan }) {
  const windows = callWindows(plan);
  const home = plan.home;
  return (
    <section className={card} aria-labelledby="calls-heading">
      <h2 id="calls-heading" className="font-jost text-xl font-bold flex items-center gap-2">
        <FaPhone aria-hidden="true" className="text-emerald-600" /> Best times to call home
      </h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        When it&apos;s between {CALL_HOURS.from}:00 and {CALL_HOURS.to}:00 both where you are and in{" "}
        {home.label}.
      </p>
      {windows.length === 0 ? (
        <p className="mt-4 text-sm">No stays away from home&apos;s time zone yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {windows.map((w) => (
            <li key={w.start} className="py-2 grid grid-cols-[6.5rem_1fr] gap-x-3 text-sm">
              <span className="font-semibold">{dayLabel(w.place.zone, w.day)}</span>
              <span>
                <span className="font-semibold">
                  {clockLabel(w.place.zone, w.start)}–{clockLabel(w.place.zone, w.end)}
                </span>{" "}
                in {w.place.label}
                <span className="block text-slate-600 dark:text-slate-400">
                  = {clockLabel(home.zone, w.start)}–{clockLabel(home.zone, w.end)} at home
                  {w.stretch && (
                    <span className="ml-2 rounded bg-amber-100 dark:bg-amber-900/50 px-1.5 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
                      early or late
                    </span>
                  )}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** A simple shift-your-sleep plan for the first long-haul stay. */
export function JetLag({ plan }: { plan: Plan }) {
  const jet = jetLagPlan(plan);
  return (
    <section className={card} aria-labelledby="jet-heading">
      <h2 id="jet-heading" className="font-jost text-xl font-bold flex items-center gap-2">
        <FaMoon aria-hidden="true" className="text-indigo-500" /> Jet-lag plan
      </h2>
      {!jet ? (
        <p className="mt-2 text-sm">
          No stop is 3 or more hours from home, so there&apos;s nothing to shift.
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {jet.destination.label} is {Math.abs(jet.hours)} hours{" "}
            {jet.hours > 0 ? "ahead of" : "behind"} {plan.home.label}. Move your sleep an hour a day{" "}
            {jet.hours > 0 ? "earlier" : "later"} before you go.
          </p>
          <ol className="mt-4 space-y-2">
            {jet.steps.map((s) => {
              const zone = s.label === "On arrival" ? jet.destination.zone : plan.home.zone;
              return (
                <li
                  key={s.label}
                  className="rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-sm"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-semibold">
                      {s.label}{" "}
                      <span className="font-normal text-slate-500 dark:text-slate-400">
                        · {dayLabel(zone, s.day)}
                      </span>
                    </span>
                    <span className="font-roboto-slab">
                      bed {s.bed} · up {s.wake}
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {" "}
                        ({s.label === "On arrival" ? `${jet.destination.label} time` : "home time"})
                      </span>
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400">{s.note}</p>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            General guidance, not medical advice. Shift less if your schedule won&apos;t allow it.
          </p>
        </>
      )}
    </section>
  );
}
