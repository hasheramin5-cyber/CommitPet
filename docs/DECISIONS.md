# Architecture & Design Decisions

## 1. Zero-Dependency SVG Output & Pixel Font
- **Decision**: Render all text inside the SVG using a custom 5x7 bitmap pixel font converted into `<rect>` elements (merged horizontally per row where possible to minimize SVG size).
- **Rationale**: GitHub's `camo.githubusercontent.com` image proxy strips `<script>`, blocks external `@font-face` / `<image>` URLs, and system monospace fonts vary wildly across OSes. A 5x7 bitmap font guarantees 100% consistent retro Tamagotchi aesthetics on every platform and stays well under the 100 KB limit.

## 2. SVG Coordinate System & Pixel Grid
- **Decision**: Use a `viewBox="0 0 400 140"` with `width="800"` `height="280"` and `shape-rendering="crispEdges"`.
- **Rationale**: A 400x140 coordinate space maps cleanly to a 2x display scale at 800x280 (ideal for GitHub Profile READMEs), while keeping pixel art sprites (16x16 to 28x28) scaled at integer 2x or 3x units inside the scene for sharp, authentic pixel art.

## 3. Hunger & Health Semantics
- **Decision**: `hunger` is represented as fullness from `0` (starving) to `100` (full), and `health` is `0` to `100` (mapped to 5 pixel hearts).
- **Rationale**: A fullness bar that starts at 100 when you commit and decays each inactive day is intuitive in Tamagotchi UIs (a full bowl = 100% fed, empty bowl = hungry).

## 4. Stateless Pure Game Engine
- **Decision**: Derive all pet stats purely from the 365-day GitHub contribution calendar + current date in the configured `timezone`.
- **Rationale**: No database or committed state JSON is needed. Users can drop the action into any profile repo with zero setup beyond `user_name` (or default `repository_owner`).

## 5. Diminishing Returns on Daily XP
- **Decision**: Daily XP uses `Math.floor(10 * Math.sqrt(count))` capped at 50 XP per day (plus streak bonus).
- **Rationale**: Prevents a single bulk commit/import day from jumping straight from Egg to Legendary, while still rewarding active coding days.

## 6. Light / Dark Mode Support
- **Decision**: Support `theme: auto | light | dark`. In `auto` mode, define CSS custom properties (`--bg-sky`, `--fg-text`, etc.) in `:root` for light mode and override them inside `@media (prefers-color-scheme: dark)`.
- **Rationale**: GitHub renders SVGs in `<img>` tags where `prefers-color-scheme` is respected by modern browsers, allowing the pet scene to seamlessly switch between sunny day (light) and starry night (dark).

## 7. Bundling with `@vercel/ncc`
- **Decision**: Use TypeScript compiled & bundled via `@vercel/ncc` to `dist/index.js` with `package.json` `"type": "commonjs"` (or standard CJS output) for Node 20 GitHub Action compatibility.
- **Rationale**: GitHub Actions `runs.using: node20` executes `dist/index.js` directly without running `npm install` on the runner.
