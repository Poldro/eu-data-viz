/**
 * Porta nel database gli aggregati di src/data/.
 *
 *   DATABASE_URL=… pnpm db:carica
 *
 * Tutto avviene in una sola transazione: chi legge vede i dati di prima fino all'ultimo istante,
 * e se qualcosa va storto restano quelli. Si può rilanciare quante volte si vuole.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type pg from 'pg';
import { conDatabase, principale, variabile } from './connessione';
import { righe } from './righe';

const SCHEMA = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
const HASH = createHash('sha256').update(SCHEMA).digest('hex');
/** Un numero qualsiasi, purché sempre lo stesso: impedisce a due caricamenti di accavallarsi. */
const LUCCHETTO = 20212027;

async function schemaAggiornato(client: pg.Client): Promise<boolean> {
  const { rows } = await client.query<{ esiste: boolean }>(`select to_regclass('numeri.versione') is not null as esiste`);
  if (!rows[0].esiste) return false;
  const versione = await client.query<{ schema_hash: string }>('select schema_hash from numeri.versione');
  return versione.rows[0]?.schema_hash === HASH;
}

async function carica(client: pg.Client): Promise<void> {
  await client.query('begin');
  await client.query('select pg_advisory_xact_lock($1)', [LUCCHETTO]);
  if (!(await schemaAggiornato(client))) {
    await client.query(SCHEMA);
    await client.query('insert into numeri.versione values ($1)', [HASH]);
    process.stdout.write('Schema creato o aggiornato\n');
  }
  const tabelle = righe();
  // Si svuota nell'ordine inverso, per rispettare i riferimenti tra tabelle.
  // Con delete, e non truncate, chi sta leggendo non resta in attesa.
  for (const [tabella] of [...tabelle].reverse()) await client.query(`delete from numeri.${tabella}`);
  for (const [tabella, dati] of tabelle) {
    if (dati.length === 0) throw new Error(`${tabella}: nessuna riga da caricare`);
    const { rowCount } = await client.query(
      `insert into numeri.${tabella} select * from jsonb_populate_recordset(null::numeri.${tabella}, $1::jsonb)`,
      [JSON.stringify(dati)],
    );
    process.stdout.write(`  ${tabella}: ${rowCount} righe\n`);
  }
  await client.query('commit');
  // Fuori dalla transazione: libera lo spazio delle righe vecchie e aggiorna le statistiche.
  for (const [tabella] of tabelle) await client.query(`vacuum analyze numeri.${tabella}`);
}

principale(async () => {
  await conDatabase(variabile('DATABASE_URL'), carica);
  process.stdout.write('Database aggiornato\n');
});
