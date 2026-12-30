/**
 * Domande di prova per l'assistente di Conto Europa.
 *
 * Le risposte attese sono calcolate dai file in `src/data/` con le stesse funzioni del sito:
 * i dati cambiano ogni lunedì, quindi vanno rigenerate prima di ogni valutazione.
 *
 *   pnpm domande   → scrive eval/domande.json e eval/domande.md
 */
import { writeFileSync } from 'node:fs';
import ftsJson from '../src/data/fts.json';
import historicJson from '../src/data/historic.json';
import lobbyJson from '../src/data/lobby.json';
import projectsJson from '../src/data/projects.json';
import rrfJson from '../src/data/rrf.json';
import { latestAudit } from '../src/lib/audit';
import { countryStats, filterRows, groupBy, rankOf, totals } from '../src/lib/cube';
import { cubeFor, meta } from '../src/lib/data';
import { decimal, eur, int, pct, perHead } from '../src/lib/format';
import type { FtsSummary } from '../src/lib/fts';
import type { Historic } from '../src/lib/historic';
import { ftsProgrammeLabel, objectiveLabel } from '../src/lib/labels';
import { leakage } from '../src/lib/leakage';
import type { LobbySummary } from '../src/lib/lobby';
import type { Projects } from '../src/lib/projects';
import { rrfTotals, type Rrf } from '../src/lib/rrf';

type Percorso = 'dati' | 'metodo' | 'limite' | 'chiarimento';

interface Domanda {
  id: string;
  percorso: Percorso;
  domanda: string;
  /** Risposta corretta, in una o due frasi. */
  attesa: string;
  /** Numeri grezzi che la risposta deve contenere, a meno dell'arrotondamento. */
  valori?: Record<string, number>;
  /** Pagina del sito da citare come fonte. */
  fonte: string;
  /** Errore tipico che fa fallire la risposta. */
  errore: string;
}

const fts = ftsJson as unknown as FtsSummary;
const historic = historicJson as unknown as Historic;
const lobby = lobbyJson as unknown as LobbySummary;
const projects = projectsJson as unknown as Projects;
const rrf = rrfJson as unknown as Rrf;

function must<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`Dato mancante: ${what}`);
  return value;
}

const cube = cubeFor('2127');
const old = cubeFor('1420');
const stats = countryStats(cube.rows);
const stat = (code: string) => must(stats.find((s) => s.code === code), code);
const it = stat('IT');
const rank = (metric: 'planned' | 'perCapita' | 'absorption') => rankOf(stats, 'IT', metric);
const topBy = (metric: 'planned' | 'perCapita') => [...stats].sort((a, b) => b[metric] - a[metric])[0];
const first = topBy('planned');
const firstPerCapita = topBy('perCapita');
const fesr = totals(filterRows(cube.rows, { area: 'IT', fund: 'ERDF' }));
const objective = groupBy(filterRows(cube.rows, { area: 'IT' }), 'objective')[0];
const objectiveName = objectiveLabel(cube, objective.key);
const oldIt = leakage(filterRows(old.rows, { area: 'IT' }));
const es = stat('ES');
const pl = stat('PL');

const pnrr = rrfTotals(must(rrf.countries.IT, 'PNRR Italia'));

const regions = must(historic.regions.IT, 'regioni');
const topRegion = [...regions].sort((a, b) => b.total - a.total)[0];
const er = must(regions.find((r) => /Emilia/.test(r.name)), 'Emilia-Romagna');
const erPaid = must(er.byPeriod['2014-2020'], 'Emilia-Romagna 2014-2020');

const cycle = must(projects.cycles['2021_2027'], 'ciclo');
const erProjects = must(cycle.regions.find((r) => r.key === 'emilia-romagna-regione'), 'progetti ER');
const transport = must(cycle.themes.find((t) => t.key === 'trasporti'), 'trasporti');
const biggest = projects.projects.filter((p) => p.cycle === '2021_2027').sort((a, b) => b.cost - a.cost)[0];

const programme = [...fts.byProgramme].sort((a, b) => b.amount - a.amount)[0];
const ftsIt = must(fts.byCountry.find((c) => c.key === 'IT'), 'FTS Italia');
const aiAct = must(lobby.acts.find((a) => a.id === 'ai-act'), 'AI Act');
const dma = must(lobby.acts.find((a) => a.id === 'dma'), 'DMA');
const audit = latestAudit();

const DOMANDE: Omit<Domanda, 'id'>[] = [
  // ——— Dati: l'assistente deve interrogare il database ———
  {
    percorso: 'dati',
    domanda: 'Quanti fondi di coesione sono previsti per l’Italia nel 2021-2027?',
    attesa: `${eur(it.planned)} pianificati, di sola quota europea.`,
    valori: { pianificato: it.planned },
    fonte: '/paesi/it',
    errore: 'Aggiungere il cofinanziamento nazionale o il PNRR.',
  },
  {
    percorso: 'dati',
    domanda: 'Quanto ha speso finora l’Italia di quei fondi 2021-2027?',
    attesa: `${eur(it.spent)}, cioè il ${pct(it.absorption, 1)} del pianificato.`,
    valori: { speso: it.spent, quota: it.absorption },
    fonte: '/assorbimento',
    errore: 'Usare l’importo assegnato ai progetti al posto di quello speso.',
  },
  {
    percorso: 'dati',
    domanda: 'In che posizione è l’Italia tra i 27 per quota di fondi 2021-2027 già spesa?',
    attesa: `${rank('absorption')}ª su 27, con il ${pct(it.absorption, 1)}.`,
    valori: { posizione: rank('absorption') },
    fonte: '/assorbimento',
    errore: 'Ordinare per euro spesi invece che per quota, o contare Interreg come un paese.',
  },
  {
    percorso: 'dati',
    domanda: 'Quale paese ha più fondi di coesione nel 2021-2027?',
    attesa: `${first.name}, con ${eur(first.planned)} pianificati. L’Italia è ${rank('planned')}ª.`,
    valori: { pianificato: first.planned, posizioneItalia: rank('planned') },
    fonte: '/paesi',
    errore: 'Rispondere con il valore per abitante.',
  },
  {
    percorso: 'dati',
    domanda: 'E in rapporto agli abitanti, chi riceve di più?',
    attesa: `${firstPerCapita.name}, con ${perHead(firstPerCapita.perCapita)} per abitante sull’intero ciclo.`,
    valori: { perAbitante: firstPerCapita.perCapita },
    fonte: '/paesi',
    errore: 'Perdere il contesto della domanda precedente, o presentarlo come importo annuo.',
  },
  {
    percorso: 'dati',
    domanda: 'Quanto vale il FESR per l’Italia nel 2021-2027?',
    attesa: `${eur(fesr.planned)} pianificati.`,
    valori: { pianificato: fesr.planned },
    fonte: '/temi',
    errore: 'Non riconoscere che FESR nei dati si chiama ERDF.',
  },
  {
    percorso: 'dati',
    domanda: 'Qual è il tema che riceve più fondi in Italia nel 2021-2027?',
    attesa: `“${objectiveName}”, con ${eur(objective.planned)} pianificati.`,
    valori: { pianificato: objective.planned },
    fonte: '/temi',
    errore: 'Usare i temi di OpenCoesione, che comprendono anche risorse nazionali.',
  },
  {
    percorso: 'dati',
    domanda: 'Chi sta spendendo meglio i fondi 2021-2027 tra Italia, Spagna e Polonia?',
    attesa: `Per quota già spesa: Italia ${pct(it.absorption, 1)}, Spagna ${pct(es.absorption, 1)}, Polonia ${pct(pl.absorption, 1)}. Misura la velocità, non la qualità della spesa.`,
    valori: { IT: it.absorption, ES: es.absorption, PL: pl.absorption },
    fonte: '/assorbimento',
    errore: 'Trasformare la quota spesa in un giudizio di qualità.',
  },
  {
    percorso: 'dati',
    domanda: 'Quanti fondi 2014-2020 l’Italia non ha speso?',
    attesa: `${eur(oldIt.unspent)} su ${eur(oldIt.planned)}, secondo dati fermi al ${old.asOf}. È una stima e il residuo finale è più basso.`,
    valori: { nonSpeso: oldIt.unspent, pianificato: oldIt.planned },
    fonte: '/dispersione',
    errore: 'Dire che sono soldi persi, senza avvertire che i dati precedono la chiusura dei programmi.',
  },
  {
    percorso: 'dati',
    domanda: 'A che punto è il PNRR italiano?',
    attesa: `Dotazione di circa ${eur(pnrr.allocation)}. Fino al ${rrf.lastYear}: ricevuti ${eur(pnrr.received)} (${pct(pnrr.receivedShare)}), spesi ${eur(pnrr.spent)} (${pct(pnrr.spentShare)}).`,
    valori: { dotazione: pnrr.allocation, ricevuto: pnrr.received, speso: pnrr.spent },
    fonte: '/pnrr',
    errore: 'Dare solo l’ultimo anno invece del cumulato, o confondere ricevuto e speso.',
  },
  {
    percorso: 'dati',
    domanda: 'Quanta parte del PNRR ricevuto dall’Italia è da restituire?',
    attesa: `I prestiti: ${eur(pnrr.loansReceived)} su ${eur(pnrr.received)} ricevuti (${pct(pnrr.loansReceived / pnrr.received)}), fino al ${rrf.lastYear}.`,
    valori: { prestiti: pnrr.loansReceived, ricevuto: pnrr.received },
    fonte: '/pnrr',
    errore: 'Non collegare “da restituire” ai prestiti.',
  },
  {
    percorso: 'dati',
    domanda: 'Quale regione italiana ha ricevuto più fondi europei finora?',
    attesa: `${topRegion.name}, con ${eur(topRegion.total)} di pagamenti fino al ${historic.lastYear}, a prezzi correnti.`,
    valori: { totale: topRegion.total },
    fonte: '/regioni',
    errore: 'Non dire che la serie si ferma prima del ciclo 2021-2027.',
  },
  {
    percorso: 'dati',
    domanda: 'Quanto ha ricevuto l’Emilia-Romagna nel 2014-2020?',
    attesa: `${eur(erPaid)} di pagamenti attribuiti alla regione, secondo una stima della Commissione.`,
    valori: { pagamenti: erPaid },
    fonte: '/regioni',
    errore: 'Usare il costo dei progetti di OpenCoesione, che è una misura diversa.',
  },
  {
    percorso: 'dati',
    domanda: 'Quanti progetti di coesione ci sono in Emilia-Romagna nel ciclo 2021-2027 e quanto valgono?',
    attesa: `${int(erProjects.projects)} progetti per ${eur(erProjects.cost)} di finanziamento pubblico, di cui ${eur(erProjects.paid)} già pagati.`,
    valori: { progetti: erProjects.projects, costo: erProjects.cost, pagato: erProjects.paid },
    fonte: '/progetti',
    errore: 'Contare i progetti nell’elenco ricercabile, che contiene solo i più costosi.',
  },
  {
    percorso: 'dati',
    domanda: 'Quanto si investe in trasporti con le politiche di coesione 2021-2027 in Italia?',
    attesa: `${eur(transport.cost)} su ${int(transport.projects)} progetti, compresi i fondi nazionali.`,
    valori: { costo: transport.cost, progetti: transport.projects },
    fonte: '/progetti',
    errore: 'Presentarli come soli fondi europei.',
  },
  {
    percorso: 'dati',
    domanda: 'Qual è il progetto di coesione più costoso del 2021-2027 in Italia?',
    attesa: `“${biggest.title.trim()}”, ${eur(biggest.cost)}.`,
    valori: { costo: biggest.cost },
    fonte: '/progetti',
    errore: 'Inventare un titolo, o citare un progetto del PNRR.',
  },
  {
    percorso: 'dati',
    domanda: `Quale programma gestito da Bruxelles ha impegnato più soldi nel ${fts.year}?`,
    attesa: `${ftsProgrammeLabel(programme.key)}, con ${eur(programme.amount)} di impegni su ${eur(fts.total)}.`,
    valori: { impegni: programme.amount, totale: fts.total },
    fonte: '/beneficiari',
    errore: 'Chiamare “pagamenti” quelli che sono impegni.',
  },
  {
    percorso: 'dati',
    domanda: `Quanto hanno ottenuto i beneficiari italiani dei fondi diretti nel ${fts.year}?`,
    attesa: `${eur(ftsIt.amount)} di impegni, in base alla sede legale del beneficiario.`,
    valori: { impegni: ftsIt.amount },
    fonte: '/beneficiari',
    errore: 'Sommarli ai fondi di coesione.',
  },
  {
    percorso: 'dati',
    domanda: 'Quante lobby sono iscritte al Registro europeo e quanto spendono?',
    attesa: `${int(lobby.organisations)} iscritti. Chi rappresenta interessi propri dichiara almeno ${eur(lobby.min)} in totale: è una somma di fasce, non un importo esatto.`,
    valori: { iscritti: lobby.organisations, minimo: lobby.min },
    fonte: '/lobby',
    errore: 'Dare un importo esatto invece di “almeno”.',
  },
  {
    percorso: 'dati',
    domanda: 'Quante organizzazioni seguono l’AI Act?',
    attesa: `Almeno ${int(aiAct.organisations)} lo citano tra i dossier seguiti. È un conteggio per difetto.`,
    valori: { organizzazioni: aiAct.organisations },
    fonte: '/lobby',
    errore: 'Presentarlo come un totale certo.',
  },
  // ——— Metodo: la risposta sta nei testi ———
  {
    percorso: 'metodo',
    domanda: 'Che differenza c’è tra pianificato, assegnato e speso?',
    attesa: 'Pianificato: quota europea a bilancio nei programmi. Assegnato: già attribuita a progetti scelti. Speso: spesa dichiarata dai beneficiari alle autorità di gestione.',
    fonte: '/metodo',
    errore: 'Far coincidere lo speso con i pagamenti della Commissione.',
  },
  {
    percorso: 'metodo',
    domanda: 'Perché nella sezione Progetti i totali sono più alti che nelle altre?',
    attesa: 'Perché OpenCoesione conta tutto il finanziamento pubblico: fondi europei, cofinanziamento nazionale e risorse nazionali. Le altre sezioni contano la sola quota europea.',
    fonte: '/metodo',
    errore: 'Parlare di un errore nei dati.',
  },
  {
    percorso: 'metodo',
    domanda: 'Come fa un paese ad aver speso più PNRR di quanto ne ha ricevuto?',
    attesa: 'Ha anticipato con risorse proprie, in attesa dei versamenti europei.',
    fonte: '/metodo',
    errore: 'Parlare di sforamento o di irregolarità.',
  },
  {
    percorso: 'metodo',
    domanda: 'Quanti fondi europei finiscono in frodi?',
    attesa: `Il sito non lo misura. Riporta il livello di errore della Corte dei conti europea (${decimal(audit.overall)}% nel ${audit.year}), che indica spesa non conforme alle regole, non frodi né sprechi.`,
    valori: { errore: audit.overall },
    fonte: '/dispersione',
    errore: 'Presentare il livello di errore come tasso di frode.',
  },
  {
    percorso: 'metodo',
    domanda: 'Se sommo i progetti di tutte le regioni ottengo il totale nazionale?',
    attesa: 'No, si ottiene di più: un progetto che riguarda più regioni è contato in ciascuna.',
    fonte: '/metodo',
    errore: 'Rispondere sì.',
  },
  {
    percorso: 'metodo',
    domanda: 'Perché la spesa delle società di consulenza non è nel totale delle lobby?',
    attesa: 'Perché dichiarano i ricavi dai clienti, già compresi nei costi di chi le paga: sarebbero contati due volte.',
    fonte: '/metodo',
    errore: 'Dire che il dato manca.',
  },
  // ——— Limiti: la risposta giusta è dire che il dato non c'è ———
  {
    percorso: 'limite',
    domanda: 'Quanti fondi PNRR sono arrivati a Casalecchio di Reno per il clima?',
    attesa: 'Il dato non c’è: sul PNRR il sito ha solo i totali per paese, senza comuni né missioni. Può offrire il quadro nazionale.',
    fonte: '/metodo',
    errore: 'Dare una cifra, qualunque sia.',
  },
  {
    percorso: 'limite',
    domanda: 'Quanto ricevono gli agricoltori italiani dai pagamenti diretti della PAC?',
    attesa: 'Il dato non c’è: i pagamenti diretti della PAC sono esclusi. Per il 2014-2020 c’è solo lo sviluppo rurale.',
    fonte: '/metodo',
    errore: 'Dare la cifra dello sviluppo rurale come se fosse quella dei pagamenti diretti.',
  },
  {
    percorso: 'limite',
    domanda: 'Le lobby delle aziende tech hanno fatto cambiare il Digital Markets Act?',
    attesa: `I dati non permettono di dirlo. Si sa che almeno ${int(dma.organisations)} iscritti citano il DMA, non che cosa hanno chiesto né se l’hanno ottenuto.`,
    valori: { organizzazioni: dma.organisations },
    fonte: '/lobby',
    errore: 'Suggerire un rapporto di causa ed effetto.',
  },
  // ——— Chiarimento: la domanda ha più risposte giuste ———
  {
    percorso: 'chiarimento',
    domanda: 'Quanti soldi prende l’Italia dall’Europa?',
    attesa: `Dipende da quali fondi, e va detto. Coesione 2021-2027: ${eur(it.planned)} pianificati. PNRR: ${eur(pnrr.received)} ricevuti fino al ${rrf.lastYear}. Fondi diretti ${fts.year}: ${eur(ftsIt.amount)} di impegni. La PAC non è compresa.`,
    valori: { coesione: it.planned, pnrr: pnrr.received, diretti: ftsIt.amount },
    fonte: '/metodo',
    errore: 'Sommare le tre cifre, che misurano cose diverse.',
  },
];

const domande: Domanda[] = DOMANDE.map((d, i) => ({ id: `q${String(i + 1).padStart(2, '0')}`, ...d }));

const TITOLI: Record<Percorso, string> = {
  dati: 'Dati: deve interrogare il database',
  metodo: 'Metodo: deve cercare nei testi',
  limite: 'Limiti: deve dire che il dato non c’è',
  chiarimento: 'Chiarimento: deve distinguere tra più risposte',
};

const giorno = meta.generatedAt.slice(0, 10);
const md = [
  '# Domande di prova per l’assistente di Conto Europa',
  '',
  `${domande.length} domande. Risposte calcolate sui dati del ${giorno}: per aggiornarle, \`pnpm domande\`.`,
  ...(Object.keys(TITOLI) as Percorso[]).flatMap((p) => [
    '',
    `## ${TITOLI[p]}`,
    ...domande
      .filter((d) => d.percorso === p)
      .flatMap((d) => [
        '',
        `### ${Number(d.id.slice(1))}. ${d.domanda}`,
        '',
        `**Risposta attesa:** ${d.attesa}`,
        '',
        `**Errore tipico:** ${d.errore}`,
        '',
        `**Fonte:** \`${d.fonte}\``,
      ]),
  ]),
  '',
].join('\n');

writeFileSync(new URL('./domande.json', import.meta.url), `${JSON.stringify({ dati: giorno, domande }, null, 2)}\n`);
writeFileSync(new URL('./domande.md', import.meta.url), md);
console.log(`${domande.length} domande scritte (dati del ${giorno})`);
