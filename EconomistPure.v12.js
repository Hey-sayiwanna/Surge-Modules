// EconomistPure.v12.js — 经济学人 (The Economist) 底栏第 3 栏默认改为 Games (支持参数自由切换)、动态补齐 Amplitude vardata 恢复首页你关注的话题与 For you 推荐流 (可开关)、开启全链路视频与右上角 Insider 播放开关及去广告脚本 (Hey-sayiwanna)
(() => {
  const url = (typeof $request !== "undefined" && $request && $request.url) || "";
  const isRequestPhase = typeof $response === "undefined";

  const VALID_THIRD_TABS = new Set(["games", "video", "shorts", "podcasts", "shows"]);
  const TAB_ALIASES = { game: "games", short: "shorts", podcast: "podcasts", show: "shows" };

  const args = {
    third_tab: "games",
    keep_home_foryou: 1,
    unlock_entitlements: 1,
    fast_video_start: 1,
    hide_insider: 0,
    hide_top_subtabs: 0,
    keep_tab_weekly: 1,
    keep_tab_podcasts: 0,
    keep_tab_video: 0,
    keep_tab_foryou: 1,
    clean_home_promos: 1,
    hide_games: 0
  };
  const ARG_MAP = {
    "底栏第3栏": "third_tab", third_tab: "third_tab",
    "保留首页话题推荐": "keep_home_foryou", keep_home_foryou: "keep_home_foryou",
    "解锁全文与音频": "unlock_entitlements", unlock_entitlements: "unlock_entitlements",
    "加速视频起播": "fast_video_start", fast_video_start: "fast_video_start",
    "隐藏右上角Insider": "hide_insider", hide_insider: "hide_insider",
    "隐藏顶部话题栏": "hide_top_subtabs", hide_top_subtabs: "hide_top_subtabs",
    "保留底栏Weekly": "keep_tab_weekly", keep_tab_weekly: "keep_tab_weekly",
    "保留底栏Podcasts": "keep_tab_podcasts", keep_tab_podcasts: "keep_tab_podcasts",
    "保留首页视频栏": "keep_tab_video", "保留底栏Video": "keep_tab_video", keep_tab_video: "keep_tab_video",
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
          const norm = TAB_ALIASES[v.toLowerCase()] || v.toLowerCase();
          if (VALID_THIRD_TABS.has(norm)) args.third_tab = norm;
          else if (norm === "0" || norm === "none") args.third_tab = "";
        } else {
          const n = Number(v);
          args[mapped] = Number.isNaN(n) ? args[mapped] : n;
        }
      }
    }
  }

  const buildNavbarTabs = () => {
    const tabs = ["today"];
    if (args.keep_tab_weekly) tabs.push("weekly");
    if (args.third_tab && !tabs.includes(args.third_tab)) tabs.push(args.third_tab);
    if (args.keep_tab_foryou && !tabs.includes("for_you")) tabs.push("for_you");
    return tabs;
  };

  const SIG_KEY = "EconomistPure_RC_Sig";
  const VER_KEY = "EconomistPure_RC_Ver";
  const TARGET_VER_KEY = "EconomistPure_RC_TargetVer";
  const BASE_VER = 999800;
  const currentSig =
    "v12|" +
    [
      args.third_tab,
      args.keep_home_foryou,
      args.unlock_entitlements,
      args.fast_video_start,
      args.hide_insider,
      args.hide_top_subtabs,
      args.keep_tab_weekly,
      args.keep_tab_podcasts,
      args.keep_tab_video,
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
    // A0. Amplitude Experiment vardata：动态返回完整功能开关 + 4 栏底栏，恢复首页「你关注的话题」与 For you 推荐流并保持气泡清空
    if (url.includes("amplitude.com/") && url.includes("vardata")) {
      const navTabs = buildNavbarTabs();
      const homeTopicsVal = args.keep_home_foryou ? "true" : "false";
      const podCarouselVal = args.keep_tab_podcasts ? "true" : "false";
      const gamesEnabledVal = (!args.hide_games || navTabs.includes("games")) ? "true" : "false";
      const vardata = {
        bottom_navbar_tabs_config: {
          key: "on",
          value: "on",
          payload: {
            legacy: navTabs,
            play: navTabs,
            premium: navTabs
          }
        },
        amplitude_tooltip_whitelist: {
          key: "ios",
          value: "ios",
          metadata: { segmentName: "iOS" },
          payload: { tooltip_list: [] }
        },
        eng_tooltips_enabled: { key: "false", value: "false" },
        tooltip_weekly_enabled: { key: "false", value: "false" },
        ai_summary_tooltip_enabled: { key: "off", metadata: { default: true, segmentName: "All Other Users" } },
        puwilo_api_sync_enabled: { key: "false", value: "false" },
        ads_gam_sponsorship_enabled: { key: "false", value: "false" },
        ads_gam_sponsorship_tealium_analytics_enabled: { key: "false", value: "false" },
        ads_sponsorship_enabled: { key: "false", value: "false" },
        game_items_enabled: { key: gamesEnabledVal, value: gamesEnabledVal },
        home_topics_you_follow_enabled: { key: homeTopicsVal, value: homeTopicsVal },
        for_you_badging_config: {
          key: "treatment",
          value: "treatment",
          metadata: { experimentKey: "exp-1", segmentName: "All Other Users" },
          payload: { dismissDurationHours: 72, enableNewLabel: true, enableRedDot: true }
        },
        for_you_downloads_enabled: { key: "true", value: "true" },
        for_you_downloads_pdf_enabled: { key: "true", value: "true" },
        for_you_feed_b2b_enabled: { key: "true", value: "true" },
        for_you_feed_b2c_enabled: { key: "true", value: "true" },
        for_you_feed_enabled: { key: "true", value: "true" },
        for_you_feed_for_play_enabled: { key: "true", value: "true" },
        for_you_feed_most_popular_enabled: { key: "true", value: "true" },
        for_you_feed_recommended_episodes_enabled: { key: "true", value: "true" },
        for_you_newsletters_enabled: { key: "true", value: "true" },
        for_you_unexpected_reads_app: { key: "treatment", value: "treatment" },
        topic_feed_ordering_app: { key: "treatment-latest-article-published", value: "treatment-latest-article-published" },
        home_play_enabled: { key: "true", value: "true" },
        home_play_podcast_continue_listening_enabled: { key: podCarouselVal, value: podCarouselVal },
        home_podcast_carousel_enabled: { key: podCarouselVal, value: podCarouselVal },
        home_twib_podcast_enabled: { key: "true", value: "true" },
        new_epiosde_teaser_enabled: { key: podCarouselVal, value: podCarouselVal },
        podcasts_bff_enabled: { key: "true", value: "true" },
        podcasts_show_slug_deeplink_enabled: { key: "true", value: "true" },
        twib_2_0_podcast_enabled: { key: "true", value: "true" },
        unified_av_show_page_enabled: { key: "true", value: "true" },
        b2b_pro_enabled: { key: "true", value: "true" },
        replace_liskov_user_agent_enabled: { key: "true", value: "true" },
        play_tier_enabled: {
          key: "cohort-regions",
          value: "cohort-regions",
          payload: {
            regions: ["CAN", "NOR", "DNK", "SWE", "DEU", "AUS", "NZL", "HKG", "CHN", "USA", "GBR", "SGP", "JPN", "TWN", "HK", "CN", "US"]
          }
        }
      };
      return $done({
        response: {
          status: 200,
          headers: {
            "content-type": "application/json; charset=UTF-8",
            "cache-control": "no-store"
          },
          body: JSON.stringify(vardata)
        }
      });
    }
    // A1. Firebase Realtime Config 实时失效流：模块升级或改参数后幂等下发目标模板号触发 0~3s 内重拉，同步完成后返回 3600s 长休眠且不抛错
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
              latestTemplateVersionNumber: String(nextTarget),
              retryIntervalSeconds: 10
            })
          }
        });
      }
      return $done({
        response: {
          status: 200,
          headers: {
            "content-type": "application/json; charset=UTF-8",
            "cache-control": "no-store"
          },
          body: JSON.stringify({
            retryIntervalSeconds: 120
          })
        }
      });
    }

    // A2. 隐藏右上角 Insider 时在请求层直接 0ms 本地秒空（省掉 122KB 跨洋代理往返）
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

  // B0. 首方广告配置接口、Insider 预拉取、PUWILO 短视频续播弹窗过滤与内嵌网页长文去广告样式注入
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
  // B0-1. 剔除 PUWILO (Pick Up Where I Left Off) 中的短视频续播记录，消除「继续看 Shorts」浮动弹窗，100% 保留文章阅读与真人音频朗读进度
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
        if (nextArr.length !== pw.length) return $done({ body: JSON.stringify(nextArr) });
        return $done({});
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
  // B0-2. 内嵌 WebView 交互长文 (www.economist.com/interactive/... 等 SvelteKit 页面) 注入去广告 CSS，彻底消除正文中间 ADVERTISEMENT 灰框
  if (url.includes("://www.economist.com/")) {
    const respHeaders = ($response && $response.headers) || {};
    let ctype = "";
    for (const hk of Object.keys(respHeaders)) {
      if (hk.toLowerCase() === "content-type") {
        ctype = String(respHeaders[hk] || "").toLowerCase();
        break;
      }
    }
    const looksHtml = ctype.includes("text/html") || /^\s*<!doctype html/i.test(rawBody) || rawBody.includes("</head>");
    if (!looksHtml || rawBody.includes('id="ep-noads"')) return $done({});
    const adHideCss = '<style id="ep-noads">[class*="_advert_"],[class*="_adcontainer_"],[class*="_adSlot_"],[class*="_adWrapper_"],[id^="econincontent-"],[id^="econtop-"],[id^="google_ads_"],[data-testid*="advert"],aside[aria-label*="Advert" i]{display:none!important;min-height:0!important;height:0!important;max-height:0!important;margin:0!important;padding:0!important;border:0!important;overflow:hidden!important;visibility:hidden!important}</style>';
    let patchedHtml = rawBody;
    if (patchedHtml.includes("</head>")) {
      patchedHtml = patchedHtml.replace("</head>", adHideCss + "</head>");
    } else if (patchedHtml.includes("</body>")) {
      patchedHtml = patchedHtml.replace("</body>", adHideCss + "</body>");
    } else {
      patchedHtml = adHideCss + patchedHtml;
    }
    const outH = Object.assign({}, respHeaders);
    for (const hk of Object.keys(outH)) {
      if (hk.toLowerCase() === "content-length" || hk.toLowerCase() === "etag") {
        delete outH[hk];
      }
    }
    return $done({ headers: outH, body: patchedHtml });
  }

  // B1. Firebase Remote Config：开启 eng_sub_type_switch_enabled 动态底栏总控、接管 bottom_navbar_tabs_config、隐藏右上角 Insider 并写入全小写 etag 触发 SDK 激活
  if (url.includes("firebaseremoteconfig.googleapis.com") && url.includes("economist-mobile-liskov")) {
    let rc;
    try {
      rc = JSON.parse(rawBody);
    } catch (_) {
      return $done({});
    }
    if (!rc || typeof rc !== "object") return $done({});

    const entries = rc.entries && typeof rc.entries === "object" ? rc.entries : {};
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

    // 核心破局点 1：开启客户端订阅类型动态底栏切换总控开关（官方默认仅对加/丹/挪/瑞四国开放，country_code=hk 默认 false 会锁死在 legacy=true 原生 5 栏）
    // v8（原 v7，未上线）：v5/v6 强开此总开关后，配置已激活但 3 栏、5 栏底栏均被无视；改回 Google 原值 "false"，测试客户端是否只在关闭时才读 legacy 分支
    entries.eng_sub_type_switch_enabled = "false";

    // 与 Amplitude vardata 保持一致动态组装底栏（默认 today / weekly / games / for_you）
    const navTabs = buildNavbarTabs();
    entries.bottom_navbar_tabs_config = JSON.stringify({
      legacy: navTabs,
      play: navTabs,
      premium: navTabs
    });
    entries.for_you_enabled = args.keep_tab_foryou ? "true" : "false";
    entries.for_you_feed_enabled = "true";
    entries.eng_game_items_share_enabled = "true";
    // 保持全链路视频与竖屏播放器、节目页跳转开关全部开启（方便直接从右上角 Insider 或菜单流畅点播视频）
    entries.video_enabled = "true";
    entries.eng_video_homescreen_enabled = "true";
    entries.eng_show_video_control_enabled = "true";
    entries.featured_video_home_enabled = args.keep_tab_video ? "true" : "false";
    entries.show_page_deeplink_enabled = "true";
    entries.vertical_video_deeplink_enabled = "true";
    entries.vertical_video_scrub_enabled = "true";
    entries.vertical_video_share_enabled = "true";
    entries.vertical_video_speed_controls_enabled = "true";
    entries.shorts_in_search_result_enabled = "true";
    entries.video_autoplay_settings_enabled = "true";
    // 关闭短视频续播浮层与引导气泡（不碰播放器开关，不影响音频朗读进度）
    entries.video_puwilo_enabled_home_n_hub = "false";
    entries.puwilo_video_enabled = "false";
    entries.eng_tooltips_enabled = "false";
    entries.tooltip_weekly_enabled = "false";
    entries.ai_summary_tooltip_enabled = "false";
    entries.auto_download_opt_in_prompt_enabled = "false";
    entries.remote_saved_stories_xe_prompt_enabled = "false";

    // 默认去掉播客栏时仅关闭首页推荐播客横条与继续收听推广（不关 show_page_deeplink_enabled，完整保留音视频节目页与文章朗读）
    if (!args.keep_tab_podcasts) {
      entries.featured_podcast_enabled = "false";
      entries.featured_podcast_cue_enabled = "false";
      entries.featured_podcast = "{}";
      entries.podcast_continue_listening_section_enabled = "false";
      entries.podcast_downloads_enabled = "false";
      entries.podcast_season_tabs_enabled = "false";
      entries.eng_podcastV2_enabled = "false";
      entries.podcast_tab_configuration = '{"collection_sort_priority":{},"trailers_to_include":[],"collection_to_exclude":[],"episode_list_page_size":0,"header_background_color":{}}';
    }

    // 默认保留右上角 Insider 视频入口与章节功能（仅关升级购买广告与首页推广横幅）；若手动设隐藏右上角Insider=1 则关闭
    entries.insider_acquisition_purchase_enabled = "false";
    if (args.hide_insider) {
      entries.insider_enabled = "false";
      entries.insider_featured_home_enabled = "false";
      entries.insider_circular_animation_enabled = "false";
      entries.insider_remember_pause_state_enabled = "false";
      entries.insider_video_chapters_enabled = "false";
      entries.insider_hub_faq_enabled = "false";
      entries.insider_gifting_enabled = "false";
      entries.insider_sharing_enabled = "false";
      entries.insider_add_to_calendar_enabled = "false";
      entries.insider_faq = "{}";
      entries.insider_banner = "";
      entries.insider_video_bg_url = "";
    } else {
      entries.insider_enabled = "true";
      entries.insider_video_chapters_enabled = "true";
      entries.insider_remember_pause_state_enabled = "true";
      if (args.clean_home_promos) {
        entries.insider_featured_home_enabled = "false";
      }
    }

    // 可选：隐藏首页顶部横向话题子栏
    if (args.hide_top_subtabs) {
      entries.nested_tabs_home_enabled = "false";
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

    // 核心破局点 2：Firebase iOS SDK 12.4.0 (RCNConfigFetch.m:591) 用 allHeaderFields[@"etag"] 读取全小写键名！
    // 若写成大写 ETag 会导致 latestETag 为 nil、lastETagUpdateTime 恒为 0，致使 activateWithCompletion (FIRRemoteConfig.m:424) 直接跳过不激活！
    const outHeaders = Object.assign({}, $response.headers || {});
    for (const hk of Object.keys(outHeaders)) {
      if (hk.toLowerCase() === "etag" || hk.toLowerCase() === "content-length") {
        delete outHeaders[hk];
      }
    }
    outHeaders.etag = `etag-economist-pure-${finalVer}-${Date.now()}`;
    return $done({ headers: outHeaders, body: JSON.stringify(rc) });
  }

  // B2. 客户端订阅权限与免费阅读额度接口解锁（使用纯净数字版 premium 权限集，不混入 TE.PLAY 以防触发音视频轻享档分支，隐藏 Insider 时同步移除 TE.INSIDER 标记）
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

  // B3. GraphQL 核心内容网关：零解析快速直通无广告文章查询，定向净化首页播客/视频/推广栏、顶栏 Masthead 与内嵌广告槽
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
        if (args.hide_insider && !args.keep_tab_video && (/\b(?:videos?|shorts|films?)\b/i.test(txt) || /\/(?:videos?|shorts|films?)(?:\/|$)/i.test(cu))) return true;
        if (args.hide_games && (/^games$/i.test(txt) || /\/games(?:\/|$)/i.test(cu))) return true;
        return false;
      };
      if (Array.isArray(mh.featured)) {
        const nextF = mh.featured.filter((it) => !shouldDropNavItem(it));
        if (nextF.length !== mh.featured.length) {
          mh.featured = nextF;
          changed = true;
        }
      }
      if (args.hide_top_subtabs && Array.isArray(mh.quickNav) && mh.quickNav.length > 0) {
        mh.quickNav = [];
        changed = true;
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
          if (args.hide_insider && !args.keep_tab_video && /\b(?:videos?|insider)\b/i.test(st)) return false;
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
        if (!args.keep_tab_video) {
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

    if (!changed) return $done({});
    const outHeaders = Object.assign({}, $response.headers || {});
    for (const hk of Object.keys(outHeaders)) {
      if (hk.toLowerCase() === "etag" || hk.toLowerCase() === "content-length") {
        delete outHeaders[hk];
      }
    }
    outHeaders["cache-control"] = "no-store";
    return $done({ headers: outHeaders, body: JSON.stringify(obj) });
  }

  return $done({});
})();
