import { LEVEL_1_MISSION } from "./level1Mission.js";
import { LEVEL_2_MISSION } from "./level2Mission.js";
import { LEVEL_3_MISSION } from "./level3Mission.js";
import { LEVEL_4_MISSION } from "./level4Mission.js";
import { LEVEL_5_MISSION } from "./level5Mission.js";
import { LEVEL_6_MISSION } from "./level6Mission.js";

export const MISSIONS_CONFIG = Object.freeze([
  LEVEL_1_MISSION,
  LEVEL_2_MISSION,
  LEVEL_3_MISSION,
  LEVEL_4_MISSION,
  LEVEL_5_MISSION,
  LEVEL_6_MISSION,
]);

export function getMissionConfig(levelId) {
  return MISSIONS_CONFIG.find((mission) => mission.levelId === levelId) ?? null;
}
