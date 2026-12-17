/**
 * Immutable-friendly data model representing a single environmental evidence item.
 */
export class EvidenceItem {
  constructor({ id, title, category, collected = false, analyzed = false }) {
    this.id = id;
    this.title = title;
    this.category = category;
    this.collected = collected;
    this.analyzed = analyzed;
  }

  toSnapshot() {
    return {
      id: this.id,
      title: this.title,
      category: this.category,
      collected: this.collected,
      analyzed: this.analyzed,
    };
  }
}
