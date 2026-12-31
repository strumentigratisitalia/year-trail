/* Un anno inventato, per provare il sito senza caricare nulla. */
(function () {
  'use strict';
  var L = { bo: [44.494, 11.343], fi: [43.77, 11.255], ro: [41.9, 12.49], na: [40.85, 14.27], sa: [40.63, 14.6], ba: [41.12, 16.87], le: [40.35, 18.17], ot: [40.146, 18.49], mi: [45.465, 9.19], tn: [46.07, 11.12], bz: [46.5, 11.35], co: [46.54, 12.135], ve: [45.44, 12.33], vr: [45.44, 10.99], to: [45.07, 7.68], ao: [45.74, 7.32], ge: [44.41, 8.93], sp: [44.1, 9.82], pi: [43.72, 10.4], ri: [44.06, 12.57], an: [43.62, 13.51], pe: [42.46, 14.21], pg: [43.11, 12.39], ch: [45.92, 6.87], ly: [45.75, 4.84], pa: [48.857, 2.352], av: [43.95, 4.81], ni: [43.7, 7.26], pl: [38.12, 13.36], ct: [37.5, 15.09], tr: [38.02, 12.51], li: [38.72, -9.14], op: [41.15, -8.61], is: [41.01, 28.97] };
  var V = [[1, 5, 'bo fi bo'], [1, 17, 'bo vr tn bz co'], [1, 21, 'co ve bo'], [2, 6, 'bo mi bo'], [2, 21, 'bo ri an bo'], [3, 7, 'bo pi sp ge'], [3, 10, 'ge mi bo'], [3, 28, 'bo fi pg ro'], [4, 2, 'ro na sa'], [4, 6, 'sa na ro fi bo'], [4, 18, 'bo ve bo'], [5, 1, 'bo mi to ao ch'], [5, 4, 'ch ly'], [5, 7, 'ly pa'], [5, 13, 'pa ly av ni'], [5, 17, 'ni ge sp bo'], [6, 6, 'bo ri bo'], [6, 20, 'bo*li'], [6, 25, 'li op'], [6, 29, 'op*bo'], [7, 11, 'bo tn bz bo'], [8, 1, 'bo ri an pe ba'], [8, 5, 'ba le ot'], [8, 12, 'ot le ba na'], [8, 16, 'na*pl'], [8, 18, 'pl tr'], [8, 22, 'tr pl ct'], [8, 27, 'ct*bo'], [9, 12, 'bo vr mi bo'], [9, 26, 'bo pg bo'], [10, 9, 'bo*is'], [10, 14, 'is*bo'], [10, 31, 'bo fi pi bo'], [11, 21, 'bo to ao'], [11, 23, 'ao mi bo'], [12, 5, 'bo bz co'], [12, 8, 'co ve bo'], [12, 23, 'bo an pe ba le']];
  window.annoDemo = function (anno) {
    var s = 7, P = [], voli = []; function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647 - .5; }
    P.push([new Date(anno, 0, 2, 9).getTime() / 1000, 44.494, 11.343]);
    function vita(fino) { /* giorni normali: casa, lavoro, due passi */
      var u = P[P.length - 1], g = new Date(u[0] * 1000); g.setHours(8, 0, 0, 0);
      for (var t = g / 1000 + 86400; t < fino - 40000; t += 86400) { P.push([t + 1800, u[1] + rnd() * .09, u[2] + rnd() * .12], [t + 36000, u[1], u[2]]); }
    }
    V.forEach(function (v) {
      var t = new Date(anno, v[0] - 1, v[1], 8, 30).getTime() / 1000; vita(t); var m = v[2].match(/[a-z]{2}|\*/g), a = L[m[0]], fly = false;
      P.push([t, a[0], a[1]]);
      m.slice(1).forEach(function (c) {
        if (c === '*') { fly = true; return; } var b = L[c], d = Math.hypot((b[0] - a[0]) * 111, (b[1] - a[1]) * 80), i;
        if (fly) { voli.push([t, t + d / 720 * 3600 + 1500]); t += d / 720 * 3600 + 1500; P.push([t, b[0], b[1]]); fly = false; }
        else { var n = Math.max(3, Math.round(d / 7)), o1 = 0, o2 = 0, h = rnd() * .22; for (i = 1; i <= n; i++) { var u = i / n, k = Math.sin(Math.PI * u); o1 = o1 * .82 + rnd() * .05; o2 = o2 * .82 + rnd() * .05; t += d / n / 78 * 3600; P.push([t, a[0] + (b[0] - a[0]) * u + (o1 + h * (b[1] - a[1])) * k, a[1] + (b[1] - a[1]) * u + (o2 - h * (b[0] - a[0])) * k]); } }
        t += 9000; P.push([t, b[0], b[1]]); a = b;
      });
    });
    return { punti: P, soste: [], voli: voli };
  };
})();
