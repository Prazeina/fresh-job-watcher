import { Role } from "../types";

interface AshbyJob {
  id: string;
  title: string;
  location?: string;
  jobUrl?: string;
  applyUrl?: string;
  publishedAt?: string;
  descriptionPlain?: string;
}

export async function fetchAshbyRoles(token: string, company: string): Promise<Role[]> {
  const res = await fetch(`https://api.ashbyhq.com/posting-api/job-board/${token}`);
  if (!res.ok) {
    throw new Error(`Ashby fetch failed for "${token}": HTTP ${res.status}`);
  }
  const data = (await res.json()) as { jobs?: AshbyJob[] };
  return (data.jobs ?? []).map((j) => ({
    id: j.id,
    title: j.title,
    location: j.location ?? "Unknown",
    url: j.jobUrl ?? j.applyUrl ?? "",
    company,
    updatedAt: j.publishedAt ?? "",
    description: j.descriptionPlain ?? "",
  }));
}
