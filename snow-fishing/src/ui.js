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
  var OPACITY_KEY = "snowfishing.opacity.v1";
  var HOTKEY_KEY = "snowfishing.hotkey.v1";
  var DEFAULT_HOTKEY = "ctrl+shift+h";
  var OPACITY_MIN = 30;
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
    ".sf-dex{flex:none;padding:1px 4px;border:1px solid transparent;border-radius:5px;background:transparent;color:var(--text-tertiary);font:10px/1.4 inherit;font-variant-numeric:tabular-nums;white-space:nowrap;cursor:pointer;}",
    ".sf-dex:hover{background:rgba(127,127,127,.14);border-color:var(--border-light);color:var(--text-primary);}",
    ".sf-icon-btn{display:flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:0;border-radius:5px;background:transparent;color:var(--text-tertiary);cursor:pointer;}",
    ".sf-icon-btn:hover{background:rgba(127,127,127,.16);color:var(--text-primary);}",
    ".sf-icon-btn[aria-expanded='true']{color:#5ecf9f;}",
    ".sf-pop{position:absolute;right:6px;top:31px;z-index:8;width:214px;padding:8px;border:1px solid var(--border-light);border-radius:8px;background:var(--bg-secondary);box-shadow:0 12px 32px rgba(0,0,0,.45);font-size:10px;color:var(--text-secondary);}",
    ".sf-pop[hidden]{display:none;}",
    ".sf-row{display:flex;align-items:center;gap:8px;min-height:24px;}",
    ".sf-row>i{font-style:normal;color:var(--text-tertiary);}",
    ".sf-label{flex:none;color:var(--text-secondary);}",
    ".sf-range{flex:1;min-width:0;height:14px;accent-color:#5ecf9f;cursor:pointer;}",
    ".sf-val{width:32px;text-align:right;color:var(--text-tertiary);font-variant-numeric:tabular-nums;}",
    ".sf-key{margin-left:auto;padding:2px 6px;border:1px solid var(--border-light);border-radius:5px;background:transparent;color:var(--text-primary);font:10px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;cursor:pointer;}",
    ".sf-key[data-rec='1']{border-color:#5ecf9f;color:#5ecf9f;}",
    ".sf-hint{margin-top:5px;font-size:9px;line-height:1.5;color:var(--text-tertiary);}",
    ".sf-dex-view{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:230;width:520px;max-width:calc(100vw - 24px);height:462px;max-height:calc(100vh - 48px);display:flex;flex-direction:column;background:var(--bg-secondary);border:1px solid var(--border-light);border-radius:12px;box-shadow:0 24px 64px rgba(0,0,0,.55);overflow:hidden;}",
    ".sf-dex-view[hidden]{display:none;}",
    ".sf-dex-head{display:flex;align-items:center;gap:6px;padding:8px 8px 8px 12px;border-bottom:1px solid var(--border-light);font-size:10px;}",
    ".sf-dex-close{font-size:14px;line-height:1;}",
    ".sf-dex-title{flex:1;font-weight:600;color:var(--text-primary);font-size:11px;}",
    ".sf-dex-grid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:8px;overflow:auto;}",
    ".sf-cell{display:flex;flex-direction:column;align-items:center;gap:2px;padding:3px 2px 2px;border:1px solid transparent;border-radius:6px;background:rgba(127,127,127,.06);cursor:pointer;}",
    ".sf-cell:hover{background:rgba(127,127,127,.14);}",
    ".sf-cell[data-locked='1']{opacity:.6;}",
    ".sf-cell[data-locked='1'] canvas{filter:grayscale(1);}",
    ".sf-cell[data-sel='1']{border-color:#5ecf9f;}",
    ".sf-cell canvas{display:block;width:100%;height:auto;image-rendering:pixelated;pointer-events:none;}",
    ".sf-cell b{max-width:100%;font-weight:400;font-size:8px;line-height:1.2;color:var(--text-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
    ".sf-detail{flex:none;display:flex;gap:8px;align-items:center;min-height:44px;padding:6px 9px;border-top:1px solid var(--border-light);font-size:9px;line-height:1.5;color:var(--text-tertiary);}",
    ".sf-detail canvas{flex:none;width:64px;height:40px;image-rendering:pixelated;}",
    ".sf-detail-txt{min-width:0;flex:1;}",
    ".sf-detail-txt b{display:block;font-size:10px;font-weight:600;color:var(--text-primary);}",
    ".sf-detail-txt span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
    ".sf-panel[data-hidden='1']{visibility:hidden;pointer-events:none;}"
  ].join("");

  var GEAR_ICON = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="21" y1="4" x2="14" y2="4"/><line x1="10" y1="4" x2="3" y2="4"/><line x1="21" y1="12" x2="12" y2="12"/><line x1="8" y1="12" x2="3" y2="12"/><line x1="21" y1="20" x2="16" y2="20"/><line x1="12" y1="20" x2="3" y2="20"/><line x1="14" y1="2" x2="14" y2="6"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="16" y1="18" x2="16" y2="22"/></svg>';

  var FISH_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z"/><path d="M18 12v.5"/><path d="M16 17.93a9.77 9.77 0 0 1 0-11.86"/><path d="M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33"/><path d="M10.46 7.26C10.2 5.88 9.17 4.24 8 3h5.8a2 2 0 0 1 1.98 1.67l.23 1.4"/></svg>';

  function loadSave() {
    var raw = GM.get(KEY, "");
    if (!raw) return { total: 0, best: 0, dex: {}, dexMeta: {}, streakBest: 0 };
    try {
      var v = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (!v || typeof v !== "object") throw Error("bad");
      if (!v.dex || typeof v.dex !== "object") v.dex = {};
      if (!v.dexMeta || typeof v.dexMeta !== "object") v.dexMeta = {};
      return v;
    } catch (e) {
      return { total: 0, best: 0, dex: {}, dexMeta: {}, streakBest: 0 };
    }
  }

  var save = loadSave();

  function loadOpacity() {
    var v = Number(GM.get(OPACITY_KEY, 100));
    if (!isFinite(v)) v = 100;
    return Math.min(100, Math.max(OPACITY_MIN, Math.round(v)));
  }

  function loadHotkey() {
    var v = String(GM.get(HOTKEY_KEY, DEFAULT_HOTKEY) || DEFAULT_HOTKEY).toLowerCase();
    return /^([a-z0-9]+\.)?[a-z0-9]+(\+[a-z0-9]+)*$/.test(v) ? v : DEFAULT_HOTKEY;
  }

  var opacity = loadOpacity();
  var hotkey = loadHotkey();
  var hidden = false;
  var recording = false;
  var dexOpen = false;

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

  function fishTotal() {
    return root.Sea ? root.Sea.fish.length : 100;
  }

  function statText() {
    return "今日 " + save.total + " · 图鉴 " + dexCount() + "/" + fishTotal();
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
    if (dexEl) dexEl.textContent = "图鉴 " + dexCount() + "/" + fishTotal();
    if (liveDot) liveDot.setAttribute("data-on", streaming ? "1" : "0");
  }

  function onCatch(record, species, streak) {
    save.total++;
    var id = record.species;
    save.dex[id] = (save.dex[id] || 0) + 1;
    var meta = save.dexMeta[id] || { n: 0, w: 0, v: 0 };
    meta.n = save.dex[id];
    if (record.weight > (meta.w || 0)) meta.w = record.weight;
    if (record.value > (meta.v || 0)) meta.v = record.value;
    save.dexMeta[id] = meta;
    if (record.value > save.best) save.best = record.value;
    if (streak > save.streakBest) save.streakBest = streak;
    appendSave();
    if (dexOpen) refreshDex();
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
      if (e.target && e.target.closest && e.target.closest("button, input")) return;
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

  var MODS = ["ctrl", "alt", "shift", "meta"];
  var optsBtn = null;
  var pop = null;
  var rangeEl = null;
  var valEl = null;
  var keyBtn = null;
  var dexView = null;
  var dexGrid = null;
  var dexTitle = null;
  var dexDetail = null;
  var dexSel = -1;

  function fmtKey(combo) {
    var parts = String(combo || "").split("+").filter(Boolean);
    return parts.map(function (p) {
      if (p === "ctrl") return "Ctrl";
      if (p === "alt") return "Alt";
      if (p === "shift") return "Shift";
      if (p === "meta") return "Meta";
      if (/^f\d{1,2}$/.test(p)) return p.toUpperCase();
      return p.length === 1 ? p.toUpperCase() : p;
    }).join(" + ");
  }

  function mainKeyOf(e) {
    var k = String(e.key || "").toLowerCase();
    if (k === "control" || k === "alt" || k === "shift" || k === "meta") return "";
    if (k === "escape" || k === "tab" || k === "capslock") return "";
    if (k === " ") return "space";
    if (k.length === 1) return k;
    if (/^f\d{1,2}$/.test(k)) return k;
    return "";
  }

  function comboOfEvent(e) {
    var main = mainKeyOf(e);
    if (!main) return "";
    var mods = [];
    if (e.ctrlKey) mods.push("ctrl");
    if (e.altKey) mods.push("alt");
    if (e.shiftKey) mods.push("shift");
    if (e.metaKey) mods.push("meta");
    if (!mods.length && !/^f\d{1,2}$/.test(main)) return "";
    return mods.concat([main]).join("+");
  }

  function matchesHotkey(e) {
    var parts = String(hotkey).split("+");
    var main = parts.pop();
    var need = {
      ctrl: parts.indexOf("ctrl") >= 0,
      alt: parts.indexOf("alt") >= 0,
      shift: parts.indexOf("shift") >= 0,
      meta: parts.indexOf("meta") >= 0
    };
    if (!!e.ctrlKey !== need.ctrl || !!e.altKey !== need.alt || !!e.shiftKey !== need.shift || !!e.metaKey !== need.meta) return false;
    var k = String(e.key || "").toLowerCase();
    if (k === " ") k = "space";
    return k === main;
  }

  function applyOpacity(v) {
    opacity = Math.min(100, Math.max(OPACITY_MIN, Math.round(v)));
    if (panel) panel.style.opacity = (opacity / 100).toFixed(2);
    GM.set(OPACITY_KEY, opacity);
  }

  function setHidden(v) {
    hidden = !!v;
    if (!panel) return;
    if (hidden) {
      panel.setAttribute("data-hidden", "1");
      closeOptions();
    } else {
      panel.removeAttribute("data-hidden");
    }
    if (btn) btn.setAttribute("data-on", hidden ? "0" : "1");
  }

  function closeOptions() {
    if (pop) pop.hidden = true;
    if (optsBtn) optsBtn.setAttribute("aria-expanded", "false");
  }

  function bindOptions() {
    optsBtn = panel.querySelector(".sf-opts");
    pop = panel.querySelector(".sf-pop");
    rangeEl = panel.querySelector(".sf-range");
    valEl = panel.querySelector(".sf-val");
    keyBtn = panel.querySelector(".sf-key");
    rangeEl.value = String(opacity);
    valEl.textContent = opacity + "%";
    keyBtn.textContent = fmtKey(hotkey);

    optsBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var willOpen = pop.hidden;
      pop.hidden = !willOpen;
      optsBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
    });
    rangeEl.addEventListener("input", function () {
      applyOpacity(Number(rangeEl.value));
      valEl.textContent = opacity + "%";
    });
    keyBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      recording = true;
      keyBtn.setAttribute("data-rec", "1");
      keyBtn.textContent = "按下组合键…";
    });
    panel.addEventListener("pointerdown", function (e) {
      if (pop.hidden) return;
      if (pop.contains(e.target) || optsBtn.contains(e.target)) return;
      closeOptions();
    }, true);
  }

  function makeCell(f) {
    var got = save.dex[f.id] || 0;
    var cell = document.createElement("div");
    cell.className = "sf-cell";
    cell.setAttribute("data-id", String(f.id));
    cell.setAttribute("data-locked", got ? "0" : "1");
    var cv = document.createElement("canvas");
    cv.width = 128;
    cv.height = 80;
    cell.appendChild(cv);
    var name = document.createElement("b");
    name.textContent = got ? f.name : "?";
    cell.appendChild(name);
    cell.title = got ? f.name + " ×" + got : "未发现";
    root.Art.fish(cv, f, got ? "normal" : "silhouette", 0);
    cell.addEventListener("click", function () { selectCell(f.id); });
    return cell;
  }

  function refreshDexTitle() {
    if (dexTitle) dexTitle.textContent = "图鉴 " + dexCount() + "/" + fishTotal();
  }

  function buildDex() {
    dexGrid.innerHTML = "";
    for (var i = 0; i < fishTotal(); i++) {
      var f = root.Sea.fish[i];
      dexGrid.appendChild(makeCell(f));
    }
    refreshDexTitle();
  }

  function refreshDex() {
    if (!dexGrid) return;
    var cells = dexGrid.children;
    for (var i = 0; i < cells.length; i++) {
      var cell = cells[i];
      var id = Number(cell.getAttribute("data-id"));
      var f = root.Sea.fish[id];
      var got = save.dex[id] || 0;
      cell.setAttribute("data-locked", got ? "0" : "1");
      cell.title = got ? f.name + " ×" + got : "未发现";
      var name = cell.querySelector("b");
      if (name) name.textContent = got ? f.name : "?";
      var cv = cell.querySelector("canvas");
      if (cv) root.Art.fish(cv, f, got ? "normal" : "silhouette", 0);
    }
    refreshDexTitle();
    if (dexSel >= 0) selectCell(dexSel);
  }

  function selectCell(id) {
    var f = root.Sea.fish[id];
    if (!f || !dexDetail) return;
    dexSel = id;
    var cells = dexGrid.querySelectorAll(".sf-cell");
    for (var i = 0; i < cells.length; i++) cells[i].removeAttribute("data-sel");
    var cur = dexGrid.querySelector('[data-id="' + id + '"]');
    if (cur) cur.setAttribute("data-sel", "1");
    var got = save.dex[id] || 0;
    var meta = save.dexMeta[id] || {};
    var cv = dexDetail.querySelector("canvas");
    if (cv) root.Art.fish(cv, f, got ? "normal" : "silhouette", 0);
    var b = dexDetail.querySelector("b");
    var span = dexDetail.querySelector("span");
    if (got) {
      if (b) b.textContent = f.name + "  ×" + got;
      if (span) span.textContent = f.habitat + " · 稀有度 " + f.rarity + " · 最大 " + (meta.w || "-") + " g · 最高价值 " + (meta.v || "-");
    } else {
      if (b) b.textContent = "未发现";
      if (span) span.textContent = f.habitat + " · 稀有度 " + f.rarity + " · 还没钓到过";
    }
  }

  function openDex() {
    if (!dexView || !root.Sea) return;
    dexOpen = true;
    dexView.hidden = false;
    if (game) game.stop();
    buildDex();
    var b = dexDetail.querySelector("b");
    var span = dexDetail.querySelector("span");
    if (b) b.textContent = "点一条已钓到的鱼";
    if (span) span.textContent = "未发现的鱼只显示剪影";
    var cv = dexDetail.querySelector("canvas");
    if (cv) {
      var g = cv.getContext("2d");
      g.clearRect(0, 0, cv.width, cv.height);
    }
    dexSel = -1;
  }

  function closeDex() {
    dexOpen = false;
    if (dexView) dexView.hidden = true;
    if (game) game.start();
  }

  function open() {
    if (panel) return;
    if (!root.SnowFishing) return;
    panel = document.createElement("div");
    panel.className = "sf-panel";
    panel.innerHTML =
      '<div class="sf-head"><span class="sf-title">摸鱼</span><span class="sf-live" title="AI 生成时鱼口更好"></span>' +
      '<span class="sf-stat"></span>' +
      '<button class="sf-icon-btn sf-opts" type="button" title="透明度与老板键" aria-label="设置" aria-expanded="false">' + GEAR_ICON + '</button>' +
      '<button class="sf-close" type="button" title="收起" aria-label="收起">×</button></div>' +
      '<canvas class="sf-canvas" tabindex="0" aria-label="钓鱼小游戏"></canvas>' +
      '<div class="sf-foot"><span class="sf-tip"></span><button class="sf-dex" type="button" title="查看图鉴"></button></div>' +
      '<div class="sf-pop" hidden>' +
      '<div class="sf-row"><span class="sf-label">透明度</span>' +
      '<input class="sf-range" type="range" min="' + OPACITY_MIN + '" max="100" step="1" value="100" aria-label="界面透明度">' +
      '<span class="sf-val">100%</span></div>' +
      '<div class="sf-row"><span class="sf-label">老板键</span><button class="sf-key" type="button" title="点击后按下新组合键">Ctrl + Shift + H</button></div>' +
      '<div class="sf-hint">点按键再按新组合键，Esc 取消；隐藏后对局继续，再按一次恢复。</div>' +
      '</div>' +
      '<div class="sf-dex-view" hidden>' +
      '<div class="sf-dex-head"><span class="sf-dex-title">图鉴</span>' +
      '<button class="sf-icon-btn sf-dex-close" type="button" title="关闭图鉴" aria-label="关闭图鉴">×</button></div>' +
      '<div class="sf-dex-grid"></div>' +
      '<div class="sf-detail"><canvas width="128" height="80"></canvas>' +
      '<div class="sf-detail-txt"><b>点一条已钓到的鱼</b><span>未发现的鱼只显示剪影</span></div></div>' +
      '</div>';

    document.body.appendChild(panel);
    liveDot = panel.querySelector(".sf-live");
    statEl = panel.querySelector(".sf-stat");
    tipEl = panel.querySelector(".sf-tip");
    dexEl = panel.querySelector(".sf-dex");
    dexView = panel.querySelector(".sf-dex-view");
    dexGrid = panel.querySelector(".sf-dex-grid");
    dexTitle = panel.querySelector(".sf-dex-title");
    dexDetail = panel.querySelector(".sf-detail");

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
    applyOpacity(opacity);
    bindOptions();
    bindDrag(panel.querySelector(".sf-head"));
    dexEl.addEventListener("click", openDex);
    panel.querySelector(".sf-dex-close").addEventListener("click", closeDex);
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
    hidden = false;
    recording = false;
    dexOpen = false;
    dexSel = -1;
    optsBtn = pop = rangeEl = valEl = keyBtn = null;
    dexView = dexGrid = dexTitle = dexDetail = null;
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
      if (panel) {
        if (hidden) setHidden(false);
        else close();
      } else {
        open();
      }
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

    root.addEventListener("keydown", function (e) {
      if (recording) {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === "Escape") {
          recording = false;
          if (keyBtn) {
            keyBtn.removeAttribute("data-rec");
            keyBtn.textContent = fmtKey(hotkey);
          }
          return;
        }
        var combo = comboOfEvent(e);
        if (!combo) return;
        hotkey = combo;
        GM.set(HOTKEY_KEY, hotkey);
        recording = false;
        if (keyBtn) {
          keyBtn.removeAttribute("data-rec");
          keyBtn.textContent = fmtKey(hotkey);
        }
        return;
      }
      if (e.repeat) return;
      if (!matchesHotkey(e)) return;
      e.preventDefault();
      e.stopPropagation();
      if (!panel) open();
      else setHidden(!hidden);
    }, true);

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
