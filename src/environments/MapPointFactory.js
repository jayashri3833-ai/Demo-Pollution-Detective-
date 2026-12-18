/**
 * Declarative factory helpers for world investigation points, pollution zones,
 * contamination paths, misleading routes, and source candidate indicators.
 */

export function createInvestigationPoint(
  id,
  x,
  y,
  {
    title,
    evidenceType = null,
    category = "pollution_evidence",
    sector = "Field Sector",
    description = "",
    contaminant = "Trace Pollutant",
    labFindings = "",
  }
) {
  return Object.freeze({
    id,
    title,
    evidenceType: evidenceType ?? category,
    category,
    sector,
    description,
    contaminant,
    labFindings,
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

export function createPollutionTrail(
  id,
  { label, isTrueSource = true, sourceId, nodes = [] }
) {
  return Object.freeze({
    id,
    label,
    isTrueSource,
    sourceId,
    nodes: Object.freeze(nodes.map((node, index) => Object.freeze({ index, ...node }))),
  });
}

export function createSourceCandidate(
  id,
  x,
  y,
  { title, isTrueSource = false, sector = "Field Sector", description = "" }
) {
  return Object.freeze({
    id,
    title,
    isTrueSource,
    sector,
    description,
    x,
    y,
    radius: 82,
  });
}
