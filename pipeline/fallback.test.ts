import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { keepPreviousIfUnavailable } from './fallback';
import { SourceUnavailableError } from './opencoesione';

const dir = mkdtempSync(path.join(tmpdir(), 'fallback-'));
const existing = path.join(dir, 'projects.json');
writeFileSync(existing, '{}');
const missing = path.join(dir, 'assente.json');
const isUnavailable = (error: unknown) => error instanceof SourceUnavailableError;
const source = { id: 'projects', name: 'OpenCoesione', url: 'https://opencoesione.gov.it/', asOf: '2026-12' };

describe('ripiego sui dati precedenti', () => {
  it('restituisce le fonti del passo quando va a buon fine', async () => {
    const warnings: string[] = [];
    const result = await keepPreviousIfUnavailable('OpenCoesione', async () => [source], { previousFile: existing, isUnavailable, warn: (m) => warnings.push(m) });
    expect(result).toEqual([source]);
    expect(warnings).toEqual([]);
  });

  it('conserva l\'estrazione precedente se la fonte blocca l\'accesso', async () => {
    const warnings: string[] = [];
    const result = await keepPreviousIfUnavailable(
      'OpenCoesione',
      async () => {
        throw new SourceUnavailableError('OpenCoesione aggregati: HTTP 403');
      },
      { previousFile: existing, isUnavailable, warn: (m) => warnings.push(m) },
    );
    expect(result).toEqual([]);
    expect(warnings[0]).toContain('HTTP 403');
  });

  it('fallisce se non esiste un\'estrazione precedente', async () => {
    const step = async () => {
      throw new SourceUnavailableError('HTTP 403');
    };
    await expect(keepPreviousIfUnavailable('OpenCoesione', step, { previousFile: missing, isUnavailable, warn: () => {} })).rejects.toThrow('HTTP 403');
  });

  it('non nasconde gli errori di validazione', async () => {
    const step = async () => {
      throw new Error('OpenCoesione: solo 12 progetti in elenco');
    };
    await expect(keepPreviousIfUnavailable('OpenCoesione', step, { previousFile: existing, isUnavailable, warn: () => {} })).rejects.toThrow('solo 12 progetti');
  });
});
