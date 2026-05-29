import { Role } from "../types";

interface SRPosting {
  id: string;
  name: string;
  releasedDate?: string;
  location?: {
    city?: string;
    region?: string;
    country?: string;
    fullLocation?: string;
  };
}

export async function fetchSmartRecruitersRoles(token: string, company: string): Promise<Role[]> {
  const roles: Role[] = [];
  const limit = 100;
  let offset = 0;

  for (;;) {
    const res = await fetch(
      `https://api.smartrecruiters.com/v1/companies/${token}/postings?limit=${limit}&offset=${offset}`,
    );
    if (!res.ok) {
      throw new Error(`SmartRecruiters fetch failed for "${token}": HTTP ${res.status}`);
    }
    const data = (await res.json()) as { content?: SRPosting[]; totalFound?: number };
    const content = data.content ?? [];
    for (const p of content) {
      const loc =
        p.location?.fullLocation ||
        [p.location?.city, p.location?.region, p.location?.country].filter(Boolean).join(", ") ||
        "Unknown";
      roles.push({
        id: p.id,
        title: p.name,
        location: loc,
        url: `https://jobs.smartrecruiters.com/${token}/${p.id}`,
        company,
        updatedAt: p.releasedDate ?? "",
        description: "", // not in the list endpoint — scoring falls back to title
      });
    }
    offset += limit;
    if (content.length < limit || offset >= (data.totalFound ?? 0)) break;
  }
  return roles;
}
