import * as fs from 'node:fs';
import * as path from 'node:path';
import { addDaysIso, computePetState } from './game/engine.js';
import { renderPetSvg } from './render/svg.js';
import { ContributionCalendar, Mood, Species, Stage, Theme } from './types.js';

function makeFixtureCalendar(
  endDate: string,
  daysCount: number,
  generator: (daysAgo: number) => number,
): ContributionCalendar {
  const days = [];
  let total = 0;
  for (let i = daysCount - 1; i >= 0; i--) {
    const date = addDaysIso(endDate, -i);
    const count = generator(i);
    total += count;
    days.push({ date, contributionCount: count });
  }
  return { totalContributions: total, days };
}

function generateAllSamples(outDir: string): void {
  fs.mkdirSync(outDir, { recursive: true });
  const now = new Date('2026-06-15T14:00:00Z');
  const today = '2026-06-15';
  const speciesList: Species[] = ['cat', 'dragon', 'robot'];

  // 1. Generate all 3 species x 6 stages (happy/excited)
  const stageConfigs: Array<{ stage: Stage; cal: ContributionCalendar }> = [
    { stage: 'egg', cal: makeFixtureCalendar(today, 365, () => 0) },
    { stage: 'baby', cal: makeFixtureCalendar(today, 365, (d) => (d < 5 ? 2 : 0)) },
    { stage: 'child', cal: makeFixtureCalendar(today, 365, (d) => (d < 18 ? 3 : 0)) },
    { stage: 'teen', cal: makeFixtureCalendar(today, 365, (d) => (d < 45 ? 3 : 0)) },
    { stage: 'adult', cal: makeFixtureCalendar(today, 365, (d) => (d < 120 ? 3 : 0)) },
    { stage: 'legendary', cal: makeFixtureCalendar(today, 365, (d) => (d < 300 ? 4 : 0)) },
  ];

  const sampleNames: Record<Species, string> = {
    cat: 'WHISKERS',
    dragon: 'EMBER',
    robot: 'BYTE-BOT',
  };

  for (const species of speciesList) {
    for (const cfg of stageConfigs) {
      const state = computePetState(cfg.cal, {
        username: `${species}-${cfg.stage}`,
        petName: sampleNames[species],
        species,
        now,
      });
      const svg = renderPetSvg(state, { theme: 'auto', showStats: true });
      const filePath = path.join(outDir, `${species}-${cfg.stage}.svg`);
      fs.writeFileSync(filePath, svg, 'utf8');
    }
  }

  // 2. Generate all 7 moods for each species (at adult/child stage)
  const moodConfigs: Array<{ mood: Mood; cal: ContributionCalendar; nowOverride?: Date }> = [
    { mood: 'happy', cal: makeFixtureCalendar(today, 365, (d) => (d >= 1 && d < 60 ? 2 : 0)) },
    { mood: 'excited', cal: makeFixtureCalendar(today, 365, (d) => (d < 60 ? 3 : 0)) },
    { mood: 'hungry', cal: makeFixtureCalendar(today, 365, (d) => (d >= 4 && d < 60 ? 2 : 0)) },
    {
      mood: 'sleepy',
      cal: makeFixtureCalendar(today, 365, (d) => (d >= 1 && d < 60 ? 2 : 0)),
      nowOverride: new Date('2026-06-15T23:30:00Z'),
    },
    { mood: 'sad', cal: makeFixtureCalendar(today, 365, (d) => (d >= 10 && d < 70 ? 2 : 0)) },
    { mood: 'sick', cal: makeFixtureCalendar(today, 365, (d) => (d >= 20 && d < 90 ? 2 : 0)) },
    { mood: 'ghost', cal: makeFixtureCalendar(today, 365, (d) => (d >= 45 && d < 120 ? 3 : 0)) },
  ];

  for (const species of speciesList) {
    for (const cfg of moodConfigs) {
      const state = computePetState(cfg.cal, {
        username: `${species}-${cfg.mood}`,
        petName: sampleNames[species],
        species,
        now: cfg.nowOverride ?? now,
      });
      const svg = renderPetSvg(state, { theme: 'auto', showStats: true });
      const filePath = path.join(outDir, `${species}-mood-${cfg.mood}.svg`);
      fs.writeFileSync(filePath, svg, 'utf8');
    }
  }

  console.log(`Generated ${speciesList.length * (stageConfigs.length + moodConfigs.length)} sample SVGs in ${outDir}`);
}

function parseArg(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length) {
    return args[idx + 1];
  }
  return undefined;
}

function main(): void {
  const args = process.argv.slice(2);

  if (args.includes('--samples')) {
    const outDir = parseArg(args, '--out-dir') ?? path.resolve(process.cwd(), 'assets/samples');
    generateAllSamples(outDir);
    return;
  }

  const fixturePath = parseArg(args, '--fixture');
  if (!fixturePath) {
    console.error(
      'Usage:\n' +
        '  tsx src/cli.ts --samples [--out-dir assets/samples]\n' +
        '  tsx src/cli.ts --fixture <path.json> [--species cat|dragon|robot|random] [--username dev] [--pet-name Pixel] [--theme auto|light|dark] [--timezone UTC] [--out commitpet.svg]',
    );
    process.exit(1);
  }

  const raw = fs.readFileSync(path.resolve(fixturePath), 'utf8');
  const calendar = JSON.parse(raw) as ContributionCalendar;
  const username = parseArg(args, '--username') ?? 'dev';
  const species = (parseArg(args, '--species') ?? 'random') as Species | 'random';
  const petName = parseArg(args, '--pet-name');
  const theme = (parseArg(args, '--theme') ?? 'auto') as Theme;
  const timezone = parseArg(args, '--timezone') ?? 'UTC';
  const outFile = parseArg(args, '--out') ?? 'commitpet.svg';
  const showStats = parseArg(args, '--show-stats') !== 'false';

  const state = computePetState(calendar, {
    username,
    species,
    petName,
    timezone,
  });

  const svg = renderPetSvg(state, { theme, showStats });
  const resolvedOut = path.resolve(outFile);
  fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
  fs.writeFileSync(resolvedOut, svg, 'utf8');
  console.log(`Generated ${resolvedOut} (${Buffer.byteLength(svg, 'utf8')} bytes)`);
}

main();
