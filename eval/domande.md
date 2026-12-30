# Domande di prova per l’assistente di Conto Europa

30 domande. Risposte calcolate sui dati del 2026-12-28: per aggiornarle, `pnpm domande`.

## Dati: deve interrogare il database

### 1. Quanti fondi di coesione sono previsti per l’Italia nel 2021-2027?

**Risposta attesa:** 44,7 mld € pianificati, di sola quota europea.

**Errore tipico:** Aggiungere il cofinanziamento nazionale o il PNRR.

**Fonte:** `/paesi/it`

### 2. Quanto ha speso finora l’Italia di quei fondi 2021-2027?

**Risposta attesa:** 9,0 mld €, cioè il 20,1% del pianificato.

**Errore tipico:** Usare l’importo assegnato ai progetti al posto di quello speso.

**Fonte:** `/assorbimento`

### 3. In che posizione è l’Italia tra i 27 per quota di fondi 2021-2027 già spesa?

**Risposta attesa:** 24ª su 27, con il 20,1%.

**Errore tipico:** Ordinare per euro spesi invece che per quota, o contare Interreg come un paese.

**Fonte:** `/assorbimento`

### 4. Quale paese ha più fondi di coesione nel 2021-2027?

**Risposta attesa:** Polonia, con 77,1 mld € pianificati. L’Italia è 2ª.

**Errore tipico:** Rispondere con il valore per abitante.

**Fonte:** `/paesi`

### 5. E in rapporto agli abitanti, chi riceve di più?

**Risposta attesa:** Estonia, con 2.877 € per abitante sull’intero ciclo.

**Errore tipico:** Perdere il contesto della domanda precedente, o presentarlo come importo annuo.

**Fonte:** `/paesi`

### 6. Quanto vale il FESR per l’Italia nel 2021-2027?

**Risposta attesa:** 26,3 mld € pianificati.

**Errore tipico:** Non riconoscere che FESR nei dati si chiama ERDF.

**Fonte:** `/temi`

### 7. Qual è il tema che riceve più fondi in Italia nel 2021-2027?

**Risposta attesa:** “Lavoro, scuola e inclusione”, con 17,3 mld € pianificati.

**Errore tipico:** Usare i temi di OpenCoesione, che comprendono anche risorse nazionali.

**Fonte:** `/temi`

### 8. Chi sta spendendo meglio i fondi 2021-2027 tra Italia, Spagna e Polonia?

**Risposta attesa:** Per quota già spesa: Italia 20,1%, Spagna 16,1%, Polonia 23,8%. Misura la velocità, non la qualità della spesa.

**Errore tipico:** Trasformare la quota spesa in un giudizio di qualità.

**Fonte:** `/assorbimento`

### 9. Quanti fondi 2014-2020 l’Italia non ha speso?

**Risposta attesa:** 6,1 mld € su 62,8 mld €, secondo dati fermi al 2023. È una stima e il residuo finale è più basso.

**Errore tipico:** Dire che sono soldi persi, senza avvertire che i dati precedono la chiusura dei programmi.

**Fonte:** `/dispersione`

### 10. A che punto è il PNRR italiano?

**Risposta attesa:** Dotazione di circa 194,4 mld €. Fino al 2025: ricevuti 153,2 mld € (79%), spesi 110,3 mld € (57%).

**Errore tipico:** Dare solo l’ultimo anno invece del cumulato, o confondere ricevuto e speso.

**Fonte:** `/pnrr`

### 11. Quanta parte del PNRR ricevuto dall’Italia è da restituire?

**Risposta attesa:** I prestiti: 99,1 mld € su 153,2 mld € ricevuti (65%), fino al 2025.

**Errore tipico:** Non collegare “da restituire” ai prestiti.

**Fonte:** `/pnrr`

### 12. Quale regione italiana ha ricevuto più fondi europei finora?

**Risposta attesa:** Campania, con 23,0 mld € di pagamenti fino al 2022, a prezzi correnti.

**Errore tipico:** Non dire che la serie si ferma prima del ciclo 2021-2027.

**Fonte:** `/regioni`

### 13. Quanto ha ricevuto l’Emilia-Romagna nel 2014-2020?

**Risposta attesa:** 1,4 mld € di pagamenti attribuiti alla regione, secondo una stima della Commissione.

**Errore tipico:** Usare il costo dei progetti di OpenCoesione, che è una misura diversa.

**Fonte:** `/regioni`

### 14. Quanti progetti di coesione ci sono in Emilia-Romagna nel ciclo 2021-2027 e quanto valgono?

**Risposta attesa:** 10.558 progetti per 3,4 mld € di finanziamento pubblico, di cui 1,1 mld € già pagati.

**Errore tipico:** Contare i progetti nell’elenco ricercabile, che contiene solo i più costosi.

**Fonte:** `/progetti`

### 15. Quanto si investe in trasporti con le politiche di coesione 2021-2027 in Italia?

**Risposta attesa:** 21,9 mld € su 2.592 progetti, compresi i fondi nazionali.

**Errore tipico:** Presentarli come soli fondi europei.

**Fonte:** `/progetti`

### 16. Qual è il progetto di coesione più costoso del 2021-2027 in Italia?

**Risposta attesa:** “Bonus giovani under 35 (Art. 22 DL Coesione)”, 1,4 mld €.

**Errore tipico:** Inventare un titolo, o citare un progetto del PNRR.

**Fonte:** `/progetti`

### 17. Quale programma gestito da Bruxelles ha impegnato più soldi nel 2025?

**Risposta attesa:** Horizon Europe, con 11,6 mld € di impegni su 57,6 mld €.

**Errore tipico:** Chiamare “pagamenti” quelli che sono impegni.

**Fonte:** `/beneficiari`

### 18. Quanto hanno ottenuto i beneficiari italiani dei fondi diretti nel 2025?

**Risposta attesa:** 3,4 mld € di impegni, in base alla sede legale del beneficiario.

**Errore tipico:** Sommarli ai fondi di coesione.

**Fonte:** `/beneficiari`

### 19. Quante lobby sono iscritte al Registro europeo e quanto spendono?

**Risposta attesa:** 18.284 iscritti. Chi rappresenta interessi propri dichiara almeno 1,7 mld € in totale: è una somma di fasce, non un importo esatto.

**Errore tipico:** Dare un importo esatto invece di “almeno”.

**Fonte:** `/lobby`

### 20. Quante organizzazioni seguono l’AI Act?

**Risposta attesa:** Almeno 1.573 lo citano tra i dossier seguiti. È un conteggio per difetto.

**Errore tipico:** Presentarlo come un totale certo.

**Fonte:** `/lobby`

## Metodo: deve cercare nei testi

### 21. Che differenza c’è tra pianificato, assegnato e speso?

**Risposta attesa:** Pianificato: quota europea a bilancio nei programmi. Assegnato: già attribuita a progetti scelti. Speso: spesa dichiarata dai beneficiari alle autorità di gestione.

**Errore tipico:** Far coincidere lo speso con i pagamenti della Commissione.

**Fonte:** `/metodo`

### 22. Perché nella sezione Progetti i totali sono più alti che nelle altre?

**Risposta attesa:** Perché OpenCoesione conta tutto il finanziamento pubblico: fondi europei, cofinanziamento nazionale e risorse nazionali. Le altre sezioni contano la sola quota europea.

**Errore tipico:** Parlare di un errore nei dati.

**Fonte:** `/metodo`

### 23. Come fa un paese ad aver speso più PNRR di quanto ne ha ricevuto?

**Risposta attesa:** Ha anticipato con risorse proprie, in attesa dei versamenti europei.

**Errore tipico:** Parlare di sforamento o di irregolarità.

**Fonte:** `/metodo`

### 24. Quanti fondi europei finiscono in frodi?

**Risposta attesa:** Il sito non lo misura. Riporta il livello di errore della Corte dei conti europea (3,8% nel 2025), che indica spesa non conforme alle regole, non frodi né sprechi.

**Errore tipico:** Presentare il livello di errore come tasso di frode.

**Fonte:** `/dispersione`

### 25. Se sommo i progetti di tutte le regioni ottengo il totale nazionale?

**Risposta attesa:** No, si ottiene di più: un progetto che riguarda più regioni è contato in ciascuna.

**Errore tipico:** Rispondere sì.

**Fonte:** `/metodo`

### 26. Perché la spesa delle società di consulenza non è nel totale delle lobby?

**Risposta attesa:** Perché dichiarano i ricavi dai clienti, già compresi nei costi di chi le paga: sarebbero contati due volte.

**Errore tipico:** Dire che il dato manca.

**Fonte:** `/metodo`

## Limiti: deve dire che il dato non c’è

### 27. Quanti fondi PNRR sono arrivati a Casalecchio di Reno per il clima?

**Risposta attesa:** Il dato non c’è: sul PNRR il sito ha solo i totali per paese, senza comuni né missioni. Può offrire il quadro nazionale.

**Errore tipico:** Dare una cifra, qualunque sia.

**Fonte:** `/metodo`

### 28. Quanto ricevono gli agricoltori italiani dai pagamenti diretti della PAC?

**Risposta attesa:** Il dato non c’è: i pagamenti diretti della PAC sono esclusi. Per il 2014-2020 c’è solo lo sviluppo rurale.

**Errore tipico:** Dare la cifra dello sviluppo rurale come se fosse quella dei pagamenti diretti.

**Fonte:** `/metodo`

### 29. Le lobby delle aziende tech hanno fatto cambiare il Digital Markets Act?

**Risposta attesa:** I dati non permettono di dirlo. Si sa che almeno 652 iscritti citano il DMA, non che cosa hanno chiesto né se l’hanno ottenuto.

**Errore tipico:** Suggerire un rapporto di causa ed effetto.

**Fonte:** `/lobby`

## Chiarimento: deve distinguere tra più risposte

### 30. Quanti soldi prende l’Italia dall’Europa?

**Risposta attesa:** Dipende da quali fondi, e va detto. Coesione 2021-2027: 44,7 mld € pianificati. PNRR: 153,2 mld € ricevuti fino al 2025. Fondi diretti 2025: 3,4 mld € di impegni. La PAC non è compresa.

**Errore tipico:** Sommare le tre cifre, che misurano cose diverse.

**Fonte:** `/metodo`
