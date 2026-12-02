import { Mood, PetState, Theme } from '../types.js';
import { buildThemeCss } from './palette.js';
import { measurePixelText, renderPixelText } from './pixelFont.js';
import { renderSprite, SPECIES_SPRITES } from './sprites/index.js';

export interface RenderSvgOptions {
  theme?: Theme;
  showStats?: boolean;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Renders a 7x6 pixel-art heart at (x, y) with pixel size 1.5 or 2.
 */
function renderPixelHeart(
  x: number,
  y: number,
  state: 'full' | 'half' | 'empty',
  scale = 1.5,
): string {
  const fullColor = '#ef4444';
  const emptyColor = '#64748b';
  const rows = [
    '.11.11.',
    '1111111',
    '1111111',
    '.11111.',
    '..111..',
    '...1...',
  ];
  const rects: string[] = [];
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      if (rows[r][c] === '1') {
        const isFilled =
          state === 'full' || (state === 'half' && c < 4);
        const fill = isFilled ? fullColor : emptyColor;
        const opacity = isFilled ? '1' : '0.35';
        rects.push(
          `<rect x="${x + c * scale}" y="${y + r * scale}" width="${scale}" height="${scale}" fill="${fill}" opacity="${opacity}"/>`,
        );
      }
    }
  }
  return rects.join('');
}

function renderHeartsRow(x: number, y: number, health: number): string {
  const hearts: string[] = [];
  for (let i = 0; i < 5; i++) {
    const threshold = (i + 1) * 20;
    let heartState: 'full' | 'half' | 'empty' = 'empty';
    if (health >= threshold) {
      heartState = 'full';
    } else if (health >= threshold - 10) {
      heartState = 'half';
    }
    hearts.push(renderPixelHeart(x + i * 14, y, heartState, 1.5));
  }
  return `<g class="hud-hearts">${hearts.join('')}</g>`;
}

/**
 * Renders a pixel-art food bowl at (x, y) whose fill level reflects hunger (0-100).
 */
function renderFoodBowl(x: number, y: number, hunger: number): string {
  const parts: string[] = [];

  if (hunger >= 60) {
    parts.push(
      `<rect x="${x + 4}" y="${y - 2}" width="16" height="2" fill="#f59e0b"/>`,
      `<rect x="${x + 6}" y="${y - 4}" width="12" height="2" fill="#d97706"/>`,
      `<rect x="${x + 8}" y="${y - 5}" width="8" height="1" fill="#fbbf24"/>`,
    );
  } else if (hunger >= 25) {
    parts.push(
      `<rect x="${x + 4}" y="${y - 1}" width="16" height="2" fill="#d97706"/>`,
      `<rect x="${x + 8}" y="${y - 2}" width="8" height="1" fill="#f59e0b"/>`,
    );
  }

  parts.push(
    `<rect x="${x}" y="${y}" width="24" height="2" fill="#334155"/>`,
    `<rect x="${x + 2}" y="${y + 2}" width="20" height="6" fill="#ef4444"/>`,
    `<rect x="${x + 4}" y="${y + 4}" width="16" height="2" fill="#fca5a5"/>`,
    `<rect x="${x + 2}" y="${y + 8}" width="20" height="2" fill="#334155"/>`,
    `<rect x="${x}" y="${y + 2}" width="2" height="6" fill="#334155"/>`,
    `<rect x="${x + 22}" y="${y + 2}" width="2" height="6" fill="#334155"/>`,
  );

  return `<g class="food-bowl">${parts.join('')}</g>`;
}

/**
 * Renders mood-specific animated particles around the pet.
 */
function renderMoodParticles(mood: Mood): string {
  switch (mood) {
    case 'excited':
      return `
        <g class="particles particle-float">
          <rect x="44" y="54" width="3" height="3" fill="#fbbf24"/>
          <rect x="41" y="57" width="3" height="3" fill="#fbbf24"/>
          <rect x="47" y="57" width="3" height="3" fill="#fbbf24"/>
          <rect x="44" y="60" width="3" height="3" fill="#fbbf24"/>
          <rect x="132" y="48" width="2" height="2" fill="#f472b6"/>
          <rect x="130" y="50" width="6" height="2" fill="#f472b6"/>
          <rect x="132" y="52" width="2" height="2" fill="#f472b6"/>
          <rect x="138" y="64" width="3" height="3" fill="#38bdf8"/>
        </g>`;
    case 'happy':
      return `
        <g class="particles particle-float">
          ${renderPixelHeart(128, 48, 'full', 1.2)}
        </g>`;
    case 'sleepy':
      return `
        <g class="particles particle-float">
          ${renderPixelText('Z', { x: 126, y: 50, scale: 1.2, fill: '#93c5fd' })}
          ${renderPixelText('Z', { x: 136, y: 40, scale: 1, fill: '#bfdbfe' })}
        </g>`;
    case 'sad':
      return `
        <g class="rain-cloud">
          <rect x="120" y="38" width="30" height="7" fill="#64748b"/>
          <rect x="125" y="34" width="20" height="4" fill="#94a3b8"/>
          <rect x="123" y="45" width="24" height="2" fill="#475569"/>
        </g>
        <g class="rain-drops">
          <rect x="124" y="49" width="2" height="5" fill="#38bdf8"/>
          <rect x="134" y="53" width="2" height="5" fill="#38bdf8"/>
          <rect x="144" y="48" width="2" height="5" fill="#38bdf8"/>
        </g>`;
    case 'sick':
      return `
        <g class="particles particle-float">
          <rect x="48" y="52" width="3" height="3" fill="#84cc16"/>
          <rect x="52" y="48" width="3" height="3" fill="#a3e635"/>
          <rect x="130" y="54" width="3" height="3" fill="#84cc16"/>
        </g>`;
    case 'hungry':
      return `
        <g class="particles particle-float">
          ${renderPixelText('?', { x: 134, y: 52, scale: 1.2, fill: '#f59e0b' })}
        </g>`;
    case 'ghost':
      return `
        <g class="particles particle-float" opacity="0.75">
          <rect x="48" y="58" width="4" height="4" fill="#e2e8f0"/>
          <rect x="132" y="52" width="3" height="3" fill="#a5f3fc"/>
          <rect x="126" y="68" width="4" height="4" fill="#cbd5e1"/>
        </g>`;
  }
}

function renderSpeechBubble(message: string): string {
  const paddingX = 6;
  const textWidth = measurePixelText(message, 1, 1);
  const boxW = Math.min(184, Math.max(60, textWidth + paddingX * 2));
  const boxH = 15;
  const bx = 16;
  const by = 14;

  return `
    <g class="speech-bubble">
      <rect x="${bx + 1}" y="${by}" width="${boxW - 2}" height="${boxH}" class="c-bubble-bg"/>
      <rect x="${bx}" y="${by + 1}" width="${boxW}" height="${boxH - 2}" class="c-bubble-bg"/>
      <rect x="${bx + 1}" y="${by}" width="${boxW - 2}" height="1" class="c-bubble-border"/>
      <rect x="${bx + 1}" y="${by + boxH - 1}" width="${boxW - 2}" height="1" class="c-bubble-border"/>
      <rect x="${bx}" y="${by + 1}" width="1" height="${boxH - 2}" class="c-bubble-border"/>
      <rect x="${bx + boxW - 1}" y="${by + 1}" width="1" height="${boxH - 2}" class="c-bubble-border"/>
      <rect x="${bx + 44}" y="${by + boxH}" width="4" height="2" class="c-bubble-bg"/>
      <rect x="${bx + 43}" y="${by + boxH}" width="1" height="3" class="c-bubble-border"/>
      <rect x="${bx + 48}" y="${by + boxH}" width="1" height="2" class="c-bubble-border"/>
      <rect x="${bx + 44}" y="${by + boxH + 2}" width="4" height="1" class="c-bubble-border"/>
      ${renderPixelText(message, {
        x: bx + paddingX,
        y: by + 4,
        scale: 1,
        className: 'c-text-main',
      })}
    </g>
  `;
}

function renderProgressBar(
  x: number,
  y: number,
  width: number,
  height: number,
  percent: number,
  fillColor: string,
): string {
  const clamped = Math.max(0, Math.min(100, percent));
  const innerW = Math.round(((width - 2) * clamped) / 100);
  return `
    <g>
      <rect x="${x}" y="${y}" width="${width}" height="${height}" class="c-bar-track"/>
      <rect x="${x}" y="${y}" width="${width}" height="1" class="c-hud-border"/>
      <rect x="${x}" y="${y + height - 1}" width="${width}" height="1" class="c-hud-border"/>
      <rect x="${x}" y="${y}" width="1" height="${height}" class="c-hud-border"/>
      <rect x="${x + width - 1}" y="${y}" width="1" height="${height}" class="c-hud-border"/>
      ${
        innerW > 0
          ? `<rect x="${x + 1}" y="${y + 1}" width="${innerW}" height="${height - 2}" fill="${fillColor}"/>`
          : ''
      }
    </g>
  `;
}

function getPetAnimClass(mood: Mood): string {
  switch (mood) {
    case 'excited':
      return 'pet-jump';
    case 'ghost':
      return 'pet-float';
    case 'sick':
      return 'pet-shiver';
    default:
      return 'pet-bounce';
  }
}

/**
 * Renders the complete self-contained CommitPet SVG (400x140 viewBox, 800x280 display).
 */
export function renderPetSvg(state: PetState, options: RenderSvgOptions = {}): string {
  const theme = options.theme ?? 'auto';
  const showStats = options.showStats ?? true;

  const speciesDef = SPECIES_SPRITES[state.species];
  const spriteGrid = speciesDef.stages[state.stage];

  const titleText = escapeXml(
    `${state.petName} — ${speciesDef.displayName} (${state.stage}, ${state.mood})`,
  );
  const descText = escapeXml(
    `CommitPet for @${state.username}: Level ${state.level} ${state.stage} ${state.species}, ` +
      `mood ${state.mood}, streak ${state.currentStreak} days, hunger ${state.hunger}%, health ${state.health}%.`,
  );

  const themeCss = buildThemeCss(theme);
  const petAnimClass = getPetAnimClass(state.mood);
  const petOpacity = state.mood === 'ghost' ? '0.72' : '1';
  const xpPercent =
    state.xpForNextLevel > 0
      ? Math.round((state.xpIntoLevel / state.xpForNextLevel) * 100)
      : 100;

  const hungerColor =
    state.hunger >= 60 ? '#22c55e' : state.hunger >= 25 ? '#f59e0b' : '#ef4444';

  const stageLabel = `${state.species.toUpperCase()} / ${state.stage.toUpperCase()}`;

  const hudContent = showStats
    ? `
      ${renderPixelText(state.petName, { x: 226, y: 16, scale: 1.5, className: 'c-text-main' })}
      ${renderPixelText(stageLabel, { x: 226, y: 31, scale: 1, className: 'c-text-muted' })}

      ${renderPixelText(`LV ${state.level}`, { x: 226, y: 44, scale: 1, className: 'c-text-main' })}
      ${renderPixelText(`${state.totalXp} XP`, {
        x: 382 - measurePixelText(`${state.totalXp} XP`, 1, 1),
        y: 44,
        scale: 1,
        className: 'c-text-muted',
      })}
      ${renderProgressBar(226, 53, 156, 6, xpPercent, '#38bdf8')}

      ${renderPixelText('HP', { x: 226, y: 66, scale: 1, className: 'c-text-muted' })}
      ${renderHeartsRow(246, 65, state.health)}

      ${renderPixelText('FOOD', { x: 226, y: 81, scale: 1, className: 'c-text-muted' })}
      ${renderProgressBar(256, 81, 96, 7, state.hunger, hungerColor)}
      ${renderPixelText(`${state.hunger}%`, {
        x: 382 - measurePixelText(`${state.hunger}%`, 1, 1),
        y: 81,
        scale: 1,
        className: 'c-text-main',
      })}

      ${renderPixelText(`STREAK ${state.currentStreak}D`, {
        x: 226,
        y: 98,
        scale: 1,
        className: 'c-text-main',
      })}
      ${renderPixelText(`BEST ${state.longestStreak}D`, {
        x: 382 - measurePixelText(`BEST ${state.longestStreak}D`, 1, 1),
        y: 98,
        scale: 1,
        className: 'c-text-muted',
      })}
      ${renderPixelText(`TODAY ${state.commitsToday}`, {
        x: 226,
        y: 112,
        scale: 1,
        className: 'c-text-muted',
      })}
      ${renderPixelText(`365D ${state.totalContributions}`, {
        x: 382 - measurePixelText(`365D ${state.totalContributions}`, 1, 1),
        y: 112,
        scale: 1,
        className: 'c-text-muted',
      })}
    `
    : `
      ${renderPixelText(state.petName, { x: 226, y: 26, scale: 1.5, className: 'c-text-main' })}
      ${renderPixelText(stageLabel, { x: 226, y: 44, scale: 1, className: 'c-text-muted' })}
      ${renderPixelText(`LV ${state.level}`, { x: 226, y: 60, scale: 1, className: 'c-text-main' })}
      ${renderHeartsRow(226, 76, state.health)}
      ${renderPixelText(`MOOD: ${state.mood.toUpperCase()}`, {
        x: 226,
        y: 96,
        scale: 1,
        className: 'c-text-muted',
      })}
    `;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 140" width="800" height="280" shape-rendering="crispEdges" role="img" aria-label="${titleText}">
  <title>${titleText}</title>
  <desc>${descText}</desc>
  <style>
    ${themeCss}
    @keyframes petBounce {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-2px); }
    }
    @keyframes petJump {
      0%, 100% { transform: translateY(0px); }
      40% { transform: translateY(-5px); }
      70% { transform: translateY(-1px); }
    }
    @keyframes petFloat {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-4px); }
    }
    @keyframes petShiver {
      0%, 100% { transform: translateX(0px); }
      25% { transform: translateX(-1px); }
      75% { transform: translateX(1px); }
    }
    @keyframes petBlink {
      0%, 92%, 100% { opacity: 1; }
      95% { opacity: 0; }
    }
    @keyframes particleFloat {
      0%, 100% { transform: translateY(0px); opacity: 0.95; }
      50% { transform: translateY(-4px); opacity: 0.6; }
    }
    @keyframes rainFall {
      0% { transform: translateY(0px); opacity: 0.9; }
      100% { transform: translateY(8px); opacity: 0.2; }
    }
    @keyframes cloudDrift {
      0%, 100% { transform: translateX(0px); }
      50% { transform: translateX(6px); }
    }
    .pet-bounce { animation: petBounce 1.8s ease-in-out infinite; }
    .pet-jump { animation: petJump 0.9s ease-in-out infinite; }
    .pet-float { animation: petFloat 2.4s ease-in-out infinite; }
    .pet-shiver { animation: petShiver 0.5s steps(2) infinite; }
    .pet-eyes { animation: petBlink 4.2s infinite; }
    .particle-float { animation: particleFloat 2s ease-in-out infinite; }
    .rain-drops { animation: rainFall 0.9s linear infinite; }
    .cloud-drift { animation: cloudDrift 6s ease-in-out infinite; }
  </style>

  <!-- Outer Card -->
  <rect x="0" y="0" width="400" height="140" rx="6" class="c-card"/>
  <rect x="1" y="1" width="398" height="138" rx="5" fill="none" class="c-card-border" stroke-width="2"/>

  <!-- Habitat Viewport -->
  <g class="habitat">
    <defs>
      <clipPath id="habitat-clip">
        <rect x="10" y="10" width="198" height="120" rx="3"/>
      </clipPath>
    </defs>
    <g clip-path="url(#habitat-clip)">
      <!-- Sky -->
      <rect x="10" y="10" width="198" height="50" class="c-sky-top"/>
      <rect x="10" y="60" width="198" height="46" class="c-sky-bot"/>

      <!-- Night Stars -->
      <g class="c-stars">
        <rect x="24" y="22" width="2" height="2" fill="#f8fafc"/>
        <rect x="58" y="34" width="2" height="2" fill="#e2e8f0"/>
        <rect x="118" y="20" width="2" height="2" fill="#f8fafc"/>
        <rect x="148" y="38" width="2" height="2" fill="#cbd5e1"/>
        <rect x="192" y="26" width="2" height="2" fill="#f8fafc"/>
      </g>

      <!-- Pixel Sun (light mode) -->
      <g class="c-sun">
        <rect x="176" y="18" width="14" height="14" fill="#fde047"/>
        <rect x="178" y="16" width="10" height="18" fill="#fde047"/>
        <rect x="174" y="20" width="18" height="10" fill="#fde047"/>
      </g>

      <!-- Pixel Moon (dark mode) -->
      <g class="c-moon">
        <rect x="176" y="18" width="12" height="12" fill="#fef08a"/>
        <rect x="180" y="18" width="8" height="8" class="c-moon-cut"/>
      </g>

      <!-- Pixel Cloud -->
      <g class="cloud-drift" opacity="0.85">
        <rect x="132" y="26" width="22" height="6" class="c-cloud"/>
        <rect x="136" y="22" width="12" height="4" class="c-cloud"/>
      </g>

      <!-- Ground & Grass -->
      <rect x="10" y="106" width="198" height="3" class="c-ground-edge"/>
      <rect x="10" y="109" width="198" height="11" class="c-ground"/>
      <rect x="10" y="120" width="198" height="10" class="c-dirt"/>

      <!-- Subtle Ground Pixel Flowers / Pebbles -->
      <rect x="24" y="112" width="2" height="2" fill="#fde047"/>
      <rect x="184" y="114" width="2" height="2" fill="#f472b6"/>
      <rect x="42" y="124" width="4" height="2" fill="#a88b63"/>
      <rect x="150" y="125" width="4" height="2" fill="#a88b63"/>

      <!-- Speech Bubble -->
      ${renderSpeechBubble(state.message)}

      <!-- Pet Shadow -->
      <rect x="70" y="105" width="42" height="3" fill="#000000" opacity="0.18"/>

      <!-- Food Bowl -->
      ${renderFoodBowl(158, 99, state.hunger)}

      <!-- Pet Sprite (20x20 * 3 = 60x60) -->
      <g class="${petAnimClass}" opacity="${petOpacity}">
        ${renderSprite({
          grid: spriteGrid,
          species: state.species,
          mood: state.mood,
          x: 61,
          y: 47,
          pixelSize: 3,
        })}
      </g>

      <!-- Mood Particles -->
      ${renderMoodParticles(state.mood)}
    </g>
    <rect x="10" y="10" width="198" height="120" rx="3" fill="none" class="c-hud-bg" style="fill:none" stroke-width="1.5"/>
  </g>

  <!-- Right HUD Panel -->
  <rect x="216" y="10" width="174" height="120" rx="3" class="c-hud-bg" stroke-width="1.5"/>
  ${hudContent}
</svg>`;
}
