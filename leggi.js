/* Legge i file della cronologia di Google Maps, in tutti i formati conosciuti.
   Restituisce { punti:[[t,lat,lon]], soste:[[t0,t1,lat,lon]], voli:[[t0,t1]] } con t in secondi. */
(function () {
  'use strict';
  function coord(v) {
    if (!v) return null;
    if (typeof v === 'object') {
      if (v.latLng) return coord(v.latLng);
      if (v.LatLng) return coord(v.LatLng);
      var la = v.latitudeE7 !== undefined ? v.latitudeE7 : v.latE7, lo = v.longitudeE7 !== undefined ? v.longitudeE7 : v.lngE7;
      if (la !== undefined && lo !== undefined) {
        if (la > 9e8) la -= 4294967296; if (lo > 18e8) lo -= 4294967296;
        return ok(la / 1e7, lo / 1e7);
      }
      if (v.latitude !== undefined) return ok(+v.latitude, +v.longitude);
      return null;
    }
    var m = String(v).match(/-?\d+(?:\.\d+)?/g);
    return m && m.length >= 2 ? ok(+m[0], +m[1]) : null;
  }
  function ok(a, b) { return isFinite(a) && isFinite(b) && Math.abs(a) <= 85 && Math.abs(b) <= 180 && !(a === 0 && b === 0) ? [a, b] : null; }
  function tempo(v) {
    if (v === undefined || v === null) return NaN;
    if (typeof v === 'number' || /^\d{12,}$/.test(v)) return +v / 1000;
    return Date.parse(v) / 1000;
  }
  function nuovo() { return { punti: [], extra: [], soste: [], voli: [] }; }

  function segmenti(S, o) {
    S.forEach(function (s) {
      var t0 = tempo(s.startTime), t1 = tempo(s.endTime);
      (Array.isArray(s.timelinePath) ? s.timelinePath : []).forEach(function (p) {
        var c = coord(p.point), t = p.time !== undefined ? tempo(p.time) : t0 + 60 * parseFloat(p.durationMinutesOffsetFromStartTime);
        if (c && t) o.punti.push([t, c[0], c[1]]);
      });
      if (s.visit && s.visit.topCandidate) {
        var v = coord(s.visit.topCandidate.placeLocation);
        if (v && t0 && t1) sosta(o, t0, t1, v);
      }
      if (s.activity) {
        var a = coord(s.activity.start), b = coord(s.activity.end), tipo = String((s.activity.topCandidate || {}).type || '');
        if (a && t0) o.extra.push([t0, a[0], a[1]]);
        if (b && t1) o.extra.push([t1, b[0], b[1]]);
        if (/fly/i.test(tipo)) o.voli.push([t0, t1]);
      }
    });
  }
  function sosta(o, t0, t1, v) {
    o.soste.push([t0, t1, v[0], v[1]]);
    o.extra.push([t0, v[0], v[1]]); if (t1 > t0) o.extra.push([t1, v[0], v[1]]);
  }
  /* Vecchio Google Takeout, "Semantic Location History" */
  function vecchio(T, o) {
    T.forEach(function (x) {
      var p = x.placeVisit, a = x.activitySegment, d = (p || a || {}).duration || {};
      var t0 = tempo(d.startTimestamp || d.startTimestampMs), t1 = tempo(d.endTimestamp || d.endTimestampMs), c;
      if (p && (c = coord(p.location)) && t0 && t1) sosta(o, t0, t1, c);
      if (a) {
        var A = coord(a.startLocation), B = coord(a.endLocation), W = (a.waypointPath && a.waypointPath.waypoints) || [];
        if (A && t0) o.punti.push([t0, A[0], A[1]]);
        W.forEach(function (w, i) { var c = coord(w); if (c) o.punti.push([t0 + (t1 - t0) * (i + 1) / (W.length + 1), c[0], c[1]]); });
        ((a.simplifiedRawPath && a.simplifiedRawPath.points) || []).forEach(function (w) { var c = coord(w), t = tempo(w.timestamp || w.timestampMs); if (c && t) o.punti.push([t, c[0], c[1]]); });
        if (B && t1) o.punti.push([t1, B[0], B[1]]);
        if (/fly/i.test(a.activityType || '')) o.voli.push([t0, t1]);
      }
    });
  }
  function leggi(j) {
    var o = nuovo();
    if (Array.isArray(j)) segmenti(j, o);
    else if (j && Array.isArray(j.semanticSegments)) segmenti(j.semanticSegments, o);
    else if (j && Array.isArray(j.timelineObjects)) vecchio(j.timelineObjects, o);
    else if (j && Array.isArray(j.locations)) j.locations.forEach(function (l) {
      var c = coord(l), t = tempo(l.timestamp || l.timestampMs);
      if (c && t && !(l.accuracy > 400)) o.punti.push([t, c[0], c[1]]);
    });
    /* soste e inizio/fine viaggio servono solo dove il tracciato GPS manca: altrimenti gonfiano i km */
    o.punti.sort(function (a, b) { return a[0] - b[0]; });
    var B = o.punti.slice(), i = 0; o.extra.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (e) {
      while (i < B.length && B[i][0] < e[0]) i++;
      if ((i < B.length && B[i][0] - e[0] < 5400) || (i && e[0] - B[i - 1][0] < 5400)) return; o.punti.push(e);
    }); o.extra = [];
    o.punti = o.punti.filter(function (p) { return isFinite(p[0]) && p[0] > 1e9; });
    return o;
  }
  function errore(m) { var e = new Error(m); e.chiaro = true; return e; }
  function daFile(files) {
    return Promise.all([].map.call(files, function (f) {
      if (/\.zip$/i.test(f.name)) throw errore('Questo è uno .zip: aprilo e carica il file .json che trovi dentro.');
      return f.text().then(function (t) {
        var j; try { j = JSON.parse(t); } catch (e) { throw errore('Questo file non è la cronologia di Google Maps. Serve il file .json che esporti dal telefono.'); }
        return leggi(j);
      });
    })).then(function (L) {
      var o = nuovo();
      L.forEach(function (x) { ['punti', 'soste', 'voli'].forEach(function (k) { x[k].forEach(function (v) { o[k].push(v); }); }); });
      if (o.punti.length < 2) throw errore('In questo file non ci sono spostamenti. Prima di esportarlo controlla che in Google Maps si vedano i mesi passati.');
      return o;
    });
  }
  function anni(o) {
    var c = {}; o.punti.forEach(function (p) { var y = new Date(p[0] * 1000).getFullYear(); c[y] = (c[y] || 0) + 1; });
    return Object.keys(c).map(function (y) { return [+y, c[y]]; }).filter(function (x) { return x[1] >= 2; }).sort(function (a, b) { return b[0] - a[0]; });
  }
  window.Leggi = { daFile: daFile, leggi: leggi, anni: anni, errore: errore };
})();
