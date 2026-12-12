import { useCallback, useEffect, useRef, useState } from "react";
import { fetchSkillMd, fetchSkills, fetchStats, REGISTRY_URL, type Skill, type Stats } from "./api";
import { Logo } from "./Logo";

const POLL_MS = 15_000;

function usePolling<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let alive = true;
    const tick = () => {
      if (document.hidden) return;
      load()
        .then((d) => alive && (setData(d), setError(false)))
        .catch(() => alive && setError(true));
    };
    tick();
    const id = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      alive = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [load]);
  return { data, error };
}

export function App() {
  const skills = usePolling(fetchSkills);
  const stats = usePolling(fetchStats);

  return (
    <>
      <header className="nav wrap">
        <a href="/" aria-label="Ziro home">
          <Logo />
        </a>
        <nav>
          <a href="#skills">Skills</a>
          <a href="#how">How it works</a>
          <a href={`${REGISTRY_URL}/skills.json`}>skills.json</a>
          <a href="https://github.com/ziro-hq/skills">GitHub</a>
        </nav>
      </header>

      <main>
        <section className="hero wrap">
          <p className="eyebrow">x402 · USDC · Stellar</p>
          <h1>
            Skills for AI agents,
            <br />
            <span className="accent">paid per call.</span>
          </h1>
          <p className="lede">
            Each skill is an open SKILL.md file that points to a hosted endpoint. Agents pay for every call in USDC over
            x402 on Stellar, and the payment goes straight to the creator's wallet.
          </p>
          <StatsRow stats={stats.data} />
        </section>

        <section id="skills" className="wrap">
          <div className="section-head">
            <h2>Skills</h2>
            <span className="live">
              <span className="dot" /> live
            </span>
          </div>
          {skills.error && !skills.data ? (
            <p className="notice">Couldn't reach the registry at {REGISTRY_URL}.</p>
          ) : !skills.data ? (
            <div className="grid">
              {[0, 1, 2].map((i) => (
                <div key={i} className="card skeleton" />
              ))}
            </div>
          ) : (
            <div className="grid">
              {skills.data.map((s) => (
                <SkillCard key={s.slug} skill={s} />
              ))}
            </div>
          )}
        </section>

        <section id="how" className="wrap how">
          <h2>How it works</h2>
          <ol>
            <li>
              <span className="step">01</span>
              <h3>Load the SKILL.md</h3>
              <p>Give your agent the file. It says what the skill does, what to send and what one call costs.</p>
            </li>
            <li>
              <span className="step">02</span>
              <h3>Call the endpoint</h3>
              <p>The first request gets 402 Payment Required, with the price and the creator's Stellar address.</p>
            </li>
            <li>
              <span className="step">03</span>
              <h3>Pay and get the result</h3>
              <p>The agent signs a USDC payment and retries. If the skill fails, the payment isn't settled.</p>
            </li>
          </ol>
        </section>
      </main>

      <footer className="wrap footer">
        <Logo />
        <span>Stellar testnet. Every skill gets a safety scan before it's marked verified.</span>
      </footer>
    </>
  );
}

function StatsRow({ stats }: { stats: Stats | null }) {
  const items = [
    { label: "skills", value: stats ? String(stats.skills) : "–" },
    { label: "paid calls", value: stats ? stats.paidCalls.toLocaleString() : "–" },
    { label: "USDC paid to creators", value: stats ? `$${Number(stats.volumeUsdc).toFixed(2)}` : "–" },
  ];
  return (
    <dl className="stats">
      {items.map((i) => (
        <div key={i.label}>
          <dt>{i.label}</dt>
          <dd>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

const STATUS_LABEL = { verified: "Verified", pending: "Pending review", flagged: "Flagged" } as const;

function SkillCard({ skill }: { skill: Skill }) {
  const md = useRef<Promise<string> | null>(null);
  const [copied, setCopied] = useState<"idle" | "done" | "error">("idle");

  // Fetch ahead so the copy happens inside the click (Safari drops clipboard writes after an await).
  const prefetch = useCallback(() => {
    md.current ??= fetchSkillMd(skill.slug).catch((e) => {
      md.current = null;
      throw e;
    });
    return md.current;
  }, [skill.slug]);
  useEffect(() => void prefetch().catch(() => {}), [prefetch]);

  const copy = async () => {
    try {
      const text = prefetch();
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
        await navigator.clipboard.write([
          new ClipboardItem({ "text/plain": text.then((t) => new Blob([t], { type: "text/plain" })) }),
        ]);
      } else {
        await navigator.clipboard.writeText(await text);
      }
      setCopied("done");
    } catch {
      setCopied("error");
    }
    setTimeout(() => setCopied("idle"), 2000);
  };

  const handle = skill.creator.githubHandle;
  return (
    <article className="card">
      <div className="card-top">
        <h3 className="mono">{skill.name}</h3>
        <span className={`badge ${skill.status}`}>
          {skill.status === "verified" && (
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
          {STATUS_LABEL[skill.status]}
        </span>
      </div>

      <p className="desc">{skill.description}</p>

      <div className="price">
        <span className="amount">${skill.priceUsdc}</span>
        <span className="unit">USDC / call</span>
      </div>

      <code className="endpoint" title={skill.endpoint}>
        <span className="method">{skill.httpMethod}</span>
        {skill.endpoint.replace(/^https:\/\//, "")}
      </code>

      <div className="meta">
        <span>
          by{" "}
          {handle ? (
            <a href={`https://github.com/${handle}`}>@{handle}</a>
          ) : (
            skill.creator.name
          )}
        </span>
        <span>
          {skill.paidCalls.toLocaleString()} paid {skill.paidCalls === 1 ? "call" : "calls"}
        </span>
      </div>

      <div className="actions">
        <button className="btn primary" onClick={copy}>
          {copied === "done" ? "Copied" : copied === "error" ? "Copy failed" : "Copy SKILL.md"}
        </button>
        <a className="btn ghost" href={`${REGISTRY_URL}/skills/${skill.slug}/SKILL.md`} target="_blank" rel="noreferrer">
          View
        </a>
      </div>
    </article>
  );
}
