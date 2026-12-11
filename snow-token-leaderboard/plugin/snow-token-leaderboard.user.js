// ==UserScript==
// @name         排行榜徽标
// @name:en      Token Leaderboard Badge
// @namespace    kedou
// @version      1.3.0
// @description  在顶部状态栏居中显示 Snow App Token 用量排行与距上一名差值
// @author       kedou
// @license      CC-BY-NC-SA-4.0
// @icon         lucide:Trophy
// @snow-target  client
// @snow-scope   global
// @snow-privacy usage
// @run-at       document-idle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_addStyle
// ==/UserScript==


"use strict";
(() => {
  // src/core.ts
  var STORAGE_KEYS = {
    config: "snow.tokenLeaderboard.config.v1",
    rank: "snow.tokenLeaderboard.rank.v1"
  };
  var EVENTS = {
    configChanged: "snow-token-leaderboard:config-changed",
    syncNow: "snow-token-leaderboard:sync-now",
    rankChanged: "snow-token-leaderboard:rank-changed",
    openSettings: "snow-token-leaderboard:open-settings"
  };
  var DEFAULT_SERVER_URL = "https://snow-token-leaderboard.fly.dev";
  var DEFAULT_RANGE = "7d";
  var MIN_INTERVAL_MINUTES = 5;
  var MAX_INTERVAL_MINUTES = 60;
  var DEFAULT_INTERVAL_MINUTES = 10;
  var RANGES = [
    { value: "today", label: "\u4ECA\u5929", labelKey: "range.today" },
    { value: "7d", label: "\u8FD1 7 \u5929", labelKey: "range.7d" },
    { value: "30d", label: "\u8FD1 30 \u5929", labelKey: "range.30d" },
    { value: "all", label: "\u5168\u90E8", labelKey: "range.all" }
  ];
  var DEFAULT_CONFIG = {
    clientId: "",
    clientSecret: "",
    deviceId: "",
    accountBound: false,
    displayName: "\u672A\u547D\u540D\u7528\u6237",
    serverUrl: DEFAULT_SERVER_URL,
    range: DEFAULT_RANGE,
    autoSync: true,
    intervalMinutes: DEFAULT_INTERVAL_MINUTES
  };
  var DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
  var memoryStorage = /* @__PURE__ */ new Map();
  var storageBroken = false;
  function storageAvailable() {
    try {
      return typeof localStorage !== "undefined" && localStorage !== null;
    } catch {
      return false;
    }
  }
  function readStorage(key) {
    if (!storageBroken && storageAvailable()) {
      try {
        return localStorage.getItem(key);
      } catch {
        storageBroken = true;
      }
    }
    return memoryStorage.get(key) ?? null;
  }
  function writeStorage(key, value) {
    memoryStorage.set(key, value);
    if (storageAvailable()) {
      try {
        localStorage.setItem(key, value);
      } catch {
        storageBroken = true;
      }
    }
  }
  function removeStorage(key) {
    memoryStorage.delete(key);
    if (storageAvailable()) {
      try {
        localStorage.removeItem(key);
      } catch {
        storageBroken = true;
      }
    }
  }
  function safeJsonParse(text, fallback) {
    if (typeof text !== "string" || text === "") return fallback;
    try {
      return JSON.parse(text);
    } catch {
      return fallback;
    }
  }
  function isPlainObject(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }
  function formatDateTime(value) {
    if (typeof value !== "string" || value === "") return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    try {
      return date.toLocaleString("zh-CN", { hour12: false });
    } catch {
      return value;
    }
  }
  function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }
  function isFiniteNumber(value) {
    return typeof value === "number" && Number.isFinite(value);
  }
  function toInt(value) {
    if (!isFiniteNumber(value)) return 0;
    const truncated = Math.trunc(value);
    return truncated > 0 ? truncated : 0;
  }
  function trimTrailingZeros(text) {
    if (!text.includes(".")) return text;
    return text.replace(/0+$/, "").replace(/\.$/, "");
  }
  function formatTokens(value) {
    const n = isFiniteNumber(value) ? value : 0;
    const abs = Math.abs(n);
    if (abs >= 1e9) return trimTrailingZeros((n / 1e9).toFixed(2)) + "B";
    if (abs >= 1e6) return trimTrailingZeros((n / 1e6).toFixed(1)) + "M";
    if (abs >= 1e3) return String(Math.round(n / 1e3)) + "k";
    return String(Math.round(n));
  }
  function formatExact(value) {
    const n = isFiniteNumber(value) ? Math.round(value) : 0;
    try {
      return n.toLocaleString("zh-CN");
    } catch {
      return String(n);
    }
  }
  function formatGap(value) {
    return formatTokens(Math.abs(isFiniteNumber(value) ? value : 0));
  }
  function pillText(rank, configured = true) {
    if (!configured) return "\u6392\u884C\u699C\u672A\u914D\u7F6E";
    if (!rank || rank.rank < 1) return "\u540C\u6B65\u5931\u8D25";
    if (rank.rank === 1) {
      if (rank.totalUsers > 1) {
        return "#1 \xB7 \u9886\u5148 " + formatGap(rank.nextUser ? rank.nextUser.leadTokens ?? 0 : 0);
      }
      return "#1";
    }
    const gap = rank.prevUser ? rank.prevUser.gapTokens ?? 0 : 0;
    return "#" + rank.rank + " \xB7 \u8DDD\u4E0A\u540D " + formatGap(gap);
  }
  function isRangeValue(value) {
    if (typeof value !== "string") return false;
    for (const option of RANGES) {
      if (option.value === value) return true;
    }
    return false;
  }
  function rangeLabel(range) {
    for (const option of RANGES) {
      if (option.value === range) return option.label;
    }
    return "";
  }
  function todayString(value) {
    const date = value === void 0 ? /* @__PURE__ */ new Date() : new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  function parseHttpUrl(value) {
    if (!value) return null;
    let parsed;
    try {
      parsed = new URL(value);
    } catch {
      return null;
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    if (!parsed.hostname) return null;
    return parsed;
  }
  function clampInterval(value, fallback = DEFAULT_INTERVAL_MINUTES) {
    const base = isFiniteNumber(fallback) ? fallback : DEFAULT_INTERVAL_MINUTES;
    if (value === null || value === void 0 || value === "") {
      return clampInterval(base, DEFAULT_INTERVAL_MINUTES);
    }
    const n = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(n)) return clampInterval(base, DEFAULT_INTERVAL_MINUTES);
    return Math.min(MAX_INTERVAL_MINUTES, Math.max(MIN_INTERVAL_MINUTES, Math.round(n)));
  }
  function validateConfig(input) {
    const source = isRecord(input) ? input : {};
    const errors = {};
    const displayName = typeof source.displayName === "string" ? source.displayName.trim() : "";
    const length = Array.from(displayName).length;
    if (length < 1 || length > 32) {
      errors.displayName = "\u6635\u79F0\u9700\u4E3A 1-32 \u4E2A\u5B57\u7B26";
    }
    const serverUrl = DEFAULT_SERVER_URL;
    const range = isRangeValue(source.range) ? source.range : DEFAULT_RANGE;
    const intervalMinutes = clampInterval(source.intervalMinutes);
    const clientId = typeof source.clientId === "string" ? source.clientId.trim() : "";
    const clientSecret = typeof source.clientSecret === "string" ? source.clientSecret.trim() : "";
    const autoSync = typeof source.autoSync === "boolean" ? source.autoSync : true;
    const deviceId = typeof source.deviceId === "string" ? source.deviceId.trim() : "";
    const accountBound = source.accountBound === true;
    const config = {
      clientId,
      clientSecret,
      deviceId,
      accountBound,
      displayName,
      serverUrl,
      range,
      autoSync,
      intervalMinutes
    };
    return { ok: Object.keys(errors).length === 0, config, errors };
  }
  function mergeWithDefaults(input) {
    if (!isRecord(input)) return { ...DEFAULT_CONFIG };
    return validateConfig({ ...DEFAULT_CONFIG, ...input }).config;
  }
  function loadConfig() {
    const raw = readStorage(STORAGE_KEYS.config);
    if (raw === null) return { ...DEFAULT_CONFIG };
    const parsed = safeJsonParse(raw, null);
    return mergeWithDefaults(parsed);
  }
  function readStoredConfig() {
    const raw = readStorage(STORAGE_KEYS.config);
    if (raw === null || raw === "") return null;
    const parsed = safeJsonParse(raw, null);
    if (!isRecord(parsed)) return null;
    return mergeWithDefaults(parsed);
  }
  function saveConfig(config) {
    const normalized = mergeWithDefaults({ ...DEFAULT_CONFIG, ...config });
    writeStorage(STORAGE_KEYS.config, JSON.stringify(normalized));
    return normalized;
  }
  function normalizeRankUser(value) {
    if (!isRecord(value)) return null;
    const displayName = typeof value.displayName === "string" ? value.displayName : "";
    const tokens = toInt(value.tokens);
    const user = { displayName, tokens };
    if (value.gapTokens !== void 0) user.gapTokens = toInt(value.gapTokens);
    if (value.leadTokens !== void 0) user.leadTokens = toInt(value.leadTokens);
    return user;
  }
  function normalizeRank(value) {
    const source = isRecord(value) ? value : {};
    return {
      rank: toInt(source.rank),
      totalUsers: toInt(source.totalUsers),
      myTokens: toInt(source.myTokens),
      range: isRangeValue(source.range) ? source.range : DEFAULT_RANGE,
      prevUser: normalizeRankUser(source.prevUser),
      nextUser: normalizeRankUser(source.nextUser),
      leaderboardUrl: typeof source.leaderboardUrl === "string" ? source.leaderboardUrl : "",
      updatedAt: typeof source.updatedAt === "string" ? source.updatedAt : "",
      lastError: typeof source.lastError === "string" ? source.lastError : ""
    };
  }
  function emptyRank(range = DEFAULT_RANGE, lastError = "") {
    return {
      rank: 0,
      totalUsers: 0,
      myTokens: 0,
      range,
      prevUser: null,
      nextUser: null,
      leaderboardUrl: "",
      updatedAt: "",
      lastError
    };
  }
  function loadRank() {
    const raw = readStorage(STORAGE_KEYS.rank);
    if (raw === null || raw === "") return null;
    const parsed = safeJsonParse(raw, null);
    if (!isRecord(parsed)) return null;
    return normalizeRank(parsed);
  }
  function saveRank(rank) {
    const normalized = normalizeRank({ ...emptyRank(), ...rank });
    writeStorage(STORAGE_KEYS.rank, JSON.stringify(normalized));
    return normalized;
  }
  function clearRank() {
    removeStorage(STORAGE_KEYS.rank);
  }
  function getCrypto() {
    try {
      const scope = globalThis;
      const candidate = scope.crypto;
      if (candidate && typeof candidate === "object") return candidate;
    } catch {
      return void 0;
    }
    return void 0;
  }
  function randomBytes(length) {
    const bytes = new Uint8Array(length);
    const cryptoApi = getCrypto();
    if (cryptoApi && typeof cryptoApi.getRandomValues === "function") {
      try {
        cryptoApi.getRandomValues(bytes);
        return bytes;
      } catch {
        bytes.fill(0);
      }
    }
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
    return bytes;
  }
  function bytesToHex(bytes) {
    let out = "";
    for (let i = 0; i < bytes.length; i += 1) {
      out += bytes[i].toString(16).padStart(2, "0");
    }
    return out;
  }
  function createClientId() {
    const cryptoApi = getCrypto();
    if (cryptoApi && typeof cryptoApi.randomUUID === "function") {
      try {
        return cryptoApi.randomUUID();
      } catch {
        const fallbackBytes = randomBytes(16);
        return formatUuid(fallbackBytes);
      }
    }
    return formatUuid(randomBytes(16));
  }
  function formatUuid(bytes) {
    const copy = new Uint8Array(bytes);
    copy[6] = copy[6] & 15 | 64;
    copy[8] = copy[8] & 63 | 128;
    const hex = bytesToHex(copy);
    return [
      hex.slice(0, 8),
      hex.slice(8, 12),
      hex.slice(12, 16),
      hex.slice(16, 20),
      hex.slice(20, 32)
    ].join("-");
  }
  function generateIdentity() {
    return {
      clientId: createClientId(),
      clientSecret: bytesToHex(randomBytes(32))
    };
  }
  function generateDeviceId() {
    return createClientId();
  }
  var ACCOUNT_KEY_PREFIX = "snow-lb:v1:";
  var ACCOUNT_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
  function encodeAccountKey(clientId, clientSecret) {
    const raw = clientId + ":" + clientSecret;
    const bytes = new TextEncoder().encode(raw);
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return ACCOUNT_KEY_PREFIX + btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decodeAccountKey(value) {
    if (typeof value !== "string" || !value.startsWith(ACCOUNT_KEY_PREFIX)) return null;
    let encoded = value.slice(ACCOUNT_KEY_PREFIX.length).trim().replace(/-/g, "+").replace(/_/g, "/");
    while (encoded.length % 4 !== 0) encoded += "=";
    try {
      const binary = atob(encoded);
      const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
      const raw = new TextDecoder().decode(bytes);
      const separator = raw.indexOf(":");
      if (separator <= 0) return null;
      const clientId = raw.slice(0, separator);
      const clientSecret = raw.slice(separator + 1);
      if (!ACCOUNT_ID_PATTERN.test(clientId)) return null;
      if (clientSecret.length < 16 || clientSecret.length > 128) return null;
      return { clientId, clientSecret };
    } catch {
      return null;
    }
  }
  function withIdentity(config) {
    const next = { ...config };
    if (!next.clientId) next.clientId = createClientId();
    if (!next.clientSecret) next.clientSecret = bytesToHex(randomBytes(32));
    if (!next.deviceId) next.deviceId = createClientId();
    next.accountBound = next.accountBound || Boolean(next.clientId && next.clientSecret);
    return next;
  }
  function compareAggregated(a, b) {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    if (a.modelName !== b.modelName) return a.modelName < b.modelName ? -1 : 1;
    return 0;
  }
  function buildRecordsFromBreakdown(daily, models) {
    const modelTotals = /* @__PURE__ */ new Map();
    for (const raw of models) {
      if (!isRecord(raw)) continue;
      const model = typeof raw.model === "string" ? raw.model.trim() : "";
      if (!model) continue;
      modelTotals.set(model, (modelTotals.get(model) ?? 0) + toInt(raw.totalTokens));
    }
    let topModel = "unknown";
    let best = -1;
    for (const [model, tokens] of modelTotals) {
      if (tokens > best) {
        best = tokens;
        topModel = model;
      }
    }
    const rows = [];
    for (const raw of daily) {
      if (!isRecord(raw)) continue;
      const date = typeof raw.date === "string" ? raw.date.slice(0, 10) : "";
      if (!DATE_PATTERN.test(date)) continue;
      const input = toInt(raw.totalInputTokens);
      const cacheRead = Math.min(toInt(raw.totalCacheReadInputTokens), input);
      const output = toInt(raw.totalOutputTokens);
      const total = isFiniteNumber(raw.totalTokens) ? toInt(raw.totalTokens) : input + output;
      rows.push({
        date,
        modelName: topModel,
        totalTokens: total,
        inputTokens: Math.max(0, input - cacheRead),
        outputTokens: output,
        cacheReadTokens: cacheRead,
        cacheWriteTokens: toInt(raw.totalCacheCreationInputTokens),
        requests: toInt(raw.totalRequests),
        errors: toInt(raw.errorRequests)
      });
    }
    return rows.sort(compareAggregated);
  }
  function buildBatchPayload(records, range, identity) {
    const source = identity ?? {};
    const payloadRecords = [];
    for (const record of records) {
      payloadRecords.push({
        date: record.date,
        modelName: record.modelName,
        totalTokens: toInt(record.totalTokens),
        inputTokens: toInt(record.inputTokens),
        outputTokens: toInt(record.outputTokens),
        cacheReadTokens: toInt(record.cacheReadTokens),
        cacheWriteTokens: toInt(record.cacheWriteTokens),
        requests: toInt(record.requests),
        errors: toInt(record.errors)
      });
    }
    return {
      clientId: typeof source.clientId === "string" ? source.clientId : "",
      clientSecret: typeof source.clientSecret === "string" ? source.clientSecret : "",
      deviceId: typeof source.deviceId === "string" ? source.deviceId : "legacy",
      displayName: typeof source.displayName === "string" ? source.displayName.trim() : "",
      range: isRangeValue(range) ? range : DEFAULT_RANGE,
      records: payloadRecords
    };
  }

  // src/userscript.ts
  var ROOT_ID = "snow-token-leaderboard-root";
  var TOOLTIP_ID = "snow-token-leaderboard-tooltip";
  var BATCH_SIZE = 800;
  var SYNC_TIMEOUT_MS = 3e4;
  var TROPHY_PATHS = [
    "M6 9H4.5a2.5 2.5 0 0 1 0-5H6",
    "M18 9h1.5a2.5 2.5 0 0 0 0-5H18",
    "M4 22h16",
    "M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22",
    "M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22",
    "M18 2H6v7a6 6 0 0 0 12 0V2Z"
  ];
  var SCRIPT_CSS = `
#${ROOT_ID}{position:fixed;left:50%;transform:translateX(-50%);top:9px;z-index:2147482000;display:inline-flex;align-items:center;justify-content:center;min-width:0;max-width:calc(100vw - 32px);-webkit-app-region:no-drag}
.stl-pill{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border:1px solid var(--border-color, GrayText);border-radius:999px;background:var(--bg-secondary, Canvas);color:var(--text-primary, CanvasText);font-size:12px;line-height:1;font-family:inherit;cursor:pointer;transition:opacity .15s ease,background .15s ease,border-color .15s ease;max-width:240px}
.stl-pill:hover{background:var(--bg-primary, ButtonFace)}
.stl-pill:focus-visible{outline:2px solid var(--accent-color, Highlight);outline-offset:2px}
.stl-pill.is-first{border-color:var(--accent-green, Green);color:var(--accent-green, Green)}
.stl-pill.is-stale{opacity:.75}
.stl-pill.is-unconfigured{opacity:.8;border-style:dashed}
.stl-pill.is-syncing{opacity:.6}
.stl-pill-icon{display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;flex:0 0 auto}
.stl-pill-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.stl-tooltip{position:fixed;z-index:2147483000;width:248px;max-width:calc(100vw - 16px);padding:8px 10px;border:1px solid var(--border-color, GrayText);border-radius:8px;background:var(--bg-secondary, Canvas);color:var(--text-primary, CanvasText);font-size:12px;line-height:1.5;box-shadow:var(--shadow-md, 0 8px 24px rgba(15,23,42,.12));pointer-events:none;box-sizing:border-box}
.stl-tooltip[hidden]{display:none}
.stl-tooltip-row{display:flex;gap:8px;justify-content:space-between;align-items:baseline;min-width:0}
.stl-tooltip-key{flex:0 0 auto;color:var(--text-secondary, GrayText)}
.stl-tooltip-val{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right}
.stl-popover{position:fixed;z-index:2147483001;width:320px;max-width:calc(100vw - 16px);max-height:75vh;overflow-y:auto;padding:12px;border:1px solid var(--border-color, GrayText);border-radius:10px;background:var(--bg-secondary, Canvas);color:var(--text-primary, CanvasText);font-size:12px;line-height:1.5;box-shadow:var(--shadow-md, 0 12px 32px rgba(15,23,42,.16));box-sizing:border-box}
.stl-popover[hidden]{display:none}
.stl-popover-title{margin:0 0 8px;font-size:13px;font-weight:600;color:var(--text-primary, CanvasText);overflow-wrap:anywhere}
.stl-card{display:flex;flex-direction:column;gap:8px;min-width:0;padding:10px;border:1px solid var(--border-color, GrayText);border-radius:8px;background:var(--bg-primary, Canvas);box-sizing:border-box;margin-bottom:8px}
.stl-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.stl-card-title{display:flex;align-items:center;gap:6px;min-width:0;font-size:12px;font-weight:600;overflow-wrap:anywhere}
.stl-card-title svg{flex:0 0 auto;color:var(--text-secondary, GrayText)}
.stl-badge{flex:0 0 auto;padding:1px 8px;border-radius:999px;border:1px solid var(--accent-color, Highlight);color:var(--accent-color, Highlight);font-size:11px;font-weight:600;font-variant-numeric:tabular-nums}
.stl-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:6px;min-width:0}
.stl-metric{display:flex;flex-direction:column;gap:2px;min-width:0;padding:6px 8px;border-radius:6px;background:var(--bg-secondary, Canvas)}
.stl-metric-label{font-size:11px;color:var(--text-secondary, GrayText);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.stl-metric-value{font-size:14px;font-weight:600;font-variant-numeric:tabular-nums;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.stl-metric-sub{font-size:11px;color:var(--text-secondary, GrayText);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.stl-menu{display:flex;flex-direction:column;gap:2px;margin-bottom:6px}
.stl-menu-item{display:flex;align-items:center;width:100%;padding:8px 10px;border:0;border-radius:6px;background:transparent;color:inherit;font-size:12px;font-family:inherit;text-align:left;cursor:pointer}
.stl-menu-item:hover{background:var(--bg-primary, ButtonFace)}
.stl-menu-item:focus-visible{outline:2px solid var(--accent-color, Highlight);outline-offset:0;background:var(--bg-primary, ButtonFace)}
.stl-form{display:flex;flex-direction:column;gap:8px}
.stl-field{display:flex;flex-direction:column;gap:4px;min-width:0}
.stl-label{font-size:11px;color:var(--text-secondary, GrayText)}
.stl-input,.stl-select{width:100%;box-sizing:border-box;height:28px;padding:0 8px;border:1px solid var(--border-color, GrayText);border-radius:6px;background:var(--bg-primary, Canvas);color:var(--text-primary, CanvasText);font-size:12px;font-family:inherit}
.stl-input:focus-visible,.stl-select:focus-visible{outline:2px solid var(--accent-color, Highlight);outline-offset:1px}
.stl-input.is-invalid{border-color:var(--accent-red, #dc2626)}
.stl-input[readonly]{color:var(--text-secondary, GrayText)}
.stl-check{display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;min-width:0}
.stl-check input{accent-color:var(--accent-color, Highlight);flex:0 0 auto}
.stl-actions{display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-width:0}
.stl-inline-row{display:flex;align-items:center;gap:6px;min-width:0}
.stl-clientid{flex:1 1 auto;min-width:0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;text-overflow:ellipsis}
.stl-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:28px;padding:0 10px;border:1px solid var(--border-color, GrayText);border-radius:6px;background:var(--bg-primary, ButtonFace);color:var(--text-primary, CanvasText);font-size:12px;font-family:inherit;cursor:pointer;box-sizing:border-box;white-space:nowrap}
.stl-btn:hover{background:var(--bg-secondary, ButtonFace)}
.stl-btn:focus-visible{outline:2px solid var(--accent-color, Highlight);outline-offset:1px}
.stl-btn-primary{border-color:var(--accent-color, Highlight);background:var(--accent-color, Highlight);color:var(--on-solid, #fff)}
.stl-btn-primary:hover{background:var(--accent-color, Highlight);opacity:.9}
.stl-btn:disabled{opacity:.5;cursor:default}
.stl-hint{font-size:11px;color:var(--text-secondary, GrayText);overflow-wrap:anywhere}
.stl-hint.is-error{color:var(--accent-red, #dc2626)}
.stl-hint.is-ok{color:var(--accent-green, Green)}
.stl-status{margin:0;font-size:11px;color:var(--text-secondary, GrayText);overflow-wrap:anywhere}
.stl-status.is-error,.stl-status.is-warn{color:var(--accent-red, #dc2626)}
.stl-status.is-ok{color:var(--accent-green, Green)}
.stl-meta{display:flex;flex-wrap:wrap;gap:4px 10px;min-width:0;font-size:11px;color:var(--text-secondary, GrayText)}
.stl-meta span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.stl-links{display:flex;flex-direction:column;gap:4px;min-width:0}
.stl-link{display:inline-flex;align-items:center;gap:4px;min-width:0;color:var(--accent-color, Highlight);text-decoration:none;font-size:11px;overflow-wrap:anywhere}
.stl-link:hover{text-decoration:underline}
.stl-link:focus-visible{outline:2px solid var(--accent-color, Highlight);outline-offset:2px}
.stl-privacy{margin:8px 0 0;font-size:11px;color:var(--text-secondary, GrayText);overflow-wrap:anywhere}
.stl-divider{height:1px;margin:8px 0;background:var(--border-color, GrayText);border:0}
`;
  var rootNode = null;
  var pillButton = null;
  var pillTextNode = null;
  var tooltipNode = null;
  var popoverNode = null;
  var observer = null;
  var attachQueued = false;
  var disposed = false;
  var syncing = false;
  var pillBusy = false;
  var popoverOpen = false;
  var view = "menu";
  var autoTimer = null;
  var tooltipTimer = null;
  var statusLine = "";
  var noticeNode = null;
  function setText(node, text) {
    if (node.textContent !== text) node.textContent = text;
  }
  function setStatus(text) {
    statusLine = text;
    if (noticeNode) setText(noticeNode, text);
  }
  function dispatchWindow(name, detail) {
    try {
      window.dispatchEvent(new CustomEvent(name, { detail }));
    } catch {
      try {
        const fallback = document.createEvent("CustomEvent");
        fallback.initCustomEvent(name, false, false, detail);
        window.dispatchEvent(fallback);
      } catch {
        return;
      }
    }
  }
  function createTrophyIcon(size = 15) {
    const namespace = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(namespace, "svg");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    for (const path of TROPHY_PATHS) {
      const element = document.createElementNS(namespace, "path");
      element.setAttribute("d", path);
      svg.appendChild(element);
    }
    return svg;
  }
  function positionFloating(node, anchor, width, height) {
    const margin = 8;
    const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    const maxLeft = Math.max(margin, viewportWidth - width - margin);
    const wantedLeft = anchor.left + anchor.width / 2 - width / 2;
    const left = Math.min(Math.max(margin, wantedLeft), maxLeft);
    let top = anchor.top - height - margin;
    if (top < margin) top = anchor.bottom + margin;
    if (top + height > viewportHeight - margin) {
      top = Math.max(margin, viewportHeight - height - margin);
    }
    node.style.left = Math.round(left) + "px";
    node.style.top = Math.round(top) + "px";
  }
  function readValidConfig() {
    const stored = readStoredConfig();
    if (!stored) return null;
    const result = validateConfig(stored);
    if (!result.ok) return null;
    if (!result.config.clientId || !result.config.clientSecret) return null;
    return result.config;
  }
  function ensureTooltip() {
    if (tooltipNode || !document.body) return;
    const node = document.createElement("div");
    node.id = TOOLTIP_ID;
    node.className = "stl-tooltip";
    node.setAttribute("role", "tooltip");
    node.hidden = true;
    document.body.appendChild(node);
    tooltipNode = node;
  }
  function ensurePopover() {
    if (popoverNode || !document.body) return;
    const node = document.createElement("div");
    node.className = "stl-popover";
    node.setAttribute("role", "dialog");
    node.setAttribute("aria-label", "Token \u6392\u884C\u699C");
    node.hidden = true;
    document.body.appendChild(node);
    popoverNode = node;
  }
  function buildTooltipContent() {
    if (!tooltipNode) return;
    tooltipNode.replaceChildren();
    const stored = readStoredConfig();
    const config = stored ?? loadConfig();
    const rank = loadRank();
    const rows = [];
    rows.push(["\u6635\u79F0", config.displayName]);
    rows.push(["\u533A\u95F4", rangeLabel(config.range)]);
    if (rank) {
      rows.push(["\u6211\u7684 Tokens", formatExact(rank.myTokens)]);
      if (rank.prevUser) {
        rows.push(["\u4E0A\u4E00\u540D", rank.prevUser.displayName]);
        rows.push(["\u4E0A\u4E00\u540D Tokens", formatExact(rank.prevUser.tokens)]);
        rows.push(["\u5DEE\u503C", formatGap(rank.prevUser.gapTokens ?? 0)]);
      }
      if (rank.rank === 1 && rank.nextUser) {
        rows.push(["\u9886\u5148", formatGap(rank.nextUser.leadTokens ?? 0)]);
      }
      rows.push(["\u4E0A\u6B21\u540C\u6B65", formatDateTime(rank.updatedAt) || "\u4ECE\u672A\u540C\u6B65"]);
    } else {
      rows.push(["\u6211\u7684 Tokens", "\u5C1A\u672A\u540C\u6B65"]);
    }
    rows.push(["\u670D\u52A1\u7AEF", config.serverUrl]);
    const stateText = syncing ? "\u540C\u6B65\u4E2D" : rank && rank.lastError ? "\u540C\u6B65\u5931\u8D25\uFF1A" + rank.lastError : "\u6B63\u5E38";
    rows.push(["\u72B6\u6001", stateText]);
    for (const row of rows) {
      const line = document.createElement("div");
      line.className = "stl-tooltip-row";
      const key = document.createElement("span");
      key.className = "stl-tooltip-key";
      key.textContent = row[0];
      const value = document.createElement("span");
      value.className = "stl-tooltip-val";
      value.textContent = row[1];
      value.title = row[1];
      line.append(key, value);
      tooltipNode.appendChild(line);
    }
  }
  function showTooltip() {
    if (disposed || popoverOpen || !tooltipNode || !pillButton) return;
    if (tooltipTimer !== null) {
      window.clearTimeout(tooltipTimer);
      tooltipTimer = null;
    }
    buildTooltipContent();
    tooltipNode.hidden = false;
    tooltipNode.style.visibility = "hidden";
    positionFloating(
      tooltipNode,
      pillButton.getBoundingClientRect(),
      tooltipNode.offsetWidth,
      tooltipNode.offsetHeight
    );
    tooltipNode.style.visibility = "visible";
  }
  function hideTooltip() {
    if (!tooltipNode) return;
    tooltipNode.hidden = true;
  }
  function scheduleHideTooltip() {
    if (tooltipTimer !== null) window.clearTimeout(tooltipTimer);
    tooltipTimer = window.setTimeout(() => {
      tooltipTimer = null;
      hideTooltip();
    }, 120);
  }
  function buildAriaLabel(configured, rank, text) {
    if (!configured) return "Token \u7528\u91CF\u6392\u884C\u699C\u672A\u914D\u7F6E\uFF0C\u70B9\u51FB\u6253\u5F00\u83DC\u5355";
    const parts = ["Token \u7528\u91CF\u6392\u884C\u699C"];
    if (rank && rank.rank >= 1) {
      parts.push("\u5F53\u524D\u7B2C " + rank.rank + " \u540D");
      parts.push("\u6211\u7684 Tokens " + formatExact(rank.myTokens));
      if (rank.rank === 1 && rank.totalUsers > 1) {
        parts.push("\u9886\u5148 " + formatGap(rank.nextUser ? rank.nextUser.leadTokens ?? 0 : 0));
      }
      if (rank.rank > 1 && rank.prevUser) {
        parts.push("\u8DDD\u4E0A\u4E00\u540D " + formatGap(rank.prevUser.gapTokens ?? 0));
      }
      if (rank.lastError) parts.push("\u4E0A\u6B21\u540C\u6B65\u5931\u8D25");
    } else {
      parts.push(text);
    }
    parts.push("\u70B9\u51FB\u6253\u5F00\u83DC\u5355");
    return parts.join("\uFF0C");
  }
  function renderPill() {
    if (disposed || !pillButton || !pillTextNode) return;
    const stored = readStoredConfig();
    const validation = stored ? validateConfig(stored) : null;
    const configured = Boolean(
      stored && stored.clientId && stored.clientSecret && validation && validation.ok
    );
    const rank = loadRank();
    const compact = typeof window !== "undefined" && window.innerWidth < 720;
    const text = configured ? pillText(rank, true) : "\u6392\u884C\u699C\u672A\u914D\u7F6E";
    const displayText = compact ? configured ? rank && rank.rank >= 1 ? "#" + rank.rank : "\u672A\u540C\u6B65" : "\u672A\u914D\u7F6E" : text;
    setText(pillTextNode, displayText);
    pillButton.classList.toggle("is-unconfigured", !configured);
    pillButton.classList.toggle("is-first", configured && !!rank && rank.rank === 1);
    pillButton.classList.toggle(
      "is-stale",
      configured && !!rank && rank.rank >= 1 && !!rank.lastError
    );
    pillButton.classList.toggle("is-syncing", pillBusy);
    pillButton.setAttribute("aria-label", buildAriaLabel(configured, rank, text));
  }
  function createRoot() {
    const node = document.createElement("div");
    node.id = ROOT_ID;
    node.className = "stl-root";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "stl-pill";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-describedby", TOOLTIP_ID);
    const iconWrap = document.createElement("span");
    iconWrap.className = "stl-pill-icon";
    iconWrap.appendChild(createTrophyIcon());
    const textNode = document.createElement("span");
    textNode.className = "stl-pill-text";
    textNode.textContent = "\u6392\u884C\u699C\u672A\u914D\u7F6E";
    button.append(iconWrap, textNode);
    button.addEventListener("click", onPillClick);
    button.addEventListener("pointerenter", showTooltip);
    button.addEventListener("pointerleave", scheduleHideTooltip);
    button.addEventListener("focus", showTooltip);
    button.addEventListener("blur", scheduleHideTooltip);
    node.appendChild(button);
    pillButton = button;
    pillTextNode = textNode;
    ensureTooltip();
    ensurePopover();
    return node;
  }
  function onPillClick(event) {
    event.stopPropagation();
    if (popoverOpen) closePopover();
    else openPopover();
  }
  function queueAttach() {
    if (attachQueued || disposed) return;
    attachQueued = true;
    window.setTimeout(() => {
      attachQueued = false;
      ensureMounted();
    }, 16);
  }
  function ensureMounted() {
    if (disposed) return;
    const host = document.body || document.documentElement;
    if (!host) return;
    if (rootNode && rootNode.isConnected) return;
    const existing = document.querySelectorAll("#" + ROOT_ID);
    for (const node of Array.from(existing)) {
      if (rootNode && node === rootNode) continue;
      if (node.parentNode) node.parentNode.removeChild(node);
    }
    if (!rootNode) rootNode = createRoot();
    host.appendChild(rootNode);
    renderPill();
  }
  function repositionPopover() {
    if (!popoverNode || !pillButton || !popoverOpen) return;
    popoverNode.style.visibility = "hidden";
    positionFloating(
      popoverNode,
      pillButton.getBoundingClientRect(),
      popoverNode.offsetWidth,
      popoverNode.offsetHeight
    );
    popoverNode.style.visibility = "";
  }
  function focusFirst(container) {
    const target = container.querySelector("button, input, select, a[href]");
    if (!target) return;
    try {
      target.focus();
    } catch {
      return;
    }
  }
  function openPopover() {
    if (!popoverNode || !pillButton || disposed) return;
    view = "menu";
    popoverNode.hidden = false;
    popoverOpen = true;
    pillButton.setAttribute("aria-expanded", "true");
    hideTooltip();
    renderPopover();
    repositionPopover();
    focusFirst(popoverNode);
  }
  function closePopover(restoreFocus = true) {
    if (!popoverNode || !popoverOpen) return;
    popoverOpen = false;
    view = "menu";
    noticeNode = null;
    popoverNode.hidden = true;
    if (pillButton) {
      pillButton.setAttribute("aria-expanded", "false");
      if (restoreFocus) {
        try {
          pillButton.focus();
        } catch {
          return;
        }
      }
    }
  }
  function menuButton(label, handler) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "stl-menu-item";
    button.textContent = label;
    button.addEventListener("click", handler);
    return button;
  }
  function renderPopover() {
    if (!popoverNode) return;
    noticeNode = null;
    popoverNode.replaceChildren();
    if (view === "settings") renderSettings(popoverNode);
    else if (view === "bind") renderBind(popoverNode);
    else renderMenu(popoverNode);
  }
  function createMetric(label, value, sub, title) {
    const metric = document.createElement("div");
    metric.className = "stl-metric";
    const labelNode = document.createElement("span");
    labelNode.className = "stl-metric-label";
    labelNode.textContent = label;
    const valueNode = document.createElement("span");
    valueNode.className = "stl-metric-value";
    valueNode.textContent = value;
    if (title) valueNode.title = title;
    const subNode = document.createElement("span");
    subNode.className = "stl-metric-sub";
    subNode.textContent = sub;
    if (sub) subNode.title = sub;
    metric.append(labelNode, valueNode, subNode);
    return metric;
  }
  function renderStatusCard(container) {
    const config = readStoredConfig() ?? loadConfig();
    const rank = loadRank();
    const card = document.createElement("div");
    card.className = "stl-card";
    const head = document.createElement("div");
    head.className = "stl-card-head";
    const title = document.createElement("span");
    title.className = "stl-card-title";
    title.appendChild(createTrophyIcon(14));
    const titleText = document.createElement("span");
    titleText.textContent = "\u5F53\u524D\u6392\u540D";
    title.appendChild(titleText);
    head.appendChild(title);
    if (rank && rank.rank >= 1) {
      const badge = document.createElement("span");
      badge.className = "stl-badge";
      badge.textContent = "#" + rank.rank;
      head.appendChild(badge);
    }
    card.appendChild(head);
    if (rank && rank.rank >= 1) {
      const metrics = document.createElement("div");
      metrics.className = "stl-metrics";
      metrics.appendChild(
        createMetric("\u6211\u7684 Tokens", formatTokens(rank.myTokens), formatExact(rank.myTokens))
      );
      const isFirst = rank.rank === 1;
      let gapValue = "\u2014";
      if (isFirst) {
        gapValue = rank.nextUser ? formatGap(rank.nextUser.leadTokens ?? 0) : "\u2014";
      } else {
        gapValue = rank.prevUser ? formatGap(rank.prevUser.gapTokens ?? 0) : "\u2014";
      }
      metrics.appendChild(createMetric(isFirst ? "\u9886\u5148" : "\u8DDD\u4E0A\u4E00\u540D", gapValue, rangeLabel(rank.range)));
      const prevName = isFirst ? "\u6682\u65E0\uFF08\u7B2C\u4E00\u540D\uFF09" : rank.prevUser ? rank.prevUser.displayName : "\u2014";
      const prevSub = !isFirst && rank.prevUser ? formatTokens(rank.prevUser.tokens) : "";
      metrics.appendChild(createMetric("\u4E0A\u4E00\u540D", prevName, prevSub, prevName));
      metrics.appendChild(
        createMetric(
          "\u4E0A\u6B21\u540C\u6B65",
          formatDateTime(rank.updatedAt) || "\u4ECE\u672A\u540C\u6B65",
          rank.totalUsers > 0 ? "\u5171 " + rank.totalUsers + " \u4EBA" : ""
        )
      );
      card.appendChild(metrics);
      if (rank.lastError) {
        const error = document.createElement("p");
        error.className = "stl-status is-error";
        error.textContent = "\u540C\u6B65\u5931\u8D25\uFF1A" + rank.lastError;
        card.appendChild(error);
      }
    } else {
      const empty = document.createElement("p");
      empty.className = "stl-status";
      empty.textContent = "\u5C1A\u672A\u540C\u6B65\u3002\u586B\u5199\u6635\u79F0\u4E0E\u670D\u52A1\u7AEF\u5730\u5740\u540E\u4FDD\u5B58\uFF0C\u518D\u70B9\u300C\u7ACB\u5373\u540C\u6B65\u300D\u3002";
      card.appendChild(empty);
    }
    if (!config.clientId) {
      const hint = document.createElement("p");
      hint.className = "stl-status is-warn";
      hint.textContent = "\u5C1A\u672A\u914D\u7F6E\u6392\u884C\u699C\u670D\u52A1\uFF0C\u6253\u5F00\u8BBE\u7F6E\u586B\u5199\u6635\u79F0\u4E0E\u670D\u52A1\u7AEF\u5730\u5740\u3002";
      card.appendChild(hint);
    }
    const meta = document.createElement("div");
    meta.className = "stl-meta";
    const nick = document.createElement("span");
    nick.textContent = config.displayName;
    nick.title = config.displayName;
    const range = document.createElement("span");
    range.textContent = rangeLabel(config.range);
    const server = document.createElement("span");
    server.textContent = config.serverUrl;
    server.title = config.serverUrl;
    meta.append(nick, range, server);
    card.appendChild(meta);
    container.appendChild(card);
  }
  function renderOnboarding(container) {
    const title = document.createElement("div");
    title.className = "stl-popover-title";
    title.textContent = "\u5F00\u59CB\u4F7F\u7528 Token \u6392\u884C\u699C";
    container.appendChild(title);
    const hint = document.createElement("p");
    hint.className = "stl-hint";
    hint.textContent = "\u9996\u6B21\u4F7F\u7528\u8BF7\u9009\u62E9\uFF1A\u65B0\u5EFA\u4E00\u4E2A\u8D26\u53F7\uFF0C\u6216\u7C98\u8D34\u53E6\u4E00\u53F0\u7535\u8111\u7684\u8D26\u53F7\u5BC6\u94A5\u7ED1\u5B9A\u540C\u4E00\u8D26\u53F7\u3002\u591A\u53F0\u7535\u8111\u7ED1\u5B9A\u540C\u4E00\u8D26\u53F7\u540E\u7528\u91CF\u81EA\u52A8\u53E0\u52A0\u3002";
    container.appendChild(hint);
    const menu = document.createElement("div");
    menu.className = "stl-menu";
    menu.appendChild(menuButton("\u65B0\u5EFA\u8D26\u53F7", createAccount));
    menu.appendChild(
      menuButton("\u7ED1\u5B9A\u5DF2\u6709\u8D26\u53F7", () => {
        view = "bind";
        renderPopover();
        repositionPopover();
        if (popoverNode) focusFirst(popoverNode);
      })
    );
    container.appendChild(menu);
    const privacy = document.createElement("p");
    privacy.className = "stl-privacy";
    privacy.textContent = "\u9690\u79C1\uFF1A\u53EA\u4E0A\u62A5\u6309\u65E5\u671F\u4E0E\u6A21\u578B\u6C47\u603B\u7684 token \u6570\u503C\u3001\u8BF7\u6C42\u6570\u3001\u9519\u8BEF\u6570\u4E0E\u6635\u79F0\uFF1B\u4E0D\u4E0A\u4F20\u5BF9\u8BDD\u5185\u5BB9\u3001Prompt\u3001API Key\u3001Base URL \u6216\u9879\u76EE\u8DEF\u5F84\u3002";
    container.appendChild(privacy);
  }
  function renderBind(container) {
    const title = document.createElement("div");
    title.className = "stl-popover-title";
    title.textContent = "\u7ED1\u5B9A\u5DF2\u6709\u8D26\u53F7";
    container.appendChild(title);
    const hint = document.createElement("p");
    hint.className = "stl-hint";
    hint.textContent = "\u5728\u7B2C\u4E00\u53F0\u7535\u8111\u7684\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u70B9\u300C\u590D\u5236\u8D26\u53F7\u5BC6\u94A5\u300D\uFF0C\u7C98\u8D34\u5230\u4E0B\u9762\u3002\u7ED1\u5B9A\u540E\u672C\u673A\u4F5C\u4E3A\u540C\u4E00\u8D26\u53F7\u7684\u65B0\u8BBE\u5907\uFF0C\u7528\u91CF\u81EA\u52A8\u53E0\u52A0\u3002";
    container.appendChild(hint);
    const input = document.createElement("input");
    input.className = "stl-input";
    input.type = "text";
    input.placeholder = "snow-lb:v1:...";
    input.autocomplete = "off";
    input.spellcheck = false;
    const error = document.createElement("p");
    error.className = "stl-status is-error";
    error.hidden = true;
    const submit = document.createElement("button");
    submit.type = "button";
    submit.className = "stl-btn stl-btn-primary";
    submit.textContent = "\u7ED1\u5B9A";
    submit.addEventListener("click", () => {
      const parsed = decodeAccountKey(input.value.trim());
      if (!parsed) {
        error.textContent = "\u8D26\u53F7\u5BC6\u94A5\u65E0\u6548\uFF0C\u8BF7\u68C0\u67E5\u662F\u5426\u5B8C\u6574\u590D\u5236";
        error.hidden = false;
        return;
      }
      bindAccount(parsed);
    });
    const back = document.createElement("button");
    back.type = "button";
    back.className = "stl-btn";
    back.textContent = "\u8FD4\u56DE";
    back.addEventListener("click", () => {
      view = "menu";
      renderPopover();
      repositionPopover();
      if (popoverNode) focusFirst(popoverNode);
    });
    const actions = document.createElement("div");
    actions.className = "stl-actions";
    actions.append(submit, back);
    const form = document.createElement("div");
    form.className = "stl-form";
    form.append(field("\u8D26\u53F7\u5BC6\u94A5", input), actions, error);
    container.appendChild(form);
  }
  function bindAccount(parsed) {
    const base = readStoredConfig() ?? loadConfig();
    const previous = base.clientId && base.clientSecret ? base : null;
    const nextConfig = {
      ...base,
      clientId: parsed.clientId,
      clientSecret: parsed.clientSecret,
      deviceId: base.deviceId || generateDeviceId(),
      accountBound: true
    };
    const finish = () => {
      saveConfig(nextConfig);
      clearRank();
      dispatchWindow(EVENTS.configChanged);
      setStatus("\u5DF2\u7ED1\u5B9A\u8D26\u53F7\uFF0C\u6B63\u5728\u540C\u6B65\u2026");
      closePopover(false);
      void runSync({ silent: false });
    };
    if (!previous) {
      finish();
      return;
    }
    void retireDevice(previous).then(finish, (error) => {
      setStatus(
        "\u65E7\u8D26\u53F7\u6570\u636E\u6E05\u7406\u5931\u8D25\uFF1A" + (error instanceof Error ? error.message : String(error))
      );
      if (popoverOpen) {
        renderPopover();
        repositionPopover();
      }
    });
  }
  function createAccount() {
    const base = readStoredConfig() ?? loadConfig();
    const identity = generateIdentity();
    saveConfig({
      ...base,
      ...identity,
      deviceId: base.deviceId || generateDeviceId(),
      accountBound: true
    });
    dispatchWindow(EVENTS.configChanged);
    setStatus("\u8D26\u53F7\u5DF2\u521B\u5EFA\uFF0C\u6B63\u5728\u540C\u6B65\u2026");
    closePopover(false);
    void runSync({ silent: false });
  }
  function retireDevice(config) {
    const fetchImpl = pickFetch();
    let request;
    try {
      request = Promise.resolve(
        fetchImpl(config.serverUrl + "/api/v1/usage/retire", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            clientId: config.clientId,
            clientSecret: config.clientSecret,
            deviceId: config.deviceId || "legacy"
          })
        })
      );
    } catch (error) {
      return Promise.reject(error);
    }
    return request.then((response) => readResponse(response)).then(() => void 0);
  }
  function renderMenu(container) {
    const stored = readStoredConfig();
    const configured = Boolean(stored && stored.clientId && stored.clientSecret);
    if (!configured) {
      renderOnboarding(container);
      return;
    }
    renderStatusCard(container);
    const menu = document.createElement("div");
    menu.className = "stl-menu";
    menu.appendChild(menuButton("\u6253\u5F00\u7F51\u9875\u7248\u6392\u884C\u699C", openLeaderboard));
    menu.appendChild(
      menuButton("\u7ACB\u5373\u540C\u6B65", () => {
        closePopover(false);
        void runSync({ silent: false });
      })
    );
    menu.appendChild(
      menuButton("\u6253\u5F00\u63D2\u4EF6\u8BBE\u7F6E", () => {
        view = "settings";
        renderPopover();
        repositionPopover();
        if (popoverNode) focusFirst(popoverNode);
      })
    );
    container.appendChild(menu);
    const links = document.createElement("div");
    links.className = "stl-links";
    const config = readValidConfig() ?? loadConfig();
    if (parseHttpUrl(config.serverUrl)) {
      const health = document.createElement("a");
      health.className = "stl-link";
      health.href = config.serverUrl + "/api/v1/health";
      health.target = "_blank";
      health.rel = "noreferrer noopener";
      health.textContent = "\u670D\u52A1\u7AEF\u5065\u5EB7\u68C0\u67E5";
      links.appendChild(health);
    }
    if (links.childNodes.length > 0) container.appendChild(links);
    const status = document.createElement("p");
    status.className = "stl-status";
    if (statusLine) {
      status.textContent = statusLine;
    } else if (rankHasCache()) {
      status.textContent = "\u70B9\u51FB\u300C\u7ACB\u5373\u540C\u6B65\u300D\u5237\u65B0\u6392\u540D";
    } else {
      status.textContent = "\u4E0A\u62A5\u53EA\u5305\u542B\u6309\u65E5\u671F\u4E0E\u6A21\u578B\u6C47\u603B\u7684 Token \u6570\u503C\u4E0E\u6635\u79F0";
    }
    container.appendChild(status);
    const privacy = document.createElement("p");
    privacy.className = "stl-privacy";
    privacy.textContent = "\u9690\u79C1\uFF1A\u53EA\u4E0A\u62A5\u6309\u65E5\u671F\u4E0E\u6A21\u578B\u6C47\u603B\u7684 token \u6570\u503C\u3001\u8BF7\u6C42\u6570\u3001\u9519\u8BEF\u6570\u4E0E\u6635\u79F0\uFF1B\u4E0D\u4E0A\u4F20\u5BF9\u8BDD\u5185\u5BB9\u3001Prompt\u3001API Key\u3001Base URL \u6216\u9879\u76EE\u8DEF\u5F84\u3002";
    container.appendChild(privacy);
  }
  function rankHasCache() {
    const rank = loadRank();
    return Boolean(rank && rank.rank >= 1);
  }
  function resolveHostTheme() {
    try {
      const background = getComputedStyle(document.body).backgroundColor;
      const match = background.match(/\d+(?:\.\d+)?/g);
      if (match && match.length >= 3) {
        const r = Number(match[0]);
        const g = Number(match[1]);
        const b = Number(match[2]);
        const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        return luminance < 0.5 ? "dark" : "light";
      }
    } catch {
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function openLeaderboard() {
    const rank = loadRank();
    if (!rank || !rank.leaderboardUrl) {
      setStatus("\u8BF7\u5148\u540C\u6B65\u4E00\u6B21\u4EE5\u83B7\u53D6\u6392\u884C\u699C\u94FE\u63A5");
      renderPopover();
      repositionPopover();
      return;
    }
    if (!parseHttpUrl(rank.leaderboardUrl)) {
      setStatus("\u6392\u884C\u699C\u94FE\u63A5\u65E0\u6548\uFF0C\u8BF7\u68C0\u67E5\u670D\u52A1\u7AEF\u5730\u5740");
      renderPopover();
      repositionPopover();
      return;
    }
    let target = rank.leaderboardUrl;
    try {
      const url = new URL(target);
      url.searchParams.set("theme", resolveHostTheme());
      target = url.toString();
    } catch {
    }
    try {
      window.open(target, "_blank", "noopener,noreferrer");
    } catch {
      window.open(target, "_blank");
    }
    closePopover(false);
  }
  function field(labelText, control) {
    const label = document.createElement("label");
    label.className = "stl-field";
    const span = document.createElement("span");
    span.className = "stl-label";
    span.textContent = labelText;
    label.append(span, control);
    return label;
  }
  function renderSettings(container) {
    const config = readValidConfig() ?? loadConfig();
    const title = document.createElement("div");
    title.className = "stl-popover-title";
    title.textContent = "\u6392\u884C\u699C\u8BBE\u7F6E";
    container.appendChild(title);
    const form = document.createElement("div");
    form.className = "stl-form";
    const nickname = document.createElement("input");
    nickname.className = "stl-input";
    nickname.type = "text";
    nickname.maxLength = 32;
    nickname.value = config.displayName;
    const counter = document.createElement("span");
    counter.className = "stl-hint";
    const updateCounter = () => {
      counter.textContent = Array.from(nickname.value.trim()).length + "/32";
    };
    updateCounter();
    nickname.addEventListener("input", updateCounter);
    const server = document.createElement("div");
    server.className = "stl-input stl-clientid";
    server.textContent = DEFAULT_SERVER_URL;
    server.title = DEFAULT_SERVER_URL;
    const rangeSelect = document.createElement("select");
    rangeSelect.className = "stl-select";
    for (const option of RANGES) {
      const element = document.createElement("option");
      element.value = option.value;
      element.textContent = option.label;
      if (option.value === config.range) element.selected = true;
      rangeSelect.appendChild(element);
    }
    const autoRow = document.createElement("label");
    autoRow.className = "stl-check";
    const auto = document.createElement("input");
    auto.type = "checkbox";
    auto.checked = config.autoSync;
    const autoText = document.createElement("span");
    autoText.textContent = "\u81EA\u52A8\u540C\u6B65";
    autoRow.append(auto, autoText);
    const interval = document.createElement("input");
    interval.className = "stl-input";
    interval.type = "number";
    interval.min = "5";
    interval.max = "60";
    interval.step = "1";
    interval.value = String(config.intervalMinutes);
    const errorLine = document.createElement("p");
    errorLine.className = "stl-status is-error";
    errorLine.hidden = true;
    const noticeLine = document.createElement("p");
    noticeLine.className = "stl-status";
    noticeLine.textContent = statusLine;
    noticeNode = noticeLine;
    const saveButton = document.createElement("button");
    saveButton.type = "button";
    saveButton.className = "stl-btn stl-btn-primary";
    saveButton.textContent = "\u4FDD\u5B58";
    saveButton.addEventListener("click", () => {
      const parsedInterval = Number(interval.value);
      const identity = config.clientId && config.clientSecret ? { clientId: config.clientId, clientSecret: config.clientSecret } : generateIdentity();
      const candidate = {
        ...config,
        ...identity,
        displayName: nickname.value,
        range: rangeSelect.value,
        autoSync: auto.checked,
        intervalMinutes: interval.value.trim() !== "" && Number.isFinite(parsedInterval) ? clampInterval(parsedInterval) : config.intervalMinutes
      };
      const result = validateConfig(candidate);
      if (!result.ok) {
        errorLine.textContent = result.errors.displayName || result.errors.serverUrl || result.errors.intervalMinutes || "\u8BF7\u68C0\u67E5\u8F93\u5165";
        errorLine.hidden = false;
        return;
      }
      saveConfig(result.config);
      setStatus("\u5DF2\u4FDD\u5B58");
      dispatchWindow(EVENTS.configChanged);
      renderPill();
      errorLine.hidden = true;
      renderPopover();
      repositionPopover();
    });
    const backButton = document.createElement("button");
    backButton.type = "button";
    backButton.className = "stl-btn";
    backButton.textContent = "\u8FD4\u56DE";
    backButton.addEventListener("click", () => {
      view = "menu";
      renderPopover();
      repositionPopover();
      if (popoverNode) focusFirst(popoverNode);
    });
    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "stl-btn";
    closeButton.textContent = "\u5173\u95ED";
    closeButton.addEventListener("click", () => closePopover());
    const actions = document.createElement("div");
    actions.className = "stl-actions";
    actions.append(saveButton, backButton, closeButton);
    const identityTitle = document.createElement("div");
    identityTitle.className = "stl-label";
    identityTitle.textContent = "\u5BA2\u6237\u7AEF ID";
    const clientIdInput = document.createElement("input");
    clientIdInput.className = "stl-input stl-clientid";
    clientIdInput.type = "text";
    clientIdInput.readOnly = true;
    clientIdInput.value = config.clientId || "\u5C1A\u672A\u751F\u6210";
    clientIdInput.addEventListener("focus", () => {
      if (config.clientId) clientIdInput.select();
    });
    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.className = "stl-btn";
    copyButton.textContent = "\u590D\u5236";
    copyButton.disabled = !config.clientId;
    copyButton.addEventListener("click", () => {
      if (!config.clientId) return;
      const done = () => {
        copyButton.textContent = "\u5DF2\u590D\u5236";
        setStatus("\u5BA2\u6237\u7AEF ID \u5DF2\u590D\u5236");
      };
      const fallback = () => {
        try {
          clientIdInput.focus();
          clientIdInput.select();
        } catch {
          return;
        }
        copyButton.textContent = "\u590D\u5236\u5931\u8D25";
        setStatus("\u590D\u5236\u5931\u8D25\uFF0C\u5DF2\u9009\u4E2D\u6587\u672C\uFF0C\u8BF7\u624B\u52A8\u590D\u5236\u3002");
      };
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          navigator.clipboard.writeText(config.clientId).then(done, fallback);
        } else {
          fallback();
        }
      } catch {
        fallback();
      }
    });
    const identityRow = document.createElement("div");
    identityRow.className = "stl-inline-row";
    identityRow.append(clientIdInput, copyButton);
    const accountKey = config.clientId && config.clientSecret ? encodeAccountKey(config.clientId, config.clientSecret) : "";
    const keyButton = document.createElement("button");
    keyButton.type = "button";
    keyButton.className = "stl-btn";
    keyButton.textContent = "\u590D\u5236\u8D26\u53F7\u5BC6\u94A5";
    keyButton.disabled = !accountKey;
    keyButton.addEventListener("click", () => {
      if (!accountKey) return;
      const done = () => {
        keyButton.textContent = "\u5DF2\u590D\u5236";
        setStatus("\u8D26\u53F7\u5BC6\u94A5\u5DF2\u590D\u5236\uFF0C\u53EF\u5728\u53E6\u4E00\u53F0\u7535\u8111\u7ED1\u5B9A\u540C\u4E00\u8D26\u53F7");
      };
      const fallback = () => {
        keyButton.textContent = "\u590D\u5236\u5931\u8D25";
        setStatus("\u590D\u5236\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u526A\u8D34\u677F\u6743\u9650");
      };
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          navigator.clipboard.writeText(accountKey).then(done, fallback);
        } else {
          fallback();
        }
      } catch {
        fallback();
      }
    });
    const deviceTitle = document.createElement("div");
    deviceTitle.className = "stl-label";
    deviceTitle.textContent = "\u8BBE\u5907 ID";
    const deviceInput = document.createElement("input");
    deviceInput.className = "stl-input stl-clientid";
    deviceInput.type = "text";
    deviceInput.readOnly = true;
    deviceInput.value = config.deviceId || "\u5C1A\u672A\u751F\u6210";
    const identityActions = document.createElement("div");
    identityActions.className = "stl-actions";
    identityActions.appendChild(keyButton);
    const identityHint = document.createElement("span");
    identityHint.className = "stl-hint";
    identityHint.textContent = "\u8D26\u53F7 ID \u4E0E\u8BBE\u5907 ID \u56FA\u5B9A\uFF0C\u4E0D\u652F\u6301\u4FEE\u6539\u3002\u8D26\u53F7\u5BC6\u94A5\u7528\u4E8E\u5728\u53E6\u4E00\u53F0\u7535\u8111\u7ED1\u5B9A\u540C\u4E00\u8D26\u53F7\uFF0C\u591A\u8BBE\u5907\u7528\u91CF\u81EA\u52A8\u53E0\u52A0\u3002";
    const divider = document.createElement("hr");
    divider.className = "stl-divider";
    form.appendChild(field("\u6635\u79F0", nickname));
    form.appendChild(counter);
    form.appendChild(field("\u670D\u52A1\u7AEF\u5730\u5740\uFF08\u56FA\u5B9A\uFF09", server));
    form.appendChild(field("\u5C55\u793A\u53E3\u5F84", rangeSelect));
    form.appendChild(autoRow);
    form.appendChild(field("\u540C\u6B65\u95F4\u9694\uFF08\u5206\u949F\uFF09", interval));
    form.appendChild(actions);
    form.appendChild(errorLine);
    form.appendChild(noticeLine);
    form.appendChild(divider);
    form.appendChild(identityTitle);
    form.appendChild(identityRow);
    form.appendChild(deviceTitle);
    form.appendChild(deviceInput);
    form.appendChild(identityActions);
    form.appendChild(identityHint);
    container.appendChild(form);
  }
  function onDocumentPointerDown(event) {
    if (!popoverOpen || !popoverNode || !pillButton) return;
    const target = event.target;
    if (target && (popoverNode.contains(target) || pillButton.contains(target))) return;
    closePopover(false);
  }
  function onDocumentKeyDown(event) {
    if (event.key !== "Escape") return;
    if (popoverOpen) {
      event.stopPropagation();
      closePopover();
      return;
    }
    hideTooltip();
  }
  function getUsageBreakdown() {
    const metadata = snow.metadata;
    if (!metadata) return Promise.reject(new Error("usage \u5143\u6570\u636E\u4E0D\u53EF\u7528"));
    const until = todayString() + " 23:59:59";
    return metadata.get(["usage"], {
      params: {
        since: "1970-01-01 00:00:00",
        until,
        limit: 1,
        offset: 0
      }
    }).then((result) => {
      const payload = isPlainObject(result) ? result : {};
      const denied = payload.denied;
      if (Array.isArray(denied) && denied.indexOf("usage") >= 0) {
        throw new Error("usage \u6570\u636E\u57DF\u672A\u6388\u6743");
      }
      const domains = isPlainObject(payload.domains) ? payload.domains : {};
      const usage = isPlainObject(domains.usage) ? domains.usage : null;
      const daily = usage && Array.isArray(usage.daily) ? usage.daily : [];
      const models = usage && Array.isArray(usage.models) ? usage.models : [];
      return { daily, models };
    });
  }
  function pickFetch() {
    if (typeof fetch === "function") {
      return (url, init) => fetch(url, init);
    }
    const snowFetch = snow.fetch;
    if (typeof snowFetch === "function") {
      return (url, init) => snowFetch.call(snow, url, init);
    }
    throw new Error("\u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301\u7F51\u7EDC\u8BF7\u6C42");
  }
  async function performFetch(fetchImpl, url, init, controller) {
    try {
      return await fetchImpl(url, init);
    } catch (error) {
      const name = isPlainObject(error) ? String(error.name ?? "") : "";
      const message = error instanceof Error ? error.message : String(error);
      if (name === "AbortError") throw error;
      if (controller && init.signal && /signal|abortcontroller|unsupported/i.test(message)) {
        const retryInit = { ...init };
        delete retryInit.signal;
        return fetchImpl(url, retryInit);
      }
      throw error;
    }
  }
  async function readResponse(response) {
    if (!isPlainObject(response)) throw new Error("\u7F51\u7EDC\u8BF7\u6C42\u5931\u8D25");
    const status = typeof response.status === "number" ? response.status : 0;
    const ok = typeof response.ok === "boolean" ? response.ok : status >= 200 && status < 300;
    let text = "";
    if (typeof response.text === "function") {
      try {
        text = String(await response.text());
      } catch {
        text = "";
      }
    }
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }
    }
    if (!ok) {
      const message = isPlainObject(data) && typeof data.message === "string" ? data.message : status ? "HTTP " + status : "\u7F51\u7EDC\u8BF7\u6C42\u5931\u8D25";
      throw new Error(message);
    }
    if (!isPlainObject(data)) throw new Error("\u670D\u52A1\u7AEF\u54CD\u5E94\u4E0D\u662F\u5408\u6CD5 JSON");
    return data;
  }
  async function postReport(config, batch) {
    const payload = buildBatchPayload(batch, config.range, {
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      deviceId: config.deviceId,
      displayName: config.displayName
    });
    const url = config.serverUrl + "/api/v1/usage/report";
    const fetchImpl = pickFetch();
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const init = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    };
    if (controller) init.signal = controller.signal;
    const request = performFetch(fetchImpl, url, init, controller);
    request.catch(() => void 0);
    let timer = null;
    const timeout = new Promise((_, reject) => {
      timer = window.setTimeout(() => {
        try {
          if (controller) controller.abort();
        } catch {
          timer = null;
        }
        reject(new Error("\u8BF7\u6C42\u8D85\u65F6\uFF0830 \u79D2\uFF09"));
      }, SYNC_TIMEOUT_MS);
    });
    let response;
    try {
      response = await Promise.race([request, timeout]);
    } finally {
      if (timer !== null) window.clearTimeout(timer);
    }
    return readResponse(response);
  }
  async function postAllBatches(config, aggregated) {
    if (aggregated.length === 0) return postReport(config, []);
    let last = {};
    for (let index = 0; index < aggregated.length; index += BATCH_SIZE) {
      last = await postReport(config, aggregated.slice(index, index + BATCH_SIZE));
    }
    return last;
  }
  async function runSync(options = {}) {
    if (disposed || syncing) return;
    const config = readValidConfig();
    if (!config) {
      setStatus("\u6392\u884C\u699C\u672A\u914D\u7F6E\uFF1A\u8BF7\u5148\u586B\u5199\u6635\u79F0\u4E0E\u670D\u52A1\u7AEF\u5730\u5740");
      renderPill();
      if (popoverOpen && view === "menu") {
        renderPopover();
        repositionPopover();
      }
      return;
    }
    syncing = true;
    pillBusy = !options.silent;
    setStatus("\u6B63\u5728\u8BFB\u53D6\u7528\u91CF\u6C47\u603B\u2026");
    renderPill();
    try {
      const breakdown = await getUsageBreakdown();
      const aggregated = buildRecordsFromBreakdown(breakdown.daily, breakdown.models);
      setStatus("\u6B63\u5728\u4E0A\u62A5 " + aggregated.length + " \u6761\u6C47\u603B\u8BB0\u5F55\u2026");
      const response = await postAllBatches(config, aggregated);
      const range = isRangeValue(response.range) ? response.range : config.range;
      const rank = normalizeRank({ ...response, range, lastError: "" });
      saveRank(rank);
      setStatus("\u540C\u6B65\u5B8C\u6210");
      dispatchWindow(EVENTS.rankChanged);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const previous = loadRank();
      saveRank({ ...previous ?? emptyRank(config.range), lastError: message });
      setStatus("\u540C\u6B65\u5931\u8D25\uFF1A" + message);
      dispatchWindow(EVENTS.rankChanged);
    } finally {
      syncing = false;
      pillBusy = false;
      renderPill();
      if (popoverOpen && view === "menu") {
        renderPopover();
        repositionPopover();
      }
    }
  }
  function scheduleAuto(delayMs) {
    if (autoTimer !== null) {
      window.clearTimeout(autoTimer);
      autoTimer = null;
    }
    if (disposed) return;
    const config = readValidConfig();
    if (!config || !config.autoSync) return;
    autoTimer = window.setTimeout(() => {
      void runAutoTick();
    }, delayMs);
  }
  async function runAutoTick() {
    autoTimer = null;
    if (disposed) return;
    const config = readValidConfig();
    if (!config || !config.autoSync) return;
    if (!document.hidden && !syncing) {
      await runSync({ silent: true });
    }
    const latest = readValidConfig();
    if (latest && latest.autoSync) {
      scheduleAuto(clampInterval(latest.intervalMinutes) * 6e4);
    }
  }
  function onConfigChanged() {
    renderPill();
    scheduleAuto(15e3);
  }
  function onRankChanged() {
    renderPill();
    if (popoverOpen && view === "menu") {
      renderPopover();
      repositionPopover();
    }
  }
  function onSyncNowEvent(event) {
    let silent = false;
    try {
      const detail = event.detail;
      if (isPlainObject(detail) && typeof detail.silent === "boolean") {
        silent = detail.silent;
      }
    } catch {
      silent = false;
    }
    void runSync({ silent });
  }
  function onOpenSettingsEvent() {
    if (disposed) return;
    if (!popoverOpen) openPopover();
    view = "settings";
    renderPopover();
    repositionPopover();
    if (popoverNode) focusFirst(popoverNode);
  }
  function registerMenuCommands() {
    if (typeof GM_registerMenuCommand !== "function") return;
    GM_registerMenuCommand("\u7ACB\u5373\u540C\u6B65\u6392\u884C\u699C", () => {
      void runSync({ silent: false });
    });
    GM_registerMenuCommand("\u6253\u5F00\u6392\u884C\u699C\u8BBE\u7F6E", () => {
      onOpenSettingsEvent();
    });
  }
  var resizeTimer = null;
  function onWindowResize() {
    if (resizeTimer !== null) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      resizeTimer = null;
      if (disposed) return;
      renderPill();
      repositionPopover();
    }, 150);
  }
  function cleanup() {
    disposed = true;
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (autoTimer !== null) {
      window.clearTimeout(autoTimer);
      autoTimer = null;
    }
    if (tooltipTimer !== null) {
      window.clearTimeout(tooltipTimer);
      tooltipTimer = null;
    }
    if (resizeTimer !== null) {
      window.clearTimeout(resizeTimer);
      resizeTimer = null;
    }
    window.removeEventListener("resize", onWindowResize);
    document.removeEventListener("pointerdown", onDocumentPointerDown, true);
    document.removeEventListener("keydown", onDocumentKeyDown, true);
    window.removeEventListener(EVENTS.syncNow, onSyncNowEvent);
    window.removeEventListener(EVENTS.configChanged, onConfigChanged);
    window.removeEventListener(EVENTS.rankChanged, onRankChanged);
    window.removeEventListener(EVENTS.openSettings, onOpenSettingsEvent);
    if (rootNode && rootNode.parentNode) rootNode.parentNode.removeChild(rootNode);
    if (tooltipNode && tooltipNode.parentNode) tooltipNode.parentNode.removeChild(tooltipNode);
    if (popoverNode && popoverNode.parentNode) popoverNode.parentNode.removeChild(popoverNode);
    rootNode = null;
    pillButton = null;
    pillTextNode = null;
    tooltipNode = null;
    popoverNode = null;
    popoverOpen = false;
    view = "menu";
  }
  function boot() {
    if (disposed) return;
    const stored = readStoredConfig();
    if (stored && stored.clientId && stored.clientSecret && (!stored.deviceId || !stored.accountBound)) {
      saveConfig(withIdentity(stored));
    }
    GM_addStyle(SCRIPT_CSS);
    document.addEventListener("pointerdown", onDocumentPointerDown, true);
    document.addEventListener("keydown", onDocumentKeyDown, true);
    window.addEventListener("resize", onWindowResize);
    window.addEventListener(EVENTS.syncNow, onSyncNowEvent);
    window.addEventListener(EVENTS.configChanged, onConfigChanged);
    window.addEventListener(EVENTS.rankChanged, onRankChanged);
    window.addEventListener(EVENTS.openSettings, onOpenSettingsEvent);
    const target = document.body || document.documentElement;
    if (target && typeof MutationObserver !== "undefined") {
      observer = new MutationObserver(queueAttach);
      observer.observe(target, { childList: true, subtree: true });
    }
    ensureMounted();
    registerMenuCommands();
    scheduleAuto(15e3);
    window.setTimeout(() => {
      if (!disposed) ensureMounted();
    }, 0);
  }
  (function main() {
    "use strict";
    if (typeof snow === "undefined" || !snow || !snow.metadata) return;
    if (typeof snow.onCleanup === "function") snow.onCleanup(cleanup);
    window.setTimeout(boot, 0);
  })();
})();
