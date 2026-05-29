# Fresh Job Watcher

A self-hostable job watcher that pulls roles directly from companies' **official ATS APIs**, filters them to your profile, and sends only the **newly-posted** ones to Telegram each morning.

No scraping, no LinkedIn ToS violations, no paid services — just public ATS APIs and a free Telegram bot.

## Why

Most job scrapers hammer LinkedIn/Indeed (against their ToS, and they break constantly). This instead uses the **public Job Board APIs** that Greenhouse, Lever, Ashby, and Workable already publish — so the data is clean, the apply links are real and direct, and it's free.

## How it works

```
fetch (4 ATS, many companies)  →  filter (title + USA + sponsorship)
       →  rank by skills  →  dedupe (only new since last run)  →  Telegram
```

- **Sources:** Greenhouse, Lever, Ashby, Workable (one fetcher per ATS, in `src/sources/`). Adding a company is one line in `config.json`.
- **Filter:** keeps roles whose title matches your target titles, that are in the USA, and that don't say "no sponsorship". Ranks the rest by how many of your skills appear in the description.
- **Dedupe:** remembers what it has already shown (`src/state/seen.json`) so you only get genuinely new postings.

## Quick start

```bash
npm install

# 1. Configure what you're looking for
#    edit config.json  →  keywords (titles), skills, and the companies list

# 2. (Optional) enable Telegram alerts
cp .env.example .env
#    fill in TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID  (see below)

# 3. Run it
npm start
```

Without Telegram configured it still runs and writes matches to `roles.json`.

### config.json

```jsonc
{
  "filters": {
    "keywords": ["SDET", "QA", "Test", "Automation"], // matched against job titles
    "skills": ["Playwright", "Cypress", "AWS"]          // used to rank best-fit first
  },
  "companies": [
    { "name": "Twitch", "ats": "greenhouse", "token": "twitch" }
  ]
}
```

**Finding a company's token:** it's the slug in their careers URL, e.g. `boards.greenhouse.io/twitch` → `twitch`, `jobs.lever.co/whoop` → `whoop`, `jobs.ashbyhq.com/openai` → `openai`, `apply.workable.com/fortanix` → `fortanix`. The `scripts/seed*.mjs` helpers validate candidate tokens against the live APIs.

### Telegram setup

1. Message **@BotFather** → `/newbot` → copy the **bot token**.
2. Message your new bot once, then message **@userinfobot** to get your numeric **chat ID**.
3. Put both in `.env`, then test: `npm run telegram:test`.

## Daily automation (GitHub Actions)

`.github/workflows/daily.yml` runs the watcher on a schedule. To enable it:

1. Push this repo to GitHub.
2. Add two **Actions secrets** (Settings → Secrets and variables → Actions): `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`.
3. Edit the `cron:` line for your timezone (it's in UTC).

The dedupe memory is persisted between runs via the Actions cache, so you only get new roles each day.

## Optional: AI ranking

`prompts/rank-and-advise.md` is a prompt you can feed (with `roles.json` + your `PROFILE.md`) to an LLM to get a ranked shortlist with reasoning, skill-gap notes, and alternative titles. It only reasons over the **real** roles the tool fetched — it never invents jobs or links.

## Privacy

`.env`, `roles.json`, `src/state/seen.json`, and `PROFILE.md` are gitignored so your token, profile, and activity never get committed. Copy `PROFILE.example.md` → `PROFILE.md` for your own details.

## License

MIT — see [LICENSE](LICENSE).
