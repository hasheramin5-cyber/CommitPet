# CommitPet Game Rules

CommitPet is **100% stateless**: every stat is computed deterministically from your last 365 days of GitHub contributions.

## Experience Points (XP) & Leveling

- **Daily Base XP (Diminishing Returns)**:
  $$\text{baseXP} = \min(50, \lfloor 10 \times \sqrt{\text{commits}} \rfloor)$$
  - 1 commit = 10 XP
  - 4 commits = 20 XP
  - 9 commits = 30 XP
  - 25+ commits = 50 XP (daily cap)
- **Streak Bonus**:
  $$\text{streakBonus} = \min(25, (\text{streakDay} - 1) \times 2)$$
  Up to +25 bonus XP per day on a 13+ day streak.
- **Level Curve**:
  $$\text{XP}_{\text{level}(L)} = 25 \times (L - 1) \times L$$

## Evolution Stages

| Stage | Level | XP Range |
| :--- | :--- | :--- |
| **Egg** | Lv 1 (or 0 commits) | 0 – 49 XP |
| **Baby** | Lv 2 – 3 | 50 – 299 XP |
| **Child** | Lv 4 – 6 | 300 – 1,049 XP |
| **Teen** | Lv 7 – 11 | 1,050 – 3,299 XP |
| **Adult** | Lv 12 – 19 | 3,300 – 9,499 XP |
| **Legendary** | Lv 20+ | 9,500+ XP |

## Hunger, Health & Moods

- **Hunger (0–100% fullness)**:
  - On a commit day: `min(100, 75 + min(25, commitsToday * 10))`.
  - Inactive days: decays by 15% per day (`max(0, 85 - daysInactive * 15)`).
  - The food bowl in the habitat is full at >= 60%, half-full at 25–59%, and empty below 25%.
- **Health (0–100%, 5 hearts)**:
  - 100% on a commit day, gradually declines during extended inactivity, reaching 0% at 30+ days inactive.
- **Moods (priority order)**:
  1. `happy` (Egg): 0 total contributions (`COMMIT TO HATCH!`).
  2. `ghost`: 30+ days inactive (`REVIVE BY COMMIT!` — never permanent death; your evolution stage is preserved!).
  3. `sick`: 14–29 days inactive (green tint + thermometer).
  4. `sad`: 7–13 days inactive (rain cloud + tear).
  5. `hungry`: hunger <= 40% (3–6 days inactive).
  6. `excited`: committed today (jumping + sparkles).
  7. `sleepy`: local hour is 22:00–05:59 in your configured `timezone` (Zzz).
  8. `happy`: active recently during daytime (idle bounce + heart).
