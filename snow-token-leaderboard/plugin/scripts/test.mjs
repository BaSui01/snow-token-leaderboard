import { build } from "esbuild";
import { spawn } from "node:child_process";
import { readFile, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, "..");
const testDir = path.join(root, "dist-test");
const testOut = path.join(testDir, "core.test.mjs");

function fail(message) {
  console.error("[static] FAIL " + message);
  process.exitCode = 1;
}

function pass(message) {
  console.log("[static] PASS " + message);
}

await rm(testDir, { recursive: true, force: true });

await build({
  absWorkingDir: root,
  entryPoints: [path.join(root, "test/core.test.ts")],
  outfile: testOut,
  bundle: true,
  splitting: false,
  platform: "node",
  format: "esm",
  target: "node20",
  logLevel: "info",
});

const testCode = await new Promise((resolve) => {
  const child = spawn(process.execPath, ["--test", testOut], {
    cwd: root,
    stdio: "inherit",
  });
  child.on("exit", (code) => resolve(code === null ? 1 : code));
});

if (testCode !== 0) {
  process.exit(testCode);
}

const userscriptSource = await readFile(path.join(root, "src/userscript.ts"), "utf8");
const userscriptBundle = await readFile(
  path.join(root, "snow-token-leaderboard.user.js"),
  "utf8",
);

const emoji = /[\u{1F000}-\u{1FAFF}\u{1F1E6}-\u{1F1FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;
if (emoji.test(userscriptBundle)) {
  fail("snow-token-leaderboard.user.js 含 emoji 字符");
} else {
  pass("snow-token-leaderboard.user.js 不含 emoji");
}

const headerChecks = [
  "// ==UserScript==",
  "// @name         排行榜徽标",
  "// @namespace    kedou",
  "// @snow-target  client",
  "// @snow-scope   global",
  "// @snow-privacy usage",
  "// @run-at       document-idle",
  "// ==/UserScript==",
];
let headerOk = true;
for (const line of headerChecks) {
  if (!userscriptBundle.includes(line)) {
    headerOk = false;
    fail("脚本元数据头缺少：" + line);
  }
}
if (headerOk) pass("脚本元数据头与契约一致");

if (userscriptBundle.includes("position:fixed;left:50%")) {
  pass("胶囊固定在顶栏水平居中位置");
} else {
  fail("胶囊缺少 fixed 水平居中定位");
}

if (userscriptBundle.includes("topbar.actions")) {
  fail("胶囊仍依赖 topbar.actions 插槽");
} else {
  pass("胶囊不再依赖顶栏插槽");
}

if (userscriptSource.includes("innerHTML")) {
  fail("userscript.ts 使用 innerHTML 渲染");
} else {
  pass("userscript.ts 未使用 innerHTML");
}

const sensitiveAssignments = [
  "apiKey:",
  "baseUrl:",
  "conversationId:",
  "directoryId:",
  "apiProfileName:",
];
let leak = false;
for (const token of sensitiveAssignments) {
  if (userscriptBundle.includes(token)) {
    leak = true;
    fail("user.js 出现可疑敏感字段赋值：" + token);
  }
}
if (!leak) pass("user.js 上报路径未出现敏感字段赋值");
