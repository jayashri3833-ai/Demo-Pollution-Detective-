import { getEvidenceTypeMeta, normalizeEvidenceType } from "./EvidenceTypes.js";

/**
 * Immutable-friendly data model representing a single environmental evidence item
 * (water sample, soil sample, or pollution evidence).
 */
export class EvidenceItem {
  constructor({
    id,
    title,
    evidenceType = null,
    category = "pollution_evidence",
    sector = "",
    description = "",
    contaminant = "Trace Pollutant",
    labFindings = "",
    collected = false,
    analyzed = false,
  }) {
    this.id = id;
    this.title = title;
    this.evidenceType = normalizeEvidenceType(evidenceType ?? category);
    this.category = category;
    this.sector = sector;
    this.description = description;
    this.contaminant = contaminant;
    this.labFindings =
      labFindings ||
      `Verified ${getEvidenceTypeMeta(this.evidenceType).label.toLowerCase()} collected from ${sector || "the investigation site"}.`;
    this.collected = collected;
    this.analyzed = analyzed;
  }

  toSnapshot() {
    const meta = getEvidenceTypeMeta(this.evidenceType);
    return {
      id: this.id,
      title: this.title,
      evidenceType: this.evidenceType,
      evidenceTypeLabel: meta.label,
      evidenceBadge: meta.badge,
      category: this.category,
      sector: this.sector,
      description: this.description,
      contaminant: this.contaminant,
      labFindings: this.labFindings,
      collected: this.collected,
      analyzed: this.analyzed,
    };
  }
}
