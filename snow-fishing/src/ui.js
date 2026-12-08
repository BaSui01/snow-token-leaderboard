(function (root) {
  "use strict";

  var GM = {
    get: function (k, d) {
      try {
        if (typeof GM_getValue === "function") {
          var v = GM_getValue(k, d);
          return v === undefined ? d : v;
        }
      } catch (e) {}
      return d;
    },
    set: function (k, v) {
      try {
        if (typeof GM_setValue === "function") GM_setValue(k, v);
      } catch (e) {}
    }
  };

  var KEY = "snowfishing.save.v1";
  var TIP = {
    idle: "按「抛竿」，再按住蓄力后松手",
    charge: "蓄力中，松手甩出去",
    cast: "飞出去了",
    wait: "水面很静，等鱼咬钩",
    bite: "咬钩了，点一下收线",
    fight: "按住收线，鱼发力时松手",
    landed: "收进鱼篓",
    lost: ""
  };

  var CSS = [
    ".sf-btn{display:flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--text-tertiary);cursor:pointer;transition:background .12s ease,color .12s ease;-webkit-app-region:no-drag;}",
    ".sf-btn:hover{background:rgba(127,127,127,.14);color:var(--text-primary);}",
    ".sf-btn[data-on='1']{color:#5ecf9f;}",
    ".sf-panel{position:fixed;left:0;top:0;z-index:220;width:340px;max-width:calc(100vw - 24px);border:1px solid var(--border-light);border-radius:12px;background:var(--bg-secondary);box-shadow:var(--island-shadow,0 14px 36px rgba(0,0,0,.38));overflow:hidden;font:11px/1.4 -apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;color:var(--text-secondary);}",
    ".sf-head{display:flex;align-items:center;gap:6px;padding:6px 8px 6px 10px;border-bottom:1px solid var(--border-light);cursor:grab;user-select:none;-webkit-app-region:no-drag;}",
    ".sf-panel.sf-dragging .sf-head{cursor:grabbing;}",
    ".sf-panel.sf-dragging{box-shadow:0 18px 48px rgba(0,0,0,.5);}",
    ".sf-title{font-size:11px;font-weight:600;color:var(--text-primary);letter-spacing:.02em;}",
    ".sf-live{width:5px;height:5px;border-radius:50%;background:var(--text-tertiary);opacity:.4;}",
    ".sf-live[data-on='1']{background:#5ecf9f;opacity:1;box-shadow:0 0 6px #5ecf9f;}",
    ".sf-stat{margin-left:auto;font-size:10px;color:var(--text-tertiary);font-variant-numeric:tabular-nums;}",
    ".sf-close{display:flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:0;border-radius:5px;background:transparent;color:var(--text-tertiary);cursor:pointer;font-size:14px;line-height:1;}",
    ".sf-close:hover{background:rgba(127,127,127,.16);color:var(--text-primary);}",
    ".sf-canvas{display:block;width:100%;aspect-ratio:340/210;touch-action:none;cursor:pointer;image-rendering:pixelated;outline:none;}",
    ".sf-foot{display:flex;align-items:center;gap:8px;min-height:26px;padding:5px 10px;border-top:1px solid var(--border-light);font-size:10px;color:var(--text-secondary);}",
    ".sf-tip{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
    ".sf-tip[data-tone='hot']{color:#e2805f;}",
    ".sf-dex{color:var(--text-tertiary);font-variant-numeric:tabular-nums;white-space:nowrap;}"
  ].join("");

  var FISH_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z"/><path d="M18 12v.5"/><path d="M16 17.93a9.77 9.77 0 0 1 0-11.86"/><path d="M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33"/><path d="M10.46 7.26C10.2 5.88 9.17 4.24 8 3h5.8a2 2 0 0 1 1.98 1.67l.23 1.4"/></svg>';

  function loadSave() {
    var raw = GM.get(KEY, "");
    if (!raw) return { total: 0, best: 0, dex: {}, streakBest: 0 };
    try {
      var v = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (!v || typeof v !== "object") throw Error("bad");
      if (!v.dex || typeof v.dex !== "object") v.dex = {};
      return v;
    } catch (e) {
      return { total: 0, best: 0, dex: {}, streakBest: 0 };
    }
  }

  var save = loadSave();

  function appendSave() {
    GM.set(KEY, JSON.stringify(save));
  }

  var btn = null;
  var panel = null;
  var game = null;
  var liveDot = null;
  var statEl = null;
  var tipEl = null;
  var dexEl = null;
  var lastTip = "";
  var streaming = false;

  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }

  function dexCount() {
    return Object.keys(save.dex).length;
  }

  function statText() {
    return "今日 " + save.total + " · 图鉴 " + dexCount() + "/" + (root.Sea ? root.Sea.fish.length : 100);
  }

  function tipFor(S) {
    if (S.phase === "lost") return S.message || "跑了";
    if (S.phase === "landed" && S.fish) {
      return S.fish.value + " · 再来一竿";
    }
    if (S.phase === "fight") {
      if (S.t < S.runUntil) return "鱼在发力，松手别绷断";
      if (S.tension >= 1) return "快断了，松手";
      if (S.tension > 0.9) return "张力太高，松一松";
      if (S.tension < 0.2) return "线太松，按住收线";
      return "按住收线，拉回来";
    }
    if (S.phase === "wait" && streaming) return "AI 在生成，鱼口正旺";
    return TIP[S.phase] || "";
  }

  function refreshText(S) {
    if (!tipEl) return;
    var text = tipFor(S);
    if (text !== lastTip) {
      lastTip = text;
      tipEl.textContent = text;
      var hot = S.phase === "lost" || (S.phase === "fight" && S.t < S.runUntil) || (S.phase === "fight" && S.tension > 0.9);
      tipEl.setAttribute("data-tone", hot ? "hot" : "");
    }
    if (statEl) statEl.textContent = statText();
    if (dexEl) {
      var d = save.dex[S.fish && S.fish.species];
      dexEl.textContent = d ? "已钓 " + d + " 条" : "";
    }
    if (liveDot) liveDot.setAttribute("data-on", streaming ? "1" : "0");
  }

  function onCatch(record, species, streak) {
    save.total++;
    save.dex[record.species] = (save.dex[record.species] || 0) + 1;
    if (record.value > save.best) save.best = record.value;
    if (streak > save.streakBest) save.streakBest = streak;
    appendSave();
  }

  var POS_KEY = "snowfishing.pos.v1";
  var pos = null;

  (function loadPos() {
    try {
      var raw = GM.get(POS_KEY, "");
      if (!raw) return;
      var v = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (v && isFinite(v.x) && isFinite(v.y)) pos = { x: Number(v.x), y: Number(v.y) };
    } catch (e) {}
  })();

  function panelWidth() {
    var max = root.innerWidth - 24;
    var anchor = root.snow && root.snow.anchor ? root.snow.anchor("chat.input") : null;
    var w = anchor ? anchor.getBoundingClientRect().width : 0;
    var target = w ? Math.min(340, Math.max(268, w)) : 340;
    return Math.round(Math.min(target, max));
  }

  function fitPos(x, y) {
    var w = panel.offsetWidth || 340;
    var h = panel.offsetHeight || 280;
    var maxX = Math.max(8, root.innerWidth - w - 8);
    var maxY = Math.max(8, root.innerHeight - h - 8);
    return { x: Math.round(Math.min(Math.max(8, x), maxX)), y: Math.round(Math.min(Math.max(8, y), maxY)) };
  }

  function applyPos(x, y) {
    if (!panel) return;
    var p = fitPos(x, y);
    panel.style.left = p.x + "px";
    panel.style.top = p.y + "px";
  }

  function dockedPos() {
    var w = panel.offsetWidth || panelWidth();
    var h = panel.offsetHeight || 280;
    if (!btn) return { x: root.innerWidth - w - 16, y: 56 };
    var r = btn.getBoundingClientRect();
    var x = (r.right || r.left + r.width) - w;
    var y = r.top + r.height + 8;
    if (r.top > root.innerHeight * 0.55) y = r.top - h - 8;
    return { x: x, y: y };
  }

  function refreshPos() {
    if (!panel) return;
    panel.style.width = panelWidth() + "px";
    var p = pos || dockedPos();
    applyPos(p.x, p.y);
  }

  function resetPos() {
    pos = null;
    GM.set(POS_KEY, "");
    if (!panel) return;
    refreshPos();
  }

  function bindDrag(handle) {
    var drag = null;
    var end = function (e) {
      if (!drag) return;
      drag = null;
      panel.classList.remove("sf-dragging");
      if (e && e.pointerId !== undefined) {
        try { handle.releasePointerCapture(e.pointerId); } catch (err) {}
      }
      var r = panel.getBoundingClientRect();
      pos = { x: Math.round(r.left), y: Math.round(r.top) };
      GM.set(POS_KEY, JSON.stringify(pos));
    };
    handle.addEventListener("pointerdown", function (e) {
      if (e.target && e.target.closest && e.target.closest(".sf-close")) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      var r = panel.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      try { handle.setPointerCapture(e.pointerId); } catch (err) {}
      panel.classList.add("sf-dragging");
      e.preventDefault();
    });
    handle.addEventListener("pointermove", function (e) {
      if (!drag) return;
      applyPos(e.clientX - drag.dx, e.clientY - drag.dy);
    });
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
    handle.addEventListener("lostpointercapture", end);
    handle.addEventListener("dblclick", resetPos);
  }

  function open() {
    if (panel) return;
    if (!root.SnowFishing) return;
    panel = document.createElement("div");
    panel.className = "sf-panel";
    panel.innerHTML =
      '<div class="sf-head"><span class="sf-title">摸鱼</span><span class="sf-live" title="AI 生成时鱼口更好"></span>' +
      '<span class="sf-stat"></span><button class="sf-close" type="button" title="收起" aria-label="收起">×</button></div>' +
      '<canvas class="sf-canvas" tabindex="0" aria-label="钓鱼小游戏"></canvas>' +
      '<div class="sf-foot"><span class="sf-tip"></span><span class="sf-dex"></span></div>';

    document.body.appendChild(panel);
    liveDot = panel.querySelector(".sf-live");
    statEl = panel.querySelector(".sf-stat");
    tipEl = panel.querySelector(".sf-tip");
    dexEl = panel.querySelector(".sf-dex");

    var canvas = panel.querySelector(".sf-canvas");
    game = root.SnowFishing.create(canvas, {
      onPhase: function (S) { refreshText(S); },
      onTick: function (S) { refreshText(S); },
      onCatch: onCatch
    });
    game.setStreaming(streaming);
    game.start();
    refreshText(game.state());
    refreshPos();
    bindDrag(panel.querySelector(".sf-head"));
    if (btn) btn.setAttribute("aria-pressed", "true");

    panel.querySelector(".sf-close").addEventListener("click", close);
    canvas.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      canvas.focus();
      game.press();
    });
    var up = function (e) {
      if (e && e.pointerId !== undefined) {
        try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
      }
      game.release();
    };
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("lostpointercapture", up);
    canvas.addEventListener("keydown", function (e) {
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        if (!e.repeat) game.press();
      }
    });
    canvas.addEventListener("keyup", function (e) {
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        game.release();
      }
    });
    canvas.focus();
    if (btn) btn.setAttribute("data-on", "1");
  }

  function close() {
    if (game) {
      game.destroy();
      game = null;
    }
    if (panel) {
      panel.remove();
      panel = null;
    }
    if (btn) btn.setAttribute("data-on", "0");
    liveDot = statEl = tipEl = dexEl = null;
    lastTip = "";
  }

  function makeButton() {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "sf-btn";
    b.innerHTML = FISH_ICON;
    b.title = "摸鱼 · 等一等再干活";
    b.setAttribute("aria-label", "摸鱼小游戏");
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      if (panel) close();
      else open();
    });
    return b;
  }

  function slotFor() {
    if (!root.snow || !root.snow.slot) return null;
    return root.snow.slot("topbar.actions") || root.snow.slot("chat.input.actions");
  }

  function mount() {
    var slot = slotFor();
    if (!slot) return false;
    if (btn && btn.parentNode === slot) return true;
    if (!btn) btn = makeButton();
    slot.appendChild(btn);
    if (panel && !pos) refreshPos();
    return true;
  }

  function bindStream() {
    if (!root.snow || !root.snow.on) return;
    var sync = function (v) {
      streaming = !!v;
      if (game) game.setStreaming(streaming);
      if (panel && game) refreshText(game.state());
      if (liveDot) liveDot.setAttribute("data-on", streaming ? "1" : "0");
    };
    root.snow.on("stream-start", function () { sync(true); });
    root.snow.on("stream-end", function () { sync(false); });
    root.snow.on("conversation-change", function () {
      sync(root.snow.context && root.snow.context.isStreaming);
    });
    if (root.snow.context) sync(root.snow.context.isStreaming);
  }

  function boot() {
    if (!root.snow || !root.snow.style) return;
    root.snow.style(CSS);
    bindStream();
    var tries = 0;
    var seek = root.setInterval(function () {
      tries++;
      if (mount() || tries > 240) root.clearInterval(seek);
    }, 500);
    var beat = root.setInterval(function () {
      if (!mount() && panel) close();
      else if (panel && !pos) refreshPos();
    }, 1500);

    root.addEventListener("resize", function () {
      if (panel) refreshPos();
    });

    if (root.snow.onCleanup) {
      root.snow.onCleanup(function () {
        close();
        if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
        btn = null;
        root.clearInterval(seek);
        root.clearInterval(beat);
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  root.SnowFishingUI = { open: open, close: close, save: save, game: function () { return game; }, button: function () { return btn; } };
})(typeof window === "undefined" ? globalThis : window);
