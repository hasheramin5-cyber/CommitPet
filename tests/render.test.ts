import { describe, expect, it } from 'vitest';
import { addDaysIso, computePetState } from '../src/game/engine.js';
import { renderPetSvg } from '../src/render/svg.js';
import { SPECIES_SPRITES } from '../src/render/sprites/index.js';
import { ContributionCalendar, Mood, Species, Stage } from '../src/types.js';

function makeCalendar(endDate: string, daysCount: number, count: number): ContributionCalendar {
  const days = [];
  for (let i = daysCount - 1; i >= 0; i--) {
    days.push({ date: addDaysIso(endDate, -i), contributionCount: count });
  }
  return { totalContributions: daysCount * count, days };
}

describe('sprite grids', () => {
  const speciesList: Species[] = ['cat', 'dragon', 'robot'];
  const stageList: Stage[] = ['egg', 'baby', 'child', 'teen', 'adult', 'legendary'];

  it('every species and stage sprite grid is 20x20', () => {
    for (const sp of speciesList) {
      for (const st of stageList) {
        const grid = SPECIES_SPRITES[sp].stages[st];
        expect(grid.length, `${sp}/${st} rows`).toBe(20);
        for (let r = 0; r < grid.length; r++) {
          expect(grid[r].length, `${sp}/${st} row ${r} length`).toBe(20);
        }
      }
    }
  });
});

describe('renderPetSvg', () => {
  const speciesList: Species[] = ['cat', 'dragon', 'robot'];
  const stageList: Stage[] = ['egg', 'baby', 'child', 'teen', 'adult', 'legendary'];
  const moodList: Mood[] = ['happy', 'excited', 'hungry', 'sleepy', 'sad', 'sick', 'ghost'];

  it('renders valid, self-contained SVGs under 100 KB for all species x stages x moods', () => {
    const baseState = computePetState(makeCalendar('2026-06-15', 60, 2), {
      username: 'testuser',
      now: new Date('2026-06-15T14:00:00Z'),
    });

    for (const species of speciesList) {
      for (const stage of stageList) {
        for (const mood of moodList) {
          const svg = renderPetSvg(
            { ...baseState, species, stage, mood },
            { theme: 'auto', showStats: true },
          );

          expect(svg.startsWith('<svg ')).toBe(true);
          expect(svg.endsWith('</svg>')).toBe(true);
          expect(svg).toContain('<title>');
          expect(svg).toContain('<desc>');
          expect(svg).toContain('shape-rendering="crispEdges"');
          expect(svg).toContain('@media (prefers-color-scheme: dark)');

          // Hard constraints: no script, no external URLs/fonts/images
          const withoutXmlns = svg.replace('xmlns="http://www.w3.org/2000/svg"', '');
          expect(withoutXmlns.toLowerCase()).not.toContain('<script');
          expect(withoutXmlns.toLowerCase()).not.toContain('http://');
          expect(withoutXmlns.toLowerCase()).not.toContain('https://');
          expect(withoutXmlns.toLowerCase()).not.toContain('<image');
          expect(withoutXmlns.toLowerCase()).not.toContain('@font-face');

          // Size under 100 KB
          const bytes = Buffer.byteLength(svg, 'utf8');
          expect(bytes).toBeLessThan(100 * 1024);
        }
      }
    }
  });

  it('supports light and dark explicit themes without prefers-color-scheme media query', () => {
    const state = computePetState(makeCalendar('2026-06-15', 30, 2), {
      username: 'themedev',
      now: new Date('2026-06-15T14:00:00Z'),
    });

    const lightSvg = renderPetSvg(state, { theme: 'light' });
    expect(lightSvg).not.toContain('@media (prefers-color-scheme: dark)');
    expect(lightSvg).toContain('.c-card { fill: #f8fafc; }');

    const darkSvg = renderPetSvg(state, { theme: 'dark' });
    expect(darkSvg).not.toContain('@media (prefers-color-scheme: dark)');
    expect(darkSvg).toContain('.c-card { fill: #0d1117; }');
  });
});
