import { Role } from "../types";

interface GreenhouseJob {
  id: number;
  title: string;
  location: { name: string } | null;
  absolute_url: string;
  updated_at: string;
  content?: string;
}

export async function fetchGreenhouseRoles(token: string, company: string): Promise<Role[]> {
  // content=true returns each job's full description so we can match on skills.
  const url = `https://boards-api.greenhouse.io/v1/boards/${token}/jobs?content=true`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Greenhouse fetch failed for "${token}": HTTP ${res.status}`);
  }
  const data = (await res.json()) as { jobs: GreenhouseJob[] };
  return data.jobs.map((j) => ({
    id: String(j.id),
    title: j.title,
    location: j.location?.name ?? "Unknown",
    url: j.absolute_url,
    company,
    updatedAt: j.updated_at,
    description: j.content ?? "",
  }));
}
