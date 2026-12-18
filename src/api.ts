export const REGISTRY_URL = (import.meta.env.VITE_REGISTRY_URL as string | undefined) ?? "http://localhost:4022";

export type SkillStatus = "pending" | "verified" | "flagged";

export interface Skill {
  slug: string;
  name: string;
  description: string;
  endpoint: string;
  httpMethod: string;
  priceUsdc: string;
  network: string;
  status: SkillStatus;
  verifiedAt: string | null;
  skillMdUrl: string;
  paidCalls: number;
  creator: { name: string; githubHandle: string | null; payTo: string };
}

export interface ScanFinding {
  source?: string;
  category?: string;
  severity?: "high" | "medium" | "low" | string;
  evidence?: string;
  explanation?: string;
}

export interface CheckResult {
  ok: boolean;
  problems: string[];
}

export interface VerifyReport {
  checkedAt?: string;
  status?: SkillStatus;
  payment?: CheckResult & { offered?: unknown };
  skillMd?: CheckResult;
  scan?: {
    ran: boolean;
    verdict?: "pass" | "flag";
    findings?: ScanFinding[];
    txHash?: string;
    error?: string;
  };
}

export interface SkillDetail extends Skill {
  scanResult: VerifyReport | null;
}

export interface Stats {
  skills: number;
  paidCalls: number;
  volumeUsdc: string;
}

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${REGISTRY_URL}${path}`, { signal });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json() as Promise<T>;
}

export const fetchSkills = () => get<{ skills: Skill[] }>("/skills").then((r) => r.skills);
export const fetchStats = () => get<Stats>("/stats");
export const fetchSkillDetail = (slug: string, signal?: AbortSignal) =>
  get<SkillDetail>(`/skills/${encodeURIComponent(slug)}`, signal);

export async function fetchSkillMd(slug: string, signal?: AbortSignal): Promise<string> {
  const res = await fetch(`${REGISTRY_URL}/skills/${encodeURIComponent(slug)}/SKILL.md`, { signal });
  if (!res.ok) throw new Error(`SKILL.md: ${res.status}`);
  return res.text();
}

export function stellarExplorerUrl(network: string, kind: "account" | "tx", id: string): string | null {
  if (network === "stellar:testnet") return `https://stellar.expert/explorer/testnet/${kind}/${id}`;
  if (network === "stellar:pubnet" || network === "stellar:public") {
    return `https://stellar.expert/explorer/public/${kind}/${id}`;
  }
  return null;
}
