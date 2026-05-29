import "dotenv/config";
import config from "../config.json";
import { fetchGreenhouseRoles } from "../src/sources/greenhouse";
import { filterRoles } from "../src/filter";
import { notifyNewRoles, telegramConfigured } from "../src/notifier/telegram";
import { Role } from "../src/types";

// Sends a small sample of current matching roles to Telegram WITHOUT touching
// seen.json — just to preview the message format.
async function main() {
  if (!telegramConfigured()) {
    console.error("Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in .env first.");
    process.exit(1);
  }
  const all: Role[] = [];
  for (const c of config.companies) {
    if (c.ats === "greenhouse") {
      all.push(...(await fetchGreenhouseRoles(c.token, c.name)));
    }
  }
  const sample = filterRoles(all, config.filters).slice(0, 5);
  await notifyNewRoles(sample);
  console.log(`Sent ${sample.length} sample roles to Telegram.`);
}

main().catch((err) => {
  console.error("Preview failed:", err.message);
  process.exit(1);
});
