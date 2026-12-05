"use strict";
(() => {
  // server/src/core/flv.ts
  function flvCodecs(b, ended) {
    const MAX = 1 << 18;
    const need = (n) => b.length >= n ? null : ended || b.length >= MAX ? "none" : "more";
    const u24 = (i) => b[i] << 16 | b[i + 1] << 8 | b[i + 2];
    const u32 = (i) => (b[i] << 24 >>> 0) + u24(i + 1);
    let w = need(13);
    if (w) return w === "more" ? w : null;
    if (b[0] !== 70 || b[1] !== 76 || b[2] !== 86) return null;
    const p = u32(5) + 4;
    if (w = need(p + 11)) return w === "more" ? w : null;
    if (b[p] !== 18) return null;
    const size = u24(p + 1);
    if (w = need(p + 11 + size + 4)) return w === "more" ? w : null;
    const meta = amf0Keys(b.subarray(p + 11, p + 11 + size));
    if (!meta || meta.keys.has("videocodecid")) return null;
    let video = -1;
    let audio = -1;
    for (let q = p + 11 + size + 4; video < 0 || audio < 0; ) {
      if (w = need(q + 12)) {
        if (w === "more") return w;
        break;
      }
      if (b[q] === 9 && video < 0) video = b[q + 11] & 15;
      if (b[q] === 8 && audio < 0) audio = b[q + 11] >> 4;
      q += 11 + u24(q + 1) + 4;
    }
    if (video < 0) return null;
    const add = [["videocodecid", video]];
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
    nb.set(body.subarray(0, meta.end - 3));
    let o = meta.end - 3;
    for (const e of pairs) {
      nb.set(e, o);
      o += e.length;
    }
    nb.set(body.subarray(meta.end - 3), o);
    if (meta.ecma >= 0) new DataView(nb.buffer).setUint32(meta.ecma + 1, u32(p + 11 + meta.ecma + 1) + add.length >>> 0);
    const rest = b.subarray(p + 11 + size + 4);
    const out = new Uint8Array(p + 11 + nb.length + 4 + rest.length);
    out.set(b.subarray(0, p));
    out.set(b.subarray(p, p + 11), p);
    out[p + 1] = nb.length >> 16 & 255;
    out[p + 2] = nb.length >> 8 & 255;
    out[p + 3] = nb.length & 255;
    out.set(nb, p + 11);
    new DataView(out.buffer).setUint32(p + 11 + nb.length, nb.length + 11);
    out.set(rest, p + 11 + nb.length + 4);
    return out;
  }
  function amf0Keys(b) {
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const str = (i2, n) => String.fromCharCode(...b.subarray(i2, i2 + n));
    let i = 0;
    const skip = (j) => {
      const t = b[j++];
      if (t === 0) return j + 8;
      if (t === 1) return j + 1;
      if (t === 2) return j + 2 + dv.getUint16(j);
      if (t === 12) return j + 4 + dv.getUint32(j);
      if (t === 5 || t === 6) return j;
      if (t === 11) return j + 10;
      if (t === 3 || t === 8) {
        if (t === 8) j += 4;
        for (; ; ) {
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
      const keys = /* @__PURE__ */ new Set();
      let j = i + 1 + (t === 8 ? 4 : 0);
      for (; ; ) {
        const n = dv.getUint16(j);
        if (n === 0 && b[j + 2] === 9) return { keys, end: j + 3, ecma };
        keys.add(str(j + 2, n));
        j = skip(j + 2 + n);
      }
    } catch {
      return null;
    }
  }

  // server/src/core/mirrorPath.ts
  var SAFE_PATH = "/-_.~!$'()+,;=@";
  var SAFE_QUERY = "-_.~=&";
  var QUERY_MARK = "%3F";
  var encoder = new TextEncoder();
  var decoder = new TextDecoder("utf-8", { fatal: false });
  function isUnreserved(b) {
    return b >= 48 && b <= 57 || b >= 65 && b <= 90 || b >= 97 && b <= 122 || b === 95 || b === 46 || b === 45 || b === 126;
  }
  function quote(s, safe) {
    let out = "";
    for (const b of encoder.encode(s)) {
      const c = String.fromCharCode(b);
      out += isUnreserved(b) || b < 128 && safe.includes(c) ? c : "%" + b.toString(16).toUpperCase().padStart(2, "0");
    }
    return out;
  }
  function unquote(s) {
    if (!s.includes("%")) return s;
    let out = "";
    let i = 0;
    while (i < s.length) {
      if (s[i] === "%" && /^[0-9a-fA-F]{2}$/.test(s.slice(i + 1, i + 3))) {
        const bytes = [];
        while (s[i] === "%" && /^[0-9a-fA-F]{2}$/.test(s.slice(i + 1, i + 3))) {
          bytes.push(parseInt(s.slice(i + 1, i + 3), 16));
          i += 3;
        }
        out += decoder.decode(new Uint8Array(bytes));
      } else {
        out += s[i++];
      }
    }
    return out;
  }
  function split(url) {
    if (!url.includes("://")) url = "http://" + url;
    const m = /^([a-zA-Z][a-zA-Z0-9+.-]*):\/\/([^/?#]*)([^?#]*)(?:\?([^#]*))?/.exec(url);
    if (!m) throw new Error(`not a URL: ${url}`);
    const [, scheme, netloc, path, query = ""] = m;
    const hostport = netloc.includes("@") ? netloc.slice(netloc.lastIndexOf("@") + 1) : netloc;
    const pm = /^(\[[^\]]*\]|[^:]*)(?::(\d*))?$/.exec(hostport);
    const host = (pm?.[1] ?? hostport).toLowerCase();
    const port = pm?.[2] ? Number(pm[2]) : null;
    return { scheme: scheme.toLowerCase(), host, port, path, query };
  }
  function normpath(p) {
    const out = [];
    for (const seg of p.split("/")) {
      if (seg === "" || seg === ".") continue;
      if (seg === "..") out.pop();
      else out.push(seg);
    }
    return "/" + out.join("/");
  }
  function cleanPath(raw) {
    let path = unquote(raw || "/");
    const trailing = path.endsWith("/");
    path = normpath(path.replace(/\\/g, "/"));
    if (trailing && !path.endsWith("/")) path += "/";
    return quote(path, SAFE_PATH);
  }
  function normalizeUrl(url) {
    const u = split(url);
    let host = u.host;
    if (u.port && !(u.scheme === "http" && u.port === 80 || u.scheme === "https" && u.port === 443)) {
      host += `:${u.port}`;
    }
    let out = `http://${host}${cleanPath(u.path)}`;
    if (u.query) out += "?" + u.query;
    return out;
  }
  function urlToRelpath(url) {
    const u = split(normalizeUrl(url));
    const host = u.port ? `${u.host}_${u.port}` : u.host;
    let path = u.path;
    if (path.endsWith("/")) path += "index.html";
    let rel = host + path;
    if (u.query) rel += QUERY_MARK + quote(u.query, SAFE_QUERY);
    return rel;
  }
  function staticName(relpath) {
    return relpath.replace(/%/g, "~");
  }
  function withoutQuery(relpath) {
    const i = relpath.indexOf(QUERY_MARK);
    return i < 0 ? relpath : relpath.slice(0, i);
  }
  var TYPES = {
    swf: "application/x-shockwave-flash",
    xml: "text/xml; charset=utf-8",
    html: "text/html; charset=utf-8",
    htm: "text/html; charset=utf-8",
    js: "text/javascript; charset=utf-8",
    mjs: "text/javascript; charset=utf-8",
    css: "text/css; charset=utf-8",
    json: "application/json; charset=utf-8",
    txt: "text/plain; charset=utf-8",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    mp3: "audio/mpeg",
    wav: "audio/wav",
    flv: "video/x-flv",
    mp4: "video/mp4",
    webm: "video/webm",
    wasm: "application/wasm",
    ico: "image/x-icon"
  };
  function contentType(relpath) {
    const name = withoutQuery(relpath);
    const ext = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
    return TYPES[ext] ?? "application/octet-stream";
  }

  // server/src/browser/sw.ts
  var params = new URL(self.location.href).searchParams;
  var HOSTS = new Set((params.get("hosts") ?? "www.9aola.com,web.9aola.com,login.9aola.com,service.9aola.com,aola.100bt.com,www.100bt.com,service-aola.100bt.com,img2.a0bi.com,img3.a0bi.com").split(","));
  var ROOTS = (params.get("mirror") ?? "./mirror/").split(",").filter(Boolean).map((r) => new URL(r, self.location.href).href);
  var ORIGINAL = new URL("./__original", self.location.href).href;
  var INDEX = params.get("index") ? new URL(params.get("index"), self.location.href).href : "";
  var BUILD = params.get("build") ?? "";
  var VERSION = BUILD ? `?v=${encodeURIComponent(BUILD)}` : "";
  var listed = null;
  function index() {
    listed ??= INDEX ? fetch(INDEX + VERSION).then((r) => r.ok ? r.json() : null).then((l) => l ? new Set(l) : null).catch(() => null) : Promise.resolve(null);
    return listed;
  }
  self.addEventListener("install", () => void self.skipWaiting());
  self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
  self.addEventListener("message", (e) => {
    if (e.data === "aola-claim") e.waitUntil(self.clients.claim());
  });
  self.addEventListener("fetch", (event) => {
    const url = new URL(event.request.url);
    if (HOSTS.has(url.hostname)) {
      event.respondWith(fromMirror(event.request));
      return;
    }
    if (url.pathname.startsWith("/__api/")) return;
    if (url.origin !== self.location.origin && /^https?:$/.test(url.protocol)) event.respondWith(missing(event.request.url));
  });
  var fileUrl = (root, rel) => root + rel.replace(/%/g, "%25");
  function respond(res, rel) {
    const headers = new Headers(res.headers);
    headers.set("Access-Control-Allow-Origin", "*");
    headers.set("Content-Type", contentType(rel));
    return new Response(res.body, { status: res.status, headers });
  }
  var isFlv = (rel) => withoutQuery(rel).toLowerCase().endsWith(".flv");
  async function getFile(url, rel, range) {
    const res = await fetch(url, range ? { headers: { Range: range } } : void 0).catch(() => null);
    return res?.ok && res.body && res.status === 200 && isFlv(rel) ? withVideoCodec(res) : res;
  }
  async function withVideoCodec(res) {
    const reader = res.body.getReader();
    let head = new Uint8Array(0);
    let ended = false;
    let fixed = null;
    try {
      for (; ; ) {
        const r = flvCodecs(head, ended);
        if (r !== "more") {
          fixed = r;
          break;
        }
        const c = await reader.read();
        if (c.done) ended = true;
        else {
          const next = new Uint8Array(head.length + c.value.length);
          next.set(head);
          next.set(c.value, head.length);
          head = next;
        }
      }
    } catch {
      return new Response(null, { status: 502 });
    }
    const first = fixed ?? head;
    const body = new ReadableStream({
      start(c) {
        if (first.length) c.enqueue(first);
        if (ended) c.close();
      },
      async pull(c) {
        try {
          const r = await reader.read();
          if (r.done) c.close();
          else c.enqueue(r.value);
        } catch (e) {
          c.error(e);
        }
      },
      cancel(reason) {
        return reader.cancel(reason);
      }
    });
    const headers = new Headers(res.headers);
    const len = Number(headers.get("Content-Length"));
    if (len > 0) headers.set("Content-Length", String(len + first.length - head.length));
    else headers.delete("Content-Length");
    return new Response(body, { status: res.status, statusText: res.statusText, headers });
  }
  var CROSSDOMAIN = '<?xml version="1.0"?><cross-domain-policy><allow-access-from domain="*" to-ports="*"/></cross-domain-policy>';
  var missing = (url) => {
    console.warn("[aola-sw] not in mirror:", url);
    return new Response(`not in mirror: ${url}
`, { status: 404, headers: { "Access-Control-Allow-Origin": "*" } });
  };
  async function fromMirror(req) {
    const rel = urlToRelpath(req.url);
    const files = await index();
    if (files) {
      const hit = [rel, withoutQuery(rel)].find((c) => files.has(c));
      if (hit) {
        const res = await getFile(ROOTS[0] + encodeURI(staticName(hit)) + VERSION, hit, req.headers.get("Range"));
        if (res?.ok) return respond(res, hit);
      }
      if (withoutQuery(rel).endsWith("/crossdomain.xml")) {
        return new Response(CROSSDOMAIN, { headers: { "Content-Type": "text/xml", "Access-Control-Allow-Origin": "*" } });
      }
      return missing(req.url);
    }
    for (const root of ROOTS) {
      for (const candidate of /* @__PURE__ */ new Set([rel, withoutQuery(rel)])) {
        const res = await getFile(fileUrl(root, candidate), candidate, null);
        if (res?.ok) return respond(res, candidate);
      }
    }
    const body = req.method === "GET" || req.method === "HEAD" ? void 0 : await req.arrayBuffer();
    const fallback = await fetch(`${ORIGINAL}?url=${encodeURIComponent(req.url)}`, {
      method: req.method,
      headers: req.headers,
      body
    }).catch(() => null);
    if (fallback && fallback.status !== 404) {
      const headers = new Headers(fallback.headers);
      headers.set("Access-Control-Allow-Origin", "*");
      return new Response(fallback.body, { status: fallback.status, headers });
    }
    return missing(req.url);
  }
})();
