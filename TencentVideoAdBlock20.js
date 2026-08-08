const TAG = '[TencentVideo-Test20]';
const MAX_DEPTH = 14;
const MAX_CANDIDATE_BYTES = 96 * 1024;

function asciiBytes(s) {
  const a = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 0xff;
  return a;
}

const M = {
  adFeedInfo: asciiBytes('type.googleapis.com/com.tencent.qqlive.protocol.pb.AdFeedInfo'),
  adFocusPoster: asciiBytes('type.googleapis.com/com.tencent.qqlive.protocol.pb.AdFocusPoster'),
  adFeedVideoPoster: asciiBytes('type.googleapis.com/com.tencent.qqlive.protocol.pb.AdFeedVideoPoster'),
  insertMix: asciiBytes('_ad_insert_mix_block'),
  modAdFeed: asciiBytes('mod_adfeed')
};

function containsBytes(buf, needle) {
  if (!buf || !needle || needle.length === 0 || buf.length < needle.length) return false;
  const first = needle[0];
  outer: for (let i = 0, last = buf.length - needle.length; i <= last; i++) {
    if (buf[i] !== first) continue;
    for (let j = 1; j < needle.length; j++) {
      if (buf[i + j] !== needle[j]) continue outer;
    }
    return true;
  }
  return false;
}

function classifyAdContainer(payload) {
  if (payload.length < 64 || payload.length > MAX_CANDIDATE_BYTES) return null;
  if (!containsBytes(payload, M.adFeedInfo)) return null;

  const focus = containsBytes(payload, M.insertMix) && containsBytes(payload, M.adFocusPoster);
  if (focus) return 'focus';

  const feed = containsBytes(payload, M.modAdFeed) && containsBytes(payload, M.adFeedVideoPoster);
  if (feed) return 'feed';

  return null;
}

function readVarint(buf, pos, end) {
  let value = 0;
  let mul = 1;
  let p = pos;
  for (let i = 0; i < 10 && p < end; i++) {
    const b = buf[p++];
    if (i < 8) value += (b & 0x7f) * mul;
    if ((b & 0x80) === 0) return { value, next: p };
    mul *= 128;
  }
  return null;
}

function skipVarint(buf, pos, end) {
  let p = pos;
  for (let i = 0; i < 10 && p < end; i++) {
    if ((buf[p++] & 0x80) === 0) return p;
  }
  return -1;
}

function parseMessage(buf) {
  const fields = [];
  let p = 0;
  const end = buf.length;

  while (p < end) {
    const start = p;
    const key = readVarint(buf, p, end);
    if (!key || key.value === 0) return null;
    p = key.next;
    const fieldNo = Math.floor(key.value / 8);
    const wire = key.value & 7;
    if (fieldNo <= 0) return null;

    if (wire === 0) {
      const n = skipVarint(buf, p, end);
      if (n < 0) return null;
      p = n;
      fields.push({ start, end: p, wire, fieldNo });
    } else if (wire === 1) {
      if (p + 8 > end) return null;
      p += 8;
      fields.push({ start, end: p, wire, fieldNo });
    } else if (wire === 2) {
      const len = readVarint(buf, p, end);
      if (!len || !Number.isFinite(len.value) || len.value < 0) return null;
      const payloadStart = len.next;
      const payloadEnd = payloadStart + len.value;
      if (payloadEnd > end) return null;
      p = payloadEnd;
      fields.push({ start, end: p, wire, fieldNo, keyEnd: key.next, payloadStart, payloadEnd });
    } else if (wire === 5) {
      if (p + 4 > end) return null;
      p += 4;
      fields.push({ start, end: p, wire, fieldNo });
    } else {
      return null;
    }
  }

  return p === end ? fields : null;
}

function encodeVarint(n) {
  const out = [];
  let v = Math.floor(n);
  do {
    let b = v % 128;
    v = Math.floor(v / 128);
    if (v > 0) b |= 0x80;
    out.push(b);
  } while (v > 0);
  return Uint8Array.from(out);
}

function concat(parts, total) {
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

let removedFocus = 0;
let removedFeed = 0;
let removedBytes = 0;
let parseVisits = 0;

function transformMessage(buf, depth) {
  if (depth > MAX_DEPTH || buf.length < 2) return { buf, changed: false };

  const fields = parseMessage(buf);
  if (!fields) return { buf, changed: false };
  parseVisits++;

  const parts = [];
  let total = 0;
  let changed = false;

  for (const f of fields) {
    if (f.wire !== 2) {
      const raw = buf.subarray(f.start, f.end);
      parts.push(raw);
      total += raw.length;
      continue;
    }

    const payload = buf.subarray(f.payloadStart, f.payloadEnd);
    const nestedFields = payload.length >= 2 ? parseMessage(payload) : null;
    const kind = nestedFields ? classifyAdContainer(payload) : null;

    if (kind) {
      changed = true;
      removedBytes += (f.end - f.start);
      if (kind === 'focus') removedFocus++;
      if (kind === 'feed') removedFeed++;
      console.log(`${TAG} REMOVE kind=${kind} depth=${depth} field=${f.fieldNo} bytes=${f.end - f.start}`);
      continue;
    }

    let child = { buf: payload, changed: false };
    if (nestedFields && depth < MAX_DEPTH) child = transformMessage(payload, depth + 1);

    if (!child.changed) {
      const raw = buf.subarray(f.start, f.end);
      parts.push(raw);
      total += raw.length;
      continue;
    }

    changed = true;
    const keyBytes = buf.subarray(f.start, f.keyEnd);
    const lenBytes = encodeVarint(child.buf.length);
    parts.push(keyBytes, lenBytes, child.buf);
    total += keyBytes.length + lenBytes.length + child.buf.length;
  }

  if (!changed) return { buf, changed: false };
  return { buf: concat(parts, total), changed: true };
}

(function main() {
  try {
    let body = $response.body;
    if (!(body instanceof Uint8Array)) {
      console.log(`${TAG} SKIP body-not-binary type=${typeof body}`);
      $done({});
      return;
    }

    const before = body.length;
    const result = transformMessage(body, 0);

    console.log(`${TAG} SUMMARY before=${before} after=${result.buf.length} focus=${removedFocus} feed=${removedFeed} removedBytes=${removedBytes} parseVisits=${parseVisits} changed=${result.changed ? 1 : 0}`);

    if (!result.changed) {
      $done({});
      return;
    }

    $done({ body: result.buf });
  } catch (e) {
    console.log(`${TAG} ERROR ${e && e.stack ? e.stack : e}`);
    $done({});
  }
})();
