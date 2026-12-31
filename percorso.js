/* Dai punti grezzi a: tracciato, ritmo, tappe, camera, numeri del finale. */
(function () {
  'use strict';
  var RAD = Math.PI / 180;
  function mx(lo) { return (lo + 180) / 360; }
  function my(la) { return (1 - Math.asinh(Math.tan(la * RAD)) / Math.PI) / 2; }
  function invLat(y) { return Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) / RAD; }
  function km(a, b, c, d) {
    var s = Math.sin((c - a) * RAD / 2), t = Math.sin((d - b) * RAD / 2);
    return 12742 * Math.asin(Math.min(1, Math.sqrt(s * s + Math.cos(a * RAD) * Math.cos(c * RAD) * t * t)));
  }
  function gauss(a, s) {
    if (s < .3) return a.slice();
    var r = Math.ceil(s * 3.2), k = [], z = 0, n = a.length, o = new Float64Array(n), i, j;
    for (i = -r; i <= r; i++) { k.push(Math.exp(-i * i / (2 * s * s))); z += k[i + r]; }
    for (i = 0; i < n; i++) { var v = 0; for (j = -r; j <= r; j++) { var q = i + j; v += k[j + r] * a[q < 0 ? 0 : q >= n ? n - 1 : q]; } o[i] = v / z; }
    return o;
  }
  function interp(x, X, Y) {
    var lo = 0, hi = X.length - 1; if (x <= X[0]) return Y[0]; if (x >= X[hi]) return Y[hi];
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (X[m] <= x) lo = m; else hi = m; }
    var d = X[hi] - X[lo]; return d ? Y[lo] + (Y[hi] - Y[lo]) * (x - X[lo]) / d : Y[hi];
  }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function giorno(t) { var d = new Date(t * 1000); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }

  /* --- città --- */
  function Citta(D) {
    var N = D[0], A = D[1], O = D[2], P = D[3], g = {}, i;
    for (i = 0; i < N.length; i++) { var k = Math.round(A[i] / 200) + '_' + Math.round(O[i] / 200); (g[k] = g[k] || []).push(i); }
    this.vicina = function (la, lo, raggio) {
      var a = Math.round(la * 5), b = Math.round(lo * 5), best = null, r = Math.ceil(raggio / 14), x, y;
      for (x = -r; x <= r; x++) for (y = -r - 1; y <= r + 1; y++) (g[(a + x) + '_' + (b + y)] || []).forEach(function (i) {
        var d = km(la, lo, A[i] / 1000, O[i] / 1000); if (d > raggio) return;
        var s = d - 2.1 * Math.log10(P[i] + 1) * Math.min(1, raggio / 8);
        if (!best || s < best.s) best = { s: s, d: d, nome: N[i], la: A[i] / 1000, lo: O[i] / 1000, pop: P[i] * 100 };
      });
      return best;
    };
  }
  /* --- poligoni: paesi e regioni --- */
  function Zone(L) {
    var Z = L.map(function (z) {
      return { nome: z[0], iso: z[1], p: z[2].map(function (r) { var b = [1e9, 1e9, -1e9, -1e9]; for (var i = 0; i < r.length; i += 2) { b[0] = Math.min(b[0], r[i]); b[2] = Math.max(b[2], r[i]); b[1] = Math.min(b[1], r[i + 1]); b[3] = Math.max(b[3], r[i + 1]); } return { r: r, b: b }; }) };
    }), ult = null;
    function dentro(z, x, y) {
      return z.p.some(function (q) {
        if (x < q.b[0] || x > q.b[2] || y < q.b[1] || y > q.b[3]) return false;
        for (var r = q.r, n = r.length, c = false, i = 0, j = n - 2; i < n; j = i, i += 2) if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
        return c;
      });
    }
    this.trova = function (la, lo) {
      var x = lo * 1000, y = la * 1000; if (ult && dentro(ult, x, y)) return ult;
      for (var i = 0; i < Z.length; i++) if (dentro(Z[i], x, y)) return (ult = Z[i]); return null;
    };
  }

  /* --- pulizia --- */
  function pulisci(P) {
    for (var giro = 0; giro < 6; giro++) {
      var o = [], tolti = 0;
      for (var i = 0; i < P.length; i++) {
        var a = o[o.length - 1], b = P[i], c = P[i + 1];
        if (a && c) {
          var d1 = km(a[1], a[2], b[1], b[2]);
          if (d1 > 3) {
            var d2 = km(b[1], b[2], c[1], c[2]);
            if (d2 > 3 && km(a[1], a[2], c[1], c[2]) < .35 * (d1 + d2) && (d1 / Math.max(b[0] - a[0], 30) * 3600 > 140 || d2 / Math.max(c[0] - b[0], 30) * 3600 > 140)) { tolti++; continue; }
          }
        }
        o.push(b);
      }
      P = o; if (!tolti) break;
    }
    return P;
  }
  /* Dove si dorme: per ogni notte, la posizione alle 3. Quei punti diventano "centro del paese". */
  function privacy(P, citta) {
    var c = {}, i, g = 0;
    for (i = 1; i < P.length; i++) {
      var d = new Date(P[i - 1][0] * 1000); d.setHours(3, 0, 0, 0); var t = d / 1000; if (t < P[i - 1][0]) t += 86400;
      if (t < P[i][0] && P[i][0] - t < 5 * 86400) { var k = Math.round(P[i - 1][1] * 80) + '_' + Math.round(P[i - 1][2] * 60); (c[k] = c[k] || { n: 0, la: 0, lo: 0 }).n++; c[k].la += P[i - 1][1]; c[k].lo += P[i - 1][2]; g++; }
    }
    var Z = Object.keys(c).map(function (k) { var q = c[k], la = q.la / q.n, lo = q.lo / q.n, t = citta.vicina(la, lo, 6); return { la: la, lo: lo, A: t ? t.la : Math.round(la * 25) / 25, O: t ? t.lo : Math.round(lo * 25) / 25 }; });
    return P.map(function (p) {
      for (var i = 0; i < Z.length; i++) { var z = Z[i]; if (Math.abs(p[1] - z.la) < .016 && km(p[1], p[2], z.la, z.lo) < 1.5) return [p[0], z.A, z.O]; }
      return p;
    });
  }

  var FPS_BASE = 60;
  function prepara(dati, geo, op) {
    var P = dati.punti.filter(function (p) { return new Date(p[0] * 1000).getFullYear() === op.anno && (!op.fine || p[0] <= op.fine); });
    P.sort(function (a, b) { return a[0] - b[0]; });
    P = pulisci(P);
    if (op.privacy) P = privacy(P, geo.citta);
    var i, j, la0 = 90, la1 = -90, lo0 = 180, lo1 = -180;
    P.forEach(function (p) { la0 = Math.min(la0, p[1]); la1 = Math.max(la1, p[1]); lo0 = Math.min(lo0, p[2]); lo1 = Math.max(lo1, p[2]); });
    var ext = km(la0, lo0, la1, lo1);
    var durata = P.length ? (P[P.length - 1][0] - P[0][0]) / 86400 : 0;
    if (P.length > 1 && durata < 2) throw Leggi.errore('Questo file copre solo ' + (durata < .9 ? 'poche ore' : 'un giorno') + ' del ' + op.anno + '. Forse la cronologia di Google Maps era spenta, o i mesi passati sono in un backup: più sotto, nelle domande, c\'è come recuperarli.');
    if (P.length < 2 || ext < 2) throw Leggi.errore('Nel ' + op.anno + ' questo file ha troppo pochi spostamenti per fare un video.');
    var ord = P.map(function (p) { return p[1]; }).sort(function (a, b) { return a - b; }), KMU = 1 / (40075 * Math.cos(ord[ord.length >> 1] * RAD));

    /* chilometri: passi di almeno 2 km, così il rumore del GPS non conta */
    var passo = ext < 25 ? .4 : 2, kt = [P[0][0]], kk = [0], l = P[0];
    P.forEach(function (p) { var d = km(l[1], l[2], p[1], p[2]); if (d >= passo) { kk.push(kk[kk.length - 1] + d); kt.push(p[0]); l = p; } });
    var KM = kk[kk.length - 1];

    /* tracciato */
    var tol = clamp(ext / 700, .12, .6), K = [P[0]], g = giorno(P[0][0]);
    P.forEach(function (p) {
      var u = K[K.length - 1], q = giorno(p[0]);
      if (km(u[1], u[2], p[1], p[2]) >= tol) { K.push(p); g = q; } else if (q !== g) { K.push([p[0], u[1], u[2]]); g = q; }
    });
    var T = [], X = [], Y = [], F = [], V = [], att = {};
    function metti(t, x, y, f) { T.push(t); X.push(x); Y.push(y); F.push(f); }
    function volo(a, b, d) {
      var v = d / Math.max(b[0] - a[0], 60) * 3600;
      if (d > 250 && v > 190) return true;
      if (d > 200) for (var i = 0; i < dati.voli.length; i++) if (dati.voli[i][0] < b[0] && dati.voli[i][1] > a[0]) return true;
      return d > 1500;
    }
    function vett(la, lo) { return [Math.cos(la * RAD) * Math.cos(lo * RAD), Math.cos(la * RAD) * Math.sin(lo * RAD), Math.sin(la * RAD)]; }
    /* unisce i pezzi di uno stesso volo (alcuni telefoni registrano punti in quota) */
    for (i = 1; i < K.length - 1; i++) {
      var dA = km(K[i - 1][1], K[i - 1][2], K[i][1], K[i][2]), dB = km(K[i][1], K[i][2], K[i + 1][1], K[i + 1][2]);
      if (dA > 40 && dB > 40 && dA / Math.max(60, K[i][0] - K[i - 1][0]) * 3600 > 330 && dB / Math.max(60, K[i + 1][0] - K[i][0]) * 3600 > 330) { K.splice(i, 1); i--; }
    }
    for (i = 0; i < K.length; i++) {
      var k = K[i], a = K[i - 1];
      if (a) {
        var d = km(a[1], a[2], k[1], k[2]);
        if (d > 200 && volo(a, k, d)) {
          var xa = mx(a[2]), ya = my(a[1]), xb = mx(k[2]), yb = my(k[1]), n = d > 3000 ? 180 : 60, s0 = X.length - 1, u;
          var A = vett(a[1], a[2]), B = vett(k[1], k[2]), om = Math.acos(clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1));
          var sg = yb < ya ? 1 : -1, cx = (xa + xb) / 2 + (yb - ya) * .22 * sg, cy = (ya + yb) / 2 - (xb - xa) * .22 * sg;
          for (j = 1; j < n; j++) {
            u = j / n;
            if (d > 1500 && Math.abs(k[2] - a[2]) < 180) { var f = Math.sin((1 - u) * om) / Math.sin(om), h = Math.sin(u * om) / Math.sin(om), q = [0, 1, 2].map(function (c) { return f * A[c] + h * B[c]; }); metti(a[0] + (k[0] - a[0]) * u, mx(Math.atan2(q[1], q[0]) / RAD), my(Math.asin(clamp(q[2], -1, 1)) / RAD), 1); }
            else metti(a[0] + (k[0] - a[0]) * u, (1 - u) * (1 - u) * xa + 2 * u * (1 - u) * cx + u * u * xb, (1 - u) * (1 - u) * ya + 2 * u * (1 - u) * cy + u * u * yb, 1);
          }
          V.push([s0, X.length]);
        }
      }
      metti(k[0], mx(k[2]), my(k[1]), 0); att[giorno(k[0])] = 1;
    }
    var N = X.length, volante = new Uint8Array(N); V.forEach(function (v) { for (var i = v[0]; i < v[1]; i++) volante[i] = 1; });
    var kmP = T.map(function (t) { return interp(t, kt, kk); });

    /* durata: cresce piano con giorni e chilometri */
    var giorni = Object.keys(att).length, arco = (T[N - 1] - T[0]) / 86400;
    var TJ = op.durata || clamp(9.5 + 1.25 * Math.log2(1 + giorni / 7) + 3.1 * Math.log10(1 + KM / 100), 10, 26), T0 = .7, TF = 5.3;

    /* ritmo: le strade nuove contano, quelle ripetute scorrono */
    var w = new Float64Array(N), cella = clamp(ext / 120, 1, 11), viste = {}, tot = 0;
    for (i = 1; i < N; i++) {
      var dd = Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]) / KMU, c = [Math.round(X[i] / KMU / cella), Math.round(Y[i] / KMU / cella)], nuovo = !viste[c[0] + '_' + c[1]];
      if (nuovo) for (var e1 = -1; e1 < 2; e1++) for (var e2 = -1; e2 < 2; e2++) viste[(c[0] + e1) + '_' + (c[1] + e2)] = 1;
      w[i] = dd * (F[i] ? .33 : nuovo ? 1 : .16); tot += w[i];
    }
    V.forEach(function (v) { var s = 0, i; for (i = v[0] + 1; i <= v[1] && i < N; i++) s += w[i]; var lim = tot * .15, m = tot * (.8 / TJ), k = s > lim ? lim / s : s < m ? m / s : 1; for (i = v[0] + 1; i <= v[1] && i < N; i++) w[i] *= k; });
    tot = w.reduce(function (a, b) { return a + b; }, 0) || 1;
    var qg = tot * .16 / Math.max(giorni, 1); for (i = 1; i < N; i++) w[i] += Math.min((T[i] - T[i - 1]) / 86400, 1) * qg;

    /* tappe: soste abbastanza lunghe, col nome del paese */
    var S = [], casa = {}; i = 0;
    var B2 = P.filter(function (p) { return p; });
    while (i < B2.length) {
      j = i; while (j + 1 < B2.length && km(B2[i][1], B2[i][2], B2[j + 1][1], B2[j + 1][2]) < 2.5) j++;
      var fine = j + 1 < B2.length ? Math.min(B2[j + 1][0], B2[j][0] + 6 * 3600) : B2[j][0] + 3600, ore = (Math.max(fine, B2[j][0]) - B2[i][0]) / 3600;
      if (ore > 1.2) { var c1 = geo.citta.vicina(B2[i][1], B2[i][2], 9); if (c1) { S.push({ t: B2[i][0], ore: ore, c: c1 }); casa[c1.nome] = (casa[c1.nome] || 0) + ore; } }
      i = j + 1;
    }
    var home = Object.keys(casa).sort(function (a, b) { return casa[b] - casa[a]; })[0], hc = (S.find(function (s) { return s.c.nome === home; }) || {}).c, ultima = {}, gia = {};
    S.forEach(function (s) {
      var n = s.c.nome, da = hc ? km(hc.la, hc.lo, s.c.la, s.c.lo) : 0;
      s.v = (gia[n] ? 0 : 3) + Math.min(s.ore / 14, 1.6) + Math.log10(s.c.pop + 10) / 2.2 + Math.min(da / Math.max(60, ext * .3), 1.6) - (ultima[n] && s.t - ultima[n] < 20 * 86400 ? 4 : 0);
      gia[n] = 1; ultima[n] = s.t;
    });
    var cum = new Float64Array(N), z = 0; for (i = 0; i < N; i++) { z += w[i]; cum[i] = z; }
    S.forEach(function (s) { var lo = 0, hi = N - 1; while (lo < hi) { var m = (lo + hi) >> 1; if (T[m] < s.t) lo = m + 1; else hi = m; } var bx = mx(s.c.lo), by = my(s.c.la), b = lo, bd = 1e9; for (var q = Math.max(0, lo - 3); q <= Math.min(N - 1, lo + 14); q++) { var d = Math.hypot(X[q] - bx, Y[q] - by); if (d < bd * .97) { bd = d; b = q; } } s.i = b; s.d = bd / KMU; s.x = bx; s.y = by; });
    S = S.filter(function (s) { return s.d < 9; });
    var ev = [], minSep = z * .55 / TJ;
    S.slice().sort(function (a, b) { return b.v - a.v; }).forEach(function (s) {
      if (s.v < 1.2 || ev.length >= TJ * 1.5) return;
      if (ev.some(function (e) { return Math.abs(cum[e.i] - cum[s.i]) < minSep || (e.c.nome === s.c.nome && Math.abs(cum[e.i] - cum[s.i]) < minSep * 4); })) return;
      ev.push(s);
    });
    ev.sort(function (a, b) { return a.i - b.i; });
    ev.forEach(function (e) { w[e.i] += z * .0062; });

    /* linea del tempo */
    var fps = op.fps || FPS_BASE, NF = Math.round((T0 + TJ + TF) * fps), st = new Float64Array(N), q2 = 0, tw = 0; for (i = 0; i < N; i++) tw += w[i];
    for (i = 0; i < N; i++) { q2 += w[i]; st[i] = T0 + TJ * q2 / tw; } st[0] = T0;
    var idx = new Float64Array(NF), sch = new Float64Array(N); for (i = 0; i < N; i++) sch[i] = i;
    for (i = 0; i < NF; i++) idx[i] = interp(i / fps, st, sch);
    idx = gauss(idx, .05 * fps); for (i = 1; i < NF; i++) idx[i] = Math.max(idx[i], idx[i - 1]);
    var px = new Float64Array(NF), py = new Float64Array(NF), pt = new Float64Array(NF), pk = new Float64Array(NF);
    for (i = 0; i < NF; i++) { var i0 = Math.min(N - 2, Math.floor(idx[i])), fr = idx[i] - i0; if (i0 < 0) { i0 = 0; fr = 0; } var i1 = Math.min(N - 1, i0 + 1); px[i] = X[i0] + (X[i1] - X[i0]) * fr; py[i] = Y[i0] + (Y[i1] - Y[i0]) * fr; pt[i] = T[i0] + (T[i1] - T[i0]) * fr; pk[i] = kmP[i0] + (kmP[i1] - kmP[i0]) * fr; }
    ev.forEach(function (e) { e.t = interp(e.i, idx, Array.from({ length: NF }, function (_, i) { return i / fps; })); });

    /* camera */
    var minW = clamp(45 + 3.2 * Math.sqrt(ext), 30, 260) * KMU, bordo = minW * .47, cx = gauss(px, .75 * fps), cy = gauss(py, .75 * fps), r = Math.round(.6 * fps), W = new Float64Array(NF);
    for (i = 0; i < NF; i++) { var a0 = 9, a1 = -9, b0 = 9, b1 = -9; for (j = Math.max(0, i - r); j <= Math.min(NF - 1, i + r); j++) { a0 = Math.min(a0, px[j]); a1 = Math.max(a1, px[j]); b0 = Math.min(b0, py[j]); b1 = Math.max(b1, py[j]); } W[i] = Math.log(Math.max(minW, 1.02 * (a1 - a0) + bordo, .64 * (b1 - b0) + bordo)); }
    W = gauss(W, 1.1 * fps); var off = new Float64Array(NF);
    for (i = 0; i < NF; i++) off[i] = Math.max(W[i], Math.log(Math.max(Math.abs(px[i] - cx[i]) / .36, Math.abs(py[i] - cy[i]) / .42, 1e-9)));
    off = gauss(off, .6 * fps); for (i = 0; i < NF; i++) W[i] = Math.exp(Math.max(W[i], off[i]));
    var vx = gauss(px, fps), brg = new Float64Array(NF), pit = new Float64Array(NF).fill(38), fin = new Float64Array(NF);
    for (i = 0; i < NF; i++) brg[i] = clamp((vx[Math.min(NF - 1, i + 1)] - vx[Math.max(0, i - 1)]) / 2 * fps / (minW * 3), -1, 1) * 5;
    brg = gauss(brg, 1.6 * fps);
    function ease(u) { u = clamp(u, 0, 1); return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
    function mix(a, b, u) { return a + (b - a) * u; }
    var bx0 = 9, bx1 = -9, by0 = 9, by1 = -9; for (i = 0; i < N; i++) { bx0 = Math.min(bx0, X[i]); bx1 = Math.max(bx1, X[i]); by0 = Math.min(by0, Y[i]); by1 = Math.max(by1, Y[i]); }
    var OW = Math.max((bx1 - bx0) / .74, (by1 - by0) * 1080 / 880, minW * 1.1), OX = (bx0 + bx1) / 2, OY = (by0 + by1) / 2 - 85 / 1080 * OW;
    var IW = Math.min(.45, Math.max(1500 * KMU, OW * .8)), IX = mix(px[0], OX, Math.min(1, .3 * IW / (Math.hypot(OX - px[0], OY - py[0]) + 1e-9))), IY = mix(py[0], OY, Math.min(1, .3 * IW / (Math.hypot(OX - px[0], OY - py[0]) + 1e-9))), TE = T0 + TJ - .15;
    for (i = 0; i < NF; i++) {
      var t = i / fps, u1 = ease((t + .5) / 2.6);
      if (u1 < 1) { var w1 = Math.exp(mix(Math.log(IW), Math.log(W[i]), u1)), c0 = IW > W[i] * 1.01 ? clamp((IW - w1) / (IW - W[i]), 0, 1) : u1; cx[i] = mix(IX, cx[i], c0); cy[i] = mix(IY, cy[i], c0); W[i] = w1; pit[i] = mix(14, pit[i], u1); brg[i] = mix(-10, brg[i], u1); }
      var u2 = ease((t - TE) / 2.4);
      if (u2 > 0) { var w2 = Math.exp(mix(Math.log(W[i]), Math.log(OW), u2)), c2 = Math.abs(OW - W[i]) > W[i] * .02 ? clamp((w2 - W[i]) / (OW - W[i]), 0, 1) : u2; cx[i] = mix(cx[i], OX, c2); cy[i] = mix(cy[i], OY, c2); W[i] = w2 * (1 - .015 * clamp((t - TE - 2.4) / 3, 0, 1)); pit[i] = mix(pit[i], 0, u2); brg[i] = mix(brg[i], 0, u2); fin[i] = u2; }
    }

    /* quando la camera corre (voli lunghi) basta una mappa meno dettagliata */
    var sf = new Float64Array(NF); for (i = 1; i < NF; i++) sf[i] = -1.3 * clamp((Math.hypot(cx[i] - cx[i - 1], cy[i] - cy[i - 1]) / W[i] * fps - .7) / 1.6, 0, 1);
    sf = gauss(sf, .25 * fps);

    /* paesi e regioni toccati */
    var pa = {}, re = {}, ordine = [];
    for (i = 0; i < N; i++) if (!volante[i] && !(i && volante[i - 1] && F[i])) {
      var lat = invLat(Y[i]), lon = X[i] * 360 - 180, zz = geo.paesi.trova(lat, lon); if (!zz) continue;
      if (!pa[zz.nome]) { pa[zz.nome] = 0; ordine.push(zz.nome); } pa[zz.nome]++;
      if (zz.iso === 'IT') { var rr = geo.regioni.trova(lat, lon); if (rr) { var rn = rr.nome.split('/')[0]; re[rn] = (re[rn] || 0) + 1; } }
    }
    var regioni = Object.keys(re).filter(function (k) { return re[k] > 1 || N < 60; }), paesi = ordine.filter(function (k) { return pa[k] > 1 || N < 60 || giorni < 45; });

    /* nomi del finale: i posti più importanti, uno per zona */
    var fi = [], perNome = {}; S.forEach(function (s) { var q = perNome[s.c.nome] = perNome[s.c.nome] || { nome: s.c.nome, x: s.x, y: s.y, v: 0 }; q.v += Math.min(s.ore, 30) / 20 + (q.v ? 0 : Math.log10(s.c.pop + 10)); });
    Object.keys(perNome).map(function (k) { return perNome[k]; }).sort(function (a, b) { return b.v - a.v; }).forEach(function (q) {
      if (fi.length < 10 && !fi.some(function (f) { return Math.abs(f.x - q.x) < OW * .11 && Math.abs(f.y - q.y) < OW * .045; })) fi.push(q);
    });

    return { op: op, fps: fps, NF: NF, N: N, T0: T0, TJ: TJ, TE: TE, X: X, Y: Y, T: T, voli: V, volante: volante, idx: idx, px: px, py: py, pt: pt, pk: pk, cx: cx, cy: cy, W: W, pit: pit, brg: brg, fin: fin, sf: sf, ev: ev, finali: fi, KM: KM, KMU: KMU, paesi: paesi, regioni: regioni, radi: giorni < 45 && arco > 100, da: T[0], a: T[N - 1], giorni: giorni, ext: ext };
  }
  function sotto(R) {
    var n = R.regioni.length, altri = R.paesi.filter(function (p) { return p !== 'Italia'; }), it = R.paesi.indexOf('Italia') >= 0;
    function lista(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1]; }
    if (it && n > 1 && altri.length === 1) return n + ' regioni italiane + ' + altri[0];
    if (it && n > 1 && altri.length > 1) return n + ' regioni italiane e altri ' + altri.length + ' Paesi';
    if (it && !altri.length) return n > 1 ? n + ' regioni italiane' : n === 1 ? R.regioni[0] : 'in Italia';
    if (R.paesi.length > 4) return R.paesi.length + ' Paesi';
    return lista(R.paesi);
  }
  window.Percorso = { prepara: prepara, sotto: sotto, Citta: Citta, Zone: Zone, mx: mx, my: my };
})();
