import { useState } from "react";
import { FaLink, FaPlus, FaTrash } from "react-icons/fa";
import { CITIES, lookupPlace } from "../lib/cities.ts";
import { flightTimes, parseItinerary } from "../lib/itinerary.ts";
import type { Flight, ParseError, Trip } from "../lib/itinerary.ts";
import { HOUR } from "../lib/tz.ts";

const input =
  "w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-fuchsia-500";
const button =
  "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-fuchsia-500";
const primary = `${button} bg-fuchsia-600 text-white hover:bg-fuchsia-700`;
const secondary = `${button} border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800`;

type Props = {
  trip: Trip;
  onChange: (trip: Trip) => void;
  onLoadExample: () => void;
  onClear: () => void;
  shareUrl: string;
};

const fmtLocal = (s: string): string => s.replace("T", " ");

function ItineraryEditor({ trip, onChange, onLoadExample, onClear, shareUrl }: Props) {
  const [homeText, setHomeText] = useState(trip.home.label);
  const [text, setText] = useState("");
  const [anchor, setAnchor] = useState(() => new Date().toISOString().slice(0, 10));
  const [errors, setErrors] = useState<ParseError[]>([]);
  const [copied, setCopied] = useState(false);
  const [leg, setLeg] = useState({ from: "", depart: "", to: "", arrive: "" });
  const [legError, setLegError] = useState("");

  const homeMatch = lookupPlace(homeText);

  const readText = () => {
    const result = parseItinerary(text, anchor);
    setErrors(result.errors);
    if (result.flights.length > 0) {
      onChange({ ...trip, flights: [...trip.flights, ...result.flights] });
      if (result.errors.length === 0) setText("");
    }
  };

  const addLeg = () => {
    const from = lookupPlace(leg.from);
    const to = lookupPlace(leg.to);
    if (!from || !to) {
      setLegError(
        `Unknown place "${!from ? leg.from : leg.to}". Use a city, airport code or zone.`,
      );
      return;
    }
    const flight: Flight = { from, to, depart: leg.depart, arrive: leg.arrive };
    const t = flightTimes(flight);
    if (!t || t.arrive <= t.depart) {
      setLegError("Add both times, with the arrival after the departure.");
      return;
    }
    setLegError("");
    onChange({ ...trip, flights: [...trip.flights, flight] });
    setLeg({ from: to.label, depart: "", to: "", arrive: "" });
  };

  const copy = () => {
    void navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
      }, 2000);
    });
  };

  const sorted = [...trip.flights].sort(
    (a, b) => (flightTimes(a)?.depart ?? 0) - (flightTimes(b)?.depart ?? 0),
  );

  return (
    <section
      className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-ultra-dark-mode p-5"
      aria-labelledby="itinerary-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="itinerary-heading" className="font-jost text-xl font-bold">
          Your itinerary
        </h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={primary} onClick={onLoadExample}>
            Load example
          </button>
          <button
            type="button"
            className={secondary}
            onClick={copy}
            disabled={trip.flights.length === 0}
          >
            <FaLink aria-hidden="true" /> {copied ? "Copied" : "Copy share link"}
          </button>
          <button type="button" className={secondary} onClick={onClear}>
            Clear
          </button>
        </div>
      </div>

      <datalist id="places">
        {CITIES.map((c) => (
          <option key={c.name} value={c.name}>
            {c.codes.join(" ")} · {c.country}
          </option>
        ))}
      </datalist>

      <label className="mt-4 block text-sm font-semibold" htmlFor="home">
        Home
      </label>
      <div className="mt-1 flex flex-wrap items-center gap-3">
        <input
          id="home"
          className={`${input} max-w-xs`}
          list="places"
          value={homeText}
          onChange={(e) => {
            setHomeText(e.target.value);
            const p = lookupPlace(e.target.value);
            if (p) onChange({ ...trip, home: p });
          }}
        />
        <span className="text-sm text-slate-600 dark:text-slate-400">
          {homeMatch ? homeMatch.zone : "Type a city, airport code or zone"}
        </span>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div>
          <label className="block text-sm font-semibold" htmlFor="paste">
            Paste legs
          </label>
          <textarea
            id="paste"
            className={`${input} mt-1 h-28 font-mono text-sm`}
            placeholder={"SFO Mon 9:00 → JFK Mon 17:30\nJFK Wed 8:00 → LHR Wed 20:00"}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
            }}
          />
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              className={primary}
              onClick={readText}
              disabled={text.trim() === ""}
            >
              Add these legs
            </button>
            <label className="text-sm flex items-center gap-2">
              Weekdays from
              <input
                type="date"
                className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-1"
                value={anchor}
                onChange={(e) => {
                  setAnchor(e.target.value);
                }}
              />
            </label>
          </div>
          {errors.length > 0 && (
            <ul className="mt-2 text-sm text-rose-700 dark:text-rose-300" role="alert">
              {errors.map((e) => (
                <li key={e.leg}>
                  Leg {e.leg}: {e.message}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <span className="block text-sm font-semibold">Or add one leg</span>
          <div className="mt-1 grid grid-cols-2 gap-2">
            <input
              className={input}
              list="places"
              placeholder="From"
              aria-label="From"
              value={leg.from}
              onChange={(e) => {
                setLeg({ ...leg, from: e.target.value });
              }}
            />
            <input
              className={input}
              type="datetime-local"
              aria-label="Departs (local time)"
              value={leg.depart}
              onChange={(e) => {
                setLeg({ ...leg, depart: e.target.value });
              }}
            />
            <input
              className={input}
              list="places"
              placeholder="To"
              aria-label="To"
              value={leg.to}
              onChange={(e) => {
                setLeg({ ...leg, to: e.target.value });
              }}
            />
            <input
              className={input}
              type="datetime-local"
              aria-label="Arrives (local time)"
              value={leg.arrive}
              onChange={(e) => {
                setLeg({ ...leg, arrive: e.target.value });
              }}
            />
          </div>
          <button type="button" className={`${secondary} mt-2`} onClick={addLeg}>
            <FaPlus aria-hidden="true" /> Add leg
          </button>
          {legError && (
            <p className="mt-2 text-sm text-rose-700 dark:text-rose-300" role="alert">
              {legError}
            </p>
          )}
        </div>
      </div>

      {sorted.length > 0 && (
        <ol className="mt-5 divide-y divide-slate-100 dark:divide-slate-800 text-sm">
          {sorted.map((f) => {
            const t = flightTimes(f);
            const hours = t ? (t.arrive - t.depart) / HOUR : 0;
            return (
              <li
                key={`${f.from.zone}-${f.depart}`}
                className="py-2 flex items-center justify-between gap-3"
              >
                <span>
                  <span className="font-semibold">
                    {f.from.label} → {f.to.label}
                  </span>
                  <span className="block text-slate-600 dark:text-slate-400 font-mono text-xs">
                    {fmtLocal(f.depart)} → {fmtLocal(f.arrive)} · {Math.floor(hours)}h{" "}
                    {Math.round((hours % 1) * 60)}m
                  </span>
                </span>
                <button
                  type="button"
                  className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label={`Remove ${f.from.label} to ${f.to.label}`}
                  onClick={() => {
                    onChange({ ...trip, flights: trip.flights.filter((x) => x !== f) });
                  }}
                >
                  <FaTrash aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export default ItineraryEditor;
