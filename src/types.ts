export interface Role {
  id: string;
  title: string;
  location: string;
  url: string;
  company: string;
  updatedAt: string;
  description?: string; // job text (transient — used for matching, not persisted)
  score?: number; // how many profile skills appear in the posting
}
