/**
 * Declarative factory helpers for world investigation points and pollution indicators.
 */

export function createInvestigationPoint(
  id,
  x,
  y,
  { title, category = "sample", sector = "Field Sector", description = "" }
) {
  return Object.freeze({
    id,
    title,
    category,
    sector,
    description,
    x,
    y,
    radius: 68,
  });
}

export function createPollutionZone(
  id,
  x,
  y,
  { label, severity = "elevated", reading = 65, radius = 96 }
) {
  return Object.freeze({
    id,
    label,
    severity,
    reading,
    x,
    y,
    radius,
  });
}
