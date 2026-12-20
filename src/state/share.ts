// Saving and sharing a trip: localStorage keeps it between visits, and the URL carries it as
// readable paste text (?home=San%20Francisco&legs=SFO%202027-03-08%2007:00%20→%20...).
import { lookupPlace } from "../lib/cities.ts";
import { flightsToText, parseItinerary } from "../lib/itinerary.ts";
import type { Trip } from "../lib/itinerary.ts";

const KEY = "whenabouts:trip";

const placeParam = (trip: Trip): string =>
  lookupPlace(trip.home.label)?.zone === trip.home.zone ? trip.home.label : trip.home.zone;

export const tripToSearch = (trip: Trip): string => {
  const params = new URLSearchParams();
  params.set("home", placeParam(trip));
  params.set("legs", flightsToText(trip.flights).replace(/\n/g, "; "));
  return `?${params.toString()}`;
};

export const tripFromSearch = (search: string): Trip | null => {
  const params = new URLSearchParams(search);
  const home = lookupPlace(params.get("home") ?? "");
  const legs = params.get("legs");
  if (!home || !legs) return null;
  const { flights } = parseItinerary(legs, "2000-01-01");
  return flights.length > 0 ? { home, flights } : null;
};

export const saveTrip = (trip: Trip | null): void => {
  try {
    if (trip) localStorage.setItem(KEY, tripToSearch(trip));
    else localStorage.removeItem(KEY);
  } catch {
    // Private mode or storage full: the URL still carries the trip.
  }
};

export const loadSavedTrip = (): Trip | null => {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? tripFromSearch(saved) : null;
  } catch {
    return null;
  }
};
