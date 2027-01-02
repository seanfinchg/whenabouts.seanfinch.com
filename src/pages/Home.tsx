import { useEffect, useMemo, useState } from "react";
import { FaClock } from "react-icons/fa";
import ItineraryEditor from "../components/ItineraryEditor";
import { CallWindows, JetLag } from "../components/Insights";
import Timeline from "../components/Timeline";
import {
  EXAMPLE_ANCHOR,
  EXAMPLE_HOME,
  EXAMPLE_TEXT,
  EXAMPLE_TITLE,
} from "../fixtures/example-trip.ts";
import { lookupPlace } from "../lib/cities.ts";
import { parseItinerary } from "../lib/itinerary.ts";
import type { Trip } from "../lib/itinerary.ts";
import { defaultNow, planTrip, whereabouts } from "../lib/trip.ts";
import type { Plan } from "../lib/trip.ts";
import { HOUR, clockLabel, dayLabel, isNight } from "../lib/tz.ts";
import { loadSavedTrip, saveTrip, tripFromSearch, tripToSearch } from "../state/share.ts";

const browserZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;

const emptyTrip = (): Trip => ({
  home: lookupPlace(browserZone()) ?? { label: "UTC", zone: "UTC" },
  flights: [],
});

const exampleTrip = (): Trip => {
  const home = lookupPlace(EXAMPLE_HOME) ?? emptyTrip().home;
  return { home, flights: parseItinerary(EXAMPLE_TEXT, EXAMPLE_ANCHOR).flights };
};

// The URL wins over localStorage, so a shared link always shows the shared trip.
const initialTrip = (): Trip =>
  tripFromSearch(window.location.search) ?? loadSavedTrip() ?? emptyTrip();

function Home() {
  const [trip, setTrip] = useState<Trip>(initialTrip);
  const [version, setVersion] = useState(0);
  const plan = useMemo(() => planTrip(trip), [trip]);
  const [scrub, setScrub] = useState<number | null>(null);

  useEffect(() => {
    document.title = "Whenabouts • seanfinch.com";
  }, []);

  useEffect(() => {
    saveTrip(trip.flights.length > 0 ? trip : null);
    const search = trip.flights.length > 0 ? tripToSearch(trip) : "";
    window.history.replaceState(null, "", `${window.location.pathname}${search}`);
  }, [trip]);

  const update = (next: Trip) => {
    setTrip(next);
    setScrub(null);
  };
  const reset = (next: Trip) => {
    update(next);
    setVersion((v) => v + 1);
  };

  const shareUrl = `${window.location.origin}${window.location.pathname}${trip.flights.length > 0 ? tripToSearch(trip) : ""}`;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16">
      <header className="pt-10 pb-6 text-center">
        <h1 className="font-jost text-5xl md:text-7xl font-extrabold tracking-tight">Whenabouts</h1>
        <p className="mt-3 font-jost text-lg md:text-2xl text-slate-600 dark:text-slate-300">
          Paste a trip. See every clock, find time to call home, and land less tired.
        </p>
      </header>

      <div className="space-y-6">
        <ItineraryEditor
          key={version}
          trip={trip}
          onChange={update}
          onLoadExample={() => {
            reset(exampleTrip());
          }}
          onClear={() => {
            reset({ home: trip.home, flights: [] });
          }}
          shareUrl={shareUrl}
        />

        {plan ? (
          <TripView plan={plan} scrub={scrub} onScrub={setScrub} isExample={isExampleTrip(trip)} />
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-600 p-8 text-center text-slate-600 dark:text-slate-400">
            Add a leg or press <span className="font-semibold">Load example</span> to see the
            timeline.
          </p>
        )}
      </div>
    </div>
  );
}

const isExampleTrip = (trip: Trip): boolean =>
  JSON.stringify(trip.flights) === JSON.stringify(exampleTrip().flights);

type TripViewProps = {
  plan: Plan;
  scrub: number | null;
  onScrub: (ms: number) => void;
  isExample: boolean;
};

function TripView({ plan, scrub, onScrub, isExample }: TripViewProps) {
  const [realNow] = useState(() => Date.now());
  const now = scrub ?? defaultNow(plan, realNow);
  const min = plan.start - 6 * HOUR;
  const max = plan.end + 6 * HOUR;
  const where = whereabouts(plan, now);
  const homeNight = isNight(plan.home.zone, now);

  let status: string;
  let localZone: string;
  switch (where.kind) {
    case "before":
      status = `Getting ready in ${where.place.label}`;
      localZone = where.place.zone;
      break;
    case "air":
      status = `In the air, ${where.flight.from.label} → ${where.flight.to.label}`;
      localZone = where.flight.to.zone;
      break;
    case "stay":
      status = `In ${where.place.label}`;
      localZone = where.place.zone;
      break;
    case "after":
      status = `Back in ${where.place.label}`;
      localZone = where.place.zone;
      break;
  }

  return (
    <>
      <section
        className="rounded-2xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 text-white p-5 shadow-lg"
        aria-label="You are here"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-wider opacity-80 flex items-center gap-2">
              <FaClock aria-hidden="true" /> You are here
              {isExample && (
                <span className="normal-case tracking-normal opacity-90">· {EXAMPLE_TITLE}</span>
              )}
            </p>
            <p className="font-jost text-2xl md:text-3xl font-bold">{status}</p>
            <p className="mt-1 text-base">
              {dayLabel(localZone, now)}, {clockLabel(localZone, now)} local
            </p>
          </div>
          <p
            className={`rounded-xl px-4 py-2 font-jost text-lg md:text-xl font-bold ${homeNight ? "bg-indigo-950/60" : "bg-white/20"}`}
          >
            It&apos;s {clockLabel(plan.home.zone, now)} at home
            {homeNight && (
              <span className="block text-sm font-normal">They&apos;re probably asleep.</span>
            )}
          </p>
        </div>
        <label className="mt-4 block text-sm" htmlFor="scrub">
          Drag through the trip
        </label>
        <input
          id="scrub"
          type="range"
          className="mt-1 w-full accent-white"
          min={min}
          max={max}
          step={15 * 60_000}
          value={now}
          onChange={(e) => {
            onScrub(Number(e.target.value));
          }}
        />
      </section>

      <Timeline plan={plan} now={now} />

      <div className="grid gap-6 md:grid-cols-2">
        <CallWindows plan={plan} />
        <JetLag plan={plan} />
      </div>
    </>
  );
}

export default Home;
