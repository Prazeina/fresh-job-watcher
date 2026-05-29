import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { Role } from "./types";

// The "memory": a set of role URLs we've already shown the user.
export function loadSeen(path: string): Set<string> {
  if (!existsSync(path)) return new Set();
  const urls = JSON.parse(readFileSync(path, "utf8")) as string[];
  return new Set(urls);
}

export function saveSeen(path: string, seen: Set<string>): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify([...seen], null, 2) + "\n");
}

// Keep only roles whose URL isn't already in the seen set (O(1) lookup each).
export function selectNew(roles: Role[], seen: Set<string>): Role[] {
  return roles.filter((role) => !seen.has(role.url));
}
