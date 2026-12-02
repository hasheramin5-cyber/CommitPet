import { describe, expect, it } from 'vitest';
import { addDaysIso, computePetState } from '../src/game/engine.js';
import {
  resolveSpecies,
  validateActionInputs,
  ValidationError,
} from '../src/game/validation.js';
import { ContributionCalendar } from '../src/types.js';

function makeCalendar(
  endDate: string,
  daysCount: number,
  generator: (daysAgo: number, date: string) => number,
): ContributionCalendar {
  const days = [];
  let total = 0;
  for (let i = daysCount - 1; i >= 0; i--) {
    const date = addDaysIso(endDate, -i);
    const count = generator(i, date);
    total += count;
    days.push({ date, contributionCount: count });
  }
  return { totalContributions: total, days };
}

const FIXED_NOW = new Date('2026-06-15T14:00:00Z');
const TODAY = '2026-06-15';

describe('validation', () => {
  it('resolves random species deterministically from username', () => {
    const a = resolveSpecies('random', 'octocat');
    const b = resolveSpecies('random', 'OCTOCAT');
    expect(a).toBe(b);
    expect(['cat', 'dragon', 'robot']).toContain(a);
  });

  it('rejects invalid species, theme, timezone, and svg filename', () => {
    expect(() =>
      validateActionInputs({
        userName: 'octocat',
        githubToken: 'tok',
        species: 'unicorn',
        petName: '',
        theme: 'auto',
        timezone: 'UTC',
        svgFileName: 'pet.svg',
        showStats: 'true',
      }),
    ).toThrow(ValidationError);

    expect(() =>
      validateActionInputs({
        userName: 'octocat',
        githubToken: 'tok',
        species: 'cat',
        petName: '',
        theme: 'neon',
        timezone: 'UTC',
        svgFileName: 'pet.svg',
        showStats: 'true',
      }),
    ).toThrow(ValidationError);

    expect(() =>
      validateActionInputs({
        userName: 'octocat',
        githubToken: 'tok',
        species: 'cat',
        petName: '',
        theme: 'auto',
        timezone: 'Mars/Olympus',
        svgFileName: 'pet.svg',
        showStats: 'true',
      }),
    ).toThrow(ValidationError);

    expect(() =>
      validateActionInputs({
        userName: 'octocat',
        githubToken: 'tok',
        species: 'cat',
        petName: '',
        theme: 'auto',
        timezone: 'UTC',
        svgFileName: 'pet.png',
        showStats: 'true',
      }),
    ).toThrow(ValidationError);
  });
});

describe('computePetState', () => {
  it('handles brand new user with zero contributions (waiting Egg)', () => {
    const cal = makeCalendar(TODAY, 365, () => 0);
    const state = computePetState(cal, {
      username: 'newdev',
      species: 'cat',
      now: FIXED_NOW,
    });

    expect(state.stage).toBe('egg');
    expect(state.level).toBe(1);
    expect(state.totalXp).toBe(0);
    expect(state.mood).toBe('happy');
    expect(state.hunger).toBe(80);
    expect(state.health).toBe(100);
    expect(state.currentStreak).toBe(0);
    expect(state.daysSinceLastContribution).toBeNull();
    expect(state.message).toBe('COMMIT TO HATCH!');
  });

  it('rewards steady daily committer with excited mood and high hunger/health', () => {
    const cal = makeCalendar(TODAY, 365, (daysAgo) => (daysAgo < 30 ? 3 : 0));
    const state = computePetState(cal, {
      username: 'steadydev',
      species: 'dragon',
      now: FIXED_NOW,
    });

    expect(state.mood).toBe('excited');
    expect(state.commitsToday).toBe(3);
    expect(state.currentStreak).toBe(30);
    expect(state.longestStreak).toBe(30);
    expect(state.hunger).toBe(100);
    expect(state.health).toBe(100);
    expect(['child', 'teen']).toContain(state.stage);
  });

  it('reaches legendary stage on a long 300-day streak', () => {
    const cal = makeCalendar(TODAY, 365, (daysAgo) => (daysAgo < 300 ? 4 : 0));
    const state = computePetState(cal, {
      username: 'legenddev',
      species: 'robot',
      now: FIXED_NOW,
    });

    expect(state.stage).toBe('legendary');
    expect(state.level).toBeGreaterThanOrEqual(20);
    expect(state.currentStreak).toBe(300);
    expect(state.mood).toBe('excited');
  });

  it('shows hungry mood after 4 days of inactivity', () => {
    const cal = makeCalendar(TODAY, 365, (daysAgo) =>
      daysAgo >= 4 && daysAgo < 40 ? 2 : 0,
    );
    const state = computePetState(cal, {
      username: 'hungrydev',
      species: 'cat',
      now: FIXED_NOW,
    });

    expect(state.daysSinceLastContribution).toBe(4);
    expect(state.hunger).toBeLessThanOrEqual(40);
    expect(state.mood).toBe('hungry');
    expect(state.currentStreak).toBe(0);
  });

  it('shows sad mood after a 10-day gap', () => {
    const cal = makeCalendar(TODAY, 365, (daysAgo) =>
      daysAgo >= 10 && daysAgo < 60 ? 2 : 0,
    );
    const state = computePetState(cal, {
      username: 'saddev',
      species: 'cat',
      now: FIXED_NOW,
    });

    expect(state.daysSinceLastContribution).toBe(10);
    expect(state.mood).toBe('sad');
    expect(state.health).toBeLessThan(50);
  });

  it('shows sick mood after a 20-day gap', () => {
    const cal = makeCalendar(TODAY, 365, (daysAgo) =>
      daysAgo >= 20 && daysAgo < 80 ? 2 : 0,
    );
    const state = computePetState(cal, {
      username: 'sickdev',
      species: 'dragon',
      now: FIXED_NOW,
    });

    expect(state.daysSinceLastContribution).toBe(20);
    expect(state.mood).toBe('sick');
    expect(state.health).toBeGreaterThan(0);
    expect(state.health).toBeLessThan(30);
  });

  it('shows ghost mood after a 60-day gap (never permanent death)', () => {
    const cal = makeCalendar(TODAY, 365, (daysAgo) =>
      daysAgo >= 60 && daysAgo < 120 ? 3 : 0,
    );
    const state = computePetState(cal, {
      username: 'ghostdev',
      species: 'robot',
      now: FIXED_NOW,
    });

    expect(state.daysSinceLastContribution).toBe(60);
    expect(state.mood).toBe('ghost');
    expect(state.health).toBe(0);
    expect(state.hunger).toBe(0);
    expect(state.stage).not.toBe('egg'); // preserves earned evolution stage
  });

  it('applies diminishing returns on a huge burst of commits in a single day', () => {
    const cal = makeCalendar(TODAY, 365, (daysAgo) => (daysAgo === 0 ? 500 : 0));
    const state = computePetState(cal, {
      username: 'burstdev',
      species: 'cat',
      now: FIXED_NOW,
    });

    // 500 commits in 1 day is capped at 50 XP -> level 2 (baby), NOT adult/legendary
    expect(state.totalXp).toBe(50);
    expect(state.level).toBe(2);
    expect(state.stage).toBe('baby');
  });

  it('shows sleepy mood late at night when not committed today', () => {
    const cal = makeCalendar(TODAY, 365, (daysAgo) =>
      daysAgo >= 1 && daysAgo < 15 ? 2 : 0,
    );
    const nightNow = new Date('2026-06-15T23:30:00Z');
    const state = computePetState(cal, {
      username: 'nightdev',
      species: 'cat',
      timezone: 'UTC',
      now: nightNow,
    });

    expect(state.localHour).toBe(23);
    expect(state.mood).toBe('sleepy');
    expect(state.currentStreak).toBe(14); // yesterday's streak still active!
  });

  it('respects user timezone for localHour and todayDate', () => {
    const cal = makeCalendar('2026-06-15', 30, (daysAgo) => (daysAgo === 0 ? 1 : 0));
    // 2026-06-15T20:00:00Z is 2026-06-16T05:00:00+09:00 in Asia/Tokyo
    const state = computePetState(cal, {
      username: 'tokyodev',
      timezone: 'Asia/Tokyo',
      now: new Date('2026-06-15T20:00:00Z'),
    });

    expect(state.todayDate).toBe('2026-06-16');
    expect(state.localHour).toBe(5);
    expect(state.daysSinceLastContribution).toBe(1);
    expect(state.mood).toBe('sleepy');
  });
});
