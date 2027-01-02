// About 150 major cities with their IANA time zone and main airport codes, bundled so the site
// needs no network or time-zone library. Lookups accept a city name, an IATA code or a zone.

export interface City {
  name: string;
  country: string;
  zone: string;
  codes: readonly string[];
}

const c = (name: string, country: string, zone: string, ...codes: string[]): City => ({
  name,
  country,
  zone,
  codes,
});

export const CITIES: readonly City[] = [
  // North America
  c("San Francisco", "United States", "America/Los_Angeles", "SFO", "OAK"),
  c("Los Angeles", "United States", "America/Los_Angeles", "LAX", "BUR"),
  c("San Diego", "United States", "America/Los_Angeles", "SAN"),
  c("San Jose", "United States", "America/Los_Angeles", "SJC"),
  c("Seattle", "United States", "America/Los_Angeles", "SEA"),
  c("Portland", "United States", "America/Los_Angeles", "PDX"),
  c("Las Vegas", "United States", "America/Los_Angeles", "LAS"),
  c("Vancouver", "Canada", "America/Vancouver", "YVR"),
  c("Phoenix", "United States", "America/Phoenix", "PHX"),
  c("Denver", "United States", "America/Denver", "DEN"),
  c("Salt Lake City", "United States", "America/Denver", "SLC"),
  c("Calgary", "Canada", "America/Edmonton", "YYC"),
  c("Edmonton", "Canada", "America/Edmonton", "YEG"),
  c("Chicago", "United States", "America/Chicago", "ORD", "MDW"),
  c("Dallas", "United States", "America/Chicago", "DFW", "DAL"),
  c("Houston", "United States", "America/Chicago", "IAH", "HOU"),
  c("Austin", "United States", "America/Chicago", "AUS"),
  c("Minneapolis", "United States", "America/Chicago", "MSP"),
  c("New Orleans", "United States", "America/Chicago", "MSY"),
  c("Nashville", "United States", "America/Chicago", "BNA"),
  c("Kansas City", "United States", "America/Chicago", "MCI"),
  c("St. Louis", "United States", "America/Chicago", "STL"),
  c("Winnipeg", "Canada", "America/Winnipeg", "YWG"),
  c("Mexico City", "Mexico", "America/Mexico_City", "MEX"),
  c("Guadalajara", "Mexico", "America/Mexico_City", "GDL"),
  c("Monterrey", "Mexico", "America/Monterrey", "MTY"),
  c("Cancún", "Mexico", "America/Cancun", "CUN"),
  c("New York", "United States", "America/New_York", "JFK", "LGA", "EWR", "NYC"),
  c("Boston", "United States", "America/New_York", "BOS"),
  c("Washington", "United States", "America/New_York", "IAD", "DCA"),
  c("Philadelphia", "United States", "America/New_York", "PHL"),
  c("Atlanta", "United States", "America/New_York", "ATL"),
  c("Miami", "United States", "America/New_York", "MIA"),
  c("Orlando", "United States", "America/New_York", "MCO"),
  c("Charlotte", "United States", "America/New_York", "CLT"),
  c("Detroit", "United States", "America/Detroit", "DTW"),
  c("Pittsburgh", "United States", "America/New_York", "PIT"),
  c("Raleigh", "United States", "America/New_York", "RDU"),
  c("Toronto", "Canada", "America/Toronto", "YYZ"),
  c("Montreal", "Canada", "America/Toronto", "YUL"),
  c("Ottawa", "Canada", "America/Toronto", "YOW"),
  c("Halifax", "Canada", "America/Halifax", "YHZ"),
  c("St. John's", "Canada", "America/St_Johns", "YYT"),
  c("Anchorage", "United States", "America/Anchorage", "ANC"),
  c("Honolulu", "United States", "Pacific/Honolulu", "HNL"),
  // Central and South America, Caribbean
  c("Panama City", "Panama", "America/Panama", "PTY"),
  c("San José (Costa Rica)", "Costa Rica", "America/Costa_Rica", "SJO"),
  c("Havana", "Cuba", "America/Havana", "HAV"),
  c("San Juan", "Puerto Rico", "America/Puerto_Rico", "SJU"),
  c("Bogotá", "Colombia", "America/Bogota", "BOG"),
  c("Medellín", "Colombia", "America/Bogota", "MDE"),
  c("Lima", "Peru", "America/Lima", "LIM"),
  c("Quito", "Ecuador", "America/Guayaquil", "UIO"),
  c("Caracas", "Venezuela", "America/Caracas", "CCS"),
  c("Santiago", "Chile", "America/Santiago", "SCL"),
  c("Buenos Aires", "Argentina", "America/Argentina/Buenos_Aires", "EZE", "AEP"),
  c("Montevideo", "Uruguay", "America/Montevideo", "MVD"),
  c("São Paulo", "Brazil", "America/Sao_Paulo", "GRU", "CGH"),
  c("Rio de Janeiro", "Brazil", "America/Sao_Paulo", "GIG", "SDU"),
  c("Brasília", "Brazil", "America/Sao_Paulo", "BSB"),
  // Europe
  c("Reykjavík", "Iceland", "Atlantic/Reykjavik", "KEF"),
  c("Dublin", "Ireland", "Europe/Dublin", "DUB"),
  c("London", "United Kingdom", "Europe/London", "LHR", "LGW", "LCY", "STN", "LON"),
  c("Manchester", "United Kingdom", "Europe/London", "MAN"),
  c("Edinburgh", "United Kingdom", "Europe/London", "EDI"),
  c("Lisbon", "Portugal", "Europe/Lisbon", "LIS"),
  c("Porto", "Portugal", "Europe/Lisbon", "OPO"),
  c("Madrid", "Spain", "Europe/Madrid", "MAD"),
  c("Barcelona", "Spain", "Europe/Madrid", "BCN"),
  c("Paris", "France", "Europe/Paris", "CDG", "ORY", "PAR"),
  c("Nice", "France", "Europe/Paris", "NCE"),
  c("Lyon", "France", "Europe/Paris", "LYS"),
  c("Brussels", "Belgium", "Europe/Brussels", "BRU"),
  c("Amsterdam", "Netherlands", "Europe/Amsterdam", "AMS"),
  c("Luxembourg", "Luxembourg", "Europe/Luxembourg", "LUX"),
  c("Frankfurt", "Germany", "Europe/Berlin", "FRA"),
  c("Berlin", "Germany", "Europe/Berlin", "BER"),
  c("Munich", "Germany", "Europe/Berlin", "MUC"),
  c("Hamburg", "Germany", "Europe/Berlin", "HAM"),
  c("Zurich", "Switzerland", "Europe/Zurich", "ZRH"),
  c("Geneva", "Switzerland", "Europe/Zurich", "GVA"),
  c("Milan", "Italy", "Europe/Rome", "MXP", "LIN"),
  c("Rome", "Italy", "Europe/Rome", "FCO"),
  c("Vienna", "Austria", "Europe/Vienna", "VIE"),
  c("Prague", "Czechia", "Europe/Prague", "PRG"),
  c("Copenhagen", "Denmark", "Europe/Copenhagen", "CPH"),
  c("Oslo", "Norway", "Europe/Oslo", "OSL"),
  c("Stockholm", "Sweden", "Europe/Stockholm", "ARN"),
  c("Helsinki", "Finland", "Europe/Helsinki", "HEL"),
  c("Warsaw", "Poland", "Europe/Warsaw", "WAW"),
  c("Kraków", "Poland", "Europe/Warsaw", "KRK"),
  c("Budapest", "Hungary", "Europe/Budapest", "BUD"),
  c("Bucharest", "Romania", "Europe/Bucharest", "OTP"),
  c("Sofia", "Bulgaria", "Europe/Sofia", "SOF"),
  c("Athens", "Greece", "Europe/Athens", "ATH"),
  c("Istanbul", "Türkiye", "Europe/Istanbul", "IST", "SAW"),
  c("Kyiv", "Ukraine", "Europe/Kyiv", "KBP"),
  c("Riga", "Latvia", "Europe/Riga", "RIX"),
  c("Tallinn", "Estonia", "Europe/Tallinn", "TLL"),
  c("Vilnius", "Lithuania", "Europe/Vilnius", "VNO"),
  c("Moscow", "Russia", "Europe/Moscow", "SVO", "DME"),
  // Africa and the Middle East
  c("Casablanca", "Morocco", "Africa/Casablanca", "CMN"),
  c("Lagos", "Nigeria", "Africa/Lagos", "LOS"),
  c("Accra", "Ghana", "Africa/Accra", "ACC"),
  c("Cairo", "Egypt", "Africa/Cairo", "CAI"),
  c("Nairobi", "Kenya", "Africa/Nairobi", "NBO"),
  c("Addis Ababa", "Ethiopia", "Africa/Addis_Ababa", "ADD"),
  c("Johannesburg", "South Africa", "Africa/Johannesburg", "JNB"),
  c("Cape Town", "South Africa", "Africa/Johannesburg", "CPT"),
  c("Tel Aviv", "Israel", "Asia/Jerusalem", "TLV"),
  c("Amman", "Jordan", "Asia/Amman", "AMM"),
  c("Riyadh", "Saudi Arabia", "Asia/Riyadh", "RUH"),
  c("Jeddah", "Saudi Arabia", "Asia/Riyadh", "JED"),
  c("Doha", "Qatar", "Asia/Qatar", "DOH"),
  c("Dubai", "United Arab Emirates", "Asia/Dubai", "DXB", "DWC"),
  c("Abu Dhabi", "United Arab Emirates", "Asia/Dubai", "AUH"),
  c("Tehran", "Iran", "Asia/Tehran", "IKA"),
  // Asia
  c("Karachi", "Pakistan", "Asia/Karachi", "KHI"),
  c("Mumbai", "India", "Asia/Kolkata", "BOM"),
  c("Delhi", "India", "Asia/Kolkata", "DEL"),
  c("Bengaluru", "India", "Asia/Kolkata", "BLR"),
  c("Chennai", "India", "Asia/Kolkata", "MAA"),
  c("Hyderabad", "India", "Asia/Kolkata", "HYD"),
  c("Kolkata", "India", "Asia/Kolkata", "CCU"),
  c("Colombo", "Sri Lanka", "Asia/Colombo", "CMB"),
  c("Kathmandu", "Nepal", "Asia/Kathmandu", "KTM"),
  c("Dhaka", "Bangladesh", "Asia/Dhaka", "DAC"),
  c("Almaty", "Kazakhstan", "Asia/Almaty", "ALA"),
  c("Bangkok", "Thailand", "Asia/Bangkok", "BKK", "DMK"),
  c("Hanoi", "Vietnam", "Asia/Bangkok", "HAN"),
  c("Ho Chi Minh City", "Vietnam", "Asia/Ho_Chi_Minh", "SGN"),
  c("Kuala Lumpur", "Malaysia", "Asia/Kuala_Lumpur", "KUL"),
  c("Singapore", "Singapore", "Asia/Singapore", "SIN"),
  c("Jakarta", "Indonesia", "Asia/Jakarta", "CGK"),
  c("Bali", "Indonesia", "Asia/Makassar", "DPS"),
  c("Manila", "Philippines", "Asia/Manila", "MNL"),
  c("Hong Kong", "Hong Kong", "Asia/Hong_Kong", "HKG"),
  c("Shenzhen", "China", "Asia/Shanghai", "SZX"),
  c("Guangzhou", "China", "Asia/Shanghai", "CAN"),
  c("Shanghai", "China", "Asia/Shanghai", "PVG", "SHA"),
  c("Beijing", "China", "Asia/Shanghai", "PEK", "PKX"),
  c("Taipei", "Taiwan", "Asia/Taipei", "TPE"),
  c("Seoul", "South Korea", "Asia/Seoul", "ICN", "GMP"),
  c("Tokyo", "Japan", "Asia/Tokyo", "HND", "NRT", "TYO"),
  c("Osaka", "Japan", "Asia/Tokyo", "KIX", "ITM"),
  // Oceania
  c("Perth", "Australia", "Australia/Perth", "PER"),
  c("Adelaide", "Australia", "Australia/Adelaide", "ADL"),
  c("Darwin", "Australia", "Australia/Darwin", "DRW"),
  c("Brisbane", "Australia", "Australia/Brisbane", "BNE"),
  c("Sydney", "Australia", "Australia/Sydney", "SYD"),
  c("Melbourne", "Australia", "Australia/Melbourne", "MEL"),
  c("Auckland", "New Zealand", "Pacific/Auckland", "AKL"),
  c("Wellington", "New Zealand", "Pacific/Auckland", "WLG"),
  c("Fiji", "Fiji", "Pacific/Fiji", "NAN"),
];

const normalize = (s: string): string =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

const byName = new Map<string, City>();
const byCode = new Map<string, City>();
for (const city of CITIES) {
  byName.set(normalize(city.name), city);
  for (const code of city.codes) byCode.set(code.toUpperCase(), city);
}

/** True if the runtime knows this IANA zone. */
export const isValidZone = (zone: string): boolean => {
  if (!zone.includes("/") && zone !== "UTC") return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
};

export interface Place {
  label: string;
  zone: string;
}

/** Resolve "London", "LHR", "lhr" or "Europe/London" to a place. Null if unknown. */
export const lookupPlace = (query: string): Place | null => {
  const q = query.trim();
  if (q === "") return null;
  const code = byCode.get(q.toUpperCase());
  if (code && /^[A-Za-z]{3}$/.test(q)) return { label: code.name, zone: code.zone };
  const city = byName.get(normalize(q));
  if (city) return { label: city.name, zone: city.zone };
  if (isValidZone(q)) {
    const last = q.split("/").pop() ?? q;
    return { label: last.replace(/_/g, " "), zone: q };
  }
  return null;
};
