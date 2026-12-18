# ziro-hq/web

Frontend listing page and Skill Inspector for [Ziro](https://ziro.surf) — pay-per-call skills for AI agents, settled in USDC over [x402](https://x402.org) on Stellar.

* **Live:** https://ziro.surf
* **Registry API:** https://registry.ziro.surf

Deployed automatically on Vercel from `main` with `VITE_REGISTRY_URL=https://registry.ziro.surf`.

## What's included

* **Quickstart hero:** tabbed `curl (402)`, `@x402/fetch`, and `skills.json` snippets with a custom accessible skill dropdown (showing live prices) and one-click copy.
* **Live registry strip:** total skills, settled calls, USDC paid to creators, and real connection state (`Live · 15s` / `Connecting` / `Offline`). Polling pauses automatically when the browser tab is hidden.
* **Skills directory:** hairline-ruled listing with verification status, endpoint, creator handle, paid-call count, and Safari-safe `SKILL.md` copying. Includes skeleton loading, empty state, offline retry, and search/status filters once more than four skills are listed.
* **Skill Inspector drawer:** fetches `GET /skills/:slug` to show the copyable endpoint and creator Stellar `payTo` address (linked to Stellar Expert), the three-step verification receipt (including the `skill-scan` settlement `txHash` when verified), a call snippet, and the full `SKILL.md`.
* **Theme switcher:** follows `prefers-color-scheme` by default, with a persisted `System` / `Dark` / `Light` toggle in the footer.

## Stack

React 19, Vite 8, TypeScript, vanilla CSS, `Space Grotesk` (UI), self-hosted `Geist Mono Variable` (code and endpoints), and `@phosphor-icons/react`.

## Setup

```bash
npm install
cp .env.example .env   # VITE_REGISTRY_URL (default: http://localhost:4022)
npm run dev            # http://localhost:5173
```

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server on `http://localhost:5173` |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm run build` | Typecheck and build production bundle to `dist/` |
| `npm run preview` | Preview the built production bundle locally |

## Brand

* **Logo:** the Bridge Z — two flush horizontal bars (request and settlement) linked by a full-height orange diagonal slash (the x402 exchange). Assets live in `public/logo.svg`, `public/favicon.svg`, and `src/Logo.tsx`.
* **Typography:** `Space Grotesk` for UI and display text; `Geist Mono Variable` (`@fontsource-variable/geist-mono`) for code, endpoints, and tabular metrics.
* **Colors:** espresso brown and warm gray with orange accents, defined as CSS variables at the top of `src/styles.css`.

| Token | Dark | Light |
|---|---|---|
| background | `#15110e` | `#f4f0ea` |
| surface | `#1d1814` | `#fbf9f6` |
| surface-2 | `#27201b` | `#ede6dd` |
| border | `#342b24` | `#ddd3c7` |
| text | `#ede6de` | `#251c16` |
| muted gray | `#a3988e` | `#6b6058` |
| brown | `#9a7254` | `#6e4c34` |
| orange | `#ee7a33` | `#d0601d` |

## Ziro repositories

| Repo | Purpose | Live |
|---|---|---|
| [ziro-hq/web](https://github.com/ziro-hq/web) | Listing page & Skill Inspector | https://ziro.surf |
| [ziro-hq/skills-api](https://github.com/ziro-hq/skills-api) | Paid skill HTTP endpoints (x402) | https://api.ziro.surf |
| [ziro-hq/registry-api](https://github.com/ziro-hq/registry-api) | Free listing API, `skills.json` & verifier | https://registry.ziro.surf |
| [ziro-hq/skills](https://github.com/ziro-hq/skills) | Open `SKILL.md` specifications | https://ziro.surf |
