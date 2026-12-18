import {
  ArrowClockwise,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  List,
  MagnifyingGlass,
  X,
} from "@phosphor-icons/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchSkillMd, fetchSkills, fetchStats, REGISTRY_URL, type Skill, type Stats } from "./api";
import { Logo } from "./Logo";
import { QuickstartPanel } from "./QuickstartPanel";
import { SkillInspector } from "./SkillInspector";
import { formatEndpoint, useCopy } from "./snippets";
import { StatusBadge } from "./StatusBadge";

const POLL_MS = 15_000;
const THEME_KEY = "ziro-theme";
type Theme = "system" | "dark" | "light";

function readStoredTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === "dark" || stored === "light") return stored;
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
  return "system";
}

function useTheme() {
  const [theme, setTheme] = useState<Theme>(readStoredTheme);

  const update = useCallback((next: Theme) => {
    setTheme(next);
    if (next === "system") {
      delete document.documentElement.dataset.theme;
      try {
        localStorage.removeItem(THEME_KEY);
      } catch {
        // Ignore storage errors.
      }
    } else {
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        // Ignore storage errors.
      }
    }
  }, []);

  return { theme, setTheme: update };
}

function usePolling<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const alive = useRef(true);

  const refresh = useCallback(() => {
    load()
      .then((d) => {
        if (!alive.current) return;
        setData(d);
        setError(false);
        setLoading(false);
      })
      .catch(() => {
        if (!alive.current) return;
        setError(true);
        setLoading(false);
      });
  }, [load]);

  useEffect(() => {
    alive.current = true;
    const tick = () => {
      if (document.hidden) return;
      refresh();
    };
    tick();
    const id = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      alive.current = false;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [refresh]);

  return { data, error, loading, refresh };
}

export function App() {
  const skills = usePolling(fetchSkills);
  const stats = usePolling(fetchStats);
  const { theme, setTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "verified" | "pending">("all");
  const indexCopy = useCopy();

  // Shared SKILL.md cache so copying stays inside the click gesture and inspecting avoids re-fetching.
  const mdCache = useRef<Map<string, Promise<string>>>(new Map());
  const getSkillMd = useCallback((slug: string) => {
    const existing = mdCache.current.get(slug);
    if (existing) return existing;
    const pending = fetchSkillMd(slug).catch((err) => {
      mdCache.current.delete(slug);
      throw err;
    });
    mdCache.current.set(slug, pending);
    return pending;
  }, []);

  useEffect(() => {
    if (!skills.data) return;
    for (const s of skills.data) {
      void getSkillMd(s.slug).catch(() => {});
    }
  }, [skills.data, getSkillMd]);

  const selectedSkill = useMemo(
    () => (selectedSlug && skills.data ? skills.data.find((s) => s.slug === selectedSlug) ?? null : null),
    [selectedSlug, skills.data],
  );

  const showFilters = (skills.data?.length ?? 0) > 4;
  const filteredSkills = useMemo(() => {
    if (!skills.data) return null;
    const q = query.trim().toLowerCase();
    return skills.data.filter((s) => {
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.endpoint.toLowerCase().includes(q)
      );
    });
  }, [skills.data, query, statusFilter]);

  const retryAll = () => {
    skills.refresh();
    stats.refresh();
  };

  const liveState: "live" | "connecting" | "offline" =
    skills.error && stats.error
      ? "offline"
      : skills.loading && stats.loading
        ? "connecting"
        : skills.error || stats.error
          ? "offline"
          : "live";

  const networkLabel = skills.data?.[0]?.network ?? "stellar:testnet";
  const indexUrl = `${REGISTRY_URL}/skills.json`;

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <header className="site-header">
        <div className="wrap nav-inner">
          <a href="/" aria-label="Ziro home">
            <Logo size={28} />
          </a>

          <nav className="desktop-nav" aria-label="Primary">
            <a href="#skills">Skills</a>
            <a href="#how">How it works</a>
            <a href={indexUrl} target="_blank" rel="noreferrer" className="nav-ext">
              skills.json
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
            <a
              href="https://github.com/ziro-hq/skills"
              target="_blank"
              rel="noreferrer"
              className="nav-ext"
            >
              GitHub
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          </nav>

          <button
            type="button"
            className="icon-btn menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X size={20} /> : <List size={20} />}
          </button>
        </div>

        {menuOpen && (
          <nav id="mobile-nav" className="mobile-nav wrap" aria-label="Mobile">
            <a href="#skills" onClick={() => setMenuOpen(false)}>
              Skills
            </a>
            <a href="#how" onClick={() => setMenuOpen(false)}>
              How it works
            </a>
            <a href={indexUrl} target="_blank" rel="noreferrer" className="nav-ext">
              skills.json
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            <a
              href="https://github.com/ziro-hq/skills"
              target="_blank"
              rel="noreferrer"
              className="nav-ext"
            >
              GitHub
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </nav>
        )}
      </header>

      <main id="main-content">
        <section className="hero wrap">
          <div className="hero-copy">
            <p className="eyebrow">x402 · USDC · Stellar</p>
            <h1>
              Skills for AI agents,
              <br />
              <span className="accent">paid per call.</span>
            </h1>
            <p className="lede">
              Open SKILL.md files backed by hosted endpoints. Agents pay in USDC over x402 on
              Stellar, straight to the creator.
            </p>
            <div className="hero-actions">
              <a className="btn primary" href="#skills">
                Browse skills
              </a>
              <button
                type="button"
                className="btn ghost"
                onClick={() => void indexCopy.copy(indexUrl)}
              >
                {indexCopy.state === "done" ? (
                  <>
                    <Check size={15} className="ok-icon" aria-hidden="true" />
                    Copied skills.json
                  </>
                ) : indexCopy.state === "error" ? (
                  "Copy failed"
                ) : (
                  <>
                    <Copy size={15} aria-hidden="true" />
                    Copy skills.json
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="hero-panel">
            <QuickstartPanel skills={skills.data} />
          </div>
        </section>

        <section className="stats-band" aria-label="Registry totals">
          <StatsStrip stats={stats.data} liveState={liveState} network={networkLabel} />
        </section>

        <section id="skills" className="section wrap">
          <div className="section-head">
            <h2>Skills</h2>
            {showFilters && (
              <div className="filter-bar">
                <label className="search-wrap">
                  <span className="sr-only">Filter skills</span>
                  <MagnifyingGlass size={15} className="search-icon" aria-hidden="true" />
                  <input
                    type="search"
                    className="search-input"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Filter by name or endpoint"
                  />
                </label>
                <div className="segmented" role="group" aria-label="Filter by status">
                  {(["all", "verified", "pending"] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      aria-pressed={statusFilter === status}
                      className={statusFilter === status ? "active" : undefined}
                      onClick={() => setStatusFilter(status)}
                    >
                      {status === "all" ? "All" : status === "verified" ? "Verified" : "Pending"}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {skills.error && skills.data && (
            <div className="stale-banner" role="status">
              <span>Showing the last loaded list. Couldn't refresh from {REGISTRY_URL}.</span>
              <button type="button" className="text-btn" onClick={retryAll}>
                Retry
              </button>
            </div>
          )}

          {skills.error && !skills.data ? (
            <div className="notice">
              <div>
                <p>Couldn't reach the registry at {REGISTRY_URL}.</p>
                <p className="notice-sub">Start registry-api or check VITE_REGISTRY_URL.</p>
              </div>
              <button type="button" className="btn ghost sm" onClick={retryAll}>
                <ArrowClockwise size={14} aria-hidden="true" />
                Retry
              </button>
            </div>
          ) : !filteredSkills ? (
            <div className="skill-list" aria-busy="true" aria-label="Loading skills">
              {[0, 1, 2].map((i) => (
                <div key={i} className="skill-row skeleton-row">
                  <div className="skeleton-col">
                    <div className="skel-line title" />
                    <div className="skel-line" />
                    <div className="skel-line short" />
                  </div>
                  <div className="skel-line price-skel" />
                  <div className="skel-line btn-skel" />
                </div>
              ))}
            </div>
          ) : filteredSkills.length === 0 ? (
            <div className="notice">
              <p>
                {skills.data && skills.data.length > 0
                  ? "No skills match that filter."
                  : "No skills are listed in this registry yet."}
              </p>
              {skills.data && skills.data.length > 0 && (
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => {
                    setQuery("");
                    setStatusFilter("all");
                  }}
                >
                  Clear filter
                </button>
              )}
            </div>
          ) : (
            <div className="skill-list">
              {filteredSkills.map((skill) => (
                <SkillRow
                  key={skill.slug}
                  skill={skill}
                  getSkillMd={getSkillMd}
                  onInspect={() => setSelectedSlug(skill.slug)}
                />
              ))}
            </div>
          )}
        </section>

        <section id="how" className="section wrap how-grid">
          <div className="how-intro">
            <h2>How it works</h2>
            <p>
              No API keys, accounts, or monthly plans. Every request settles on Stellar or cancels
              automatically if the skill fails.
            </p>
            <a
              className="inline-link how-link"
              href="https://github.com/ziro-hq/skills"
              target="_blank"
              rel="noreferrer"
            >
              Read the SKILL.md format
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>

          <ol className="steps">
            <li>
              <div className="step-rail mono">
                <span className="step-num">01</span>
                <span className="step-code">GET</span>
              </div>
              <div className="step-body">
                <h3>Load the SKILL.md</h3>
                <p>
                  Give your agent the file. It documents what the skill does, the input shape, the
                  endpoint, and the price of one call.
                </p>
                <code className="step-trace">/skills/&lt;slug&gt;/SKILL.md</code>
              </div>
            </li>
            <li>
              <div className="step-rail mono">
                <span className="step-num">02</span>
                <span className="step-code accent-code">402</span>
              </div>
              <div className="step-body">
                <h3>Call the endpoint</h3>
                <p>
                  An unpaid request returns 402 Payment Required with the exact USDC amount and the
                  creator's Stellar address.
                </p>
                <code className="step-trace">HTTP/1.1 402 · PAYMENT-REQUIRED</code>
              </div>
            </li>
            <li>
              <div className="step-rail mono">
                <span className="step-num">03</span>
                <span className="step-code">200</span>
              </div>
              <div className="step-body">
                <h3>Pay and get the result</h3>
                <p>
                  The agent signs the USDC payment and retries. On any 4xx or 5xx handler failure,
                  settlement is canceled and nothing is charged.
                </p>
                <code className="step-trace">HTTP/1.1 200 · direct to creator</code>
              </div>
            </li>
          </ol>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap footer-inner">
          <div className="footer-brand">
            <Logo size={22} />
            <p>
              Stellar testnet. Every listing passes a payment, frontmatter, and safety check before
              it is verified.
            </p>
          </div>

          <div className="segmented" role="group" aria-label="Color theme">
            {(["system", "dark", "light"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={theme === option}
                className={theme === option ? "active" : undefined}
                onClick={() => setTheme(option)}
              >
                {option[0].toUpperCase() + option.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </footer>

      <SkillInspector
        skill={selectedSkill}
        getSkillMd={getSkillMd}
        onClose={() => setSelectedSlug(null)}
      />
    </>
  );
}

function StatsStrip({
  stats,
  liveState,
  network,
}: {
  stats: Stats | null;
  liveState: "live" | "connecting" | "offline";
  network: string;
}) {
  const items = [
    { label: "Skills listed", value: stats ? String(stats.skills) : "--" },
    { label: "Settled calls", value: stats ? stats.paidCalls.toLocaleString() : "--" },
    {
      label: "USDC paid to creators",
      value: stats ? `$${Number(stats.volumeUsdc).toFixed(2)}` : "--",
    },
  ];

  const statusText =
    liveState === "live" ? "Live · 15s" : liveState === "connecting" ? "Connecting" : "Offline";

  return (
    <dl className="wrap stats-grid">
      {items.map((item) => (
        <div key={item.label} className="stat-cell">
          <dt>{item.label}</dt>
          <dd className="mono">{item.value}</dd>
        </div>
      ))}
      <div className="stat-cell status-cell">
        <dt>{network}</dt>
        <dd className={`live-state mono ${liveState}`}>
          <span className="status-dot" aria-hidden="true" />
          {statusText}
        </dd>
      </div>
    </dl>
  );
}

function SkillRow({
  skill,
  getSkillMd,
  onInspect,
}: {
  skill: Skill;
  getSkillMd: (slug: string) => Promise<string>;
  onInspect: () => void;
}) {
  const { state: copyState, copy } = useCopy();
  const handle = skill.creator.githubHandle;

  return (
    <article className="skill-row">
      <div className="skill-main">
        <div className="skill-head">
          <h3>
            <button type="button" className="skill-name mono" onClick={onInspect}>
              {skill.name}
            </button>
          </h3>
          <StatusBadge status={skill.status} />
        </div>

        <p className="skill-desc">{skill.description}</p>

        <div className="skill-meta">
          <code className="endpoint" title={skill.endpoint}>
            <span className="method">{skill.httpMethod}</span>
            {formatEndpoint(skill.endpoint)}
          </code>
          <span className="meta-item">
            by{" "}
            {handle ? (
              <a
                href={`https://github.com/${handle}`}
                target="_blank"
                rel="noreferrer"
                className="meta-link"
              >
                @{handle}
              </a>
            ) : (
              skill.creator.name
            )}
          </span>
          <span className="meta-item mono">
            {skill.paidCalls.toLocaleString()} {skill.paidCalls === 1 ? "call" : "calls"}
          </span>
        </div>
      </div>

      <div className="skill-price">
        <span className="amount mono">${skill.priceUsdc}</span>
        <span className="unit">USDC / call</span>
      </div>

      <div className="skill-actions">
        <button
          type="button"
          className="btn surface"
          onClick={() => void copy(() => getSkillMd(skill.slug))}
        >
          {copyState === "done" ? (
            <>
              <Check size={14} className="ok-icon" aria-hidden="true" />
              Copied
            </>
          ) : copyState === "error" ? (
            "Copy failed"
          ) : (
            <>
              <Copy size={14} aria-hidden="true" />
              Copy SKILL.md
            </>
          )}
        </button>
        <button type="button" className="btn ghost" onClick={onInspect}>
          Inspect
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
