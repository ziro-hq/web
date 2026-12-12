export const REGISTRY_URL = (import.meta.env.VITE_REGISTRY_URL as string | undefined) ?? "http://localhost:4022";

export interface Skill {
  slug: string;
  name: string;
  description: string;
  endpoint: string;
  httpMethod: string;
  priceUsdc: string;
  network: string;
  status: "pending" | "verified" | "flagged";
  verifiedAt: string | null;
  skillMdUrl: string;
  paidCalls: number;
  creator: { name: string; githubHandle: string | null; payTo: string };
}

export interface Stats {
  skills: number;
  paidCalls: number;
  volumeUsdc: string;
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${REGISTRY_URL}${path}`);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json() as Promise<T>;
}

export const fetchSkills = () => get<{ skills: Skill[] }>("/skills").then((r) => r.skills);
export const fetchStats = () => get<Stats>("/stats");

export async function fetchSkillMd(slug: string): Promise<string> {
  const res = await fetch(`${REGISTRY_URL}/skills/${slug}/SKILL.md`);
  if (!res.ok) throw new Error(`SKILL.md: ${res.status}`);
  return res.text();
}
