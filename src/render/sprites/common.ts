import { Mood, Species, Stage } from '../../types.js';
import { getMoodAdjustedPalette, SpeciesPalette } from '../palette.js';

export type SpriteGrid = readonly string[]; // 20 rows of 20 chars

export interface SpeciesSprites {
  species: Species;
  displayName: string;
  stages: Record<Stage, SpriteGrid>;
}

/**
 * Maps a single sprite character to a palette color, or null for transparent.
 */
function charToColor(
  ch: string,
  palette: SpeciesPalette,
  mood: Mood,
  row: number,
): string | null {
  switch (ch) {
    case '.':
      return null;
    case 'O':
      return palette.outline;
    case '1':
      return palette.primary;
    case '2':
      return palette.secondary;
    case '3':
      return palette.belly;
    case '4':
      return palette.accent;
    case 'B':
      return mood === 'sad' || mood === 'sick' || mood === 'ghost'
        ? palette.secondary
        : palette.blush;
    case 'W':
      // Hide eye sparkle when sleepy or sick
      if (mood === 'sleepy' || mood === 'sick') {
        return palette.outline;
      }
      return '#ffffff';
    case 'E':
      if (mood === 'sleepy') {
        // Closed eye: only bottom-ish row or outline
        return row % 2 === 0 ? palette.primary : palette.outline;
      }
      return palette.eye;
    default:
      return null;
  }
}

export interface RenderSpriteOptions {
  grid: SpriteGrid;
  species: Species;
  mood: Mood;
  x: number;
  y: number;
  pixelSize: number;
}

/**
 * Renders a 20x20 sprite grid into crisp `<rect>` elements.
 * Separates eye pixels (`E`, `W`) into `<g class="pet-eyes">` for blink animation.
 */
export function renderSprite(options: RenderSpriteOptions): string {
  const { grid, species, mood, x, y, pixelSize } = options;
  const palette = getMoodAdjustedPalette(species, mood);

  const bodyRects: string[] = [];
  const eyeRects: string[] = [];

  for (let row = 0; row < grid.length; row++) {
    const line = grid[row];
    let col = 0;
    while (col < line.length) {
      const ch = line[col];
      const color = charToColor(ch, palette, mood, row);
      if (!color) {
        col++;
        continue;
      }

      // Merge horizontal runs of the exact same char
      let run = 1;
      while (col + run < line.length && line[col + run] === ch) {
        run++;
      }

      const rx = x + col * pixelSize;
      const ry = y + row * pixelSize;
      const rw = run * pixelSize;
      const rh = pixelSize;
      const rect = `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="${color}"/>`;

      if (ch === 'E' || ch === 'W') {
        eyeRects.push(rect);
      } else {
        bodyRects.push(rect);
      }

      col += run;
    }
  }

  // Add mood-specific small pixel accessories directly on the sprite
  const extras: string[] = [];
  if (mood === 'sick') {
    // Small white/red thermometer on the lower-right face area
    const tx = x + 13 * pixelSize;
    const ty = y + 12 * pixelSize;
    extras.push(
      `<rect x="${tx}" y="${ty}" width="${3 * pixelSize}" height="${pixelSize}" fill="#ffffff"/>`,
      `<rect x="${tx + 2 * pixelSize}" y="${ty}" width="${pixelSize}" height="${pixelSize}" fill="#ef4444"/>`,
    );
  } else if (mood === 'sad') {
    // Little blue tear drop under left eye
    const tx = x + 7 * pixelSize;
    const ty = y + 12 * pixelSize;
    extras.push(
      `<rect x="${tx}" y="${ty}" width="${pixelSize}" height="${2 * pixelSize}" fill="#38bdf8"/>`,
    );
  }

  return [
    `<g class="pet-body">${bodyRects.join('')}</g>`,
    `<g class="pet-eyes">${eyeRects.join('')}</g>`,
    extras.length > 0 ? `<g class="pet-extras">${extras.join('')}</g>` : '',
  ].join('');
}
