import pg from 'pg';

// Gli importi stanno tutti sotto 2^53, quindi bigint e numeric si leggono come numeri senza perdere cifre.
pg.types.setTypeParser(pg.types.builtins.INT8, Number);
pg.types.setTypeParser(pg.types.builtins.NUMERIC, Number);

const LOCALI = new Set(['localhost', '127.0.0.1', '[::1]', '']);

export function configurazione(url: string): pg.ClientConfig {
  const parsed = new URL(url);
  // Il certificato di Railway è autofirmato: la connessione è cifrata, ma non se ne può verificare l'autorità.
  parsed.searchParams.delete('sslmode');
  const ssl = LOCALI.has(parsed.hostname) ? undefined : { rejectUnauthorized: false };
  return { connectionString: parsed.toString(), ssl, connectionTimeoutMillis: 15_000 };
}

export function variabile(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Manca la variabile d'ambiente ${name}: vedi "Il database" nel README`);
  return value;
}

/** Apre una connessione, esegue `work` e la chiude comunque vada. */
export async function conDatabase<T>(url: string, work: (client: pg.Client) => Promise<T>): Promise<T> {
  const client = new pg.Client(configurazione(url));
  await client.connect();
  try {
    return await work(client);
  } finally {
    await client.end();
  }
}

export function principale(work: () => Promise<void>): void {
  work().catch((error: unknown) => {
    process.stderr.write(`Errore: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  });
}
