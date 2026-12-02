import { Species } from '../../types.js';
import { CAT_SPRITES } from './cat.js';
import { SpeciesSprites } from './common.js';
import { DRAGON_SPRITES } from './dragon.js';
import { ROBOT_SPRITES } from './robot.js';

export const SPECIES_SPRITES: Record<Species, SpeciesSprites> = {
  cat: CAT_SPRITES,
  dragon: DRAGON_SPRITES,
  robot: ROBOT_SPRITES,
};

export { renderSprite, type SpeciesSprites, type SpriteGrid } from './common.js';
