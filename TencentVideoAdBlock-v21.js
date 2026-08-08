/*
 * Tencent Video Protobuf Ad Block v21
 * Target: i.video.qq.com page/feed protobuf responses.
 * Strategy: schema-less protobuf wire parser; remove the smallest length-delimited
 * message that contains strong Tencent Video ad markers.
 *
 * Strong signatures confirmed from captured live4iphoneRel response:
 *   _ad_insert_mix_block + AdFeedInfo
 *   ad_block_*            + AdFeedInfo
 *   mod_adfeed            + AdFeedInfo / AdFeedVideoPoster
 *
 * It deliberately does NOT block qpic/gtimg media domains, so normal covers and
 * history thumbnails are left alone.
 */

const TAG = "TencentVideo-ProtobufAdBlock-v21";
const input = $response.body;

function log(msg) {
  console.log(`[${TAG}] ${msg}`);
}

function asciiBytes(str) {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
  return out;
}

const SIG = {
  insert: asciiBytes("_ad_insert_mix_block"),
  adBlock: asciiBytes("ad_block_"),
  modAdFeed: asciiBytes("mod_adfeed"),
  adFeedInfo: asciiBytes("com.tencent.qqlive.protocol.pb.AdFeedInfo"),
  adFocusPoster: asciiBytes("com.tencent.qqlive.protocol.pb.AdFocusPoster"),
  adFeedVideoPoster: asciiBytes("com.tencent.qqlive.protocol.pb.AdFeedVideoPoster")
};

function indexOfBytes(buf, needle, from = 0, to = buf.length) {
  if (!buf || !needle || needle.length === 0) return -1;
  const last = to - needle.length;
  outer: for (let i = from; i <= last; i++) {
    for (let j = 0; j < needle.length; j++) {
      if (buf[i + j] !== needle[j]) continue outer;
    }
    return i;
  }
  return -1;
}

function has(buf, needle, from = 0, to = buf.length) {
  return indexOfBytes(buf, needle, from, to) !== -1;
}

function hasPotentialAd(buf, from = 0, to = buf.length) {
  return (
    has(buf, SIG.insert, from, to) ||
    has(buf, SIG.adBlock, from, to) ||
    has(buf, SIG.modAdFeed, from, to) ||
    has(buf, SIG.adFeedInfo, from, to) ||
    has(buf, SIG.adFocusPoster, from, to) ||
    has(buf, SIG.adFeedVideoPoster, from, to)
  );
}

function isStrongAdMessage(buf, from = 0, to = buf.length) {
  const hasAdType =
    has(buf, SIG.adFeedInfo, from, to) ||
    has(buf, SIG.adFocusPoster, from, to) ||
    has(buf, SIG.adFeedVideoPoster, from, to);

  if (!hasAdType) return false;

  return (
    has(buf, SIG.insert, from, to) ||
    has(buf, SIG.adBlock, from, to) ||
    has(buf, SIG.modAdFeed, from, to)
  );
}

function readVarint(buf, pos, end) {
  let value = 0;
  let factor = 1;
  let p = pos;

  for (let i = 0; i < 10 && p < end; i++, p++) {
    const b = buf[p];
    value += (b & 0x7f) * factor;
    if ((b & 0x80) === 0) {
      return { ok: Number.isSafeInteger(value), value, next: p + 1 };
    }
    factor *= 128;
    if (!Number.isSafeInteger(value) || !Number.isSafeInteger(factor)) break;
  }

  return { ok: false, value: 0, next: pos };
}

function encodeVarint(value) {
  const arr = [];
  let n = value;
  while (n >= 128) {
    arr.push((n % 128) | 0x80);
    n = Math.floor(n / 128);
  }
  arr.push(n);
  return Uint8Array.from(arr);
}

function concatChunks(chunks, total) {
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

const LIMITS = {
  maxDepth: 24,
  maxVisits: 50000
};

let globalVisits = 0;

function sanitizeMessage(buf, start, end, depth) {
  if (depth > LIMITS.maxDepth) return { valid: false };
  if (start >= end) return { valid: true, bytes: new Uint8Array(0), removedBlocks: 0 };

  const chunks = [];
  let total = 0;
  let removedBlocks = 0;
  let pos = start;

  while (pos < end) {
    globalVisits++;
    if (globalVisits > LIMITS.maxVisits) return { valid: false };

    const fieldStart = pos;
    const tag = readVarint(buf, pos, end);
    if (!tag.ok || tag.value === 0) return { valid: false };

    const fieldNo = Math.floor(tag.value / 8);
    const wireType = tag.value & 7;
    if (fieldNo <= 0 || fieldNo > 536870911) return { valid: false };
    pos = tag.next;

    if (wireType === 0) {
      const v = readVarint(buf, pos, end);
      if (!v.ok) return { valid: false };
      pos = v.next;
      const raw = buf.subarray(fieldStart, pos);
      chunks.push(raw);
      total += raw.length;
      continue;
    }

    if (wireType === 1) {
      if (pos + 8 > end) return { valid: false };
      pos += 8;
      const raw = buf.subarray(fieldStart, pos);
      chunks.push(raw);
      total += raw.length;
      continue;
    }

    if (wireType === 5) {
      if (pos + 4 > end) return { valid: false };
      pos += 4;
      const raw = buf.subarray(fieldStart, pos);
      chunks.push(raw);
      total += raw.length;
      continue;
    }

    if (wireType === 3 || wireType === 4) return { valid: false };
    if (wireType !== 2) return { valid: false };

    const keyEnd = pos;
    const lenInfo = readVarint(buf, pos, end);
    if (!lenInfo.ok) return { valid: false };
    const len = lenInfo.value;
    const payloadStart = lenInfo.next;
    const payloadEnd = payloadStart + len;
    if (len < 0 || payloadEnd > end) return { valid: false };
    pos = payloadEnd;

    const potential = len >= 4 && hasPotentialAd(buf, payloadStart, payloadEnd);

    if (!potential) {
      const raw = buf.subarray(fieldStart, pos);
      chunks.push(raw);
      total += raw.length;
      continue;
    }

    const child = sanitizeMessage(buf, payloadStart, payloadEnd, depth + 1);

    if (child.valid && child.removedBlocks > 0) {
      const keyBytes = buf.subarray(fieldStart, keyEnd);
      const newLen = encodeVarint(child.bytes.length);
      chunks.push(keyBytes, newLen, child.bytes);
      total += keyBytes.length + newLen.length + child.bytes.length;
      removedBlocks += child.removedBlocks;
      continue;
    }

    if (isStrongAdMessage(buf, payloadStart, payloadEnd)) {
      removedBlocks += 1;
      log(`AD BLOCK FOUND depth=${depth} field=${fieldNo} bytes=${pos - fieldStart}`);
      continue;
    }

    const raw = buf.subarray(fieldStart, pos);
    chunks.push(raw);
    total += raw.length;
  }

  if (pos !== end) return { valid: false };
  return {
    valid: true,
    bytes: concatChunks(chunks, total),
    removedBlocks
  };
}

function be32(buf, off) {
  return (
    ((buf[off] * 0x1000000) >>> 0) +
    (buf[off + 1] << 16) +
    (buf[off + 2] << 8) +
    buf[off + 3]
  ) >>> 0;
}

function le32(buf, off) {
  return (
    buf[off] +
    (buf[off + 1] << 8) +
    (buf[off + 2] << 16) +
    ((buf[off + 3] * 0x1000000) >>> 0)
  ) >>> 0;
}

function u32be(value) {
  return Uint8Array.from([
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff
  ]);
}

function u32le(value) {
  return Uint8Array.from([
    value & 0xff,
    (value >>> 8) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 24) & 0xff
  ]);
}

function rewriteAtOffset(buf, offset, framing) {
  globalVisits = 0;
  const result = sanitizeMessage(buf, offset, buf.length, 0);
  if (!result.valid || result.removedBlocks <= 0) return null;

  let out;
  if (framing === "grpc5") {
    const head = new Uint8Array(5);
    head[0] = buf[0];
    head.set(u32be(result.bytes.length), 1);
    out = concatChunks([head, result.bytes], 5 + result.bytes.length);
  } else if (framing === "be4") {
    const head = u32be(result.bytes.length);
    out = concatChunks([head, result.bytes], 4 + result.bytes.length);
  } else if (framing === "le4") {
    const head = u32le(result.bytes.length);
    out = concatChunks([head, result.bytes], 4 + result.bytes.length);
  } else {
    const prefix = buf.subarray(0, offset);
    out = concatChunks([prefix, result.bytes], prefix.length + result.bytes.length);
  }

  return {
    out,
    removedBlocks: result.removedBlocks,
    visits: globalVisits,
    offset,
    framing
  };
}

function sanitizeBody(buf) {
  if (buf.length >= 5 && (buf[0] === 0 || buf[0] === 1) && be32(buf, 1) === buf.length - 5) {
    const r = rewriteAtOffset(buf, 5, "grpc5");
    if (r) return r;
  }

  if (buf.length >= 4 && be32(buf, 0) === buf.length - 4) {
    const r = rewriteAtOffset(buf, 4, "be4");
    if (r) return r;
  }
  if (buf.length >= 4 && le32(buf, 0) === buf.length - 4) {
    const r = rewriteAtOffset(buf, 4, "le4");
    if (r) return r;
  }

  let r = rewriteAtOffset(buf, 0, "plain");
  if (r) return r;

  const maxOffset = Math.min(32, buf.length - 1);
  for (let offset = 1; offset <= maxOffset; offset++) {
    r = rewriteAtOffset(buf, offset, "prefix");
    if (r) return r;
  }

  return null;
}

try {
  if (!(input instanceof Uint8Array)) {
    log(`SKIP body is not Uint8Array; type=${typeof input}. Check binary-body-mode=1.`);
    $done({});
  } else if (!hasPotentialAd(input)) {
    log(`PASS bytes=${input.length} no ad signature`);
    $done({});
  } else {
    const result = sanitizeBody(input);

    if (!result) {
      log(`NOCHANGE bytes=${input.length} signatures=yes parser=no-match`);
      $done({});
    } else {
      log(
        `SUMMARY before=${input.length} after=${result.out.length} ` +
        `removedBlocks=${result.removedBlocks} removedBytes=${input.length - result.out.length} ` +
        `parseVisits=${result.visits} offset=${result.offset} framing=${result.framing}`
      );
      $done({ body: result.out });
    }
  }
} catch (e) {
  log(`ERROR ${e && e.stack ? e.stack : e}`);
  $done({});
}
