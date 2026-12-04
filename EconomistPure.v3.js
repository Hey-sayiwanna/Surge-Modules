// EconomistPure.v3.js — 经济学人 (The Economist) 液态玻璃底栏自由精简、隐藏右上角 Insider、根除灰色广告框、视频秒开与全文+音频解锁脚本 (Hey-sayiwanna)
(() => {
  if (typeof $response === "undefined" || !$response || typeof $response.body !== "string" || $response.body.length < 2) {
    return $done({});
  }
  const rawBody = $response.body;
  const url = ($request && $request.url) || "";

  // 0. 首方广告配置接口双保险秒空
  if (url.includes("/bff/api/") && url.includes("/ads")) {
    return $done({ body: '{"data":{"bsc":[],"abs":[]}}' });
  }

  const args = {
    unlock_entitlements: 1,
    fast_video_start: 1,
    hide_insider: 1,
    keep_tab_weekly: 1,
    keep_tab_podcasts: 1,
    keep_tab_video: 0,
    keep_tab_foryou: 1,
    clean_home_promos: 1,
    hide_games: 0
  };
  const ARG_MAP = {
    "解锁全文与音频": "unlock_entitlements", unlock_entitlements: "unlock_entitlements",
    "加速视频起播": "fast_video_start", fast_video_start: "fast_video_start",
    "隐藏右上角Insider": "hide_insider", hide_insider: "hide_insider",
    "保留底栏Weekly": "keep_tab_weekly", keep_tab_weekly: "keep_tab_weekly",
    "保留底栏Podcasts": "keep_tab_podcasts", keep_tab_podcasts: "keep_tab_podcasts",
    "保留底栏Video": "keep_tab_video", keep_tab_video: "keep_tab_video",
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
        const n = Number(v);
        args[mapped] = Number.isNaN(n) ? args[mapped] : n;
      }
    }
  }

  // 0.5 隐藏右上角 Insider 时本地 0ms 秒空 121KB Insider 节目单预拉取
  if (url.includes("video-api.economist.com/events/insider")) {
    return args.hide_insider ? $done({ body: '{"data":[]}' }) : $done({});
  }

  // 1. Firebase Remote Config：接管底部液态玻璃导航栏 (bottom_navbar_tabs_config)、隐藏右上角视频 Insider、关闭全部灰色广告占位框并开启视频秒开
  if (url.includes("firebaseremoteconfig.googleapis.com") && url.includes("economist-mobile-liskov")) {
    let rc;
    try {
      rc = JSON.parse(rawBody);
    } catch (_) {
      return $done({});
    }
    if (!rc || typeof rc !== "object") return $done({});

    const entries = (rc.entries && typeof rc.entries === "object") ? rc.entries : {};
    const AD_FALSE_KEYS = [
      "ads_articles_enabled",
      "interscroller_ads_enabled",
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
      "permutive_enabled",
      "dv_enabled",
      "eng_ads_dv_abs_enabled",
      "eng_ads_google_analytics_enabled",
      "eng_ads_send_permutive_values_to_tealium_enabled",
      "analytics_airship_enabled",
      "analytics_alchemer_enabled",
      "analytics_tealium_enabled",
      "analytics_brightcove_enabled",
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

    // 底部液态玻璃导航栏按开关动态组装（覆盖 legacy / play / premium 全部分组，Today 常驻作为根视图）
    const customTabs = ["today"];
    if (args.keep_tab_weekly) customTabs.push("weekly");
    if (args.keep_tab_podcasts) customTabs.push("podcasts");
    if (args.keep_tab_video) customTabs.push("video");
    if (args.keep_tab_foryou) customTabs.push("for_you");
    entries.bottom_navbar_tabs_config = JSON.stringify({
      legacy: customTabs,
      play: customTabs,
      premium: customTabs
    });
    entries.for_you_enabled = args.keep_tab_foryou ? "true" : "false";

    // 隐藏首页右上角视频 Insider 按钮及动效光圈
    if (args.hide_insider) {
      entries.insider_enabled = "false";
      entries.insider_featured_home_enabled = "false";
      entries.insider_circular_animation_enabled = "false";
      entries.eng_video_homescreen_enabled = "false";
      entries.featured_video_home_enabled = "false";
      entries.insider_banner = "";
    }

    if (args.unlock_entitlements) {
      entries.free_article_allowance_limit = "9999";
      entries.free_article_allowance_limit_play = "9999";
      entries.regwall_content_enabled = "false";
      entries.regwall_onboarding_enabled = "false";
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
    const curVer = Number(rc.templateVersion);
    rc.templateVersion = String(Number.isFinite(curVer) && curVer > 0 ? curVer + 10 : 10010);

    const outHeaders = Object.assign({}, $response.headers || {});
    delete outHeaders.etag;
    delete outHeaders.ETag;
    delete outHeaders.Etag;
    return $done({ headers: outHeaders, body: JSON.stringify(rc) });
  }

  // 2. 客户端订阅权限与免费阅读额度接口解锁（激活全套 TE.INSIDERDIGITAL 权限并清空 metered 计量墙）
  if (url.includes("/teg/user/entitlements/api/")) {
    if (!args.unlock_entitlements) return $done({});
    const unlocked = {
      economist: {
        active: {
          set_code: "TE.INSIDERDIGITAL",
          fcx: {
            entitlements: [
              "TE.WEB",
              "TE.APP",
              "TE.PODCAST",
              "TE.PODCASTWEB",
              "TE.PODCASTNL",
              "TE.NEWSLETTER",
              "TE.ESPRESSOAPP",
              "TE.ESPRESSOWEB",
              "TE.ESPRESSOPOD",
              "TE.ESPRESSONL",
              "TE.INSIDER",
              "TE.PLAY"
            ],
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

  // 3. GraphQL 核心内容网关：零解析快速直通无广告查询，定向清空广告数组、顶栏 Insider 入口与首页营销栏（保持非 null 结构兼容 Apollo Swift 解码）
  if (url.includes("/cp2-gateway/graphql")) {
    const hasAds = rawBody.includes('"adData"') || rawBody.includes('"sponsor"');
    const isHomepage = url.includes("operationName=FindHomepage") || rawBody.includes('"findHomepage"');
    const isMasthead = Boolean(args.hide_insider) && (url.includes("operationName=FindMasthead") || rawBody.includes('"findMasthead"'));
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
      const isInsiderItem = (it) => {
        if (!it || typeof it !== "object") return false;
        const txt = String(it.text || "");
        const cu = String((it.url && it.url.canonicalUrl) || "");
        return /\binsider\b/i.test(txt) || /\/insider(?:\/|$)/i.test(cu);
      };
      if (Array.isArray(mh.featured)) {
        const nextF = mh.featured.filter((it) => !isInsiderItem(it));
        if (nextF.length !== mh.featured.length) {
          mh.featured = nextF;
          changed = true;
        }
      }
      if (Array.isArray(mh.quickNav)) {
        const nextQ = mh.quickNav.filter((it) => !isInsiderItem(it));
        if (nextQ.length !== mh.quickNav.length) {
          mh.quickNav = nextQ;
          changed = true;
        }
      }
      const outHeaders = Object.assign({}, $response.headers || {});
      delete outHeaders.etag;
      delete outHeaders.ETag;
      delete outHeaders.Etag;
      if (changed) return $done({ headers: outHeaders, body: JSON.stringify(obj) });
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
        if (args.hide_insider && (tn === "FeaturedInsiderEventCollection" || tp === "FEATURED_INSIDER_EVENT")) {
          return false;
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

    return changed ? $done({ body: JSON.stringify(obj) }) : $done({});
  }

  return $done({});
})();
