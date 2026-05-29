import "dotenv/config";
import { telegramConfigured, sendTelegram } from "../src/notifier/telegram";

async function main() {
  if (!telegramConfigured()) {
    console.error("Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in .env first.");
    process.exit(1);
  }
  await sendTelegram("Fresh Roles Watcher is connected.");
  console.log("Sent a test message — check your Telegram.");
}

main().catch((err) => {
  console.error("Test failed:", err.message);
  process.exit(1);
});
