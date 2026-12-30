/**
 * Query di riferimento per le domande sui dati, scritte a mano sulle viste che vedrà l'assistente.
 * Ogni colonna numerica ha lo stesso nome del valore atteso in domande.json. La colonna `nome`,
 * quando c'è, deve comparire nella risposta attesa.
 */
export const QUERY: Readonly<Record<string, string>> = {
  q01: `select sum(pianificato) as pianificato from coesione where ciclo = '2021-2027' and paese = 'Italia'`,
  q02: `select sum(speso) as speso, sum(speso) / sum(pianificato) as quota
        from coesione where ciclo = '2021-2027' and paese = 'Italia'`,
  q03: `select posizione from (
          select paese, rank() over (order by sum(speso) / sum(pianificato) desc) as posizione
          from coesione where ciclo = '2021-2027' and stato_membro group by paese
        ) c where paese = 'Italia'`,
  q04: `with c as (
          select paese, sum(pianificato) as pianificato, rank() over (order by sum(pianificato) desc) as posizione
          from coesione where ciclo = '2021-2027' and stato_membro group by paese
        )
        select paese as nome, pianificato, (select posizione from c where paese = 'Italia') as "posizioneItalia"
        from c where posizione = 1`,
  q05: `select c.paese as nome, sum(c.pianificato) / p.popolazione as "perAbitante"
        from coesione c join paesi p on p.codice = c.paese_codice
        where c.ciclo = '2021-2027' group by c.paese, p.popolazione order by 2 desc limit 1`,
  q06: `select sum(pianificato) as pianificato from coesione
        where ciclo = '2021-2027' and paese = 'Italia' and fondo = 'FESR'`,
  q07: `select tema as nome, sum(pianificato) as pianificato from coesione
        where ciclo = '2021-2027' and paese = 'Italia' group by tema order by 2 desc limit 1`,
  q08: `select sum(speso) filter (where paese = 'Italia') / sum(pianificato) filter (where paese = 'Italia') as "IT",
               sum(speso) filter (where paese = 'Spagna') / sum(pianificato) filter (where paese = 'Spagna') as "ES",
               sum(speso) filter (where paese = 'Polonia') / sum(pianificato) filter (where paese = 'Polonia') as "PL"
        from coesione where ciclo = '2021-2027'`,
  q09: `select sum(pianificato) - sum(speso) as "nonSpeso", sum(pianificato) as pianificato
        from coesione where ciclo = '2014-2020' and paese = 'Italia'`,
  q10: `select dotazione, ricevuto, speso from pnrr where paese = 'Italia'`,
  q11: `select ricevuto_prestiti as prestiti, ricevuto from pnrr where paese = 'Italia'`,
  q12: `select regione as nome, sum(pagamenti) as totale from pagamenti_regioni
        where paese = 'Italia' group by regione order by 2 desc limit 1`,
  q13: `select sum(pagamenti) as pagamenti from pagamenti_regioni
        where paese = 'Italia' and regione ilike 'Emilia%' and ciclo = '2014-2020'`,
  q14: `select progetti, finanziamento as costo, pagato from progetti_per_regione
        where ciclo = '2021-2027' and regione = 'Emilia-Romagna'`,
  q15: `select finanziamento as costo, progetti from progetti_per_tema
        where ciclo = '2021-2027' and tema ilike 'Trasporti%'`,
  q16: `select titolo as nome, finanziamento as costo from progetti_maggiori
        where ciclo = '2021-2027' order by finanziamento desc limit 1`,
  q17: `select p.programma as nome, p.impegni, d.impegni as totale
        from diretti_per_programma p join diretti d using (anno) order by p.impegni desc limit 1`,
  q18: `select impegni from diretti_per_paese where paese = 'Italia'`,
  q19: `select iscritti, spesa_minima as minimo from lobby`,
  q20: `select iscritti as organizzazioni from lobby_atti where atto ilike '%(AI Act)%'`,
};
