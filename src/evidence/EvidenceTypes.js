/**
 * Canonical environmental evidence inventory categories for G0500: Pollution Detective.
 */
export const EVIDENCE_TYPES = Object.freeze({
  WATER_SAMPLE: Object.freeze({
    id: "water_sample",
    label: "Water Sample",
    pluralLabel: "Water Samples",
    badge: "WATER",
  }),
  SOIL_SAMPLE: Object.freeze({
    id: "soil_sample",
    label: "Soil Sample",
    pluralLabel: "Soil Samples",
    badge: "SOIL",
  }),
  POLLUTION_EVIDENCE: Object.freeze({
    id: "pollution_evidence",
    label: "Pollution Evidence",
    pluralLabel: "Pollution Evidence",
    badge: "EVIDENCE",
  }),
});

export function normalizeEvidenceType(rawType) {
  if (
    rawType === EVIDENCE_TYPES.WATER_SAMPLE.id ||
    rawType === "water"
  ) {
    return EVIDENCE_TYPES.WATER_SAMPLE.id;
  }
  if (
    rawType === EVIDENCE_TYPES.SOIL_SAMPLE.id ||
    rawType === "soil"
  ) {
    return EVIDENCE_TYPES.SOIL_SAMPLE.id;
  }
  return EVIDENCE_TYPES.POLLUTION_EVIDENCE.id;
}

export function getEvidenceTypeMeta(rawType) {
  const normalized = normalizeEvidenceType(rawType);
  return (
    Object.values(EVIDENCE_TYPES).find((entry) => entry.id === normalized) ??
    EVIDENCE_TYPES.POLLUTION_EVIDENCE
  );
}
