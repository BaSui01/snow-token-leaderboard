(function (root) {
  "use strict";

  var Sea = root.Sea;
  var Art = root.Art;

  var W = 340;
  var H = 210;
  var WATER = 107;
  var BOAT_X = 69;
  var ROD_BASE = { x: 168, y: 78 };

  var CFG = {
    chargeSpeed: 1.55,
    castTime: 0.5,
    reelGain: 23,
    reelTension: 0.3,
    slackGain: 6,
    slackTension: 0.95,
    runReelGain: 8,
    runReelTension: 0.62,
    runSlackGain: 13,
    runSlackTension: 0.34,
    breakAfter: 0.55,
    slackFloor: 0.1,
    slackGrace: 1.5,
    distMax: 42
  };

  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }

  function pick(a, b) {
    return a + Math.random() * (b - a);
  }

  function weighted(items, weights) {
    var total = 0;
    var i;
    for (i = 0; i < weights.length; i++) total += weights[i];
    var n = Math.random() * total;
    for (i = 0; i < items.length; i++) {
      n -= weights[i];
      if (n < 0) return items[i];
    }
    return items[items.length - 1];
  }

  function rollFish(power) {
    var boost = 1 + (power || 0) * 0.85;
    var weights = Sea.fish.map(function (f) {
      var base = Sea.rarityWeights[f.rarity - 1];
      return f.rarity >= 3 ? base * boost : base;
    });
    var f = weighted(Sea.fish, weights);
    var t = weighted(Sea.traits, Sea.traits.map(function (x) { return x.weight; }));
    var scale = 0.55 + Math.random() * 1.25;
    return {
      species: f.id,
      trait: t.id,
      length: Math.round(f.length * scale * 10) / 10,
      weight: Math.round(50 * Math.pow(scale, 3)),
      value: Math.round(f.base * t.mult * scale * scale),
      time: Date.now()
    };
  }

  function create(canvas, hooks) {
    hooks = hooks || {};
    var ctx = canvas.getContext("2d");
    var scale = 1;
    var raf = 0;
    var last = 0;
    var running = false;
    var tick = 0;
    var shadow = document.createElement("canvas");
    shadow.width = 128;
    shadow.height = 80;

    var S = fresh();

    function fresh() {
      return {
        phase: "idle",
        t: 0,
        power: 0,
        dir: 1,
        castT: 0,
        castFrom: { x: ROD_BASE.x + 54, y: ROD_BASE.y - 25 },
        landX: 250,
        bob: { x: 250, y: WATER },
        splash: 0,
        wait: 0,
        nibble: 0,
        bite: 0,
        biteWindow: 1,
        fish: null,
        species: null,
        dist: 0,
        tension: 0.42,
        reel: false,
        runNext: 0,
        runUntil: 0,
        runDir: 1,
        over: 0,
        slack: 0,
        resultT: 0,
        message: "",
        messageT: 0,
        stream: false,
        auto: 0,
        catches: 0,
        streak: 0,
        best: 0
      };
    }

    function resize() {
      var dpr = Math.min(root.devicePixelRatio || 1, 2.5);
      var cssW = canvas.clientWidth || W;
      var cssH = cssW * H / W;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      scale = canvas.width / W;
    }

    function rodTip() {
      var p = S.power;
      if (S.phase === "charge") return { x: ROD_BASE.x + 54 - p * 12, y: ROD_BASE.y - 25 - p * 20 };
      if (S.phase === "cast") return { x: ROD_BASE.x + 60, y: ROD_BASE.y - 6 };
      if (S.phase === "fight" || S.phase === "bite") return { x: ROD_BASE.x + 48, y: ROD_BASE.y - 22 };
      return { x: ROD_BASE.x + 54, y: ROD_BASE.y - 25 };
    }

    function boatX() {
      return BOAT_X + 150;
    }

    function cast(power) {
      S.phase = "cast";
      S.power = clamp(power, 0.15, 1);
      S.castT = 0;
      S.landX = 212 + S.power * 106;
      S.bob.x = S.landX;
      S.bob.y = WATER;
      S.castFrom = { x: rodTip().x, y: rodTip().y };
      S.message = "";
    }

    function beginWait() {
      S.phase = "wait";
      var fast = S.stream;
      S.wait = pick(fast ? 1.3 : 4.2, fast ? 3.4 : 9.2) - S.power * 0.9;
      if (S.wait < 0.6) S.wait = 0.6;
      S.nibble = pick(0.6, 1.4);
      S.bob.x = S.landX;
      S.bob.y = WATER;
      S.splash = 0.45;
    }

    function bite() {
      var c = rollFish(S.power);
      S.fish = c;
      S.species = Sea.fish[c.species];
      S.phase = "bite";
      S.biteWindow = clamp(1.45 - S.species.rarity * 0.08, 1.0, 1.45);
      S.bite = S.biteWindow;
      S.tension = 0.32;
      S.dist = CFG.distMax;
      S.over = 0;
      S.slack = 0;
      S.runUntil = 0;
      S.runNext = S.t + pick(1.0, 1.9);
      S.splash = 0.7;
      notify();
    }

    function startFight() {
      S.phase = "fight";
      S.reel = true;
      S.tension = Math.max(S.tension, 0.36);
      notify();
    }

    function lose(reason) {
      S.phase = "lost";
      S.message = reason;
      S.messageT = 1.5;
      S.streak = 0;
      S.bob.y = WATER;
      notify();
    }

    function land() {
      S.phase = "landed";
      S.resultT = 2.6;
      S.catches++;
      S.streak++;
      var v = S.fish.value * (S.streak >= 3 ? 1.2 : 1);
      S.fish.value = Math.round(v);
      if (S.fish.value > S.best) S.best = S.fish.value;
      notify();
      if (hooks.onCatch) hooks.onCatch(S.fish, S.species, S.streak);
    }

    function press() {
      if (!running) return;
      if (S.phase === "idle") {
        S.phase = "charge";
        S.power = 0;
        S.dir = 1;
        S.message = "";
        notify();
      } else if (S.phase === "charge") {
        S.charging = true;
      } else if (S.phase === "wait") {
        S.phase = "idle";
        S.message = "收竿，什么都没有";
        S.messageT = 1.2;
        notify();
      } else if (S.phase === "bite") {
        startFight();
      } else if (S.phase === "fight") {
        S.reel = true;
      } else if (S.phase === "landed") {
        S.resultT = 0;
        S.phase = "idle";
        notify();
      }
    }

    function release() {
      if (S.phase === "charge") {
        cast(S.power);
        notify();
      } else if (S.phase === "fight") {
        S.reel = false;
      }
    }

    function notify() {
      if (hooks.onPhase) hooks.onPhase(S);
    }

    function update(dt) {
      S.t += dt;

      if (S.phase === "idle") {
        if (S.stream && S.auto > 0) {
          S.auto -= dt;
          if (S.auto <= 0) {
            S.auto = 0;
            cast(pick(0.62, 0.98));
            notify();
          }
        }
      } else if (S.phase === "charge") {
        S.power += S.dir * CFG.chargeSpeed * dt;
        if (S.power >= 1) {
          S.power = 1;
          S.dir = -1;
        } else if (S.power <= 0.05) {
          S.power = 0.05;
          S.dir = 1;
        }
      } else if (S.phase === "cast") {
        S.castT += dt;
        var u = clamp(S.castT / CFG.castTime, 0, 1);
        S.bob.x = S.castFrom.x + (S.landX - S.castFrom.x) * u;
        var arc = Math.sin(u * Math.PI) * (30 + S.power * 34);
        S.bob.y = WATER - arc;
        if (u >= 1) {
          S.bob.y = WATER;
          beginWait();
          notify();
        }
      } else if (S.phase === "wait") {
        S.wait -= dt;
        S.nibble -= dt;
        if (S.nibble <= 0) {
          S.nibble = pick(0.7, 1.6);
          S.splash = 0.28;
        }
        if (S.wait <= 0) bite();
      } else if (S.phase === "bite") {
        S.bite -= dt;
        S.bob.y = WATER + 6 + Math.sin(S.t * 22) * 1.2;
        if (S.bite <= 0) {
          S.bob.y = WATER;
          lose("没来得及收线");
        }
      } else if (S.phase === "fight") {
        updateFight(dt);
      } else if (S.phase === "landed") {
        S.resultT -= dt;
        if (S.resultT <= 0) {
          S.phase = "idle";
          S.fish = null;
          S.message = "";
          notify();
        }
      } else if (S.phase === "lost") {
        S.messageT -= dt;
        if (S.messageT <= 0) {
          S.phase = "idle";
          S.message = "";
          S.fish = null;
          notify();
        }
      }

      if (S.splash > 0) S.splash = Math.max(0, S.splash - dt * 1.6);
      if (S.messageT > 0 && S.phase !== "lost") S.messageT -= dt;
    }

    function updateFight(dt) {
      var sp = S.species;
      var strength = clamp(0.15 + sp.rarity * 0.1, 0.15, 0.7);

      if (S.t >= S.runNext) {
        S.runUntil = S.t + pick(0.6, 1.1) * (0.9 + strength * 0.4);
        S.runNext = S.runUntil + pick(1.0, 2.1);
        S.runDir = Math.random() < 0.5 ? -1 : 1;
        S.dist = Math.min(CFG.distMax, S.dist + 1.6);
      }
      var isRun = S.t < S.runUntil;

      if (S.reel) {
        S.dist -= (isRun ? CFG.runReelGain : CFG.reelGain) * (1 - strength * 0.25) * dt;
        S.tension += (isRun ? CFG.runReelTension : CFG.reelTension) * dt;
      } else {
        S.dist += (isRun ? CFG.runSlackGain : CFG.slackGain) * (0.8 + strength) * dt;
        S.tension -= (isRun ? CFG.runSlackTension : CFG.slackTension) * dt;
      }

      S.dist = clamp(S.dist, 0, CFG.distMax);
      S.tension = Math.max(0, S.tension);

      if (S.tension >= 1) S.over += dt;
      else S.over = Math.max(0, S.over - dt * 2);
      if (S.over > CFG.breakAfter) {
        lose("线断了");
        return;
      }

      if (S.tension <= CFG.slackFloor) S.slack += dt;
      else S.slack = Math.max(0, S.slack - dt * 1.6);
      if (S.slack > CFG.slackGrace) {
        lose("鱼脱钩了");
        return;
      }

      var closeness = 1 - S.dist / CFG.distMax;
      S.bob.x = S.landX + (boatX() - S.landX) * closeness + Math.sin(S.t * 3.2) * (2 + strength * 4);
      if (isRun) S.bob.x += Math.sin(S.t * 11) * 5 * S.runDir;
      S.bob.y = WATER + 2 + Math.sin(S.t * 4) * 1.4;

      if (S.dist <= 0) land();
    }

    function px(x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }

    function waveAt(x) {
      return Math.sin(x * 0.08 + S.t * 1.5) * 1.1 + Math.sin(x * 0.023 - S.t * 0.85) * 1.5;
    }

    function drawSky() {
      var g = ctx.createLinearGradient(0, 0, 0, WATER);
      g.addColorStop(0, "#bfe3ef");
      g.addColorStop(0.55, "#d8eef3");
      g.addColorStop(1, "#eef6f4");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, WATER);

      var sunX = 268;
      var sunY = 26;
      ctx.fillStyle = "rgba(255,236,190,.55)";
      ctx.beginPath();
      ctx.arc(sunX, sunY, 15, 0, Math.PI * 2);
      ctx.fill();
      px(sunX - 6, sunY - 6, 12, 12, "#ffeec2");

      for (var c = 0; c < 3; c++) {
        var cx = ((S.t * (6 + c * 3) + c * 130) % 420) - 40;
        var cy = 26 + c * 15;
        px(cx, cy, 26, 5, "rgba(255,255,255,.85)");
        px(cx + 6, cy - 4, 15, 5, "rgba(255,255,255,.85)");
        px(cx + 16, cy + 4, 12, 4, "rgba(255,255,255,.7)");
      }

      var hill = ["#94bdb4", "#7aa8a4"];
      for (var h = 0; h < 2; h++) {
        ctx.fillStyle = hill[h];
        ctx.beginPath();
        ctx.moveTo(-10, WATER);
        var baseY = WATER - 34 - h * 12;
        for (var x = -10; x <= W + 10; x += 10) {
          var y = baseY - Math.sin((x + h * 60) * 0.011) * (12 - h * 3) - Math.sin(x * 0.03 + h) * 3;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(W + 10, WATER);
        ctx.closePath();
        ctx.fill();
      }
    }

    function drawWater() {
      var g = ctx.createLinearGradient(0, WATER, 0, H);
      g.addColorStop(0, "#3fa8a6");
      g.addColorStop(0.35, "#2b7f8b");
      g.addColorStop(1, "#123a52");
      ctx.fillStyle = g;
      ctx.fillRect(0, WATER, W, H - WATER);

      var bands = [150, 210, 258, 292, 312];
      for (var i = 0; i < bands.length; i++) {
        var bx = (W - bands[i]) / 2;
        px(bx, WATER + 8 + i * 11, bands[i], 5, i % 2 ? "rgba(126,214,205,.16)" : "rgba(90,190,188,.13)");
      }

      for (var b = 0; b < 16; b++) {
        var bx2 = 20 + ((b * 53) % 300) + Math.sin(S.t * 0.9 + b) * 6;
        var by2 = WATER + 16 + ((b * 37) % 84);
        px(bx2, by2, 2 + (b % 3), 1, b % 4 ? "rgba(160,230,220,.35)" : "rgba(220,248,240,.5)");
      }

      ctx.save();
      ctx.globalAlpha = 0.1;
      ctx.fillStyle = "#dff7f2";
      for (var l = 0; l < 4; l++) {
        ctx.beginPath();
        ctx.moveTo(120 + l * 34, WATER + 6);
        ctx.lineTo(150 + l * 34, WATER + 6);
        ctx.lineTo(196 + l * 34, H);
        ctx.lineTo(166 + l * 34, H);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      for (var w = 0; w < 7; w++) {
        var wx = 214 + w * 17;
        var sway = Math.sin(S.t * 1.2 + w) * 4;
        ctx.strokeStyle = w % 2 ? "#2f8f74" : "#3f9b6f";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wx, H + 4);
        ctx.quadraticCurveTo(wx + sway, H - 18, wx + sway * 1.7, H - 34 - (w % 3) * 6);
        ctx.stroke();
      }

      var surf = [];
      for (var sx = 0; sx <= W; sx += 4) surf.push([sx, WATER + waveAt(sx)]);
      ctx.strokeStyle = "rgba(226,250,245,.55)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      surf.forEach(function (p, i) {
        if (i === 0) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      });
      ctx.stroke();
    }

    function drawBoat() {
      ctx.save();
      ctx.translate(0, Math.round(Math.sin(S.t * 1.4) * 1.6));
      px(69, 111, 150, 9, "#422f31");
      px(79, 120, 130, 8, "#422f31");
      px(91, 128, 107, 5, "#422f31");
      px(70, 107, 148, 7, "#d0a273");
      px(79, 115, 130, 7, "#a76d4c");
      px(90, 123, 108, 5, "#845139");
      for (var i = 0; i < 7; i++) {
        px(81 + i * 19, 107, 2, 15, "#694936");
        px(85 + i * 19, 108, 12, 2, "#ebbc80");
      }
      px(59, 102, 22, 6, "#e7bf87");
      px(212, 102, 18, 6, "#e7bf87");

      px(95, 92, 22, 15, "#735546");
      px(98, 94, 16, 3, "#b98a62");
      px(102, 98, 2, 6, "#c9a477");
      px(84, 64, 3, 42, "#4f4b49");
      px(81, 66, 18, 3, "#4f4b49");
      px(92, 71, 9, 16, "#413c40");
      px(94, 74, 5, 9, "#ffe3a0");
      ctx.fillStyle = "rgba(255,218,141,.07)";
      ctx.fillRect(81, 66, 32, 28);

      px(144, 92, 6, 15, "#283e4c");
      px(162, 91, 6, 17, "#283e4c");
      px(143, 105, 11, 4, "#1a303e");
      px(161, 105, 11, 4, "#1a303e");
      px(141, 71, 26, 22, "#dcaa6b");
      px(140, 74, 7, 17, "#b97450");
      px(156, 76, 19, 7, "#edbb86");
      px(171, 75, 8, 5, "#f4d0a2");
      px(147, 53, 17, 18, "#edbb86");
      px(144, 53, 8, 14, "#564238");
      px(160, 58, 3, 3, "#263c47");
      px(139, 49, 33, 6, "#805d43");
      px(145, 40, 21, 10, "#d6ad73");
      px(148, 40, 16, 3, "#f1cb8d");
      px(145, 47, 21, 3, "#705a45");
      px(140, 90, 30, 5, "#826048");
      ctx.restore();
    }

    function drawRod() {
      var tip = rodTip();
      var bend = S.phase === "fight" ? 0.35 : S.phase === "charge" ? 1 - S.power * 0.6 : 0.8;
      ctx.strokeStyle = "#c8a879";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ROD_BASE.x, ROD_BASE.y);
      ctx.quadraticCurveTo(ROD_BASE.x + 28, ROD_BASE.y - 18 * bend, tip.x, tip.y);
      ctx.stroke();
      ctx.strokeStyle = "#8d6a4a";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ROD_BASE.x, ROD_BASE.y);
      ctx.quadraticCurveTo(ROD_BASE.x + 28, ROD_BASE.y - 18 * bend - 3, tip.x, tip.y - 2);
      ctx.stroke();
      px(ROD_BASE.x - 4, ROD_BASE.y - 2, 7, 7, "#5d4a3a");
      px(ROD_BASE.x - 2, ROD_BASE.y, 3, 3, "#c9a15d");
    }

    function fishPos() {
      var isRun = S.phase === "fight" && S.t < S.runUntil;
      var closeness = 1 - S.dist / CFG.distMax;
      var fx = S.landX + (boatX() - 30 - S.landX) * closeness + Math.sin(S.t * 2.2) * 4;
      if (isRun) fx += Math.sin(S.t * 12) * 7 * S.runDir;
      var fy = WATER + 40 + Math.sin(S.t * 3) * 4;
      return { x: fx, y: fy, run: isRun };
    }

    function drawLine() {
      if (S.phase === "landed") return;
      var tip = rodTip();
      var bx;
      var by;
      if (S.phase === "fight") {
        var fp = fishPos();
        bx = fp.x;
        by = fp.y;
      } else {
        bx = S.bob.x;
        by = S.bob.y;
      }
      var tight = S.phase === "fight";
      var sag = tight ? 1 : S.phase === "wait" ? 14 : 9;
      var over = S.phase === "fight" ? clamp((S.tension - 0.78) / 0.22, 0, 1) : 0;

      ctx.strokeStyle = over > 0.4 ? "rgba(255,138,110,.95)" : "rgba(236,244,232,.55)";
      ctx.lineWidth = tight ? 1.7 : 1;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + bx) / 2, Math.max(tip.y, by) + sag, bx, by - 4);
      ctx.stroke();
    }

    function drawBobber() {
      if (S.phase === "fight" || S.phase === "landed" || S.phase === "lost") return;

      var x = S.bob.x;
      var y = S.bob.y;

      if (S.phase === "idle" || S.phase === "charge") {
        var tip = rodTip();
        x = tip.x + 6;
        y = tip.y + 12;
        px(x - 1, y - 9, 2, 4, "#3a3f42");
        px(x - 3, y - 6, 6, 7, "#f4f2e6");
        px(x - 3, y - 6, 6, 3, "#e0564a");
        return;
      }

      if (S.phase === "cast") {
        px(x - 3, y - 9, 6, 9, "#f4f2e6");
        px(x - 3, y - 9, 6, 4, "#e0564a");
        return;
      }

      var dip = S.phase === "bite" ? 5 : 0;
      px(x - 1, y - 13 + dip, 2, 5, "#3a3f42");
      px(x - 3, y - 9 + dip, 6, 8, "#f4f2e6");
      px(x - 3, y - 9 + dip, 6, 4, "#e0564a");
      px(x - 4, y - 1 + dip, 8, 2, "rgba(20,60,60,.35)");

      if (S.splash > 0.02) {
        ctx.strokeStyle = "rgba(224,248,242," + (S.splash * 0.8) + ")";
        ctx.lineWidth = 1.2;
        var r = 4 + Math.max(0, 0.45 - S.splash) * 34;
        ctx.beginPath();
        ctx.ellipse(x, WATER + 1, r, r * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    function drawFishShadow() {
      if (!S.fish || !S.species) return;
      if (S.phase !== "fight") return;

      var fp = fishPos();
      Art.fish(shadow, S.species, S.fish.trait, S.t);

      var sc = shadow.getContext("2d");
      sc.globalCompositeOperation = "source-atop";
      sc.fillStyle = "rgba(22,84,96,.44)";
      sc.fillRect(0, 0, 128, 80);
      sc.globalCompositeOperation = "source-over";

      ctx.globalAlpha = 0.8;
      ctx.imageSmoothingEnabled = false;
      var fw = 68;
      var fh = 43;
      ctx.drawImage(shadow, fp.x - fw / 2, fp.y - fh / 2, fw, fh);
      ctx.globalAlpha = 1;

      if (fp.run) {
        for (var i = 0; i < 4; i++) {
          var sx = fp.x - 16 + i * 9;
          px(sx, WATER + 1 + (i % 2) * 2, 5, 1, "rgba(238,252,248,.72)");
          px(sx - 7 * S.runDir, WATER + 4 + (i % 2) * 2, 4, 1, "rgba(238,252,248,.45)");
        }
      }
    }

    function drawBiteMark() {
      if (S.phase !== "bite") return;
      var x = S.bob.x;
      var y = S.bob.y - 26;
      px(x - 3, y, 6, 10, "#ffd75e");
      px(x - 3, y + 12, 6, 4, "#ffd75e");
      px(x - 3, y, 6, 2, "#a8771a");
      px(x - 9, y - 2, 3, 3, "rgba(255,215,94,.6)");
      px(x + 7, y + 4, 3, 3, "rgba(255,215,94,.6)");
    }

    function drawBar() {
      if (S.phase !== "fight" && S.phase !== "bite") return;
      var x = 20;
      var y = 189;
      var w = 300;
      var h = 9;
      px(x - 2, y - 2, w + 4, h + 4, "rgba(4,20,26,.82)");
      px(x - 2, y - 2, w + 4, 1, "rgba(180,220,210,.28)");
      px(x, y, w, h, "#12333c");
      px(x + w * 0.88, y, w * 0.12, h, "rgba(196,74,60,.38)");
      px(x + w * 0.2, y, w * 0.68, h, "rgba(84,178,132,.62)");
      px(x + w * 0.2, y, w * 0.68, 1, "rgba(178,240,204,.55)");
      px(x + w * 0.2, y + h - 1, w * 0.68, 1, "rgba(30,90,70,.6)");

      var t = clamp(S.tension, 0, 1);
      var tx = x + w * t;
      var hot = t > 0.93;
      px(tx - 1.5, y - 3, 3, h + 6, hot ? "#ff6b5a" : "#f6ecd0");
      if (hot) px(x, y, w, h, "rgba(255,90,70," + (0.16 + 0.14 * Math.sin(S.t * 18)) + ")");
    }

    function drawCharge() {
      if (S.phase !== "charge") return;
      var x = 20;
      var y = 189;
      var w = 300;
      var h = 9;
      px(x - 2, y - 2, w + 4, h + 4, "rgba(4,20,26,.82)");
      px(x - 2, y - 2, w + 4, 1, "rgba(180,220,210,.28)");
      px(x, y, w, h, "#12333c");
      var p = clamp(S.power, 0, 1);
      px(x, y, w * p, h, p > 0.82 ? "#ffb45e" : "#6fd0b0");
      px(x, y, w * p, 1, "rgba(255,255,255,.4)");
      px(x + w * 0.86, y, 2, h, "rgba(255,255,255,.35)");
    }

    function render() {
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, W, H);
      drawSky();
      drawWater();
      drawFishShadow();
      drawBoat();
      drawRod();
      drawLine();
      drawBobber();
      drawBiteMark();
      drawCharge();
      drawBar();

      if (S.phase === "landed" && S.fish && S.species) {
        var pop = clamp((2.6 - S.resultT) * 5, 0, 1);
        var lift = (1 - pop) * 8;
        var trait = Sea.traits.filter(function (t) { return t.id === S.fish.trait; })[0];
        px(166, 8 + lift, 166, 62, "rgba(8,28,34,.9)");
        px(166, 8 + lift, 166, 2, trait ? trait.color : "#9bacad");
        ctx.fillStyle = "#f6f0dd";
        ctx.font = "600 12px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "left";
        ctx.fillText(S.species.name, 174, 26 + lift);
        ctx.fillStyle = "rgba(214,236,228,.8)";
        ctx.font = "9px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText((trait ? trait.name : "普通") + " · " + S.fish.length + " cm · " + S.fish.weight + " g", 174, 40 + lift);
        ctx.fillStyle = "#ffd98a";
        ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText("+" + S.fish.value, 174, 56 + lift);
        Art.fish(shadow, S.species, S.fish.trait, S.t);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(shadow, 272, 18 + lift, 52, 33);
      }

      tick++;
      if (tick % 6 === 0 && hooks.onTick) hooks.onTick(S);
    }

    function frame(now) {
      if (!running) return;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      update(dt);
      render();
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (running) return;
      running = true;
      resize();
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    function destroy() {
      stop();
      if (ro) ro.disconnect();
    }

    var ro = null;
    if (root.ResizeObserver) {
      ro = new ResizeObserver(function () { resize(); });
      ro.observe(canvas);
    }

    function setStreaming(v) {
      S.stream = !!v;
      if (S.stream && S.phase === "idle") S.auto = pick(0.35, 1.1);
      if (!S.stream) S.auto = 0;
    }

    function reset() {
      var keep = { catches: S.catches, streak: S.streak, best: S.best, stream: S.stream };
      S = fresh();
      S.catches = keep.catches;
      S.best = keep.best;
      S.stream = keep.stream;
      notify();
    }

    var debug = {
      state: function () { return S; },
      set: function (patch) {
        Object.keys(patch).forEach(function (k) { S[k] = patch[k]; });
        render();
      },
      jump: function (phase, power) {
        if (phase === "charge") {
          S.phase = "charge";
          S.power = power || 0.6;
        } else if (phase === "cast") {
          cast(power || 0.7);
        } else if (phase === "wait") {
          S.phase = "wait";
          S.landX = 212 + (power || 0.7) * 106;
          S.bob.x = S.landX;
          S.bob.y = WATER;
          S.wait = 99;
        } else if (phase === "bite") {
          S.power = power || 0.7;
          bite();
        } else if (phase === "fight") {
          if (!S.fish) {
            S.power = power || 0.7;
            bite();
          }
          S.phase = "fight";
          S.dist = CFG.distMax * 0.7;
          S.tension = 0.6;
          S.reel = true;
        } else if (phase === "landed") {
          if (!S.fish) {
            S.power = power || 0.7;
            bite();
          }
          S.dist = 0;
          land();
        }
        render();
      },
      step: function (seconds) {
        var n = Math.round((seconds || 1) * 60);
        for (var i = 0; i < n; i++) update(1 / 60);
        render();
      },
      config: CFG
    };

    return {
      start: start,
      stop: stop,
      destroy: destroy,
      press: press,
      release: release,
      setStreaming: setStreaming,
      reset: reset,
      resize: resize,
      debug: debug,
      state: function () { return S; }
    };
  }

  root.SnowFishing = { create: create, CFG: CFG };
})(typeof window === "undefined" ? globalThis : window);
