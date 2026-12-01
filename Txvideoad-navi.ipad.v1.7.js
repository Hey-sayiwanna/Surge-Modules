/* Txvideoad-navi.ipad.v1.7.js：识别底栏包 getNaviPage 并打标记，让它绕开响应脚本队列（engine=jsc，只读请求头，不改请求体） */
(() => {
  const NEEDLE = "/trpc.multi_vector_layout.mvl_controller.MVLNavigationService/getNaviPage";
  const r = typeof $request !== "undefined" ? $request : null;
  const raw = r ? (r.body !== undefined ? r.body : r.bodyBytes) : null;
  const b = raw instanceof Uint8Array ? raw : (raw instanceof ArrayBuffer ? new Uint8Array(raw) : null);
  if (!b || b.length < 32 || b[0] !== 0x09 || b[1] !== 0x30) { $done({}); return; }
  const he = Math.min(b.length, 16 + ((b[8] << 8) | b[9]));
  let p = 16;
  function rv() {
    let x = 0, m = 1, c;
    do { if (p >= he || m > 72057594037927936) return -1; c = b[p++]; x += (c & 127) * m; m *= 128; } while (c & 128);
    return x;
  }
  while (p < he) {
    const k = rv();
    if (k < 8) break;
    const f = Math.floor(k / 8), w = k % 8;
    if (w === 0) { if (rv() < 0) break; }
    else if (w === 1) p += 8;
    else if (w === 5) p += 4;
    else if (w === 2) {
      const l = rv();
      if (l < 0 || p + l > he) break;
      if (f === 7) {
        if (l === NEEDLE.length) {
          let i = 0;
          while (i < l && b[p + i] === NEEDLE.charCodeAt(i)) i++;
          if (i === l) { $done({ url: r.url.split("?")[0] + "?tvskip=1" }); return; }
        }
        break;
      }
      p += l;
    } else break;
  }
  $done({});
})();
