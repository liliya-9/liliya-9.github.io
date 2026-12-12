/* ============================================================
   交互逻辑
   文字内容全部来自「内容配置.js」，这个文件基本不用改。
   ============================================================ */

/* ---------- ① 读取内容配置 ---------- */

const CONTENT = typeof SITE_CONTENT !== "undefined" ? SITE_CONTENT : null;

function get(path, fallback = "") {
  if (!CONTENT) return fallback;
  const value = path.split(".").reduce((acc, key) => (acc == null ? acc : acc[key]), CONTENT);
  return value == null ? fallback : value;
}

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const BRAND = get("brand", "我的小站");

/* ---------- ② 通用工具 ---------- */

const KEY = {
  theme: "station.theme",
  todos: "station.todos",
  sessions: "station.sessions",
  items: "station.items",
  itemsSeed: "station.itemsSeed",
  todosSeed: "station.todosSeed",
};

/* 内容配置的指纹：配置一变，就用新配置重新铺一遍，避免「改了文件页面没反应」 */
function fingerprint(value) {
  const text = JSON.stringify(value);
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 隐私模式等场景下写不进去，忽略即可 */
  }
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const today = () => new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD

/* ---------- ③ 把配置渲染进页面 ---------- */

function bindText() {
  $$("[data-c]").forEach((el) => {
    el.textContent = get(el.dataset.c, el.textContent);
  });
}

function renderMe() {
  const me = get("me", {});

  const avatar = $("#me-avatar");
  if (avatar && me.avatar) {
    avatar.textContent = me.avatar;
    // 两个字的名字用小一号字，避免挤出圆角方块
    avatar.classList.toggle("avatar-two", String(me.avatar).length > 1);
  }

  const box = $("#me-paragraphs");
  if (box) {
    box.innerHTML = "";
    (me.paragraphs || []).forEach((text) => {
      const p = document.createElement("p");
      p.className = "me-text";
      p.textContent = text;
      box.append(p);
    });
  }

  const tags = $("#me-tags");
  if (tags) {
    tags.innerHTML = "";
    (me.tags || []).forEach((text) => {
      const li = document.createElement("li");
      li.textContent = text;
      tags.append(li);
    });
  }

  const links = $("#me-links");
  if (links) {
    links.innerHTML = "";
    (me.links || []).forEach((item) => {
      const a = document.createElement("a");
      a.className = "btn ghost sm";
      a.href = item.href || "#";
      a.textContent = item.label || "链接";
      if (/^https?:/i.test(item.href || "")) {
        a.target = "_blank";
        a.rel = "noreferrer noopener";
      }
      links.append(a);
    });
  }

  const facts = $("#me-facts");
  if (facts) {
    facts.innerHTML = "";
    (me.facts || []).forEach((item) => {
      const div = document.createElement("div");
      const dt = document.createElement("dt");
      dt.textContent = item.label;
      const dd = document.createElement("dd");
      dd.textContent = item.value;
      div.append(dt, dd);
      facts.append(div);
    });
  }
}

function renderAbout() {
  const grid = $("#about-cards");
  if (!grid) return;
  grid.innerHTML = "";
  (get("sections.about.cards", []) || []).forEach((card) => {
    const div = document.createElement("div");
    const h = document.createElement("h4");
    h.textContent = card.title;
    const p = document.createElement("p");
    p.textContent = card.text;
    div.append(h, p);
    grid.append(div);
  });
}

function renderGames() {
  const box = $("#game-cards");
  if (!box) return;
  box.innerHTML = "";
  const games = get("sections.game.items", []) || [];

  games.forEach((game) => {
    const card = document.createElement("article");
    card.className = "game-card";

    const cover = document.createElement("div");
    cover.className = "game-cover";
    cover.style.setProperty("--cover-a", game.a || "#3b5bdb");
    cover.style.setProperty("--cover-b", game.b || "#7048e8");
    cover.textContent = game.emoji || "🎮";
    if (game.tag) {
      const tag = document.createElement("span");
      tag.className = "game-tag";
      tag.textContent = game.tag;
      cover.append(tag);
    }

    const body = document.createElement("div");
    body.className = "game-body";

    const title = document.createElement("h3");
    title.textContent = game.title;

    const desc = document.createElement("p");
    desc.textContent = game.desc;

    const link = document.createElement("a");
    link.className = "btn primary";
    link.href = game.href || "#";
    link.textContent = "开始游戏";

    body.append(title, desc, link);
    card.append(cover, body);
    box.append(card);
  });
}

/* ---------- ④ 主题 ---------- */

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const btn = $("#theme-toggle");
  if (btn) {
    btn.textContent = theme === "dark" ? "☀️" : "🌙";
    btn.setAttribute("aria-label", theme === "dark" ? "切换到浅色主题" : "切换到深色主题");
  }
  // 手机上让浏览器地址栏颜色跟着主题走
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "dark" ? "#0b0e14" : "#f6f7fb");
}

function initTheme() {
  const saved = load(KEY.theme, null);
  const prefersLight = window.matchMedia?.("(prefers-color-scheme: light)").matches;
  applyTheme(saved || (prefersLight ? "light" : "dark"));

  $("#theme-toggle")?.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    save(KEY.theme, next);
    applyTheme(next);
  });
}

/* ---------- ⑤ 番茄计数：按天重置 ---------- */

const sessionState = load(KEY.sessions, { date: today(), count: 0 });

function todaySessions() {
  if (sessionState.date !== today()) {
    sessionState.date = today();
    sessionState.count = 0;
  }
  return sessionState.count;
}

function bumpSessions() {
  sessionState.date = today();
  sessionState.count = todaySessions() + 1;
  save(KEY.sessions, sessionState);
  return sessionState.count;
}

/* ---------- ⑥ 番茄钟 ---------- */

const MODES = {
  focus: { label: "专注中", idle: "准备开始", minutes: 25 },
  short: { label: "休息中", idle: "短休息", minutes: 5 },
  long: { label: "长休息", idle: "长休息", minutes: 15 },
};

const RING_LENGTH = 2 * Math.PI * 52;

const timer = {
  mode: "focus",
  remaining: MODES.focus.minutes * 60 * 1000,
  endAt: 0,
  running: false,
  tick: null,
};

const els = {
  time: $("#time"),
  modeLabel: $("#mode-label"),
  ring: $("#ring"),
  startBtn: $("#start-btn"),
  resetBtn: $("#reset-btn"),
  hint: $("#timer-hint"),
  card: $(".timer-card"),
  tabs: $("#mode-tabs"),
};

const pad = (n) => String(Math.floor(n)).padStart(2, "0");

function renderTimer() {
  const total = MODES[timer.mode].minutes * 60 * 1000;
  const remaining = Math.max(0, timer.remaining);
  const secs = Math.ceil(remaining / 1000);

  els.time.textContent = `${pad(secs / 60)}:${pad(secs % 60)}`;
  els.ring.style.strokeDasharray = RING_LENGTH;
  els.ring.style.strokeDashoffset = RING_LENGTH * (1 - remaining / total);

  // 快结束时环变暖色
  const ratio = remaining / total;
  els.ring.style.stroke = ratio < 0.15 ? "var(--warn)" : "var(--accent)";

  els.startBtn.textContent = timer.running ? "暂停" : remaining < total ? "继续" : "开始";
  els.modeLabel.textContent = timer.running ? MODES[timer.mode].label : MODES[timer.mode].idle;
  els.card?.classList.toggle("is-running", timer.running);

  const count = todaySessions();
  els.hint.textContent = `今天已完成 ${count} 个番茄 · 每 4 个番茄换一次长休息`;
  $("#stat-sessions").textContent = count;

  document.title = timer.running ? `${els.time.textContent} · ${MODES[timer.mode].label}` : `${BRAND} · 专注 & 收藏`;
}

function stopTick() {
  if (timer.tick) {
    clearInterval(timer.tick);
    timer.tick = null;
  }
}

function startTick() {
  stopTick();
  timer.tick = setInterval(() => {
    timer.remaining = timer.endAt - Date.now();
    if (timer.remaining <= 0) {
      timer.remaining = 0;
      finishSession();
    }
    renderTimer();
  }, 200);
}

function finishSession() {
  timer.running = false;
  stopTick();
  const wasFocus = timer.mode === "focus";
  if (wasFocus) {
    const count = bumpSessions();
    timer.mode = count % 4 === 0 ? "long" : "short";
  } else {
    timer.mode = "focus";
  }
  timer.remaining = MODES[timer.mode].minutes * 60 * 1000;
  syncTabs();
  beep();
  renderTimer();
}

function startTimer() {
  if (timer.running) {
    timer.remaining = timer.endAt - Date.now();
    timer.running = false;
    stopTick();
    renderTimer();
    return;
  }
  if (timer.remaining <= 0) timer.remaining = MODES[timer.mode].minutes * 60 * 1000;
  timer.endAt = Date.now() + timer.remaining;
  timer.running = true;
  ensureAudio();
  startTick();
  renderTimer();
}

function resetTimer() {
  timer.running = false;
  stopTick();
  timer.remaining = MODES[timer.mode].minutes * 60 * 1000;
  renderTimer();
}

function setMode(mode) {
  if (!MODES[mode]) return;
  timer.mode = mode;
  timer.running = false;
  stopTick();
  timer.remaining = MODES[mode].minutes * 60 * 1000;
  syncTabs();
  renderTimer();
}

function syncTabs() {
  $$(".mode-btn", els.tabs).forEach((btn) => {
    const active = btn.dataset.mode === timer.mode;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });
}

/* 结束提示音：用 WebAudio 现场合成，不需要音频文件 */
let audioCtx = null;
function ensureAudio() {
  if (audioCtx) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (Ctx) audioCtx = new Ctx();
}

function beep() {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  [0, 0.28].forEach((offset, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.value = i === 0 ? 880 : 1180;
    gain.gain.setValueAtTime(0.0001, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.18, now + offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.24);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.26);
  });
}

/* ---------- ⑦ 待办清单 ---------- */

let todos = load(KEY.todos, null);
{
  const seed = fingerprint(get("todos", []));
  if (!Array.isArray(todos) || load(KEY.todosSeed, null) !== seed) {
    todos = (get("todos", []) || []).map((text) => ({ id: uid(), text, done: false }));
    save(KEY.todos, todos);
    save(KEY.todosSeed, seed);
  }
}

function renderTodos() {
  const list = $("#todo-list");
  list.innerHTML = "";

  todos.forEach((todo) => {
    const li = document.createElement("li");
    li.className = "todo-item" + (todo.done ? " is-done" : "");
    li.dataset.id = todo.id;

    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = todo.done;
    box.setAttribute("aria-label", todo.text);

    const text = document.createElement("span");
    text.className = "todo-text";
    text.textContent = todo.text;

    const del = document.createElement("button");
    del.type = "button";
    del.className = "todo-del";
    del.textContent = "✕";
    del.setAttribute("aria-label", "删除待办");

    li.append(box, text, del);
    list.append(li);
  });

  const left = todos.filter((t) => !t.done).length;
  $("#todo-left").textContent = `${left} 项未完成`;
  $("#stat-todos").textContent = left;
}

function initTodos() {
  const form = $("#todo-form");
  const input = $("#todo-input");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const value = input.value.trim();
    if (!value) return;
    todos.unshift({ id: uid(), text: value, done: false });
    save(KEY.todos, todos);
    renderTodos();
    input.value = "";
    input.focus();
  });

  $("#todo-list").addEventListener("click", (e) => {
    const item = e.target.closest(".todo-item");
    if (!item) return;
    const todo = todos.find((t) => t.id === item.dataset.id);
    if (!todo) return;

    if (e.target.matches('input[type="checkbox"]')) {
      todo.done = e.target.checked;
      save(KEY.todos, todos);
      renderTodos();
    } else if (e.target.closest(".todo-del")) {
      todos = todos.filter((t) => t.id !== todo.id);
      save(KEY.todos, todos);
      renderTodos();
    }
  });

  $("#todo-clear").addEventListener("click", () => {
    const before = todos.length;
    todos = todos.filter((t) => !t.done);
    if (todos.length !== before) {
      save(KEY.todos, todos);
      renderTodos();
    }
  });

  renderTodos();
}

/* ---------- ⑧ 兴趣收藏墙 ---------- */

const STATUS_LABEL = { wish: "想看", doing: "进行中", done: "已完成" };
const STATUS_ORDER = ["wish", "doing", "done"];

let items = load(KEY.items, null);
{
  const seed = fingerprint(get("items", []));
  if (!Array.isArray(items) || items.length === 0 || load(KEY.itemsSeed, null) !== seed) {
    items = (get("items", []) || []).map((item) => ({ ...item }));
    save(KEY.items, items);
    save(KEY.itemsSeed, seed);
  }
}

let activeCategory = "全部";

function categories() {
  return ["全部", ...new Set(items.map((i) => i.category))];
}

function renderFilters() {
  const box = $("#wall-filters");
  box.innerHTML = "";
  categories().forEach((cat) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip" + (cat === activeCategory ? " is-active" : "");
    btn.textContent = cat;
    btn.dataset.category = cat;
    box.append(btn);
  });
}

function renderWall() {
  const grid = $("#wall-grid");
  grid.innerHTML = "";

  const visible = items.filter((i) => activeCategory === "全部" || i.category === activeCategory);
  $("#wall-empty").hidden = visible.length > 0;

  visible.forEach((item) => {
    const card = document.createElement("article");
    card.className = "item";
    card.dataset.id = item.id;
    card.dataset.status = item.status;

    const cover = document.createElement("div");
    cover.className = "item-cover";
    cover.style.setProperty("--cover-a", item.a || "#3b5bdb");
    cover.style.setProperty("--cover-b", item.b || "#7048e8");
    cover.textContent = item.emoji || "⭐";

    const body = document.createElement("div");
    body.className = "item-body";

    const title = document.createElement("h3");
    title.className = "item-title";
    title.textContent = item.title;

    const meta = document.createElement("div");
    meta.className = "item-meta";

    const cat = document.createElement("span");
    cat.textContent = item.category;

    const status = document.createElement("button");
    status.type = "button";
    status.className = "status-btn";
    status.dataset.status = item.status;
    status.textContent = STATUS_LABEL[item.status] || "想看";
    status.title = "点击切换状态";

    meta.append(cat, status);
    body.append(title, meta);
    card.append(cover, body);
    grid.append(card);
  });

  $("#stat-items").textContent = items.length;
}

function initWall() {
  $("#wall-filters").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    activeCategory = chip.dataset.category;
    renderFilters();
    renderWall();
  });

  $("#wall-grid").addEventListener("click", (e) => {
    const btn = e.target.closest(".status-btn");
    if (!btn) return;
    const card = btn.closest(".item");
    const item = items.find((i) => i.id === card.dataset.id);
    if (!item) return;

    const next = STATUS_ORDER[(STATUS_ORDER.indexOf(item.status) + 1) % STATUS_ORDER.length];
    item.status = next;
    save(KEY.items, items);
    renderWall();
  });

  renderFilters();
  renderWall();
}

/* ---------- ⑨ 启动 ---------- */

function init() {
  // 内容配置没读出来（多半是漏了逗号 / 引号）时，给个显眼提示，而不是默默变空白
  if (!CONTENT) {
    console.error("内容配置.js 没有生效：检查是否有漏掉的逗号或引号。");
    const bar = document.createElement("div");
    bar.className = "config-error";
    bar.textContent = "内容配置.js 没读取成功：某行末尾可能漏了逗号或引号。页面先显示默认文字。";
    document.body.prepend(bar);
  }

  bindText();
  renderMe();
  renderAbout();
  renderGames();
  initTheme();
  initTodos();
  initWall();

  els.startBtn.addEventListener("click", startTimer);
  els.resetBtn.addEventListener("click", resetTimer);
  $$(".mode-btn", els.tabs).forEach((btn) => {
    btn.addEventListener("click", () => setMode(btn.dataset.mode));
  });

  syncTabs();
  renderTimer();
  $("#year").textContent = new Date().getFullYear();

  // 切回标签页时校正计时（后台标签页的定时器会被浏览器限流）
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && timer.running) {
      timer.remaining = timer.endAt - Date.now();
      if (timer.remaining <= 0) finishSession();
      renderTimer();
    }
  });
}

init();
