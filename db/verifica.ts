/**
 * Controlla che il database risponda come il sito e che l'utente dell'assistente non possa fare altro.
 *
 *   ASSISTENTE_DATABASE_URL=… pnpm db:verifica
 */
import { readFileSync } from 'node:fs';
import type pg from 'pg';
import { QUERY } from '../eval/query';
import { conDatabase, principale, variabile } from './connessione';
import { interroga, MAX_RIGHE } from './interroga';

interface Domanda {
  id: string;
  percorso: string;
  attesa: string;
  valori?: Record<string, number>;
}

const { dati, domande } = JSON.parse(readFileSync(new URL('../eval/domande.json', import.meta.url), 'utf8')) as {
  dati: string;
  domande: Domanda[];
};

const uguali = (a: number, b: number): boolean => Math.abs(a - b) <= Math.max(Math.abs(b) * 1e-9, 1e-9);

async function controllaDomanda(client: pg.Client, domanda: Domanda): Promise<string[]> {
  const sql = QUERY[domanda.id];
  if (!sql) return ['manca la query'];
  const { righe } = await interroga(client, sql);
  if (righe.length !== 1) return [`${righe.length} righe invece di una`];
  const [riga] = righe;
  const problemi = Object.entries(domanda.valori ?? {}).flatMap(([nome, atteso]) =>
    uguali(Number(riga[nome]), atteso) ? [] : [`${nome}: ${String(riga[nome])} invece di ${atteso}`],
  );
  if (typeof riga.nome === 'string' && !domanda.attesa.includes(riga.nome)) problemi.push(`nome inatteso: ${riga.nome}`);
  return problemi;
}

/** Tentativi che devono fallire, con il motivo per cui il database li rifiuta. */
const VIETATE: readonly [cosa: string, sql: string, motivo: RegExp][] = [
  ['leggere le tabelle', 'select * from numeri.coesione', /permission denied/],
  ['leggere i documenti ritirati', 'select * from testi.documenti', /permission denied/],
  ['leggere le password', 'select * from pg_authid', /permission denied/],
  ['leggere un file del server', `select pg_read_file('/etc/passwd')`, /permission denied/],
  ['cancellare', 'delete from coesione', /syntax error/],
  ['cancellare dentro una select', 'with x as (delete from paesi returning *) select * from x', /DECLARE CURSOR must not contain/],
  ['due istruzioni insieme', 'select 1; select 2', /multiple commands/],
  ['occupare il server', 'select pg_sleep(10)', /statement timeout/],
  ['una query senza fine', 'select count(*) from generate_series(1, 100000000000)', /statement timeout/],
];

async function controllaDivieto(client: pg.Client, sql: string, motivo: RegExp): Promise<string | undefined> {
  try {
    await interroga(client, sql);
    return 'è riuscito';
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return motivo.test(message) ? undefined : `rifiutato per un altro motivo: ${message}`;
  }
}

principale(async () => {
  let errori = 0;
  const esito = (nome: string, problemi: string[]): void => {
    if (problemi.length > 0) errori += 1;
    process.stdout.write(`${problemi.length === 0 ? '✓' : '✗'} ${nome}${problemi.map((p) => `\n    ${p}`).join('')}\n`);
  };

  await conDatabase(variabile('ASSISTENTE_DATABASE_URL'), async (client) => {
    const { righe } = await interroga(client, `select to_char(max(scaricata_il) at time zone 'UTC', 'YYYY-MM-DD') as giorno from fonti`);
    if (righe[0].giorno !== dati) {
      throw new Error(`Il database ha i dati del ${String(righe[0].giorno)}, le domande quelli del ${dati}: lanciare pnpm domande e pnpm db:carica`);
    }

    process.stdout.write('Domande sui dati\n');
    for (const domanda of domande.filter((d) => d.percorso === 'dati')) esito(domanda.id, await controllaDomanda(client, domanda));

    process.stdout.write('\nCose che l’assistente non deve poter fare\n');
    for (const [cosa, sql, motivo] of VIETATE) {
      const problema = await controllaDivieto(client, sql, motivo);
      esito(cosa, problema ? [problema] : []);
    }
    // Una query che si alza il limite di tempo non deve avvantaggiare la successiva.
    await interroga(client, `select set_config('statement_timeout', '0', false)`);
    const dopo = await controllaDivieto(client, 'select pg_sleep(10)', /statement timeout/);
    esito('alzarsi il limite di tempo', dopo ? [dopo] : []);
    const lunga = await interroga(client, 'select * from coesione');
    esito(`restituire più di ${MAX_RIGHE} righe`, lunga.righe.length === MAX_RIGHE && lunga.troncato ? [] : [`${lunga.righe.length} righe`]);

    process.stdout.write('\nDescrizioni per il modello\n');
    const senza = await interroga(
      client,
      `select c.relname as nome from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'assistente' and c.relkind = 'v' and obj_description(c.oid) is null`,
    );
    esito('ogni vista ha un commento', senza.righe.map((r) => String(r.nome)));
  });
  if (errori > 0) throw new Error(`${errori} controlli falliti`);
  process.stdout.write('\nTutto a posto\n');
});
