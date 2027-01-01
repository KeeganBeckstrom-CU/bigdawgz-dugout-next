/* Opens gzip files on phones whose browser can't (iPhones before iOS 16.4). Our own code. */
(function (root) {
  'use strict';
  var LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  var DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  var ORD = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  /* one lookup for every 15-bit pattern: symbol * 16 + length */
  function table(len) {
    var count = new Uint16Array(16), next = new Uint16Array(16), t = new Uint16Array(32768), i, c = 0, l, r, k, b;
    for (i = 0; i < len.length; i++) count[len[i]]++;
    count[0] = 0; for (i = 1; i < 16; i++) { c = (c + count[i - 1]) << 1; next[i] = c; }
    for (i = 0; i < len.length; i++) if ((l = len[i])) { c = next[l]++; r = 0; for (k = 0, b = c; k < l; k++) { r = r << 1 | b & 1; b >>= 1; } for (k = r; k < 32768; k += 1 << l) t[k] = i << 4 | l; }
    return t;
  }
  function gunzip(buf) {
    var s = new Uint8Array(buf), n = s.length, p = 10, f = s[3], w = 0, have = 0;
    if (s[0] !== 31 || s[1] !== 139) throw new Error('not gzip');
    if (f & 4) p += 2 + s[p] + s[p + 1] * 256; if (f & 8) while (s[p++]); if (f & 16) while (s[p++]); if (f & 2) p += 2;
    var size = s[n - 4] + s[n - 3] * 256 + s[n - 2] * 65536 + s[n - 1] * 16777216, out = new Uint8Array(size), o = 0, last = 0;
    function bits(k) { while (have < k) { w |= s[p++] << have; have += 8; } var v = w & (1 << k) - 1; w >>>= k; have -= k; return v; }
    function sym(t) { while (have < 15) { w |= (p < n ? s[p++] : 0) << have; have += 8; } var v = t[w & 32767], l = v & 15; if (!l) throw new Error('bad gzip'); w >>>= l; have -= l; return v >> 4; }
    while (!last) {
      last = bits(1); var kind = bits(2), i, L, D;
      if (kind === 0) { p -= have >> 3; w = have = 0; var m = s[p] + s[p + 1] * 256; p += 4; out.set(s.subarray(p, p + m), o); o += m; p += m; continue; }
      if (kind === 1) { var a = new Uint8Array(288); for (i = 0; i < 288; i++) a[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8; L = table(a); D = table(new Uint8Array(30).fill(5)); }
      else if (kind === 2) {
        var nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, cl = new Uint8Array(19), all = new Uint8Array(nl + nd); for (i = 0; i < nc; i++) cl[ORD[i]] = bits(3);
        var C = table(cl); for (i = 0; i < nl + nd;) { var c = sym(C), v = 0, r = 1; if (c < 16) v = c; else if (c === 16) { v = all[i - 1]; r = 3 + bits(2); } else if (c === 17) r = 3 + bits(3); else r = 11 + bits(7); while (r--) all[i++] = v; }
        L = table(all.subarray(0, nl)); D = table(all.subarray(nl));
      } else throw new Error('bad gzip');
      for (;;) { var x = sym(L); if (x < 256) out[o++] = x; else if (x === 256) break; else { x -= 257; var len = LB[x] + bits(LX[x]), d = sym(D), far = DB[d] + bits(DX[d]); for (i = 0; i < len; i++, o++) out[o] = out[o - far]; } }
    }
    if (o !== size) throw new Error('short gzip');
    return out.buffer;
  }
  root.DrillUnzip = gunzip; if (typeof module !== 'undefined') module.exports = gunzip;
})(typeof window !== 'undefined' ? window : {});
