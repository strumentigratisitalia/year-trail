(function () {
  'use strict';
  function $(i) { return document.getElementById(i); }
  function track(e) { try { if (window.goatcounter && goatcounter.count) goatcounter.count({ path: e, title: e, event: true }); } catch (_) { } }
  var LINEE = [['blu', 'Blu'], ['mesi', 'Colori dei mesi'], ['bianco', 'Bianca']], linea = 'blu', dati = null, annoDati = null, esempio = false, stop = false, url = null, geoP = null, giro = 0, blocco = null;
  var mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  ['linee1', 'linee2'].forEach(function (id) {
    $(id).innerHTML = LINEE.map(function (l) { return '<label><input type="radio" name="' + id + '" value="' + l[0] + '"' + (l[0] === linea ? ' checked' : '') + '><i class="l-' + l[0] + '"></i>' + l[1] + '</label>'; }).join('');
    $(id).addEventListener('change', function (e) { linea = e.target.value; document.querySelectorAll('.linee input').forEach(function (i) { i.checked = i.value === linea; }); });
  });
  document.querySelectorAll('.scelta button').forEach(function (b) { b.onclick = function () { document.querySelectorAll('.scelta button').forEach(function (o) { var s = o === b; o.setAttribute('aria-selected', s); $('t-' + o.dataset.t).hidden = !s; }); }; });
  if (/iPhone|iPad/.test(navigator.userAgent)) document.querySelector('[data-t=iphone]').click();
  $('sessanta').checked = !mobile;

  function geo() {
    return geoP = geoP || Promise.all(['citta', 'paesi', 'regioni', 'confini'].map(function (n) { return Dati.json('dati/' + n + '.bin'); })).then(function (d) {
      return { base: 'dati/', citta: new Percorso.Citta(d[0]), paesi: new Percorso.Zone(d[1]), regioni: new Percorso.Zone(d[2]), confini: d[3] };
    }).catch(function (e) { geoP = null; throw e; });
  }
  function errore(e) {
    lavoro(false); var m = e && e.chiaro ? e.message : 'Qualcosa è andato storto mentre creavo il video. Riprova; se succede ancora, prova da un computer con Chrome.';
    if (!(e && e.chiaro)) { console.error(e); track('errore'); } if (m === 'Annullato.') return; $('errore').textContent = m; $('errore').classList.add('on'); $('errore').scrollIntoView({ block: 'center' });
  }
  function lavoro(on) { $('lavoro').classList.toggle('on', on); if (on) window.scrollTo(0, 0); }
  function minuti(s) { return s < 50 ? 'meno di un minuto' : s < 100 ? 'circa un minuto' : 'circa ' + Math.round(s / 60) + ' minuti'; }

  function crea() {
    var io = ++giro, anno = +$('anno').value, t0 = 0; stop = false; $('errore').classList.remove('on');
    lavoro(true); $('corso').hidden = false; $('fatto').hidden = $('opz').hidden = true; $('lt').textContent = 'Sto creando il video'; $('film').innerHTML = ''; $('b').style.width = '0'; $('stato').textContent = 'Leggo i tuoi spostamenti';
    if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { blocco = l; }).catch(function () { });
    var op = { anno: anno, linea: linea, privacy: $('priv').checked, fps: $('sessanta').checked ? 60 : 30, titolo: $('titolo').value.trim() || 'Il mio ' + anno, firma: 'fatto con annosullamappa.pages.dev', fine: $('ultimi').checked ? Date.now() / 1000 - 3 * 86400 : 0 }, R;
    Promise.all([geo(), document.fonts.load('650 40px Figtree'), new Promise(function (r) { setTimeout(r, 60); })]).then(function (g) {
      R = Percorso.prepara(dati, g[0], op);
      return Video.crea(R, g[0], {
        ferma: function () { return stop || io !== giro; }, schermo: function (c) { $('film').appendChild(c); },
        passo: function (f, v) {
          if (f === 'mappa') { $('b').style.width = v * 20 + '%'; $('stato').textContent = 'Scarico la mappa: ' + Math.round(v * 100) + '%'; return; }
          var n = performance.now(); if (!t0) t0 = n; $('b').style.width = 20 + v * 80 + '%'; var s = (n - t0) / 1000;
          if (Math.round(v * R.NF) % 10 === 0) $('stato').textContent = 'Disegno il video: ' + Math.round(v * 100) + '%' + (s > 4 ? ', manca ' + minuti(s / v * (1 - v)) : '') + '. Tieni aperta questa pagina.';
        }
      });
    }).then(function (b) { if (io === giro) mostra(b, R, op); }).catch(function (e) { if (io === giro) errore(e); }).then(function () { if (blocco && io === giro) { blocco.release().catch(function () { }); blocco = null; } });
  }
  function mostra(b, R, op) {
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b); var nome = 'Il mio ' + op.anno + ' sulla mappa.mp4', f = new File([b], nome, { type: 'video/mp4' });
    $('film').innerHTML = ''; var v = document.createElement('video'); v.src = url; v.controls = v.autoplay = v.loop = v.muted = true; v.playsInline = true; v.id = 'risultato'; $('film').appendChild(v); v.play().catch(function () { });
    $('lt').textContent = 'Il tuo video è pronto'; $('corso').hidden = true; $('fatto').hidden = $('opz').hidden = false; $('salva').href = url; $('salva').download = nome;
    $('riepilogo').textContent = (R.radi ? 'Circa ' : '') + String(Math.round(R.KM)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' km, ' + Percorso.sotto(R) + '. Dura ' + Math.round(R.NF / R.fps) + ' secondi e non ha audio.' + (op.privacy ? ' Guardalo prima di pubblicarlo: mostra i posti che frequenti.' : '');
    var c = navigator.canShare && navigator.canShare({ files: [f] }) && mobile; $('condividi').hidden = !c; $('salva').classList.toggle('b2', !!c);
    $('condividi').onclick = function () { navigator.share({ files: [f] }).then(function () { track('condiviso'); }).catch(function () { }); }; track(esempio ? 'video-esempio' : 'video');
  }
  function usa(d, es) {
    dati = d; esempio = es; var A = Leggi.anni(d); if (!A.length) throw Leggi.errore('In questo file non trovo date valide.');
    /* l'anno più recente, a meno che sia appena iniziato e quello prima sia pieno */
    var i = A.length > 1 && A[0][1] < 60 && A[1][1] > A[0][1] * 4 ? 1 : 0;
    $('anno').innerHTML = A.map(function (a, k) { return '<option' + (k === i ? ' selected' : '') + '>' + a[0] + '</option>'; }).join(''); $('cAnno').hidden = A.length < 2; $('titolo').value = 'Il mio ' + A[i][0]; crea();
  }
  $('anno').onchange = function () { $('titolo').value = 'Il mio ' + this.value; };
  function carica(F) { if (!F || !F.length) return; track('file'); $('errore').classList.remove('on'); Leggi.daFile(F).then(function (d) { usa(d, false); }).catch(errore); }
  $('input').onchange = function () { carica(Array.from(this.files)); this.value = ''; };
  ['dragenter', 'dragover'].forEach(function (e) { document.addEventListener(e, function (v) { v.preventDefault(); $('zona').classList.add('sopra'); }); });
  ['dragleave', 'drop'].forEach(function (e) { document.addEventListener(e, function (v) { v.preventDefault(); $('zona').classList.remove('sopra'); }); });
  document.addEventListener('drop', function (e) { if (e.dataTransfer) carica(e.dataTransfer.files); });
  $('demo').onclick = function () { track('demo'); usa(annoDemo(new Date().getFullYear()), true); };
  $('annulla').onclick = function () { stop = true; giro++; lavoro(false); };
  $('altro').onclick = function () { giro++; lavoro(false); $('film').innerHTML = ''; };
  $('opz').onsubmit = function (e) { e.preventDefault(); crea(); };
})();
