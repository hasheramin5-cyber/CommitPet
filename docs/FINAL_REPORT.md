# CommitPet — Final Report

## What Was Built

**CommitPet** is a complete, 100% original GitHub Action and local CLI that generates an animated, self-contained 2D pixel-art Tamagotchi SVG driven by a user's real 365-day GitHub contribution calendar.

### Core Modules
- **GitHub GraphQL Client ([`src/api/github.ts`](../src/api/github.ts))**: Queries `contributionsCollection.contributionCalendar` for the past 365 days with explicit error handling for 401 unauthorized, 403/429 rate limits, missing users, and network errors.
- **Stateless Game Engine ([`src/game/engine.ts`](../src/game/engine.ts), [`src/game/validation.ts`](../src/game/validation.ts))**: Pure deterministic calculation of total XP (with diminishing returns per day), level, evolution stage (`egg` -> `baby` -> `child` -> `teen` -> `adult` -> `legendary`), current & longest streak, hunger (0–100%), health (0–100% / 5 hearts), mood (`happy`, `excited`, `hungry`, `sleepy`, `sad`, `sick`, `ghost`), and timezone-aware local hour.
- **2D Pixel-Art Renderer ([`src/render/`](../src/render/))**:
  - Custom 5x7 bitmap pixel font ([`src/render/pixelFont.ts`](../src/render/pixelFont.ts)) with horizontal run-length `<rect>` merging (zero external fonts).
  - 3 distinct species (`cat`, `dragon`, `robot`) with 20x20 sprite maps across all 6 evolution stages ([`src/render/sprites/`](../src/render/sprites/)).
  - Adaptive light/dark theme via direct CSS classes and `@media (prefers-color-scheme: dark)`, CSS `@keyframes` animations (idle bounce, excited jump, ghost float, sick shiver, blinking eyes, floating particles, rain cloud, drifting cloud), food bowl, 5-heart HP row, and speech bubble.
- **GitHub Action & Local CLI ([`src/index.ts`](../src/index.ts), [`src/cli.ts`](../src/cli.ts), [`action.yml`](../action.yml))**: Node 20 Action bundled with `@vercel/ncc` into `dist/index.js`, plus a local CLI supporting JSON fixtures and sample generation.
- **Workflows, Docs & Community Files**: `ci.yml`, `example-profile.yml`, `release.yml`, issue/PR templates, `README.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, MIT `LICENSE`, and `docs/`.

## Key Decisions Made
See [`docs/DECISIONS.md`](DECISIONS.md) for the full record. Highlights:
- Replaced CSS custom properties (`var(--...)`) with direct CSS classes after PNG rendering via `@resvg/resvg-js` revealed that CSS variables are not resolved by non-browser SVG rasterizers.
- Merged horizontal runs of identical pixels in both sprite grids and the 5x7 pixel font to keep all generated SVGs around 55–65 KB (well under the 100 KB limit).

## Verification Results
- `npm run lint`: Passed (0 errors, 0 warnings).
- `npm run typecheck`: Passed (`tsc --noEmit`).
- `npm test`: Passed (3 test files, 18 tests across `api.test.ts`, `game.test.ts`, and `render.test.ts`).
- `npm run build`: Passed (`dist/index.js` bundled via `@vercel/ncc`).
- `npm run generate:samples`: Generated 39 sample SVGs in `assets/samples/` covering all 3 species x 6 stages + all 3 species x 7 moods.
- Visual PNG inspection: Rendered samples to PNG with `@resvg/resvg-js` and inspected light mode, dark mode, stages, and mood overlays.

## Known Limitations
- **GitHub Private Contributions**: The default `GITHUB_TOKEN` only sees public contributions unless the user enables "Include private contributions on my profile" or provides a PAT with `read:user` scope.
- **CSS Animation Support**: Animations use pure CSS `@keyframes`, which are supported in all modern browsers on GitHub Profile READMEs, though static rasterizers (such as `@resvg/resvg-js`) render the initial frame.
