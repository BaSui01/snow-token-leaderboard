import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = here.replace(/\\test$/, "");

function makeCanvas() {
  const canvas = {
    width: 680,
    height: 420,
    clientWidth: 340,
    clientHeight: 210,
    style: {},
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 340, bottom: 210, width: 340, height: 210 }),
    setPointerCapture() {},
    releasePointerCapture() {},
    focus() {}
  };
  const gradient = { addColorStop() {} };
  const target = {
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }),
    measureText: () => ({ width: 10 }),
    canvas
  };
  const ctx = new Proxy(target, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === "then") return undefined;
      if (typeof k === "string") return function () {};
      return undefined;
    },
    set(t, k, v) {
      t[k] = v;
      return true;
    }
  });
  canvas.getContext = () => ctx;
  return canvas;
}

globalThis.window = globalThis;
globalThis.document = { createElement: () => makeCanvas(), readyState: "complete" };
globalThis.devicePixelRatio = 2;
globalThis.innerWidth = 900;
globalThis.innerHeight = 700;
globalThis.requestAnimationFrame = () => 0;
globalThis.cancelAnimationFrame = () => {};
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
}

for (const rel of ["src/vendor/fish-designs.js", "src/vendor/catalog.js", "src/vendor/art.js", "src/game.js"]) {
  const code = fs.readFileSync(path.join(root, rel), "utf8");
  new Function("window", "globalThis", code)(globalThis, globalThis);
}

const fails = [];
let passed = 0;

function ok(name, cond, extra) {
  if (cond) {
    passed++;
    console.log("PASS " + name + (extra ? "  " + extra : ""));
  } else {
    fails.push(name);
    console.log("FAIL " + name + (extra ? "  " + extra : ""));
  }
}

const caught = [];
const g = globalThis.SnowFishing.create(makeCanvas(), {
  onCatch: (r, sp, streak) => caught.push({ r, sp, streak })
});
g.start();

function step(sec) {
  g.debug.step(sec);
  return g.state();
}

ok("初始 idle", g.state().phase === "idle", g.state().phase);
g.press();
ok("按下进入蓄力", g.state().phase === "charge");
step(0.8);
const pw = g.state().power;
ok("蓄力值递增", pw > 0.1 && pw < 1, "power=" + pw.toFixed(2));
g.release();
ok("松开抛竿", g.state().phase === "cast", g.state().phase);
step(0.55);
ok("落水进入等待", g.state().phase === "wait", g.state().phase);

g.debug.jump("bite", 0.7);
const s1 = g.state();
ok("咬钩生成鱼", s1.phase === "bite" && !!s1.fish && !!s1.species, s1.species && s1.species.name);
ok("咬钩窗口 1.0-1.45s", s1.bite > 0.95 && s1.bite <= 1.45, "window=" + s1.bite.toFixed(2));

g.press();
ok("点击收线进入溜鱼", g.state().phase === "fight");
const d0 = g.state().dist;
const t0 = g.state().tension;
step(1.0);
ok("按住收线：距离变短", g.state().dist < d0, d0.toFixed(1) + " -> " + g.state().dist.toFixed(1));
ok("按住收线：张力上升", g.state().tension > t0, t0.toFixed(2) + " -> " + g.state().tension.toFixed(2));

const t1 = g.state().tension;
g.release();
step(0.7);
ok("松手：张力回落", g.state().tension < t1, t1.toFixed(2) + " -> " + g.state().tension.toFixed(2));

g.debug.jump("fight", 0.7);
g.debug.set({ dist: 0.6, tension: 0.5 });
g.press();
step(1.2);
ok("距离归零后上岸", g.state().phase === "landed" || g.state().phase === "idle", g.state().phase);
ok("上岸回调触发", caught.length === 1, "catches=" + caught.length);
if (caught.length) ok("鱼获含名称与价值", !!caught[0].sp.name && caught[0].r.value > 0, caught[0].sp.name + " +" + caught[0].r.value);
step(3);
ok("展示后回到 idle", g.state().phase === "idle", g.state().phase);

g.debug.jump("fight", 0.7);
g.debug.set({ tension: 1.4, over: 0 });
step(0.8);
ok("张力过载断线", g.state().phase === "lost" && g.state().message === "线断了", g.state().phase + "/" + g.state().message);

g.debug.jump("fight", 0.7);
g.release();
g.debug.set({ tension: 0, slack: 0 });
step(2.0);
ok("松线太久脱钩", g.state().phase === "lost" && g.state().message === "鱼脱钩了", g.state().phase + "/" + g.state().message);

g.debug.set({ phase: "idle", message: "" });
g.debug.jump("bite", 0.7);
g.debug.set({ bite: 0.01 });
step(0.1);
ok("咬钩未收线跑鱼", g.state().phase === "lost", g.state().phase + "/" + g.state().message);

function play(high, low) {
  g.debug.set({ phase: "idle", fish: null, species: null, message: "", messageT: 0, streak: 0, dist: 0, tension: 0.3, over: 0, slack: 0, reel: false });
  g.debug.jump("bite", 0.72);
  g.press();
  let t = 0;
  let held = true;
  while (t < 25) {
    const S = g.state();
    if (S.phase === "landed" || S.phase === "idle") return { ok: true, t };
    if (S.phase === "lost") return { ok: false, t, why: S.message };
    if (S.tension > high && held) { g.release(); held = false; }
    else if (S.tension < low && !held) { g.press(); held = true; }
    g.debug.step(1 / 60);
    t += 1 / 60;
  }
  return { ok: false, t, why: "超时" };
}

let wins = 0;
let times = [];
for (let i = 0; i < 120; i++) {
  const r = play(0.82, 0.55);
  if (r.ok) { wins++; times.push(r.t); }
}
const avg = times.reduce((a, b) => a + b, 0) / (times.length || 1);
ok("常规策略 120 局全胜", wins === 120, wins + "/120  平均 " + avg.toFixed(1) + "s");

g.debug.set({ phase: "idle", fish: null, species: null, message: "", streak: 0, dist: 0, tension: 0.3, over: 0, slack: 0, reel: false });
g.debug.jump("bite", 0.72);
g.press();
step(3);
ok("一直按住会断线", g.state().phase === "lost", g.state().phase + "/" + g.state().message + " 张力=" + g.state().tension.toFixed(2));

console.log("\n" + (fails.length ? fails.length + " 项失败" : "全部通过") + "（" + passed + " 项）");
process.exit(fails.length ? 1 : 0);
