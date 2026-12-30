/**
 * Crea l'utente in sola lettura con cui girano le query scritte dal modello, o ne cambia la password.
 *
 *   DATABASE_URL=… ASSISTENTE_PASSWORD=… pnpm db:utente
 *
 * Va lanciato una volta, dopo il primo caricamento. Vede solo le viste dello schema `assistente`.
 */
import { conDatabase, principale, variabile } from './connessione';

const UTENTE = 'assistente';
const MIN_PASSWORD = 24;

principale(async () => {
  const password = variabile('ASSISTENTE_PASSWORD');
  if (password.length < MIN_PASSWORD) throw new Error(`ASSISTENTE_PASSWORD deve avere almeno ${MIN_PASSWORD} caratteri`);
  await conDatabase(variabile('DATABASE_URL'), async (client) => {
    const { rows } = await client.query<{ esiste: boolean; database: string }>(
      'select exists (select from pg_roles where rolname = $1) as esiste, current_database() as database',
      [UTENTE],
    );
    const { esiste, database } = rows[0];
    await client.query('begin');
    await client.query(
      `${esiste ? 'alter' : 'create'} role ${UTENTE} login nosuperuser nocreatedb nocreaterole connection limit 10 password ${client.escapeLiteral(password)}`,
    );
    await client.query(`grant lettura_assistente to ${UTENTE}`);
    await client.query(`alter role ${UTENTE} set default_transaction_read_only = on`);
    await client.query(`alter role ${UTENTE} set statement_timeout = '3s'`);
    await client.query(`alter role ${UTENTE} set search_path = assistente, public`);
    await client.query(`revoke temporary on database ${client.escapeIdentifier(database)} from public`);
    await client.query('revoke create on schema public from public');
    await client.query('commit');
    process.stdout.write(`Utente ${UTENTE} ${esiste ? 'aggiornato' : 'creato'}\n`);
  });
});
