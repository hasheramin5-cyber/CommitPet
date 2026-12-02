# CommitPet Architecture

CommitPet is a stateless, deterministic GitHub Action written in TypeScript (Node 20).

## Directory Structure

```text
src/
├── api/
│   └── github.ts          # GitHub GraphQL client (contributionsCollection.contributionCalendar)
├── game/
│   ├── engine.ts          # Pure function computePetState(calendar, options) -> PetState
│   └── validation.ts      # Input validation, timezone checks, deterministic random species
├── render/
│   ├── palette.ts         # Species palettes, mood color overrides, light/dark CSS classes
│   ├── pixelFont.ts       # Custom 5x7 bitmap pixel font rendered as merged <rect> elements
│   ├── svg.ts             # Self-contained SVG scene builder (habitat, HUD, animations)
│   └── sprites/
│       ├── common.ts      # 20x20 sprite grid renderer & eye/mood layer separation
│       ├── cat.ts         # Tabby Cat sprites (6 stages)
│       ├── dragon.ts      # Pixel Dragon sprites (6 stages)
│       ├── robot.ts       # Byte Bot sprites (6 stages)
│       └── index.ts       # Species registry
├── types.ts               # Shared TypeScript interfaces
├── index.ts               # GitHub Action entrypoint (bundled into dist/index.js)
└── cli.ts                 # Local CLI for fixture testing and sample generation
```

## Data Flow

1. **Input Validation (`src/game/validation.ts`)**: Validates `user_name`, `github_token`, `species`, `theme`, `timezone`, `svg_file_name`, and `show_stats`.
2. **Data Fetch (`src/api/github.ts`)**: Queries GitHub's GraphQL endpoint for the last 365 days of `contributionCalendar` data.
3. **Pure Simulation (`src/game/engine.ts`)**: Computes XP, level, evolution stage, streaks, hunger, health, mood, and speech-bubble message purely from the calendar and current local date/hour in the user's timezone.
4. **SVG Rendering (`src/render/svg.ts`)**: Produces a single self-contained SVG (`viewBox="0 0 400 140"`, `width="800"`, `height="280"`, `shape-rendering="crispEdges"`) with CSS `@keyframes` animations, `@media (prefers-color-scheme: dark)` support, `<title>`, `<desc>`, and zero `<script>` or external URLs.
