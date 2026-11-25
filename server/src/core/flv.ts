// The head of a Flash video (FLV) for Ruffle: videocodecid added to an onMetaData that lacks it.
//
// Ruffle shows no picture for an FLV whose onMetaData has no videocodecid, its sound playing on:
// 218 of the 229 videos of 奥拉星's site in the 百田大剧场 (metadata creationdate, duration,
// framerate, width, height, lastkeyframetimestamp, lasttimestamp). The service worker (sw.ts)
// passes the first bytes of each FLV it serves through flvCodecs, so the files in game/ stay as
// 百田's CDN had them.

/** The head of an FLV with videocodecid added to its onMetaData; null when it needs none; "more" for more bytes. */
export function flvCodecs(b: Uint8Array, ended: boolean): Uint8Array | null | "more" {
  const MAX = 1 << 18;
  const need = (n: number) => (b.length >= n ? null : ended || b.length >= MAX ? "none" : "more");
  const u24 = (i: number) => (b[i] << 16) | (b[i + 1] << 8) | b[i + 2];
  const u32 = (i: number) => ((b[i] << 24) >>> 0) + u24(i + 1);
  let w = need(13);
  if (w) return w === "more" ? w : null;
  if (b[0] !== 0x46 || b[1] !== 0x4c || b[2] !== 0x56) return null;
  const p = u32(5) + 4;
  if ((w = need(p + 11))) return w === "more" ? w : null;
  if (b[p] !== 18) return null;
  const size = u24(p + 1);
  if ((w = need(p + 11 + size + 4))) return w === "more" ? w : null;
  const meta = amf0Keys(b.subarray(p + 11, p + 11 + size));
  if (!meta || meta.keys.has("videocodecid")) return null;
  // The codecs of the first video and audio tags after it.
  let video = -1;
  let audio = -1;
  for (let q = p + 11 + size + 4; video < 0 || audio < 0; ) {
    if ((w = need(q + 12))) {
      if (w === "more") return w;
      break;
    }
    if (b[q] === 9 && video < 0) video = b[q + 11] & 15;
    if (b[q] === 8 && audio < 0) audio = b[q + 11] >> 4;
    q += 11 + u24(q + 1) + 4;
  }
  if (video < 0) return null;
  const add: [string, number][] = [["videocodecid", video]];
  if (audio >= 0 && !meta.keys.has("audiocodecid")) add.push(["audiocodecid", audio]);
  const pairs = add.map(([k, v]) => {
    const e = new Uint8Array(2 + k.length + 9);
    const dv = new DataView(e.buffer);
    dv.setUint16(0, k.length);
    for (let i = 0; i < k.length; i++) e[2 + i] = k.charCodeAt(i);
    e[2 + k.length] = 0;
    dv.setFloat64(3 + k.length, v);
    return e;
  });
  const extra = pairs.reduce((n, e) => n + e.length, 0);
  const body = b.subarray(p + 11, p + 11 + size);
  const nb = new Uint8Array(size + extra);
  // The pairs go before the value's end marker (00 00 09); an ECMA array counts them.
  nb.set(body.subarray(0, meta.end - 3));
  let o = meta.end - 3;
  for (const e of pairs) {
    nb.set(e, o);
    o += e.length;
  }
  nb.set(body.subarray(meta.end - 3), o);
  if (meta.ecma >= 0) new DataView(nb.buffer).setUint32(meta.ecma + 1, (u32(p + 11 + meta.ecma + 1) + add.length) >>> 0);
  const rest = b.subarray(p + 11 + size + 4);
  const out = new Uint8Array(p + 11 + nb.length + 4 + rest.length);
  out.set(b.subarray(0, p));
  out.set(b.subarray(p, p + 11), p);
  out[p + 1] = (nb.length >> 16) & 255;
  out[p + 2] = (nb.length >> 8) & 255;
  out[p + 3] = nb.length & 255;
  out.set(nb, p + 11);
  new DataView(out.buffer).setUint32(p + 11 + nb.length, nb.length + 11);
  out.set(rest, p + 11 + nb.length + 4);
  return out;
}

/** The keys of an onMetaData body, where its value ends, and where its ECMA array's count is (-1: an object). */
function amf0Keys(b: Uint8Array): { keys: Set<string>; end: number; ecma: number } | null {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const str = (i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));
  let i = 0;
  // A value; returns where it ends.
  const skip = (j: number): number => {
    const t = b[j++];
    if (t === 0) return j + 8;
    if (t === 1) return j + 1;
    if (t === 2) return j + 2 + dv.getUint16(j);
    if (t === 12) return j + 4 + dv.getUint32(j);
    if (t === 5 || t === 6) return j;
    if (t === 11) return j + 10;
    if (t === 3 || t === 8) {
      if (t === 8) j += 4;
      for (;;) {
        const n = dv.getUint16(j);
        if (n === 0 && b[j + 2] === 9) return j + 3;
        j = skip(j + 2 + n);
      }
    }
    if (t === 10) {
      let n = dv.getUint32(j);
      j += 4;
      while (n-- > 0) j = skip(j);
      return j;
    }
    throw new Error("amf0 " + t);
  };
  try {
    if (b[0] !== 2 || str(3, dv.getUint16(1)) !== "onMetaData") return null;
    i = 3 + dv.getUint16(1);
    const t = b[i];
    if (t !== 3 && t !== 8) return null;
    const ecma = t === 8 ? i : -1;
    const keys = new Set<string>();
    let j = i + 1 + (t === 8 ? 4 : 0);
    for (;;) {
      const n = dv.getUint16(j);
      if (n === 0 && b[j + 2] === 9) return { keys, end: j + 3, ecma };
      keys.add(str(j + 2, n));
      j = skip(j + 2 + n);
    }
  } catch {
    return null;
  }
}
