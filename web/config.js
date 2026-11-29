// Front-end settings for the winter 2012/13 client (copied into dist/ by the build).
window.AOLA_CONFIG = {
  // Entry SWF at its ORIGINAL URL; the service worker serves it from files/.
  // The winter 2012/13 client (manifest release 2013-01-25) lived on www.9aola.com;
  // play.html there embedded start.swf with this version stamp.
  bootUrl: "http://www.9aola.com/start.swf?120830",
  // Extra FlashVars from the captured play page's <embed>/<object>.
  flashvars: {},
  // The original play page's scripts (served from the mirror). They provide the
  // functions the client calls through ExternalInterface: getQS, isReg, getU, ...
  pageScripts: ["http://www.9aola.com/qs.js?20100929", "http://www.9aola.com/js/aola.js?20121227"],
  // The play page embedded the movie as id "myFlash" / name "myFlashEmbed".
  playerId: "myFlash",
  // Base for relative loads, as on the original page.
  base: "http://www.9aola.com/",
  // Original stage size (check the captured page; many games of the era used 960x560).
  width: 960,
  height: 560,

  // Hosts the service worker answers from the mirror (img2/img3.a0bi.com: the 百田大剧场's videos of
  // 奥拉星's site; video2.yxhhdl.com: 4399's; kept in game/, tools/theatre.py).
  hosts: ["www.9aola.com", "web.9aola.com", "login.9aola.com", "service.9aola.com", "aola.100bt.com", "www.100bt.com", "service-aola.100bt.com", "img2.a0bi.com", "img3.a0bi.com", "video2.yxhhdl.com"],
  // Where the game files are, relative to this page: the static build puts
  // them under files/ and lists them in files/index.json (scripts/build-static.mjs).
  mirror: "files/",
  index: "files/index.json",
  // An exported mod's build (tools/mod-sdk/export.mjs writes it, from what the export holds): its
  // files and scripts are asked for with it (…?v=<build>), so a browser that kept the copies of an
  // earlier export takes the new ones. "" on the site (its servers say to check every file).
  build: "",

  // Game servers the 2012 client connects to (host and port as the client
  // sees them; read them from recon.md or the client's server-list response).
  sockets: [{ host: "127.0.0.1", port: 9339 }],
  // The rebuilt login connects to 127.0.0.1:9339 and speaks the 2013 protocol.
  protocol: "sfs2013",
  // "inpage": the emulator runs inside this page (fully offline, saves in IndexedDB).
  // "server": sockets go to the Node server's WebSocket bridge (/__socket/<port>).
  mode: "inpage",
  // A site made for one shared server (the split setup, docs/MULTIPLAYER.md): the start screen's
  // 服务器地址 starts as this ("" asks the player). Set it before npm run build.
  server: "",

  // A mod exported as a game of its own (tools/mod-sdk/export.mjs writes it): {mod: "x.swf" in
  // revival/mods/, name: shown as the page's title, player: the 奥拉's name}. The game skips its
  // start page and screens, starts the mod in the first room, and keeps only what the mod uses.
  // ?standalone=<mod>.swf plays one of the site's mods that way.
  standalone: (function () {
    var m = /[?&]standalone=([A-Za-z0-9_.-]+\.swf)(&|$)/.exec(location.search);
    return m ? { mod: m[1], player: "小奥拉" } : null;
  })(),

  // The game clock is the real time; ?date=2012-08-15 (or 2012-08-15T13:00, China time) starts it
  // at that day at each page load instead, for trying a day of the era. Stream framing as in
  // the Node server.
  date: (function () {
    var m = /[?&]date=(\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2})?)(&|$)/.exec(location.search);
    return m ? m[1] : "";
  })(),
  framing: "raw",
  // Every socket frame and the engine's log in the console: with ?verbose=1 (or ?dev=1, the
  // walk-throughs); else warnings only.
  verbose: /[?&](verbose|dev)=1(&|$)/.test(location.search),
};
