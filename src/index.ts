import "dotenv/config";
import { writeFileSync } from "node:fs";
import config from "../config.json";
import { fetchGreenhouseRoles } from "./sources/greenhouse";
import { fetchLeverRoles } from "./sources/lever";
import { fetchAshbyRoles } from "./sources/ashby";
import { fetchSmartRecruitersRoles } from "./sources/smartrecruiters";
import { fetchWorkableRoles } from "./sources/workable";
import { filterRoles } from "./filter";
import { loadSeen, saveSeen, selectNew } from "./state";
import { notifyNewRoles, telegramConfigured } from "./notifier/telegram";
import { Role } from "./types";

const SEEN_PATH = "src/state/seen.json";

type Fetcher = (token: string, company: string) => Promise<Role[]>;

const FETCHERS: Record<string, Fetcher> = {
  greenhouse: fetchGreenhouseRoles,
  lever: fetchLeverRoles,
  ashby: fetchAshbyRoles,
  smartrecruiters: fetchSmartRecruitersRoles,
  workable: fetchWorkableRoles,
};

async function main() {
  const allRoles: Role[] = [];

  for (const company of config.companies) {
    const fetcher = FETCHERS[company.ats];
    if (!fetcher) {
      console.warn(`No fetcher for ats "${company.ats}" (${company.name}) — skipping.`);
      continue;
    }
    try {
      allRoles.push(...(await fetcher(company.token, company.name)));
    } catch (err) {
      console.warn(`  skip ${company.name} (${company.ats}): ${(err as Error).message}`);
    }
  }
  console.log(`Fetched ${allRoles.length} roles from ${config.companies.length} companies.`);

  const matched = filterRoles(allRoles, config.filters);
  console.log(`Matched ${matched.length} relevant roles.`);

  // Dedupe: keep only roles we haven't shown before.
  const seen = loadSeen(SEEN_PATH);
  const newRoles = selectNew(matched, seen);
  console.log(`New since last run: ${newRoles.length}`);

  // Remember the new ones so they won't show again next time.
  newRoles.forEach((r) => seen.add(r.url));
  saveSeen(SEEN_PATH, seen);

  // Hand off the new roles to the ranker.
  writeFileSync("roles.json", JSON.stringify(newRoles, null, 2) + "\n");

  // Notify.
  if (!telegramConfigured()) {
    console.log("Telegram not configured — set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in .env to enable alerts.");
  } else if (newRoles.length > 0) {
    await notifyNewRoles(newRoles);
    console.log(`Sent ${newRoles.length} new roles to Telegram.`);
  } else {
    console.log("No new roles to send.");
  }
}

main().catch((err) => {
  console.error("Run failed:", err.message);
  process.exit(1);
});
