/*
 * Txvideoad.ipad.js (v1.4.1)
 * Dedicated binary response cleaner for Tencent Video HD on iPad (Surge / QX)
 * - Patches iacc JCE cmd=129513 Ad SDK config (splashAdClose=true, 0ms cold/hot splash timeout, no QUIC splash hang)
 * - Instant <0.01ms fast-exit for tiny tRPC packets (<48B) & navigation bar packets (eliminates JSC queue jam & bottom tab white flash)
 * - Strips detail/player dual-slot game/ad banner (InnerAdOperateCarouselExtraInfo / InnerAdItem / AdFeedInfo in all combinations)
 * - Strips MVL home/channel feed ads, horizontal scroll mixed ads, pre-roll/mid-roll/pause JCE ads, and teenager/operator popups
 */
(() => {
  if (typeof $response === "undefined" || !$response) { $done({}); return; }
  const _raw0 = $response.bodyBytes !== undefined ? $response.bodyBytes : $response.body;
  if (!_raw0) { $done({}); return; }
  const _u0 = _raw0 instanceof Uint8Array ? _raw0 : (_raw0 instanceof ArrayBuffer ? new Uint8Array(_raw0) : (ArrayBuffer.isView(_raw0) ? new Uint8Array(_raw0.buffer, _raw0.byteOffset, _raw0.byteLength) : null));
  if (!_u0 || _u0.length < 48) { $done({}); return; }
  if (_u0[0] === 0x09 && _u0[1] === 0x30) {
    const _hl0 = (_u0[8] << 8) | _u0[9];
    if (_u0.length - (16 + _hl0) < 48) { $done({}); return; }
  } else if (_u0[0] === 0x13 && _u0.length < 100) {
    $done({}); return;
  }

  function parseArgs(raw) {
    const out = { drop_more: "1" };
    if (typeof raw !== "string" || !raw) return out;
    for (const part of raw.split("&")) {
      const eq = part.indexOf("=");
      if (eq > 0) out[decodeURIComponent(part.slice(0, eq).trim())] = decodeURIComponent(part.slice(eq + 1).trim());
    }
    return out;
  }
  const ARGS = parseArgs(typeof $argument !== "undefined" ? $argument : "");
  const ENABLE_DROP_MORE = ARGS.drop_more !== "0" && ARGS.drop_more !== "false";

  const AD_ANY = [
    "AdResponseInfo",
    "InnerAdPromotionEventList",
    "InnerAdCommonPromotionEventActivityList",
    "InnerAdItem",
    "InnerAdOperateCarouselExtraInfo",
    "LoadingConfig",
    "PreloadResourceInfo",
    "AdFeedInfo",
    "AdFocusPoster",
    "AdFeedVideoPoster",
    "AdFeedImagePoster"
  ];
  const DROP_MODULES = ENABLE_DROP_MORE ? ["user_center_more_function"] : [];
  const AD_MODULE_IDS = ["outerPaster"];
  const MARKERS = [
    "AdFeedInfo",
    "AdResponseInfo",
    "InnerAd",
    "LoadingConfig",
    "PreloadResourceInfo",
    "_ad",
    "adfeed",
    "ad_block_",
    "mod_ad",
    "teenager_popup_ctrl"
  ].concat(DROP_MODULES);

  const JCE_TEEN_CONFIG = 89738;
  const JCE_PLAY_TIPS = 126577;
  const JCE_PAUSE_AD = 129196;
  const JCE_ROLL_AD_1 = 129278;
  const JCE_SPLASH = 129279;
  const JCE_AD_CONFIG = 129513;
  const JCE_ROLL_AD_2 = 130273;
  const DROP = {};

  function utf8(s) {
    const n = s.length;
    let cap = n * 3;
    const out = new Uint8Array(cap);
    let p = 0;
    for (let i = 0; i < n; i++) {
      let c = s.charCodeAt(i);
      if (c < 0x80) {
        out[p++] = c;
      } else if (c < 0x800) {
        out[p++] = 0xc0 | (c >> 6);
        out[p++] = 0x80 | (c & 63);
      } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < n) {
        const c2 = s.charCodeAt(i + 1);
        if (c2 >= 0xdc00 && c2 <= 0xdfff) {
          c = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
          i++;
          out[p++] = 0xf0 | (c >> 18);
          out[p++] = 0x80 | ((c >> 12) & 63);
          out[p++] = 0x80 | ((c >> 6) & 63);
          out[p++] = 0x80 | (c & 63);
        } else {
          out[p++] = 0xe0 | (c >> 12);
          out[p++] = 0x80 | ((c >> 6) & 63);
          out[p++] = 0x80 | (c & 63);
        }
      } else {
        out[p++] = 0xe0 | (c >> 12);
        out[p++] = 0x80 | ((c >> 6) & 63);
        out[p++] = 0x80 | (c & 63);
      }
    }
    return out.subarray(0, p);
  }

  function text(b, s, e) {
    const codes = [];
    const chunks = [];
    let i = s;
    while (i < e) {
      const c0 = b[i++];
      if (c0 < 0x80) {
        codes.push(c0);
      } else if ((c0 & 0xe0) === 0xc0) {
        if (i >= e) return null;
        const c1 = b[i++];
        if ((c1 & 0xc0) !== 0x80) return null;
        codes.push(((c0 & 0x1f) << 6) | (c1 & 0x3f));
      } else if ((c0 & 0xf0) === 0xe0) {
        if (i + 1 >= e) return null;
        const c1 = b[i++], c2 = b[i++];
        if ((c1 & 0xc0) !== 0x80 || (c2 & 0xc0) !== 0x80) return null;
        codes.push(((c0 & 0x0f) << 12) | ((c1 & 0x3f) << 6) | (c2 & 0x3f));
      } else if ((c0 & 0xf8) === 0xf0) {
        if (i + 2 >= e) return null;
        const c1 = b[i++], c2 = b[i++], c3 = b[i++];
        if ((c1 & 0xc0) !== 0x80 || (c2 & 0xc0) !== 0x80 || (c3 & 0xc0) !== 0x80) return null;
        const cp = (((c0 & 0x07) << 18) | ((c1 & 0x3f) << 12) | ((c2 & 0x3f) << 6) | (c3 & 0x3f)) - 0x10000;
        codes.push(0xd800 | (cp >> 10), 0xdc00 | (cp & 0x3ff));
      } else {
        return null;
      }
      if (codes.length >= 2048) {
        chunks.push(String.fromCharCode.apply(null, codes));
        codes.length = 0;
      }
    }
    if (codes.length) chunks.push(String.fromCharCode.apply(null, codes));
    return chunks.length === 1 ? chunks[0] : chunks.join("");
  }

  function ascii(b, s, e) {
    let r = "";
    for (let i = s; i < e; i++) {
      if (b[i] < 32 || b[i] > 126) return null;
      r += String.fromCharCode(b[i]);
    }
    return r;
  }

  function concat(parts) {
    let n = 0;
    for (const p of parts) n += p.length;
    const o = new Uint8Array(n);
    let k = 0;
    for (const p of parts) { o.set(p, k); k += p.length; }
    return o;
  }

  function find(h, n, s, e) {
    const f = n[0], m = n.length, lim = e - m;
    if (lim < s) return -1;
    let i = s;
    outer: while ((i = h.indexOf(f, i)) >= 0 && i <= lim) {
      for (let j = 1; j < m; j++) {
        if (h[i + j] !== n[j]) { i++; continue outer; }
      }
      return i;
    }
    return -1;
  }

  function u32(b, p) { return ((b[p] << 24) >>> 0) + (b[p + 1] << 16) + (b[p + 2] << 8) + b[p + 3]; }
  function put32(b, p, v) { b[p] = (v >>> 24) & 255; b[p + 1] = (v >>> 16) & 255; b[p + 2] = (v >>> 8) & 255; b[p + 3] = v & 255; }
  function toU8(x) {
    if (!x) return null;
    if (x instanceof Uint8Array) return x;
    if (x instanceof ArrayBuffer) return new Uint8Array(x);
    if (ArrayBuffer.isView(x)) return new Uint8Array(x.buffer, x.byteOffset, x.byteLength);
    return null;
  }
  function toBuf(u) { return u.buffer.slice(u.byteOffset, u.byteLength + u.byteOffset); }

  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  const LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  const DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  const CLO = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  function huff(len, n) {
    const count = new Uint16Array(16), offs = new Uint16Array(16), sym = new Uint16Array(n);
    for (let i = 0; i < n; i++) count[len[i]]++;
    count[0] = 0;
    for (let i = 1; i < 16; i++) offs[i] = offs[i - 1] + count[i - 1];
    for (let i = 0; i < n; i++) if (len[i]) sym[offs[len[i]]++] = i;
    const fast = new Uint16Array(512);
    let code = 0, idx = 0;
    for (let l = 1; l <= 9; l++) {
      const c = count[l];
      for (let k = 0; k < c; k++) {
        const s = sym[idx++];
        let rev = 0, tmp = code++;
        for (let b = 0; b < l; b++) { rev = (rev << 1) | (tmp & 1); tmp >>= 1; }
        const entry = (l << 11) | s;
        for (let fill = rev; fill < 512; fill += (1 << l)) fast[fill] = entry;
      }
      code <<= 1;
    }
    return { count: count, sym: sym, fast: fast };
  }
  function inflate(src, start) {
    let ip = start, bb = 0, bc = 0, op = 0, out = new Uint8Array(src.length * 4 + 4096);
    function room(n) {
      if (op + n <= out.length) return;
      let l = out.length * 2;
      while (l < op + n) l *= 2;
      const o = new Uint8Array(l);
      o.set(out.subarray(0, op));
      out = o;
    }
    function bits(n) {
      while (bc < n) { if (ip >= src.length) throw new Error("inflate eof"); bb |= src[ip++] << bc; bc += 8; }
      const v = bb & ((1 << n) - 1);
      bb >>>= n; bc -= n;
      return v;
    }
    function dec(h) {
      while (bc < 9 && ip < src.length) { bb |= src[ip++] << bc; bc += 8; }
      if (bc >= 9) {
        const e = h.fast[bb & 511];
        if (e) { const l = e >>> 11; bb >>>= l; bc -= l; return e & 2047; }
      }
      let code = 0, first = 0, index = 0;
      for (let l = 1; l < 16; l++) {
        code |= bits(1);
        const c = h.count[l];
        if (code - c < first) return h.sym[index + (code - first)];
        index += c; first += c; first <<= 1; code <<= 1;
      }
      throw new Error("inflate code");
    }
    let fl = null, fd = null;
    for (;;) {
      const last = bits(1), type = bits(2);
      if (type === 0) {
        bb = 0; bc = 0;
        const n = src[ip] | (src[ip + 1] << 8);
        ip += 4;
        if (ip + n > src.length) throw new Error("inflate stored");
        room(n); out.set(src.subarray(ip, ip + n), op); op += n; ip += n;
      } else if (type === 1 || type === 2) {
        let hl, hd;
        if (type === 1) {
          if (!fl) {
            const l = new Uint8Array(288);
            for (let i = 0; i < 288; i++) l[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8;
            fl = huff(l, 288);
            const d = new Uint8Array(30).fill(5);
            fd = huff(d, 30);
          }
          hl = fl; hd = fd;
        } else {
          const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4;
          const cl = new Uint8Array(19);
          for (let i = 0; i < nc; i++) cl[CLO[i]] = bits(3);
          const ch = huff(cl, 19), ls = new Uint8Array(nl + nd);
          for (let i = 0; i < nl + nd;) {
            const s = dec(ch);
            if (s < 16) ls[i++] = s;
            else {
              let r, v = 0;
              if (s === 16) { if (!i) throw new Error("inflate rep"); v = ls[i - 1]; r = 3 + bits(2); }
              else if (s === 17) r = 3 + bits(3);
              else r = 11 + bits(7);
              if (i + r > nl + nd) throw new Error("inflate rep");
              while (r--) ls[i++] = v;
            }
          }
          hl = huff(ls.subarray(0, nl), nl); hd = huff(ls.subarray(nl), nd);
        }
        for (;;) {
          let s = dec(hl);
          if (s < 256) { room(1); out[op++] = s; }
          else if (s === 256) break;
          else {
            s -= 257;
            if (s >= 29) throw new Error("inflate len");
            const len = LB[s] + bits(LE[s]), ds = dec(hd);
            if (ds >= 30) throw new Error("inflate dist");
            const dist = DB[ds] + bits(DE[ds]);
            if (dist > op) throw new Error("inflate back");
            room(len);
            if (dist >= len) { out.copyWithin(op, op - dist, op - dist + len); op += len; }
            else { for (let i = 0; i < len; i++, op++) out[op] = out[op - dist]; }
          }
        }
      } else throw new Error("inflate type");
      if (last) break;
    }
    return { data: out.subarray(0, op), end: ip };
  }
  function gunzip(b) {
    if (b[0] !== 0x1f || b[1] !== 0x8b || b[2] !== 8) throw new Error("not gzip");
    const f = b[3];
    let p = 10;
    if (f & 4) p += 2 + (b[p] | (b[p + 1] << 8));
    if (f & 8) { while (b[p]) p++; p++; }
    if (f & 16) { while (b[p]) p++; p++; }
    if (f & 2) p += 2;
    const r = inflate(b, p);
    if (r.end + 8 > b.length) throw new Error("gzip trailer");
    const isize = (b[r.end + 4] | (b[r.end + 5] << 8) | (b[r.end + 6] << 16) | (b[r.end + 7] << 24)) >>> 0;
    if (isize !== (r.data.length >>> 0)) throw new Error("gzip size");
    return r.data;
  }
  let CRC = null;
  function crc32(b) {
    if (!CRC) {
      CRC = new Uint32Array(256);
      for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; }
    }
    let c = 0xffffffff;
    for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  function gzip(d) {
    const blocks = Math.max(1, Math.ceil(d.length / 65535));
    const o = new Uint8Array(10 + blocks * 5 + d.length + 8);
    o.set([0x1f, 0x8b, 8, 0, 0, 0, 0, 0, 0, 255]);
    let p = 10;
    for (let i = 0; i < blocks; i++) {
      const s = i * 65535, n = Math.min(65535, d.length - s);
      o[p++] = i === blocks - 1 ? 1 : 0;
      o[p++] = n & 255; o[p++] = n >> 8; o[p++] = ~n & 255; o[p++] = (~n >> 8) & 255;
      o.set(d.subarray(s, s + n), p); p += n;
    }
    const c = crc32(d), z = d.length >>> 0;
    o[p++] = c & 255; o[p++] = (c >>> 8) & 255; o[p++] = (c >>> 16) & 255; o[p++] = c >>> 24;
    o[p++] = z & 255; o[p++] = (z >>> 8) & 255; o[p++] = (z >>> 16) & 255; o[p++] = z >>> 24;
    return o;
  }

  let VP = 0;
  function rv(b, p, e) {
    let x = 0, m = 1, c;
    do {
      if (p >= e || m > 72057594037927936) return -1;
      c = b[p++];
      x += (c & 127) * m;
      m *= 128;
    } while (c & 128);
    VP = p;
    return x;
  }
  function ev(v) {
    const a = [];
    while (v >= 128) { a.push((v % 128) | 128); v = Math.floor(v / 128); }
    a.push(v);
    return new Uint8Array(a);
  }
  function lenField(f, d) { return concat([ev(f * 8 + 2), ev(d.length), d]); }
  function parse(b, s, e) {
    const out = [];
    let p = s;
    while (p < e) {
      const ts = p, k = rv(b, p, e);
      if (k < 8) return null;
      p = VP;
      const f = Math.floor(k / 8), w = k % 8;
      if (w === 0) {
        const v = rv(b, p, e);
        if (v < 0) return null;
        out.push({ f: f, w: w, s: ts, vs: p, e: VP, v: v });
        p = VP;
      } else if (w === 1 || w === 5) {
        const n = w === 1 ? 8 : 4;
        if (p + n > e) return null;
        out.push({ f: f, w: w, s: ts, vs: p, e: p + n });
        p += n;
      } else if (w === 2) {
        const l = rv(b, p, e);
        if (l < 0) return null;
        p = VP;
        if (p + l > e) return null;
        out.push({ f: f, w: w, s: ts, vs: p, e: p + l });
        p += l;
      } else return null;
    }
    return out;
  }
  function rebuild(b, s, e, fields, edits) {
    const parts = [];
    let last = s, changed = false;
    for (const x of fields) {
      if (!edits.has(x)) continue;
      const r = edits.get(x);
      parts.push(b.subarray(last, x.s));
      if (r !== DROP) parts.push(r);
      last = x.e;
      changed = true;
    }
    if (!changed) return null;
    parts.push(b.subarray(last, e));
    return concat(parts);
  }

  const TYPE = utf8("type.googleapis.com/");
  const B_GETTABLIST = utf8("pb.GetTabListRsp");
  const B_PBCHANNELLIST = utf8("pb.PBChannelListResponse");
  const B_LIVEMSG = utf8("livemsg");
  const B_ADSPLASH = utf8("ad_splash");
  const B_SPASERVER = utf8("SpaServerData");
  const B_PB_ADFEED = utf8("type.googleapis.com/com.tencent.qqlive.protocol.pb.AdFeedInfo");
  const B_CAROUSEL_EXTRA = utf8("InnerAdOperateCarouselExtraInfo");
  const B_GZ_MAGIC = new Uint8Array([0x1f, 0x8b, 0x08]);
  const PC_PAGE = utf8("personal_center_page");
  const AD_FEED = utf8("pb.AdFeed");
  let MARKER_BYTES = null;

  function anyName(b, s, e) {
    if (b[s] !== 0x0a) return null;
    const l = rv(b, s + 1, e);
    if (l < 21 || VP + l > e) return null;
    const p = VP;
    if (find(b, TYPE, p, p + TYPE.length) !== p) return null;
    const t = ascii(b, p, p + l);
    if (!t) return null;
    return t.slice(Math.max(t.lastIndexOf("."), t.lastIndexOf("/")) + 1);
  }

  let MARK = {}, ALL = [];
  function isIdentTail(c) {
    return (c >= 97 && c <= 122) || (c >= 65 && c <= 90) || (c >= 48 && c <= 57);
  }
  function indexMarkers(b, s, e) {
    if (!MARKER_BYTES) MARKER_BYTES = MARKERS.map(m => [m, utf8(m)]);
    MARK = {}; ALL = [];
    for (let k = 0; k < MARKER_BYTES.length; k++) {
      const m = MARKER_BYTES[k][0], nb = MARKER_BYTES[k][1], arr = [];
      if (m === "_ad") {
        // Anchor on 'd' (0x64) after '_a' instead of '_' (0x5f) to skip ~2400 underscore false hits in 172KB MVL feeds
        for (let q = s + 2; (q = b.indexOf(0x64, q)) >= 0 && q < e; q++) {
          if (b[q - 2] !== 0x5f || b[q - 1] !== 0x61) continue;
          const p = q - 2;
          const nxt = p + 3 < e ? b[p + 3] : 0;
          if (isIdentTail(nxt)) continue;
          if (p >= s + 4 && b[p - 3] === 0x69 && b[p - 2] === 0x73 && b[p - 1] === 0x74) continue; // "ist_ad"
          if (p >= s + 4 && b[p - 3] === 0x6c && b[p - 2] === 0x65 && b[p - 1] === 0x72) continue; // "ler_ad"
          if (nxt === 0x5f && p + 7 < e && b[p + 4] === 0x73 && b[p + 5] === 0x73 && b[p + 6] === 0x70) continue; // "_ad_ssp"
          arr.push(p);
          ALL.push(p);
          q += 2;
        }
      } else {
        for (let p = s; (p = find(b, nb, p, e)) >= 0; p += nb.length) {
          arr.push(p);
          ALL.push(p);
        }
      }
      MARK[m] = arr;
    }
    if (ALL.length > 1) ALL.sort((x, y) => x - y);
  }
  function inRange(arr, s, e) {
    let lo = 0, hi = arr.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (arr[mid] < s) lo = mid + 1; else hi = mid; }
    return lo < arr.length && arr[lo] < e;
  }
  function has(m, s, e) { return inRange(m ? MARK[m] || [] : ALL, s, e); }

  function kidsOf(b, recs, f) {
    const r = [];
    for (const x of recs) if (x.f === f && x.w === 2) { const k = parse(b, x.vs, x.e); if (k) r.push(k); }
    return r;
  }
  function blocksAt(b, kids) {
    let level = [kids];
    for (const f of [2, 5, 1]) {
      const next = [];
      for (const k of level) for (const c of kidsOf(b, k, f)) next.push(c);
      level = next;
      if (!level.length) break;
    }
    return level;
  }
  function wrapsAny(b, k) {
    if (anyName(b, k.vs, k.e)) return true;
    const w = parse(b, k.vs, k.e);
    return !!w && w.some(z => z.f === 2 && z.w === 2 && anyName(b, z.vs, z.e));
  }
  function adBlock(b, k) {
    return k.some(x =>
      x.w === 2 && (
        ((x.f === 3 || x.f === 4) && AD_ANY.indexOf(anyName(b, x.vs, x.e)) >= 0) ||
        (x.f === 10 && has("AdFeedInfo", x.vs, x.e) && wrapsAny(b, x))
      )
    );
  }
  function adAtPath(b, kids) { return blocksAt(b, kids).some(k => adBlock(b, k)); }
  function adOnlyAtPath(b, kids) {
    const l = blocksAt(b, kids);
    return l.length > 0 && l.every(k => adBlock(b, k));
  }
  function isAdElement(b, x, kids) {
    for (const k of kids) {
      if (k.w !== 2 || (k.f !== 1 && k.f !== 2 && k.f !== 10)) continue;
      if (k.f === 10 && has("AdFeedInfo", k.vs, k.e) && wrapsAny(b, k)) return true;
      const t = anyName(b, k.vs, k.e);
      if (t && AD_ANY.indexOf(t) >= 0) return true;
    }
    // Detail/player bottom-left dual-slot operate carousel banner (games, ads, or mixed)
    if (x.f === 1 && has("InnerAd", x.vs, x.e) && find(b, B_CAROUSEL_EXTRA, x.vs, x.e) >= 0) return true;

    const f1 = kids.find(k => k.f === 1 && k.w === 2), f2 = kids.find(k => k.f === 2 && k.w === 2);
    if (f1 && f2 && f2.e - f2.vs > 3 && f2.e - f2.vs < 64) {
      const t = ascii(b, f2.vs, f2.e), id = ascii(b, f1.vs, f1.e);
      if (t && id && DROP_MODULES.indexOf(t) >= 0 && /\.\d+\.\d+$/.test(id)) return true;
      if (t && id !== null && /^[a-z0-9_]+$/.test(t) && /(^ad_|_ad_|_ad$|^mod_ad|adfeed$)/.test(t) && (id === "" || /\.\d+\.\d+$/.test(id) || /^(?:ad_block_|mod_ad)/.test(id))) return true;
      if (id && /^(?:ad_block_\d+|mod_adfeed)$/.test(id) && (has("AdFeedInfo", x.vs, x.e) || has("InnerAd", x.vs, x.e))) return true;
      if (x.f === 1 && t && id !== null && /^[a-z0-9_]+$/i.test(t) && has("AdFeedInfo", x.vs, x.e) && !kids.some(z => z.f === 4 && z.w === 2) && find(b, B_PB_ADFEED, x.vs, x.e) >= 0) return true;
    }
    if ((!f1 || f1.e === f1.vs || AD_MODULE_IDS.indexOf(ascii(b, f1.vs, f1.e)) >= 0) && (has("AdFeedInfo", x.vs, x.e) || has("InnerAd", x.vs, x.e)) && adAtPath(b, kids)) return true;
    if (adOnlyAtPath(b, kids)) return true;
    if (x.f === 1 && adBlock(b, kids)) return true;
    return false;
  }

  function clean(b, s, e, depth, preFs) {
    if (depth > 48 || !has(null, s, e)) return null;
    const fs = preFs || parse(b, s, e);
    if (!fs) return null;
    const edits = new Map();
    for (const x of fs) {
      if (x.w !== 2 || x.e - x.vs < 2 || !has(null, x.vs, x.e)) continue;
      const kids = parse(b, x.vs, x.e);
      if (!kids || !kids.length) continue;
      if (isAdElement(b, x, kids)) { edits.set(x, DROP); continue; }
      const r = clean(b, x.vs, x.e, depth + 1, kids);
      if (r) edits.set(x, lenField(x.f, r));
    }
    return rebuild(b, s, e, fs, edits);
  }

  function transform(b, s, e) {
    const hasPc = find(b, PC_PAGE, s, e) >= 0;
    if (!ALL.length && !hasPc) return null;
    const top = parse(b, s, e);
    if (!top) return null;
    if (has("teenager_popup_ctrl", s, e)) {
      const isCtrl = top.some(x => {
        if (x.f !== 7 || x.w !== 2) return false;
        const k = parse(b, x.vs, x.e), v = k && k.find(z => z.f === 2 && z.w === 2);
        return !!v && ascii(b, v.vs, v.e) === "teenager_popup_ctrl";
      });
      if (isCtrl) {
        const edits = new Map();
        for (const x of top) if (x.f === 1) edits.set(x, DROP);
        return rebuild(b, s, e, top, edits);
      }
    }
    if (hasPc) {
      const f5 = top.find(x => x.f === 5 && x.w === 2 && find(b, PC_PAGE, x.vs, x.e) >= 0);
      if (f5) {
        const edits = new Map();
        for (const x of top) if (x.w === 2 && x !== f5 && find(b, AD_FEED, x.vs, x.e) >= 0) edits.set(x, DROP);
        const cf5 = clean(b, f5.vs, f5.e, 1);
        if (cf5) edits.set(f5, lenField(5, cf5));
        if (edits.size) return rebuild(b, s, e, top, edits);
      }
    }
    return clean(b, s, e, 0, top);
  }

  function trpcFrame(u8) {
    if (u8.length < 16 || u8[0] !== 0x09 || u8[1] !== 0x30) return null;
    const total = u32(u8, 4), hl = (u8[8] << 8) | u8[9];
    if (total !== u8.length || 16 + hl > total) return null;
    return { hs: 16, he: 16 + hl };
  }

  function onTrpcResponse(raw) {
    let u8 = raw, gz = false;
    if (u8[0] === 0x09 && u8[1] === 0x30) {
      if (u8.length < 16) return null;
      const hl = (u8[8] << 8) | u8[9];
      // Fast-exit tiny responses (e.g. 33x queryAlbumList 3B-9B bodies, heartbeats, flags) in <0.005ms
      if (u8.length - (16 + hl) < 48) return null;
    } else if (u8[0] === 0x1f && u8[1] === 0x8b) {
      u8 = gunzip(u8);
      gz = true;
    } else {
      return null;
    }
    const fr = trpcFrame(u8);
    if (!fr || u8.length - fr.he < 48) return null;
    // Fast-exit navigation responses (bottom tab bar & home channel list) so dark theme binds immediately
    const headScanEnd = Math.min(u8.length, fr.he + 260);
    if (find(u8, B_PBCHANNELLIST, fr.he, headScanEnd) >= 0 || find(u8, B_GETTABLIST, fr.he, headScanEnd) >= 0) return null;

    indexMarkers(u8, fr.he, u8.length);
    const body = transform(u8, fr.he, u8.length);
    if (!body) return null;
    const out = concat([u8.subarray(0, fr.he), body]);
    put32(out, 4, out.length);
    return gz ? gzip(out) : out;
  }

  function onRawPbResponse(raw) {
    let u8 = raw, gz = false;
    if (u8[0] === 0x1f && u8[1] === 0x8b) {
      u8 = gunzip(u8);
      gz = true;
    }
    if (u8.length < 48 || u8[0] !== 0x0a) return null;
    indexMarkers(u8, 0, u8.length);
    const body = transform(u8, 0, u8.length);
    if (!body) return null;
    return gz ? gzip(body) : body;
  }

  function jHead(b, p) {
    const c = b[p];
    let tag = c >> 4;
    const t = c & 15;
    p++;
    if (tag === 15) tag = b[p++];
    VP = p;
    return [tag, t];
  }
  function jInt(b, p) {
    const h = jHead(b, p);
    p = VP;
    let v;
    if (h[1] === 12) v = 0;
    else if (h[1] === 0) { v = (b[p] << 24) >> 24; p += 1; }
    else if (h[1] === 1) { v = ((b[p] << 24) >> 16) | b[p + 1]; p += 2; }
    else if (h[1] === 2) { v = u32(b, p) | 0; p += 4; }
    else if (h[1] === 3) { v = u32(b, p) * 4294967296 + u32(b, p + 4); p += 8; }
    else throw new Error("jce int");
    VP = p;
    return v;
  }
  function jSkip(b, p, t, e) {
    let q;
    switch (t) {
      case 0: q = p + 1; break;
      case 1: q = p + 2; break;
      case 2: case 4: q = p + 4; break;
      case 3: case 5: q = p + 8; break;
      case 6: q = p + 1 + b[p]; break;
      case 7: q = p + 4 + u32(b, p); break;
      case 8: case 9: {
        const n = jInt(b, p) * (t === 8 ? 2 : 1);
        q = VP;
        if (n < 0) throw new Error("jce count");
        for (let i = 0; i < n; i++) { const h = jHead(b, q); q = jSkip(b, VP, h[1], e); }
        break;
      }
      case 10: {
        q = p;
        for (;;) {
          const h = jHead(b, q);
          q = VP;
          if (h[1] === 11) break;
          q = jSkip(b, q, h[1], e);
        }
        break;
      }
      case 11: case 12: q = p; break;
      case 13: {
        jHead(b, p);
        const n = jInt(b, VP);
        q = VP + n;
        break;
      }
      default: throw new Error("jce type " + t);
    }
    if (q > e) throw new Error("jce overflow");
    return q;
  }
  function jFields(b, s, e) {
    const out = [];
    let p = s;
    while (p < e) {
      const h = jHead(b, p), vs = VP;
      if (h[1] === 11) throw new Error("jce end");
      const q = jSkip(b, vs, h[1], e);
      out.push({ tag: h[0], t: h[1], s: p, vs: vs, e: q });
      p = q;
    }
    if (p !== e) throw new Error("jce tail");
    return out;
  }
  function jHeadEnc(tag, t) { return tag < 15 ? [(tag << 4) | t] : [0xf0 | t, tag]; }
  function jIntEnc(tag, v) {
    if (v === 0) return new Uint8Array(jHeadEnc(tag, 12));
    if (v >= -128 && v <= 127) return new Uint8Array(jHeadEnc(tag, 0).concat([v & 255]));
    if (v >= -32768 && v <= 32767) return new Uint8Array(jHeadEnc(tag, 1).concat([(v >> 8) & 255, v & 255]));
    return new Uint8Array(jHeadEnc(tag, 2).concat([(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]));
  }
  function jStrEnc(tag, d) {
    if (d.length < 256) return concat([new Uint8Array(jHeadEnc(tag, 6).concat([d.length])), d]);
    const h = new Uint8Array(jHeadEnc(tag, 7).concat([0, 0, 0, 0]));
    put32(h, h.length - 4, d.length);
    return concat([h, d]);
  }
  function jSimpleList(tag, d) { return concat([new Uint8Array(jHeadEnc(tag, 13).concat([0])), jIntEnc(0, d.length), d]); }
  function jStr(b, x) {
    if (x.t === 6) return ascii(b, x.vs + 1, x.e);
    if (x.t === 7) return ascii(b, x.vs + 4, x.e);
    return null;
  }
  function jUtf8Str(b, x) {
    if (x.t === 6) return text(b, x.vs + 1, x.e);
    if (x.t === 7) return text(b, x.vs + 4, x.e);
    return null;
  }
  function jRebuild(b, s, e, fields, edits) {
    const parts = [];
    let last = s, changed = false;
    for (const x of fields) {
      if (!edits.has(x)) continue;
      parts.push(b.subarray(last, x.s));
      const r = edits.get(x);
      if (r !== DROP) parts.push(r);
      last = x.e;
      changed = true;
    }
    if (!changed) return null;
    parts.push(b.subarray(last, e));
    return concat(parts);
  }

  function fixTeenConfig(b, s, e) {
    const fs = jFields(b, s, e);
    const code = fs.find(x => x.tag === 9);
    const sc = code ? jStr(b, code) : null;
    if (!sc || !/^[0-9A-F]{32,}$/.test(sc)) return null;
    const edits = new Map();
    for (const x of fs) {
      if (x.tag === 4 && x.t !== 12) edits.set(x, jIntEnc(4, 0));
      if ((x.tag === 6 || x.tag === 10) && x.t === 10) edits.set(x, DROP);
    }
    return jRebuild(b, s, e, fs, edits);
  }
  function fixPlayTips(b, s, e) {
    const fs = jFields(b, s, e), m = fs.find(x => x.tag === 1 && x.t === 8);
    if (!m) return null;
    const n = jInt(b, m.vs);
    let q = VP;
    const keep = [];
    let dropped = 0;
    for (let i = 0; i < n; i++) {
      const st = q;
      const hk = jHead(b, q), kvs = VP, ke = jSkip(b, kvs, hk[1], e);
      const key = jStr(b, { t: hk[1], vs: kvs, e: ke });
      const hv = jHead(b, ke), ve = jSkip(b, VP, hv[1], e);
      if (key === "4_operator_info") dropped++;
      else keep.push(b.subarray(st, ve));
      q = ve;
    }
    if (q !== m.e || !dropped) return null;
    const enc = concat([new Uint8Array(jHeadEnc(1, 8)), jIntEnc(0, keep.length)].concat(keep));
    const edits = new Map();
    edits.set(m, enc);
    return jRebuild(b, s, e, fs, edits);
  }
  function fixRollAds(b, s, e) {
    const fs = jFields(b, s, e), l = fs.find(x => x.tag === 2 && x.t === 9);
    if (!l || jInt(b, l.vs) <= 0 || find(b, B_LIVEMSG, l.vs, l.e) < 0) return null;
    const edits = new Map();
    edits.set(l, concat([new Uint8Array(jHeadEnc(2, 9)), jIntEnc(0, 0)]));
    return jRebuild(b, s, e, fs, edits);
  }
  function fixPauseAd(b, s, e) {
    const fs = jFields(b, s, e), w = fs.find(x => x.tag === 1 && x.t === 10);
    if (!w || b[w.e - 1] !== 0x0b) return null;
    const ws = jFields(b, w.vs, w.e - 1), l = ws.find(x => x.tag === 1 && x.t === 13);
    if (!l) return null;
    jHead(b, l.vs);
    const n = jInt(b, VP), ds = VP;
    if (ds + n !== l.e) return null;
    const inner = jFields(b, ds, l.e), list = inner.find(x => x.tag === 0 && x.t === 9);
    if (!list || jInt(b, list.vs) <= 0 || find(b, B_LIVEMSG, list.vs, list.e) < 0) return null;
    const le = new Map();
    le.set(l, jSimpleList(1, concat([new Uint8Array(jHeadEnc(0, 9)), jIntEnc(0, 0)])));
    const nw = concat([b.subarray(w.s, w.vs), jRebuild(b, w.vs, w.e - 1, ws, le), new Uint8Array([0x0b])]);
    const edits = new Map();
    edits.set(w, nw);
    return jRebuild(b, s, e, fs, edits);
  }
  function fixSplash(b, s, e) {
    if (find(b, B_ADSPLASH, s, e) < 0 && find(b, B_SPASERVER, s, e) < 0) return null;
    const fs = jFields(b, s, e), edits = new Map();
    for (const x of fs) {
      if ((x.tag === 2 || x.tag === 3 || x.tag === 4) && x.t === 9 && jInt(b, x.vs) > 0) {
        edits.set(x, concat([new Uint8Array(jHeadEnc(x.tag, 9)), jIntEnc(0, 0)]));
      }
    }
    return edits.size ? jRebuild(b, s, e, fs, edits) : null;
  }
  function fixAdSdkConfig(b, s, e) {
    const fs = jFields(b, s, e);
    const jf = fs.find(x => x.tag === 1 && (x.t === 6 || x.t === 7));
    if (!jf) return null;
    const js = jUtf8Str(b, jf);
    if (!js) return null;
    let o;
    try { o = JSON.parse(js); } catch (err) { return null; }
    if (!o || typeof o !== "object" || !o.splashConfig) return null;
    const sp = o.splashConfig;
    sp.splashAdClose = true;
    sp.coldLaunchAdTotalTimeoutIntervalMS = 0;
    sp.hotLaunchAdTotalTimeoutIntervalMS = 0;
    sp.splashRealtimePollTimeout = 0;
    sp.hotSplashRealtimePollTimeout = 0;
    sp.splashPreloadTimeout = 0;
    sp.splashCpmMaxRetrytimes = 0;
    sp.splashRealtimePollMaxRetryTimes = 0;
    sp.splashPreloadRetryTimes = 0;
    sp.enableHotLaunchSplashAd = false;
    sp.isLandscapeHotStartSplashOpen = false;
    sp.enableNoCacheOnlineSelect = false;
    sp.isSupportOnlineSelectCPD = false;
    sp.isSupportMergeLongTermSplashAd = false;
    sp.disableLocalOrderSelection = true;
    sp.isQuicNetworkFrame = false;
    sp.splashQuicStrategy = 0;
    if (o.richMediaConfig && typeof o.richMediaConfig === "object") {
      o.richMediaConfig.splashRichAdTimeoutInterval = 0;
    }
    if (o.pendantAdConfig && typeof o.pendantAdConfig === "object") {
      o.pendantAdConfig.openStatus = false;
      o.pendantAdConfig.showTimesPerDay = 0;
      o.pendantAdConfig.openPage = [];
    }
    if (o.feedAdConfig && typeof o.feedAdConfig === "object") {
      o.feedAdConfig.enableFilterCachedFeedsAd = true;
    }
    if (o.insideVideoAdConfig && typeof o.insideVideoAdConfig === "object") {
      o.insideVideoAdConfig.enableVideoCache = false;
      o.insideVideoAdConfig.maxVideoCacheCount = 0;
      o.insideVideoAdConfig.maxRewardAdCacheCount = 0;
    }
    if (o.wvpConfig && typeof o.wvpConfig === "object") {
      o.wvpConfig.enableLandingPagePreload = false;
    }
    const edits = new Map();
    edits.set(jf, jStrEnc(1, utf8(JSON.stringify(o))));
    return jRebuild(b, s, e, fs, edits);
  }

  function onJce(raw) {
    const b = raw, n = b.length;
    if (n < 100 || b[0] !== 0x13 || u32(b, 1) !== n || b[n - 1] !== 0x03) return null;
    const cmd = (b[8] << 16) | (b[9] << 8) | b[10];
    const fix =
      cmd === JCE_AD_CONFIG ? fixAdSdkConfig :
      cmd === JCE_TEEN_CONFIG ? fixTeenConfig :
      cmd === JCE_PLAY_TIPS ? fixPlayTips :
      (cmd === JCE_ROLL_AD_1 || cmd === JCE_ROLL_AD_2) ? fixRollAds :
      cmd === JCE_PAUSE_AD ? fixPauseAd :
      cmd === JCE_SPLASH ? fixSplash : null;
    if (!fix) return null;
    const gz = find(b, B_GZ_MAGIC, 60, Math.min(n, 140));
    if (gz < 4) return null;
    const inner = gunzip(b.subarray(gz, n - 1));
    const m = inner.length;
    if (u32(b, gz - 4) !== m || m < 18 || inner[0] !== 0x26 || u32(inner, 1) !== m || inner[m - 1] !== 0x28) return null;
    const top = jFields(inner, 16, m - 1), body = top.find(x => x.tag === 1 && x.t === 13);
    if (!body) return null;
    jHead(inner, body.vs);
    const bl = jInt(inner, VP), bs = VP;
    if (bs + bl !== body.e) return null;
    const nb = fix(inner, bs, bs + bl);
    if (!nb) return null;
    const ni = concat([inner.subarray(0, body.s), jSimpleList(1, nb), inner.subarray(body.e, m)]);
    put32(ni, 1, ni.length);
    const head = b.slice(0, gz);
    put32(head, gz - 4, ni.length);
    const out = concat([head, gzip(ni), new Uint8Array([0x03])]);
    put32(out, 1, out.length);
    return out;
  }

  function patchNoQuic(js) {
    let o;
    try { o = JSON.parse(js); } catch (x) { return null; }
    const q = o && o.quic;
    if (!q || typeof q !== "object" || (q.enabled === false && q.allPbReqEnabled === false && q.allJceReqEnabled === false)) return null;
    q.enabled = false;
    q.allPbReqEnabled = false;
    q.allJceReqEnabled = false;
    return JSON.stringify(o);
  }
  function patchNoPreResolve(js) {
    let o;
    try { o = JSON.parse(js); } catch (x) { return null; }
    if (!o || typeof o !== "object" || Array.isArray(o) || (o.enablePreResolve === false && o.enableNac === false && o.enableHdns === false)) return null;
    o.enablePreResolve = false;
    o.enableNac = false;
    o.enableHdns = false;
    return JSON.stringify(o);
  }
  const AB_PATCH = {
    ios_nx_netframework_compatible: patchNoQuic,
    ios_nx_netframework_compatible_bbtf: patchNoQuic,
    network_resolve_config: patchNoPreResolve
  };
  let AB_NEEDLES = null;
  function onAbConfig(raw) {
    let u8 = raw, gz = false;
    if (u8[0] === 0x1f && u8[1] === 0x8b) { u8 = gunzip(u8); gz = true; }
    const top = parse(u8, 0, u8.length);
    if (!top) return null;
    if (!AB_NEEDLES) AB_NEEDLES = [utf8("ios_nx_netframework_compatible"), utf8("network_resolve_config")];
    const edits = new Map();
    for (const x of top) {
      if (x.f !== 3 || x.w !== 2 || !AB_NEEDLES.some(kb => find(u8, kb, x.vs, x.e) >= 0)) continue;
      const ef = parse(u8, x.vs, x.e);
      const k = ef && ef.find(z => z.f === 1 && z.w === 2), v = ef && ef.find(z => z.f === 2 && z.w === 2);
      const key = k && v ? ascii(u8, k.vs, k.e) : null;
      if (!key || !Object.prototype.hasOwnProperty.call(AB_PATCH, key)) continue;
      const vf = parse(u8, v.vs, v.e), j = vf && vf.find(z => z.f === 1 && z.w === 2);
      if (!j) continue;
      const js = text(u8, j.vs, j.e), nj = js ? AB_PATCH[key](js) : null;
      if (!nj) continue;
      const vm = new Map();
      vm.set(j, lenField(1, utf8(nj)));
      const nv = rebuild(u8, v.vs, v.e, vf, vm);
      const em = new Map();
      em.set(v, lenField(2, nv));
      edits.set(x, lenField(3, rebuild(u8, x.vs, x.e, ef, em)));
    }
    const out = rebuild(u8, 0, u8.length, top, edits);
    if (!out) return null;
    return gz ? gzip(out) : out;
  }

  function doneBinary(r) {
    if (!r) { $done({}); return; }
    const isQX = typeof $task !== "undefined";
    $done(isQX ? { bodyBytes: toBuf(r) } : { body: r });
  }

  function main() {
    if (typeof $response === "undefined" || !$response) { $done({}); return; }
    const rawResp = $response.bodyBytes !== undefined ? $response.bodyBytes : $response.body;
    const b = toU8(rawResp);
    if (!b || b.length < 16) { $done({}); return; }
    const url = ($request && $request.url) || "";
    const host = (url.split("/")[2] || "").split(":")[0];
    let r = null;
    try {
      if (host === "i.video.qq.com") r = onTrpcResponse(b);
      else if (host === "iacc.qq.com") r = onJce(b);
      else if (host === "bypass.video.qq.com") r = onRawPbResponse(b);
      else if (host === "config.ab.qq.com") {
        const hs = ($request && $request.headers) || {};
        let ua = "";
        for (const hk of Object.keys(hs)) { if (hk.toLowerCase() === "user-agent") { ua = String(hs[hk] || ""); break; } }
        if (!ua || /live4iphone|qqlive/i.test(ua)) r = onAbConfig(b);
      }
      doneBinary(r);
    } catch (e) {
      console.log("txvideo-ipad-clean: " + e);
      $done({});
    }
  }
  main();
})();
