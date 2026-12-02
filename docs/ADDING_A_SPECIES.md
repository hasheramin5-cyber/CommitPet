# Adding a New Species to CommitPet

New pet species are defined as readable **20x20 ASCII sprite maps** in `src/render/sprites/`.

## Step 1: Create the Sprite File

Create `src/render/sprites/<species>.ts` implementing `SpeciesSprites` with all 6 evolution stages (`egg`, `baby`, `child`, `teen`, `adult`, `legendary`).

Each stage is an array of **20 strings**, each **20 characters** wide:

| Character | Meaning |
| :--- | :--- |
| `.` | Transparent |
| `O` | Outline |
| `1` | Primary body color |
| `2` | Secondary color (stripes, wings, joints) |
| `3` | Belly / muzzle / display panel |
| `4` | Accent (collar bell, horns, visor, crown) |
| `E` | Eye pixel (animated for blinking) |
| `W` | Eye highlight (white sparkle) |
| `B` | Cheek blush |

> **Design tip**: Rest your pet's feet on row 19 (the bottom row) so it sits cleanly on the grass!

## Step 2: Register the Palette & Species

1. Add the species name to `Species` in `src/types.ts` and `CONCRETE_SPECIES` / `VALID_SPECIES` in `src/game/validation.ts`.
2. Add a color palette entry in `SPECIES_PALETTES` in `src/render/palette.ts`.
3. Register the sprite object in `SPECIES_SPRITES` in `src/render/sprites/index.ts`.

## Step 3: Verify

```bash
npm test
npm run generate:samples
npm run build
```
