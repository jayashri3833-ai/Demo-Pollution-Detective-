/**
 * Runtime schema and configuration validation helpers.
 */

export function assertDefined(value, label) {
  if (value === undefined || value === null) {
    throw new Error(`Expected ${label} to be defined.`);
  }
  return value;
}

const REQUIRED_LEVEL_FIELDS = [
  "id",
  "number",
  "title",
  "biome",
  "difficulty",
  "pollutantType",
  "palette",
  "spawn",
  "targetEvidenceCount",
  "summary",
];

export function validateLevelDefinition(definition) {
  assertDefined(definition, "level definition");
  for (const field of REQUIRED_LEVEL_FIELDS) {
    if (!(field in definition) || definition[field] === undefined || definition[field] === null) {
      throw new Error(`Level definition missing required field "${field}"`);
    }
  }
  if (!Number.isInteger(definition.number) || definition.number < 1) {
    throw new Error(`Level "${definition.id}" must have a positive integer number.`);
  }
  return definition;
}
