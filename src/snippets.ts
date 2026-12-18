import { useCallback, useEffect, useRef, useState } from "react";
import { REGISTRY_URL, type Skill } from "./api";

export type CopyState = "idle" | "done" | "error";

/** Copies a string or lazy promise (preserving Safari's user-gesture clipboard access). */
export function useCopy(resetMs = 2000) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<number | null>(null);

  const clear = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  useEffect(() => clear, [clear]);

  const copy = useCallback(
    async (value: string | (() => Promise<string>)) => {
      clear();
      try {
        if (typeof value === "string") {
          await navigator.clipboard.writeText(value);
        } else {
          const pending = value();
          if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
            await navigator.clipboard.write([
              new ClipboardItem({
                "text/plain": pending.then((text) => new Blob([text], { type: "text/plain" })),
              }),
            ]);
          } else {
            await navigator.clipboard.writeText(await pending);
          }
        }
        setState("done");
      } catch {
        setState("error");
      }
      timer.current = window.setTimeout(() => {
        setState("idle");
        timer.current = null;
      }, resetMs);
    },
    [clear, resetMs],
  );

  return { state, copy };
}

export interface SnippetSkill {
  slug: string;
  endpoint: string;
  httpMethod: string;
  priceUsdc: string;
  network: string;
}

export const FALLBACK_SKILLS: SnippetSkill[] = [
  {
    slug: "repo-brief",
    endpoint: "https://api.ziro.surf/v1/repo-brief",
    httpMethod: "POST",
    priceUsdc: "0.02",
    network: "stellar:testnet",
  },
  {
    slug: "issue-triage",
    endpoint: "https://api.ziro.surf/v1/issue-triage",
    httpMethod: "POST",
    priceUsdc: "0.03",
    network: "stellar:testnet",
  },
  {
    slug: "skill-scan",
    endpoint: "https://api.ziro.surf/v1/skill-scan",
    httpMethod: "POST",
    priceUsdc: "0.01",
    network: "stellar:testnet",
  },
];

const EXAMPLE_INPUTS: Record<string, Record<string, string>> = {
  "repo-brief": { repoUrl: "https://github.com/stellar/js-stellar-sdk" },
  "issue-triage": { issueUrl: "https://github.com/stellar/js-stellar-sdk/issues/1000" },
  "skill-scan": {
    skillMdUrl: "https://raw.githubusercontent.com/ziro-hq/skills/main/repo-brief/SKILL.md",
  },
};

export function exampleBodyFor(slug: string): Record<string, string> {
  return EXAMPLE_INPUTS[slug] ?? {};
}

export function buildCurlSnippet(skill: SnippetSkill | Skill): string {
  if (skill.httpMethod === "GET") {
    return `curl -i ${skill.endpoint}`;
  }
  const body = JSON.stringify(exampleBodyFor(skill.slug));
  return [
    `# Unpaid request returns 402 + PAYMENT-REQUIRED`,
    `curl -i -X ${skill.httpMethod} ${skill.endpoint} \\`,
    `  -H "content-type: application/json" \\`,
    `  -d '${body}'`,
  ].join("\n");
}

export function buildFetchSnippet(skill: SnippetSkill | Skill): string {
  const body = JSON.stringify(exampleBodyFor(skill.slug));
  const lines = [
    `import { x402Client, wrapFetchWithPayment } from "@x402/fetch";`,
    `import { createEd25519Signer } from "@x402/stellar";`,
    `import { ExactStellarScheme } from "@x402/stellar/exact/client";`,
    ``,
    `const signer = createEd25519Signer(`,
    `  process.env.STELLAR_SECRET_KEY!,`,
    `  "${skill.network}",`,
    `);`,
    `const client = new x402Client().register(`,
    `  "stellar:*",`,
    `  new ExactStellarScheme(signer),`,
    `);`,
    `const pay = wrapFetchWithPayment(fetch, client);`,
    ``,
    `const res = await pay("${skill.endpoint}", {`,
    `  method: "${skill.httpMethod}",`,
  ];
  if (skill.httpMethod !== "GET") {
    lines.push(`  headers: { "content-type": "application/json" },`);
    lines.push(`  body: JSON.stringify(${body}),`);
  }
  lines.push(`});`);
  lines.push(`console.log(await res.json());`);
  return lines.join("\n");
}

export function buildAgentSnippet(skill: SnippetSkill | Skill): string {
  return [
    `# Machine-readable registry index`,
    `curl -s ${REGISTRY_URL}/skills.json`,
    ``,
    `# Fetch this skill's SKILL.md`,
    `curl -s ${REGISTRY_URL}/skills/${skill.slug}/SKILL.md`,
  ].join("\n");
}

export function truncateMiddle(value: string, start = 6, end = 6): string {
  if (value.length <= start + end + 3) return value;
  return `${value.slice(0, start)}...${value.slice(-end)}`;
}

export function formatEndpoint(endpoint: string): string {
  return endpoint.replace(/^https?:\/\//, "");
}

export function formatDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}
