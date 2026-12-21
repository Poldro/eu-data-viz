/**
 * Ripiego per le fonti che a volte bloccano l'accesso (per esempio gli IP dei runner di GitHub):
 * se la fonte non è raggiungibile e c'è già un'estrazione valida, il passo la conserva invece di fermare tutto.
 */
import { existsSync } from 'node:fs';
import type { Meta } from '../src/lib/meta';

export async function keepPreviousIfUnavailable(
  label: string,
  step: () => Promise<Meta['sources']>,
  options: { previousFile: string; isUnavailable: (error: unknown) => boolean; warn: (message: string) => void },
): Promise<Meta['sources']> {
  try {
    return await step();
  } catch (error: unknown) {
    if (!options.isUnavailable(error) || !existsSync(options.previousFile)) throw error;
    const reason = error instanceof Error ? error.message : String(error);
    options.warn(`${label} non raggiungibile (${reason}): restano i dati dell'estrazione precedente`);
    // Nessuna voce nuova: main() conserva quella già presente in meta.json, con la sua data.
    return [];
  }
}
