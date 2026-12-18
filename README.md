# web

The [ziro.surf](https://ziro.surf) listing page, built with React and Vite. Vercel deploys it from `main`, with `VITE_REGISTRY_URL=https://registry.ziro.surf`. It reads from registry-api and refreshes the skill list and paid-call counts every 15 seconds.

```bash
npm install
cp .env.example .env   # VITE_REGISTRY_URL, default http://localhost:4022
npm run dev            # http://localhost:5173
```

## Brand

- **Logo:** the Bridge Z. Two flush horizontal bars (request and settlement) linked by a full-height orange diagonal slash (the x402 exchange). The files are `public/logo.svg` and `public/favicon.svg`, and the React component is `src/Logo.tsx`.
- **Colors:** espresso brown and warm gray, with orange for accents. The page follows the system light or dark setting by default, with a theme switch in the footer. All colors are CSS variables at the top of `src/styles.css`.

| Token | Dark | Light |
|---|---|---|
| background | `#15110e` | `#f4f0ea` |
| surface | `#1d1814` | `#fbf9f6` |
| text | `#ede6de` | `#251c16` |
| muted gray | `#a3988e` | `#6b6058` |
| brown | `#9a7254` | `#6e4c34` |
| orange | `#ee7a33` | `#d0601d` |
