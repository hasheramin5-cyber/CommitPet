# Contributing to CommitPet

Thank you for your interest in contributing to **CommitPet**!

## Development Setup

```bash
npm ci
npm test
npm run lint
npm run typecheck
npm run build
```

## Making Changes

1. Create a feature branch from `main`.
2. Make your changes in `src/` and add or update unit tests in `tests/`.
3. If you modified `src/render/` or sprites, regenerate sample SVGs:
   ```bash
   npm run generate:samples
   ```
4. Build the Action bundle (`dist/index.js`):
   ```bash
   npm run build
   ```
5. Ensure `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` all pass, and commit `dist/` alongside your changes.

## Adding a New Pet Species

Want to add a new pixel-art pet (e.g., Fox, Owl, Slime)? See [docs/ADDING_A_SPECIES.md](docs/ADDING_A_SPECIES.md) for the 20x20 sprite map format and checklist.
