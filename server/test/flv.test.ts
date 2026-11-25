import assert from "node:assert/strict";
import { test } from "node:test";
import { flvCodecs } from "../src/core/flv.ts";

// AMF0 pieces.
const str = (s: string) => [2, s.length >> 8, s.length & 255, ...Buffer.from(s, "latin1")];
const key = (s: string) => [s.length >> 8, s.length & 255, ...Buffer.from(s, "latin1")];
const num = (n: number) => {
  const b = Buffer.alloc(9);
  b[0] = 0;
  b.writeDoubleBE(n, 1);
  return [...b];
};
const ecma = (pairs: [string, number[]][]) => [8, 0, 0, 0, pairs.length, ...pairs.flatMap(([k, v]) => [...key(k), ...v]), 0, 0, 9];
const tag = (type: number, body: number[], ts = 0) => {
  const n = body.length;
  return [type, (n >> 16) & 255, (n >> 8) & 255, n & 255, ts >> 16 & 255, ts >> 8 & 255, ts & 255, 0, 0, 0, 0, ...body, ...[24, 16, 8, 0].map((s) => ((n + 11) >>> s) & 255)];
};
const flv = (...tags: number[][]) => new Uint8Array([0x46, 0x4c, 0x56, 1, 5, 0, 0, 0, 9, 0, 0, 0, 0, ...tags.flat()]);

/** The tags of an FLV: [type, body] in order, each size checked against its PreviousTagSize. */
function tags(b: Uint8Array): [number, Uint8Array][] {
  const out: [number, Uint8Array][] = [];
  for (let p = 13; p + 11 <= b.length; ) {
    const n = (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3];
    const back = Buffer.from(b.subarray(p + 11 + n, p + 15 + n)).readUInt32BE(0);
    assert.equal(back, n + 11, "PreviousTagSize");
    out.push([b[p], b.subarray(p + 11, p + 11 + n)]);
    p += 15 + n;
  }
  return out;
}

// A video of 奥拉星's site: creationdate, duration … and no codecs; VP6 (4) and MP3 (2).
const META = tag(18, [...str("onMetaData"), ...ecma([["creationdate", str("Thu Mar 22 10:10:01 2012\n")], ["duration", num(52.24)], ["width", num(640)], ["height", num(480)]])]);
const VIDEO = tag(9, [0x14, 0x00, 0x78, 1, 2, 3]);
const AUDIO = tag(8, [0x2b, 0xff, 0xf3, 9]);

test("flvCodecs: videocodecid and audiocodecid are added to metadata that lack them; the rest is the same", () => {
  const src = flv(META, VIDEO, AUDIO, tag(9, [0x24, 0, 0xf8], 40));
  const out = flvCodecs(src, true);
  assert.ok(out instanceof Uint8Array);
  const t = tags(out);
  assert.deepEqual(t.map(([k]) => k), [18, 9, 8, 9]);
  const meta = Buffer.from(t[0][1]);
  assert.equal(meta.readUInt32BE(14), 6, "the ECMA array counts the two pairs");
  for (const [k, v] of [["videocodecid", 4], ["audiocodecid", 2]] as const) {
    const at = meta.indexOf(Buffer.from(k, "latin1"));
    assert.ok(at > 0, k);
    assert.equal(meta[at + k.length], 0);
    assert.equal(meta.readDoubleBE(at + k.length + 1), v);
  }
  assert.ok(meta.includes(Buffer.from("creationdate")));
  assert.deepEqual([...meta.subarray(meta.length - 3)], [0, 0, 9]);
  // Everything after the metadata as it was.
  const rest = src.subarray(13 + META.length);
  assert.deepEqual(out.subarray(out.length - rest.length), rest);
});

test("flvCodecs: nothing to do for metadata with videocodecid, a file not FLV, or none in the head", () => {
  const full = tag(18, [...str("onMetaData"), ...ecma([["duration", num(158)], ["videocodecid", num(4)], ["audiocodecid", num(2)]])]);
  assert.equal(flvCodecs(flv(full, VIDEO, AUDIO), true), null);
  assert.equal(flvCodecs(new Uint8Array(Buffer.from("not a video at all")), true), null);
  assert.equal(flvCodecs(flv(VIDEO, AUDIO), true), null);
  // No video tag at all: left alone.
  assert.equal(flvCodecs(flv(META, AUDIO), true), null);
});

test("flvCodecs: asks for more bytes until the first video and audio tags are in", () => {
  const src = flv(META, VIDEO, AUDIO);
  assert.equal(flvCodecs(src.subarray(0, 10), false), "more");
  assert.equal(flvCodecs(src.subarray(0, 13 + META.length - 2), false), "more");
  assert.equal(flvCodecs(src.subarray(0, 13 + META.length + 5), false), "more");
  // At the end of the file with the video tag only: videocodecid alone.
  const cut = flvCodecs(flv(META, VIDEO), true);
  assert.ok(cut instanceof Uint8Array);
  const meta = Buffer.from(tags(cut)[0][1]);
  assert.ok(meta.includes(Buffer.from("videocodecid")));
  assert.ok(!meta.includes(Buffer.from("audiocodecid")));
});

test("flvCodecs: an object (not an ECMA array) of metadata", () => {
  const obj = tag(18, [...str("onMetaData"), 3, ...key("duration"), ...num(10), 0, 0, 9]);
  const out = flvCodecs(flv(obj, AUDIO, VIDEO), true);
  assert.ok(out instanceof Uint8Array);
  const meta = Buffer.from(tags(out)[0][1]);
  const at = meta.indexOf(Buffer.from("videocodecid"));
  assert.equal(meta.readDoubleBE(at + 13), 4);
});
