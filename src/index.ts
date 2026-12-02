import * as fs from 'node:fs';
import * as path from 'node:path';
import * as core from '@actions/core';
import { fetchContributionCalendar, GitHubApiError } from './api/github.js';
import { computePetState } from './game/engine.js';
import { validateActionInputs, ValidationError } from './game/validation.js';
import { renderPetSvg } from './render/svg.js';

export async function run(): Promise<void> {
  try {
    const rawInputs = {
      userName:
        core.getInput('user_name') ||
        process.env.GITHUB_REPOSITORY_OWNER ||
        '',
      githubToken:
        core.getInput('github_token') ||
        process.env.GITHUB_TOKEN ||
        '',
      species: core.getInput('species') || 'random',
      petName: core.getInput('pet_name') || '',
      theme: core.getInput('theme') || 'auto',
      timezone: core.getInput('timezone') || 'UTC',
      svgFileName: core.getInput('svg_file_name') || 'commitpet.svg',
      showStats: core.getInput('show_stats') || 'true',
    };

    const inputs = validateActionInputs(rawInputs);

    core.info(`Fetching 365-day contribution calendar for @${inputs.userName}...`);
    const calendar = await fetchContributionCalendar({
      username: inputs.userName,
      token: inputs.githubToken,
    });

    const state = computePetState(calendar, {
      username: inputs.userName,
      species: inputs.species,
      petName: inputs.petName,
      timezone: inputs.timezone,
    });

    const svg = renderPetSvg(state, {
      theme: inputs.theme,
      showStats: inputs.showStats,
    });

    const outPath = path.resolve(process.cwd(), inputs.svgFileName);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, svg, 'utf8');

    const byteSize = Buffer.byteLength(svg, 'utf8');
    core.info(
      `CommitPet generated ${inputs.svgFileName} (${byteSize} bytes) — ` +
        `${state.petName} [${state.species} / ${state.stage} / ${state.mood}] ` +
        `Lv.${state.level} (${state.totalXp} XP, streak ${state.currentStreak}d)`,
    );

    core.setOutput('svg_path', inputs.svgFileName);
    core.setOutput('species', state.species);
    core.setOutput('stage', state.stage);
    core.setOutput('mood', state.mood);
    core.setOutput('level', String(state.level));
    core.setOutput('streak', String(state.currentStreak));
  } catch (error) {
    if (error instanceof ValidationError) {
      core.setFailed(`Configuration error: ${error.message}`);
      return;
    }
    if (error instanceof GitHubApiError) {
      core.setFailed(`GitHub API error (${error.code}): ${error.message}`);
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    core.setFailed(`Unexpected CommitPet error: ${message}`);
  }
}

run();
