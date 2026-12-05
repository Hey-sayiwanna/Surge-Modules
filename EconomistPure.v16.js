// EconomistPure.v16.js — 经济学人 (The Economist) v18：精简无用编辑参数（默认保留底栏 Weekly、首页话题推荐与右上角 Insider），修复 iPad (4.106.0) FindMasthead 缓存头锁死导致顶部栏目自选不刷新的问题，手机端逻辑零改动 (Hey-sayiwanna)
(() => {
  const url = (typeof $request !== "undefined" && $request && $request.url) || "";
  const isRequestPhase = typeof $response === "undefined";

  const VALID_TABS = new Set(["games", "video", "shorts", "podcasts", "shows"]);
  const TAB_ALIASES = { game: "games", short: "shorts", podcast: "podcasts", show: "shows", videos: "video" };
  const PLAY_TIER_DEFAULT_REGIONS = ["CAN", "NOR", "DNK", "SWE", "DEU", "AUS", "NZL"];

  // 顶部横向栏目中英文与简写映射表（统一映射至标准键名）
  const TOP_TAB_ALIASES = {
    "world ahead": "world ahead",
    "the world ahead": "world ahead",
    "the world ahead 2027": "world ahead",
    "world": "world ahead",
    "前瞻": "world ahead",
    "世界前瞻": "world ahead",
    "opinion": "opinion",
    "leaders": "opinion",
    "观点": "opinion",
    "评论": "opinion",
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
    "culture": "culture",
    "文化": "culture",
    "games": "games",
    "game": "games",
    "游戏": "games",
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

  const isTopTabsHidden = Boolean(
    args.hide_top_subtabs ||
    args.custom_top_tabs.toLowerCase() === "0" ||
    args.custom_top_tabs.toLowerCase() === "none"
  );

  const buildNavbarTabs = () => {
    const tabs = ["today"];
    if (args.keep_tab_weekly) tabs.push("weekly");
    if (args.keep_tab_podcasts && !tabs.includes("podcasts")) tabs.push("podcasts");
    if (args.third_tab && args.third_tab !== "0" && args.third_tab !== "none") {
      const parts = args.third_tab.split(/[+,\s/]+/).map((s) => s.trim()).filter(Boolean);
      for (const p of parts) {
        const norm = TAB_ALIASES[p] || p;
        if (VALID_TABS.has(norm) && !tabs.includes(norm)) {
          tabs.push(norm);
        }
      }
    }
    if (args.keep_tab_foryou && !tabs.includes("for_you")) tabs.push("for_you");
    return tabs;
  };

  const SIG_KEY = "EconomistPure_RC_Sig";
  const VER_KEY = "EconomistPure_RC_Ver";
  const TARGET_VER_KEY = "EconomistPure_RC_TargetVer";
  const BASE_VER = 1000010;
  const currentSig =
    "v16|" +
    [
      args.third_tab,
      args.keep_home_video,
      args.custom_top_tabs,
      args.hide_insider,
      args.keep_home_foryou,
      args.unlock_entitlements,
      args.fast_video_start,
      args.hide_top_subtabs,
      args.keep_tab_weekly,
      args.keep_tab_podcasts,
      args.keep_tab_foryou,
      args.clean_home_promos,
      args.hide_games
    ].join(",");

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

  // ==================== A. 请求阶段拦截 (type=http-request) ====================
  if (isRequestPhase) {
    if (url.includes("amplitude.com/") && url.includes("vardata")) {
      return $done({});
    }

    // A1. Firebase Realtime 失效通道：仅在脚本或参数变更时下发无 backoff 的纯版本失效通知；已同步时原样放行真实长连接，避免客户端进入 10 分钟退避锁死
    if (url.includes("firebaseremoteconfigrealtime.googleapis.com") && url.includes("streamFetchInvalidations")) {
      const appliedSig = psRead(SIG_KEY);
      if (appliedSig !== currentSig) {
        const prevVer = Number(psRead(VER_KEY)) || BASE_VER;
        const nextTarget = Math.max(prevVer, BASE_VER) + 1;
        psWrite(nextTarget, TARGET_VER_KEY);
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

  // B0. 真实 Amplitude vardata 53 项无损合并：保留服务端 evaluationId 与官方 7 国 Play 名单，注入底栏配置并清气泡/赞助广告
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
  // 严格校验真实 HTML 标签结构，绝不触碰被 Cloudflare 误标为 text/html 的 CSV/JSON 数据文件
  if (url.includes("://www.economist.com/")) {
    const cleanPath = url.split("?")[0].split("#")[0];
    if (/\.(?:js|mjs|css|csv|tsv|json|xml|svg|png|jpe?g|gif|webp|avif|ico|woff2?|ttf|otf|mp[34]|m4a|m3u8|ts|wasm|map)$/i.test(cleanPath)) {
      return $done({});
    }
    const hasHtmlStructure =
      rawBody.includes("</head>") ||
      rawBody.includes("</body>") ||
      /^\s*<!doctype html/i.test(rawBody) ||
      /^\s*<html[\s>]/i.test(rawBody);
    if (!hasHtmlStructure || rawBody.includes('id="ep-pure-v16"')) return $done({});

    let patchedHtml = rawBody.replace(/<style id="ep-pure-v1[456]">[\s\S]*?<\/style>/g, "");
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
      '<style id="ep-pure-v16">teg-page-wall,[id*="paywall" i],[class*="paywall" i],[data-testid*="paywall" i],[data-testid*="regwall" i],[class*="_advert_"],[class*="_adcontainer_"],[class*="_adSlot_"],[class*="_adWrapper_"],[id^="econincontent-"],[id^="econtop-"],[id^="google_ads_"],[data-testid*="advert"],aside[aria-label*="Advert" i]{display:none!important;min-height:0!important;height:0!important;max-height:0!important;margin:0!important;padding:0!important;border:0!important;overflow:hidden!important;visibility:hidden!important}</style>';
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

  // B2. Firebase Remote Config：兼容 iPad 4.106.0 与 iPhone 4.116.0+，精简去广告与首档低码率秒开，同步底栏/For you 推荐流与 Insider 激活态，写入小写 etag 激活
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

    entries.eng_sub_type_switch_enabled = "false";
    const navTabs = buildNavbarTabs();
    entries.bottom_navbar_tabs_config = JSON.stringify({
      legacy: navTabs,
      play: navTabs,
      premium: navTabs
    });

    // 同步 iPad 4.106.0 等版本的 For you 推荐流开关（原厂 Firebase 默认为 false）
    entries.for_you_enabled = args.keep_tab_foryou ? "true" : "false";
    entries.for_you_feed_enabled = args.keep_tab_foryou ? "true" : "false";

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

    if (!args.keep_tab_podcasts) {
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

    if (isTopTabsHidden) {
      entries.nested_tabs_home_enabled = "false";
    } else {
      entries.nested_tabs_home_enabled = "true";
    }

    // 针对 iPad 4.106.0 (构建号 4789281)：当配置了自选顶部栏目或参数刚变更时，缩短内容缓存周期避免本地 QuickNavCollectionObject 卡住旧栏目
    const reqHeaders = (typeof $request !== "undefined" && $request && $request.headers) || {};
    const reqUA = String(reqHeaders["User-Agent"] || reqHeaders["user-agent"] || "");
    const customSpecNorm = String(args.custom_top_tabs || "").trim().toLowerCase();
    const hasActiveCustomTop = isTopTabsHidden || (customSpecNorm.length > 0 && customSpecNorm !== "all" && customSpecNorm !== "*");
    if (reqUA.includes("4789281") && (hasActiveCustomTop || psRead(SIG_KEY) !== currentSig)) {
      entries.content_cache_max_age = "0";
    }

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

  // B4. GraphQL 核心内容网关：零解析快速直通无广告文章查询，处理顶栏自选排序、首页直接删视频栏与内嵌广告净化
  if (url.includes("/cp2-gateway/graphql")) {
    const hasAds = rawBody.includes('"adData"') || rawBody.includes('"sponsor"');
    const isHomepage = url.includes("operationName=FindHomepage") || rawBody.includes('"findHomepage"');
    const isMasthead = url.includes("operationName=FindMasthead") || rawBody.includes('"findMasthead"');
    if (!hasAds && !isHomepage && !isMasthead) {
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

    if (isMasthead && obj.data.findMasthead && typeof obj.data.findMasthead === "object") {
      const mh = obj.data.findMasthead;
      const shouldDropNavItem = (it) => {
        if (!it || typeof it !== "object") return false;
        const txt = String(it.text || "").trim();
        const cu = String((it.url && it.url.canonicalUrl) || "");
        if (args.hide_insider && (/\binsider\b/i.test(txt) || /\/insider(?:\/|$)/i.test(cu))) return true;
        if (!args.keep_tab_podcasts && (/\bpodcasts?\b/i.test(txt) || /\/podcasts?(?:\/|$)/i.test(cu))) return true;
        if (args.hide_insider && !args.keep_home_video && (/\b(?:videos?|shorts|films?)\b/i.test(txt) || /\/(?:videos?|shorts|films?)(?:\/|$)/i.test(cu))) return true;
        if (args.hide_games && (/^games$/i.test(txt) || /\/games(?:\/|$)/i.test(cu))) return true;
        return false;
      };

      const customTabSpec = String(args.custom_top_tabs || "").trim();
      const hasCustomList =
        !isTopTabsHidden &&
        customTabSpec.length > 0 &&
        customTabSpec.toLowerCase() !== "all" &&
        customTabSpec !== "*";

      let topicPool = null;
      let rootAnchor = null;
      if (hasCustomList && Array.isArray(mh.quickNav)) {
        topicPool = new Map();
        const registerCandidate = (rawIt) => {
          if (!rawIt || typeof rawIt !== "object" || !rawIt.url) return;
          const u = rawIt.url;
          const cu = String(u.canonicalUrl || "");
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
          const normText = navIt.text.toLowerCase();
          if (normText && !topicPool.has(normText)) {
            topicPool.set(normText, navIt);
          }
          const slugMatch = cu.match(/\/topics\/([^/?#]+)/i);
          if (slugMatch) {
            const slug = slugMatch[1].toLowerCase();
            if (!topicPool.has(slug)) topicPool.set(slug, navIt);
            const slugWords = slug.replace(/-/g, " ");
            if (!topicPool.has(slugWords)) topicPool.set(slugWords, navIt);
          }
        };

        for (const it of mh.quickNav) registerCandidate(it);
        if (Array.isArray(mh.sections)) {
          for (const sec of mh.sections) {
            if (sec && Array.isArray(sec.items)) {
              for (const it of sec.items) registerCandidate(it);
            }
          }
        }
        if (Array.isArray(mh.featured)) {
          for (const it of mh.featured) registerCandidate(it);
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
        const tokens = customTabSpec
          .split(/[,，/|;；]+/)
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        const picked = [];
        const seenIds = new Set();
        for (const tok of tokens) {
          if (tok === "today" || tok === "weekend" || tok === "首页" || tok === "主页") continue;
          const mappedKey = TOP_TAB_ALIASES[tok] || tok;
          const found = topicPool.get(mappedKey) || topicPool.get(tok) || topicPool.get(tok.replace(/\s+/g, "-"));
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
        const origSecLen = mh.sections.length;
        mh.sections = mh.sections.filter((sec) => {
          if (!sec || typeof sec !== "object") return false;
          const st = String(sec.title || "").trim();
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
        if (mh.sections.length !== origSecLen) changed = true;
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

    if (!changed && !isMasthead) return $done({});
    const outHeaders = Object.assign({}, $response.headers || {});
    for (const hk of Object.keys(outHeaders)) {
      const low = hk.toLowerCase();
      if (low === "etag" || low === "content-length" || low === "cache-control" || low === "expires") {
        delete outHeaders[hk];
      }
    }
    outHeaders["cache-control"] = "no-store, no-cache, max-age=0";
    return changed ? $done({ headers: outHeaders, body: JSON.stringify(obj) }) : $done({ headers: outHeaders });
  }

  return $done({});
})();
