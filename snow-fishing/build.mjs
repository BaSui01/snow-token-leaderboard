import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

const HEAD = `// ==UserScript==
// @name         摸鱼 · 等待钓鱼
// @namespace    kedou
// @version      0.3.0
// @description  等 AI 生成时在顶栏钓两竿：抛竿、咬钩、收线、来回溜鱼；浮层可拖动，鱼获进图鉴。
// @author       kedou
// @icon         lucide:Fish
// @snow-target  client
// @match        snow://client/*
// @snow-view    *
// @snow-scope   global
// @run-at       document-idle
// @grant        GM_getValue
// @grant        GM_setValue
// ==/UserScript==
`;

const PARTS = [
  "src/vendor/fish-designs.js",
  "src/vendor/catalog.js",
  "src/vendor/art.js",
  "src/game.js",
  "src/ui.js"
];

const body = PARTS.map((p) => fs.readFileSync(path.join(here, p), "utf8").trimEnd()).join("\n\n");
fs.writeFileSync(path.join(here, "snow-fishing.user.js"), HEAD + "\n" + body + "\n", "utf8");

const stat = fs.statSync(path.join(here, "snow-fishing.user.js"));
console.log(`snow-fishing.user.js  ${(stat.size / 1024).toFixed(1)} KB`);


