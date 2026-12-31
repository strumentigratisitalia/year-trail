/* Disegna ogni fotogramma (mappa + linea + testi) e lo codifica in MP4, tutto nel browser. */
(function () {
  'use strict';
  var W = 1080, H = 1920, MESI = 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' ');
  var PAL = [[120, 170, 255], [96, 190, 255], [70, 214, 220], [90, 222, 150], [165, 226, 96], [238, 222, 80], [255, 196, 66], [255, 158, 62], [255, 120, 76], [250, 92, 110], [222, 90, 160], [168, 104, 222]];
  function rgb(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
  function delMese(t) { var d = new Date(t * 1000), m = d.getMonth() + d.getDate() / 31 - .5, a = Math.floor(m), f = m - a, A = PAL[Math.max(0, a)], B = PAL[Math.min(11, a + 1)]; return A.map(function (v, i) { return v + (B[i] - v) * f; }); }
  function cl(v) { return Math.min(1, Math.max(0, v)); }
  function out(v) { return 1 - Math.pow(1 - cl(v), 4); }
  function num(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  var LINEE = {
    blu: { acc: [112, 174, 255], vecchia: [78, 152, 255], nuova: [26, 104, 255], volo: [150, 196, 255], punto: [22, 92, 244], sp: 3.4 },
    mesi: { acc: null, volo: [215, 222, 232], sp: 3.4, mesi: true },
    bianco: { acc: [255, 255, 255], vecchia: [235, 238, 242], nuova: [255, 255, 255], volo: [255, 255, 255], sp: 2.4 }
  };

  function Pittore(R, mappa) {
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d', { alpha: false }), L = LINEE[R.op.linea] || LINEE.blu, n = R.N;
    var SX = new Float32Array(n + 1), SY = new Float32Array(n + 1);
    var d0 = new Date(R.da * 1000), d1 = new Date(R.a * 1000), mm0 = d0.getMonth(), mm1 = d1.getMonth(), corto = mm1 - mm0 < 4, titolo = R.op.titolo || 'Il mio ' + R.op.anno, sotto = Percorso.sotto(R);
    var tappeCol = []; if (L.mesi) { for (var i = 0; i < n; i += 40) tappeCol.push(delMese(R.T[i])); }
    function font(s, p) { x.font = p + ' ' + s + 'px Figtree, sans-serif'; }
    function ombra(on) { x.shadowColor = on ? 'rgba(4,10,22,.8)' : 'transparent'; x.shadowBlur = on ? 16 : 0; x.shadowOffsetY = on ? 2 : 0; }
    function testo(s, X, Y, dim, peso, c, a, al, base, maxW) { if (a <= .01) return; font(dim, peso); if (maxW) { var w = x.measureText(s).width; if (w > maxW) font(Math.floor(dim * maxW / w), peso); } x.textAlign = al || 'left'; x.textBaseline = base || 'alphabetic'; x.fillStyle = rgb(c, a); x.fillText(s, X, Y); }
    /* traccia da a a b (indici), saltando i passi sotto il pixel e i voli */
    function traccia(a, b, voli) {
      var px = 1e9, py = 1e9, su = false; x.beginPath();
      for (var i = a; i <= b; i++) {
        var X = SX[i], Y = SY[i];
        if (i > a && !!R.volante[Math.min(i - 1, n - 1)] !== !!voli) { su = false; continue; }
        if (!su) { if (i === a && i < b && !!R.volante[i] !== !!voli) continue; if (i > a) { x.moveTo(SX[i - 1], SY[i - 1]); x.lineTo(X, Y); } else x.moveTo(X, Y); su = true; px = X; py = Y; continue; }
        var dx = X - px, dy = Y - py; if (dx * dx + dy * dy < 1.2 && i < b) continue;
        x.lineTo(X, Y); px = X; py = Y;
      }
    }
    function visibile(a, b) { for (var i = a; i <= b; i++) if (SX[i] > -300 && SX[i] < W + 300 && SY[i] > -300 && SY[i] < H + 300) return true; return false; }

    this.tela = cv;
    this.disegna = function (i) {
      var t = i / R.fps, f = R.fin[i], M = mappa.matrice(R.cx[i], R.cy[i], R.W[i], R.pit[i], R.brg[i], f);
      return mappa.disegna(M, R.W[i], f, R.sf[i]).then(function (g) {
        ombra(false); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.drawImage(g, 0, 0); x.lineJoin = x.lineCap = 'round';
        var j = Math.min(n - 1, Math.floor(R.idx[i])), k, w;
        for (k = 0; k <= j; k++) { w = M[6] * R.X[k] + M[7] * R.Y[k] + M[8]; SX[k] = (M[0] * R.X[k] + M[1] * R.Y[k] + M[2]) / w; SY[k] = (M[3] * R.X[k] + M[4] * R.Y[k] + M[5]) / w; }
        w = M[6] * R.px[i] + M[7] * R.py[i] + M[8]; var hx = SX[j + 1] = (M[0] * R.px[i] + M[1] * R.py[i] + M[2]) / w, hy = SY[j + 1] = (M[3] * R.px[i] + M[4] * R.py[i] + M[5]) / w, u = j + 1;
        /* ombra e linea percorsa */
        traccia(0, u, false); x.strokeStyle = 'rgba(4,12,28,.13)'; x.lineWidth = L.sp + 9; x.stroke(); x.lineWidth = L.sp + 4; x.strokeStyle = 'rgba(4,12,28,.24)'; x.stroke();
        if (L.mesi) {
          for (k = 0; k < u; k += 40) { var e = Math.min(k + 40, u); if (!visibile(k, e)) continue; var c = tappeCol[k / 40 | 0]; traccia(k, e, false); x.strokeStyle = rgb(c, .16); x.lineWidth = L.sp + 9; x.stroke(); x.strokeStyle = rgb(c, .95); x.lineWidth = L.sp; x.stroke(); }
        } else { traccia(0, u, false); x.strokeStyle = rgb(L.vecchia, R.op.linea === 'bianco' ? .62 + .3 * f : .93); x.lineWidth = L.sp; x.stroke(); }
        if (R.voli.length) { x.setLineDash([11, 13]); R.voli.forEach(function (v) { if (v[0] >= u) return; traccia(v[0], Math.min(v[1], u), true); x.strokeStyle = rgb(L.volo, .85); x.lineWidth = 3.4; x.stroke(); }); x.setLineDash([]); }
        /* scia recente */
        var ac = L.acc || delMese(R.pt[i]), nv = L.nuova || ac.map(function (v) { return v * .45 + 255 * .55; }), viva = 1 - f;
        if (viva > .03) {
          [[1.1, 4.5, .35], [.8, 5.6, .5], [.5, 6.6, .7], [.25, 7.6, 1]].forEach(function (z) {
            var a = Math.min(u - 1, Math.ceil(R.idx[Math.max(0, i - Math.round(z[0] * R.fps))])), lw = R.op.linea === 'bianco' ? z[1] * .62 : z[1];
            if (a < 0) a = 0; x.beginPath(); for (var q = a; q <= u; q++) x[q === a ? 'moveTo' : 'lineTo'](SX[q], SY[q]);
            if (L.mesi && z[0] < .6) { x.strokeStyle = rgb(ac, .20 * viva); x.lineWidth = lw + 16; x.stroke(); }
            x.strokeStyle = rgb(nv, z[2] * viva); x.lineWidth = lw; x.stroke();
          });
        }
        /* la fascia dei mesi resta leggibile */
        if (f < .98) { var gr = x.createLinearGradient(0, 1430, 0, 1640); gr.addColorStop(0, 'rgba(6,12,24,0)'); gr.addColorStop(1, 'rgba(6,12,24,' + .5 * (1 - f) + ')'); x.fillStyle = gr; x.fillRect(0, 1430, W, H - 1430); }
        /* puntino */
        var vis = viva * cl((t - .2) / .4);
        if (vis > .01) {
          var ph = (t * .8) % 1, col = L.punto || ac; function cer(r, st) { x.beginPath(); x.arc(hx, hy, r, 0, 7); x.fillStyle = st; x.fill(); }
          if (R.op.linea === 'bianco') { x.beginPath(); x.arc(hx, hy, 18 + 38 * ph, 0, 7); x.strokeStyle = 'rgba(255,255,255,' + .7 * (1 - ph) * vis + ')'; x.lineWidth = 2; x.stroke(); cer(14, rgb([255, 255, 255], vis)); }
          else if (L.mesi) { [46, 34, 24].forEach(function (r) { cer(r, rgb(ac, .22 * vis)); }); cer(14, rgb([255, 255, 255], vis)); }
          else { cer(26 + 44 * ph, rgb(col, .34 * (1 - ph) * vis)); cer(24, 'rgba(4,12,28,' + .3 * vis + ')'); cer(21, rgb([255, 255, 255], vis)); cer(14, rgb(col, vis)); }
        }
        ombra(true);
        /* nomi delle tappe */
        var occ = [[50, 180, 800, 440]], B = [255, 255, 255];
        if (f < .35 && t > 1.2) R.ev.filter(function (e) { return e.t - .1 <= t && t < e.t + 1.7; }).reverse().forEach(function (e) {
          var w = M[6] * e.x + M[7] * e.y + M[8], X = (M[0] * e.x + M[1] * e.y + M[2]) / w, Y = (M[3] * e.x + M[4] * e.y + M[5]) / w, a = out((t - e.t + .1) / .35) * cl((e.t + 1.7 - t) / .5) * (1 - f / .35);
          if (X < 60 || X > W - 60 || Y < 200 || Y > 1500) return; font(40, 650); var tw = x.measureText(e.c.nome).width, ds = X + 24 + tw < W - 50, x0 = ds ? X + 24 : X - 24 - tw, b = [x0, Y - 60, x0 + tw, Y - 8];
          if (x0 < 40 || occ.some(function (z) { return b[0] < z[2] + 8 && b[2] > z[0] - 8 && b[1] < z[3] + 14 && b[3] > z[1] - 14; })) return; occ.push(b);
          x.beginPath(); x.arc(X, Y, 6, 0, 7); x.fillStyle = rgb(B, a); x.fill(); testo(e.c.nome, x0, Y - 34, 40, 650, B, a, 'left', 'middle');
        });
        /* data, km, barra */
        var a = out((t - .9) / .6) * (1 - Math.min(1, f * 3.5));
        if (a > .01) {
          var d = new Date(R.pt[i] * 1000), m = d.getMonth(), X0 = 68;
          if (!R.radi) { font(104, 750); var dw = x.measureText('00').width; testo(('0' + d.getDate()).slice(-2), 68 + dw / 2, 290, 104, 750, B, a, 'center'); X0 += dw + 24; }
          testo(MESI[m], X0, 290, 104, 750, ac, a); testo(num(R.radi ? Math.round(R.pk[i] / 10) * 10 : R.pk[i]) + ' km', 72, 362, 50, 500, B, a * .85);
          var A = 72, Z = W - 72, yy = 1600, M0 = corto ? mm0 : 0, M1 = corto ? mm1 : 11, nM = M1 - M0 + 1, pos = function (t) { var d = new Date(t * 1000); return A + (Z - A) * cl((d.getMonth() - M0 + (d.getDate() - 1 + d.getHours() / 24) / 31) / nM); };
          x.fillStyle = rgb(B, a * .22); x.fillRect(A, yy, Z - A, 5); var p0 = pos(R.da), p1 = Math.max(p0 + 5, pos(R.pt[i]));
          if (L.mesi) { for (var q = p0; q < p1; q += 8) { x.fillStyle = rgb(delMese(new Date(R.op.anno, M0, 1).getTime() / 1000 + (q - A) / (Z - A) * nM * 30.44 * 86400), a); x.fillRect(q, yy, Math.min(8.5, p1 - q), 5); } } else { x.fillStyle = rgb(ac, a); x.fillRect(p0, yy, p1 - p0, 5); }
          for (q = 0; q < nM; q++) testo(nM > 5 ? MESI[M0 + q][0].toUpperCase() : MESI[M0 + q], A + (Z - A) * (q + .5) / nM, yy - 20, 29, q + M0 === m ? 700 : 500, B, q + M0 === m ? a : a * .5, 'center');
        }
        /* titolo iniziale */
        var ia = t > .85 ? 1 - out((t - .85) / .4) : 1;
        if (ia > .01) {
          var mt = titolo.match(/^(.*\S)\s+(\d{4})$/), tc = L.acc || [240, 244, 250], dy = -30 * (1 - ia);
          if (mt) { testo(mt[1], W / 2, 880 + dy, 120, 600, B, ia, 'center', '', W - 120); testo(mt[2], W / 2, 1130 + dy, 300, 800, tc, ia, 'center'); } else testo(titolo, W / 2, 1000 + dy, 170, 800, tc, ia, 'center', '', W - 100);
        }
        /* finale */
        if (f > .5) {
          var tt = t - (R.TE + 1.5), pos2 = [[60, 180, W - 60, 545]];
          R.finali.forEach(function (e, q) {
            var w = M[6] * e.x + M[7] * e.y + M[8], X = (M[0] * e.x + M[1] * e.y + M[2]) / w, Y = (M[3] * e.x + M[4] * e.y + M[5]) / w, a = out((tt - .3 - q * .06) / .5); font(32, 600); var tw = x.measureText(e.nome).width, scelta = null;
            [[1, 0], [-1, 0], [1, -26], [-1, -26], [1, 28], [-1, 28]].some(function (s) { var x0 = s[0] > 0 ? X + 18 : X - 18 - tw, b = [x0, Y + s[1] - 18, x0 + tw, Y + s[1] + 18]; if (x0 < 24 || x0 + tw > W - 24 || pos2.some(function (z) { return b[0] < z[2] + 6 && b[2] > z[0] - 6 && b[1] < z[3] && b[3] > z[1]; })) return false; scelta = [x0, Y + s[1], b]; return true; });
            if (!scelta) return; pos2.push(scelta[2], [X - 9, Y - 9, X + 9, Y + 9]); if (a <= 0) return;
            x.beginPath(); x.arc(X, Y, 6, 0, 7); x.fillStyle = rgb(B, a); x.fill(); testo(e.nome, scelta[0], scelta[1], 32, 600, B, a, 'left', 'middle');
          });
          a = out(tt / .6);
          if (a > 0) {
            var fc = L.acc || B, KT = R.radi ? 'circa ' + num(Math.round(R.KM * out(tt / 1.4) / 100) * 100) : num(R.KM * out(tt / 1.4));
            testo(titolo, W / 2, 300, 50, 550, B, a * .88, 'center', '', W - 120); testo(KT + ' km', W / 2, 450, R.radi ? 124 : 150, 800, fc, a, 'center', '', W - 80); testo(sotto, W / 2, 522, 42, 500, B, out((tt - .4) / .6) * .88, 'center', '', W - 100);
          }
          testo('Mappa: Sentinel-2 cloudless di EOX (dati Copernicus 2016 e 2017)', W / 2, 1622, 20, 500, B, out((tt - 1) / .5) * .6, 'center');
          testo(R.op.firma || '', W / 2, 1586, 27, 600, B, out((tt - 1) / .5) * .8, 'center');
        }
        ombra(false); return cv;
      });
    };
  }

  function configura(fps) {
    if (!window.VideoEncoder || !window.VideoFrame) return Promise.resolve(null);
    var prove = [['avc1.64002a', 13e6], ['avc1.640033', 13e6], ['avc1.4d002a', 13e6], ['avc1.42002a', 13e6], ['avc1.640028', 9e6], ['avc1.42e01f', 7e6]], i = 0;
    function uno() {
      if (i >= prove.length) return Promise.resolve(null);
      var p = prove[i++], c = { codec: p[0], width: W, height: H, bitrate: fps > 40 ? p[1] : p[1] * .72, framerate: fps, avc: { format: 'avc' }, latencyMode: 'quality' };
      return VideoEncoder.isConfigSupported(c).then(function (r) { return r.supported ? c : uno(); }, uno);
    }
    return uno();
  }
  var canale = window.MessageChannel ? new MessageChannel() : null, coda = []; if (canale) canale.port1.onmessage = function () { var f = coda.shift(); if (f) f(); };
  function respira() { return new Promise(function (r) { if (canale) { coda.push(r); canale.port2.postMessage(0); } else setTimeout(r, 0); }); }

  /* passo(fase, 0..1), ferma() -> true per annullare, schermo(tela) per l'anteprima */
  function crea(R, geo, op) {
    var mappa = new Mappa(W, H, geo.base, geo.confini), pit, conf, enc, mux, err = null;
    return configura(R.fps).then(function (c) {
      if (!c) throw Leggi.errore('Questo browser non sa creare video MP4. Aprilo con Chrome, Edge o Safari aggiornati.');
      conf = c; return mappa.scarica(mappa.elenco(R), function (v) { op.passo('mappa', v); }, op.ferma);
    }).then(function () {
      pit = new Pittore(R, mappa); if (op.schermo) op.schermo(pit.tela);
      mux = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: W, height: H, frameRate: R.fps }, fastStart: 'in-memory' });
      enc = new VideoEncoder({ output: function (k, m) { mux.addVideoChunk(k, m); }, error: function (e) { err = e; } }); enc.configure(conf);
      var i = 0;
      function giro() {
        if (op.ferma()) throw Leggi.errore('Annullato.'); if (err) throw err; if (i >= R.NF) return null;
        return pit.disegna(i).then(function (cv) {
          var v = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / R.fps), duration: Math.round(1e6 / R.fps) }); enc.encode(v, { keyFrame: i % (R.fps * 2) === 0 }); v.close(); i++; op.passo('video', i / R.NF);
          function attesa() { return enc.encodeQueueSize > 6 && !err ? new Promise(function (r) { setTimeout(r, 4); }).then(attesa) : null; }
          return Promise.resolve(attesa()).then(respira).then(giro);
        });
      }
      return giro();
    }).then(function () { return enc.flush(); }).then(function () { enc.close(); mux.finalize(); mappa.libera(); if (err) throw err; return new Blob([mux.target.buffer], { type: 'video/mp4' }); })
      .catch(function (e) { try { if (enc && enc.state !== 'closed') enc.close(); } catch (_) { } mappa.libera(); throw e; });
  }
  window.Video = { crea: crea, configura: configura, Pittore: Pittore, W: W, H: H };
})();
