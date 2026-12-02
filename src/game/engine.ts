import {
  ContributionCalendar,
  ContributionDay,
  GameOptions,
  Mood,
  PetState,
  Stage,
} from '../types.js';
import { resolveSpecies, sanitizePetName, validateTimezone } from './validation.js';

const MOOD_MESSAGES: Record<Mood, readonly string[]> = {
  happy: [
    'FEELING GREAT!',
    'READY TO CODE!',
    'NICE STREAK!',
    'KEEP BUILDING!',
  ],
  excited: [
    'YAY! NEW COMMITS!',
    'SO MUCH ENERGY!',
    'CODE PARTY TIME!',
    'DELICIOUS COMMITS!',
  ],
  hungry: [
    'FEED ME A COMMIT!',
    'TUMMY RUMBLING...',
    'NEED A GIT PUSH!',
    'BOWL IS EMPTY!',
  ],
  sleepy: [
    'ZZZ... DREAMING...',
    'RESTING MY EYES...',
    'NIGHTY NIGHT...',
    'ZZZ... GIT SLEEP',
  ],
  sad: [
    'MISS YOUR COMMITS',
    'SO LONELY HERE...',
    'WHERE DID YOU GO?',
    'PUSH SOMETHING?',
  ],
  sick: [
    'NEED CODE MEDICINE',
    'NOT FEELING WELL..',
    'SEND A COMMIT...',
    'COUGH... GIT HELP',
  ],
  ghost: [
    'REVIVE BY COMMIT!',
    'BOO! PUSH TO HEAL',
    'STILL WAITING...',
    'COMMIT TO REVIVE!',
  ],
};

/**
 * Formats a Date into { date: 'YYYY-MM-DD', hour: 0..23 } in the given IANA timezone.
 */
export function getLocalDateAndHour(
  now: Date,
  timezone: string,
): { todayDate: string; localHour: number } {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  });
  const parts = formatter.formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '00';

  const year = get('year');
  const month = get('month');
  const day = get('day');
  const hour = Number.parseInt(get('hour'), 10) % 24;
  return {
    todayDate: `${year}-${month}-${day}`,
    localHour: Number.isNaN(hour) ? 0 : hour,
  };
}

/**
 * Returns the number of calendar days between two YYYY-MM-DD strings (b - a).
 */
export function diffDaysIso(a: string, b: string): number {
  const msA = Date.parse(`${a}T00:00:00Z`);
  const msB = Date.parse(`${b}T00:00:00Z`);
  return Math.round((msB - msA) / 86_400_000);
}

/**
 * Adds `deltaDays` to a YYYY-MM-DD string in UTC.
 */
export function addDaysIso(isoDate: string, deltaDays: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

/**
 * XP required to reach a given level (level 1 starts at 0 XP).
 * Curve: 25 * (L - 1) * L
 * L1=0, L2=50, L3=150, L4=300, L5=500, L7=1050, L12=3300, L20=9500
 */
export function xpRequiredForLevel(level: number): number {
  if (level <= 1) return 0;
  return 25 * (level - 1) * level;
}

export function computeLevelFromXp(totalXp: number): {
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
} {
  let level = 1;
  while (xpRequiredForLevel(level + 1) <= totalXp) {
    level++;
  }
  const currentFloor = xpRequiredForLevel(level);
  const nextFloor = xpRequiredForLevel(level + 1);
  return {
    level,
    xpIntoLevel: totalXp - currentFloor,
    xpForNextLevel: nextFloor - currentFloor,
  };
}

export function computeStage(level: number, totalContributions: number): Stage {
  if (totalContributions === 0 || level <= 1) return 'egg';
  if (level <= 3) return 'baby';
  if (level <= 6) return 'child';
  if (level <= 11) return 'teen';
  if (level <= 19) return 'adult';
  return 'legendary';
}

/**
 * Daily XP with diminishing returns:
 * - Base XP = min(50, floor(10 * sqrt(count)))
 * - Streak bonus = min(25, consecutiveActiveDayIndex * 2)
 */
export function computeDailyXp(count: number, consecutiveActiveDayIndex: number): number {
  if (count <= 0) return 0;
  const base = Math.min(50, Math.floor(10 * Math.sqrt(count)));
  const streakBonus = Math.min(25, Math.max(0, consecutiveActiveDayIndex) * 2);
  return base + streakBonus;
}

export function computeHunger(
  totalContributions: number,
  daysSinceLast: number | null,
  commitsToday: number,
): number {
  if (totalContributions === 0 || daysSinceLast === null) {
    return 80;
  }
  if (daysSinceLast === 0) {
    return Math.min(100, 75 + Math.min(25, commitsToday * 10));
  }
  return Math.max(0, 85 - daysSinceLast * 15);
}

export function computeHealth(
  totalContributions: number,
  daysSinceLast: number | null,
): number {
  if (totalContributions === 0 || daysSinceLast === null) {
    return 100;
  }
  if (daysSinceLast === 0) return 100;
  if (daysSinceLast <= 2) return 100 - daysSinceLast * 5;
  if (daysSinceLast <= 6) return Math.max(50, 90 - (daysSinceLast - 2) * 10);
  if (daysSinceLast < 30) {
    // Gradual decline from 45 at day 7 down to 5 at day 29
    return Math.max(5, Math.round(45 - ((daysSinceLast - 7) * 40) / 22));
  }
  return 0;
}

export function computeMood(params: {
  totalContributions: number;
  daysSinceLast: number | null;
  commitsToday: number;
  hunger: number;
  localHour: number;
}): Mood {
  const { totalContributions, daysSinceLast, commitsToday, hunger, localHour } = params;

  if (totalContributions === 0 || daysSinceLast === null) {
    return 'happy';
  }
  if (daysSinceLast >= 30) {
    return 'ghost';
  }
  if (daysSinceLast >= 14) {
    return 'sick';
  }
  if (daysSinceLast >= 7) {
    return 'sad';
  }
  if (hunger <= 40) {
    return 'hungry';
  }
  if (commitsToday > 0) {
    return 'excited';
  }
  if (localHour >= 22 || localHour < 6) {
    return 'sleepy';
  }
  return 'happy';
}

function selectMessage(
  mood: Mood,
  totalContributions: number,
  todayDate: string,
  commitsToday: number,
): string {
  if (totalContributions === 0) {
    return 'COMMIT TO HATCH!';
  }
  const pool = MOOD_MESSAGES[mood];
  let seed = commitsToday;
  for (let i = 0; i < todayDate.length; i++) {
    seed += todayDate.charCodeAt(i);
  }
  return pool[seed % pool.length];
}

/**
 * Pure function that computes the complete CommitPet state from a 365-day
 * GitHub contribution calendar and options.
 */
export function computePetState(
  calendar: ContributionCalendar,
  options: GameOptions,
): PetState {
  const timezone = validateTimezone(options.timezone ?? 'UTC');
  const now = options.now ?? new Date();
  const { todayDate, localHour } = getLocalDateAndHour(now, timezone);

  const species = resolveSpecies(options.species ?? 'random', options.username);
  const petName = sanitizePetName(options.petName, options.username);

  // Deduplicate and sort days up to todayDate
  const dayMap = new Map<string, number>();
  for (const d of calendar.days) {
    if (d.date <= todayDate) {
      const prev = dayMap.get(d.date) ?? 0;
      dayMap.set(d.date, prev + Math.max(0, d.contributionCount));
    }
  }

  const sortedDays: ContributionDay[] = Array.from(dayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, contributionCount]) => ({ date, contributionCount }));

  let totalXp = 0;
  let totalContributions = 0;
  let longestStreak = 0;
  let runningStreak = 0;
  let prevActiveDate: string | null = null;
  let lastContributionDate: string | null = null;

  for (const day of sortedDays) {
    totalContributions += day.contributionCount;
    if (day.contributionCount > 0) {
      if (prevActiveDate !== null && diffDaysIso(prevActiveDate, day.date) === 1) {
        runningStreak++;
      } else {
        runningStreak = 1;
      }
      if (runningStreak > longestStreak) {
        longestStreak = runningStreak;
      }
      totalXp += computeDailyXp(day.contributionCount, runningStreak - 1);
      prevActiveDate = day.date;
      lastContributionDate = day.date;
    } else {
      runningStreak = 0;
    }
  }

  // Fallback: if calendar.totalContributions was provided and sortedDays had 0, keep computed sum
  const commitsToday = dayMap.get(todayDate) ?? 0;

  // Current streak: counts consecutive active days ending today, or ending yesterday if today has 0 commits yet
  let currentStreak = 0;
  let cursor = commitsToday > 0 ? todayDate : addDaysIso(todayDate, -1);
  while ((dayMap.get(cursor) ?? 0) > 0) {
    currentStreak++;
    cursor = addDaysIso(cursor, -1);
  }

  const daysSinceLastContribution =
    lastContributionDate !== null ? Math.max(0, diffDaysIso(lastContributionDate, todayDate)) : null;

  const { level, xpIntoLevel, xpForNextLevel } = computeLevelFromXp(totalXp);
  const stage = computeStage(level, totalContributions);
  const hunger = computeHunger(totalContributions, daysSinceLastContribution, commitsToday);
  const health = computeHealth(totalContributions, daysSinceLastContribution);
  const mood = computeMood({
    totalContributions,
    daysSinceLast: daysSinceLastContribution,
    commitsToday,
    hunger,
    localHour,
  });
  const message = selectMessage(mood, totalContributions, todayDate, commitsToday);

  return {
    username: options.username,
    petName,
    species,
    stage,
    mood,
    level,
    totalXp,
    xpIntoLevel,
    xpForNextLevel,
    totalContributions,
    commitsToday,
    currentStreak,
    longestStreak,
    daysSinceLastContribution,
    hunger,
    health,
    localHour,
    todayDate,
    message,
  };
}
