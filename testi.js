/* Tutti i testi che cambiano con la lingua. Pagina e video possono avere lingue diverse. */
(function () {
  'use strict';
  function migliaia(v, s) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, s); }
  function lista(a, e) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + e + a[a.length - 1]; }
  var L = {
    it: {
      mesi: 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' '),
      num: function (v) { return migliaia(v, '.'); },
      titolo: function (a) { return 'Il mio ' + a; }, file: function (a) { return 'Il mio ' + a + ' sulla mappa.mp4'; },
      circa: 'circa ', firma: 'fatto con yeartrail.pages.dev', mappa: 'Mappa: Sentinel-2 cloudless di EOX (dati Copernicus 2016 e 2017)',
      sotto: function (z) {
        if (z.it && z.reg.length > 1 && z.altri.length === 1) return z.reg.length + ' regioni italiane + ' + z.altri[0];
        if (z.it && z.reg.length > 1 && z.altri.length) return z.reg.length + ' regioni italiane e altri ' + z.altri.length + ' Paesi';
        if (z.it && !z.altri.length) return z.reg.length > 1 ? z.reg.length + ' regioni italiane' : z.reg.length ? z.reg[0] : 'in Italia';
        return z.tutti.length > 4 ? z.tutti.length + ' Paesi' : lista(z.tutti, ' e ');
      },
      linee: { blu: 'Blu', mesi: 'Colori dei mesi', bianco: 'Bianca' },
      errore: 'Qualcosa è andato storto mentre creavo il video. Riprova; se succede ancora, prova da un computer con Chrome.',
      minuti: function (s) { return s < 50 ? 'meno di un minuto' : s < 100 ? 'circa un minuto' : 'circa ' + Math.round(s / 60) + ' minuti'; },
      creo: 'Sto creando il video', leggo: 'Leggo i tuoi spostamenti', scarico: function (p) { return 'Scarico la mappa: ' + p + '%'; },
      disegno: function (p, m) { return 'Disegno il video: ' + p + '%' + (m ? ', manca ' + m : '') + '. Tieni aperta questa pagina.'; },
      pronto: 'Il tuo video è pronto',
      riepilogo: function (r, k, s, d, p) { return (r ? 'Circa ' : '') + k + ' km, ' + s + '. Dura ' + d + ' secondi e non ha audio.' + (p ? ' Guardalo prima di pubblicarlo: mostra i posti che frequenti.' : ''); },
      noDate: 'In questo file non trovo date valide.',
      zip: 'Questo è uno .zip: aprilo e carica il file .json che trovi dentro.',
      nonJson: 'Questo file non è la cronologia di Google Maps. Serve il file .json che esporti dal telefono.',
      vuoto: 'In questo file non ci sono spostamenti. Prima di esportarlo controlla che in Google Maps si vedano i mesi passati.',
      breve: function (ore, a) { return 'Questo file copre solo ' + (ore ? 'poche ore' : 'un giorno') + ' del ' + a + '. Forse la cronologia di Google Maps era spenta, o i mesi passati sono in un backup: più sotto, nelle domande, c\'è come recuperarli.'; },
      pochi: function (a) { return 'Nel ' + a + ' questo file ha troppo pochi spostamenti per fare un video.'; },
      webgl: 'Questo browser non riesce a disegnare la mappa (WebGL spento). Prova con Chrome aggiornato.',
      rete: 'Non riesco a scaricare la mappa. Controlla la connessione e riprova.',
      codec: 'Questo browser non sa creare video MP4. Aprilo con Chrome, Edge o Safari aggiornati.'
    },
    en: {
      mesi: 'January February March April May June July August September October November December'.split(' '),
      num: function (v) { return migliaia(v, ','); },
      titolo: function (a) { return 'My ' + a; }, file: function (a) { return 'My ' + a + ' on the map.mp4'; },
      circa: 'about ', firma: 'made with yeartrail.pages.dev', mappa: 'Map: Sentinel-2 cloudless by EOX (Copernicus data 2016 and 2017)',
      sotto: function (z) {
        if (z.it && z.reg.length > 1 && z.altri.length === 1) return z.reg.length + ' Italian regions + ' + z.altri[0];
        if (z.it && z.reg.length > 1 && z.altri.length) return z.reg.length + ' Italian regions and ' + z.altri.length + ' other countries';
        if (z.it && !z.altri.length) return z.reg.length > 1 ? z.reg.length + ' Italian regions' : z.reg.length ? z.reg[0] : 'in Italy';
        return z.tutti.length > 4 ? z.tutti.length + ' countries' : lista(z.tutti, ' and ');
      },
      linee: { blu: 'Blue', mesi: 'Month colors', bianco: 'White' },
      errore: 'Something went wrong while making the video. Try again; if it keeps happening, use Chrome on a computer.',
      minuti: function (s) { return s < 50 ? 'less than a minute' : s < 100 ? 'about a minute' : 'about ' + Math.round(s / 60) + ' minutes'; },
      creo: 'Making your video', leggo: 'Reading your trips', scarico: function (p) { return 'Downloading the map: ' + p + '%'; },
      disegno: function (p, m) { return 'Drawing the video: ' + p + '%' + (m ? ', ' + m + ' left' : '') + '. Keep this page open.'; },
      pronto: 'Your video is ready',
      riepilogo: function (r, k, s, d, p) { return (r ? 'About ' : '') + k + ' km, ' + s + '. It runs ' + d + ' seconds and has no sound.' + (p ? ' Watch it before you post it: it shows the places you go to.' : ''); },
      noDate: 'I can\'t find any valid dates in this file.',
      zip: 'This is a .zip: open it and upload the .json file inside.',
      nonJson: 'This file isn\'t a Google Maps Timeline. You need the .json file you export from your phone.',
      vuoto: 'There are no trips in this file. Before you export it, check that Google Maps shows your past months.',
      breve: function (ore, a) { return 'This file covers only ' + (ore ? 'a few hours' : 'one day') + ' of ' + a + '. Google Maps Timeline may have been off, or your past months may be in a backup: the questions below explain how to get them back.'; },
      pochi: function (a) { return 'This file has too few trips in ' + a + ' to make a video.'; },
      webgl: 'This browser can\'t draw the map (WebGL is off). Try an up-to-date Chrome.',
      rete: 'I can\'t download the map. Check your connection and try again.',
      codec: 'This browser can\'t make MP4 videos. Open the page in an up-to-date Chrome, Edge or Safari.'
    }
  };
  var h = document.documentElement;
  window.Testi = { L: L, lingua: h.lang === 'en' ? 'en' : 'it', base: h.getAttribute('data-base') || '', di: function (l) { return L[l] || L.it; } };
  window.Testi.ui = L[window.Testi.lingua];
})();
