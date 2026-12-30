import ftsJson from '../src/data/fts.json';
import historicJson from '../src/data/historic.json';
import lobbyJson from '../src/data/lobby.json';
import projectsJson from '../src/data/projects.json';
import rrfJson from '../src/data/rrf.json';
import { ACT_THEMES, ACTS } from '../src/lib/acts';
import { AUDIT_YEARS } from '../src/lib/audit';
import { areaName, COUNTRIES } from '../src/lib/countries';
import { cubeFor, meta, PERIODS } from '../src/lib/data';
import type { FtsSummary } from '../src/lib/fts';
import type { Historic } from '../src/lib/historic';
import { categoryLabel, ftsProgrammeLabel, ftsTypeLabel, fundLong, fundShort, objectiveLabel } from '../src/lib/labels';
import { isTechnicalAssistance } from '../src/lib/leakage';
import { lobbyCategoryLabel, type LobbyKind, type LobbySummary } from '../src/lib/lobby';
import { titleCase, type Projects } from '../src/lib/projects';
import type { Rrf } from '../src/lib/rrf';

const fts = ftsJson as unknown as FtsSummary;
const historic = historicJson as unknown as Historic;
const lobby = lobbyJson as unknown as LobbySummary;
const projects = projectsJson as unknown as Projects;
const rrf = rrfJson as unknown as Rrf;

export type Riga = Record<string, string | number | boolean | null | string[]>;

const DICHIARA: Record<LobbyKind, string> = { own: 'costi', clients: 'ricavi dai clienti', budget: 'bilancio complessivo' };
const ciclo = (id: string): string => id.replace('_', '-');

function coesione(): Riga[] {
  return PERIODS.flatMap(({ id }) => {
    const cube = cubeFor(id);
    return cube.rows.map(([area, fund, objective, category, planned, decided, spent, climate]) => ({
      ciclo: cube.period,
      area,
      area_nome: areaName(area),
      fondo: fund,
      fondo_sigla: fundShort(fund),
      fondo_nome: fundLong(fund),
      obiettivo: objective,
      tema: objectiveLabel(cube, objective),
      gestione: isTechnicalAssistance(objective),
      categoria: category,
      categoria_nome: category ? categoryLabel(cube, category) : null,
      pianificato: planned,
      assegnato: decided,
      speso: spent,
      clima: climate,
    }));
  });
}

function pagamentiRegione(): Riga[] {
  return Object.entries(historic.regions).flatMap(([paese, regions]) =>
    regions.flatMap((r) =>
      Object.entries(r.byPeriod).map(([period, pagamenti]) => ({
        paese,
        regione: r.id,
        nome: r.name,
        ciclo: period,
        pagamenti,
        popolazione: r.population,
      })),
    ),
  );
}

function pagamentiPaese(): Riga[] {
  return Object.entries(historic.byCountry).flatMap(([paese, funds]) =>
    Object.entries(funds).flatMap(([fondo, values]) =>
      values.flatMap((pagamenti, i) => (pagamenti === 0 ? [] : [{ paese, fondo, anno: historic.firstYear + i, pagamenti }])),
    ),
  );
}

function pnrrFlussi(): Riga[] {
  return Object.entries(rrf.countries).flatMap(([paese, country]) =>
    ([['ricevuto', country.received], ['speso', country.spent]] as const).flatMap(([verso, split]) =>
      ([['sovvenzioni', split.grants], ['prestiti', split.loans]] as const).flatMap(([forma, values]) =>
        values.map((importo, i) => ({ paese, anno: rrf.firstYear + i, verso, forma, importo })),
      ),
    ),
  );
}

/** Da chiave a nome leggibile: "emilia-romagna-regione" → "Emilia-Romagna". */
const nomiRegioni = new Map(Object.values(projects.cycles).flatMap((c) => c.regions.map((r) => [r.key, titleCase(r.label)] as const)));

function progettiTotali(): Riga[] {
  return Object.entries(projects.cycles).flatMap(([id, c]) => {
    const dimensioni = { tema: c.themes, natura: c.natures, stato: c.states, regione: c.regions };
    return [
      { ciclo: ciclo(id), dimensione: 'totale', chiave: '', nome: 'Italia', finanziamento: c.cost, pagato: c.paid, progetti: c.projects },
      ...Object.entries(dimensioni).flatMap(([dimensione, buckets]) =>
        buckets.map((b) => ({
          ciclo: ciclo(id),
          dimensione,
          chiave: b.key,
          nome: dimensione === 'regione' ? (nomiRegioni.get(b.key) ?? b.label) : b.label,
          finanziamento: b.cost,
          pagato: b.paid,
          progetti: b.projects,
        })),
      ),
    ];
  });
}

function direttiTotali(): Riga[] {
  const dimensioni = [
    ['paese', fts.byCountry, areaName],
    ['programma', fts.byProgramme, ftsProgrammeLabel],
    ['tipo', fts.byType, ftsTypeLabel],
  ] as const;
  return [
    { anno: fts.year, dimensione: 'totale', chiave: '', nome: 'Totale', impegni: fts.total, numero_impegni: fts.commitments },
    ...dimensioni.flatMap(([dimensione, buckets, label]) =>
      buckets.map((b) => ({ anno: fts.year, dimensione, chiave: b.key, nome: label(b.key), impegni: b.amount, numero_impegni: b.commitments })),
    ),
  ];
}

function lobbyTotali(): Riga[] {
  const dimensioni = [
    ['categoria', lobby.byCategory, lobbyCategoryLabel],
    ['paese', lobby.byCountry, areaName],
  ] as const;
  return [
    { dimensione: 'totale', chiave: '', nome: 'Totale', iscritti: lobby.organisations, spesa_minima: lobby.min, spesa_massima: lobby.max },
    ...dimensioni.flatMap(([dimensione, buckets, label]) =>
      buckets.map((b) => ({
        dimensione,
        chiave: b.key,
        nome: label(b.key),
        iscritti: b.organisations,
        spesa_minima: b.min,
        spesa_massima: b.max,
      })),
    ),
  ];
}

const atti = new Map(ACTS.map((a) => [a.id, a]));

function atto(id: string) {
  const found = atti.get(id);
  if (!found) throw new Error(`Atto sconosciuto in lobby.json: ${id}`);
  return found;
}

/** Le righe di ogni tabella di `numeri`, nell'ordine in cui vanno inserite (prima quelle a cui altre fanno riferimento). */
export function righe(): [tabella: string, righe: Riga[]][] {
  return [
    ['fonti', meta.sources.map((s) => ({ id: s.id, nome: s.name, url: s.url, riferimento: s.asOf, scaricata_il: meta.generatedAt }))],
    ['paesi', COUNTRIES.map((c) => ({ codice: c.code, nome: c.name, popolazione: Math.round(c.population * 1e6) }))],
    ['coesione', coesione()],
    ['pagamenti_regione', pagamentiRegione()],
    ['pagamenti_paese', pagamentiPaese()],
    ['pnrr_dotazione', Object.entries(rrf.countries).map(([paese, c]) => ({ paese, dotazione: c.allocation }))],
    ['pnrr_flussi', pnrrFlussi()],
    ['progetti_totali', progettiTotali()],
    [
      'progetti_maggiori',
      projects.projects.map((p) => ({
        id: p.id,
        ciclo: ciclo(p.cycle),
        titolo: p.title.trim(),
        tema: p.theme,
        stato: p.state,
        finanziamento: p.cost,
        pagato: p.paid,
        beneficiario: p.beneficiary,
        regioni: p.regions.map((key) => nomiRegioni.get(key) ?? key),
      })),
    ],
    ['diretti_totali', direttiTotali()],
    [
      'diretti_maggiori',
      fts.top.map((b) => ({
        anno: fts.year,
        nome: b.name,
        paese: areaName(b.country),
        tipo: ftsTypeLabel(b.type),
        programma: ftsProgrammeLabel(b.programme),
        impegni: b.amount,
        numero_impegni: b.commitments,
      })),
    ],
    ['lobby_totali', lobbyTotali()],
    [
      'lobby_atti',
      lobby.acts.map((a) => {
        const { name, celex, date, theme } = atto(a.id);
        return { id: a.id, nome: name, celex, data: date, tema: ACT_THEMES[theme], iscritti: a.organisations, spesa_minima: a.min };
      }),
    ],
    [
      'lobby_maggiori',
      lobby.top.map((o) => ({
        id: o.id,
        nome: o.name,
        paese: areaName(o.country),
        categoria: lobbyCategoryLabel(o.category),
        dichiara: DICHIARA[o.kind],
        importo_minimo: o.range?.min ?? null,
        importo_massimo: o.range?.max ?? null,
        dubbio: o.doubtful,
        addetti: o.fte,
        accrediti: o.passes,
        sovvenzioni: o.grants,
        atti: o.acts.map((id) => atto(id).name),
      })),
    ],
    ['errore_corte', AUDIT_YEARS.map((y) => ({ anno: y.year, bilancio: y.overall, coesione: y.cohesion }))],
  ];
}
