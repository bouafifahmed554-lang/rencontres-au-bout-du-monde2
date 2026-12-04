// js/levels/index.js : registre des niveaux, dans l'ordre de l'histoire officielle.
import { museumIn, planting, museumOut } from './present.js';
import { antarctica, z2006, z2011, z2016, z2020, z2023 } from './past.js';
import { fConflict, fPollution, fRobots, lab } from './future.js';

const LIST = [museumIn, antarctica, z2006, z2011, z2016, z2020, z2023, planting, museumOut, fConflict, fPollution, fRobots, lab];

export const LEVELS = Object.fromEntries(LIST.map((l) => [l.id, l]));
export const LEVEL_ORDER = LIST.map((l) => l.id);
