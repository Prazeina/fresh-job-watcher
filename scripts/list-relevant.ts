import config from "../config.json";
import { fetchGreenhouseRoles } from "../src/sources/greenhouse";
import { Role } from "../src/types";

// Lists roles genuinely relevant to a QA/SDET + AI-testing profile,
// sorted most-recently-updated first. Read-only: does not touch seen.json.
const RELEVANT =
  /\b(qa|sdet|test|testing|tester|automation|quality)\b|(eval|evaluation|\bllm\b|red[ -]?team|hallucinat|prompt|trust\s*&?\s*safety)/i;

async function main() {
  const all: Role[] = [];
  for (const c of config.companies) {
    if (c.ats === "greenhouse") {
      all.push(...(await fetchGreenhouseRoles(c.token, c.name)));
    }
  }
  const relevant = all
    .filter((r) => RELEVANT.test(r.title))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  console.log(`RELEVANT_COUNT=${relevant.length}\n`);
  relevant.forEach((r, i) => {
    console.log(`${i + 1}. ${r.updatedAt.slice(0, 10)} | ${r.company} | ${r.title} | ${r.location}`);
    console.log(`   ${r.url}`);
  });
}

main().catch((err) => {
  console.error("Failed:", err.message);
  process.exit(1);
});
