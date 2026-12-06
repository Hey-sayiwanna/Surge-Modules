// EconomistPure.v22.js — 经济学人 (The Economist) v24 (Hey-sayiwanna)
// v24：ADBlockSetting 话题页仍报 ITO-INT（App 反复重拉 FindTagTopic，说明手写的话题页它不认）。改为照抄真实话题页：
//      点开时先用同一请求（只把话题 id 换成一个真实话题）向官方拉一份真实话题页和文章列表，只改标题、id 和卡片内容；
//      拉不到就用最近一次看过的真实话题页缓存；首页「Games」里的真实游戏卡片也缓存下来照抄成「打开设置」卡片
// v23：话题页报错（ITO-INT）修复：App 打开话题页时还会请求 FindTagArticles（话题文章列表），服务器对假 id 回 findTag:null，
//      现在这个请求也在本地应答（列表里一篇 ADBlockSetting），话题页简介补上 annotations 字段
// v22：菜单只画 TOPIC 类型的条目（官方 ARTICLE 类型的「Trump approval tracker」「Big Mac index」在菜单里也不显示），
//      ADBlockSetting 改成 TOPIC，点开是本地生成的话题页，里面一张「ADBlockSetting」卡片，点卡片打开设置面板；
//      iPad 旧远程配置：Firebase 实时通道按 App 上报的配置版本判断，每台设备至少推一次，让 App 立刻重拉配置（content_cache_max_age=300）
// v21：ADBlockSetting 入口挪到菜单「Current topics」组的第一项（v20 单独放第一组没显示，官方第一组「Weekly edition」也从来不显示）；
//      设置面板默认英文，右上角「中 / EN」切换（记在本机）；配置签名改为 v19，保存后会让 Firebase 重新拉配置
// v20：菜单入口 ADBlockSetting 真正显示出来——v19 注入的条目是 type=UNKNOWN、id 为空，App 存菜单时把这种条目连同整组丢掉（官方的「Weekly edition」「Our A-to-Zs」也一样不显示）。
//      现在照官方能显示、点开直接进内置网页的「Trump approval tracker」「Big Mac index」的格式：type=ARTICLE + 固定 UUID + /interactive/ 链接，
//      作为菜单最上面单独一组「ADBlockSetting」；点开就是中文面板（底栏、Today 首页顶栏标签、Weekly 分栏，可勾选可排序）
// v19 及更早说明见下一行
// EconomistPure.v17.js — 经济学人 (The Economist) v19：修复 iPad (4.106.0) 首页下拉刷新卡白屏问题；左上角菜单顶部内置纯英文 ADBlockSetting 入口，点击打开全中文可视化配置面板（自由定制与排序底栏、Today 首页上方标签、Weekly 周刊上方分栏，保存后写入 Surge 本地存储并优先于模块参数） (Hey-sayiwanna)
(() => {
  const url = (typeof $request !== "undefined" && $request && $request.url) || "";
  const isRequestPhase = typeof $response === "undefined";

  const ALL_BOTTOM_ITEMS = [
    { id: "today", zh: "今日首页", en: "Today", desc: "主屏精选流（固定首栏）", locked: true },
    { id: "weekly", zh: "每周周刊", en: "Weekly", desc: "当期与往期杂志全刊" },
    { id: "games", zh: "益智游戏", en: "Games", desc: "填字与新闻问答小游戏" },
    { id: "for_you", zh: "为你推荐", en: "For you", desc: "关注话题与个性化推荐流" },
    { id: "podcasts", zh: "播客专栏", en: "Podcasts", desc: "The Intelligence 等音频节目" },
    { id: "video", zh: "视频专区", en: "Video", desc: "深度报道长视频列表" },
    { id: "shorts", zh: "短视频流", en: "Shorts", desc: "竖屏短视频快讯" },
    { id: "shows", zh: "特辑节目", en: "Shows", desc: "Insider 视频专栏剧集" }
  ];
  const ALL_BOTTOM_SET = new Set(ALL_BOTTOM_ITEMS.map((x) => x.id));
  const VALID_EXTRA_TABS = new Set(["games", "video", "shorts", "podcasts", "shows"]);
  const TAB_ALIASES = { game: "games", short: "shorts", podcast: "podcasts", show: "shows", videos: "video", foryou: "for_you" };
  const PLAY_TIER_DEFAULT_REGIONS = ["CAN", "NOR", "DNK", "SWE", "DEU", "AUS", "NZL"];

  const HOME_TOP_ITEMS = [
    { id: "world ahead", zh: "世界前瞻", en: "World Ahead", extra: false },
    { id: "opinion", zh: "观点评论", en: "Opinion", extra: false },
    { id: "us", zh: "美国", en: "US", extra: false },
    { id: "finance & economics", zh: "财经金融", en: "Finance & economics", extra: false },
    { id: "business", zh: "商业", en: "Business", extra: false },
    { id: "international", zh: "国际", en: "International", extra: false },
    { id: "china", zh: "中国", en: "China", extra: false },
    { id: "asia", zh: "亚洲", en: "Asia", extra: false },
    { id: "europe", zh: "欧洲", en: "Europe", extra: false },
    { id: "middle east & africa", zh: "中东与非洲", en: "Middle East & Africa", extra: false },
    { id: "americas", zh: "美洲", en: "Americas", extra: false },
    { id: "britain", zh: "英国", en: "Britain", extra: false },
    { id: "science & tech", zh: "科技科学", en: "Science & tech", extra: false },
    { id: "culture", zh: "文化", en: "Culture", extra: false },
    { id: "games", zh: "益智游戏", en: "Games", extra: false },
    { id: "1843", zh: "1843 杂志", en: "1843", extra: true },
    { id: "artificial intelligence", zh: "人工智能", en: "Artificial intelligence", extra: true },
    { id: "the world economy", zh: "世界经济", en: "The world economy", extra: true },
    { id: "geopolitics", zh: "地缘政治", en: "Geopolitics", extra: true },
    { id: "climate change", zh: "气候变化", en: "Climate change", extra: true },
    { id: "briefing", zh: "深度专刊", en: "Briefing", extra: true },
    { id: "leaders", zh: "社论精粹", en: "Leaders", extra: true },
    { id: "graphic detail", zh: "数据图解", en: "Graphic detail", extra: true }
  ];
  const DEFAULT_HOME_TOP_IDS = HOME_TOP_ITEMS.filter((x) => !x.extra).map((x) => x.id);

  const WEEKLY_TOP_ITEMS = [
    { id: "the world this week", zh: "本周世界速览", en: "The world this week" },
    { id: "leaders", zh: "社论精粹", en: "Leaders" },
    { id: "letters", zh: "读者来信", en: "Letters" },
    { id: "by invitation", zh: "特邀评论", en: "By Invitation" },
    { id: "briefing", zh: "深度专刊", en: "Briefing" },
    { id: "united states", zh: "美国", en: "United States" },
    { id: "the americas", zh: "美洲", en: "The Americas" },
    { id: "asia", zh: "亚洲", en: "Asia" },
    { id: "china", zh: "中国", en: "China" },
    { id: "middle east & africa", zh: "中东与非洲", en: "Middle East & Africa" },
    { id: "europe", zh: "欧洲", en: "Europe" },
    { id: "britain", zh: "英国", en: "Britain" },
    { id: "international", zh: "国际", en: "International" },
    { id: "business", zh: "商业", en: "Business" },
    { id: "finance & economics", zh: "财经金融", en: "Finance & economics" },
    { id: "science & technology", zh: "科技科学", en: "Science & technology" },
    { id: "culture", zh: "文化", en: "Culture" },
    { id: "special report", zh: "特别报告（不定期）", en: "Special report" },
    { id: "technology quarterly", zh: "科技季刊（不定期）", en: "Technology Quarterly" },
    { id: "economic & financial indicators", zh: "经济金融指标", en: "Economic & financial indicators" },
    { id: "obituary", zh: "人物讣闻", en: "Obituary" }
  ];
  const DEFAULT_WEEKLY_IDS = WEEKLY_TOP_ITEMS.map((x) => x.id);
  const KNOWN_WEEKLY_SET = new Set(DEFAULT_WEEKLY_IDS);

  // 顶部横向栏目中英文与简写映射表（统一映射至标准键名）
  const TOP_TAB_ALIASES = {
    "world ahead": "world ahead",
    "the world ahead": "world ahead",
    "the world ahead 2027": "world ahead",
    "world": "world ahead",
    "前瞻": "world ahead",
    "世界前瞻": "world ahead",
    "opinion": "opinion",
    "观点": "opinion",
    "评论": "opinion",
    "leaders": "leaders",
    "社论": "leaders",
    "社论精粹": "leaders",
    "briefing": "briefing",
    "专刊": "briefing",
    "深度专刊": "briefing",
    "graphic detail": "graphic detail",
    "数据图解": "graphic detail",
    "图解": "graphic detail",
    "us": "us",
    "u.s.": "us",
    "usa": "us",
    "united states": "us",
    "america": "us",
    "美国": "us",
    "finance": "finance & economics",
    "economics": "finance & economics",
    "finance & economics": "finance & economics",
    "finance and economics": "finance & economics",
    "财经": "finance & economics",
    "金融": "finance & economics",
    "经济": "finance & economics",
    "财经金融": "finance & economics",
    "business": "business",
    "商业": "business",
    "international": "international",
    "国际": "international",
    "china": "china",
    "中国": "china",
    "asia": "asia",
    "亚洲": "asia",
    "europe": "europe",
    "欧洲": "europe",
    "americas": "americas",
    "the americas": "americas",
    "美洲": "americas",
    "britain": "britain",
    "uk": "britain",
    "英国": "britain",
    "science": "science & tech",
    "tech": "science & tech",
    "technology": "science & tech",
    "science & tech": "science & tech",
    "science & technology": "science & tech",
    "science and technology": "science & tech",
    "科技": "science & tech",
    "科学": "science & tech",
    "科技科学": "science & tech",
    "culture": "culture",
    "文化": "culture",
    "games": "games",
    "game": "games",
    "游戏": "games",
    "益智游戏": "games",
    "1843": "1843",
    "ai": "artificial intelligence",
    "artificial intelligence": "artificial intelligence",
    "人工智能": "artificial intelligence",
    "world economy": "the world economy",
    "the world economy": "the world economy",
    "世界经济": "the world economy",
    "geopolitics": "geopolitics",
    "地缘政治": "geopolitics",
    "climate": "climate change",
    "climate change": "climate change",
    "气候": "climate change",
    "气候变化": "climate change",
    "ukraine": "war in ukraine",
    "war in ukraine": "war in ukraine",
    "乌克兰": "war in ukraine",
    "middle east": "middle east",
    "中东": "middle east",
    "africa": "africa",
    "非洲": "africa",
    "middle east & africa": "middle east & africa",
    "middle east and africa": "middle east & africa",
    "mea": "middle east & africa",
    "中东与非洲": "middle east & africa",
    "中东和非洲": "middle east & africa",
    "war in the middle east": "war in the middle east",
    "中东战争": "war in the middle east"
  };

  const args = {
    third_tab: "games",
    keep_home_video: 0,
    custom_top_tabs: "all",
    hide_insider: 0,
    keep_home_foryou: 1,
    unlock_entitlements: 1,
    fast_video_start: 1,
    hide_top_subtabs: 0,
    keep_tab_weekly: 1,
    keep_tab_podcasts: 0,
    keep_tab_foryou: 1,
    clean_home_promos: 1,
    hide_games: 0
  };

  const ARG_MAP = {
    "底栏第3栏": "third_tab", third_tab: "third_tab",
    "保留首页视频栏": "keep_home_video", "保留底栏Video": "keep_home_video", keep_home_video: "keep_home_video", keep_tab_video: "keep_home_video",
    "自选顶部栏目": "custom_top_tabs", custom_top_tabs: "custom_top_tabs",
    "隐藏右上角Insider": "hide_insider", hide_insider: "hide_insider",
    "保留首页话题推荐": "keep_home_foryou", keep_home_foryou: "keep_home_foryou",
    "解锁全文与音频": "unlock_entitlements", "去除测试与广告弹窗": "unlock_entitlements", unlock_entitlements: "unlock_entitlements",
    "加速视频起播": "fast_video_start", fast_video_start: "fast_video_start",
    "隐藏顶部话题栏": "hide_top_subtabs", hide_top_subtabs: "hide_top_subtabs",
    "保留底栏Weekly": "keep_tab_weekly", keep_tab_weekly: "keep_tab_weekly",
    "保留底栏Podcasts": "keep_tab_podcasts", keep_tab_podcasts: "keep_tab_podcasts",
    "保留底栏ForYou": "keep_tab_foryou", keep_tab_foryou: "keep_tab_foryou",
    "精简首页推广栏": "clean_home_promos", clean_home_promos: "clean_home_promos",
    "隐藏首页游戏栏": "hide_games", hide_games: "hide_games"
  };

  if (typeof $argument === "string" && $argument.length > 0) {
    for (const pair of $argument.split("&")) {
      const eq = pair.indexOf("=");
      if (eq <= 0) continue;
      let k = pair.slice(0, eq).trim();
      let v = pair.slice(eq + 1).trim();
      try { k = decodeURIComponent(k); } catch (_) {}
      try { v = decodeURIComponent(v); } catch (_) {}
      const mapped = ARG_MAP[k];
      if (mapped && v !== "" && !v.startsWith("{{{")) {
        if (mapped === "third_tab") {
          args.third_tab = v.toLowerCase();
        } else if (mapped === "custom_top_tabs") {
          args.custom_top_tabs = v.trim();
        } else {
          const n = Number(v);
          args[mapped] = Number.isNaN(n) ? args[mapped] : n;
        }
      }
    }
  }

  const psRead = (key) => {
    try {
      if (typeof $persistentStore !== "undefined" && $persistentStore && typeof $persistentStore.read === "function") {
        return $persistentStore.read(key) || "";
      }
    } catch (_) {}
    return "";
  };
  const psWrite = (val, key) => {
    try {
      if (typeof $persistentStore !== "undefined" && $persistentStore && typeof $persistentStore.write === "function") {
        $persistentStore.write(String(val), key);
      }
    } catch (_) {}
  };

  const normWeeklySectionName = (name) => {
    let s = String(name || "")
      .trim()
      .toLowerCase()
      .replace(/&amp;/g, "&")
      .replace(/\s+and\s+/g, " & ")
      .replace(/\s+/g, " ");
    if (s === "special reports") s = "special report";
    if (s === "letters to the editor") s = "letters";
    return s;
  };

  const buildArgNavbarTabs = () => {
    const tabs = ["today"];
    if (args.keep_tab_weekly) tabs.push("weekly");
    if (args.keep_tab_podcasts && !tabs.includes("podcasts")) tabs.push("podcasts");
    if (args.third_tab && args.third_tab !== "0" && args.third_tab !== "none") {
      const parts = args.third_tab.split(/[+,\s/]+/).map((s) => s.trim()).filter(Boolean);
      for (const p of parts) {
        const norm = TAB_ALIASES[p] || p;
        if (VALID_EXTRA_TABS.has(norm) && !tabs.includes(norm)) {
          tabs.push(norm);
        }
      }
    }
    if (args.keep_tab_foryou && !tabs.includes("for_you")) tabs.push("for_you");
    for (const pad of ["weekly", "games", "for_you", "podcasts", "video"]) {
      if (tabs.length >= 4) break;
      if (!tabs.includes(pad)) tabs.push(pad);
    }
    return tabs.slice(0, 5);
  };

  const buildDefaultUiConfigFromArgs = () => {
    const bottomTabs = buildArgNavbarTabs();
    const rawCustom = String(args.custom_top_tabs || "").trim();
    const rawLow = rawCustom.toLowerCase();
    let homeMode = "all";
    let homeTabs = DEFAULT_HOME_TOP_IDS.slice();
    if (args.hide_top_subtabs || rawLow === "0" || rawLow === "none") {
      homeMode = "hidden";
    } else if (rawCustom.length > 0 && rawLow !== "all" && rawCustom !== "*") {
      homeMode = "custom";
      const parsed = [];
      for (const tok of rawCustom.split(/[,，/|;；]+/).map((s) => s.trim().toLowerCase()).filter(Boolean)) {
        if (tok === "today" || tok === "weekend" || tok === "首页" || tok === "主页") continue;
        const mapped = TOP_TAB_ALIASES[tok] || tok;
        if (!parsed.includes(mapped)) parsed.push(mapped);
      }
      if (parsed.length > 0) homeTabs = parsed;
    }
    return {
      bottomTabs,
      homeMode,
      homeTabs,
      weeklyMode: "all",
      weeklyTabs: DEFAULT_WEEKLY_IDS.slice(),
      keepUnknownWeekly: true
    };
  };

  const sanitizeUiConfig = (raw) => {
    const base = buildDefaultUiConfigFromArgs();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;

    let bottomTabs = ["today"];
    if (Array.isArray(raw.bottomTabs)) {
      for (const item of raw.bottomTabs) {
        const norm = TAB_ALIASES[String(item || "").trim().toLowerCase()] || String(item || "").trim().toLowerCase();
        if (ALL_BOTTOM_SET.has(norm) && !bottomTabs.includes(norm)) {
          bottomTabs.push(norm);
        }
      }
    } else {
      bottomTabs = base.bottomTabs.slice();
    }
    for (const pad of ["weekly", "games", "for_you", "podcasts", "video"]) {
      if (bottomTabs.length >= 4) break;
      if (!bottomTabs.includes(pad)) bottomTabs.push(pad);
    }
    if (bottomTabs.length > 5) bottomTabs = bottomTabs.slice(0, 5);

    const homeMode = raw.homeMode === "hidden" || raw.homeMode === "custom" || raw.homeMode === "all" ? raw.homeMode : base.homeMode;
    let homeTabs = [];
    if (Array.isArray(raw.homeTabs)) {
      for (const item of raw.homeTabs) {
        const tok = String(item || "").trim().toLowerCase();
        if (!tok || tok === "today" || tok === "weekend" || tok === "首页" || tok === "主页") continue;
        const mapped = TOP_TAB_ALIASES[tok] || tok;
        if (!homeTabs.includes(mapped)) homeTabs.push(mapped);
      }
    } else {
      homeTabs = base.homeTabs.slice();
    }
    if (homeMode === "custom" && homeTabs.length === 0) {
      homeTabs = DEFAULT_HOME_TOP_IDS.slice();
    }

    const weeklyMode = raw.weeklyMode === "custom" || raw.weeklyMode === "all" ? raw.weeklyMode : "all";
    let weeklyTabs = [];
    if (Array.isArray(raw.weeklyTabs)) {
      for (const item of raw.weeklyTabs) {
        const norm = normWeeklySectionName(item);
        if (KNOWN_WEEKLY_SET.has(norm) && !weeklyTabs.includes(norm)) {
          weeklyTabs.push(norm);
        }
      }
    } else {
      weeklyTabs = DEFAULT_WEEKLY_IDS.slice();
    }
    if (weeklyMode === "custom" && weeklyTabs.length === 0) {
      weeklyTabs = ["the world this week"];
    }

    const keepUnknownWeekly = raw.keepUnknownWeekly !== false;

    return {
      bottomTabs,
      homeMode,
      homeTabs,
      weeklyMode,
      weeklyTabs,
      keepUnknownWeekly
    };
  };

  const UI_CFG_KEY = "EconomistPure_UIConfig_v1";
  // 菜单入口用的固定文章 id（UUID 格式，App 只校验非空和格式，点开 /interactive/ 链接不会拿它查文章）
  const ADBLOCK_ENTRY_ID = "e5a1b10c-5e77-4a1d-9b0c-0ad6b10c5e77";
  const ADBLOCK_PANEL_URL = "https://www.economist.com/interactive/adblock-setting";
  let savedUiCfg = null;
  const rawUiStoreStr = psRead(UI_CFG_KEY);
  if (rawUiStoreStr) {
    try {
      const parsedUi = JSON.parse(rawUiStoreStr);
      if (parsedUi && typeof parsedUi === "object" && !Array.isArray(parsedUi)) {
        savedUiCfg = sanitizeUiConfig(parsedUi);
      }
    } catch (_) {
      savedUiCfg = null;
    }
  }
  const activeUiCfg = savedUiCfg || buildDefaultUiConfigFromArgs();

  const isTopTabsHidden = activeUiCfg.homeMode === "hidden";
  const buildNavbarTabs = () => activeUiCfg.bottomTabs.slice();

  const SIG_KEY = "EconomistPure_RC_Sig";
  const VER_KEY = "EconomistPure_RC_Ver";
  const TARGET_VER_KEY = "EconomistPure_RC_TargetVer";
  const BASE_VER = 1000050;
  const currentSig =
    "v19|" +
    [
      activeUiCfg.bottomTabs.join("+"),
      activeUiCfg.homeMode,
      activeUiCfg.homeTabs.join("+"),
      activeUiCfg.weeklyMode,
      activeUiCfg.weeklyTabs.join("+"),
      activeUiCfg.keepUnknownWeekly ? 1 : 0,
      args.keep_home_video,
      args.hide_insider,
      args.keep_home_foryou,
      args.unlock_entitlements,
      args.fast_video_start,
      args.keep_tab_podcasts,
      args.keep_tab_foryou,
      args.clean_home_promos,
      args.hide_games
    ].join(",");

  // ==================== A0-0. 真实话题页模板：缓存与照抄 ====================
  const REAL_TOPIC_KEY = "EconomistPure_RealTopicId";
  const TPL_KEYS = { topic: "EconomistPure_TopicTpl_v1", articles: "EconomistPure_TopicArtTpl_v1", game: "EconomistPure_GameTpl_v1" };
  const AB_RUBRIC = "Choose the bottom bar, Today tabs and Weekly sections";
  const AB_INTRO = "Tap the card below to open ADBlockSetting.";
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const isArticleItem = (it) => !!it && it.__typename === "CollectionArticleItem" && it.article && typeof it.article === "object";
  function topicTplOk(op, j) {
    const ft = j && j.data && j.data.findTag;
    if (!ft || typeof ft !== "object") return false;
    if (op === "topic") return !!(ft.richTopic && Array.isArray(ft.richTopic.components) && ft.richTopic.components.some((c) => c && Array.isArray(c.items) && c.items.some(isArticleItem)));
    return !!(ft.articles && Array.isArray(ft.articles.edges) && ft.articles.edges.some((e) => e && e.node && typeof e.node === "object"));
  }
  // 只留够照抄的最小一份：话题页留一个带文章卡片的分组、一张卡片；文章列表留一条
  function trimTopicTpl(op, j) {
    const t = clone(j);
    const ft = t.data.findTag;
    if (op === "topic") {
      const comp = ft.richTopic.components.find((c) => c && Array.isArray(c.items) && c.items.some(isArticleItem));
      const c2 = clone(comp);
      c2.items = [comp.items.find(isArticleItem)];
      ft.richTopic.components = [c2];
    } else {
      ft.articles.edges = [ft.articles.edges.find((e) => e && e.node)];
    }
    return t;
  }
  function saveTopicTpl(op, j) {
    try { if (topicTplOk(op, j)) psWrite(JSON.stringify(trimTopicTpl(op, j)), TPL_KEYS[op]); } catch (_) {}
  }
  function readTopicTpl(op) {
    try { const raw = psRead(TPL_KEYS[op]); if (!raw) return null; const j = JSON.parse(raw); return topicTplOk(op, j) ? j : null; } catch (_) { return null; }
  }
  function mutateAdArticle(a) {
    a.id = "e5a1b10c-5e77-4a1d-9b0c-0ad6b10c5e79";
    if ("tegId" in a) a.tegId = "e5a1b10c5e774a1d9b0c0ad6b10c5e79";
    a.url = "/interactive/adblock-setting";
    if ("headline" in a) a.headline = "ADBlockSetting";
    if ("rubric" in a) a.rubric = AB_RUBRIC;
    if ("flyTitle" in a) a.flyTitle = "Settings";
    if ("printHeadline" in a) a.printHeadline = null;
    if ("byline" in a) a.byline = null;
    if (a.contentIdentity && typeof a.contentIdentity === "object") a.contentIdentity.forceAppWebView = true;
    if ("narration" in a) a.narration = null;
    if ("podcast" in a) a.podcast = null;
    return a;
  }
  function mutateOverrides(ov) {
    if (!ov || typeof ov !== "object") return ov;
    if ("headline" in ov) ov.headline = "ADBlockSetting";
    if ("rubric" in ov) ov.rubric = AB_RUBRIC;
    if ("flyTitle" in ov) ov.flyTitle = "Settings";
    return ov;
  }
  function buildFromTopicTpl(op, tpl) {
    try {
      const j = clone(tpl);
      const ft = j.data.findTag;
      ft.id = ADBLOCK_ENTRY_ID;
      if ("slug" in ft) ft.slug = "adblock-setting";
      if ("name" in ft) ft.name = "ADBlockSetting";
      if ("description" in ft) ft.description = AB_RUBRIC;
      if ("url" in ft) ft.url = "/topics/adblock-setting";
      if (op === "articles") {
        const e0 = clone(ft.articles.edges.find((e) => e && e.node));
        mutateAdArticle(e0.node);
        if ("cursor" in e0) e0.cursor = typeof e0.cursor === "string" ? "1" : e0.cursor;
        ft.articles.edges = [e0];
        const pi = ft.articles.pageInfo;
        if (pi && typeof pi === "object") { if ("hasNextPage" in pi) pi.hasNextPage = false; if ("hasPreviousPage" in pi) pi.hasPreviousPage = false; }
        return j;
      }
      const rt = ft.richTopic;
      rt.id = ADBLOCK_ENTRY_ID;
      if (rt.seo && typeof rt.seo === "object") { if ("title" in rt.seo) rt.seo.title = "ADBlockSetting"; if ("description" in rt.seo) rt.seo.description = AB_RUBRIC; }
      if (rt.introduction && typeof rt.introduction === "object") {
        const intro = rt.introduction;
        if ("text" in intro) intro.text = AB_INTRO;
        if (Array.isArray(intro.textJson)) intro.textJson = [{ type: "text", value: AB_INTRO }];
        else if (typeof intro.textJson === "string") intro.textJson = JSON.stringify([{ type: "text", value: AB_INTRO }]);
        if (Array.isArray(intro.annotations)) intro.annotations = [];
      }
      if ("teaserPrefix" in rt && typeof rt.teaserPrefix === "string") rt.teaserPrefix = "";
      const comp = rt.components.find((c) => c && Array.isArray(c.items) && c.items.some(isArticleItem));
      const c2 = clone(comp);
      c2.id = "e5a1b10c-5e77-4a1d-9b0c-0ad6b10c5e7b";
      if ("headline" in c2) c2.headline = "ADBlockSetting";
      if (c2.cta && typeof c2.cta === "object") { if (typeof c2.cta.link === "string") c2.cta.link = ""; if (typeof c2.cta.text === "string") c2.cta.text = ""; }
      const items = [];
      // 卡片一：照抄首页 Games 里的真实游戏卡片，点开用内置网页打开 embedUrl = 设置面板
      try {
        const gRaw = psRead(TPL_KEYS.game);
        const g = gRaw ? JSON.parse(gRaw) : null;
        if (g && g.__typename === "CollectionGameItem" && g.game && typeof g.game === "object") {
          const gi = clone(g);
          const gm = gi.game;
          if ("embedUrl" in gm) gm.embedUrl = ADBLOCK_PANEL_URL;
          if ("embedLevelUrl" in gm) gm.embedLevelUrl = ADBLOCK_PANEL_URL;
          if ("headline" in gm) gm.headline = "ADBlockSetting";
          if ("rubric" in gm) gm.rubric = AB_RUBRIC;
          if ("flyTitle" in gm) gm.flyTitle = "Settings";
          if ("id" in gm) gm.id = "e5a1b10c-5e77-4a1d-9b0c-0ad6b10c5e78";
          if ("url" in gm) gm.url = "/interactive/adblock-setting";
          mutateOverrides(gi.overrides);
          items.push(gi);
        }
      } catch (_) {}
      // 卡片二：照抄这份话题页里的真实文章卡片
      const ai = clone(comp.items.find(isArticleItem));
      mutateAdArticle(ai.article);
      mutateOverrides(ai.overrides);
      items.push(ai);
      c2.items = items;
      rt.components = [c2];
      return j;
    } catch (_) {
      return null;
    }
  }
  function handmadeTopicArticles() {
    return {
      data: {
        findTag: {
          __typename: "Tag",
          id: ADBLOCK_ENTRY_ID,
          slug: "adblock-setting",
          name: "ADBlockSetting",
          description: AB_RUBRIC,
          articles: {
            __typename: "ArticleConnection",
            edges: [{ __typename: "ArticleEdge", cursor: "1", node: buildAdBlockTopicPage(true) }],
            pageInfo: { __typename: "PageInfo", hasNextPage: false, hasPreviousPage: false, endCursor: "1" }
          }
        }
      }
    };
  }

  // ==================== A0-1. 菜单入口点开后的话题页（FindTagTopic 本地应答） ====================
  function buildAdBlockTopicPage(onlyArticle) {
    const now = new Date().toISOString();
    const img = {
      __typename: "ImageComponent",
      altText: "ADBlockSetting",
      height: 1080,
      imageType: "ILLUSTRATION",
      source: null,
      url: "https://www.economist.com/content-assets/images/20260624_drp081.png",
      width: 1080
    };
    const rubric = "Choose the bottom bar, Today tabs and Weekly sections";
    // 卡片一：游戏卡片格式（话题页点游戏卡片直接用内置网页打开 embedUrl）
    const gameItem = {
      __typename: "CollectionGameItem",
      type: "GAME_ITEM",
      game: {
        __typename: "PlayGame",
        dateFirstPublished: now,
        gameType: "INBOXES",
        embedUrl: ADBLOCK_PANEL_URL,
        embedLevelUrl: ADBLOCK_PANEL_URL,
        flyTitle: "Settings",
        headline: "ADBlockSetting",
        id: "e5a1b10c-5e77-4a1d-9b0c-0ad6b10c5e78",
        provider: "PUZZLR",
        rubric,
        sourceId: "0",
        teaserImage: img,
        url: "/interactive/adblock-setting"
      },
      overrides: { __typename: "Overrides", flyTitle: "Settings", headline: "ADBlockSetting", rubric, teaserImage: img }
    };
    // 卡片二（备用）：/interactive/ 文章卡片格式，App 用内置网页打开
    const articleItem = {
      __typename: "CollectionArticleItem",
      type: "ARTICLE_ITEM",
      article: adBlockArticleTeaser()
    };
    if (onlyArticle) return articleItem.article;
    function adBlockArticleTeaser() { return {
        __typename: "Article",
        id: "e5a1b10c-5e77-4a1d-9b0c-0ad6b10c5e79",
        tegId: "e5a1b10c5e774a1d9b0c0ad6b10c5e79",
        url: "/interactive/adblock-setting",
        rubric,
        headline: "ADBlockSetting",
        flyTitle: "Settings",
        brand: "ECONOMIST",
        byline: null,
        dateFirstPublished: now,
        dateline: null,
        dateModified: now,
        datePublished: now,
        dateRevised: null,
        estimatedReadTime: 1,
        wordCount: 1,
        printHeadline: null,
        contentIdentity: { __typename: "ContentIdentity", articleType: "OTHER", forceAppWebView: true, leadMediaType: "NONE" },
        section: { __typename: "Section", tegId: "e5a1b10c5e774a1d9b0c0ad6b10c5e7a", name: "Settings" },
        teaserImage: null,
        leadComponent: Object.assign({ type: "IMAGE" }, img),
        narration: null,
        podcast: null
      };
    }
    return {
      data: {
        findTag: {
          __typename: "Tag",
          id: ADBLOCK_ENTRY_ID,
          slug: "adblock-setting",
          name: "ADBlockSetting",
          description: rubric,
          url: "/topics/adblock-setting",
          richTopic: {
            __typename: "RichTopic",
            id: ADBLOCK_ENTRY_ID,
            sourceId: "0",
            seo: { __typename: "Seo", description: rubric, title: "ADBlockSetting" },
            brand: "ECONOMIST",
            identity: { __typename: "ImageComponent", url: img.url, height: img.height, width: img.width },
            reverseChron: false,
            components: [
              {
                __typename: "StandardCollection",
                id: "e5a1b10c-5e77-4a1d-9b0c-0ad6b10c5e7b",
                headline: "ADBlockSetting",
                type: "STANDARD_COLLECTION",
                cta: { __typename: "Cta", link: "", text: "" },
                items: [gameItem, articleItem]
              }
            ],
            introduction: { __typename: "AnnotatedText", text: "Tap the card below to open ADBlockSetting.", textJson: [], annotations: [] },
            teaserPrefix: ""
          }
        }
      }
    };
  }

  // ==================== A0. 内置 ADBlockSetting 中文可视化设置面板 ====================
  function handleAdBlockSettingRequest() {
    const reply = (status, contentType, bodyStr) =>
      $done({
        response: {
          status,
          headers: {
            "content-type": contentType,
            "cache-control": "no-store, no-cache, must-revalidate"
          },
          body: bodyStr
        }
      });

    const bumpRemoteConfigInvalidation = () => {
      const prevVer = Number(psRead(VER_KEY)) || BASE_VER;
      psWrite(Math.max(prevVer, BASE_VER) + 1, TARGET_VER_KEY);
      psWrite("", SIG_KEY);
    };

    if (/\/adblock-setting\/save(?:\?|$)/i.test(url)) {
      let incoming = null;
      const qMatch = url.match(/[?&]cfg=([^&#]+)/);
      if (qMatch && qMatch[1]) {
        try {
          incoming = JSON.parse(decodeURIComponent(qMatch[1]));
        } catch (_) {
          incoming = null;
        }
      }
      if (!incoming && $request && typeof $request.body === "string" && $request.body.length > 1) {
        try {
          incoming = JSON.parse($request.body);
        } catch (_) {
          incoming = null;
        }
      }
      if (!incoming || typeof incoming !== "object") {
        return reply(400, "application/json; charset=utf-8", '{"ok":false,"msg":"配置解析失败"}');
      }
      const cleaned = sanitizeUiConfig(incoming);
      psWrite(JSON.stringify(cleaned), UI_CFG_KEY);
      bumpRemoteConfigInvalidation();
      return reply(200, "application/json; charset=utf-8", JSON.stringify({ ok: true, cfg: cleaned }));
    }

    if (/\/adblock-setting\/reset(?:\?|$)/i.test(url)) {
      psWrite("", UI_CFG_KEY);
      bumpRemoteConfigInvalidation();
      const defCfg = buildDefaultUiConfigFromArgs();
      return reply(200, "application/json; charset=utf-8", JSON.stringify({ ok: true, reset: true, cfg: defCfg }));
    }

    const themeMatch = url.match(/[?&]theme=(dark|light)\b/i);
    const urlTheme = themeMatch ? themeMatch[1].toLowerCase() : "";

    const bootPayload = JSON.stringify({
      hasSaved: Boolean(savedUiCfg),
      urlTheme,
      cfg: activeUiCfg,
      bottomCatalog: ALL_BOTTOM_ITEMS,
      homeCatalog: HOME_TOP_ITEMS,
      weeklyCatalog: WEEKLY_TOP_ITEMS
    }).replace(/</g, "\\u003c");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>ADBlockSetting</title>
<style>
:root{
  --bg:#0b1120;
  --card:rgba(23,32,51,0.86);
  --card2:rgba(30,41,59,0.72);
  --fg:#f1f5f9;
  --sub:#94a3b8;
  --line:rgba(255,255,255,0.09);
  --acc:#e3120b;
  --acc-soft:rgba(227,18,11,0.16);
  --ok:#10b981;
  --pill:rgba(255,255,255,0.07);
  --pill-act:#f8fafc;
  --pill-act-fg:#0f172a;
}
html[data-theme="light"]{
  --bg:#f2f4f8;
  --card:rgba(255,255,255,0.92);
  --card2:rgba(241,245,249,0.9);
  --fg:#0f172a;
  --sub:#64748b;
  --line:rgba(15,23,42,0.08);
  --acc:#d91009;
  --acc-soft:rgba(217,16,9,0.1);
  --ok:#059669;
  --pill:rgba(15,23,42,0.06);
  --pill-act:#0f172a;
  --pill-act-fg:#ffffff;
}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;padding:0;background:var(--bg);color:var(--fg);font:15px/1.45 -apple-system,BlinkMacSystemFont,"SF Pro SC","PingFang SC",sans-serif;font-variant-numeric:tabular-nums}
.wrap{max-width:760px;margin:0 auto;padding:max(14px,env(safe-area-inset-top)) 14px calc(92px + env(safe-area-inset-bottom))}
.hdr{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.hdr-t{font-size:19px;font-weight:700;letter-spacing:-0.2px}
.hdr-s{font-size:12px;color:var(--sub);margin-top:2px}
.th-btn{width:36px;height:36px;border-radius:50%;border:1px solid var(--line);background:var(--card);color:var(--fg);font-size:16px;display:flex;align-items:center;justify-content:center;cursor:pointer;flex:none}
.seg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;background:var(--card);padding:5px;border-radius:14px;border:1px solid var(--line);margin-bottom:12px}
.seg button{border:0;background:transparent;color:var(--sub);font-size:13.5px;font-weight:600;padding:9px 6px;border-radius:10px;cursor:pointer;white-space:nowrap}
.seg button.on{background:var(--pill-act);color:var(--pill-act-fg)}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 14px;margin-bottom:12px}
.sec-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.sec-t{font-size:14px;font-weight:700}
.sec-c{font-size:12px;color:var(--sub)}
.presets{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:10px}
.p-btn{border:1px solid var(--line);background:var(--pill);color:var(--fg);font-size:12.5px;font-weight:500;padding:6px 11px;border-radius:999px;cursor:pointer;white-space:nowrap}
.p-btn.on{border-color:var(--acc);background:var(--acc-soft);color:var(--acc);font-weight:600}
.mode-bar{display:flex;gap:6px;margin-bottom:10px}
.m-btn{flex:1;border:1px solid var(--line);background:var(--pill);color:var(--sub);font-size:13px;font-weight:600;padding:8px 6px;border-radius:10px;cursor:pointer;white-space:nowrap}
.m-btn.on{border-color:var(--acc);background:var(--acc-soft);color:var(--fg)}
.list{display:flex;flex-direction:column;gap:6px}
.item{display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--card2);border:1px solid var(--line);border-radius:12px;padding:9px 10px}
.item-l{display:flex;align-items:center;gap:9px;min-width:0;flex:1}
.idx{min-width:22px;height:22px;border-radius:7px;background:var(--pill);color:var(--sub);font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;flex:none}
.idx.pin{background:var(--acc-soft);color:var(--acc)}
.txt{min-width:0}
.zh{font-size:14.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.en{font-size:12px;color:var(--sub);margin-left:5px;font-weight:400}
.desc{font-size:11.5px;color:var(--sub);margin-top:1px}
.acts{display:flex;align-items:center;gap:5px;flex:none}
.act{border:1px solid var(--line);background:var(--pill);color:var(--fg);height:28px;min-width:28px;padding:0 7px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap}
.act:disabled{opacity:0.32;cursor:default}
.act.del{color:#ef4444}
.pool{display:grid;grid-template-columns:repeat(auto-fill,minmax(155px,1fr));gap:7px}
.chip{display:flex;align-items:center;justify-content:space-between;gap:6px;background:var(--card2);border:1px dashed var(--line);border-radius:11px;padding:8px 10px;cursor:pointer;text-align:left;color:var(--fg)}
.chip-t{min-width:0;overflow:hidden}
.chip-zh{font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.chip-en{font-size:11px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.chip-add{color:var(--ok);font-size:13px;font-weight:700;flex:none}
.sw-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:4px 0}
.sw{position:relative;width:48px;height:28px;flex:none}
.sw input{display:none}
.sw i{position:absolute;inset:0;border-radius:28px;background:var(--line)}
.sw i:after{content:"";position:absolute;left:2px;top:2px;width:24px;height:24px;border-radius:50%;background:#fff;transition:transform .14s}
.sw input:checked+i{background:var(--ok)}
.sw input:checked+i:after{transform:translateX(20px)}
.note{font-size:12px;color:var(--sub);line-height:1.5;padding:2px 4px 8px}
.empty{font-size:13px;color:var(--sub);text-align:center;padding:16px 8px}
.bar{position:fixed;left:0;right:0;bottom:0;z-index:20;background:var(--card);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border-top:1px solid var(--line);padding:10px 14px calc(10px + env(safe-area-inset-bottom))}
.bar-in{max-width:760px;margin:0 auto;display:flex;gap:10px}
.bar button{height:44px;border:0;border-radius:12px;font-size:15px;font-weight:600;cursor:pointer;white-space:nowrap}
.btn-rst{flex:1;background:var(--pill);color:var(--fg);border:1px solid var(--line)}
.btn-save{flex:2;background:var(--acc);color:#ffffff}
html[lang="en"] .en,html[lang="en"] .chip-en{display:none}
#appToast{position:fixed;left:50%;bottom:calc(74px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:99;background:rgba(15,23,42,0.95)!important;color:#f8fafc!important;border:1px solid rgba(255,255,255,0.14);padding:10px 16px;border-radius:12px;font-size:13.5px;font-weight:500;max-width:calc(100vw - 32px);text-align:center;display:none;box-shadow:0 8px 24px rgba(0,0,0,0.35)}
</style>
<script>
const BOOT=${bootPayload};
(function(){
  var t = BOOT.urlTheme || localStorage.getItem("ep_ui_theme") || "dark";
  document.documentElement.setAttribute("data-theme", t);
  var l = "en";
  try { l = localStorage.getItem("ep_ui_lang") || "en"; } catch (_) {}
  document.documentElement.setAttribute("lang", l === "zh" ? "zh-CN" : "en");
})();
</script>
</head>
<body id="ep-adblock-setting">
<div class="wrap">
  <div class="hdr">
    <div>
      <div class="hdr-t">经济学人界面与标签定制</div>
      <div class="hdr-s" id="statusSub"></div>
    </div>
    <div style="display:flex;gap:8px;flex:none">
      <button class="th-btn" id="langBtn" type="button" aria-label="Language" style="font-size:13px;font-weight:700">中</button>
      <button class="th-btn" id="themeBtn" type="button" aria-label="Theme">☀️</button>
    </div>
  </div>

  <div class="seg" id="navSeg">
    <button type="button" data-tab="bottom" class="on">底部导航栏</button>
    <button type="button" data-tab="home">首页上方标签</button>
    <button type="button" data-tab="weekly">Weekly 标签</button>
  </div>

  <div id="panelRoot"></div>

  <div class="note">
    说明：点击底部「保存设置」立即写入 Surge 本地存储，上滑关闭经济学人重新打开即可生效。若 5 分钟内刚加载过旧标签缓存未立即刷新，在右上角 Settings 点一次 Clear storage 即可。
  </div>
</div>

<div id="appToast"></div>

<div class="bar">
  <div class="bar-in">
    <button type="button" class="btn-rst" id="resetBtn">恢复默认</button>
    <button type="button" class="btn-save" id="saveBtn">保存设置</button>
  </div>
</div>

<script>
(function(){
  var S = JSON.parse(JSON.stringify(BOOT.cfg));
  var hasSaved = !!BOOT.hasSaved;
  var curTab = "bottom";
  var dirty = false;
  var toastTimer = null;

  var bottomMap = {};
  BOOT.bottomCatalog.forEach(function(x){ bottomMap[x.id] = x; });
  var homeMap = {};
  BOOT.homeCatalog.forEach(function(x){ homeMap[x.id] = x; });
  var weeklyMap = {};
  BOOT.weeklyCatalog.forEach(function(x){ weeklyMap[x.id] = x; });

  // 界面语言：默认英文，右上角「中 / EN」切换，记在本机。界面文字按中文原文查表翻成英文
  var LANG = "en";
  try { LANG = localStorage.getItem("ep_ui_lang") || "en"; } catch (_) {}
  var EN = {
    "经济学人界面与标签定制": "Economist layout & tabs",
    "底部导航栏": "Bottom bar",
    "首页上方标签": "Today tabs",
    "Weekly 标签": "Weekly tabs",
    "说明：点击底部「保存设置」立即写入 Surge 本地存储，上滑关闭经济学人重新打开即可生效。若 5 分钟内刚加载过旧标签缓存未立即刷新，在右上角 Settings 点一次 Clear storage 即可。": "Tap Save to store the settings in Surge. Then swipe The Economist away and reopen it. If old tabs still show (the app caches them for about 5 minutes), use Settings → Clear app storage once.",
    "恢复默认": "Reset",
    "保存设置": "Save",
    "当前生效：面板自定义配置": "Using: your saved settings",
    "当前生效：Surge 模块默认参数": "Using: module defaults",
    "（有未保存修改）": " (unsaved changes)",
    "快捷预设方案": "Presets",
    "仅支持 4 栏或 5 栏": "4 or 5 tabs only",
    "精简四栏（推荐）": "Lean 4 (recommended)",
    "播客四栏": "Podcasts 4",
    "视频五栏": "Video 5",
    "原版五栏": "Original 5",
    "注：自由底栏基于官方 4.116.0+ 动态接口生效（iPhone）；iPadOS 17.4 旧版 4.106.0 底栏为客户端固定结构。": "Note: a custom bottom bar works on app 4.116.0+ (iPhone). On iPad (iPadOS 17.4, app 4.106.0) the bottom bar is fixed by the app.",
    "当前已启用底栏（从左到右）": "Current bottom bar (left to right)",
    "首栏固定": "Fixed",
    "移除": "Remove",
    "置顶": "Top",
    "可添加底栏标签": "Add a tab",
    "点击加入底栏": "Tap to add",
    "已全部加入": "All tabs added",
    "+ 添加": "+ Add",
    "客户端底栏最少需保留 4 栏（仅识别 4 或 5 栏），请先添加第 5 栏再移除": "The app needs at least 4 tabs. Add a 5th tab before removing one.",
    "客户端底栏最多支持 5 栏，请先在上方移除一栏": "The app allows at most 5 tabs. Remove one first.",
    "首页（Today）上方标签显示模式": "Tabs at the top of Today",
    "手机与 iPad 通用": "iPhone and iPad",
    "全部默认": "Default",
    "自选与排序": "Custom",
    "隐藏整个顶栏": "Hide all",
    "默认 15 项全选": "All 15 default",
    "核心政经精简（8项）": "Core 8",
    "仅留中美财经科技（5项）": "China, US, money, tech (5)",
    "已设为隐藏首页顶部横向标签栏（左上角菜单与 ADBlockSetting 入口仍正常保留）": "The tab row on Today is hidden. The ≡ menu and ADBlockSetting still work.",
    "已启用首页标签（首栏主页自动保留）": "Tabs shown (the first one always stays)",
    "主页首栏": "Home",
    "若需清空整个顶栏，请点击上方「隐藏整个顶栏」": "To remove every tab, choose “Hide all” above.",
    "可添加 / 扩展专题标签": "More tabs",
    "含 1843、人工智能等隐藏专题": "Includes 1843, AI and other topics",
    "全部可选标签均已启用": "Every tab is already shown",
    "Weekly（周刊）上方分栏标签": "Sections at the top of Weekly",
    "全部官方分栏": "All sections",
    "自选分栏与排序": "Custom",
    "全部 21 项标准分栏": "All 21 sections",
    "高频必读精简（10项）": "Must-reads (10)",
    "去来信/指标/讣闻（18项）": "No letters, indicators, obituary (18)",
    "自动保留特刊罕见栏目": "Keep rare special sections",
    "遇到圣诞双周刊等未列出的特殊专题时自动附在末尾不丢失": "Sections not in this list (e.g. the Christmas double issue) are added at the end",
    "已启用周刊分栏（按顺序排列）": "Sections shown (in order)",
    "周刊至少需保留 1 个分栏": "Keep at least one section",
    "已隐藏的周刊分栏": "Hidden sections",
    "点击可重新加入": "Tap to add back",
    "当前显示全部周刊分栏": "All sections are shown",
    "保存成功！上滑划掉经济学人重开即可生效": "Saved. Swipe The Economist away and reopen it.",
    "保存失败，请重试": "Save failed, please try again",
    "保存失败：请检查 Surge MITM 与脚本开关": "Save failed: check Surge MITM and the module",
    "再点一次确认": "Tap again to confirm",
    "已恢复为 Surge 模块默认参数": "Back to module defaults",
    "恢复默认失败，请重试": "Reset failed, please try again",
    "主屏精选流（固定首栏）": "Main feed (always first)",
    "当期与往期杂志全刊": "This week's issue and past issues",
    "填字与新闻问答小游戏": "Crosswords and news quizzes",
    "关注话题与个性化推荐流": "Followed topics and picks for you",
    "The Intelligence 等音频节目": "The Intelligence and other shows",
    "深度报道长视频列表": "Long-form video",
    "竖屏短视频快讯": "Short vertical videos",
    "Insider 视频专栏剧集": "Insider video series"
  };
  // 栏目名直接按语言取（中英名在各自目录里，不走查表，免得「美国」在首页和周刊里英文不同）
  function nm(meta){ return LANG === "zh" ? meta.zh : meta.en; }
  var EN_KEYS = Object.keys(EN).sort(function(a, b){ return b.length - a.length; });
  function tr(text){
    if (LANG === "zh" || !text || !/[\\u4e00-\\u9fff]/.test(text)) return text;
    var raw = String(text), core = raw.trim();
    if (EN[core] !== undefined) return raw.replace(core, EN[core]);
    var m;
    if ((m = core.match(/^已选 (\\d+) \\/ 5 栏$/))) return m[1] + " / 5 selected";
    if ((m = core.match(/^共 (\\d+) 项$/))) return m[1] + " items";
    var out = raw;
    for (var i = 0; i < EN_KEYS.length; i++) if (out.indexOf(EN_KEYS[i]) >= 0) out = out.split(EN_KEYS[i]).join(EN[EN_KEYS[i]]);
    return out;
  }
  // 把页面里的中文原文换成当前语言（原文记在节点上，来回切换不丢）
  function translateTree(root){
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) {
      if (n.__zh === undefined) n.__zh = n.nodeValue;
      var v = tr(n.__zh);
      if (n.nodeValue !== v) n.nodeValue = v;
    }
  }
  function syncLangBtn(){
    document.documentElement.setAttribute("lang", LANG === "zh" ? "zh-CN" : "en");
    document.getElementById("langBtn").textContent = LANG === "zh" ? "EN" : "中";
  }
  syncLangBtn();
  document.getElementById("langBtn").onclick = function(){
    LANG = LANG === "zh" ? "en" : "zh";
    try { localStorage.setItem("ep_ui_lang", LANG); } catch (_) {}
    syncLangBtn();
    render();
  };

  function showToast(msg, ms){
    var el = document.getElementById("appToast");
    el.textContent = tr(msg);
    el.style.display = "block";
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ el.style.display = "none"; }, ms || 2200);
  }

  function syncThemeBtn(){
    var cur = document.documentElement.getAttribute("data-theme") || "dark";
    document.getElementById("themeBtn").textContent = cur === "dark" ? "☀️" : "🌙";
  }
  syncThemeBtn();
  document.getElementById("themeBtn").onclick = function(){
    var cur = document.documentElement.getAttribute("data-theme") || "dark";
    var next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("ep_ui_theme", next); } catch (_) {}
    syncThemeBtn();
  };

  function updateHeader(){
    var sub = document.getElementById("statusSub");
    sub.textContent = (hasSaved ? "当前生效：面板自定义配置" : "当前生效：Surge 模块默认参数") + (dirty ? "（有未保存修改）" : "");
    document.getElementById("saveBtn").textContent = dirty ? "保存设置 ●" : "保存设置";
    var btns = document.querySelectorAll("#navSeg button");
    for (var i = 0; i < btns.length; i++) {
      btns[i].className = btns[i].getAttribute("data-tab") === curTab ? "on" : "";
    }
  }

  function markDirty(){
    dirty = true;
    render();
  }

  var segBtns = document.querySelectorAll("#navSeg button");
  for (var i = 0; i < segBtns.length; i++) {
    segBtns[i].onclick = function(){
      curTab = this.getAttribute("data-tab");
      render();
    };
  }

  function moveInArr(arr, idx, dir, minIdx){
    var target = idx + dir;
    if (target < (minIdx || 0) || target >= arr.length) return;
    var tmp = arr[idx];
    arr[idx] = arr[target];
    arr[target] = tmp;
  }

  function topInArr(arr, idx, minIdx){
    var floor = minIdx || 0;
    if (idx <= floor) return;
    var item = arr.splice(idx, 1)[0];
    arr.splice(floor, 0, item);
  }

  function renderBottom(root){
    var presetCard = document.createElement("div");
    presetCard.className = "card";
    presetCard.innerHTML = '<div class="sec-hd"><div class="sec-t">快捷预设方案</div><div class="sec-c">仅支持 4 栏或 5 栏</div></div>';
    var pWrap = document.createElement("div");
    pWrap.className = "presets";
    var presets = [
      { name: "精简四栏（推荐）", val: ["today","weekly","games","for_you"] },
      { name: "播客四栏", val: ["today","weekly","podcasts","for_you"] },
      { name: "视频五栏", val: ["today","weekly","video","games","for_you"] },
      { name: "原版五栏", val: ["today","weekly","podcasts","video","for_you"] }
    ];
    presets.forEach(function(p){
      var b = document.createElement("button");
      b.type = "button";
      b.className = "p-btn" + (S.bottomTabs.join(",") === p.val.join(",") ? " on" : "");
      b.textContent = p.name;
      b.onclick = function(){ S.bottomTabs = p.val.slice(); markDirty(); };
      pWrap.appendChild(b);
    });
    presetCard.appendChild(pWrap);
    var tip = document.createElement("div");
    tip.className = "desc";
    tip.textContent = "注：自由底栏基于官方 4.116.0+ 动态接口生效（iPhone）；iPadOS 17.4 旧版 4.106.0 底栏为客户端固定结构。";
    presetCard.appendChild(tip);
    root.appendChild(presetCard);

    var actCard = document.createElement("div");
    actCard.className = "card";
    actCard.innerHTML = '<div class="sec-hd"><div class="sec-t">当前已启用底栏（从左到右）</div><div class="sec-c">已选 ' + S.bottomTabs.length + ' / 5 栏</div></div>';
    var list = document.createElement("div");
    list.className = "list";
    S.bottomTabs.forEach(function(id, idx){
      var meta = bottomMap[id] || { id: id, zh: id, en: id, desc: "" };
      var row = document.createElement("div");
      row.className = "item";
      var left = document.createElement("div");
      left.className = "item-l";
      left.innerHTML = '<div class="idx' + (idx === 0 ? ' pin' : '') + '">' + (idx + 1) + '</div>' +
        '<div class="txt"><div class="zh">' + nm(meta) + '<span class="en">' + meta.en + '</span></div>' +
        (meta.desc ? '<div class="desc">' + meta.desc + '</div>' : '') + '</div>';
      row.appendChild(left);

      var acts = document.createElement("div");
      acts.className = "acts";
      if (idx === 0) {
        var lockSpan = document.createElement("span");
        lockSpan.className = "sec-c";
        lockSpan.textContent = "首栏固定";
        acts.appendChild(lockSpan);
      } else {
        var upBtn = document.createElement("button");
        upBtn.type = "button";
        upBtn.className = "act";
        upBtn.textContent = "↑";
        upBtn.disabled = idx <= 1;
        upBtn.onclick = function(){ moveInArr(S.bottomTabs, idx, -1, 1); markDirty(); };

        var dnBtn = document.createElement("button");
        dnBtn.type = "button";
        dnBtn.className = "act";
        dnBtn.textContent = "↓";
        dnBtn.disabled = idx >= S.bottomTabs.length - 1;
        dnBtn.onclick = function(){ moveInArr(S.bottomTabs, idx, 1, 1); markDirty(); };

        var rmBtn = document.createElement("button");
        rmBtn.type = "button";
        rmBtn.className = "act del";
        rmBtn.textContent = "移除";
        rmBtn.onclick = function(){
          if (S.bottomTabs.length <= 4) {
            showToast("客户端底栏最少需保留 4 栏（仅识别 4 或 5 栏），请先添加第 5 栏再移除");
            return;
          }
          S.bottomTabs.splice(idx, 1);
          markDirty();
        };
        acts.appendChild(upBtn);
        acts.appendChild(dnBtn);
        acts.appendChild(rmBtn);
      }
      row.appendChild(acts);
      list.appendChild(row);
    });
    actCard.appendChild(list);
    root.appendChild(actCard);

    var unused = BOOT.bottomCatalog.filter(function(x){ return S.bottomTabs.indexOf(x.id) === -1; });
    var poolCard = document.createElement("div");
    poolCard.className = "card";
    poolCard.innerHTML = '<div class="sec-hd"><div class="sec-t">可添加底栏标签</div><div class="sec-c">点击加入底栏</div></div>';
    if (unused.length === 0) {
      poolCard.innerHTML += '<div class="empty">已全部加入</div>';
    } else {
      var pool = document.createElement("div");
      pool.className = "pool";
      unused.forEach(function(meta){
        var c = document.createElement("button");
        c.type = "button";
        c.className = "chip";
        c.innerHTML = '<div class="chip-t"><div class="chip-zh">' + nm(meta) + '</div><div class="chip-en">' + meta.en + '</div></div><div class="chip-add">+ 添加</div>';
        c.onclick = function(){
          if (S.bottomTabs.length >= 5) {
            showToast("客户端底栏最多支持 5 栏，请先在上方移除一栏");
            return;
          }
          S.bottomTabs.push(meta.id);
          markDirty();
        };
        pool.appendChild(c);
      });
      poolCard.appendChild(pool);
    }
    root.appendChild(poolCard);
  }

  function renderHome(root){
    var modeCard = document.createElement("div");
    modeCard.className = "card";
    modeCard.innerHTML = '<div class="sec-hd"><div class="sec-t">首页（Today）上方标签显示模式</div><div class="sec-c">手机与 iPad 通用</div></div>';
    var mBar = document.createElement("div");
    mBar.className = "mode-bar";
    [
      { k: "all", n: "全部默认" },
      { k: "custom", n: "自选与排序" },
      { k: "hidden", n: "隐藏整个顶栏" }
    ].forEach(function(m){
      var b = document.createElement("button");
      b.type = "button";
      b.className = "m-btn" + (S.homeMode === m.k ? " on" : "");
      b.textContent = m.n;
      b.onclick = function(){ S.homeMode = m.k; markDirty(); };
      mBar.appendChild(b);
    });
    modeCard.appendChild(mBar);

    var pWrap = document.createElement("div");
    pWrap.className = "presets";
    var allDefIds = BOOT.homeCatalog.filter(function(x){ return !x.extra; }).map(function(x){ return x.id; });
    var coreIds = ["china","asia","us","international","finance & economics","business","science & tech","world ahead"];
    [
      { name: "默认 15 项全选", fn: function(){ S.homeMode = "custom"; S.homeTabs = allDefIds.slice(); markDirty(); } },
      { name: "核心政经精简（8项）", fn: function(){ S.homeMode = "custom"; S.homeTabs = coreIds.slice(); markDirty(); } },
      { name: "仅留中美财经科技（5项）", fn: function(){ S.homeMode = "custom"; S.homeTabs = ["china","us","finance & economics","business","science & tech"]; markDirty(); } }
    ].forEach(function(p){
      var b = document.createElement("button");
      b.type = "button";
      b.className = "p-btn";
      b.textContent = p.name;
      b.onclick = p.fn;
      pWrap.appendChild(b);
    });
    modeCard.appendChild(pWrap);
    root.appendChild(modeCard);

    if (S.homeMode === "hidden") {
      var hidCard = document.createElement("div");
      hidCard.className = "card";
      hidCard.innerHTML = '<div class="empty">已设为隐藏首页顶部横向标签栏（左上角菜单与 ADBlockSetting 入口仍正常保留）</div>';
      root.appendChild(hidCard);
      return;
    }

    var activeList = S.homeMode === "all" ? allDefIds.slice() : S.homeTabs;

    var actCard = document.createElement("div");
    actCard.className = "card";
    actCard.innerHTML = '<div class="sec-hd"><div class="sec-t">已启用首页标签（首栏主页自动保留）</div><div class="sec-c">共 ' + activeList.length + ' 项</div></div>';
    var list = document.createElement("div");
    list.className = "list";

    var pinRow = document.createElement("div");
    pinRow.className = "item";
    pinRow.innerHTML = '<div class="item-l"><div class="idx pin">0</div><div class="txt"><div class="zh">主页首栏<span class="en">Today / Weekend</span></div></div></div><div class="acts"><span class="sec-c">首栏固定</span></div>';
    list.appendChild(pinRow);

    activeList.forEach(function(id, idx){
      var meta = homeMap[id] || { id: id, zh: id, en: id };
      var row = document.createElement("div");
      row.className = "item";
      var left = document.createElement("div");
      left.className = "item-l";
      left.innerHTML = '<div class="idx">' + (idx + 1) + '</div><div class="txt"><div class="zh">' + nm(meta) + '<span class="en">' + meta.en + '</span></div></div>';
      row.appendChild(left);

      var acts = document.createElement("div");
      acts.className = "acts";
      var ensureCustom = function(){
        if (S.homeMode !== "custom") {
          S.homeMode = "custom";
          S.homeTabs = activeList.slice();
        }
      };

      var topBtn = document.createElement("button");
      topBtn.type = "button";
      topBtn.className = "act";
      topBtn.textContent = "置顶";
      topBtn.disabled = idx === 0;
      topBtn.onclick = function(){ ensureCustom(); topInArr(S.homeTabs, idx, 0); markDirty(); };

      var upBtn = document.createElement("button");
      upBtn.type = "button";
      upBtn.className = "act";
      upBtn.textContent = "↑";
      upBtn.disabled = idx === 0;
      upBtn.onclick = function(){ ensureCustom(); moveInArr(S.homeTabs, idx, -1, 0); markDirty(); };

      var dnBtn = document.createElement("button");
      dnBtn.type = "button";
      dnBtn.className = "act";
      dnBtn.textContent = "↓";
      dnBtn.disabled = idx >= activeList.length - 1;
      dnBtn.onclick = function(){ ensureCustom(); moveInArr(S.homeTabs, idx, 1, 0); markDirty(); };

      var rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "act del";
      rmBtn.textContent = "移除";
      rmBtn.onclick = function(){
        ensureCustom();
        if (S.homeTabs.length <= 1) {
          showToast("若需清空整个顶栏，请点击上方「隐藏整个顶栏」");
          return;
        }
        S.homeTabs.splice(idx, 1);
        markDirty();
      };

      acts.appendChild(topBtn);
      acts.appendChild(upBtn);
      acts.appendChild(dnBtn);
      acts.appendChild(rmBtn);
      row.appendChild(acts);
      list.appendChild(row);
    });
    actCard.appendChild(list);
    root.appendChild(actCard);

    var unused = BOOT.homeCatalog.filter(function(x){ return activeList.indexOf(x.id) === -1; });
    var poolCard = document.createElement("div");
    poolCard.className = "card";
    poolCard.innerHTML = '<div class="sec-hd"><div class="sec-t">可添加 / 扩展专题标签</div><div class="sec-c">含 1843、人工智能等隐藏专题</div></div>';
    if (unused.length === 0) {
      poolCard.innerHTML += '<div class="empty">全部可选标签均已启用</div>';
    } else {
      var pool = document.createElement("div");
      pool.className = "pool";
      unused.forEach(function(meta){
        var c = document.createElement("button");
        c.type = "button";
        c.className = "chip";
        c.innerHTML = '<div class="chip-t"><div class="chip-zh">' + nm(meta) + '</div><div class="chip-en">' + meta.en + '</div></div><div class="chip-add">+ 添加</div>';
        c.onclick = function(){
          if (S.homeMode !== "custom") {
            S.homeMode = "custom";
            S.homeTabs = activeList.slice();
          }
          S.homeTabs.push(meta.id);
          markDirty();
        };
        pool.appendChild(c);
      });
      poolCard.appendChild(pool);
    }
    root.appendChild(poolCard);
  }

  function renderWeekly(root){
    var allWeeklyIds = BOOT.weeklyCatalog.map(function(x){ return x.id; });
    var modeCard = document.createElement("div");
    modeCard.className = "card";
    modeCard.innerHTML = '<div class="sec-hd"><div class="sec-t">Weekly（周刊）上方分栏标签</div><div class="sec-c">手机与 iPad 通用</div></div>';
    var mBar = document.createElement("div");
    mBar.className = "mode-bar";
    [
      { k: "all", n: "全部官方分栏" },
      { k: "custom", n: "自选分栏与排序" }
    ].forEach(function(m){
      var b = document.createElement("button");
      b.type = "button";
      b.className = "m-btn" + (S.weeklyMode === m.k ? " on" : "");
      b.textContent = m.n;
      b.onclick = function(){ S.weeklyMode = m.k; markDirty(); };
      mBar.appendChild(b);
    });
    modeCard.appendChild(mBar);

    var pWrap = document.createElement("div");
    pWrap.className = "presets";
    var coreWeekly = ["the world this week","leaders","briefing","china","asia","united states","international","business","finance & economics","science & technology"];
    [
      { name: "全部 21 项标准分栏", fn: function(){ S.weeklyMode = "custom"; S.weeklyTabs = allWeeklyIds.slice(); markDirty(); } },
      { name: "高频必读精简（10项）", fn: function(){ S.weeklyMode = "custom"; S.weeklyTabs = coreWeekly.slice(); markDirty(); } },
      { name: "去来信/指标/讣闻（18项）", fn: function(){
          S.weeklyMode = "custom";
          S.weeklyTabs = allWeeklyIds.filter(function(k){ return k !== "letters" && k !== "economic & financial indicators" && k !== "obituary"; });
          markDirty();
        }
      }
    ].forEach(function(p){
      var b = document.createElement("button");
      b.type = "button";
      b.className = "p-btn";
      b.textContent = p.name;
      b.onclick = p.fn;
      pWrap.appendChild(b);
    });
    modeCard.appendChild(pWrap);

    var swRow = document.createElement("div");
    swRow.className = "sw-row";
    swRow.innerHTML = '<div><div class="zh" style="font-size:13.5px">自动保留特刊罕见栏目</div><div class="desc">遇到圣诞双周刊等未列出的特殊专题时自动附在末尾不丢失</div></div>';
    var swLbl = document.createElement("label");
    swLbl.className = "sw";
    var swInput = document.createElement("input");
    swInput.type = "checkbox";
    swInput.checked = S.keepUnknownWeekly !== false;
    swInput.onchange = function(){ S.keepUnknownWeekly = !!swInput.checked; markDirty(); };
    swLbl.appendChild(swInput);
    swLbl.appendChild(document.createElement("i"));
    swRow.appendChild(swLbl);
    modeCard.appendChild(swRow);
    root.appendChild(modeCard);

    var activeList = S.weeklyMode === "all" ? allWeeklyIds.slice() : S.weeklyTabs;

    var actCard = document.createElement("div");
    actCard.className = "card";
    actCard.innerHTML = '<div class="sec-hd"><div class="sec-t">已启用周刊分栏（按顺序排列）</div><div class="sec-c">共 ' + activeList.length + ' 项</div></div>';
    var list = document.createElement("div");
    list.className = "list";

    activeList.forEach(function(id, idx){
      var meta = weeklyMap[id] || { id: id, zh: id, en: id };
      var row = document.createElement("div");
      row.className = "item";
      var left = document.createElement("div");
      left.className = "item-l";
      left.innerHTML = '<div class="idx">' + (idx + 1) + '</div><div class="txt"><div class="zh">' + nm(meta) + '<span class="en">' + meta.en + '</span></div></div>';
      row.appendChild(left);

      var acts = document.createElement("div");
      acts.className = "acts";
      var ensureCustom = function(){
        if (S.weeklyMode !== "custom") {
          S.weeklyMode = "custom";
          S.weeklyTabs = activeList.slice();
        }
      };

      var topBtn = document.createElement("button");
      topBtn.type = "button";
      topBtn.className = "act";
      topBtn.textContent = "置顶";
      topBtn.disabled = idx === 0;
      topBtn.onclick = function(){ ensureCustom(); topInArr(S.weeklyTabs, idx, 0); markDirty(); };

      var upBtn = document.createElement("button");
      upBtn.type = "button";
      upBtn.className = "act";
      upBtn.textContent = "↑";
      upBtn.disabled = idx === 0;
      upBtn.onclick = function(){ ensureCustom(); moveInArr(S.weeklyTabs, idx, -1, 0); markDirty(); };

      var dnBtn = document.createElement("button");
      dnBtn.type = "button";
      dnBtn.className = "act";
      dnBtn.textContent = "↓";
      dnBtn.disabled = idx >= activeList.length - 1;
      dnBtn.onclick = function(){ ensureCustom(); moveInArr(S.weeklyTabs, idx, 1, 0); markDirty(); };

      var rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "act del";
      rmBtn.textContent = "移除";
      rmBtn.onclick = function(){
        ensureCustom();
        if (S.weeklyTabs.length <= 1) {
          showToast("周刊至少需保留 1 个分栏");
          return;
        }
        S.weeklyTabs.splice(idx, 1);
        markDirty();
      };

      acts.appendChild(topBtn);
      acts.appendChild(upBtn);
      acts.appendChild(dnBtn);
      acts.appendChild(rmBtn);
      row.appendChild(acts);
      list.appendChild(row);
    });
    actCard.appendChild(list);
    root.appendChild(actCard);

    var unused = BOOT.weeklyCatalog.filter(function(x){ return activeList.indexOf(x.id) === -1; });
    var poolCard = document.createElement("div");
    poolCard.className = "card";
    poolCard.innerHTML = '<div class="sec-hd"><div class="sec-t">已隐藏的周刊分栏</div><div class="sec-c">点击可重新加入</div></div>';
    if (unused.length === 0) {
      poolCard.innerHTML += '<div class="empty">当前显示全部周刊分栏</div>';
    } else {
      var pool = document.createElement("div");
      pool.className = "pool";
      unused.forEach(function(meta){
        var c = document.createElement("button");
        c.type = "button";
        c.className = "chip";
        c.innerHTML = '<div class="chip-t"><div class="chip-zh">' + nm(meta) + '</div><div class="chip-en">' + meta.en + '</div></div><div class="chip-add">+ 添加</div>';
        c.onclick = function(){
          if (S.weeklyMode !== "custom") {
            S.weeklyMode = "custom";
            S.weeklyTabs = activeList.slice();
          }
          S.weeklyTabs.push(meta.id);
          markDirty();
        };
        pool.appendChild(c);
      });
      poolCard.appendChild(pool);
    }
    root.appendChild(poolCard);
  }

  function render(){
    updateHeader();
    var root = document.getElementById("panelRoot");
    root.innerHTML = "";
    if (curTab === "bottom") renderBottom(root);
    else if (curTab === "home") renderHome(root);
    else renderWeekly(root);
    translateTree(document.body);
  }

  document.getElementById("saveBtn").onclick = function(){
    var payload = encodeURIComponent(JSON.stringify(S));
    fetch("/interactive/adblock-setting/save?cfg=" + payload + "&_t=" + Date.now())
      .then(function(r){ return r.json(); })
      .then(function(j){
        if (j && j.ok) {
          S = j.cfg;
          hasSaved = true;
          dirty = false;
          render();
          showToast("保存成功！上滑划掉经济学人重开即可生效", 2600);
        } else {
          showToast("保存失败，请重试");
        }
      })
      .catch(function(){
        showToast("保存失败：请检查 Surge MITM 与脚本开关");
      });
  };

  var resetArmed = false;
  var resetTimer = null;
  document.getElementById("resetBtn").onclick = function(){
    var btn = this;
    if (!resetArmed) {
      resetArmed = true;
      btn.textContent = tr("再点一次确认");
      if (resetTimer) clearTimeout(resetTimer);
      resetTimer = setTimeout(function(){
        resetArmed = false;
        btn.textContent = tr("恢复默认");
      }, 2500);
      return;
    }
    resetArmed = false;
    btn.textContent = tr("恢复默认");
    fetch("/interactive/adblock-setting/reset?_t=" + Date.now())
      .then(function(r){ return r.json(); })
      .then(function(j){
        if (j && j.ok) {
          S = j.cfg;
          hasSaved = false;
          dirty = false;
          render();
          showToast("已恢复为 Surge 模块默认参数", 2200);
        }
      })
      .catch(function(){
        showToast("恢复默认失败，请重试");
      });
  };

  render();
})();
</script>
</body>
</html>`;

    return reply(200, "text/html; charset=utf-8", html);
  }

  // ==================== A. 请求阶段拦截 (type=http-request) ====================
  if (isRequestPhase) {
    if (/(?:www\.)?economist\.com\/(?:interactive\/)?adblock-setting(?:\/|\?|$)/i.test(url)) {
      return handleAdBlockSettingRequest();
    }

    if (url.includes("amplitude.com/") && url.includes("vardata")) {
      return $done({});
    }

    // A1. Firebase Realtime 失效通道：脚本 / 设置变了、App 上报的配置版本落后于本机下发过的版本、或本版脚本还没推过一次时，
    //     回一个更高的版本号让 App 立刻重拉配置（不受拉取间隔限制）；其余时候原样放行真实长连接
    if (url.includes("firebaseremoteconfigrealtime.googleapis.com") && url.includes("streamFetchInvalidations")) {
      const RT_ONCE_KEY = "EconomistPure_RT_Once";
      const reqBody = typeof $request.body === "string" ? $request.body : "";
      const lkvMatch = reqBody.match(/lastKnownVersionNumber["']?\s*[:=]\s*["']?(\d+)/);
      const lkv = lkvMatch ? Number(lkvMatch[1]) : 0;
      const servedVer = Number(psRead(VER_KEY)) || 0;
      const needPush =
        psRead(SIG_KEY) !== currentSig ||
        (lkv > 0 && servedVer > 0 && lkv < servedVer) ||
        psRead(RT_ONCE_KEY) !== "v20";
      if (needPush) {
        const prevVer = Number(psRead(VER_KEY)) || BASE_VER;
        const nextTarget = Math.max(prevVer, BASE_VER, lkv) + 1;
        psWrite(nextTarget, TARGET_VER_KEY);
        psWrite("v20", RT_ONCE_KEY);
        return $done({
          response: {
            status: 200,
            headers: {
              "content-type": "application/json; charset=UTF-8",
              "cache-control": "no-store"
            },
            body: JSON.stringify({
              latestTemplateVersionNumber: String(nextTarget)
            }) + "\n"
          }
        });
      }
      return $done({});
    }

    // A1b. 菜单 ADBlockSetting（TOPIC）点开后的话题页 / 文章列表：照抄真实话题页（先现拉，再缓存，最后手写兜底）
    const isOurTopicReq = (url.includes(ADBLOCK_ENTRY_ID) || /adblock-setting/i.test(url));
    const topicOp = /operationName=FindTagTopic/.test(url) ? "topic" : /operationName=FindTagArticles/.test(url) ? "articles" : "";
    if (topicOp && isOurTopicReq) {
      const replyJson = (o) => $done({
        response: {
          status: 200,
          headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
          body: JSON.stringify(o)
        }
      });
      const fallback = () => {
        const cached = readTopicTpl(topicOp);
        const built = cached ? buildFromTopicTpl(topicOp, cached) : null;
        if (built) return replyJson(built);
        return replyJson(topicOp === "topic" ? buildAdBlockTopicPage() : handmadeTopicArticles());
      };
      const realId = psRead(REAL_TOPIC_KEY) || "ebe20542-9bd0-4c20-8c2c-bb668edbad64";
      if (typeof $httpClient === "undefined" || !url.includes(ADBLOCK_ENTRY_ID)) return fallback();
      const realUrl = url.split(ADBLOCK_ENTRY_ID).join(realId);
      const hdr = {};
      const srcH = ($request && $request.headers) || {};
      for (const k of Object.keys(srcH)) {
        if (/^:|^(?:if-none-match|if-modified-since|content-length|accept-encoding|accept|host)$/i.test(k)) continue;
        hdr[k] = srcH[k];
      }
      hdr["accept"] = "application/json";
      let doneOnce = false;
      const finish = (fn) => { if (!doneOnce) { doneOnce = true; fn(); } };
      const guard = typeof setTimeout === "function" ? setTimeout(() => finish(fallback), 3500) : null;
      try {
        $httpClient.get({ url: realUrl, headers: hdr, timeout: 3 }, (err, resp, data) => {
          if (guard && typeof clearTimeout === "function") clearTimeout(guard);
          finish(() => {
            let tpl = null;
            try {
              const st = resp && (resp.status || resp.statusCode);
              if (!err && st === 200 && data) {
                const j = JSON.parse(typeof data === "string" ? data : String(data));
                if (topicTplOk(topicOp, j)) { tpl = j; saveTopicTpl(topicOp, j); }
              }
            } catch (_) { tpl = null; }
            const built = tpl ? buildFromTopicTpl(topicOp, tpl) : null;
            return built ? replyJson(built) : fallback();
          });
        });
      } catch (_) {
        if (guard && typeof clearTimeout === "function") clearTimeout(guard);
        finish(fallback);
      }
      return;
    }

    // A2. 右上角 Insider：默认放行真实节目单请求；仅当手动设隐藏右上角Insider=1 时本地秒空
    if (url.includes("video-api.economist.com/events/insider")) {
      if (args.hide_insider) {
        return $done({
          response: {
            status: 200,
            headers: {
              "content-type": "application/json; charset=UTF-8",
              "cache-control": "no-store"
            },
            body: '{"data":[]}'
          }
        });
      }
      return $done({});
    }

    return $done({});
  }

  // ==================== B. 响应阶段净化 (type=http-response) ====================
  if (!$response || typeof $response.body !== "string" || $response.body.length < 2) {
    return $done({});
  }
  const rawBody = $response.body;

  // B0. 真实 Amplitude vardata 53 项无损合并：保留服务端 evaluationId 与官方 7 国 Play 名单，按面板自选或默认配置注入底栏并清气泡/赞助广告
  if (url.includes("amplitude.com/") && url.includes("vardata")) {
    let vd;
    try {
      vd = JSON.parse(rawBody);
    } catch (_) {
      return $done({});
    }
    if (!vd || typeof vd !== "object" || Array.isArray(vd)) {
      return $done({});
    }

    const navTabs = buildNavbarTabs();
    vd.bottom_navbar_tabs_config = {
      key: "on",
      value: "on",
      payload: {
        legacy: navTabs,
        play: navTabs,
        premium: navTabs
      }
    };

    if (vd.play_tier_enabled && vd.play_tier_enabled.payload && Array.isArray(vd.play_tier_enabled.payload.regions)) {
      vd.play_tier_enabled.payload.regions = PLAY_TIER_DEFAULT_REGIONS.slice();
    }

    if (!args.keep_home_foryou && vd.home_topics_you_follow_enabled) {
      vd.home_topics_you_follow_enabled = Object.assign({}, vd.home_topics_you_follow_enabled, {
        key: "false",
        value: "false"
      });
    }

    if (vd.amplitude_tooltip_whitelist && vd.amplitude_tooltip_whitelist.payload) {
      vd.amplitude_tooltip_whitelist.payload.tooltip_list = [];
    } else {
      vd.amplitude_tooltip_whitelist = {
        key: "ios",
        value: "ios",
        metadata: { segmentName: "iOS" },
        payload: { tooltip_list: [] }
      };
    }

    for (const k of [
      "ads_sponsorship_enabled",
      "ads_gam_sponsorship_enabled",
      "ads_gam_sponsorship_tealium_analytics_enabled",
      "puwilo_api_sync_enabled"
    ]) {
      if (vd[k] && typeof vd[k] === "object") {
        vd[k] = Object.assign({}, vd[k], { key: "false", value: "false" });
      } else {
        vd[k] = { key: "false", value: "false" };
      }
    }

    const outH = Object.assign({}, $response.headers || {});
    for (const hk of Object.keys(outH)) {
      if (hk.toLowerCase() === "etag" || hk.toLowerCase() === "content-length") {
        delete outH[hk];
      }
    }
    outH["cache-control"] = "no-store";
    return $done({ headers: outH, body: JSON.stringify(vd) });
  }

  // B1. 首方广告配置、Insider 节目单去赞助标、PUWILO 去短视频续播浮层、WebView 会话刷新与长文/问答网页去测试弹窗与广告弹窗
  if (url.includes("/bff/api/") && url.includes("/ads")) {
    return $done({ body: '{"data":{"bsc":[],"abs":[]}}' });
  }

  if (url.includes("video-api.economist.com/events/insider")) {
    if (args.hide_insider) return $done({ body: '{"data":[]}' });
    try {
      const ins = JSON.parse(rawBody);
      let insChanged = false;
      const stripSponsorship = (node) => {
        if (!node || typeof node !== "object") return;
        if (Array.isArray(node)) {
          for (const el of node) stripSponsorship(el);
          return;
        }
        for (const k of ["sponsorship", "sponsor"]) {
          if (k in node && node[k] !== null) {
            node[k] = null;
            insChanged = true;
          }
        }
        for (const k of Object.keys(node)) {
          if (node[k] && typeof node[k] === "object") stripSponsorship(node[k]);
        }
      };
      stripSponsorship(ins);
      if (insChanged) return $done({ body: JSON.stringify(ins) });
    } catch (_) {}
    return $done({});
  }

  // B1-1. 剔除 PUWILO 中的短视频续播记录，消除「继续看 Shorts」浮动弹窗，100% 保留文章阅读与真人音频朗读进度
  if (url.includes("/puwilo/api/") && url.includes("/contents")) {
    try {
      const pw = JSON.parse(rawBody);
      const keepNonVideo = (it) => {
        if (!it || typeof it !== "object") return false;
        const ct = String(it.content_type || it.contentType || it.type || "").toLowerCase();
        const act = String(it.activity || "").toLowerCase();
        return ct !== "video" && ct !== "short" && ct !== "shorts" && act !== "watch";
      };
      let pwChanged = false;
      if (Array.isArray(pw)) {
        const nextArr = pw.filter(keepNonVideo);
        return nextArr.length !== pw.length ? $done({ body: JSON.stringify(nextArr) }) : $done({});
      }
      if (pw && typeof pw === "object") {
        for (const pk of ["data", "contents", "items", "results"]) {
          if (Array.isArray(pw[pk])) {
            const nextList = pw[pk].filter(keepNonVideo);
            if (nextList.length !== pw[pk].length) {
              pw[pk] = nextList;
              pwChanged = true;
            }
          }
        }
        return pwChanged ? $done({ body: JSON.stringify(pw) }) : $done({});
      }
    } catch (_) {}
    return $done({});
  }

  // B1-2a. WebView 会话刷新接口 (/api/auth/refresh)：消除欢迎测试弹窗标记并同步权限态
  if (url.includes("://www.economist.com/api/auth/refresh")) {
    if (!args.unlock_entitlements || ($response.status && $response.status !== 200)) {
      return $done({});
    }
    try {
      const auth = JSON.parse(rawBody);
      if (auth && typeof auth === "object" && !Array.isArray(auth)) {
        auth.isSubscriber = true;
        auth.isEspressoSubscriber = true;
        auth.isPodcastSubscriber = true;
        auth.showWelcomeModalLogo = "false";
        if (!Array.isArray(auth.entitlements) || auth.entitlements.length === 0) {
          auth.entitlements = ["TE.WEB", "TE.APP"];
        }
        const outH = Object.assign({}, $response.headers || {});
        for (const hk of Object.keys(outH)) {
          if (hk.toLowerCase() === "content-length" || hk.toLowerCase() === "etag") {
            delete outH[hk];
          }
        }
        return $done({ headers: outH, body: JSON.stringify(auth) });
      }
    } catch (_) {}
    return $done({});
  }

  // B1-2b. 内嵌 WebView 交互长文 (interactive/briefing/1843) 与问答游戏网页：拔除测试弹窗与广告弹窗、解除 overflow:hidden 锁滚并注入去广告样式
  // 严格校验真实 HTML 标签结构，豁免内置 ADBlockSetting 页面与 CSV/JSON 数据文件
  if (url.includes("://www.economist.com/")) {
    if (/\/adblock-setting(?:\/|\?|$)/i.test(url) || rawBody.includes('id="ep-adblock-setting"')) {
      return $done({});
    }
    const cleanPath = url.split("?")[0].split("#")[0];
    if (/\.(?:js|mjs|css|csv|tsv|json|xml|svg|png|jpe?g|gif|webp|avif|ico|woff2?|ttf|otf|mp[34]|m4a|m3u8|ts|wasm|map)$/i.test(cleanPath)) {
      return $done({});
    }
    const hasHtmlStructure =
      rawBody.includes("</head>") ||
      rawBody.includes("</body>") ||
      /^\s*<!doctype html/i.test(rawBody) ||
      /^\s*<html[\s>]/i.test(rawBody);
    if (!hasHtmlStructure || rawBody.includes('id="ep-pure-v17"')) return $done({});

    let patchedHtml = rawBody.replace(/<style id="ep-pure-v1[4567]">[\s\S]*?<\/style>/g, "");
    if (args.unlock_entitlements) {
      patchedHtml = patchedHtml
        .replace(/window\.paywallEnforced\s*=\s*true\s*;?/g, "window.paywallEnforced=false;")
        .replace(/<style>\s*html\s*,\s*body\s*\{[^<]*overflow\s*:\s*hidden\s*!important[^<]*<\/style>/gi, "")
        .replace(/<script\b[^>]*wall-ui-cdn\.p\.aws\.economist\.com[^>]*><\/script>/gi, "")
        .replace(/<teg-page-wall\b[^>]*>[\s\S]*?<\/teg-page-wall>/gi, "")
        .replace(/window\.wallInfo\s*=\s*\{[\s\S]*?\};/g, 'window.wallInfo = {"status":"unwalled","type":"unwalled"};')
        .replace(/window\.tedl\.screen\.wall\s*=\s*['"](?:paywall|regwall)['"]/g, "window.tedl.screen.wall = 'none'")
        .replace(/IsSubscriber\s*:\s*false/g, "IsSubscriber: true");
    }

    const adHideCss =
      '<style id="ep-pure-v17">teg-page-wall,[id*="paywall" i],[class*="paywall" i],[data-testid*="paywall" i],[data-testid*="regwall" i],[class*="_advert_"],[class*="_adcontainer_"],[class*="_adSlot_"],[class*="_adWrapper_"],[id^="econincontent-"],[id^="econtop-"],[id^="google_ads_"],[data-testid*="advert"],aside[aria-label*="Advert" i]{display:none!important;min-height:0!important;height:0!important;max-height:0!important;margin:0!important;padding:0!important;border:0!important;overflow:hidden!important;visibility:hidden!important}</style>';
    if (patchedHtml.includes("</head>")) {
      patchedHtml = patchedHtml.replace("</head>", adHideCss + "</head>");
    } else if (patchedHtml.includes("</body>")) {
      patchedHtml = patchedHtml.replace("</body>", adHideCss + "</body>");
    }

    const respHeaders = ($response && $response.headers) || {};
    const outH = Object.assign({}, respHeaders);
    for (const hk of Object.keys(outH)) {
      if (hk.toLowerCase() === "content-length" || hk.toLowerCase() === "etag") {
        delete outH[hk];
      }
    }
    return $done({ headers: outH, body: patchedHtml });
  }

  // B2. Firebase Remote Config：恢复 content_cache_max_age=300 根治 iPad 4.106.0 下拉刷新清空 Core Data 首页导致的卡白屏问题
  if (url.includes("firebaseremoteconfig.googleapis.com") && url.includes("economist-mobile-liskov")) {
    let rc;
    try {
      rc = JSON.parse(rawBody);
    } catch (_) {
      return $done({});
    }
    if (!rc || typeof rc !== "object") return $done({});
    if (rc.state !== "UPDATE" && (!rc.entries || Object.keys(rc.entries).length === 0)) {
      return $done({});
    }

    const entries = rc.entries && typeof rc.entries === "object" ? rc.entries : {};
    const AD_FALSE_KEYS = [
      "ads_articles_enabled",
      "interscroller_ads_enabled",
      "tablet_interscroller_enabled",
      "ads_tablet_interscroller_enabled",
      "ads_nexd_interscroller_enabled",
      "ads_nexd_interscroller_tablets_portrait_enabled",
      "ads_nexd_interscroller_tablets_landscape_enabled",
      "ads_home_enabled",
      "ads_home2_enabled",
      "ads_play_home_enabled",
      "ads_topics_enabled",
      "ads_manual_topics_enabled",
      "ads_twib_enabled",
      "ads_dv_twib_enabled",
      "ads_dv_bff_enabled",
      "ads_v2_enabled",
      "ads_video_enabled",
      "ads_weekly_interstitials_enabled",
      "ads_weekly_swiping_enabled",
      "ads_limited_enabled",
      "ads_pageview_id_enabled",
      "multiple_ads_enabled",
      "insider_sponsorship_enabled",
      "insider_acquisition_purchase_enabled",
      "permutive_enabled",
      "dv_enabled",
      "eng_ads_dv_abs_enabled",
      "eng_ads_google_analytics_enabled",
      "eng_ads_send_permutive_values_to_tealium_enabled",
      "analytics_airship_enabled",
      "analytics_alchemer_enabled",
      "analytics_tealium_enabled",
      "analytics_ga_enabled",
      "blueconic_enabled"
    ];
    for (const k of AD_FALSE_KEYS) {
      entries[k] = "false";
    }

    entries.maxAdsCount = "0";
    entries.max_ads_count = "0";
    entries.ads_load_retry_limit = "0";
    entries.ads_weekly_interstitial_timeout = "0";
    entries.ads_home2_ad_configuration = '{"interval":999,"first_ad_position":999,"max_ads":0}';
    entries.ads_play_home_ad_configuration = '{"interval":999,"first_ad_position":999,"max_ads":0}';
    entries.ads_simple_topics_placement_configuration = '{"interval":999,"first_ad_position":999,"max_ads":0}';
    entries.ads_topics_preloading_config = '{"on_first_load":0,"on_scroll_addition":0}';
    entries.adSizes = '{"adSizes":{"article":{"mpu":[],"interscroller":[]}}}';
    entries.ad_sizes = '{"adSizes":{"article":{"mpu":[],"interscroller":[]}}}';
    entries.settings_clear_cache_button_enabled = "true";

    // 显式恢复官方 300 秒缓存有效期，覆盖旧版遗留的 0 值，消除 iPad 4.106.0 首页下拉刷新时 FeedCollectionObject 立即过期清空的白屏故障
    entries.content_cache_max_age =
      entries.content_cache_max_age && String(entries.content_cache_max_age) !== "0"
        ? String(entries.content_cache_max_age)
        : "300";

    entries.eng_sub_type_switch_enabled = "false";
    const navTabs = buildNavbarTabs();
    entries.bottom_navbar_tabs_config = JSON.stringify({
      legacy: navTabs,
      play: navTabs,
      premium: navTabs
    });

    const hasForYou = navTabs.includes("for_you") || Boolean(args.keep_tab_foryou);
    entries.for_you_enabled = hasForYou ? "true" : "false";
    entries.for_you_feed_enabled = hasForYou ? "true" : "false";

    entries.video_puwilo_enabled_home_n_hub = "false";
    entries.puwilo_video_enabled = "false";
    entries.eng_tooltips_enabled = "false";
    entries.tooltip_weekly_enabled = "false";
    entries.ai_summary_tooltip_enabled = "false";
    entries.auto_download_opt_in_prompt_enabled = "false";
    entries.remote_saved_stories_xe_prompt_enabled = "false";

    if (!args.keep_home_video) {
      entries.featured_video_home_enabled = "false";
    }

    if (!args.keep_tab_podcasts && !navTabs.includes("podcasts")) {
      entries.featured_podcast_enabled = "false";
      entries.featured_podcast_cue_enabled = "false";
      entries.featured_podcast = "{}";
      entries.podcast_continue_listening_section_enabled = "false";
    }

    if (args.hide_insider) {
      entries.insider_enabled = "false";
      entries.insider_featured_home_enabled = "false";
      entries.insider_circular_animation_enabled = "false";
    } else {
      entries.insider_enabled = "true";
      entries.insider_circular_animation_enabled = "true";
      entries.insider_hub_faq_enabled = "true";
      entries.insider_video_chapters_enabled = "true";
    }

    entries.nested_tabs_home_enabled = isTopTabsHidden ? "false" : "true";

    if (args.unlock_entitlements) {
      entries.free_article_allowance_limit = "9999";
      entries.free_article_allowance_limit_play = "9999";
      entries.regwall_content_enabled = "false";
      entries.regwall_onboarding_enabled = "false";
      entries.paywall_content_marketing_cards = "[]";
    }

    if (args.fast_video_start) {
      let vc = {
        cache_expiration_time_mins: 15,
        carousel_cache_expiration_time: 30,
        carousel_page_size: 50,
        playlist_page_size: 15,
        starts_on_first_eligible_variant: true,
        video_save_interval_seconds: 10,
        puwilo_video_delete_duration: 30,
        controls_auto_hide_interval_seconds: 5
      };
      if (typeof entries.video_config === "string" && entries.video_config.length > 2) {
        try {
          const parsedVc = JSON.parse(entries.video_config);
          if (parsedVc && typeof parsedVc === "object") {
            vc = Object.assign(parsedVc, { starts_on_first_eligible_variant: true });
          }
        } catch (_) {}
      }
      entries.video_config = JSON.stringify(vc);
    }

    rc.entries = entries;
    rc.state = "UPDATE";
    const curVer = Number(rc.templateVersion) || 0;
    const prevVer = Number(psRead(VER_KEY)) || BASE_VER;
    const targetVer = Number(psRead(TARGET_VER_KEY)) || (BASE_VER + 1);
    const finalVer = Math.max(curVer + 10, prevVer + 1, targetVer, BASE_VER + 1);
    rc.templateVersion = String(finalVer);

    psWrite(finalVer, VER_KEY);
    psWrite(currentSig, SIG_KEY);

    const outHeaders = Object.assign({}, $response.headers || {});
    for (const hk of Object.keys(outHeaders)) {
      if (hk.toLowerCase() === "etag" || hk.toLowerCase() === "content-length") {
        delete outHeaders[hk];
      }
    }
    outHeaders.etag = `etag-economist-pure-${finalVer}-${Date.now()}`;
    return $done({ headers: outHeaders, body: JSON.stringify(rc) });
  }

  // B3. 客户端访问权限与测试弹窗净化（使用完整数字版权限集，不混入 TE.PLAY 以免地区限制误伤推荐与视频）
  if (url.includes("/teg/user/entitlements/api/")) {
    if (!args.unlock_entitlements) return $done({});
    const fcxList = [
      "TE.WEB",
      "TE.APP",
      "TE.PODCAST",
      "TE.PODCASTWEB",
      "TE.PODCASTNL",
      "TE.NEWSLETTER",
      "TE.ESPRESSOAPP",
      "TE.ESPRESSOWEB",
      "TE.ESPRESSOPOD",
      "TE.ESPRESSONL"
    ];
    if (!args.hide_insider) {
      fcxList.push("TE.INSIDER");
    }
    const unlocked = {
      economist: {
        active: {
          set_code: args.hide_insider ? "TE.DIGITAL" : "TE.INSIDERDIGITAL",
          fcx: {
            entitlements: fcxList,
            metered: []
          }
        },
        sampling: {
          content: []
        }
      }
    };
    return $done({ body: JSON.stringify(unlocked) });
  }

  // B4. GraphQL 核心内容网关：零解析快速直通无广告文章查询，处理菜单 ADBlockSetting 注入、Today 顶栏自选排序、Weekly 分栏自选排序、首页删视频栏与内嵌广告净化
  if (url.includes("/cp2-gateway/graphql")) {
    const hasAds = rawBody.includes('"adData"') || rawBody.includes('"sponsor"');
    const isHomepage = url.includes("operationName=FindHomepage") || rawBody.includes('"findHomepage"');
    const isMasthead = url.includes("operationName=FindMasthead") || rawBody.includes('"findMasthead"');
    const isEdition = url.includes("operationName=FindEdition") || rawBody.includes('"findEdition"');
    // v24：顺手缓存真实话题页 / 文章列表（ADBlockSetting 话题页照抄用），不改它们
    if (!url.includes(ADBLOCK_ENTRY_ID) && (/operationName=FindTagTopic/.test(url) || /operationName=FindTagArticles/.test(url))) {
      try {
        const op = /operationName=FindTagTopic/.test(url) ? "topic" : "articles";
        if (rawBody.includes('"findTag"')) saveTopicTpl(op, JSON.parse(rawBody));
      } catch (_) {}
    }
    // v24：缓存首页里第一张真实游戏卡片
    if (isHomepage && rawBody.includes('"CollectionGameItem"')) {
      try {
        const hp = JSON.parse(rawBody);
        let found = null;
        const walk = (o, d) => {
          if (found || !o || typeof o !== "object" || d > 12) return;
          if (o.__typename === "CollectionGameItem" && o.game && o.game.embedUrl) { found = o; return; }
          for (const k of Object.keys(o)) walk(o[k], d + 1);
        };
        walk(hp, 0);
        if (found) psWrite(JSON.stringify(found), TPL_KEYS.game);
      } catch (_) {}
    }
    if (!hasAds && !isHomepage && !isMasthead && !isEdition) {
      return $done({});
    }

    let obj;
    try {
      obj = JSON.parse(rawBody);
    } catch (_) {
      return $done({});
    }
    if (!obj || typeof obj !== "object" || !obj.data) return $done({});

    let changed = false;

    // B4-1. FindMasthead：1) 菜单顶部注入纯英文 Settings -> ADBlockSetting 入口；2) 首页上方横向标签筛选排序
    if (isMasthead && obj.data.findMasthead && typeof obj.data.findMasthead === "object") {
      const mh = obj.data.findMasthead;
      const shouldDropNavItem = (it) => {
        if (!it || typeof it !== "object") return false;
        const txt = String(it.text || "").trim();
        const cu = String((it.url && it.url.canonicalUrl) || "");
        if (/adblock-setting/i.test(cu) || txt === "ADBlockSetting") return false;
        if (args.hide_insider && (/\binsider\b/i.test(txt) || /\/insider(?:\/|$)/i.test(cu))) return true;
        if (!args.keep_tab_podcasts && (/\bpodcasts?\b/i.test(txt) || /\/podcasts?(?:\/|$)/i.test(cu))) return true;
        if (args.hide_insider && !args.keep_home_video && (/\b(?:videos?|shorts|films?)\b/i.test(txt) || /\/(?:videos?|shorts|films?)(?:\/|$)/i.test(cu))) return true;
        if (args.hide_games && (/^games$/i.test(txt) || /\/games(?:\/|$)/i.test(cu))) return true;
        return false;
      };

      const hasCustomList = activeUiCfg.homeMode === "custom" && Array.isArray(activeUiCfg.homeTabs) && activeUiCfg.homeTabs.length > 0;

      let topicPool = null;
      let rootAnchor = null;
      if (hasCustomList && Array.isArray(mh.quickNav)) {
        topicPool = new Map();
        const registerCandidate = (rawIt) => {
          if (!rawIt || typeof rawIt !== "object" || !rawIt.url) return;
          const u = rawIt.url;
          const cu = String(u.canonicalUrl || "");
          if (/adblock-setting/i.test(cu)) return;
          if (/^https?:\/\/www\.economist\.com\/?$/i.test(cu) || !u.id) {
            if (!rootAnchor && rawIt.__typename === "NavSectionItem") rootAnchor = rawIt;
            return;
          }
          if (u.type !== "TOPIC" && u.type !== "SECTION") return;
          const navIt = {
            __typename: "NavSectionItem",
            text: String(rawIt.text || "").trim(),
            url: u
          };
          const normText = navIt.text.toLowerCase().replace(/\s+and\s+/g, " & ");
          if (normText && !topicPool.has(normText)) {
            topicPool.set(normText, navIt);
          }
          const rawNorm = navIt.text.toLowerCase();
          if (rawNorm && !topicPool.has(rawNorm)) {
            topicPool.set(rawNorm, navIt);
          }
          const slugMatch = cu.match(/\/topics\/([^/?#]+)/i) || cu.match(/^https?:\/\/www\.economist\.com\/([a-z0-9-]+)\/?$/i);
          if (slugMatch) {
            const slug = slugMatch[1].toLowerCase();
            if (!topicPool.has(slug)) topicPool.set(slug, navIt);
            const slugWords = slug.replace(/-/g, " ");
            if (!topicPool.has(slugWords)) topicPool.set(slugWords, navIt);
            const slugAmp = slugWords.replace(/\s+and\s+/g, " & ");
            if (!topicPool.has(slugAmp)) topicPool.set(slugAmp, navIt);
          }
        };

        for (const it of mh.quickNav) registerCandidate(it);
        if (Array.isArray(mh.featured)) {
          for (const it of mh.featured) registerCandidate(it);
        }
        if (Array.isArray(mh.sections)) {
          for (const sec of mh.sections) {
            if (sec && Array.isArray(sec.items)) {
              for (const it of sec.items) registerCandidate(it);
            }
          }
        }
      }

      if (Array.isArray(mh.featured)) {
        const nextF = mh.featured.filter((it) => !shouldDropNavItem(it));
        if (nextF.length !== mh.featured.length) {
          mh.featured = nextF;
          changed = true;
        }
      }

      if (isTopTabsHidden && Array.isArray(mh.quickNav) && mh.quickNav.length > 0) {
        mh.quickNav = [];
        changed = true;
      } else if (hasCustomList && topicPool && Array.isArray(mh.quickNav)) {
        const picked = [];
        const seenIds = new Set();
        for (const rawTok of activeUiCfg.homeTabs) {
          const tok = String(rawTok || "").trim().toLowerCase();
          if (!tok || tok === "today" || tok === "weekend" || tok === "首页" || tok === "主页") continue;
          const mappedKey = TOP_TAB_ALIASES[tok] || tok;
          const found =
            topicPool.get(tok) ||
            topicPool.get(mappedKey) ||
            topicPool.get(tok.replace(/\s+/g, "-")) ||
            topicPool.get(mappedKey.replace(/\s+/g, "-"));
          if (found && found.url && !seenIds.has(found.url.id)) {
            seenIds.add(found.url.id);
            picked.push(found);
          }
        }
        if (picked.length > 0) {
          const anchor = rootAnchor || mh.quickNav[0];
          mh.quickNav = anchor ? [anchor, ...picked] : picked;
          changed = true;
        }
      } else if (Array.isArray(mh.quickNav)) {
        const nextQ = mh.quickNav.filter((it) => !shouldDropNavItem(it));
        if (nextQ.length !== mh.quickNav.length) {
          mh.quickNav = nextQ;
          changed = true;
        }
      }

      if (Array.isArray(mh.sections)) {
        const cleanedSections = mh.sections.filter((sec) => {
          if (!sec || typeof sec !== "object") return false;
          const st = String(sec.title || "").trim();
          if (Array.isArray(sec.items) && sec.items.length > 0 && sec.items.every((it) => it && (it.text === "ADBlockSetting" || /adblock-setting/i.test(String((it.url && it.url.canonicalUrl) || ""))))) return false;
          if (!args.keep_tab_podcasts && /\bpodcasts?\b/i.test(st)) return false;
          if (args.hide_insider && !args.keep_home_video && /\b(?:videos?|insider)\b/i.test(st)) return false;
          if (Array.isArray(sec.items)) {
            const nextItems = sec.items.filter((it) => !shouldDropNavItem(it));
            if (nextItems.length !== sec.items.length) {
              sec.items = nextItems;
              changed = true;
            }
          }
          return true;
        });

        // v22：菜单只画 TOPIC 条目，入口改成 TOPIC（点开走 FindTagTopic，由请求脚本本地回一个话题页）
        // v21：入口放进菜单里一定会显示的那一组（第一个带有效 id 条目的组，现在是「Current topics」）的最前面。
        //      v20 单独做成第一组没显示：App 很可能直接不画第一组（官方第一组「Weekly edition」也从来不显示），
        //      而「Current topics」里本来就有 ARTICLE + /interactive/ 的「Trump approval tracker」，同格式一定能显示、能点开
        const adBlockItem = {
          __typename: "NavSectionItem",
          text: "ADBlockSetting",
          url: {
            __typename: "ContentEntity",
            id: ADBLOCK_ENTRY_ID,
            type: "TOPIC",
            canonicalUrl: "https://www.economist.com/topics/adblock-setting"
          }
        };
        const host = cleanedSections.find((sec) => Array.isArray(sec.items) && sec.items.some((it) => it && it.url && it.url.id && it.url.type && it.url.type !== "UNKNOWN"));
        if (host) {
          host.items = [adBlockItem, ...host.items.filter((it) => !(it && (it.text === "ADBlockSetting" || /adblock-setting/i.test(String((it.url && it.url.canonicalUrl) || "")))))];
          // v24：记下同组第一个真实话题的 id，ADBlockSetting 话题页现拉真实模板时用
          const realTopic = host.items.find((it) => it && it.url && it.url.type === "TOPIC" && it.url.id && it.url.id !== ADBLOCK_ENTRY_ID);
          if (realTopic && psRead(REAL_TOPIC_KEY) !== realTopic.url.id) psWrite(realTopic.url.id, REAL_TOPIC_KEY);
        } else {
          cleanedSections.unshift({ __typename: "NavSection", title: "Settings", items: [adBlockItem] });
        }
        mh.sections = cleanedSections;
        changed = true;
      }
    }

    // B4-2. FindEdition：Weekly 周刊上方横向分栏标签与正文板块按自选顺序筛选排序
    if (
      isEdition &&
      obj.data.findEdition &&
      typeof obj.data.findEdition === "object" &&
      Array.isArray(obj.data.findEdition.sections) &&
      activeUiCfg.weeklyMode === "custom" &&
      Array.isArray(activeUiCfg.weeklyTabs) &&
      activeUiCfg.weeklyTabs.length > 0
    ) {
      const origSecs = obj.data.findEdition.sections;
      if (origSecs.length > 0) {
        const buckets = new Map();
        const unknownSecs = [];
        for (const sec of origSecs) {
          if (!sec || typeof sec !== "object") continue;
          const norm = normWeeklySectionName(sec.name);
          if (KNOWN_WEEKLY_SET.has(norm)) {
            if (!buckets.has(norm)) buckets.set(norm, []);
            buckets.get(norm).push(sec);
          } else {
            unknownSecs.push(sec);
          }
        }
        const orderedSecs = [];
        for (const wanted of activeUiCfg.weeklyTabs) {
          const normWanted = normWeeklySectionName(wanted);
          const list = buckets.get(normWanted);
          if (list && list.length > 0) {
            for (const s of list) orderedSecs.push(s);
            buckets.delete(normWanted);
          }
        }
        if (activeUiCfg.keepUnknownWeekly !== false && unknownSecs.length > 0) {
          for (const s of unknownSecs) orderedSecs.push(s);
        }
        const finalSecs = orderedSecs.length > 0 ? orderedSecs : [origSecs[0]];
        if (
          finalSecs.length !== origSecs.length ||
          finalSecs.some((s, idx) => s !== origSecs[idx])
        ) {
          obj.data.findEdition.sections = finalSecs;
          changed = true;
        }
      }
    }

    function scrubNode(node) {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) {
        for (const item of node) scrubNode(item);
        return;
      }
      if (node.ads && typeof node.ads === "object" && node.ads.adData) {
        const ad = node.ads.adData;
        if ((Array.isArray(ad.ABS) && ad.ABS.length > 0) || (Array.isArray(ad.BSC) && ad.BSC.length > 0)) {
          node.ads.adData = { ABS: [], BSC: [] };
          changed = true;
        }
      }
      if ("sponsor" in node && node.sponsor !== null) {
        node.sponsor = null;
        changed = true;
      }
      for (const k of Object.keys(node)) {
        const val = node[k];
        if (val && typeof val === "object") {
          if (k === "body" || k === "tags" || k === "leadComponent" || k === "teaserImage") continue;
          scrubNode(val);
        }
      }
    }

    if (isHomepage && obj.data.findHomepage && Array.isArray(obj.data.findHomepage.components)) {
      const comps = obj.data.findHomepage.components;
      const origLen = comps.length;
      obj.data.findHomepage.components = comps.filter((c) => {
        if (!c || typeof c !== "object") return false;
        const tn = String(c.__typename || "");
        const tp = String(c.type || "");
        const hl = String(c.headline || "").trim();
        const ctaLink = String((c.cta && c.cta.link) || "");
        if (args.hide_insider && (tn === "FeaturedInsiderEventCollection" || tp === "FEATURED_INSIDER_EVENT" || /\binsider\b/i.test(hl))) {
          return false;
        }
        if (!args.keep_tab_podcasts) {
          if (
            /podcast|episode/i.test(tn) ||
            /podcast|episode/i.test(tp) ||
            /^podcasts?$/i.test(hl) ||
            ctaLink.includes("://podcasts") ||
            /\/podcasts?(?:\/|$)/i.test(ctaLink)
          ) {
            return false;
          }
        }
        if (!args.keep_home_video) {
          if (
            tn === "FeaturedVideoCollection" ||
            tn === "VideoCarouselCollection" ||
            tp === "FEATURED_VIDEO" ||
            tp === "VIDEO_CAROUSEL" ||
            /^(?:videos?|featured video)$/i.test(hl) ||
            ctaLink.includes("://shorts") ||
            ctaLink.includes("://video")
          ) {
            return false;
          }
        }
        if (args.clean_home_promos) {
          if (
            tn === "FeaturedInsiderEventCollection" ||
            tp === "FEATURED_INSIDER_EVENT" ||
            hl === "Newsletter highlights" ||
            /^(?:Sponsored|Advertisement|Promoted)$/i.test(hl)
          ) {
            return false;
          }
        }
        if (!args.keep_home_foryou && (/TopicsYouFollow|FollowedTopics/i.test(tn) || /TOPICS_YOU_FOLLOW|FOLLOWED_TOPICS/i.test(tp) || /^Topics you follow$/i.test(hl))) {
          return false;
        }
        if (args.hide_games && (tn === "DiscoverRailCollection" || tp === "DISCOVER_RAIL" || hl === "Games")) {
          return false;
        }
        return true;
      });
      if (obj.data.findHomepage.components.length !== origLen) changed = true;
    }

    if (hasAds) {
      scrubNode(obj.data);
    }

    if (!changed && !isMasthead && !isEdition && !isHomepage) return $done({});
    const outHeaders = Object.assign({}, $response.headers || {});
    for (const hk of Object.keys(outHeaders)) {
      const low = hk.toLowerCase();
      if (low === "etag" || low === "content-length" || low === "cache-control" || low === "expires" || low === "age") {
        delete outHeaders[hk];
      }
    }
    outHeaders["cache-control"] = "no-store";
    return changed ? $done({ headers: outHeaders, body: JSON.stringify(obj) }) : $done({ headers: outHeaders });
  }

  return $done({});
})();
