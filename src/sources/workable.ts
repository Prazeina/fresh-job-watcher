import { Role } from "../types";

interface WorkableJob {
  shortcode: string;
  title: string;
  city?: string;
  state?: string;
  country?: string;
  url?: string;
  shortlink?: string;
  application_url?: string;
  published_on?: string;
  description?: string;
}

export async function fetchWorkableRoles(token: string, company: string): Promise<Role[]> {
  const res = await fetch(`https://apply.workable.com/api/v1/widget/accounts/${token}?details=true`);
  if (!res.ok) {
    throw new Error(`Workable fetch failed for "${token}": HTTP ${res.status}`);
  }
  const data = (await res.json()) as { jobs?: WorkableJob[] };
  return (data.jobs ?? []).map((j) => ({
    id: j.shortcode,
    title: j.title,
    location: [j.city, j.state, j.country].filter(Boolean).join(", ") || "Unknown",
    url: j.url ?? j.shortlink ?? j.application_url ?? "",
    company,
    updatedAt: j.published_on ?? "",
    description: j.description ?? "",
  }));
}
