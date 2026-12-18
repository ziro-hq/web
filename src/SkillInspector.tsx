import {
  ArrowSquareOut,
  Check,
  Copy,
  Minus,
  Warning,
  X,
} from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import {
  fetchSkillDetail,
  REGISTRY_URL,
  stellarExplorerUrl,
  type Skill,
  type SkillDetail,
  type VerifyReport,
} from "./api";
import {
  buildCurlSnippet,
  buildFetchSnippet,
  formatDate,
  formatEndpoint,
  truncateMiddle,
  useCopy,
} from "./snippets";
import { StatusBadge } from "./StatusBadge";

interface SkillInspectorProps {
  skill: Skill | null;
  getSkillMd: (slug: string) => Promise<string>;
  onClose: () => void;
}

export function SkillInspector({ skill, getSkillMd, onClose }: SkillInspectorProps) {
  const [detail, setDetail] = useState<SkillDetail | null>(null);
  const [detailError, setDetailError] = useState(false);
  const [markdown, setMarkdown] = useState<string | null>(null);
  const [mdError, setMdError] = useState(false);
  const [callTab, setCallTab] = useState<"curl" | "fetch">("curl");

  const closeRef = useRef<HTMLButtonElement>(null);
  const mdCopy = useCopy();
  const endpointCopy = useCopy();
  const payToCopy = useCopy();
  const callCopy = useCopy();

  useEffect(() => {
    if (!skill) return;
    const prevOverflow = document.body.style.overflow;
    const prevFocused = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      prevFocused?.focus();
    };
  }, [skill, onClose]);

  useEffect(() => {
    if (!skill) return;
    const controller = new AbortController();
    setDetail(null);
    setDetailError(false);
    setMarkdown(null);
    setMdError(false);

    fetchSkillDetail(skill.slug, controller.signal)
      .then((d) => !controller.signal.aborted && setDetail(d))
      .catch(() => !controller.signal.aborted && setDetailError(true));

    getSkillMd(skill.slug)
      .then((text) => !controller.signal.aborted && setMarkdown(text))
      .catch(() => !controller.signal.aborted && setMdError(true));

    return () => controller.abort();
  }, [skill, getSkillMd]);

  if (!skill) return null;

  const current = detail ?? skill;
  const accountUrl = stellarExplorerUrl(current.network, "account", current.creator.payTo);
  const rawMdUrl = `${REGISTRY_URL}/skills/${encodeURIComponent(current.slug)}/SKILL.md`;
  const callCode = callTab === "curl" ? buildCurlSnippet(current) : buildFetchSnippet(current);
  const report = detail?.scanResult ?? null;
  const checkedDate = formatDate(report?.checkedAt ?? current.verifiedAt);

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="inspector-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-head">
          <div className="drawer-title-group">
            <h2 id="inspector-title" className="mono">
              {current.name}
            </h2>
            <StatusBadge status={current.status} />
          </div>
          <button
            ref={closeRef}
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close inspector"
          >
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          <div className="drawer-summary">
            <p className="drawer-desc">{current.description}</p>
            <div className="drawer-price">
              <span className="amount">${current.priceUsdc}</span>
              <span className="unit">USDC / call</span>
            </div>
          </div>

          <dl className="spec-grid">
            <div className="spec-item spec-wide">
              <dt>Endpoint</dt>
              <dd className="spec-value mono">
                <span className="spec-truncate" title={current.endpoint}>
                  <span className="method">{current.httpMethod}</span>
                  {formatEndpoint(current.endpoint)}
                </span>
                <button
                  type="button"
                  className="icon-btn sm"
                  onClick={() => void endpointCopy.copy(current.endpoint)}
                  aria-label={endpointCopy.state === "done" ? "Copied endpoint" : "Copy endpoint"}
                >
                  {endpointCopy.state === "done" ? (
                    <Check size={14} className="ok-icon" />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
              </dd>
            </div>

            <div className="spec-item spec-wide">
              <dt>Pay to (Stellar)</dt>
              <dd className="spec-value mono">
                <span title={current.creator.payTo}>{truncateMiddle(current.creator.payTo, 10, 8)}</span>
                <span className="spec-actions">
                  <button
                    type="button"
                    className="icon-btn sm"
                    onClick={() => void payToCopy.copy(current.creator.payTo)}
                    aria-label={payToCopy.state === "done" ? "Copied wallet address" : "Copy wallet address"}
                  >
                    {payToCopy.state === "done" ? (
                      <Check size={14} className="ok-icon" />
                    ) : (
                      <Copy size={14} />
                    )}
                  </button>
                  {accountUrl && (
                    <a
                      className="icon-btn sm"
                      href={accountUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="View wallet on Stellar Expert"
                    >
                      <ArrowSquareOut size={14} />
                    </a>
                  )}
                </span>
              </dd>
            </div>

            <div className="spec-item">
              <dt>Creator</dt>
              <dd className="spec-value">
                {current.creator.githubHandle ? (
                  <a
                    className="inline-link"
                    href={`https://github.com/${current.creator.githubHandle}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    @{current.creator.githubHandle}
                    <ArrowSquareOut size={13} aria-hidden="true" />
                  </a>
                ) : (
                  current.creator.name
                )}
              </dd>
            </div>

            <div className="spec-item">
              <dt>Network and usage</dt>
              <dd className="spec-value mono">
                <span>
                  {current.network} · {current.paidCalls.toLocaleString()}{" "}
                  {current.paidCalls === 1 ? "call" : "calls"}
                </span>
              </dd>
            </div>
          </dl>

          <section className="drawer-section">
            <div className="drawer-section-head">
              <h3>Verification receipt</h3>
              {checkedDate && <span className="drawer-meta mono">{checkedDate}</span>}
            </div>
            {detailError ? (
              <p className="drawer-note">Couldn't load verification details from the registry.</p>
            ) : !detail ? (
              <div className="receipt-skeleton" aria-busy="true">
                <div className="skel-line" />
                <div className="skel-line" />
                <div className="skel-line short" />
              </div>
            ) : !report ? (
              <p className="drawer-note">No verification report recorded yet.</p>
            ) : (
              <VerificationReceipt report={report} network={current.network} />
            )}
          </section>

          <section className="drawer-section">
            <div className="drawer-section-head">
              <h3>Call this skill</h3>
              <div className="mini-controls">
                <div className="tabs compact" role="tablist" aria-label="Call example format">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={callTab === "curl"}
                    className={`tab${callTab === "curl" ? " active" : ""}`}
                    onClick={() => setCallTab("curl")}
                  >
                    curl
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={callTab === "fetch"}
                    className={`tab${callTab === "fetch" ? " active" : ""}`}
                    onClick={() => setCallTab("fetch")}
                  >
                    @x402/fetch
                  </button>
                </div>
                <button
                  type="button"
                  className="icon-btn sm"
                  onClick={() => void callCopy.copy(callCode)}
                  aria-label={callCopy.state === "done" ? "Copied example" : "Copy example"}
                >
                  {callCopy.state === "done" ? (
                    <Check size={14} className="ok-icon" />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
              </div>
            </div>
            <pre className="code-block inset">
              <code>{callCode}</code>
            </pre>
          </section>

          <section className="drawer-section">
            <div className="drawer-section-head">
              <h3 className="mono">SKILL.md</h3>
              <div className="mini-controls">
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => void mdCopy.copy(() => getSkillMd(current.slug))}
                >
                  {mdCopy.state === "done"
                    ? "Copied"
                    : mdCopy.state === "error"
                      ? "Copy failed"
                      : "Copy SKILL.md"}
                </button>
                <a className="btn ghost sm" href={rawMdUrl} target="_blank" rel="noreferrer">
                  Raw
                  <ArrowSquareOut size={13} aria-hidden="true" />
                </a>
              </div>
            </div>
            {mdError ? (
              <p className="drawer-note">Couldn't fetch SKILL.md right now.</p>
            ) : markdown === null ? (
              <div className="receipt-skeleton" aria-busy="true">
                <div className="skel-line" />
                <div className="skel-line" />
                <div className="skel-line" />
                <div className="skel-line short" />
              </div>
            ) : (
              <pre className="code-block inset markdown-block">
                <code>{markdown}</code>
              </pre>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}

function VerificationReceipt({ report, network }: { report: VerifyReport; network: string }) {
  const scan = report.scan;
  const findings = Array.isArray(scan?.findings) ? scan.findings : [];
  const scanState: "pass" | "fail" | "skip" = !scan?.ran
    ? "skip"
    : scan.verdict === "pass"
      ? "pass"
      : "fail";

  const scanLabel = !scan?.ran
    ? "Skipped"
    : scan.error
      ? "Error"
      : scan.verdict === "pass"
        ? findings.length > 0
          ? `Pass (${findings.length} ${findings.length === 1 ? "note" : "notes"})`
          : "Pass"
        : `Flagged (${findings.length})`;

  const txUrl = scan?.txHash ? stellarExplorerUrl(network, "tx", scan.txHash) : null;

  return (
    <div className="receipt">
      <ul className="receipt-list">
        <ReceiptRow
          label="402 payment offer"
          state={report.payment ? (report.payment.ok ? "pass" : "fail") : "skip"}
          value={report.payment ? (report.payment.ok ? "Matched" : "Failed") : "Not run"}
          problems={report.payment?.problems}
        />
        <ReceiptRow
          label="SKILL.md frontmatter"
          state={report.skillMd ? (report.skillMd.ok ? "pass" : "fail") : "skip"}
          value={report.skillMd ? (report.skillMd.ok ? "Matched" : "Failed") : "Not run"}
          problems={report.skillMd?.problems}
        />
        <ReceiptRow
          label="Safety scan (skill-scan)"
          state={scanState}
          value={scanLabel}
          problems={scan?.error ? [scan.error] : undefined}
        />
      </ul>

      {findings.length > 0 && (
        <ul className="findings">
          {findings.map((f, idx) => (
            <li key={`${f.category ?? "finding"}-${idx}`}>
              <span className={`sev ${f.severity ?? "low"} mono`}>{f.severity ?? "info"}</span>
              <div>
                <strong className="mono">{f.category ?? "finding"}</strong>
                {f.explanation && <p>{f.explanation}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}

      {scan?.txHash && (
        <div className="receipt-tx mono">
          <span>Scan settlement</span>
          {txUrl ? (
            <a className="inline-link" href={txUrl} target="_blank" rel="noreferrer">
              {truncateMiddle(scan.txHash, 8, 8)}
              <ArrowSquareOut size={13} aria-hidden="true" />
            </a>
          ) : (
            <span>{truncateMiddle(scan.txHash, 8, 8)}</span>
          )}
        </div>
      )}
    </div>
  );
}

function ReceiptRow({
  label,
  state,
  value,
  problems,
}: {
  label: string;
  state: "pass" | "fail" | "skip";
  value: string;
  problems?: string[];
}) {
  return (
    <li>
      <div className="receipt-row">
        <span className="receipt-label">
          {state === "pass" && <Check size={14} className="ok-icon" aria-hidden="true" />}
          {state === "fail" && <Warning size={14} className="err-icon" aria-hidden="true" />}
          {state === "skip" && <Minus size={14} className="muted-icon" aria-hidden="true" />}
          {label}
        </span>
        <span className={`receipt-val mono ${state}`}>{value}</span>
      </div>
      {problems && problems.length > 0 && (
        <ul className="receipt-problems">
          {problems.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      )}
    </li>
  );
}

