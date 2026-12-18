import { CaretDown, Check, Copy } from "@phosphor-icons/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Skill } from "./api";
import {
  buildAgentSnippet,
  buildCurlSnippet,
  buildFetchSnippet,
  FALLBACK_SKILLS,
  type SnippetSkill,
  useCopy,
} from "./snippets";

type TabId = "agent" | "curl" | "fetch";

const TABS: { id: TabId; label: string }[] = [
  { id: "curl", label: "curl (402)" },
  { id: "fetch", label: "@x402/fetch" },
  { id: "agent", label: "skills.json" },
];

const TAB_INSET = 10;

export function QuickstartPanel({ skills }: { skills: Skill[] | null }) {
  const options: SnippetSkill[] = skills && skills.length > 0 ? skills : FALLBACK_SKILLS;
  const [selectedSlug, setSelectedSlug] = useState<string>(options[0].slug);
  const [tab, setTab] = useState<TabId>("curl");
  const { state: copyState, copy } = useCopy();

  const tabsRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});
  const preRef = useRef<HTMLPreElement>(null);

  const [indicator, setIndicator] = useState<{ x: number; w: number; ready: boolean }>({
    x: 0,
    w: 0,
    ready: false,
  });
  const [stageHeight, setStageHeight] = useState<number | null>(null);
  const [animateHeight, setAnimateHeight] = useState(false);
  const [animateIndicator, setAnimateIndicator] = useState(false);
  const didMeasureHeight = useRef(false);
  const didMeasureIndicator = useRef(false);

  const active = options.find((s) => s.slug === selectedSlug) ?? options[0];

  const code =
    tab === "curl"
      ? buildCurlSnippet(active)
      : tab === "fetch"
        ? buildFetchSnippet(active)
        : buildAgentSnippet(active);

  const measureIndicator = useCallback(() => {
    const el = tabRefs.current[tab];
    if (!el) return;
    const w = Math.max(0, el.offsetWidth - TAB_INSET * 2);
    const x = el.offsetLeft + TAB_INSET;
    setIndicator((prev) =>
      prev.ready && prev.x === x && prev.w === w ? prev : { x, w, ready: true },
    );
    if (didMeasureIndicator.current) {
      setAnimateIndicator(true);
    } else {
      didMeasureIndicator.current = true;
    }
  }, [tab]);

  const measureHeight = useCallback(() => {
    const pre = preRef.current;
    if (!pre) return;
    const next = Math.ceil(pre.offsetHeight);
    if (next <= 0) return;
    setStageHeight((prev) => (prev === next ? prev : next));
    if (didMeasureHeight.current) {
      setAnimateHeight(true);
    } else {
      didMeasureHeight.current = true;
    }
  }, []);

  useLayoutEffect(() => {
    measureIndicator();
  }, [measureIndicator]);

  useLayoutEffect(() => {
    if (preRef.current) preRef.current.scrollTop = 0;
    measureHeight();
  }, [tab, active.slug, measureHeight]);

  useEffect(() => {
    const ro = new ResizeObserver(() => {
      measureIndicator();
      measureHeight();
    });
    if (tabsRef.current) ro.observe(tabsRef.current);
    if (preRef.current) ro.observe(preRef.current);

    let activeEffect = true;
    document.fonts?.ready.then(() => {
      if (!activeEffect) return;
      measureIndicator();
      measureHeight();
    });

    return () => {
      activeEffect = false;
      ro.disconnect();
    };
  }, [measureIndicator, measureHeight]);

  return (
    <div className="panel quickstart" aria-label="Quickstart code snippet">
      <div className="panel-bar">
        <div ref={tabsRef} className="tabs" role="tablist" aria-label="Request format">
          {TABS.map((t) => (
            <button
              key={t.id}
              ref={(node) => {
                tabRefs.current[t.id] = node;
              }}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={`tab${tab === t.id ? " active" : ""}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
          {indicator.ready && (
            <span
              className={`tab-indicator${animateIndicator ? " animated" : ""}`}
              style={{ transform: `translate3d(${indicator.x}px, 0, 0) scaleX(${indicator.w})` }}
              aria-hidden="true"
            />
          )}
        </div>

        <div className="panel-tools">
          <label className="select-wrap">
            <span className="sr-only">Choose a skill</span>
            <select
              className="skill-select mono"
              value={active.slug}
              onChange={(e) => setSelectedSlug(e.target.value)}
            >
              {options.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.slug}
                </option>
              ))}
            </select>
            <CaretDown size={13} className="select-caret" aria-hidden="true" />
          </label>

          <button
            type="button"
            className="icon-btn"
            onClick={() => void copy(code)}
            aria-label={copyState === "done" ? "Copied snippet" : "Copy snippet"}
          >
            {copyState === "done" ? (
              <Check key="check" size={15} className="ok-icon icon-pop" />
            ) : (
              <Copy key="copy" size={15} />
            )}
          </button>
        </div>
      </div>

      <div
        className={`code-stage${animateHeight ? " animated" : ""}`}
        style={stageHeight !== null ? { height: `${stageHeight}px` } : undefined}
      >
        <pre ref={preRef} className="code-block" role="tabpanel">
          <code key={`${tab}:${active.slug}`} className="code-content">
            {code}
          </code>
        </pre>
      </div>

      <div className="panel-foot mono">
        <span key={`${active.slug}:${active.priceUsdc}`} className="foot-meta">
          <strong className="method">{active.httpMethod}</strong> ${active.priceUsdc} USDC
        </span>
        <span>{active.network}</span>
      </div>
    </div>
  );
}
