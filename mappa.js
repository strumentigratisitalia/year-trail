/* Mappa satellitare in prospettiva: tasselli Sentinel-2 disegnati con WebGL. */
(function () {
  'use strict';
  var URL_T = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/';
  function gunzip(u) {
    return fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); });
  }
  function json(u) { return gunzip(u).then(function (b) { return JSON.parse(new TextDecoder().decode(b)); }); }

  function anelli(b, off) { // -> Path2D su griglia 0..16384
    var v = new DataView(b), n = v.getUint32(off, true), p = new Path2D(), o = off + 4;
    while (n--) {
      var k = v.getUint16(o, true), x = v.getInt32(o + 2, true), y = v.getInt32(o + 6, true); o += 10; p.moveTo(x, y);
      for (var i = 1; i < k; i++) { x += v.getInt16(o, true); y += v.getInt16(o + 2, true); o += 4; p.lineTo(x, y); }
      p.closePath();
    }
    return p;
  }
  function Terre(base) {
    var mondo = null, celle = {}, blocchi = {};
    this.per = function (z, x, y) { // {path, x0, y0, lato} in unità mondo
      if (z < 6) return (mondo = mondo || gunzip(base + 'terre-mondo.bin').then(function (b) { return { p: anelli(b, 0), x: 0, y: 0, s: 1 }; }));
      var cx = x >> (z - 5), cy = y >> (z - 5), k = (cx >> 2) + '-' + (cy >> 2), c = cx + '_' + cy;
      blocchi[k] = blocchi[k] || gunzip(base + 'terre-' + k + '.bin').then(function (b) {
        var v = new DataView(b), n = v.getUint32(0, true), h = 4 + n * 6, o = {}; for (var i = 0; i < n; i++) { o[v.getUint8(4 + i * 6) + '_' + v.getUint8(5 + i * 6)] = h; h += v.getUint32(6 + i * 6, true); }
        return { b: b, o: o };
      }).catch(function () { return { o: {} }; });
      return blocchi[k].then(function (B) { if (celle[c]) return celle[c]; return (celle[c] = { p: B.o[c] === undefined ? null : anelli(B.b, B.o[c]), x: cx / 32, y: cy / 32, s: 1 / 32 }); });
    };
  }

  var VS = 'attribute vec2 a;uniform mat3 m;varying vec2 v;void main(){v=a;vec3 q=m*vec3(a,1.);gl_Position=vec4(q.x,q.y,0.,q.z);}';
  var FT = 'precision mediump float;varying vec2 v;uniform sampler2D t;uniform float o;void main(){vec4 c=texture2D(t,v);gl_FragColor=vec4(c.rgb,c.a)*o;}';
  var VQ = 'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a*2.-1.,0.,1.);}';
  var FB = 'precision mediump float;varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){float s=0.,w=0.;for(int i=-6;i<=6;i++){float f=float(i);float k=exp(-f*f/14.);s+=texture2D(t,v+d*f).a*k;w+=k;}gl_FragColor=vec4(0.,0.,0.,s/w);}';
  var FC = 'precision highp float;varying vec2 v;uniform sampler2D t;uniform sampler2D g;uniform float f;' +
    'void main(){vec4 k=texture2D(t,v);vec3 c=k.a>.004?k.rgb/k.a:vec3(0.);c=pow(clamp(c,0.,1.),vec3(.92))*1.08;float l=(c.r+c.g+c.b)/3.;c=l+(c-l)*1.12;' +
    'if(l>.40)c*=(.40+(l-.40)*.22)/l;l=dot(c,vec3(.3,.5,.2));c=mix(c,vec3(l),.24)*vec3(.93,.95,.97)+vec3(.012,.022,.036);' +
    'float b=texture2D(g,v).a;vec3 sea=mix(vec3(.045,.092,.178),vec3(.10,.27,.43),min(b*1.35,1.)*.8);c=mix(sea,c,k.a);' +
    'float y=1.-v.y;float s=1.-.58*pow(clamp(1.-y/.29,0.,1.),1.3)-(.55-.17*f)*clamp((y-.73+.06*f)/.22,0.,1.);gl_FragColor=vec4(c*s,1.);}';

  function Mappa(W, H, base, confini) {
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var gl = cv.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: true });
    if (!gl) throw Leggi.errore('Questo browser non riesce a disegnare la mappa (WebGL spento). Prova con Chrome aggiornato.');
    var an = gl.getExtension('EXT_texture_filter_anisotropic'), terre = new Terre(base), blob = {}, tex = new Map(), LIM = 420, usati = 0;
    function prog(v, f) { var p = gl.createProgram();[[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (s) { var h = gl.createShader(s[0]); gl.shaderSource(h, s[1]); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return p; }
    var pT = prog(VS, FT), pB = prog(VQ, FB), pC = prog(VQ, FC), u = function (p, n) { return gl.getUniformLocation(p, n); };
    var uT = { m: u(pT, 'm'), o: u(pT, 'o'), t: u(pT, 't') }, uB = { t: u(pB, 't'), d: u(pB, 'd') }, uC = { t: u(pC, 't'), g: u(pC, 'g'), f: u(pC, 'f') };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    function fbo(w, h) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); par(gl.LINEAR); var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t: t, f: f, w: w, h: h }; }
    function par(min) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
    var A = fbo(W, H), s1 = fbo(W >> 1, H >> 1), B1 = fbo(W >> 3, H >> 3), B2 = fbo(W >> 3, H >> 3);
    var tc = document.createElement('canvas'); tc.width = tc.height = 256; var c2 = tc.getContext('2d');

    /* linee di confine divise per zona, per disegnarle solo dove servono */
    var CF = confini.map(function (l) { var p = new Float32Array(l.length), b = [9, 9, -9, -9]; for (var i = 0; i < l.length; i += 2) { p[i] = Percorso.mx(l[i] / 1000); p[i + 1] = Percorso.my(l[i + 1] / 1000); b[0] = Math.min(b[0], p[i]); b[2] = Math.max(b[2], p[i]); b[1] = Math.min(b[1], p[i + 1]); b[3] = Math.max(b[3], p[i + 1]); } return { p: p, b: b }; });

    /* camera -> matrice mondo→pixel */
    var FOC = 2.1 * H / 2;
    function matrice(cx, cy, w, pit, brg, fin) {
      var p = pit * Math.PI / 180, b = brg * Math.PI / 180, k = W / w, cb = Math.cos(b), sb = Math.sin(b), cp = Math.cos(p), sp = Math.sin(p), yc = H * (1010 + (960 - 1010) * fin) / 1920;
      var a = k * cb, c = -k * sb, d = k * sb, e = k * cb, tx = -(a * cx + c * cy), ty = -(d * cx + e * cy); // terreno
      var X = [FOC * a, FOC * c, FOC * tx], Y = [FOC * cp * d, FOC * cp * e, FOC * cp * ty], Z = [-sp * d, -sp * e, -sp * ty + FOC];
      return [X[0] + W / 2 * Z[0], X[1] + W / 2 * Z[1], X[2] + W / 2 * Z[2], Y[0] + yc * Z[0], Y[1] + yc * Z[1], Y[2] + yc * Z[2], Z[0], Z[1], Z[2]];
    }
    function inversa(m) { var a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5], g = m[6], h = m[7], i = m[8], A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = 1 / (a * A + b * B + c * C); return [A * D, (c * h - b * i) * D, (b * f - c * e) * D, B * D, (a * i - c * g) * D, (c * d - a * f) * D, C * D, (b * g - a * h) * D, (a * e - b * d) * D]; }
    function visibili(M, z) {
      var I = inversa(M), x0 = 9, x1 = -9, y0 = 9, y1 = -9;[[0, 0], [W, 0], [0, H], [W, H]].forEach(function (q) { var w = I[6] * q[0] + I[7] * q[1] + I[8], x = (I[0] * q[0] + I[1] * q[1] + I[2]) / w, y = (I[3] * q[0] + I[4] * q[1] + I[5]) / w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
      var n = Math.pow(2, z), o = [];
      for (var y = Math.max(0, Math.floor(y0 * n)); y <= Math.min(n - 1, Math.floor(y1 * n)); y++) for (var x = Math.max(0, Math.floor(x0 * n)); x <= Math.min(n - 1, Math.floor(x1 * n)); x++) {
        var L = 1, R = 1, T = 1, B = 1; for (var c = 0; c < 4; c++) { var X = (x + (c & 1)) / n, Y = (y + (c >> 1)) / n, w = M[6] * X + M[7] * Y + M[8], sx = (M[0] * X + M[1] * Y + M[2]), sy = (M[3] * X + M[4] * Y + M[5]); L &= sx < 0; R &= sx > W * w; T &= sy < 0; B &= sy > H * w; }
        if (!(L || R || T || B)) o.push([z, x, y]);
      }
      return o;
    }
    this.bias = 0;
    var io = this;
    function livelli(w, sf) { var z = Math.min(11, Math.max(2, Math.log2(W / 256 / w) + .05 + io.bias + (sf || 0))), a = Math.floor(z), t = Math.min(1, Math.max(0, (z - a - .3) / .4)); return { a: a, t: a >= 11 ? 0 : t * t * (3 - 2 * t) }; }
    function piano(M, w, sf) { var l = livelli(w, sf), o = []; if (l.t < 1) o.push({ z: l.a, o: 1 }); if (l.t > 0) o.push({ z: l.a + 1, o: l.t }); return o; }
    function chiave(q) { return q[0] + '/' + q[2] + '/' + q[1]; }

    this.matrice = matrice;
    /* elenco di tutti i tasselli che il video userà */
    this.elenco = function (R) {
      var passo = Math.max(1, Math.round(R.fps / 15)), S;
      for (this.bias = 0; ; this.bias -= .25) {
        S = {}; for (var i = 0; i < R.NF; i += passo) { var M = matrice(R.cx[i], R.cy[i], R.W[i], R.pit[i], R.brg[i], R.fin[i]); piano(M, R.W[i], R.sf[i]).forEach(function (p) { visibili(M, p.z).forEach(function (q) { S[chiave(q)] = 1; }); }); }
        if (Object.keys(S).length <= 1500 || this.bias <= -1) break;
      }
      return Object.keys(S);
    };
    this.scarica = function (L, avanza, ferma) {
      var i = 0, fatti = 0, falliti = 0;
      function uno() {
        if (ferma() || i >= L.length) return Promise.resolve();
        var k = L[i++];
        function prova(n) { return fetch(URL_T + k + '.jpg').then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { blob[k] = b; }).catch(function () { if (n < 3) return new Promise(function (r) { setTimeout(r, 500 * (n + 1)); }).then(function () { return prova(n + 1); }); falliti++; }); }
        return (blob[k] ? Promise.resolve() : prova(0)).then(function () { avanza(++fatti / L.length); return uno(); });
      }
      return Promise.all(Array.from({ length: 10 }, uno)).then(function () { if (falliti > L.length * .2) throw Leggi.errore('Non riesco a scaricare la mappa. Controlla la connessione e riprova.'); });
    };
    function immagine(b) {
      if (window.createImageBitmap) return createImageBitmap(b);
      return new Promise(function (ok, no) { var i = new Image(), u = window.URL.createObjectURL(b); i.onload = function () { window.URL.revokeObjectURL(u); ok(i); }; i.onerror = no; i.src = u; });
    }
    function carica(q) {
      var k = chiave(q), t = tex.get(k); if (t) { t.u = usati; return null; }
      if (blob[k] === null) return null;
      /* un tassello sfuggito all'elenco si scarica al momento */
      var B = blob[k] ? Promise.resolve(blob[k]) : fetch(URL_T + k + '.jpg').then(function (r) { if (!r.ok) throw 0; return (r.blob()); }).then(function (b) { return (blob[k] = b); });
      return Promise.all([B.then(immagine), terre.per(q[0], q[1], q[2])]).then(function (r) {
        var n = Math.pow(2, q[0]), g = r[1]; c2.setTransform(1, 0, 0, 1, 0, 0); c2.globalCompositeOperation = 'source-over'; c2.clearRect(0, 0, 256, 256); c2.drawImage(r[0], 0, 0, 256, 256); if (r[0].close) r[0].close();
        var x0 = q[1] / n, y0 = q[2] / n, l = 1 / n; c2.beginPath(); var ce = false;
        CF.forEach(function (f) { if (f.b[2] < x0 || f.b[0] > x0 + l || f.b[3] < y0 || f.b[1] > y0 + l) return; ce = true; for (var i = 0; i < f.p.length; i += 2) c2[i ? 'lineTo' : 'moveTo']((f.p[i] - x0) * n * 256, (f.p[i + 1] - y0) * n * 256); });
        if (ce) { c2.strokeStyle = 'rgba(255,255,255,.3)'; c2.lineWidth = 1.1; c2.stroke(); }
        c2.globalCompositeOperation = 'destination-in';
        if (g.p) { var s = 256 * n * g.s / 16384; c2.setTransform(s, 0, 0, s, (g.x - x0) * n * 256, (g.y - y0) * n * 256); c2.fill(g.p, 'evenodd'); c2.setTransform(1, 0, 0, 1, 0, 0); } else c2.clearRect(0, 0, 256, 256);
        var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc); gl.generateMipmap(gl.TEXTURE_2D); par(gl.LINEAR_MIPMAP_LINEAR); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        tex.set(k, { t: t, u: usati });
      }).catch(function () { blob[k] = null; });
    }
    function quad(p, f, dst) { gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : W, dst ? dst.h : H); f(); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    this.disegna = function (M, w, fin, sf) {
      usati++;
      var P = piano(M, w, sf), tutti = P.map(function (p) { return visibili(M, p.z); }), att = [];
      tutti.forEach(function (v) { v.forEach(function (q) { var c = carica(q); if (c) att.push(c); }); });
      return Promise.all(att).then(function () {
        gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.useProgram(pT); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(uT.t, 0);
        P.forEach(function (p, i) {
          /* dissolvenza corretta anche sull'alfa (terra/mare): nuovo*o + vecchio*(1-o) */
          if (i || p.o < 1) { gl.blendColor(0, 0, 0, p.o); gl.blendFunc(gl.ONE, gl.ONE_MINUS_CONSTANT_ALPHA); } else gl.blendFunc(gl.ONE, gl.ZERO);
          gl.uniform1f(uT.o, i || p.o < 1 ? p.o : 1); var n = Math.pow(2, p.z);
          tutti[i].forEach(function (q) {
            var t = tex.get(chiave(q)); if (!t) return; var s = 1 / n, x = q[1] / n, y = q[2] / n;
            var a = M[0] * s, b = M[1] * s, c = M[0] * x + M[1] * y + M[2], d = M[3] * s, e = M[4] * s, f = M[3] * x + M[4] * y + M[5], g = M[6] * s, h = M[7] * s, k = M[6] * x + M[7] * y + M[8], u = 1 / FOC;
            gl.bindTexture(gl.TEXTURE_2D, t.t);
            /* le righe del FBO sono capovolte: y pixel 0 = alto -> v=1 */
            gl.uniformMatrix3fv(uT.m, false, new Float32Array([(2 * a / W - g) * u, (g - 2 * d / H) * u, g * u, (2 * b / W - h) * u, (h - 2 * e / H) * u, h * u, (2 * c / W - k) * u, (k - 2 * f / H) * u, k * u])); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          });
        });
        gl.disable(gl.BLEND);
        gl.bindTexture(gl.TEXTURE_2D, A.t); quad(pB, function () { gl.uniform1i(uB.t, 0); gl.uniform2f(uB.d, 1 / W, 0); }, s1);
        gl.bindTexture(gl.TEXTURE_2D, s1.t); quad(pB, function () { gl.uniform2f(uB.d, 0, 4 / H); }, B1);
        gl.bindTexture(gl.TEXTURE_2D, B1.t); quad(pB, function () { gl.uniform2f(uB.d, 8 / W, 0); }, B2);
        gl.bindTexture(gl.TEXTURE_2D, B2.t); quad(pB, function () { gl.uniform2f(uB.d, 0, 8 / H); }, B1);
        quad(pC, function () { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B1.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.uniform1i(uC.t, 0); gl.uniform1i(uC.g, 1); gl.uniform1f(uC.f, fin); }, null);
        if (tex.size > LIM) { Array.from(tex.entries()).sort(function (a, b) { return a[1].u - b[1].u; }).slice(0, tex.size - LIM + 60).forEach(function (e) { if (e[1].u < usati) { gl.deleteTexture(e[1].t); tex.delete(e[0]); } }); }
        return cv;
      });
    };
    this.libera = function () { tex.forEach(function (t) { gl.deleteTexture(t.t); }); tex.clear(); blob = {}; var e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); };
  }
  window.Mappa = Mappa; window.Dati = { json: json };
})();
