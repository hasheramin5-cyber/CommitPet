export type Species = 'cat' | 'dragon' | 'robot';
export type SpeciesInput = Species | 'random';

export type Stage = 'egg' | 'baby' | 'child' | 'teen' | 'adult' | 'legendary';

export type Mood =
  | 'happy'
  | 'excited'
  | 'hungry'
  | 'sleepy'
  | 'sad'
  | 'sick'
  | 'ghost';

export type Theme = 'auto' | 'light' | 'dark';

export interface ContributionDay {
  /** ISO date string YYYY-MM-DD */
  date: string;
  contributionCount: number;
}

export interface ContributionCalendar {
  totalContributions: number;
  days: ContributionDay[];
}

export interface ActionInputs {
  userName: string;
  githubToken: string;
  species: SpeciesInput;
  petName: string;
  theme: Theme;
  timezone: string;
  svgFileName: string;
  showStats: boolean;
}

export interface GameOptions {
  username: string;
  species?: SpeciesInput;
  petName?: string;
  timezone?: string;
  /** Optional override for "today" (YYYY-MM-DD) or current timestamp, useful for deterministic tests */
  now?: Date;
}

export interface PetState {
  username: string;
  petName: string;
  species: Species;
  stage: Stage;
  mood: Mood;
  level: number;
  totalXp: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  totalContributions: number;
  commitsToday: number;
  currentStreak: number;
  longestStreak: number;
  daysSinceLastContribution: number | null;
  /** Fullness from 0 (starving) to 100 (full) */
  hunger: number;
  /** Health from 0 to 100 (mapped to 5 hearts) */
  health: number;
  /** Local hour (0-23) in the user's timezone */
  localHour: number;
  /** Local date string (YYYY-MM-DD) in the user's timezone */
  todayDate: string;
  /** Friendly status message for the speech bubble */
  message: string;
}
