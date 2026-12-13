import raw from '../data/glossary.json';

export interface GlossaryEntry {
  id: string;
  term: string;
  /** 1 bis 3 Sätze für das Info-Fenster */
  short: string;
  /** ausführlichere Erklärung für die Glossar-Seite */
  details?: string;
  /** IDs verwandter Begriffe */
  related?: string[];
}

export const GLOSSARY: GlossaryEntry[] = [...(raw as GlossaryEntry[])].sort((a, b) => a.term.localeCompare(b.term, 'de'));

const byId = new Map(GLOSSARY.map((e) => [e.id, e]));

export function getEntry(id: string): GlossaryEntry | undefined {
  return byId.get(id);
}

export function glossaryHref(id: string): string {
  return `#/glossar/${id}`;
}
