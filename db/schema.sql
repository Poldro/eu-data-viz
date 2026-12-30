-- Database dell'assistente di Conto Europa.
--
--   numeri      tabelle riempite dai JSON di src/data/, ricreate quando questo file cambia
--   testi       documenti e brani con embedding: si caricano a mano e qui non si cancellano mai
--   assistente  viste con nomi italiani, l'unica cosa che l'assistente può leggere
--
-- Lo esegue db/carica.ts, dentro la stessa transazione del caricamento. I commenti sulle viste
-- non sono decorazione: diventano la descrizione che il modello legge prima di scrivere una query.
-- Le query arrivano da un modello linguistico, quindi ogni vista ha un solo significato per riga:
-- sommare una colonna su tutta la vista deve dare un totale vero, oppure il commento avverte.

create extension if not exists vector with schema public;

drop schema if exists assistente cascade;
drop schema if exists numeri cascade;
create schema numeri;
create schema assistente;

-- ——— Numeri ———

create table numeri.versione (schema_hash text not null);

create table numeri.fonti (
  id text primary key,
  nome text not null,
  url text not null,
  riferimento text not null,
  scaricata_il timestamptz not null
);

create table numeri.paesi (
  codice text primary key,
  nome text not null,
  popolazione bigint not null
);

create table numeri.coesione (
  ciclo text not null,
  area text not null,
  area_nome text not null,
  fondo text not null,
  fondo_sigla text not null,
  fondo_nome text not null,
  obiettivo text not null,
  tema text not null,
  gestione boolean not null,
  categoria text not null,
  categoria_nome text,
  pianificato bigint not null,
  assegnato bigint not null,
  speso bigint not null,
  clima bigint not null,
  primary key (ciclo, area, fondo, obiettivo, categoria)
);

create table numeri.pagamenti_regione (
  paese text not null references numeri.paesi,
  regione text not null,
  nome text not null,
  ciclo text not null,
  pagamenti bigint not null,
  popolazione bigint,
  primary key (paese, regione, ciclo)
);

create table numeri.pagamenti_paese (
  paese text not null references numeri.paesi,
  fondo text not null,
  anno int not null,
  pagamenti bigint not null,
  primary key (paese, fondo, anno)
);

create table numeri.pnrr_dotazione (
  paese text primary key references numeri.paesi,
  dotazione bigint not null
);

create table numeri.pnrr_flussi (
  paese text not null references numeri.paesi,
  anno int not null,
  verso text not null check (verso in ('ricevuto', 'speso')),
  forma text not null check (forma in ('sovvenzioni', 'prestiti')),
  importo bigint not null,
  primary key (paese, anno, verso, forma)
);

create table numeri.progetti_totali (
  ciclo text not null,
  dimensione text not null check (dimensione in ('totale', 'tema', 'natura', 'stato', 'regione')),
  chiave text not null,
  nome text not null,
  finanziamento bigint not null,
  pagato bigint not null,
  progetti int not null,
  primary key (ciclo, dimensione, chiave)
);

create table numeri.progetti_maggiori (
  id text not null,
  ciclo text not null,
  titolo text not null,
  tema text not null,
  stato text not null,
  finanziamento bigint not null,
  pagato bigint not null,
  beneficiario text not null,
  regioni text[] not null,
  primary key (ciclo, id)
);

create table numeri.diretti_totali (
  anno int not null,
  dimensione text not null check (dimensione in ('totale', 'paese', 'programma', 'tipo')),
  chiave text not null,
  nome text not null,
  impegni bigint not null,
  numero_impegni int not null,
  primary key (anno, dimensione, chiave)
);

create table numeri.diretti_maggiori (
  anno int not null,
  nome text not null,
  paese text not null,
  tipo text not null,
  programma text not null,
  impegni bigint not null,
  numero_impegni int not null
);

create table numeri.lobby_totali (
  dimensione text not null check (dimensione in ('totale', 'categoria', 'paese')),
  chiave text not null,
  nome text not null,
  iscritti int not null,
  spesa_minima bigint not null,
  spesa_massima bigint not null,
  primary key (dimensione, chiave)
);

create table numeri.lobby_atti (
  id text primary key,
  nome text not null,
  celex text not null,
  data date not null,
  tema text not null,
  iscritti int not null,
  spesa_minima bigint not null
);

create table numeri.lobby_maggiori (
  id text primary key,
  nome text not null,
  paese text not null,
  categoria text not null,
  dichiara text not null,
  importo_minimo bigint,
  importo_massimo bigint,
  dubbio boolean not null,
  addetti numeric not null,
  accrediti int not null,
  sovvenzioni bigint not null,
  atti text[] not null
);

create table numeri.errore_corte (
  anno int primary key,
  bilancio numeric not null,
  coesione numeric
);

-- ——— Testi ———

create schema if not exists testi;

create table if not exists testi.documenti (
  id text primary key,
  titolo text not null,
  url text not null,
  versione date not null,
  impronta text not null unique,
  vigente boolean not null default true
);

create table if not exists testi.brani (
  id bigint generated always as identity primary key,
  documento text not null references testi.documenti on delete cascade,
  ordine int not null,
  posizione text not null,
  codice text,
  pagina int,
  testo text not null,
  embedding public.vector(1024),
  ricerca tsvector generated always as (
    setweight(to_tsvector('italian', posizione), 'A') || to_tsvector('italian', testo)
  ) stored,
  unique (documento, ordine)
);

create index if not exists brani_ricerca on testi.brani using gin (ricerca);

-- ——— Viste: tutto quello che l'assistente vede ———

create view assistente.fonti as select id, nome, url, riferimento, scaricata_il from numeri.fonti;
comment on view assistente.fonti is 'Fonti dei dati, con link e periodo di riferimento (AAAA o AAAA-MM).';

create view assistente.paesi as select codice, nome as paese, popolazione from numeri.paesi;
comment on view assistente.paesi is 'I 27 Stati membri. Codici Eurostat: la Grecia è EL. Popolazione 2023 arrotondata a centomila abitanti.';

create view assistente.coesione as
select ciclo, area as paese_codice, area_nome as paese, p.codice is not null as stato_membro,
       fondo_sigla as fondo, fondo as fondo_codice_ue, fondo_nome, tema, obiettivo as tema_codice_ue,
       gestione, categoria_nome as categoria, pianificato, assegnato, speso, clima
from numeri.coesione c left join numeri.paesi p on p.codice = c.area;
comment on view assistente.coesione is 'Fondi strutturali e di coesione, sola quota europea in euro, cicli 2014-2020 e 2021-2027. Una riga per ciclo, area, fondo, tema e categoria: per qualsiasi domanda serve sum(). Filtrare sempre per ciclo. Nelle classifiche tra paesi filtrare stato_membro, perché l''elenco comprende anche Interreg, Regno Unito e altri. Non comprende PNRR, cofinanziamento nazionale né pagamenti diretti della PAC. I dati 2014-2020 si fermano al 2023, prima della chiusura dei programmi.';
comment on column assistente.coesione.ciclo is '''2014-2020'' oppure ''2021-2027''.';
comment on column assistente.coesione.stato_membro is 'Falso per Interreg (TC), Regno Unito (UK) e altri territori (OT).';
comment on column assistente.coesione.fondo is 'Sigla italiana: FESR, FSE+, FSE, Coesione, JTF, Interreg, FEASR, FEAMP, FEAMPA, IOG, FAMI, BMVI, ISF, IPA, FEAD.';
comment on column assistente.coesione.fondo_codice_ue is 'Sigla inglese: il FESR è ERDF, il FSE è ESF, il FEASR è EAFRD.';
comment on column assistente.coesione.tema is 'Obiettivo del fondo in italiano.';
comment on column assistente.coesione.gestione is 'Vero per l''assistenza tecnica: soldi riservati al funzionamento dei programmi.';
comment on column assistente.coesione.categoria is 'Voce di dettaglio, solo per il ciclo 2021-2027.';
comment on column assistente.coesione.pianificato is 'Quota europea a bilancio nei programmi, in euro.';
comment on column assistente.coesione.assegnato is 'Quota europea già attribuita a progetti scelti, in euro.';
comment on column assistente.coesione.speso is 'Spesa dichiarata dai beneficiari alle autorità di gestione, in euro. La quota spesa è sum(speso)/sum(pianificato): misura la velocità, non la qualità.';
comment on column assistente.coesione.clima is 'Parte del pianificato che conta per gli obiettivi climatici, in euro.';

create view assistente.pagamenti_regioni as
select p.nome as paese, r.paese as paese_codice, r.nome as regione, r.regione as regione_codice, r.ciclo, r.pagamenti, r.popolazione
from numeri.pagamenti_regione r join numeri.paesi p on p.codice = r.paese;
comment on view assistente.pagamenti_regioni is 'Pagamenti europei attribuiti alle regioni NUTS 2 dal 1989 al 2022, in euro correnti: è una stima della Commissione. Una riga per regione e ciclo; per il totale di una regione serve sum(pagamenti). Il ciclo 2021-2027 non c''è.';
comment on column assistente.pagamenti_regioni.popolazione is 'Abitanti nel 2023. È ripetuta su ogni ciclo: usare max(), mai sum(). Nulla se i confini sono cambiati.';

create view assistente.pagamenti_paesi_annui as
select p.nome as paese, a.paese as paese_codice, a.fondo as fondo_codice_ue, a.anno, a.pagamenti
from numeri.pagamenti_paese a join numeri.paesi p on p.codice = a.paese;
comment on view assistente.pagamenti_paesi_annui is 'Pagamenti della Commissione agli Stati membri per fondo e anno, dal 1986 al 2022, in euro correnti.';

create view assistente.pnrr as
select p.nome as paese, d.paese as paese_codice, d.dotazione,
       sum(f.importo) filter (where f.verso = 'ricevuto')::bigint as ricevuto,
       sum(f.importo) filter (where f.verso = 'ricevuto' and f.forma = 'sovvenzioni')::bigint as ricevuto_sovvenzioni,
       sum(f.importo) filter (where f.verso = 'ricevuto' and f.forma = 'prestiti')::bigint as ricevuto_prestiti,
       sum(f.importo) filter (where f.verso = 'speso')::bigint as speso,
       max(f.anno) as fino_al
from numeri.pnrr_dotazione d
join numeri.paesi p on p.codice = d.paese
join numeri.pnrr_flussi f on f.paese = d.paese
group by p.nome, d.paese, d.dotazione;
comment on view assistente.pnrr is 'PNRR (dispositivo per la ripresa e la resilienza): importi cumulati dall''inizio, una riga per Stato membro, in euro. Non ha dettaglio per regione, comune, missione o progetto: a quelle domande si risponde che il dato non c''è.';
comment on column assistente.pnrr.dotazione is 'Dotazione complessiva del piano, ricavata dai dati Eurostat: valore approssimato.';
comment on column assistente.pnrr.ricevuto is 'Versato dalla Commissione allo Stato, sovvenzioni più prestiti.';
comment on column assistente.pnrr.ricevuto_prestiti is 'La parte da restituire.';
comment on column assistente.pnrr.speso is 'Spesa sostenuta dallo Stato. Può superare il ricevuto se lo Stato ha anticipato.';
comment on column assistente.pnrr.fino_al is 'Ultimo anno compreso nel cumulato.';

create view assistente.pnrr_annuale as
select p.nome as paese, f.paese as paese_codice, f.anno, f.verso, f.forma, f.importo
from numeri.pnrr_flussi f join numeri.paesi p on p.codice = f.paese;
comment on view assistente.pnrr_annuale is 'PNRR anno per anno, in euro. Per i totali usare la vista pnrr. Non sommare mai ricevuto e speso.';
comment on column assistente.pnrr_annuale.verso is '''ricevuto'' oppure ''speso''.';
comment on column assistente.pnrr_annuale.forma is '''sovvenzioni'' oppure ''prestiti''.';

create view assistente.progetti_italia as
select ciclo, finanziamento, pagato, progetti from numeri.progetti_totali where dimensione = 'totale';
comment on view assistente.progetti_italia is 'Totale dei progetti delle politiche di coesione in Italia (OpenCoesione), una riga per ciclo. Finanziamento pubblico complessivo in euro: fondi europei più cofinanziamento e risorse nazionali, quindi più alto della vista coesione. Non comprende il PNRR.';

create view assistente.progetti_per_regione as
select ciclo, nome as regione, finanziamento, pagato, progetti from numeri.progetti_totali where dimensione = 'regione';
comment on view assistente.progetti_per_regione is 'Come progetti_italia, per regione. Un progetto che riguarda più regioni è contato in ciascuna: la somma delle regioni supera il totale nazionale, che va preso da progetti_italia.';

create view assistente.progetti_per_tema as
select ciclo, nome as tema, finanziamento, pagato, progetti from numeri.progetti_totali where dimensione = 'tema';
comment on view assistente.progetti_per_tema is 'Come progetti_italia, per tema (Trasporti e mobilità, Ambiente…). I temi sono diversi da quelli della vista coesione.';

create view assistente.progetti_per_natura as
select ciclo, nome as natura, finanziamento, pagato, progetti from numeri.progetti_totali where dimensione = 'natura';
comment on view assistente.progetti_per_natura is 'Come progetti_italia, per natura della spesa (infrastrutture, beni e servizi, incentivi…).';

create view assistente.progetti_per_stato as
select ciclo, nome as stato, finanziamento, pagato, progetti from numeri.progetti_totali where dimensione = 'stato';
comment on view assistente.progetti_per_stato is 'Come progetti_italia, per stato di avanzamento.';

create view assistente.progetti_maggiori as
select ciclo, titolo, tema, stato, beneficiario, regioni, finanziamento, pagato from numeri.progetti_maggiori;
comment on view assistente.progetti_maggiori is 'ELENCO PARZIALE: solo i progetti di coesione più costosi del 2021-2027 in Italia. Serve a cercare singoli progetti. Mai contare o sommare le righe: i totali stanno nelle viste progetti_*.';
comment on column assistente.progetti_maggiori.regioni is 'Regioni interessate; vuoto se il progetto è nazionale.';

create view assistente.diretti as
select anno, impegni, numero_impegni from numeri.diretti_totali where dimensione = 'totale';
comment on view assistente.diretti is 'Fondi gestiti direttamente dalla Commissione (Horizon Europe, Global Europe…), totale dell''anno in euro. Sono impegni, non pagamenti. Non si sommano ai fondi di coesione.';

create view assistente.diretti_per_paese as
select anno, nome as paese, impegni, numero_impegni from numeri.diretti_totali where dimensione = 'paese';
comment on view assistente.diretti_per_paese is 'Come diretti, per paese della sede legale del beneficiario. I paesi fuori dall''Unione hanno il nome inglese.';

create view assistente.diretti_per_programma as
select anno, nome as programma, impegni, numero_impegni from numeri.diretti_totali where dimensione = 'programma';
comment on view assistente.diretti_per_programma is 'Come diretti, per programma.';

create view assistente.diretti_per_tipo as
select anno, nome as tipo, impegni, numero_impegni from numeri.diretti_totali where dimensione = 'tipo';
comment on view assistente.diretti_per_tipo is 'Come diretti, per tipo di beneficiario.';

create view assistente.diretti_maggiori as
select anno, nome as beneficiario, paese, tipo, programma, impegni, numero_impegni from numeri.diretti_maggiori;
comment on view assistente.diretti_maggiori is 'ELENCO PARZIALE: solo i beneficiari principali dei fondi diretti. Mai contare o sommare le righe: i totali stanno nelle altre viste diretti.';
comment on column assistente.diretti_maggiori.programma is 'Il programma da cui arriva la quota maggiore, non l''unico.';

create view assistente.lobby as
select iscritti, spesa_minima, spesa_massima from numeri.lobby_totali where dimensione = 'totale';
comment on view assistente.lobby is 'Registro per la trasparenza dell''Unione: totale degli iscritti. La spesa è la somma delle fasce dichiarate da chi rappresenta interessi propri: dire sempre «almeno» spesa_minima. Esclude le società di consulenza, che dichiarano ricavi già compresi nei costi dei clienti.';
comment on column assistente.lobby.spesa_massima is 'Somma degli estremi superiori: sottostimata, perché la fascia più alta è aperta.';

create view assistente.lobby_per_categoria as
select nome as categoria, iscritti, spesa_minima, spesa_massima from numeri.lobby_totali where dimensione = 'categoria';
comment on view assistente.lobby_per_categoria is 'Come lobby, per categoria di iscritto.';

create view assistente.lobby_per_paese as
select nome as paese, iscritti, spesa_minima, spesa_massima from numeri.lobby_totali where dimensione = 'paese';
comment on view assistente.lobby_per_paese is 'Come lobby, per paese della sede. I paesi fuori dall''Unione hanno il nome inglese.';

create view assistente.lobby_atti as
select nome as atto, tema, data, celex, iscritti, spesa_minima from numeri.lobby_atti;
comment on view assistente.lobby_atti is 'Leggi europee approvate dal 2019 e numero di iscritti che le citano tra i dossier seguiti: è un conteggio per difetto, dire «almeno». Un iscritto può citare più atti: non sommare. Non dice che cosa hanno chiesto né se l''hanno ottenuto.';

comment on column assistente.lobby_atti.atto is 'Nome italiano, spesso con la sigla d''uso tra parentesi: «Regolamento sull’intelligenza artificiale (AI Act)». Cercare con ilike: atto ilike ''%AI Act%''.';

create view assistente.lobby_maggiori as
select nome as iscritto, paese, categoria, dichiara, importo_minimo, importo_massimo, dubbio, addetti, accrediti, sovvenzioni, atti
from numeri.lobby_maggiori;
comment on view assistente.lobby_maggiori is 'ELENCO PARZIALE: solo una parte degli iscritti al Registro. Mai contare o sommare le righe: i totali stanno nelle viste lobby, lobby_per_categoria e lobby_per_paese.';
comment on column assistente.lobby_maggiori.dichiara is 'Che cosa misura l''importo: ''costi'' (attività di lobbying), ''ricavi dai clienti'' o ''bilancio complessivo''. Non sono confrontabili tra loro.';
comment on column assistente.lobby_maggiori.dubbio is 'Vero se l''importo è sproporzionato rispetto agli addetti: escludere dalle classifiche.';
comment on column assistente.lobby_maggiori.importo_massimo is 'Nullo se la fascia è aperta verso l''alto.';
comment on column assistente.lobby_maggiori.addetti is 'Equivalenti a tempo pieno.';
comment on column assistente.lobby_maggiori.accrediti is 'Persone con accesso al Parlamento europeo.';
comment on column assistente.lobby_maggiori.atti is 'Nomi degli atti citati, come nella vista lobby_atti.';

create view assistente.errore_corte_dei_conti as select anno, bilancio, coesione from numeri.errore_corte;
comment on view assistente.errore_corte_dei_conti is 'Livello di errore stimato dalla Corte dei conti europea, in percentuale (3.8 significa 3,8%). È spesa non conforme alle regole: non misura frodi né sprechi. Sopra il 2% la Corte lo giudica rilevante.';

create view assistente.brani as
select b.id, d.titolo as documento, d.url, d.versione, b.posizione, b.codice, b.pagina, b.testo, b.embedding, b.ricerca
from testi.brani b join testi.documenti d on d.id = b.documento
where d.vigente;
comment on view assistente.brani is 'Brani dei documenti vigenti. Li interroga la ricerca, non il modello.';

-- ——— Permessi ———

do $$
begin
  if not exists (select from pg_roles where rolname = 'lettura_assistente') then
    create role lettura_assistente nologin;
  end if;
end $$;
grant usage on schema assistente to lettura_assistente;
grant select on all tables in schema assistente to lettura_assistente;
