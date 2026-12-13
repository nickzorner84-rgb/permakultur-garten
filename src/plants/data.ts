import raw from '../data/plants.json';
import type { Plant } from './types';

/** Alle Pflanzen der App. Die Daten werden im Test gegen das Format geprüft. */
export const PLANTS = raw as unknown as Plant[];
