# Year Trail

Carichi la cronologia di Google Maps (.json) e ottieni un video verticale MP4, 1080x1920, con tutti gli spostamenti dell'anno su mappa satellitare. Sito statico, senza backend e senza IA: https://yeartrail.pages.dev/

Tutto gira nel browser: il file non viene inviato. HTML, CSS e JavaScript puri, nessun build.

- `leggi.js` legge i formati: Android, iPhone, vecchio Takeout (Semantic Location History e Records)
- `percorso.js` pulisce il GPS, sceglie ritmo, tappe e camera, conta km, regioni e Paesi
- `mappa.js` disegna i tasselli satellitari in prospettiva con WebGL
- `video.js` compone i fotogrammi e codifica l'H.264 con WebCodecs
- `testi.js` tutti i testi in italiano e inglese (pagina e video possono avere lingue diverse)
- `index.html` e `privacy/` in italiano, `en/` in inglese: se cambi una, cambia anche l'altra
- `app.js` interfaccia, `demo.js` anno inventato
- `dati/` coste, confini, città (JSON o binari compressi gzip)

## Licenze
Codice MIT. mp4-muxer (MIT). Font Figtree (OFL). Immagini Sentinel-2 cloudless 2016 di EOX (CC BY 4.0: usare solo questo strato, gli anni dal 2018 sono non commerciali). Coste OpenStreetMap tramite geo-maps (ODbL). Città GeoNames (CC BY 4.0). Confini Natural Earth e openpolis.

Non affiliato a Google.

## Aggiornare
- `sh rigenera.sh` (da dentro `generatori/`) ricrea `dati/`, i font e `mp4-muxer.js`
- `python3 generatori/esempio.py` ricrea il video di esempio e l'immagine di anteprima
- Su GitHub fa entrambe le cose il flusso "Rigenera dati ed esempio" (scheda Actions, Run workflow)
- Online su Cloudflare Pages, progetto `yeartrail`, caricamento diretto di tutto tranne `generatori/`
