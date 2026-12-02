# CommitPet

**A Commit Tamagotchi for your GitHub Profile README.**

CommitPet is a zero-config GitHub Action that generates a self-contained, animated **2D pixel-art pet SVG** driven by your real GitHub contribution activity over the last 365 days. Commit regularly to level up, evolve your pet from an Egg to a Legendary companion, and keep its bowl full and hearts healthy!

---

## Meet the Pets

| Tabby Cat (`cat`) | Pixel Dragon (`dragon`) | Byte Bot (`robot`) |
| :---: | :---: | :---: |
| ![Cat Adult](assets/samples/cat-adult.svg) | ![Dragon Adult](assets/samples/dragon-adult.svg) | ![Robot Adult](assets/samples/robot-adult.svg) |

### Evolution Stages (Egg &rarr; Legendary)

Each species evolves through 6 distinct pixel-art stages with unique silhouettes:

| Egg | Baby | Child |
| :---: | :---: | :---: |
| ![Cat Egg](assets/samples/cat-egg.svg) | ![Cat Baby](assets/samples/cat-baby.svg) | ![Cat Child](assets/samples/cat-child.svg) |
| **Teen** | **Adult** | **Legendary** |
| ![Dragon Teen](assets/samples/dragon-teen.svg) | ![Dragon Adult](assets/samples/dragon-adult.svg) | ![Dragon Legendary](assets/samples/dragon-legendary.svg) |

### Moods & States

Your pet reacts to your daily coding habits in real time:
- **Excited** (committed today: jumping + sparkles)
- **Happy** (active recently: idle bounce + heart)
- **Sleepy** (late night in your timezone: Zzz)
- **Hungry** (3–6 days inactive: empty food bowl)
- **Sad** (7–13 days inactive: rain cloud)
- **Sick** (14–29 days inactive: green tint + thermometer)
- **Ghost** (30+ days inactive: translucent spirit — **never permanent death**, just commit to revive!)

---

## 60-Second Quick Start

1. Open your GitHub Profile repository (`<username>/<username>`).
2. Create `.github/workflows/commitpet.yml` with the workflow below.
3. Enable write permissions: **Settings &rarr; Actions &rarr; General &rarr; Workflow permissions &rarr; Read and write permissions**.
4. Run the workflow once from the **Actions** tab, then embed the SVG in your `README.md`:

```markdown
![My CommitPet](commitpet.svg)
```

---

## Full Workflow Example

```yaml
name: Update CommitPet

on:
  schedule:
    # Runs daily at 00:15 UTC
    - cron: '15 0 * * *'
  workflow_dispatch:
  push:
    branches: [main]
    paths-ignore:
      - 'commitpet.svg'

permissions:
  contents: write

jobs:
  update-pet:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Generate CommitPet SVG
        uses: CommitPet/CommitPet@v1
        with:
          # Zero-config: defaults to repository_owner & github.token
          user_name: ${{ github.repository_owner }}
          github_token: ${{ secrets.GITHUB_TOKEN }}
          species: 'random'   # cat | dragon | robot | random
          theme: 'auto'       # auto | light | dark
          timezone: 'UTC'     # e.g. America/New_York, Europe/London, Asia/Tokyo

      - name: Commit updated SVG if changed
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add commitpet.svg
          if ! git diff --staged --quiet; then
            git commit -m "chore: update CommitPet SVG"
            git push
          else
            echo "No changes to commitpet.svg"
          fi
```

---

## Action Inputs

| Input | Default | Description |
| :--- | :--- | :--- |
| `user_name` | `${{ github.repository_owner }}` | GitHub username to fetch contributions for. |
| `github_token` | `${{ github.token }}` | Token for querying the GitHub GraphQL contributions API. |
| `species` | `random` | `cat`, `dragon`, `robot`, or `random` (deterministic from `user_name`). |
| `pet_name` | `""` | Custom pet name (defaults to `<user_name>pet`, max 14 chars). |
| `theme` | `auto` | `auto` (adapts via `@media (prefers-color-scheme: dark)`), `light`, or `dark`. |
| `timezone` | `UTC` | IANA timezone for streak boundaries and day/night sleepy mood. |
| `svg_file_name` | `commitpet.svg` | Output SVG path relative to the repository root. |
| `show_stats` | `true` | Show full HUD stats (XP bar, hearts, hunger bar, streak, 365d total). |

## Action Outputs

| Output | Description |
| :--- | :--- |
| `svg_path` | Path to the generated SVG file. |
| `species` | Resolved pet species (`cat`, `dragon`, or `robot`). |
| `stage` | Current evolution stage (`egg` .. `legendary`). |
| `mood` | Current mood (`happy`, `excited`, `hungry`, `sleepy`, `sad`, `sick`, `ghost`). |
| `level` | Current pet level. |
| `streak` | Current contribution streak in days. |

---

## How the Game Rules Work

- **Stateless & Deterministic**: No database or committed state file is needed. Everything is calculated purely from your last 365 days of GitHub contributions.
- **Diminishing Returns on XP**: Daily base XP is `min(50, floor(10 * sqrt(commits)))` plus up to `+25` streak bonus, so a single 500-commit burst won't skip evolution stages.
- **Hunger & Health**: Committing refills your pet's food bowl and restores health. Inactivity causes hunger to drop by 15% per day, followed by health decay.

See [docs/GAME_RULES.md](docs/GAME_RULES.md) for the exact formulas.

---

## Troubleshooting

- **`403` / `Permission denied` when pushing `commitpet.svg`**:
  Go to your repository **Settings &rarr; Actions &rarr; General &rarr; Workflow permissions**, select **Read and write permissions**, and save.
- **Private contributions aren't counted**:
  Enable **Include private contributions on my profile** in your GitHub Profile settings, or pass a Personal Access Token with `read:user` scope as `github_token`.
- **My pet looks sleepy during the day**:
  Set `timezone` to your local IANA timezone (e.g., `America/Los_Angeles` or `Europe/Berlin`).

---

## Local CLI

You can test CommitPet locally with a JSON fixture without hitting the GitHub API:

```bash
npm ci
npm run cli -- --fixture tests/fixtures/sample.json --species dragon --out preview.svg
```

---

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Game Rules](docs/GAME_RULES.md)
- [Adding a New Species](docs/ADDING_A_SPECIES.md)
- [Contributing](CONTRIBUTING.md)

## Roadmap

- Additional community species (Fox, Owl, Axolotl)
- Optional seasonal/holiday background accessories
- Achievement badges in the HUD

## Credits

Built with 100% original TypeScript, custom 20x20 pixel-art sprite maps, and a custom 5x7 bitmap pixel font. Licensed under the [MIT License](LICENSE).
