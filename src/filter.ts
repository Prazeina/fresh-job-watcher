import { Role } from "./types";

export interface Profile {
  keywords: string[]; // target job titles
  skills: string[];
}

function escapeRe(s: string): string {
  return s.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Title terms: short acronyms (AI, QA) match as whole words; longer terms match
// as a word prefix so "Test" also catches "Testing"/"Tester".
function titleRegex(term: string): RegExp {
  const pattern = term.length <= 2 ? `\\b${escapeRe(term)}\\b` : `\\b${escapeRe(term)}`;
  return new RegExp(pattern, "i");
}

// --- USA location detection ---------------------------------------------------
const US_STATES = [
  "alabama", "alaska", "arizona", "arkansas", "california", "colorado", "connecticut",
  "delaware", "florida", "georgia", "hawaii", "idaho", "illinois", "indiana", "iowa",
  "kansas", "kentucky", "louisiana", "maine", "maryland", "massachusetts", "michigan",
  "minnesota", "mississippi", "missouri", "montana", "nebraska", "nevada", "new hampshire",
  "new jersey", "new mexico", "new york", "north carolina", "north dakota", "ohio",
  "oklahoma", "oregon", "pennsylvania", "rhode island", "south carolina", "south dakota",
  "tennessee", "texas", "utah", "vermont", "virginia", "washington", "west virginia",
  "wisconsin", "wyoming", "district of columbia",
];
const US_ABBR =
  "AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC";
// "City, ST" form — case-SENSITIVE so the conjunction "or" doesn't match Oregon.
const US_ABBR_RE = new RegExp(`,\\s*(${US_ABBR})\\b`);
const US_SIGNALS = [
  "united states", "u.s.a", "usa", "u.s.", "us-remote", "remote us", "remote, us",
  "remote (us", "remote - us", "anywhere in the us",
];
const US_CITIES = [
  "san francisco", "new york", "brooklyn", "manhattan", "seattle", "austin", "boston",
  "chicago", "denver", "los angeles", "san jose", "san mateo", "mountain view", "palo alto",
  "sunnyvale", "santa clara", "cupertino", "menlo park", "atlanta", "dallas", "houston",
  "miami", "philadelphia", "phoenix", "portland", "san diego", "nashville", "charlotte",
  "raleigh", "durham", "minneapolis", "detroit", "pittsburgh", "salt lake city", "columbus",
  "kansas city", "st. louis", "st louis", "tampa", "orlando", "irvine", "bellevue", "redmond",
  "san antonio", "sacramento", "las vegas", "arlington", "plano",
];
const NON_US = [
  "canada", "ontario", "toronto", "vancouver", "montreal", "montréal", "quebec", "québec",
  "british columbia", "calgary", "ottawa", "united kingdom", " uk", "u.k", "england",
  "london", "manchester", "edinburgh", "scotland", "ireland", "dublin", "germany", "berlin",
  "munich", "münchen", "france", "paris", "spain", "madrid", "barcelona", "portugal",
  "lisbon", "netherlands", "amsterdam", "belgium", "brussels", "poland", "warsaw", "kraków",
  "krakow", "romania", "bucharest", "prague", "ukraine", "india", "bengaluru", "bangalore",
  "hyderabad", "pune", "mumbai", "new delhi", "gurgaon", "gurugram", "noida", "chennai",
  "australia", "sydney", "melbourne", "new zealand", "singapore", "japan", "tokyo", "china",
  "beijing", "shanghai", "hong kong", "taiwan", "korea", "seoul", "brazil", "são paulo",
  "sao paulo", "mexico city", "argentina", "buenos aires", "colombia", "bogota", "bogotá",
  "costa rica", "israel", "tel aviv", "dubai", "abu dhabi", "philippines", "manila",
  "indonesia", "jakarta", "vietnam", "thailand", "bangkok", "kuala lumpur", "emea", "apac",
  "latam", "asia pacific",
];

export function isUSA(location: string): boolean {
  const t = location.toLowerCase();
  // Strong US signal wins even if a foreign place is also listed (US-eligible role).
  const strongUS =
    US_SIGNALS.some((s) => t.includes(s)) ||
    US_STATES.some((s) => t.includes(s)) ||
    US_ABBR_RE.test(location);
  if (strongUS) return true;
  if (NON_US.some((s) => t.includes(s))) return false;
  if (US_CITIES.some((s) => t.includes(s))) return true;
  if (/\bremote\b/.test(t)) return true; // bare "Remote" with no country → assume US
  return false;
}

// --- sponsorship --------------------------------------------------------------
const NO_SPONSOR = [
  "no sponsorship", "no visa sponsorship", "without sponsorship", "not able to sponsor",
  "unable to sponsor", "cannot sponsor", "can not sponsor", "do not sponsor",
  "does not sponsor", "will not sponsor", "not offer sponsorship", "not offer visa sponsorship",
  "not provide sponsorship", "not provide visa sponsorship", "sponsorship is not available",
  "not eligible for sponsorship", "unable to provide sponsorship",
];

function saysNoSponsorship(text: string): boolean {
  const t = text.toLowerCase();
  return NO_SPONSOR.some((phrase) => t.includes(phrase));
}

function skillScore(text: string, skills: string[]): number {
  return skills.reduce((count, skill) => {
    const re = new RegExp(`\\b${escapeRe(skill)}\\b`, "i");
    return re.test(text) ? count + 1 : count;
  }, 0);
}

export function filterRoles(roles: Role[], profile: Profile): Role[] {
  const titleRes = profile.keywords.map(titleRegex);

  const kept = roles.filter((role) => {
    if (!titleRes.some((re) => re.test(role.title))) return false;
    if (!isUSA(role.location)) return false;
    if (saysNoSponsorship(`${role.title}\n${role.description ?? ""}`)) return false;
    return true;
  });

  // Skills don't exclude — they rank. Score each role, then sort best-fit first.
  const scored = kept.map((role) => {
    const score = skillScore(`${role.title}\n${role.description ?? ""}`, profile.skills);
    return { ...role, score, description: undefined };
  });

  scored.sort((a, b) => b.score! - a.score! || b.updatedAt.localeCompare(a.updatedAt));
  return scored;
}
