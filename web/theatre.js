// 百田大剧场: the page functions the January 2013 client calls through
// ExternalInterface. The original page script (js/aola.js) put an iframe of
// 百田's video site over the game: showVideoPlayer (the theatre scene) its
// list of cartoons, showAnniversaryVideo the 奥拉星2周年 film,
// showWarTeamVideo the 战队 film. v.100bt.com is gone; these open the game's
// own theatre (control/TheatrePanel, which plays the surviving FLVs in
// Ruffle) through its revivalTheatre callback; 4399's MP4s it asks this page to
// play (playVideo). boot.js calls install() once the page scripts have loaded.
(() => {
  // Later: the call comes from inside the game, which cannot be called back into then.
  const tell = (film) =>
    setTimeout(() => {
      const p = window.aolaPlayer;
      try {
        if (p && typeof p.revivalTheatre === "function") p.revivalTheatre(film);
        else console.warn("[theatre] the game is not ready");
      } catch (e) {
        console.warn("[theatre]", e);
      }
    }, 0);

  // 4399's videos (MP4, which Ruffle's NetStream does not play): an HTML video over the theatre's
  // screen, (x, y, w, h) on the game's 960 × 560 stage. Its URL is the original (4399's CDN); the
  // service worker answers it from the mirror (config.js hosts), never from 4399.
  let shown = null;
  function playVideo(url, x, y, w, h) {
    stopVideo();
    const p = window.aolaPlayer;
    if (!p) return false;
    const r = p.getBoundingClientRect();
    // Letterboxed: the stage as large as fits, in the middle of the player.
    const k = Math.min(r.width / 960, r.height / 560);
    const ox = r.left + window.scrollX + (r.width - 960 * k) / 2;
    const oy = r.top + window.scrollY + (r.height - 560 * k) / 2;
    const v = document.createElement("video");
    v.src = url;
    v.controls = true;
    v.autoplay = true;
    v.playsInline = true;
    Object.assign(v.style, {
      position: "absolute", left: `${ox + x * k}px`, top: `${oy + y * k}px`, width: `${w * k}px`, height: `${h * k}px`,
      background: "#000", zIndex: 1000,
    });
    v.addEventListener("error", () => tell("videomissing"));
    document.body.appendChild(v);
    shown = v;
    return true;
  }
  function stopVideo() {
    if (!shown) return;
    try {
      shown.pause();
      shown.removeAttribute("src");
      shown.load();
    } catch (e) {}
    shown.remove();
    shown = null;
  }
  function toggleVideo() {
    if (!shown) return;
    if (shown.paused) shown.play().catch(() => {});
    else shown.pause();
  }
  /** "time,length,paused (1/0)" of the page's video, for the panel's bar. */
  function videoState() {
    if (!shown) return "";
    const d = Number.isFinite(shown.duration) ? shown.duration : 0;
    return `${shown.currentTime},${d},${shown.paused ? 1 : 0}`;
  }
  function seekVideo(t) {
    if (shown) shown.currentTime = Math.max(0, Number(t) || 0);
  }

  function install() {
    window.showVideoPlayer = () => tell("");
    window.showAnniversaryVideo = () => tell("anniversary2");
    window.showWarTeamVideo = () => tell("warteam");
    window.clearVideoPlayer = () => tell("close");
    window.clearDiv = () => tell("close");
  }

  window.AolaTheatre = { install, playVideo, stopVideo, toggleVideo, videoState, seekVideo };
})();
