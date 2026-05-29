import config from "../config.json";
import { fetchGreenhouseRoles } from "../src/sources/greenhouse";
import { fetchLeverRoles } from "../src/sources/lever";
import { fetchAshbyRoles } from "../src/sources/ashby";
import { fetchSmartRecruitersRoles } from "../src/sources/smartrecruiters";
import { fetchWorkableRoles } from "../src/sources/workable";
import { filterRoles } from "../src/filter";
import { Role } from "../src/types";

// Coverage report only: prints per-ATS counts. No Telegram, no seen.json writes.
type Fetcher = (token: string, company: string) => Promise<Role[]>;
const FETCHERS: Record<string, Fetcher> = {
  greenhouse: fetchGreenhouseRoles,
  lever: fetchLeverRoles,
  ashby: fetchAshbyRoles,
  smartrecruiters: fetchSmartRecruitersRoles,
  workable: fetchWorkableRoles,
};

async function main() {
  const all: Role[] = [];
  const perAts: Record<string, { companies: number; jobs: number }> = {};

  for (const c of config.companies) {
    perAts[c.ats] ??= { companies: 0, jobs: 0 };
    perAts[c.ats].companies++;
    const fetcher = FETCHERS[c.ats];
    if (!fetcher) continue;
    try {
      const roles = await fetcher(c.token, c.name);
      perAts[c.ats].jobs += roles.length;
      all.push(...roles);
    } catch (err) {
      console.warn(`  skip ${c.name} (${c.ats}): ${(err as Error).message}`);
    }
  }

  console.log("\nPer-ATS coverage:");
  for (const [ats, s] of Object.entries(perAts)) {
    console.log(`  ${ats.padEnd(16)} ${s.companies} companies, ${s.jobs} jobs`);
  }
  const matched = filterRoles(all, config.filters);
  console.log(`\nTotal fetched: ${all.length}`);
  console.log(`Matched (relevant): ${matched.length}`);
}

main().catch((err) => {
  console.error("Failed:", err.message);
  process.exit(1);
});
