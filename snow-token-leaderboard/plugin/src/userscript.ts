import {
  DEFAULT_SERVER_URL,
  EVENTS,
  RANGES,
  buildBatchPayload,
  buildRecordsFromBreakdown,
  clampInterval,
  clearRank,
  decodeAccountKey,
  emptyRank,
  encodeAccountKey,
  formatDateTime,
  formatExact,
  formatGap,
  formatTokens,
  generateDeviceId,
  generateIdentity,
  isPlainObject,
  isRangeValue,
  loadConfig,
  loadRank,
  normalizeRank,
  parseHttpUrl,
  pillText,
  rangeLabel,
  readStoredConfig,
  saveConfig,
  saveRank,
  todayString,
  validateConfig,
  withIdentity,
} from "./core";
import type {
  AggregatedRecord,
  LeaderboardConfig,
  RangeValue,
  RankCache,
} from "./types";

declare function GM_addStyle(css: string): void;
declare function GM_registerMenuCommand(name: string, command: () => void): void;

interface SnowMetadataApi {
  get(
    domain: string | string[],
    options?: { params?: Record<string, unknown> },
  ): Promise<unknown>;
}

interface SnowRuntime {
  metadata?: SnowMetadataApi;
  fetch?: (input: string, init?: Record<string, unknown>) => Promise<unknown>;
  onCleanup?: (callback: () => void) => void;
}

declare const snow: SnowRuntime;

const ROOT_ID = "snow-token-leaderboard-root";
const TOOLTIP_ID = "snow-token-leaderboard-tooltip";
const BATCH_SIZE = 800;
const SYNC_TIMEOUT_MS = 30000;

const TROPHY_PATHS = [
  "M6 9H4.5a2.5 2.5 0 0 1 0-5H6",
  "M18 9h1.5a2.5 2.5 0 0 0 0-5H18",
  "M4 22h16",
  "M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22",
  "M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22",
  "M18 2H6v7a6 6 0 0 0 12 0V2Z",
];

const SCRIPT_CSS = `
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

let rootNode: HTMLDivElement | null = null;
let pillButton: HTMLButtonElement | null = null;
let pillTextNode: HTMLSpanElement | null = null;
let tooltipNode: HTMLDivElement | null = null;
let popoverNode: HTMLDivElement | null = null;
let observer: MutationObserver | null = null;
let attachQueued = false;
let disposed = false;
let syncing = false;
let pillBusy = false;
let popoverOpen = false;
let view: "menu" | "settings" | "bind" = "menu";
let autoTimer: number | null = null;
let tooltipTimer: number | null = null;
let statusLine = "";
let noticeNode: HTMLElement | null = null;

function setText(node: HTMLElement, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}

function setStatus(text: string): void {
  statusLine = text;
  if (noticeNode) setText(noticeNode, text);
}

function dispatchWindow(name: string, detail?: unknown): void {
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

function createTrophyIcon(size = 15): SVGSVGElement {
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

function positionFloating(
  node: HTMLElement,
  anchor: DOMRect,
  width: number,
  height: number,
): void {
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

function readValidConfig(): LeaderboardConfig | null {
  const stored = readStoredConfig();
  if (!stored) return null;
  const result = validateConfig(stored);
  if (!result.ok) return null;
  if (!result.config.clientId || !result.config.clientSecret) return null;
  return result.config;
}

function ensureTooltip(): void {
  if (tooltipNode || !document.body) return;
  const node = document.createElement("div");
  node.id = TOOLTIP_ID;
  node.className = "stl-tooltip";
  node.setAttribute("role", "tooltip");
  node.hidden = true;
  document.body.appendChild(node);
  tooltipNode = node;
}

function ensurePopover(): void {
  if (popoverNode || !document.body) return;
  const node = document.createElement("div");
  node.className = "stl-popover";
  node.setAttribute("role", "dialog");
  node.setAttribute("aria-label", "Token 排行榜");
  node.hidden = true;
  document.body.appendChild(node);
  popoverNode = node;
}

function buildTooltipContent(): void {
  if (!tooltipNode) return;
  tooltipNode.replaceChildren();
  const stored = readStoredConfig();
  const config = stored ?? loadConfig();
  const rank = loadRank();
  const rows: Array<[string, string]> = [];
  rows.push(["昵称", config.displayName]);
  rows.push(["区间", rangeLabel(config.range)]);
  if (rank) {
    rows.push(["我的 Tokens", formatExact(rank.myTokens)]);
    if (rank.prevUser) {
      rows.push(["上一名", rank.prevUser.displayName]);
      rows.push(["上一名 Tokens", formatExact(rank.prevUser.tokens)]);
      rows.push(["差值", formatGap(rank.prevUser.gapTokens ?? 0)]);
    }
    if (rank.rank === 1 && rank.nextUser) {
      rows.push(["领先", formatGap(rank.nextUser.leadTokens ?? 0)]);
    }
    rows.push(["上次同步", formatDateTime(rank.updatedAt) || "从未同步"]);
  } else {
    rows.push(["我的 Tokens", "尚未同步"]);
  }
  rows.push(["服务端", config.serverUrl]);
  const stateText = syncing
    ? "同步中"
    : rank && rank.lastError
      ? "同步失败：" + rank.lastError
      : "正常";
  rows.push(["状态", stateText]);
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

function showTooltip(): void {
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
    tooltipNode.offsetHeight,
  );
  tooltipNode.style.visibility = "visible";
}

function hideTooltip(): void {
  if (!tooltipNode) return;
  tooltipNode.hidden = true;
}

function scheduleHideTooltip(): void {
  if (tooltipTimer !== null) window.clearTimeout(tooltipTimer);
  tooltipTimer = window.setTimeout(() => {
    tooltipTimer = null;
    hideTooltip();
  }, 120);
}

function buildAriaLabel(
  configured: boolean,
  rank: RankCache | null,
  text: string,
): string {
  if (!configured) return "Token 用量排行榜未配置，点击打开菜单";
  const parts: string[] = ["Token 用量排行榜"];
  if (rank && rank.rank >= 1) {
    parts.push("当前第 " + rank.rank + " 名");
    parts.push("我的 Tokens " + formatExact(rank.myTokens));
    if (rank.rank === 1 && rank.totalUsers > 1) {
      parts.push("领先 " + formatGap(rank.nextUser ? rank.nextUser.leadTokens ?? 0 : 0));
    }
    if (rank.rank > 1 && rank.prevUser) {
      parts.push("距上一名 " + formatGap(rank.prevUser.gapTokens ?? 0));
    }
    if (rank.lastError) parts.push("上次同步失败");
  } else {
    parts.push(text);
  }
  parts.push("点击打开菜单");
  return parts.join("，");
}

function renderPill(): void {
  if (disposed || !pillButton || !pillTextNode) return;
  const stored = readStoredConfig();
  const validation = stored ? validateConfig(stored) : null;
  const configured = Boolean(
    stored && stored.clientId && stored.clientSecret && validation && validation.ok,
  );
  const rank = loadRank();
  const compact = typeof window !== "undefined" && window.innerWidth < 720;
  const text = configured ? pillText(rank, true) : "排行榜未配置";
  const displayText = compact
    ? configured
      ? rank && rank.rank >= 1
        ? "#" + rank.rank
        : "未同步"
      : "未配置"
    : text;
  setText(pillTextNode, displayText);
  pillButton.classList.toggle("is-unconfigured", !configured);
  pillButton.classList.toggle("is-first", configured && !!rank && rank.rank === 1);
  pillButton.classList.toggle(
    "is-stale",
    configured && !!rank && rank.rank >= 1 && !!rank.lastError,
  );
  pillButton.classList.toggle("is-syncing", pillBusy);
  pillButton.setAttribute("aria-label", buildAriaLabel(configured, rank, text));
}

function createRoot(): HTMLDivElement {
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
  textNode.textContent = "排行榜未配置";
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

function onPillClick(event: MouseEvent): void {
  event.stopPropagation();
  if (popoverOpen) closePopover();
  else openPopover();
}

function queueAttach(): void {
  if (attachQueued || disposed) return;
  attachQueued = true;
  window.setTimeout(() => {
    attachQueued = false;
    ensureMounted();
  }, 16);
}

function ensureMounted(): void {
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

function repositionPopover(): void {
  if (!popoverNode || !pillButton || !popoverOpen) return;
  popoverNode.style.visibility = "hidden";
  positionFloating(
    popoverNode,
    pillButton.getBoundingClientRect(),
    popoverNode.offsetWidth,
    popoverNode.offsetHeight,
  );
  popoverNode.style.visibility = "";
}

function focusFirst(container: HTMLElement): void {
  const target = container.querySelector<HTMLElement>("button, input, select, a[href]");
  if (!target) return;
  try {
    target.focus();
  } catch {
    return;
  }
}

function openPopover(): void {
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

function closePopover(restoreFocus = true): void {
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

function menuButton(label: string, handler: () => void): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "stl-menu-item";
  button.textContent = label;
  button.addEventListener("click", handler);
  return button;
}

function renderPopover(): void {
  if (!popoverNode) return;
  noticeNode = null;
  popoverNode.replaceChildren();
  if (view === "settings") renderSettings(popoverNode);
  else if (view === "bind") renderBind(popoverNode);
  else renderMenu(popoverNode);
}

function createMetric(label: string, value: string, sub: string, title?: string): HTMLElement {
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

function renderStatusCard(container: HTMLElement): void {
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
  titleText.textContent = "当前排名";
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
      createMetric("我的 Tokens", formatTokens(rank.myTokens), formatExact(rank.myTokens)),
    );
    const isFirst = rank.rank === 1;
    let gapValue = "—";
    if (isFirst) {
      gapValue = rank.nextUser ? formatGap(rank.nextUser.leadTokens ?? 0) : "—";
    } else {
      gapValue = rank.prevUser ? formatGap(rank.prevUser.gapTokens ?? 0) : "—";
    }
    metrics.appendChild(createMetric(isFirst ? "领先" : "距上一名", gapValue, rangeLabel(rank.range)));
    const prevName = isFirst
      ? "暂无（第一名）"
      : rank.prevUser
        ? rank.prevUser.displayName
        : "—";
    const prevSub = !isFirst && rank.prevUser ? formatTokens(rank.prevUser.tokens) : "";
    metrics.appendChild(createMetric("上一名", prevName, prevSub, prevName));
    metrics.appendChild(
      createMetric(
        "上次同步",
        formatDateTime(rank.updatedAt) || "从未同步",
        rank.totalUsers > 0 ? "共 " + rank.totalUsers + " 人" : "",
      ),
    );
    card.appendChild(metrics);
    if (rank.lastError) {
      const error = document.createElement("p");
      error.className = "stl-status is-error";
      error.textContent = "同步失败：" + rank.lastError;
      card.appendChild(error);
    }
  } else {
    const empty = document.createElement("p");
    empty.className = "stl-status";
    empty.textContent = "尚未同步。填写昵称与服务端地址后保存，再点「立即同步」。";
    card.appendChild(empty);
  }

  if (!config.clientId) {
    const hint = document.createElement("p");
    hint.className = "stl-status is-warn";
    hint.textContent = "尚未配置排行榜服务，打开设置填写昵称与服务端地址。";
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

function renderOnboarding(container: HTMLElement): void {
  const title = document.createElement("div");
  title.className = "stl-popover-title";
  title.textContent = "开始使用 Token 排行榜";
  container.appendChild(title);

  const hint = document.createElement("p");
  hint.className = "stl-hint";
  hint.textContent =
    "首次使用请选择：新建一个账号，或粘贴另一台电脑的账号密钥绑定同一账号。多台电脑绑定同一账号后用量自动叠加。";
  container.appendChild(hint);

  const menu = document.createElement("div");
  menu.className = "stl-menu";
  menu.appendChild(menuButton("新建账号", createAccount));
  menu.appendChild(
    menuButton("绑定已有账号", () => {
      view = "bind";
      renderPopover();
      repositionPopover();
      if (popoverNode) focusFirst(popoverNode);
    }),
  );
  container.appendChild(menu);

  const privacy = document.createElement("p");
  privacy.className = "stl-privacy";
  privacy.textContent =
    "隐私：只上报按日期与模型汇总的 token 数值、请求数、错误数与昵称；不上传对话内容、Prompt、API Key、Base URL 或项目路径。";
  container.appendChild(privacy);
}

function renderBind(container: HTMLElement): void {
  const title = document.createElement("div");
  title.className = "stl-popover-title";
  title.textContent = "绑定已有账号";
  container.appendChild(title);

  const hint = document.createElement("p");
  hint.className = "stl-hint";
  hint.textContent =
    "在第一台电脑的插件设置里点「复制账号密钥」，粘贴到下面。绑定后本机作为同一账号的新设备，用量自动叠加。";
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
  submit.textContent = "绑定";
  submit.addEventListener("click", () => {
    const parsed = decodeAccountKey(input.value.trim());
    if (!parsed) {
      error.textContent = "账号密钥无效，请检查是否完整复制";
      error.hidden = false;
      return;
    }
    bindAccount(parsed);
  });

  const back = document.createElement("button");
  back.type = "button";
  back.className = "stl-btn";
  back.textContent = "返回";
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
  form.append(field("账号密钥", input), actions, error);
  container.appendChild(form);
}

function bindAccount(parsed: { clientId: string; clientSecret: string }): void {
  const base = readStoredConfig() ?? loadConfig();
  const previous = base.clientId && base.clientSecret ? base : null;
  const nextConfig: LeaderboardConfig = {
    ...base,
    clientId: parsed.clientId,
    clientSecret: parsed.clientSecret,
    deviceId: base.deviceId || generateDeviceId(),
    accountBound: true,
  };
  const finish = () => {
    saveConfig(nextConfig);
    clearRank();
    dispatchWindow(EVENTS.configChanged);
    setStatus("已绑定账号，正在同步…");
    closePopover(false);
    void runSync({ silent: false });
  };
  if (!previous) {
    finish();
    return;
  }
  void retireDevice(previous).then(finish, (error: unknown) => {
    setStatus(
      "旧账号数据清理失败：" + (error instanceof Error ? error.message : String(error)),
    );
    if (popoverOpen) {
      renderPopover();
      repositionPopover();
    }
  });
}

function createAccount(): void {
  const base = readStoredConfig() ?? loadConfig();
  const identity = generateIdentity();
  saveConfig({
    ...base,
    ...identity,
    deviceId: base.deviceId || generateDeviceId(),
    accountBound: true,
  });
  dispatchWindow(EVENTS.configChanged);
  setStatus("账号已创建，正在同步…");
  closePopover(false);
  void runSync({ silent: false });
}

function retireDevice(config: LeaderboardConfig): Promise<void> {
  const fetchImpl = pickFetch();
  let request: Promise<unknown>;
  try {
    request = Promise.resolve(
      fetchImpl(config.serverUrl + "/api/v1/usage/retire", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: config.clientId,
          clientSecret: config.clientSecret,
          deviceId: config.deviceId || "legacy",
        }),
      }),
    );
  } catch (error) {
    return Promise.reject(error);
  }
  return request.then((response) => readResponse(response)).then(() => undefined);
}

function renderMenu(container: HTMLElement): void {
  const stored = readStoredConfig();
  const configured = Boolean(stored && stored.clientId && stored.clientSecret);
  if (!configured) {
    renderOnboarding(container);
    return;
  }
  renderStatusCard(container);

  const menu = document.createElement("div");
  menu.className = "stl-menu";
  menu.appendChild(menuButton("打开网页版排行榜", openLeaderboard));
  menu.appendChild(
    menuButton("立即同步", () => {
      closePopover(false);
      void runSync({ silent: false });
    }),
  );
  menu.appendChild(
    menuButton("打开插件设置", () => {
      view = "settings";
      renderPopover();
      repositionPopover();
      if (popoverNode) focusFirst(popoverNode);
    }),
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
    health.textContent = "服务端健康检查";
    links.appendChild(health);
  }
  if (links.childNodes.length > 0) container.appendChild(links);

  const status = document.createElement("p");
  status.className = "stl-status";
  if (statusLine) {
    status.textContent = statusLine;
  } else if (rankHasCache()) {
    status.textContent = "点击「立即同步」刷新排名";
  } else {
    status.textContent = "上报只包含按日期与模型汇总的 Token 数值与昵称";
  }
  container.appendChild(status);

  const privacy = document.createElement("p");
  privacy.className = "stl-privacy";
  privacy.textContent =
    "隐私：只上报按日期与模型汇总的 token 数值、请求数、错误数与昵称；不上传对话内容、Prompt、API Key、Base URL 或项目路径。";
  container.appendChild(privacy);
}

function rankHasCache(): boolean {
  const rank = loadRank();
  return Boolean(rank && rank.rank >= 1);
}

function resolveHostTheme(): "light" | "dark" {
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
    void 0;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function openLeaderboard(): void {
  const rank = loadRank();
  if (!rank || !rank.leaderboardUrl) {
    setStatus("请先同步一次以获取排行榜链接");
    renderPopover();
    repositionPopover();
    return;
  }
  if (!parseHttpUrl(rank.leaderboardUrl)) {
    setStatus("排行榜链接无效，请检查服务端地址");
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
    void 0;
  }
  try {
    window.open(target, "_blank", "noopener,noreferrer");
  } catch {
    window.open(target, "_blank");
  }
  closePopover(false);
}

function field(labelText: string, control: HTMLElement): HTMLLabelElement {
  const label = document.createElement("label");
  label.className = "stl-field";
  const span = document.createElement("span");
  span.className = "stl-label";
  span.textContent = labelText;
  label.append(span, control);
  return label;
}

function renderSettings(container: HTMLElement): void {
  const config = readValidConfig() ?? loadConfig();
  const title = document.createElement("div");
  title.className = "stl-popover-title";
  title.textContent = "排行榜设置";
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
  const updateCounter = (): void => {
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
  autoText.textContent = "自动同步";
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
  saveButton.textContent = "保存";
  saveButton.addEventListener("click", () => {
    const parsedInterval = Number(interval.value);
    const identity =
      config.clientId && config.clientSecret
        ? { clientId: config.clientId, clientSecret: config.clientSecret }
        : generateIdentity();
    const candidate: LeaderboardConfig = {
      ...config,
      ...identity,
      displayName: nickname.value,
      range: rangeSelect.value as RangeValue,
      autoSync: auto.checked,
      intervalMinutes:
        interval.value.trim() !== "" && Number.isFinite(parsedInterval)
          ? clampInterval(parsedInterval)
          : config.intervalMinutes,
    };
    const result = validateConfig(candidate);
    if (!result.ok) {
      errorLine.textContent =
        result.errors.displayName ||
        result.errors.serverUrl ||
        result.errors.intervalMinutes ||
        "请检查输入";
      errorLine.hidden = false;
      return;
    }
    saveConfig(result.config);
    setStatus("已保存");
    dispatchWindow(EVENTS.configChanged);
    renderPill();
    errorLine.hidden = true;
    renderPopover();
    repositionPopover();
  });

  const backButton = document.createElement("button");
  backButton.type = "button";
  backButton.className = "stl-btn";
  backButton.textContent = "返回";
  backButton.addEventListener("click", () => {
    view = "menu";
    renderPopover();
    repositionPopover();
    if (popoverNode) focusFirst(popoverNode);
  });

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "stl-btn";
  closeButton.textContent = "关闭";
  closeButton.addEventListener("click", () => closePopover());

  const actions = document.createElement("div");
  actions.className = "stl-actions";
  actions.append(saveButton, backButton, closeButton);

  const identityTitle = document.createElement("div");
  identityTitle.className = "stl-label";
  identityTitle.textContent = "客户端 ID";

  const clientIdInput = document.createElement("input");
  clientIdInput.className = "stl-input stl-clientid";
  clientIdInput.type = "text";
  clientIdInput.readOnly = true;
  clientIdInput.value = config.clientId || "尚未生成";
  clientIdInput.addEventListener("focus", () => {
    if (config.clientId) clientIdInput.select();
  });

  const copyButton = document.createElement("button");
  copyButton.type = "button";
  copyButton.className = "stl-btn";
  copyButton.textContent = "复制";
  copyButton.disabled = !config.clientId;
  copyButton.addEventListener("click", () => {
    if (!config.clientId) return;
    const done = (): void => {
      copyButton.textContent = "已复制";
      setStatus("客户端 ID 已复制");
    };
    const fallback = (): void => {
      try {
        clientIdInput.focus();
        clientIdInput.select();
      } catch {
        return;
      }
      copyButton.textContent = "复制失败";
      setStatus("复制失败，已选中文本，请手动复制。");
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

  const accountKey =
    config.clientId && config.clientSecret
      ? encodeAccountKey(config.clientId, config.clientSecret)
      : "";

  const keyButton = document.createElement("button");
  keyButton.type = "button";
  keyButton.className = "stl-btn";
  keyButton.textContent = "复制账号密钥";
  keyButton.disabled = !accountKey;
  keyButton.addEventListener("click", () => {
    if (!accountKey) return;
    const done = (): void => {
      keyButton.textContent = "已复制";
      setStatus("账号密钥已复制，可在另一台电脑绑定同一账号");
    };
    const fallback = (): void => {
      keyButton.textContent = "复制失败";
      setStatus("复制失败，请检查剪贴板权限");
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
  deviceTitle.textContent = "设备 ID";

  const deviceInput = document.createElement("input");
  deviceInput.className = "stl-input stl-clientid";
  deviceInput.type = "text";
  deviceInput.readOnly = true;
  deviceInput.value = config.deviceId || "尚未生成";

  const identityActions = document.createElement("div");
  identityActions.className = "stl-actions";
  identityActions.appendChild(keyButton);

  const identityHint = document.createElement("span");
  identityHint.className = "stl-hint";
  identityHint.textContent =
    "账号 ID 与设备 ID 固定，不支持修改。账号密钥用于在另一台电脑绑定同一账号，多设备用量自动叠加。";

  const divider = document.createElement("hr");
  divider.className = "stl-divider";

  form.appendChild(field("昵称", nickname));
  form.appendChild(counter);
  form.appendChild(field("服务端地址（固定）", server));
  form.appendChild(field("展示口径", rangeSelect));
  form.appendChild(autoRow);
  form.appendChild(field("同步间隔（分钟）", interval));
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

function onDocumentPointerDown(event: Event): void {
  if (!popoverOpen || !popoverNode || !pillButton) return;
  const target = event.target as Node | null;
  if (target && (popoverNode.contains(target) || pillButton.contains(target))) return;
  closePopover(false);
}

function onDocumentKeyDown(event: KeyboardEvent): void {
  if (event.key !== "Escape") return;
  if (popoverOpen) {
    event.stopPropagation();
    closePopover();
    return;
  }
  hideTooltip();
}

function getUsageBreakdown(): Promise<{ daily: unknown[]; models: unknown[] }> {
  const metadata = snow.metadata;
  if (!metadata) return Promise.reject(new Error("usage 元数据不可用"));
  const until = todayString() + " 23:59:59";
  return metadata
    .get(["usage"], {
      params: {
        since: "1970-01-01 00:00:00",
        until,
        limit: 1,
        offset: 0,
      },
    })
    .then((result: unknown) => {
      const payload = isPlainObject(result) ? result : {};
      const denied = payload.denied;
      if (Array.isArray(denied) && denied.indexOf("usage") >= 0) {
        throw new Error("usage 数据域未授权");
      }
      const domains = isPlainObject(payload.domains) ? payload.domains : {};
      const usage = isPlainObject(domains.usage) ? domains.usage : null;
      const daily = usage && Array.isArray(usage.daily) ? usage.daily : [];
      const models = usage && Array.isArray(usage.models) ? usage.models : [];
      return { daily, models };
    });
}

function pickFetch(): (url: string, init: Record<string, unknown>) => Promise<unknown> {
  if (typeof fetch === "function") {
    return (url, init) => fetch(url, init as RequestInit);
  }
  const snowFetch = snow.fetch;
  if (typeof snowFetch === "function") {
    return (url, init) => snowFetch.call(snow, url, init);
  }
  throw new Error("当前环境不支持网络请求");
}

async function performFetch(
  fetchImpl: (url: string, init: Record<string, unknown>) => Promise<unknown>,
  url: string,
  init: Record<string, unknown>,
  controller: AbortController | null,
): Promise<unknown> {
  try {
    return await fetchImpl(url, init);
  } catch (error) {
    const name = isPlainObject(error) ? String(error.name ?? "") : "";
    const message = error instanceof Error ? error.message : String(error);
    if (name === "AbortError") throw error;
    if (controller && init.signal && /signal|abortcontroller|unsupported/i.test(message)) {
      const retryInit: Record<string, unknown> = { ...init };
      delete retryInit.signal;
      return fetchImpl(url, retryInit);
    }
    throw error;
  }
}

async function readResponse(response: unknown): Promise<Record<string, unknown>> {
  if (!isPlainObject(response)) throw new Error("网络请求失败");
  const status = typeof response.status === "number" ? response.status : 0;
  const ok =
    typeof response.ok === "boolean" ? response.ok : status >= 200 && status < 300;
  let text = "";
  if (typeof response.text === "function") {
    try {
      text = String(await (response.text as () => Promise<unknown>)());
    } catch {
      text = "";
    }
  }
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!ok) {
    const message =
      isPlainObject(data) && typeof data.message === "string"
        ? data.message
        : status
          ? "HTTP " + status
          : "网络请求失败";
    throw new Error(message);
  }
  if (!isPlainObject(data)) throw new Error("服务端响应不是合法 JSON");
  return data;
}

async function postReport(
  config: LeaderboardConfig,
  batch: AggregatedRecord[],
): Promise<Record<string, unknown>> {
  const payload = buildBatchPayload(batch, config.range, {
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      deviceId: config.deviceId,
      displayName: config.displayName,
    });
  const url = config.serverUrl + "/api/v1/usage/report";
  const fetchImpl = pickFetch();
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const init: Record<string, unknown> = {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  };
  if (controller) init.signal = controller.signal;
  const request = performFetch(fetchImpl, url, init, controller);
  request.catch(() => undefined);
  let timer: number | null = null;
  const timeout = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => {
      try {
        if (controller) controller.abort();
      } catch {
        timer = null;
      }
      reject(new Error("请求超时（30 秒）"));
    }, SYNC_TIMEOUT_MS);
  });
  let response: unknown;
  try {
    response = await Promise.race([request, timeout]);
  } finally {
    if (timer !== null) window.clearTimeout(timer);
  }
  return readResponse(response);
}

async function postAllBatches(
  config: LeaderboardConfig,
  aggregated: AggregatedRecord[],
): Promise<Record<string, unknown>> {
  if (aggregated.length === 0) return postReport(config, []);
  let last: Record<string, unknown> = {};
  for (let index = 0; index < aggregated.length; index += BATCH_SIZE) {
    last = await postReport(config, aggregated.slice(index, index + BATCH_SIZE));
  }
  return last;
}

async function runSync(options: { silent?: boolean } = {}): Promise<void> {
  if (disposed || syncing) return;
  const config = readValidConfig();
  if (!config) {
    setStatus("排行榜未配置：请先填写昵称与服务端地址");
    renderPill();
    if (popoverOpen && view === "menu") {
      renderPopover();
      repositionPopover();
    }
    return;
  }
  syncing = true;
  pillBusy = !options.silent;
  setStatus("正在读取用量汇总…");
  renderPill();
  try {
    const breakdown = await getUsageBreakdown();
    const aggregated = buildRecordsFromBreakdown(breakdown.daily, breakdown.models);
    setStatus("正在上报 " + aggregated.length + " 条汇总记录…");
    const response = await postAllBatches(config, aggregated);
    const range = isRangeValue(response.range) ? response.range : config.range;
    const rank = normalizeRank({ ...response, range, lastError: "" });
    saveRank(rank);
    setStatus("同步完成");
    dispatchWindow(EVENTS.rankChanged);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const previous = loadRank();
    saveRank({ ...(previous ?? emptyRank(config.range)), lastError: message });
    setStatus("同步失败：" + message);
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

function scheduleAuto(delayMs: number): void {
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

async function runAutoTick(): Promise<void> {
  autoTimer = null;
  if (disposed) return;
  const config = readValidConfig();
  if (!config || !config.autoSync) return;
  if (!document.hidden && !syncing) {
    await runSync({ silent: true });
  }
  const latest = readValidConfig();
  if (latest && latest.autoSync) {
    scheduleAuto(clampInterval(latest.intervalMinutes) * 60000);
  }
}

function onConfigChanged(): void {
  renderPill();
  scheduleAuto(15000);
}

function onRankChanged(): void {
  renderPill();
  if (popoverOpen && view === "menu") {
    renderPopover();
    repositionPopover();
  }
}

function onSyncNowEvent(event: Event): void {
  let silent = false;
  try {
    const detail = (event as CustomEvent).detail;
    if (isPlainObject(detail) && typeof detail.silent === "boolean") {
      silent = detail.silent;
    }
  } catch {
    silent = false;
  }
  void runSync({ silent });
}

function onOpenSettingsEvent(): void {
  if (disposed) return;
  if (!popoverOpen) openPopover();
  view = "settings";
  renderPopover();
  repositionPopover();
  if (popoverNode) focusFirst(popoverNode);
}

function registerMenuCommands(): void {
  if (typeof GM_registerMenuCommand !== "function") return;
  GM_registerMenuCommand("立即同步排行榜", () => {
    void runSync({ silent: false });
  });
  GM_registerMenuCommand("打开排行榜设置", () => {
    onOpenSettingsEvent();
  });
}

let resizeTimer: number | null = null;

function onWindowResize(): void {
  if (resizeTimer !== null) window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    resizeTimer = null;
    if (disposed) return;
    renderPill();
    repositionPopover();
  }, 150);
}

function cleanup(): void {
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

function boot(): void {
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
  scheduleAuto(15000);
  window.setTimeout(() => {
    if (!disposed) ensureMounted();
  }, 0);
}

(function main(): void {
  "use strict";
  if (typeof snow === "undefined" || !snow || !snow.metadata) return;
  if (typeof snow.onCleanup === "function") snow.onCleanup(cleanup);
  window.setTimeout(boot, 0);
})();
