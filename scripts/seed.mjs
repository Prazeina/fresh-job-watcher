// Validates candidate companies across multiple ATS and ADDS the working ones
// to config.json (preserving filters and existing companies). Re-runnable.
// Run: node scripts/seed.mjs
import { readFileSync, writeFileSync } from "node:fs";

const candidates = {
  lever: [
    "whoop", "veeva", "hive", "filevine", "everbridge", "arrivelogistics", "prosper",
    "emburse", "gravie", "voltalabs", "foodsmart", "articulate", "hhaexchange", "lumafield",
    "kubra", "celaralabs", "vailsys", "revealtech", "angel", "inductivehealth", "jobgether",
    "cloaked-app", "field-ai", "MachinaLabs", "sphere-laboratories",
  ],
  ashby: [
    "openai", "notion", "cohere", "quora", "ramp", "linear", "whatnot", "polymarket",
    "socure", "commure", "scribe", "hopper", "deposco", "junipersquare", "mandolin", "radar",
    "equip", "langchain", "phantom", "virtuous", "kikoff", "webAI", "Distyl", "kira",
    "saris-ai", "ellipsis-health", "Abridge", "creatoriq",
  ],
  workable: [
    "fortanix", "curology", "therapynotes", "trexquant", "tp-link-usa-corp", "northramp",
    "via-science", "claritasrx", "faircom", "stanbridge", "itrs", "fastbreak-ai",
  ],
};

async function countJobs(ats, token) {
  try {
    if (ats === "lever") {
      const r = await fetch(`https://api.lever.co/v0/postings/${token}?mode=json`);
      if (!r.ok) return -1;
      const d = await r.json();
      return Array.isArray(d) ? d.length : -1;
    }
    if (ats === "ashby") {
      const r = await fetch(`https://api.ashbyhq.com/posting-api/job-board/${token}`);
      if (!r.ok) return -1;
      const d = await r.json();
      return d.jobs?.length ?? -1;
    }
    if (ats === "smartrecruiters") {
      const r = await fetch(`https://api.smartrecruiters.com/v1/companies/${token}/postings?limit=1`);
      if (!r.ok) return -1;
      const d = await r.json();
      return d.totalFound ?? -1;
    }
    if (ats === "workable") {
      const r = await fetch(`https://apply.workable.com/api/v1/widget/accounts/${token}?details=true`);
      if (!r.ok) return -1;
      const d = await r.json();
      return d.jobs?.length ?? -1;
    }
  } catch {
    return -1;
  }
  return -1;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const cfg = JSON.parse(readFileSync("config.json", "utf8"));
const existing = new Set(cfg.companies.map((c) => `${c.ats}|${c.token}`));
let added = 0;

for (const [ats, tokens] of Object.entries(candidates)) {
  console.log(`\n=== ${ats} ===`);
  for (const token of tokens) {
    if (existing.has(`${ats}|${token}`)) {
      console.log(`  dup   ${token}`);
      continue;
    }
    const count = await countJobs(ats, token);
    if (count > 0) {
      cfg.companies.push({ name: token, ats, token });
      existing.add(`${ats}|${token}`);
      added++;
      console.log(`  ok    ${token.padEnd(20)} ${count} jobs`);
    } else {
      console.log(`  x     ${token}`);
    }
    await sleep(150);
  }
}

writeFileSync("config.json", JSON.stringify(cfg, null, 2) + "\n");
console.log(`\nAdded ${added} new companies. config.json now has ${cfg.companies.length} total.`);
