// Validates a list of candidate Greenhouse board tokens against the live API
// and writes the working ones into config.json (preserving existing filters).
// Run: node scripts/seed-greenhouse.mjs
import { readFileSync, writeFileSync } from "node:fs";

const candidates = [
  "twitch", "stripe", "coinbase", "robinhood", "airbnb", "dropbox", "pinterest",
  "lyft", "doordash", "instacart", "databricks", "figma", "airtable", "gusto",
  "plaid", "brex", "ramp", "retool", "asana", "hashicorp", "confluent",
  "mongodb", "datadog", "cloudflare", "twilio", "okta", "samsara", "affirm",
  "chime", "sofi", "nerdwallet", "discord", "reddit", "nextdoor", "thumbtack",
  "benchling", "anthropic", "rippling", "deel", "gemini", "kraken", "circle",
  "flexport", "faire", "attentive", "amplitude", "webflow", "miro", "calendly",
  "grammarly", "duolingo", "coursera", "postman", "pagerduty", "gitlab",
  "snowflake", "elastic", "newrelic", "mixpanel", "segment", "scaleai",
  "openai", "notion", "wealthfront", "betterment", "carta", "gopuff",
  "checkr", "lattice", "verkada", "anduril", "cruise", "nuro", "zipline",
];

const titleCase = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const valid = [];
for (const token of candidates) {
  try {
    const res = await fetch(`https://boards-api.greenhouse.io/v1/boards/${token}/jobs`);
    if (res.ok) {
      const data = await res.json();
      const count = data.jobs?.length ?? 0;
      if (count > 0) {
        valid.push({ name: titleCase(token), ats: "greenhouse", token, _count: count });
        console.log(`  ok    ${token.padEnd(14)} ${count} jobs`);
      } else {
        console.log(`  empty ${token}`);
      }
    } else {
      console.log(`  ${res.status}   ${token}`);
    }
  } catch (e) {
    console.log(`  err   ${token}: ${e.message}`);
  }
  await sleep(150); // be polite to the API
}

const totalJobs = valid.reduce((a, v) => a + v._count, 0);
const cfg = JSON.parse(readFileSync("config.json", "utf8"));
cfg.companies = valid.map(({ name, ats, token }) => ({ name, ats, token }));
writeFileSync("config.json", JSON.stringify(cfg, null, 2) + "\n");

console.log(`\nValidated ${valid.length}/${candidates.length} boards.`);
console.log(`Wrote ${valid.length} companies to config.json (~${totalJobs} total jobs across boards).`);
