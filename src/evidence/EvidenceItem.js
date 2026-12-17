/**
 * Immutable-friendly data model representing a single environmental evidence item.
 */
export class EvidenceItem {
  constructor({
    id,
    title,
    category,
    sector = "",
    description = "",
    collected = false,
    analyzed = false,
  }) {
    this.id = id;
    this.title = title;
    this.category = category;
    this.sector = sector;
    this.description = description;
    this.collected = collected;
    this.analyzed = analyzed;
  }

  toSnapshot() {
    return {
      id: this.id,
      title: this.title,
      category: this.category,
      sector: this.sector,
      description: this.description,
      collected: this.collected,
      analyzed: this.analyzed,
    };
  }
}
