import { ActionInputs, Species, SpeciesInput, Theme } from '../types.js';

const VALID_SPECIES: readonly SpeciesInput[] = ['cat', 'dragon', 'robot', 'random'];
const CONCRETE_SPECIES: readonly Species[] = ['cat', 'dragon', 'robot'];
const VALID_THEMES: readonly Theme[] = ['auto', 'light', 'dark'];

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export function validateSpecies(value: string): SpeciesInput {
  const normalized = value.trim().toLowerCase();
  if ((VALID_SPECIES as readonly string[]).includes(normalized)) {
    return normalized as SpeciesInput;
  }
  throw new ValidationError(
    `Invalid species "${value}". Must be one of: ${VALID_SPECIES.join(', ')}.`,
  );
}

export function validateTheme(value: string): Theme {
  const normalized = value.trim().toLowerCase();
  if ((VALID_THEMES as readonly string[]).includes(normalized)) {
    return normalized as Theme;
  }
  throw new ValidationError(
    `Invalid theme "${value}". Must be one of: ${VALID_THEMES.join(', ')}.`,
  );
}

export function validateTimezone(value: string): string {
  const tz = value.trim() || 'UTC';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz }).format(new Date());
    return tz;
  } catch {
    throw new ValidationError(
      `Invalid timezone "${value}". Must be a valid IANA timezone (e.g. "UTC", "America/New_York", "Asia/Tokyo").`,
    );
  }
}

export function validateSvgFileName(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new ValidationError('svg_file_name must not be empty.');
  }
  if (!trimmed.toLowerCase().endsWith('.svg')) {
    throw new ValidationError(`svg_file_name "${trimmed}" must end with ".svg".`);
  }
  if (trimmed.includes('..')) {
    throw new ValidationError(`svg_file_name "${trimmed}" must not contain "..".`);
  }
  return trimmed;
}

export function parseBooleanInput(value: string, fieldName: string): boolean {
  const normalized = value.trim().toLowerCase();
  if (normalized === '' || normalized === 'true' || normalized === '1' || normalized === 'yes') {
    return true;
  }
  if (normalized === 'false' || normalized === '0' || normalized === 'no') {
    return false;
  }
  throw new ValidationError(
    `Invalid boolean value "${value}" for ${fieldName}. Use "true" or "false".`,
  );
}

/**
 * Deterministically maps a username to one of the concrete species using FNV-1a hash.
 */
export function resolveSpecies(species: SpeciesInput, username: string): Species {
  if (species !== 'random') {
    return species;
  }
  let hash = 2166136261;
  const input = username.trim().toLowerCase();
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const index = (hash >>> 0) % CONCRETE_SPECIES.length;
  return CONCRETE_SPECIES[index];
}

export function sanitizePetName(name: string | undefined, username: string): string {
  const raw = (name ?? '').trim();
  const base = raw || `${username.trim()}pet`;
  // Keep printable ASCII characters for the 5x7 pixel font
  const cleaned = base.replace(/[^\x20-\x7E]/g, '').trim();
  const fallback = cleaned || 'COMMITPET';
  return fallback.slice(0, 14).toUpperCase();
}

export function validateActionInputs(raw: {
  userName: string;
  githubToken: string;
  species: string;
  petName: string;
  theme: string;
  timezone: string;
  svgFileName: string;
  showStats: string;
}): ActionInputs {
  const userName = raw.userName.trim();
  if (!userName) {
    throw new ValidationError('user_name is required and cannot be empty.');
  }
  const githubToken = raw.githubToken.trim();
  if (!githubToken) {
    throw new ValidationError('github_token is required and cannot be empty.');
  }

  return {
    userName,
    githubToken,
    species: validateSpecies(raw.species || 'random'),
    petName: sanitizePetName(raw.petName, userName),
    theme: validateTheme(raw.theme || 'auto'),
    timezone: validateTimezone(raw.timezone || 'UTC'),
    svgFileName: validateSvgFileName(raw.svgFileName || 'commitpet.svg'),
    showStats: parseBooleanInput(raw.showStats || 'true', 'show_stats'),
  };
}
