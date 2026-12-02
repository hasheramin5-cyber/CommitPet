# CommitPet Implementation Plan

## Goal
Build **CommitPet**, an autonomous, 100% original GitHub Action that generates a self-contained, animated 2D pixel-art Tamagotchi SVG driven by a user's real GitHub contribution calendar over the last 365 days.

## Architecture & Milestones

### 1. Project Foundation
- Node 20+ / TypeScript (strict mode), ESM/CJS compatible with `@vercel/ncc` bundling into `dist/index.js`.
- Tooling: Vitest for unit/structural tests, ESLint + Prettier, `@resvg/resvg-js` (or Playwright if needed) for PNG rendering verification.
- Config files: `package.json`, `tsconfig.json`, `.eslintrc.cjs` / `eslint.config.mjs`, `.prettierrc`, `.gitignore`, `.editorconfig`, `LICENSE` (MIT).

### 2. GitHub GraphQL API (`src/api/`)
- Fetch `user(login: $username) { contributionsCollection(from: $from, to: $to) { contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } } }`.
- Use native `fetch` (Node 20+) with clear error handling for 401/403 rate limits, 404/non-existent user, network errors, and GraphQL errors.
- Respect `timezone` input (e.g., `UTC`, `America/New_York`, `Asia/Tokyo`) when determining "today" and date boundaries.

### 3. Deterministic Game Engine (`src/game/`)
- Pure function `computePetState(calendar, options)` returning:
  - `totalXp`, `level`, `xpIntoLevel`, `xpForNextLevel`
  - `currentStreak`, `longestStreak`, `daysSinceLastContribution`, `commitsToday`
  - `hunger` (0–100, where 100 = full/well-fed, 0 = starving), `health` (0–100, displayed as 5 hearts)
  - `stage`: `egg` | `baby` | `child` | `teen` | `adult` | `legendary`
  - `mood`: `happy` | `excited` | `hungry` | `sleepy` | `sad` | `sick` | `ghost`
  - `species`: `cat` | `dragon` | `robot` (resolved deterministically if `random`)
- Diminishing returns per day for XP so commit spamming doesn't break progression.
- Unit tests with fixtures: new user (0 commits), steady daily committer, long streak, 10-day gap, 60-day gap (ghost), huge burst of commits.

### 4. Pixel Art & SVG Renderer (`src/render/`)
- 800x280 logical viewBox (or 400x140 scaled with `shape-rendering="crispEdges"` — clean 2x/4x integer pixel grid).
- Custom 5x7 bitmap pixel font renderer (`<rect>` elements) for crisp pixel text without external fonts.
- 3 distinct species (`cat`, `dragon`, `robot`), each with distinct silhouettes across all 6 stages (`egg`, `baby`, `child`, `teen`, `adult`, `legendary`), plus mood overlays/variants (`happy`, `excited`, `hungry`, `sleepy`, `sad`, `sick`, `ghost`).
- Scene elements: sky/ground (day/night adaptive to `theme` and `@media (prefers-color-scheme: dark)`), food bowl (full/half/empty), 5-heart health bar, hunger bar, speech bubble with mood-appropriate message, CSS `@keyframes` animations (idle bounce, blink, tail wag, floating particles, rain cloud, Zzz).
- Strict compliance: no `<script>`, no external URLs/fonts/images, `<title>` + `<desc>`, under 100 KB.

### 5. Action, CLI & Verification
- `src/index.ts` (GitHub Action entry reading `@actions/core` or `INPUT_*` env vars, writing SVG, setting outputs).
- `src/cli.ts` (local CLI accepting `--fixture`, `--species`, `--theme`, `--out`, etc., plus `generate:samples` script).
- Render sample SVGs to PNGs using `@resvg/resvg-js` and visually inspect every species/stage/mood combination.
- Bundle with `@vercel/ncc` into `dist/` and commit.

### 6. Workflows, Community & Docs
- `.github/workflows/ci.yml`, `example-profile.yml`, `release.yml`.
- Issue templates, PR template, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`.
- `README.md`, `docs/ARCHITECTURE.md`, `docs/GAME_RULES.md`, `docs/ADDING_A_SPECIES.md`, `docs/FINAL_REPORT.md`.
