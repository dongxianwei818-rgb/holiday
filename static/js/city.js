/**
 * AI未来科技规划师 - Web 前端
 */

const GRID = 80;
const COLS = 8;
const ROWS = 6;
const GRID_MARGIN_TOP = 20;

const state = {
  buildings: [],
  buildingTypes: {},
  mode: "city",
  series: "all",
  metric1: 75,
  metric2: 65,
  metric3: 70,
  isNight: true,
  weather: "晴",
  simRunning: true,
  roadActors: [],
  stars: [],
  dragKey: null,
  movingFrom: null,
  drag: {
    active: false,
    key: null,
    gx: null,
    gy: null,
    px: null,
    py: null,
    smoothPx: null,
    smoothPy: null,
    movingFrom: null,
  },
};

const MUSIC = {
  default: "/static/music/sunny_day.mp3",
  city: "/static/music/city.mp3",
  campus: "/static/music/school.mp3",
  nature: "/static/music/nature.mp3",
  other: "/static/music/universe.mp3",
  rain: "/static/music/rain_thunder.mp3",
};

function getMusicSrc() {
  if (state.weather === "雨") return MUSIC.rain;
  return MUSIC[state.series] || MUSIC.default;
}

function bindBgmLoop(bgm) {
  if (bgm.dataset.loopBound) return;
  bgm.dataset.loopBound = "1";
  bgm.loop = true;
  bgm.addEventListener("ended", () => {
    if (!state.simRunning) return;
    bgm.currentTime = 0;
    bgm.loop = true;
    bgm.play().catch(() => {});
  });
}

function pauseBgm() {
  const bgm = document.getElementById("bgm");
  if (bgm) bgm.pause();
}

function playBgm(bgm) {
  if (!state.simRunning) return;
  bgm.loop = true;
  bgm.volume = 0.45;
  bgm.play().catch(() => {});
}

function syncMusicPlayback() {
  if (!state.simRunning) {
    pauseBgm();
    return;
  }
  updateMusic();
}

function updateMusic() {
  const bgm = document.getElementById("bgm");
  if (!bgm) return;
  bindBgmLoop(bgm);
  if (!state.simRunning) {
    pauseBgm();
    return;
  }
  const src = getMusicSrc();
  if (bgm.dataset.track === src && !bgm.paused) return;

  const start = () => {
    bgm.loop = true;
    playBgm(bgm);
  };

  if (bgm.dataset.track !== src) {
    bgm.dataset.track = src;
    bgm.loop = true;
    bgm.src = src;
    bgm.load();
    if (bgm.readyState >= 3) start();
    else bgm.addEventListener("canplaythrough", start, { once: true });
    return;
  }

  start();
}

function initMusic() {
  const bgm = document.getElementById("bgm");
  if (!bgm) return;
  bindBgmLoop(bgm);
  bgm.dataset.track = MUSIC.default;
  bgm.loop = true;
  bgm.src = MUSIC.default;
  bgm.volume = 0.45;

  const unlock = () => {
    updateMusic();
    document.removeEventListener("click", unlock);
    document.removeEventListener("keydown", unlock);
  };
  document.addEventListener("click", unlock);
  document.addEventListener("keydown", unlock);
  bgm.addEventListener("canplaythrough", () => playBgm(bgm), { once: true });
  bgm.load();
}

const SERIES_DASHBOARD_CFG = {
  city: {
    title: "城市数据仪表盘",
    paletteTitle: "建筑工具箱",
    paletteHint: "拖到城市中放置",
    footer: "未来城市 · Web版",
    metrics: ["能源指数", "交通流量", "环境指数"],
    barClasses: ["energy", "traffic", "env"],
    defaults: [72, 45, 68],
    categories: ["smart"],
    theme: "city",
  },
  campus: {
    title: "校园数据仪表盘",
    paletteTitle: "校园建筑工具箱",
    paletteHint: "拖到校园中放置 · 校园系列",
    footer: "梦幻校园 · 暑假科技实践",
    metrics: ["学习活力", "社团热度", "校园绿化"],
    barClasses: ["learning", "club", "greenery"],
    defaults: [78, 62, 75],
    categories: ["campus"],
    theme: "campus",
  },
  nature: {
    title: "大自然数据仪表盘",
    paletteTitle: "大自然系列工具箱",
    paletteHint: "拖到场景中放置 · 生态森林 / 山海田园",
    footer: "大自然 · 暑假科技实践",
    metrics: ["生态活力", "生物多样性", "空气清新"],
    barClasses: ["eco", "bio", "fresh"],
    defaults: [76, 70, 82],
    categories: ["nature"],
    theme: "nature",
  },
  other: {
    title: "宇宙太空数据仪表盘",
    paletteTitle: "建筑工具箱",
    paletteHint: "拖到宇宙场景中放置 · 太空 / 科幻",
    footer: "宇宙探索 · 暑假科技实践",
    metrics: ["航天活力", "探索进度", "星际通讯"],
    barClasses: ["space-power", "explore", "comm"],
    defaults: [68, 55, 60],
    categories: ["space", "fantasy"],
    theme: "space",
  },
  all: {
    title: "综合数据仪表盘",
    paletteTitle: "全系列建筑工具箱",
    paletteHint: "全部 36 种建筑 · 拖到场景中放置",
    footer: "全系列 · 暑假科技实践",
    metrics: ["综合活力", "创新热度", "未来指数"],
    barClasses: ["vitality", "innovation", "future"],
    defaults: [75, 65, 70],
    categories: ["smart", "campus", "nature", "space", "fantasy"],
    theme: "all",
  },
};

function getDashboardCfg() {
  return SERIES_DASHBOARD_CFG[state.series] || SERIES_DASHBOARD_CFG.city;
}

function clampMetric(v) {
  return Math.max(5, Math.min(100, v));
}

const canvas = document.getElementById("cityCanvas");
const ctx = canvas.getContext("2d");

const GRID_PIXEL_W = COLS * GRID;
const GRID_PIXEL_H = ROWS * GRID;
const ORIGIN_X = (canvas.width - GRID_PIXEL_W) / 2;
const ORIGIN_Y = GRID_MARGIN_TOP;

// ---------- 工具 ----------
function gridToPixel(gx, gy) {
  return [ORIGIN_X + gx * GRID, ORIGIN_Y + gy * GRID];
}

function pixelToGrid(px, py) {
  const gx = Math.round((px - ORIGIN_X) / GRID);
  const gy = Math.round((py - ORIGIN_Y) / GRID);
  return [
    Math.max(0, Math.min(COLS - 1, gx)),
    Math.max(0, Math.min(ROWS - 1, gy)),
  ];
}

function canvasPointFromEvent(e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    px: (e.clientX - rect.left) * scaleX,
    py: (e.clientY - rect.top) * scaleY,
  };
}

function gridInBounds(gx, gy) {
  return gx >= 0 && gx < COLS && gy >= 0 && gy < ROWS;
}

/** 检测鼠标是否落在建筑图标区域（含光晕与名称） */
function buildingAtPixel(px, py) {
  for (let i = state.buildings.length - 1; i >= 0; i--) {
    const b = state.buildings[i];
    const bt = state.buildingTypes[b.key];
    const w = bt?.width || 64;
    const h = bt?.height || 64;
    const [x, y] = gridToPixel(b.x, b.y);
    const pad = 6;
    const labelH = 20;
    if (
      px >= x - pad &&
      px <= x + w + pad &&
      py >= y - pad &&
      py <= y + h + labelH
    ) {
      return b;
    }
  }
  return null;
}

function updateCanvasCursor(px, py) {
  if (state.drag.active) return;
  canvas.classList.toggle("can-drag", !!buildingAtPixel(px, py));
}

function startDrag(key, movingFrom = null, px = null, py = null) {
  state.dragKey = key;
  state.movingFrom = movingFrom;
  state.drag = {
    active: true,
    key,
    gx: null,
    gy: null,
    px,
    py,
    smoothPx: px,
    smoothPy: py,
    movingFrom,
  };
}

function updateDragPointer(px, py) {
  if (!state.drag.active) return;
  const [gx, gy] = pixelToGrid(px, py);
  state.drag.px = px;
  state.drag.py = py;
  state.drag.gx = gx;
  state.drag.gy = gy;
  if (state.drag.smoothPx == null) {
    state.drag.smoothPx = px;
    state.drag.smoothPy = py;
  }
}

function clearDrag() {
  state.dragKey = null;
  state.movingFrom = null;
  state.drag = {
    active: false,
    key: null,
    gx: null,
    gy: null,
    px: null,
    py: null,
    smoothPx: null,
    smoothPy: null,
    movingFrom: null,
  };
}

function tickDragSmooth() {
  const d = state.drag;
  if (!d.active || d.px == null || d.py == null) return;
  const factor = 0.38;
  d.smoothPx += (d.px - d.smoothPx) * factor;
  d.smoothPy += (d.py - d.smoothPy) * factor;
}

function occupied(gx, gy, skip = null) {
  return state.buildings.some((b) => b.x === gx && b.y === gy && b !== skip);
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  setTimeout(() => el.classList.add("hidden"), 2800);
}

// ---------- 模拟 ----------
function seriesTotals() {
  const cats = new Set(getDashboardCfg().categories);
  let e = 0,
    t = 0,
    env = 0;
  for (const b of state.buildings) {
    const bt = state.buildingTypes[b.key];
    if (!bt || !cats.has(bt.category)) continue;
    e += bt.energy;
    t += bt.traffic;
    env += bt.environment;
  }
  return { energy: e, traffic: t, environment: env };
}

function randomDrift() {
  return (Math.random() - 0.5) * 3;
}

function tick() {
  const tot = seriesTotals();
  const series = state.series;

  if (series === "campus") {
    const base1 = 50 + tot.energy * 1.2;
    state.metric1 = clampMetric(state.metric1 * 0.92 + base1 * 0.08);
    state.metric2 = clampMetric(
      state.metric2 + tot.traffic * 0.06 + randomDrift(),
    );
    state.metric3 = clampMetric(
      state.metric3 + tot.environment * 0.05 + randomDrift(),
    );
  } else if (series === "nature") {
    const eco = 55 + tot.environment * 1.3;
    state.metric1 = clampMetric(state.metric1 * 0.92 + eco * 0.08);
    state.metric2 = clampMetric(
      state.metric2 +
        tot.environment * 0.05 +
        tot.energy * 0.02 +
        randomDrift(),
    );
    state.metric3 = clampMetric(
      state.metric3 +
        tot.environment * 0.06 +
        tot.energy * 0.02 +
        randomDrift(),
    );
  } else if (series === "other") {
    const power = 50 + tot.energy * 1.1 + tot.traffic * 0.25;
    state.metric1 = clampMetric(state.metric1 * 0.92 + power * 0.08);
    state.metric2 = clampMetric(
      state.metric2 +
        tot.environment * 0.05 +
        tot.energy * 0.04 +
        randomDrift(),
    );
    state.metric3 = clampMetric(
      state.metric3 + tot.traffic * 0.07 + randomDrift(),
    );
  } else if (series === "all") {
    const vitality = 50 + (tot.energy + tot.environment) * 0.55;
    state.metric1 = clampMetric(state.metric1 * 0.92 + vitality * 0.08);
    state.metric2 = clampMetric(
      state.metric2 + tot.traffic * 0.05 + tot.energy * 0.04 + randomDrift(),
    );
    state.metric3 = clampMetric(
      state.metric3 + tot.environment * 0.05 + randomDrift(),
    );
  } else {
    const base1 = 50 + tot.energy * 1.2;
    state.metric1 = clampMetric(state.metric1 * 0.92 + base1 * 0.08);
    state.metric2 = clampMetric(
      state.metric2 + tot.traffic * 0.06 + randomDrift(),
    );
    state.metric3 = clampMetric(
      state.metric3 + tot.environment * 0.05 + randomDrift(),
    );
  }
}

function metricLine(value, rules) {
  const { low, high, lowMsg, highMsg, midMsg, highIsBad = false } = rules;
  if (highIsBad) {
    if (value > high) return highMsg;
    if (value < low) return lowMsg;
    return midMsg;
  }
  if (value < low) return lowMsg;
  if (value > high) return highMsg;
  return midMsg;
}

function statusMessages() {
  if (!state.simRunning) {
    return ["⏸ 模拟已暂停 · 点击「继续模拟」恢复数据变化与动画"];
  }

  const s = state.series;

  if (s === "campus") {
    return [
      metricLine(state.metric1, {
        low: 35,
        high: 85,
        lowMsg: "📚 学习活力不足，请增设智慧教室/图书馆",
        highMsg: "✓ 学习氛围浓厚，暑假充电中！",
        midMsg: "✓ 学习活力良好，课堂充满求知欲",
      }),
      metricLine(state.metric2, {
        low: 35,
        high: 80,
        lowMsg: "🎭 社团不够活跃，试试社团中心/艺术梦工厂",
        highMsg: "✓ 社团活动火热，校园充满欢声笑语",
        midMsg: "✓ 社团热度适中，课外活动丰富多彩",
      }),
      metricLine(state.metric3, {
        low: 40,
        high: 82,
        lowMsg: "🌳 绿化偏低，增加操场或梦想宿舍周边绿植",
        highMsg: "✓ 校园环境优美，适合创意暑假",
        midMsg: "✓ 校园绿化不错，空气清新宜人",
      }),
    ];
  }

  if (s === "nature") {
    return [
      metricLine(state.metric1, {
        low: 35,
        high: 85,
        lowMsg: "🌲 生态活力不足，请增加森林公园/竹林",
        highMsg: "✓ 生态活力充沛，绿水青山",
        midMsg: "✓ 生态活力稳定，自然生机盎然",
      }),
      metricLine(state.metric2, {
        low: 35,
        high: 80,
        lowMsg: "🦌 生物多样性偏低，增设动物家园",
        highMsg: "✓ 物种丰富，自然家园生机勃勃",
        midMsg: "✓ 生物多样性良好，生态链健康",
      }),
      metricLine(state.metric3, {
        low: 40,
        high: 82,
        lowMsg: "💧 空气清新度不足，增加瀑布/江河湖泊",
        highMsg: "✓ 空气清新，深呼吸大自然",
        midMsg: "✓ 空气质量良好，沁人心脾",
      }),
    ];
  }

  if (s === "other") {
    return [
      metricLine(state.metric1, {
        low: 35,
        high: 85,
        lowMsg: "🚀 航天活力不足，请增设火箭/空间站",
        highMsg: "✓ 航天系统满负荷运转",
        midMsg: "✓ 航天活力稳定，发射准备就绪",
      }),
      metricLine(state.metric2, {
        low: 35,
        high: 80,
        lowMsg: "🔭 探索进度缓慢，增加天文台/火星基地",
        highMsg: "✓ 探索进度领先，星际征途加速",
        midMsg: "✓ 探索稳步推进，星际版图扩展中",
      }),
      metricLine(state.metric3, {
        low: 40,
        high: 80,
        lowMsg: "📡 星际通讯偏弱，增设卫星联络站",
        highMsg: "✓ 星际通讯畅通，信号满格",
        midMsg: "✓ 通讯链路稳定，数据传输正常",
      }),
    ];
  }

  if (s === "all") {
    return [
      metricLine(state.metric1, {
        low: 35,
        high: 85,
        lowMsg: "⚡ 综合活力不足，请补充各类建筑",
        highMsg: "✓ 综合活力充沛，全系列协同发展",
        midMsg: "✓ 综合活力良好，各模块协调运行",
      }),
      metricLine(state.metric2, {
        low: 35,
        high: 80,
        lowMsg: "💡 创新热度偏低，尝试混搭不同系列",
        highMsg: "✓ 创新热度高涨，未来感十足",
        midMsg: "✓ 创新热度上升，创意不断涌现",
      }),
      metricLine(state.metric3, {
        low: 40,
        high: 80,
        lowMsg: "🌟 未来指数偏低，增加科技/自然建筑",
        highMsg: "✓ 未来指数优秀，场景欣欣向荣",
        midMsg: "✓ 未来指数向好，科技感持续提升",
      }),
    ];
  }

  // 城市系列：能源 / 交通 / 环境 三项始终各有一条描述
  return [
    metricLine(state.metric1, {
      low: 30,
      high: 85,
      lowMsg: "⚠ 能源不足，请增加太阳能站/风力发电机",
      highMsg: "✓ 能源充足，城市动力充沛",
      midMsg: "✓ 能源供应稳定，智慧城市运转良好",
    }),
    metricLine(state.metric2, {
      low: 35,
      high: 75,
      highIsBad: true,
      lowMsg: "✓ 交通畅通，出行便捷高效",
      highMsg: "⚠ 交通拥堵，建议增设无人公交站",
      midMsg: "✓ 交通流量适中，道路秩序良好",
    }),
    metricLine(state.metric3, {
      low: 40,
      high: 80,
      lowMsg: "⚠ 环境指数偏低，请增加生态公园",
      highMsg: "✓ 环境优美，宜居宜业",
      midMsg: "✓ 环境质量良好，绿色城市持续推进",
    }),
  ];
}

const SERIES_PALETTE_ORDER = {
  city: ["smart"],
  campus: ["campus"],
  nature: ["nature"],
  other: ["space", "fantasy"],
  all: ["smart", "campus", "nature", "space", "fantasy"],
};

const CATEGORY_BUILDING_ORDER = {
  nature: [
    "forest_park",
    "bamboo_grove",
    "flower_meadow",
    "river_lake",
    "waterfall",
    "wildlife_home",
    "snow_mountain",
    "sunny_beach",
  ],
};

/** 服务端未重启时的兜底大自然建筑数据 */
const FALLBACK_NATURE_BUILDINGS = [
  {
    key: "forest_park",
    name: "森林公园",
    color: "#2e7d32",
    glow: "#66bb6a",
    energy: 5,
    traffic: -8,
    environment: 22,
    category: "nature",
    icon: "🌲",
    width: 64,
    height: 64,
  },
  {
    key: "flower_meadow",
    name: "花海草原",
    color: "#ec407a",
    glow: "#f48fb1",
    energy: 3,
    traffic: -5,
    environment: 20,
    category: "nature",
    icon: "🌸",
    width: 64,
    height: 64,
  },
  {
    key: "river_lake",
    name: "江河湖泊",
    color: "#0288d1",
    glow: "#4fc3f7",
    energy: 8,
    traffic: -3,
    environment: 18,
    category: "nature",
    icon: "🏞️",
    width: 64,
    height: 64,
  },
  {
    key: "waterfall",
    name: "瀑布峡谷",
    color: "#0097a7",
    glow: "#80deea",
    energy: 10,
    traffic: -2,
    environment: 16,
    category: "nature",
    icon: "💧",
    width: 64,
    height: 64,
  },
  {
    key: "bamboo_grove",
    name: "竹林幽径",
    color: "#558b2f",
    glow: "#aed581",
    energy: 4,
    traffic: -6,
    environment: 19,
    category: "nature",
    icon: "🎋",
    width: 64,
    height: 64,
  },
  {
    key: "wildlife_home",
    name: "动物家园",
    color: "#8d6e63",
    glow: "#bcaaa4",
    energy: 2,
    traffic: 5,
    environment: 21,
    category: "nature",
    icon: "🦌",
    width: 64,
    height: 64,
  },
  {
    key: "snow_mountain",
    name: "雪山峰顶",
    color: "#eceff1",
    glow: "#b0bec5",
    energy: 12,
    traffic: -4,
    environment: 14,
    category: "nature",
    icon: "🏔️",
    width: 64,
    height: 64,
  },
  {
    key: "sunny_beach",
    name: "阳光沙滩",
    color: "#ffb74d",
    glow: "#ffe082",
    energy: 6,
    traffic: 8,
    environment: 15,
    category: "nature",
    icon: "🏖️",
    width: 64,
    height: 64,
  },
];

function mergeNatureBuildings() {
  let added = 0;
  for (const bt of FALLBACK_NATURE_BUILDINGS) {
    if (!state.buildingTypes[bt.key]) {
      state.buildingTypes[bt.key] = bt;
      added++;
    }
  }
  return added;
}

function hasNatureBuildings() {
  return Object.values(state.buildingTypes).some(
    (bt) => bt.category === "nature",
  );
}

const SERIES_NAV = [
  { key: "all", label: "🌐 全系列" },
  { key: "city", label: "🏙 城市" },
  { key: "campus", label: "🏫 校园" },
  { key: "nature", label: "🌿 大自然" },
  { key: "other", label: "✨ 更多" },
];

function updateSeriesHighlight() {
  document.querySelectorAll(".preset-series").forEach((el) => {
    el.classList.toggle("active", el.dataset.series === state.series);
  });
  document.querySelectorAll(".palette-series-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.series === state.series);
  });
}

function setupPaletteSeriesNav() {
  const nav = document.getElementById("paletteSeriesNav");
  if (!nav) return;
  nav.innerHTML = "";
  SERIES_NAV.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "palette-series-btn";
    btn.dataset.series = item.key;
    btn.textContent = item.label;
    btn.addEventListener("click", () => setSeries(item.key));
    nav.appendChild(btn);
  });
  updateSeriesHighlight();
}

function setMode(mode, options = {}) {
  state.mode = mode;
  if (options.series !== undefined) {
    state.series = options.series;
  } else if (mode === "campus") {
    state.series = "campus";
  } else if (state.series === "campus") {
    state.series = "city";
  }
  const cfg = getDashboardCfg();
  document.getElementById("dashboardTitle").textContent = cfg.title;
  document.getElementById("paletteTitle").textContent = cfg.paletteTitle;
  document.getElementById("paletteHint").textContent = cfg.paletteHint;
  document.getElementById("footerMode").textContent = cfg.footer;
  document.getElementById("meter1Label").textContent = cfg.metrics[0];
  document.getElementById("meter2Label").textContent = cfg.metrics[1];
  document.getElementById("meter3Label").textContent = cfg.metrics[2];
  ["metric1Bar", "metric2Bar", "metric3Bar"].forEach((id, i) => {
    const bar = document.getElementById(id);
    bar.className = "fill " + cfg.barClasses[i];
  });
  const panel = document.getElementById("dashboardPanel");
  panel.classList.toggle("campus-mode", cfg.theme === "campus");
  panel.classList.toggle("nature-mode", cfg.theme === "nature");
  panel.classList.toggle("space-mode", cfg.theme === "space");
  document.body.classList.toggle("campus-theme", cfg.theme === "campus");
  document.body.classList.toggle("nature-theme", cfg.theme === "nature");
  document.body.classList.toggle("space-theme", cfg.theme === "space");
  document
    .querySelector(".palette-panel")
    .classList.toggle("nature-mode", state.series === "nature");
  document
    .getElementById("btnBackAll")
    .classList.toggle("hidden", state.series === "all");
  state.metric1 = cfg.defaults[0];
  state.metric2 = cfg.defaults[1];
  state.metric3 = cfg.defaults[2];
  updateSeriesHighlight();
  initRoadActors();
  setupPalette();
  updateDashboard();
  if (!options.skipRender) render();
  if (!options.skipMusic) updateMusic();
}

function setSeries(series) {
  const mode = series === "campus" ? "campus" : "city";
  setMode(mode, { series, skipRender: true });
  refreshStars();
  render();
  const labels = {
    city: "城市",
    campus: "校园",
    nature: "大自然",
    other: "其他风格",
    all: "全系列",
  };
  showToast(`已切换到${labels[series] || series}系列工具箱`);
}

function updateDashboard() {
  const vals = ["metric1Val", "metric2Val", "metric3Val"];
  const bars = ["metric1Bar", "metric2Bar", "metric3Bar"];
  [state.metric1, state.metric2, state.metric3].forEach((v, i) => {
    document.getElementById(vals[i]).textContent = v.toFixed(1);
    document.getElementById(bars[i]).style.width = v + "%";
  });
  document.getElementById("statusBox").innerHTML =
    statusMessages().join("<br>");
}

// ---------- 绘制 ----------
function bgColors() {
  if (state.isNight)
    return { sky: "#050a18", ground: "#0a1530", grid: "#1a237e", gridAlpha: 1 };
  return {
    sky: "#4AB3F4",
    skyMid: "#9AD9FB",
    horizon: "#C8EEFF",
    ground: "#8BC34A",
    grid: "#ffffff",
    gridAlpha: 0.38,
  };
}

function initStars() {
  const gridW = COLS * GRID;
  const gridH = ROWS * GRID;
  const count = COLS * ROWS * 3;
  state.stars = Array.from({ length: count }, () => ({
    x: ORIGIN_X + Math.random() * gridW,
    y: ORIGIN_Y + Math.random() * gridH,
    size: 8 + Math.random() * 4,
    alpha: 0.65 + Math.random() * 0.35,
  }));
}

function drawSkyDecor() {
  if (!state.stars.length) return;
  const icon = state.isNight ? "✦" : "☀";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const s of state.stars) {
    ctx.globalAlpha = s.alpha;
    ctx.font = `${s.size}px Segoe UI Emoji, Arial`;
    ctx.fillStyle = state.isNight ? "#fff9c4" : "#FFD54F";
    ctx.fillText(icon, s.x, s.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

function refreshStars() {
  initStars();
}

const ROAD_ANIM = {
  city: {
    icons: ["🚗", "🚕", "🚌", "🚙"],
    speedBase: 0.45,
    fontSize: 20,
  },
  campus: {
    icons: ["👦", "👧", "🧒", "👧🏻", "👦🏻"],
    speedBase: 0.3,
    fontSize: 22,
  },
  nature: {
    icons: ["🦌", "🐰", "🦊", "🐻", "🐿️", "🦋", "🐦"],
    speedBase: 0.28,
    fontSize: 21,
  },
  other: {
    icons: ["🚀", "🛸", "🛰️", "✨"],
    speedBase: 0.5,
    fontSize: 22,
  },
  all: {
    icons: [
      "🚗",
      "🚕",
      "🚌",
      "🚙",
      "🦌",
      "🐰",
      "🦊",
      "🐻",
      "🐿️",
      "🦋",
      "🐦",
      "🚀",
      "🛸",
      "🛰️",
      "✨",
      "👦",
      "👧",
      "🧒",
      "👧🏻",
      "👦🏻",
    ],
    speedBase: 0.35,
    fontSize: 20,
  },
};

function roadAnimKey() {
  const key = state.series || "city";
  return ROAD_ANIM[key] ? key : "city";
}

function initRoadActors() {
  const roadY = ORIGIN_Y + ROWS * GRID + 22;
  const cfg = ROAD_ANIM[roadAnimKey()];
  state.roadActors = Array.from({ length: 10 }, (_, i) => ({
    x: ORIGIN_X + Math.random() * COLS * GRID,
    y: roadY + (Math.random() - 0.5) * 16,
    dx: Math.random() > 0.5 ? 2 : -2,
    icon: cfg.icons[i % cfg.icons.length],
    fontSize: cfg.fontSize + (Math.random() - 0.5) * 4,
  }));
}

function drawBackground() {
  const { sky, skyMid, horizon, ground, grid, gridAlpha } = bgColors();
  const gridBottom = ORIGIN_Y + ROWS * GRID;

  if (state.isNight) {
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = ground;
    ctx.fillRect(0, gridBottom, canvas.width, canvas.height - gridBottom);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, sky);
    grad.addColorStop(0.35, skyMid || sky);
    grad.addColorStop(gridBottom / canvas.height, horizon || skyMid || sky);
    grad.addColorStop(1, ground);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  ctx.strokeStyle = grid;
  ctx.globalAlpha = gridAlpha ?? 1;
  ctx.lineWidth = state.isNight ? 1 : 1.2;
  for (let i = 0; i <= COLS; i++) {
    const x = ORIGIN_X + i * GRID;
    ctx.beginPath();
    ctx.moveTo(x, ORIGIN_Y);
    ctx.lineTo(x, ORIGIN_Y + ROWS * GRID);
    ctx.stroke();
  }
  for (let j = 0; j <= ROWS; j++) {
    const y = ORIGIN_Y + j * GRID;
    ctx.beginPath();
    ctx.moveTo(ORIGIN_X, y);
    ctx.lineTo(ORIGIN_X + COLS * GRID, y);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;

  drawSkyDecor();
}

function drawBuilding(bt, gx, gy, alpha = 1) {
  const [x, y] = gridToPixel(gx, gy);
  const w = bt.width || 64;
  const h = bt.height || 64;
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.globalAlpha = alpha;

  // 外发光
  ctx.fillStyle = bt.glow;
  ctx.fillRect(x - 4, y - 4, w + 8, h + 8);

  if (bt.category === "fantasy") {
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, w * 0.7);
    grad.addColorStop(0, bt.glow);
    grad.addColorStop(1, bt.color);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = bt.color;
  }
  ctx.strokeStyle = bt.glow;
  ctx.lineWidth = 2;

  if (bt.category === "space" && bt.key === "rocket_pad") {
    ctx.beginPath();
    ctx.moveTo(cx, y + 4);
    ctx.lineTo(x + w - 6, y + h - 4);
    ctx.lineTo(x + 6, y + h - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (bt.category === "campus" || bt.category === "nature") {
    const r = 8;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (bt.category === "fantasy" && bt.key === "crystal_garden") {
    ctx.beginPath();
    ctx.moveTo(cx, y + 4);
    ctx.lineTo(x + w - 6, cy);
    ctx.lineTo(cx, y + h - 4);
    ctx.lineTo(x + 6, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
  }

  // 类别装饰
  if (bt.category === "space" && bt.key === "space_station") {
    ctx.strokeStyle = bt.glow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w * 0.45, h * 0.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (bt.category === "fantasy" && bt.key === "teleport_gate") {
    ctx.strokeStyle = "#84ffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.28, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (bt.icon) {
    ctx.font = "22px Segoe UI Emoji, Microsoft YaHei";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(bt.icon, cx, cy - 2);
  }

  ctx.fillStyle = "#ffffff";
  ctx.font = "11px Microsoft YaHei";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(bt.name, cx, y + h + 14);
  ctx.textAlign = "left";
  ctx.globalAlpha = 1;
}

function drawDropHighlight(gx, gy) {
  if (!gridInBounds(gx, gy)) return;
  const [x, y] = gridToPixel(gx, gy);
  const blocked = occupied(gx, gy);
  ctx.save();
  ctx.strokeStyle = blocked
    ? "rgba(239, 83, 80, 0.9)"
    : "rgba(102, 187, 106, 0.95)";
  ctx.fillStyle = blocked
    ? "rgba(239, 83, 80, 0.12)"
    : "rgba(102, 187, 106, 0.18)";
  ctx.lineWidth = 3;
  ctx.fillRect(x + 3, y + 3, GRID - 6, GRID - 6);
  ctx.strokeRect(x + 3, y + 3, GRID - 6, GRID - 6);
  ctx.restore();
}

function drawDragGhost(bt) {
  const d = state.drag;
  if (!bt || d.smoothPx == null || d.smoothPy == null) return;
  const w = bt.width || 64;
  const h = bt.height || 64;
  const x = d.smoothPx - w / 2;
  const y = d.smoothPy - h / 2;
  const cx = d.smoothPx;
  const cy = d.smoothPy;

  ctx.save();
  ctx.globalAlpha = 0.82;
  ctx.fillStyle = bt.glow;
  ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
  ctx.fillStyle = bt.color;
  ctx.strokeStyle = bt.glow;
  ctx.lineWidth = 2;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);
  if (bt.icon) {
    ctx.font = "22px Segoe UI Emoji, Microsoft YaHei";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(bt.icon, cx, cy - 2);
  }
  ctx.restore();
}

function drawRoadActors() {
  const left = ORIGIN_X - 24;
  const right = ORIGIN_X + COLS * GRID + 24;
  const key = roadAnimKey();
  const cfg = ROAD_ANIM[key];
  const speed = cfg.speedBase + state.metric2 / (key === "campus" ? 130 : 90);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const actor of state.roadActors) {
    if (state.simRunning) {
      actor.x += actor.dx * speed;
      if (actor.x < left) actor.x = right;
      if (actor.x > right) actor.x = left;
    }
    ctx.font = `${actor.fontSize}px Segoe UI Emoji, Microsoft YaHei`;
    if (key === "city") {
      drawCarShape(actor.x, actor.y, actor.dx > 0);
    } else {
      ctx.fillText(actor.icon, actor.x, actor.y);
    }
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

/** 城市系列：简笔画小汽车 */
function drawCarShape(x, y, facingRight) {
  ctx.save();
  ctx.translate(x, y);
  if (!facingRight) ctx.scale(-1, 1);

  ctx.fillStyle = "#ff7043";
  ctx.fillRect(-11, -5, 22, 8);
  ctx.fillStyle = "#ffcc80";
  ctx.fillRect(-4, -7, 10, 4);
  ctx.fillStyle = "#37474f";
  ctx.beginPath();
  ctx.arc(-5, 4, 3, 0, Math.PI * 2);
  ctx.arc(6, 4, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawRain() {
  if (state.weather !== "雨") return;
  ctx.strokeStyle = "#90caf9";
  ctx.lineWidth = 1;
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 12);
    ctx.stroke();
  }
}

function render() {
  tickDragSmooth();
  drawBackground();
  for (const b of state.buildings) {
    const bt = state.buildingTypes[b.key];
    if (bt) drawBuilding(bt, b.x, b.y);
  }
  const d = state.drag;
  if (d.active && d.key) {
    const bt = state.buildingTypes[d.key];
    if (bt) {
      if (d.gx != null && d.gy != null) drawDropHighlight(d.gx, d.gy);
      drawDragGhost(bt);
    }
  }
  drawRoadActors();
  drawRain();
}

// ---------- 建筑操作 ----------
function placeBuilding(key, gx, gy) {
  if (occupied(gx, gy)) return false;
  state.buildings.push({ key, x: gx, y: gy });
  return true;
}

function removeAt(gx, gy) {
  state.buildings = state.buildings.filter((b) => !(b.x === gx && b.y === gy));
}

function applyPlacements(placements) {
  state.buildings = [];
  for (const p of placements) {
    if (!occupied(p.x, p.y)) placeBuilding(p.key, p.x, p.y);
  }
  render();
}

// ---------- 拖拽 ----------
const CATEGORY_LABELS = {
  smart: "🏙 智慧城市",
  campus: "🏫 梦幻校园",
  nature: "🌿 大自然",
  space: "🚀 宇宙太空",
  fantasy: "✨ 梦幻科幻",
};

function setupPalette() {
  const palette = document.getElementById("palette");
  palette.innerHTML = "";
  const order = SERIES_PALETTE_ORDER[state.series] || SERIES_PALETTE_ORDER.city;
  const allowed = new Set(order);
  const groups = {};
  for (const bt of Object.values(state.buildingTypes)) {
    const cat = bt.category || "smart";
    if (!allowed.has(cat)) continue;
    (groups[cat] = groups[cat] || []).push(bt);
  }
  for (const cat of order) {
    let items = groups[cat];
    if (!items?.length) continue;
    const sortOrder = CATEGORY_BUILDING_ORDER[cat];
    if (sortOrder) {
      items = [...items].sort(
        (a, b) => sortOrder.indexOf(a.key) - sortOrder.indexOf(b.key),
      );
    }
    const title = document.createElement("div");
    title.className = `palette-category cat-${cat}`;
    title.textContent = CATEGORY_LABELS[cat] || cat;
    palette.appendChild(title);
    for (const bt of items) {
      const div = document.createElement("div");
      div.className = `palette-item cat-${cat}`;
      div.draggable = true;
      div.dataset.key = bt.key;
      div.innerHTML = `
        <div class="palette-swatch" style="background:${bt.color};box-shadow:0 0 16px ${bt.glow}, inset 0 0 8px rgba(255,255,255,0.15)">
          <span class="palette-icon">${bt.icon || "▣"}</span>
        </div>
        <span>${bt.name}</span>`;
      div.addEventListener("dragstart", (e) => {
        startDrag(bt.key);
        e.dataTransfer.setData("text/plain", bt.key);
        e.dataTransfer.effectAllowed = "copy";
        const img = new Image();
        img.src =
          "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
        e.dataTransfer.setDragImage(img, 0, 0);
      });
      div.addEventListener("dragend", () => {
        if (state.drag.active && !state.movingFrom) clearDrag();
      });
      palette.appendChild(div);
    }
  }
  if (!palette.children.length) {
    if (state.series === "nature" && !hasNatureBuildings()) {
      mergeNatureBuildings();
      setupPalette();
      return;
    }
    const empty = document.createElement("p");
    empty.className = "hint palette-empty";
    empty.textContent = "该系列暂无工具，请重启 run.bat 后刷新页面";
    palette.appendChild(empty);
  }
}

canvas.addEventListener("dragover", (e) => {
  e.preventDefault();
  e.dataTransfer.dropEffect = "copy";
  const { px, py } = canvasPointFromEvent(e);
  updateDragPointer(px, py);
});

canvas.addEventListener("drop", (e) => {
  e.preventDefault();
  const { px, py } = canvasPointFromEvent(e);
  updateDragPointer(px, py);
  const [gx, gy] = [state.drag.gx, state.drag.gy];
  const key = state.drag.key || e.dataTransfer.getData("text/plain");
  if (!key || gx == null) {
    clearDrag();
    return;
  }
  if (state.drag.movingFrom) {
    const [ox, oy] = state.drag.movingFrom;
    removeAt(ox, oy);
    if (!occupied(gx, gy)) placeBuilding(key, gx, gy);
    else placeBuilding(key, ox, oy);
  } else if (!occupied(gx, gy)) {
    placeBuilding(key, gx, gy);
  }
  clearDrag();
});

function finishCanvasDrag(e) {
  if (!state.drag.active || !state.drag.movingFrom) return;
  const { px, py } = canvasPointFromEvent(e);
  updateDragPointer(px, py);
  const key = state.drag.key;
  const [gx, gy] = [state.drag.gx, state.drag.gy];
  const [ox, oy] = state.drag.movingFrom;
  if (key && gx != null && !occupied(gx, gy)) placeBuilding(key, gx, gy);
  else if (key) placeBuilding(key, ox, oy);
  clearDrag();
}

canvas.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  const { px, py } = canvasPointFromEvent(e);
  const found = buildingAtPixel(px, py);
  if (!found) return;
  const { x: gx, y: gy } = found;
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add("dragging");
  canvas.classList.remove("can-drag");
  startDrag(found.key, [gx, gy], px, py);
  removeAt(gx, gy);
  e.preventDefault();
});

canvas.addEventListener("pointermove", (e) => {
  const { px, py } = canvasPointFromEvent(e);
  if (state.drag.active && state.drag.movingFrom) {
    updateDragPointer(px, py);
    return;
  }
  updateCanvasCursor(px, py);
});

canvas.addEventListener("pointerleave", () => {
  if (!state.drag.active) canvas.classList.remove("can-drag");
});

canvas.addEventListener("pointerup", (e) => {
  if (!state.drag.active || !state.drag.movingFrom) return;
  canvas.releasePointerCapture(e.pointerId);
  canvas.classList.remove("dragging");
  finishCanvasDrag(e);
});

canvas.addEventListener("pointercancel", () => {
  if (!state.drag.active || !state.drag.movingFrom) return;
  const [ox, oy] = state.drag.movingFrom;
  const key = state.drag.key;
  if (key) placeBuilding(key, ox, oy);
  canvas.classList.remove("dragging");
  clearDrag();
});

// ---------- API ----------
async function loadBuildings() {
  const res = await fetch(`/api/buildings?t=${Date.now()}`);
  const list = await res.json();
  state.buildingTypes = {};
  for (const bt of list) state.buildingTypes[bt.key] = bt;
  const merged = mergeNatureBuildings();
  if (merged > 0) {
    console.warn("已从本地补全大自然系列建筑，建议重启服务以同步后端");
  }
  setupPalette();
}

async function loadPresets() {
  const container = document.getElementById("presetBtns");

  const series = [
    {
      key: "campus",
      label: "🏫 校园系列",
      className: "series-campus",
      items: [
        { name: "梦幻校园", btnClass: "preset-dream-campus", mode: "campus" },
        { name: "未来校园", btnClass: "preset-future-campus", mode: "campus" },
      ],
    },
    {
      key: "city",
      label: "🏙 城市系列",
      className: "series-city",
      items: [
        { name: "绿色城市", btnClass: "preset-green", mode: "city" },
        { name: "科技城市", btnClass: "preset-tech", mode: "city" },
      ],
    },
    {
      key: "nature",
      label: "🌿 大自然系列",
      className: "series-nature",
      items: [
        { name: "生态森林", btnClass: "preset-nature-forest", mode: "city" },
        { name: "山海田园", btnClass: "preset-nature-mountain", mode: "city" },
      ],
    },
    {
      key: "other",
      label: "✨ 其他风格",
      className: "series-other",
      items: [
        { name: "宇宙太空", btnClass: "preset-space", mode: "city" },
        { name: "梦幻科幻", btnClass: "preset-fantasy", mode: "city" },
      ],
    },
  ];

  series.forEach((group) => {
    const wrap = document.createElement("div");
    wrap.className = `preset-series ${group.className}`;
    wrap.dataset.series = group.key;
    const label = document.createElement("span");
    label.className = "series-label";
    label.textContent = group.label;
    label.title = "点击切换该系列建筑工具";
    label.addEventListener("click", (e) => {
      e.stopPropagation();
      setSeries(group.key);
    });
    wrap.addEventListener("click", (e) => {
      if (e.target.closest(".btn.preset")) return;
      setSeries(group.key);
    });
    wrap.appendChild(label);
    group.items.forEach((item) => {
      const btn = document.createElement("button");
      btn.className = `btn preset ${item.btnClass}`;
      btn.textContent = item.name;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        generateCity(`请生成${item.name}`, item.mode, group.key, item.name);
      });
      wrap.appendChild(btn);
    });
    container.appendChild(wrap);
  });
  updateSeriesHighlight();
}

async function generateCity(text, forceMode, forceSeries, forceStyle) {
  document.getElementById("aiInput").value = text;
  const btn = document.getElementById("btnGenerate");
  const useLlm = forceSeries === undefined && !forceStyle;
  const prevLabel = btn.textContent;
  btn.disabled = true;
  btn.textContent = useLlm ? "AI分析中…" : "生成中…";
  try {
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        fullPool: forceSeries === undefined,
        style: forceStyle || "",
        useLlm,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "生成失败");
      return;
    }
    const mode = forceMode || data.mode || "city";
    const series =
      forceSeries !== undefined
        ? forceSeries
        : forceMode === undefined
          ? "all"
          : mode === "campus"
            ? "campus"
            : state.series;
    setMode(mode, { series, skipRender: true });
    refreshStars();
    applyPlacements(data.placements);
    const via = data.source === "llm" ? "大模型已分析描述并" : "智能规则已";
    showToast(
      `${via}生成【${data.style}】场景，共 ${data.placements.length} 个建筑！`,
    );
  } catch {
    showToast("网络错误，请稍后重试");
  } finally {
    btn.disabled = false;
    btn.textContent = prevLabel;
  }
}

// ---------- 控制 ----------
document.getElementById("btnGenerate").addEventListener("click", () => {
  const text = document.getElementById("aiInput").value.trim();
  if (!text) {
    showToast("请先描述你想要的未来场景");
    return;
  }
  generateCity(text);
});

document.getElementById("btnBackAll").addEventListener("click", () => {
  setMode("city", { series: "all", skipRender: true });
  state.buildings = [];
  refreshStars();
  render();
  showToast("已切换回全系列模式");
});

function updateSimButton() {
  const btn = document.getElementById("btnSim");
  if (state.simRunning) {
    btn.textContent = "⏸ 暂停模拟";
    btn.classList.remove("paused");
  } else {
    btn.textContent = "▶ 继续模拟";
    btn.classList.add("paused");
  }
}

document.getElementById("btnSim").addEventListener("click", () => {
  state.simRunning = !state.simRunning;
  updateSimButton();
  updateDashboard();
  syncMusicPlayback();
  showToast(state.simRunning ? "模拟已继续" : "模拟已暂停");
});

document.getElementById("btnDayNight").addEventListener("click", () => {
  state.isNight = !state.isNight;
  refreshStars();
  render();
  showToast(state.isNight ? "🌙 已切换为夜间" : "☀ 已切换为日间");
});

document.getElementById("btnWeather").addEventListener("click", () => {
  state.weather = state.weather === "晴" ? "雨" : "晴";
  updateMusic();
  render();
  showToast(
    state.weather === "雨" ? "🌧 雨天 · 雷雨背景音" : "☀ 晴天 · 系列背景音",
  );
});

document.getElementById("btnClear").addEventListener("click", () => {
  if (state.buildings.length && !confirm("确定清空所有建筑吗？")) return;
  state.buildings = [];
  render();
});

// ---------- 主循环 ----------
let lastTick = 0;

function loop(ts) {
  if (state.simRunning && state.buildings.length && ts - lastTick > 500) {
    tick();
    updateDashboard();
    lastTick = ts;
  }
  render();
  requestAnimationFrame(loop);
}

async function init() {
  initMusic();
  initStars();
  initRoadActors();
  setupPaletteSeriesNav();
  await loadBuildings();
  await loadPresets();
  updateSimButton();
  setMode("city", { series: "all", skipMusic: true });
  requestAnimationFrame(loop);
}

init();
