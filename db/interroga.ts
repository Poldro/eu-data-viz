import type { ClientBase } from 'pg';

export const MAX_RIGHE = 200;
const TEMPO_MASSIMO_MS = 3000;

export interface Risultato {
  righe: Record<string, unknown>[];
  /** Vero se la query ne avrebbe restituite di più. */
  troncato: boolean;
}

/**
 * Esegue una query scritta dal modello. Va usata con l'utente in sola lettura: i permessi sono la
 * vera barriera, il resto limita i danni di una query sbagliata.
 *
 * Il cursore fa due cose insieme: accetta solo una SELECT, e lascia sul server le righe di troppo.
 */
export async function interroga(client: ClientBase, sql: string): Promise<Risultato> {
  const query = sql.trim().replace(/;\s*$/, '');
  await client.query('begin read only');
  try {
    // Reimpostato a ogni richiesta: una query potrebbe averlo cambiato con set_config.
    await client.query(`set local statement_timeout = ${TEMPO_MASSIMO_MS}`);
    await client.query('set local search_path = assistente, public');
    // Il protocollo esteso rifiuta più istruzioni nella stessa richiesta.
    await client.query({ text: `declare risposta no scroll cursor for ${query}`, queryMode: 'extended' } as { text: string });
    const { rows } = await client.query<Record<string, unknown>>(`fetch ${MAX_RIGHE + 1} from risposta`);
    return { righe: rows.slice(0, MAX_RIGHE), troncato: rows.length > MAX_RIGHE };
  } finally {
    await client.query('rollback');
  }
}
