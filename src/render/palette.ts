import { Mood, Species, Theme } from '../types.js';

export interface SpeciesPalette {
  outline: string;
  primary: string;
  secondary: string;
  belly: string;
  accent: string;
  eye: string;
  blush: string;
}

export const SPECIES_PALETTES: Record<Species, SpeciesPalette> = {
  cat: {
    outline: '#2b2024',
    primary: '#f4a261', // warm ginger orange
    secondary: '#e76f51', // tabby stripes / ear tips
    belly: '#fff1e6', // cream muzzle & belly
    accent: '#ffd166', // collar bell / crown
    eye: '#1d1e2c',
    blush: '#ff8fa3',
  },
  dragon: {
    outline: '#16262e',
    primary: '#2ec4b6', // vibrant teal scales
    secondary: '#1b998b', // dorsal ridges / wings
    belly: '#cbf3f0', // pale mint belly plates
    accent: '#ff9f1c', // horns / fire / crest
    eye: '#1d1e2c',
    blush: '#ffbf69',
  },
  robot: {
    outline: '#1f2937',
    primary: '#94a3b8', // brushed steel chassis
    secondary: '#64748b', // joints & armor plates
    belly: '#e2e8f0', // chest display panel
    accent: '#38bdf8', // glowing cyan visor / antenna
    eye: '#0f172a',
    blush: '#f472b6',
  },
};

export function getMoodAdjustedPalette(species: Species, mood: Mood): SpeciesPalette {
  const base = { ...SPECIES_PALETTES[species] };
  if (mood === 'sick') {
    return {
      ...base,
      primary: '#84cc16', // queasy lime tint
      secondary: '#65a30d',
      belly: '#ecfccb',
      blush: '#a3e635',
    };
  }
  if (mood === 'ghost') {
    return {
      ...base,
      outline: '#64748b',
      primary: '#cbd5e1',
      secondary: '#94a3b8',
      belly: '#f8fafc',
      accent: '#a5f3fc',
      eye: '#334155',
      blush: '#cbd5e1',
    };
  }
  return base;
}

/**
 * Generates direct CSS class rules for light/dark themes (universally supported
 * across browsers, GitHub camo proxy, and resvg without CSS custom properties).
 */
export function buildThemeCss(theme: Theme): string {
  const lightRules = `
    .c-card { fill: #f8fafc; }
    .c-card-border { stroke: #cbd5e1; }
    .c-sky-top { fill: #bae6fd; }
    .c-sky-bot { fill: #e0f2fe; }
    .c-ground { fill: #86efac; }
    .c-ground-edge { fill: #4ade80; }
    .c-dirt { fill: #d6b88d; }
    .c-hud-bg { fill: #ffffff; stroke: #94a3b8; }
    .c-hud-border { fill: #94a3b8; }
    .c-text-main { fill: #0f172a; }
    .c-text-muted { fill: #475569; }
    .c-bar-track { fill: #e2e8f0; }
    .c-bubble-bg { fill: #ffffff; }
    .c-bubble-border { fill: #334155; }
    .c-cloud { fill: #ffffff; }
    .c-stars { opacity: 0; }
    .c-sun { opacity: 1; }
    .c-moon { opacity: 0; }
    .c-moon-cut { fill: #bae6fd; }
  `;

  const darkRules = `
    .c-card { fill: #0d1117; }
    .c-card-border { stroke: #30363d; }
    .c-sky-top { fill: #0f172a; }
    .c-sky-bot { fill: #1e293b; }
    .c-ground { fill: #166534; }
    .c-ground-edge { fill: #15803d; }
    .c-dirt { fill: #5c4033; }
    .c-hud-bg { fill: #161b22; stroke: #30363d; }
    .c-hud-border { fill: #30363d; }
    .c-text-main { fill: #f1f5f9; }
    .c-text-muted { fill: #94a3b8; }
    .c-bar-track { fill: #334155; }
    .c-bubble-bg { fill: #1e293b; }
    .c-bubble-border { fill: #64748b; }
    .c-cloud { fill: #334155; }
    .c-stars { opacity: 1; }
    .c-sun { opacity: 0; }
    .c-moon { opacity: 1; }
    .c-moon-cut { fill: #0f172a; }
  `;

  if (theme === 'light') {
    return lightRules;
  }
  if (theme === 'dark') {
    return darkRules;
  }
  return `${lightRules}\n@media (prefers-color-scheme: dark) { ${darkRules} }`;
}
