import assert from "node:assert/strict";
import { test } from "node:test";

import { CITIES, lookupPlace } from "../src/lib/cities.ts";
import { flightsToText, parseItinerary } from "../src/lib/itinerary.ts";
import type { Trip } from "../src/lib/itinerary.ts";
import {
  callWindows,
  defaultNow,
  homeMarkers,
  jetLagPlan,
  planTrip,
  shiftHours,
  whereabouts,
} from "../src/lib/trip.ts";
import { clockLabel, localIso, nightSpans, offsetMinutes, zonedToUtc } from "../src/lib/tz.ts";
import { EXAMPLE_ANCHOR, EXAMPLE_HOME, EXAMPLE_TEXT } from "../src/fixtures/example-trip.ts";

const Z = (iso: string): number => Date.parse(iso);

const exampleTrip = (): Trip => {
  const home = lookupPlace(EXAMPLE_HOME);
  assert.ok(home);
  const { flights, errors } = parseItinerary(EXAMPLE_TEXT, EXAMPLE_ANCHOR);
  assert.deepEqual(errors, []);
  return { home, flights };
};

void test("lookupPlace takes cities, airport codes and zones", () => {
  assert.ok(CITIES.length >= 140);
  assert.deepEqual(lookupPlace("lhr"), { label: "London", zone: "Europe/London" });
  assert.deepEqual(lookupPlace(" new york "), { label: "New York", zone: "America/New_York" });
  assert.deepEqual(lookupPlace("Sao Paulo"), { label: "São Paulo", zone: "America/Sao_Paulo" });
  assert.deepEqual(lookupPlace("Asia/Kolkata"), { label: "Kolkata", zone: "Asia/Kolkata" });
  assert.equal(lookupPlace("Atlantis"), null);
  assert.equal(lookupPlace("Not/AZone"), null);
});

void test("every bundled city zone is known to Intl", () => {
  for (const city of CITIES) assert.ok(lookupPlace(city.zone), city.zone);
});

void test("offsetMinutes follows DST and half-hour zones", () => {
  assert.equal(offsetMinutes("Europe/London", Z("2027-01-15T12:00Z")), 0);
  assert.equal(offsetMinutes("Europe/London", Z("2027-07-15T12:00Z")), 60);
  assert.equal(offsetMinutes("America/Los_Angeles", Z("2027-03-08T12:00Z")), -480);
  assert.equal(offsetMinutes("America/Los_Angeles", Z("2027-03-15T12:00Z")), -420);
  assert.equal(offsetMinutes("Asia/Kolkata", Z("2027-03-08T12:00Z")), 330);
  assert.equal(offsetMinutes("Asia/Kathmandu", Z("2027-03-08T12:00Z")), 345);
});

void test("zonedToUtc handles the London spring-forward and fall-back", () => {
  const at = (day: number, month: number, hour: number, minute: number) =>
    zonedToUtc({ year: 2027, month, day, hour, minute }, "Europe/London");
  assert.equal(at(28, 3, 0, 30), Z("2027-03-28T00:30Z"));
  assert.equal(at(28, 3, 3, 0), Z("2027-03-28T02:00Z"));
  // 01:30 doesn't exist that night: it lands an hour later, at 02:30 BST.
  assert.equal(at(28, 3, 1, 30), Z("2027-03-28T01:30Z"));
  // 01:30 happens twice in October: take the first (BST).
  assert.equal(at(31, 10, 1, 30), Z("2027-10-31T00:30Z"));
  assert.equal(at(31, 10, 2, 30), Z("2027-10-31T02:30Z"));
  assert.equal(
    zonedToUtc({ year: 2027, month: 3, day: 8, hour: 7, minute: 0 }, "America/Los_Angeles"),
    Z("2027-03-08T15:00Z"),
  );
  assert.equal(localIso("Asia/Singapore", Z("2027-03-14T10:00Z")), "2027-03-14T18:00");
});

void test("parseItinerary reads the example with weekdays", () => {
  const { flights, errors } = parseItinerary(EXAMPLE_TEXT, EXAMPLE_ANCHOR);
  assert.deepEqual(errors, []);
  assert.deepEqual(
    flights.map((f) => [f.from.label, f.depart, f.to.label, f.arrive]),
    [
      ["San Francisco", "2027-03-08T07:00", "New York", "2027-03-08T15:30"],
      ["New York", "2027-03-10T19:00", "London", "2027-03-11T07:10"],
      ["London", "2027-03-13T21:30", "Singapore", "2027-03-14T18:00"],
      ["Singapore", "2027-03-17T09:00", "San Francisco", "2027-03-17T07:30"],
    ],
  );
});

void test("parseItinerary reads the brief's one-liner, arrows and am/pm", () => {
  const one = parseItinerary(
    "SFO Mon 9:00 → JFK Mon 17:30; JFK Wed 8:00 -> LHR Wed 20:00",
    "2027-03-06",
  );
  assert.deepEqual(one.errors, []);
  assert.deepEqual(
    one.flights.map((f) => [f.depart, f.arrive]),
    [
      ["2027-03-08T09:00", "2027-03-08T17:30"],
      ["2027-03-10T08:00", "2027-03-10T20:00"],
    ],
  );
  const overnight = parseItinerary("New York 2027-03-10 7pm to London 7:10 am", "2027-03-01");
  assert.equal(overnight.flights[0]?.arrive, "2027-03-11T07:10");
  const plus = parseItinerary("LAX Jan 5 11:30pm → SYD 7:15am+2", "2027-01-01");
  assert.deepEqual(plus.errors, []);
  assert.equal(plus.flights[0]?.depart, "2027-01-05T23:30");
  assert.equal(plus.flights[0].arrive, "2027-01-07T07:15");
  const dayMonth = parseItinerary("Tokyo 2 Feb 10:00 → Seoul 12:30", "2027-01-01");
  assert.equal(dayMonth.flights[0]?.depart, "2027-02-02T10:00");
});

void test("parseItinerary reports bad legs and keeps the good ones", () => {
  const { flights, errors } = parseItinerary(
    "SFO Mon 9:00 JFK Mon 17:30\nAtlantis Tue 9:00 → LHR Tue 21:00\nLHR Thu 9:00 → CDG Thu 11:20",
    "2027-03-08",
  );
  assert.equal(flights.length, 1);
  assert.deepEqual(
    errors.map((e) => e.leg),
    [1, 2],
  );
  assert.match(errors[1]?.message ?? "", /Unknown place "Atlantis"/);
});

void test("flightsToText parses back to the same flights", () => {
  const trip = exampleTrip();
  const again = parseItinerary(flightsToText(trip.flights), "2000-01-01");
  assert.deepEqual(again.errors, []);
  assert.deepEqual(again.flights, trip.flights);
  const zoneOnly = parseItinerary("Asia/Kathmandu 2027-04-01 10:00 → Delhi 11:45", "2027-01-01");
  assert.deepEqual(
    parseItinerary(flightsToText(zoneOnly.flights), "2027-01-01").flights,
    zoneOnly.flights,
  );
});

void test("planTrip builds stays and lanes with home first", () => {
  const plan = planTrip(exampleTrip());
  assert.ok(plan);
  assert.deepEqual(
    plan.lanes.map((l) => l.zone),
    ["America/Los_Angeles", "America/New_York", "Europe/London", "Asia/Singapore"],
  );
  assert.deepEqual(
    plan.stays.map((s) => s.place.label),
    ["New York", "London", "Singapore"],
  );
  assert.equal(plan.start, Z("2027-03-08T15:00Z"));
  assert.equal(plan.end, Z("2027-03-17T14:30Z"));
  assert.equal(whereabouts(plan, Z("2027-03-12T12:00Z")).kind, "stay");
  const air = whereabouts(plan, Z("2027-03-14T00:00Z"));
  assert.equal(air.kind === "air" ? air.flight.to.label : "", "Singapore");
  assert.equal(
    defaultNow(plan, Z("2026-12-20T10:00Z")),
    Math.round(plan.start + (plan.end - plan.start) * 0.4),
  );
  assert.equal(defaultNow(plan, Z("2027-03-10T00:00Z")), Z("2027-03-10T00:00Z"));
});

void test("homeMarkers flags landings in the middle of the night at home", () => {
  const plan = planTrip(exampleTrip());
  assert.ok(plan);
  const london = homeMarkers(plan).find((m) => m.what === "Land in London");
  assert.deepEqual(london && [london.homeTime, london.night], ["11:10 pm", true]);
  assert.equal(clockLabel("America/Los_Angeles", Z("2027-03-14T10:10Z")), "3:10 am");
});

void test("callWindows finds the afternoon overlap between London and San Francisco", () => {
  const plan = planTrip(exampleTrip());
  assert.ok(plan);
  const windows = callWindows(plan);
  const friday = windows.find(
    (w) =>
      w.place.label === "London" && localIso("Europe/London", w.start).startsWith("2027-03-12"),
  );
  assert.ok(friday);
  // 16:00-21:00 in London is 8:00 am-1:00 pm in San Francisco.
  assert.equal(friday.start, Z("2027-03-12T16:00Z"));
  assert.equal(friday.end, Z("2027-03-12T21:00Z"));
  assert.equal(friday.stretch, false);
  // After US DST, 8:00 am-noon in Singapore is 5:00-9:00 pm the evening before at home.
  const monday = windows.find(
    (w) =>
      w.place.label === "Singapore" && localIso("Asia/Singapore", w.start).startsWith("2027-03-15"),
  );
  assert.deepEqual(monday && [monday.start, monday.end], [
    Z("2027-03-15T00:00Z"),
    Z("2027-03-15T04:00Z"),
  ]);
});

void test("shiftHours folds the long way round", () => {
  const t = Z("2027-03-10T00:00Z");
  assert.equal(shiftHours("America/Los_Angeles", "Europe/London", t), 8);
  assert.equal(shiftHours("America/Los_Angeles", "Asia/Singapore", t), -8);
  assert.equal(shiftHours("Europe/London", "Asia/Kolkata", t), 5.5);
});

void test("jetLagPlan shifts sleep earlier for an eastward trip", () => {
  const plan = planTrip(exampleTrip());
  assert.ok(plan);
  const jet = jetLagPlan(plan);
  assert.ok(jet);
  assert.equal(jet.destination.label, "London");
  assert.equal(jet.hours, 8);
  assert.deepEqual(
    jet.steps.map((s) => [s.label, s.bed, s.wake]),
    [
      ["3 days before", "10:00 pm", "6:00 am"],
      ["2 days before", "9:00 pm", "5:00 am"],
      ["1 day before", "8:00 pm", "4:00 am"],
      ["Travel day", "8:00 pm", "4:00 am"],
      ["On arrival", "11:00 pm", "7:00 am"],
    ],
  );
});

void test("nightSpans shades 22:00-07:00 local", () => {
  const spans = nightSpans("Europe/London", Z("2027-01-10T12:00Z"), Z("2027-01-11T12:00Z"));
  assert.deepEqual(spans, [[Z("2027-01-10T22:00Z"), Z("2027-01-11T07:00Z")]]);
});
