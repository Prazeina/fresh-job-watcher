import { Role } from "../types";

interface LeverPosting {
  id: string;
  text: string;
  categories?: { location?: string };
  hostedUrl: string;
  applyUrl?: string;
  createdAt?: number;
  descriptionPlain?: string;
}

export async function fetchLeverRoles(token: string, company: string): Promise<Role[]> {
  const res = await fetch(`https://api.lever.co/v0/postings/${token}?mode=json`);
  if (!res.ok) {
    throw new Error(`Lever fetch failed for "${token}": HTTP ${res.status}`);
  }
  const data = (await res.json()) as LeverPosting[];
  return data.map((p) => ({
    id: p.id,
    title: p.text,
    location: p.categories?.location ?? "Unknown",
    url: p.hostedUrl,
    company,
    updatedAt: p.createdAt ? new Date(p.createdAt).toISOString() : "",
    description: p.descriptionPlain ?? "",
  }));
}
