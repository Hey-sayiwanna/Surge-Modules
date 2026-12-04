// SanlianPure.v6.js — 三联中读去广告、去悬浮残影叉号、完整保留会员页功能仅隐藏到期时间与数字刊全文+音频解锁脚本 (Hey-sayiwanna)
(() => {
  if (typeof $response === "undefined" || !$response || typeof $response.body !== "string" || $response.body.length < 2) {
    return $done({});
  }
  const rawBody = $response.body;
  const url = ($request && $request.url) || "";

  const args = {
    unlock_mag: 1,
    hide_expire: 1,
    clean_mine: 1,
    default_tab: "0",
    keep_recommend: 1,
    keep_youth_news: 1,
    keep_audiobook: 1,
    keep_course: 1,
    keep_podcast: 1,
    keep_youth_zone: 1,
    clean_tabs: 1,
    hide_banner: 1,
    hide_market_tab: 1
  };
  const ARG_MAP = {
    "解锁数字刊全文": "unlock_mag", unlock_mag: "unlock_mag",
    "隐藏到期时间": "hide_expire", hide_expire: "hide_expire",
    "精简我的页": "clean_mine", clean_mine: "clean_mine",
    "默认频道": "default_tab", default_tab: "default_tab",
    "保留推荐": "keep_recommend", keep_recommend: "keep_recommend",
    "保留少年新闻": "keep_youth_news", keep_youth_news: "keep_youth_news",
    "保留听书": "keep_audiobook", keep_audiobook: "keep_audiobook",
    "保留课程": "keep_course", keep_course: "keep_course",
    "保留播客": "keep_podcast", keep_podcast: "keep_podcast",
    "保留青少专区": "keep_youth_zone", keep_youth_zone: "keep_youth_zone",
    "精简顶栏频道": "clean_tabs", "精简营销频道": "clean_tabs", clean_tabs: "clean_tabs",
    "隐藏轮播与金刚区": "hide_banner", hide_banner: "hide_banner",
    "隐藏底栏大促": "hide_market_tab", hide_market_tab: "hide_market_tab"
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
      if (!mapped || (v === "" && mapped !== "default_tab") || v.startsWith("{{{")) continue;
      if (mapped === "default_tab") {
        args.default_tab = v || "0";
      } else {
        const n = Number(v);
        args[mapped] = Number.isNaN(n) ? args[mapped] : n;
      }
    }
  }

  let obj;
  try {
    obj = JSON.parse(rawBody);
  } catch (_) {
    return $done({});
  }
  if (!obj || typeof obj !== "object") return $done({});

  const CACHE_KEY = "SanlianPure_ArticleCache_v1";
  const PROMO_TAB_NAMES = new Set(["训练营", "大会员", "企业版", "活人感", "文明寻踪", "商城", "市集"]);
  const CHANNEL_SWITCH_BY_NAME = {
    "推荐": "keep_recommend",
    "少年新闻": "keep_youth_news",
    "听书": "keep_audiobook",
    "课程": "keep_course",
    "播客": "keep_podcast",
    "青少专区": "keep_youth_zone"
  };

  const finish = () => $done({ body: JSON.stringify(obj) });
  const expText = () => (args.hide_expire ? "" : "2099-12-31");

  function clearExpireFieldsInSubCard(sub) {
    if (!sub || typeof sub !== "object") return;
    for (const k of ["vipExpiration", "expiration", "expireTimeStr", "expireDate", "endTimeStr", "endDate", "validDate"]) {
      if (k in sub && typeof sub[k] === "string") sub[k] = expText();
    }
  }

  function getQueryParam(u, name) {
    const m = u.match(new RegExp("(?:[?&])" + name + "=([^&#]+)"));
    return m && m[1] ? decodeURIComponent(m[1]) : "";
  }

  function readArticleCache() {
    try {
      if (typeof $persistentStore !== "undefined" && $persistentStore && typeof $persistentStore.read === "function") {
        const raw = $persistentStore.read(CACHE_KEY);
        if (raw && raw.length > 2) return JSON.parse(raw);
      }
    } catch (_) {}
    return null;
  }

  function writeArticleCache(entry) {
    try {
      if (typeof $persistentStore !== "undefined" && $persistentStore && typeof $persistentStore.write === "function") {
        $persistentStore.write(JSON.stringify(entry), CACHE_KEY);
      }
    } catch (_) {}
  }

  function fetchLegacyFullArticle(artId, cb) {
    if (!artId || typeof $httpClient === "undefined" || !$httpClient || typeof $httpClient.get !== "function") {
      return cb(null);
    }
    $httpClient.get(
      {
        url: "https://apis.lifeweek.com.cn/article/detail.do?id=" + encodeURIComponent(String(artId)),
        headers: {
          "Accept": "application/json, */*",
          "User-Agent": "zhongdu/10.8.7 (iOS) Alamofire/5.12.2"
        },
        timeout: 5
      },
      (err, _resp, data) => {
        if (err || !data || typeof data !== "string") return cb(null);
        try {
          const parsed = JSON.parse(data);
          const dm = parsed && parsed.model;
          if (dm && typeof dm === "object") {
            const entry = {
              artId: String(artId),
              content: typeof dm.content === "string" ? dm.content : "",
              title: typeof dm.title === "string" ? dm.title : "",
              readTime: typeof dm.readTime === "string" ? dm.readTime : "",
              audioUrl: typeof dm.audio_url === "string" ? dm.audio_url : ""
            };
            if (entry.content.length > 0 || entry.audioUrl.length > 0) {
              writeArticleCache(entry);
            }
            return cb(entry);
          }
        } catch (_) {}
        return cb(null);
      }
    );
  }

  try {
    // 1. 全局基础配置：清空 3 秒开屏海报数组 model.list，彻底删除 IOS_FIVE_AD / IOS_FIVE_TOP_AD（杜绝透明浮窗残留灰色叉号 ×）
    if (url.includes("/api/baseConfig/getIosNewConfig")) {
      if (obj.model && typeof obj.model === "object") {
        if (Array.isArray(obj.model.list)) {
          obj.model.list = [];
        }
        const am = obj.model.allMap;
        if (am && typeof am === "object") {
          delete am.IOS_FIVE_AD;
          delete am.IOS_FIVE_TOP_AD;
          delete am.IOS_MANG_VIP;
          am.IOS_VERSION_UPDATE_SWITCH = "OFF";
          am.IOS_MANDATORY_VERSION_UPDATE_SWITCH = "OFF";
          if (args.clean_mine) {
            am.IOS_AI_SWITCH = "OFF";
            am.IOS_SIFTCARD_SWITCH = "OFF";
            am.IOS_DISTRIBUTION_SWITCH = "OFF";
          }
          am.IOS_ARTICAL_COPY_FUNCTION_CLOSE = '{"type":"0","magazineIdArr":[]}';
          am.IOS_MAGAZINE_SUBSCRIBE__CLOSE = '{"type":"0","magazineIdArr":[],"prompt":""}';
          am.SERVER_MAGAZINE_PROTECTION = "[]";
        }
      }
      return finish();
    }

    // 2. 底部导航栏动态「大促/市集」换皮与悬浮购物车清理
    if (url.includes("/navigation/bottom/search")) {
      if (args.hide_market_tab) {
        obj.model = null;
        obj.resultCode = "FAIL";
        obj.success = false;
      } else if (obj.model && typeof obj.model === "object") {
        obj.model.cartShow = 0;
      }
      return finish();
    }

    // 3. 顶栏频道栏与「设置默认频道」列表净化、按开关删减频道及默认频道锁定
    if (url.includes("/api/cueWord/cueWordList")) {
      const m = obj.model;
      if (m && Array.isArray(m.appBar) && m.appBar.length > 0) {
        const origList = m.appBar;
        const forcedDefault = (args.default_tab && args.default_tab !== "0" && args.default_tab.toLowerCase() !== "auto")
          ? args.default_tab.trim()
          : "";

        let filtered = origList.filter((tab) => {
          if (!tab) return false;
          const name = String(tab.barName || "").trim();
          if (forcedDefault && name === forcedDefault) {
            tab.pic = null;
            return true;
          }
          if (args.clean_tabs) {
            const link = String(tab.linkUrl || "");
            if (
              tab.barType === 15 ||
              tab.barType === 23 ||
              PROMO_TAB_NAMES.has(name) ||
              /(?:xiaoeknow\.com|youzan\.com|enterpriseWebSite)/i.test(link)
            ) {
              return false;
            }
          }
          const switchKey = CHANNEL_SWITCH_BY_NAME[name];
          if (switchKey && !args[switchKey]) {
            return false;
          }
          tab.pic = null;
          return true;
        });

        if (filtered.length === 0) {
          const fallback = origList.find((t) => t && (t.barType === 8 || String(t.barName || "").trim() === "数字刊")) || origList[0];
          if (fallback) {
            fallback.pic = null;
            filtered = [fallback];
          }
        }

        if (forcedDefault) {
          const target = filtered.find((t) => String(t.barName || "").trim() === forcedDefault);
          if (target) {
            for (const t of filtered) t.isSelected = (t === target);
          }
        }
        if (!filtered.some((t) => t.isSelected === true)) {
          const magTab = filtered.find((t) => t.barType === 8 || String(t.barName || "").trim() === "数字刊") || filtered[0];
          if (magTab) magTab.isSelected = true;
        }

        m.appBar = filtered;
      }
      return finish();
    }

    if (url.includes("/api/cueWord/recommend")) {
      const m = obj.model;
      if (m && Array.isArray(m.cueWord)) {
        m.cueWord = m.cueWord.filter((w) => {
          const nm = String((w && w.name) || "");
          return nm && !/(?:会员|大促|双11|双12|特惠|折扣|升级|训练营|礼包)/.test(nm);
        });
      }
      return finish();
    }

    // 4. 首页推荐流净化（去顶部轮播、金刚区、双12卖货通栏与限时折扣促销栏）
    if (url.includes("/api/informationFlow/V1")) {
      const flow = obj.model && obj.model.informationFlow;
      if (flow && Array.isArray(flow.list)) {
        flow.list = flow.list.filter((item) => {
          if (!item) return false;
          const ct = item.cardType;
          const nm = String(item.name || item.title || "");
          if (ct === 9 || ct === 19 || /(?:双11|双12|大促|限时折扣|广告)/.test(nm)) return false;
          if (args.hide_banner && (ct === 16 || ct === 17 || ct === 27)) return false;
          return true;
        });
      }
      return finish();
    }

    // 5. 数字刊首页净化：去广告位/轮播/金刚区/有赞纸刊导购链接，点亮数字刊会员皇冠并隐藏到期日期
    if (url.includes("/api/NewHomepage/magazine")) {
      const m = obj.model;
      if (m && typeof m === "object") {
        if (Array.isArray(m.data)) {
          m.data = m.data.filter((mod) => {
            if (!mod) return false;
            const st = mod.style;
            const nm = String(mod.name || "");
            if (st === 63 || nm.includes("广告")) return false;
            if (args.hide_banner && (st === 34 || st === 39)) return false;
            if (st === 65 && typeof mod.reserve === "string" && mod.reserve.includes("purchasing")) {
              try {
                const tabs = JSON.parse(mod.reserve);
                if (Array.isArray(tabs)) {
                  for (const t of tabs) if (t && typeof t === "object") t.purchasing = "";
                  mod.reserve = JSON.stringify(tabs);
                }
              } catch (_) {}
            }
            return true;
          });
        }
        if (args.unlock_mag) {
          m.userCost = null;
          const expStr = expText();
          if (Array.isArray(m.magazineVipInfo) && m.magazineVipInfo.length > 0) {
            for (const v of m.magazineVipInfo) {
              if (v && typeof v === "object") {
                v.vip = true;
                v.vipValid = true;
                v.vipExpiration = expStr;
              }
            }
          } else {
            m.magazineVipInfo = [{ vipLevel: 6, vip: true, vipValid: true, vipExpiration: expStr }];
          }
        }
      }
      return finish();
    }

    // 6. 账号与会员界面状态：完整保留会员界面与我的页面全部原有功能，仅点亮皇冠并隐藏到期时间
    if (url.includes("/vip/loadMyVipV2")) {
      if (args.unlock_mag && Array.isArray(obj.model)) {
        const expStr = expText();
        let headPic = "";
        let uname = "";
        const seen = new Set();
        const nextList = [];
        for (const v of obj.model) {
          if (!v || typeof v !== "object") continue;
          if (!headPic && v.userHeadPic) headPic = v.userHeadPic;
          if (!uname && v.username) uname = v.username;
          v.vip = true;
          v.vipValid = true;
          v.vipExpiration = expStr;
          seen.add(v.vipLevel);
          nextList.push(v);
        }
        for (const lv of [1, 5, 6]) {
          if (!seen.has(lv)) {
            const item = { vipLevel: lv, vipExpiration: expStr, vip: true, vipValid: true };
            if (headPic) item.userHeadPic = headPic;
            if (uname) item.username = uname;
            nextList.push(item);
          }
        }
        obj.model = nextList;
      } else if (args.hide_expire && Array.isArray(obj.model)) {
        for (const v of obj.model) {
          if (v && typeof v === "object") v.vipExpiration = "";
        }
      }
      return finish();
    }

    if (url.includes("/vip/loadMyVipV3")) {
      if (obj.model && typeof obj.model === "object") {
        if (args.unlock_mag) obj.model.isYearMember = true;
        if (args.hide_expire) {
          clearExpireFieldsInSubCard(obj.model);
          clearExpireFieldsInSubCard(obj.model.digital);
          clearExpireFieldsInSubCard(obj.model.doubleMember);
          clearExpireFieldsInSubCard(obj.model.knowledge);
        }
      }
      return finish();
    }

    if (url.includes("/index/home.do")) {
      const m = obj.model;
      if (m && typeof m === "object") {
        m.msgRed = 0;
        m.buyMsgNum = 0;
        if (args.clean_mine) m.arOpen = false;
        if (args.unlock_mag && m.userInfo && typeof m.userInfo === "object") {
          m.userInfo.isVip = true;
          m.userInfo.userVflag = 1;
        }
      }
      return finish();
    }

    if (url.includes("/user/newindex.do")) {
      const m = obj.model;
      if (m && typeof m === "object") {
        m.msgRed = 0;
        m.followRed = 0;
        if (args.clean_mine) {
          m.exchangeOpen = false;
          m.podcastUpdate = false;
          m.couponNum = 0;
          m.couponNumber = 0;
        }
        if (args.unlock_mag) {
          Object.assign(m, { vip: true, vipValid: true, vipLevel: 5, userVflag: 1, expiration: expText() });
        } else if (args.hide_expire) {
          m.expiration = "";
        }
      }
      return finish();
    }

    // 7. 数字刊期刊目录、往期列表与专栏解锁
    if (url.includes("/api/magazine/detail")) {
      const m = obj.model;
      if (args.unlock_mag && m && typeof m === "object") {
        Object.assign(m, {
          subscribe: 1,
          buySingleMagazine: true,
          feeType: 0,
          expireTime: -2,
          themeResidueTime: 0,
          themeFreeId: 0
        });
        if (m.vipInfo && typeof m.vipInfo === "object") {
          Object.assign(m.vipInfo, { vip: true, vipValid: true, vipExpiration: expText() });
        }
      }
      return finish();
    }

    if (url.includes("/api/magazine/chapterList")) {
      const m = obj.model;
      if (args.unlock_mag && m && typeof m === "object") {
        m.subscribe = 1;
        m.themeResidueTime = 0;
        m.themeFreeId = 0;
      }
      return finish();
    }

    if (url.includes("/api/magazine/getMagazinePastJournalList")) {
      const m = obj.model;
      if (args.unlock_mag && m && Array.isArray(m.list)) {
        for (const j of m.list) {
          if (j && typeof j === "object") {
            j.subscribeState = 1;
            j.feeType = 0;
          }
        }
      }
      return finish();
    }

    if (url.includes("/zhuanlan/zhuanlanV50305.do")) {
      const m = obj.model;
      if (args.unlock_mag && m && typeof m === "object") {
        m.vipValid = true;
        m.zhunalanSubscribe = true;
      }
      return finish();
    }

    // 8. 数字刊单篇详情页（解锁原生遮罩 + 自动回填真人朗读音频 + 预热全文缓存供 WebView 0ms 读取）
    if (url.includes("/api/article/magazineArticleDetail")) {
      const m = obj.model;
      if (!args.unlock_mag || !m || typeof m !== "object") return finish();

      Object.assign(m, { subscribe: 1, feeType: 0, attrib: 0, price: "0", originPrice: 0 });
      if (m.zhuanlan && typeof m.zhuanlan === "object") m.zhuanlan.feeType = 0;
      if (m.vipInfo && typeof m.vipInfo === "object") {
        Object.assign(m.vipInfo, { vip: true, vipValid: true, vipExpiration: expText() });
      }

      const artId = String(m.id || getQueryParam(url, "id") || "");
      if (!artId) return finish();

      const cached = readArticleCache();
      if (cached && cached.artId === artId && cached.content.length > 0) {
        if (!m.audioUrl && cached.audioUrl) m.audioUrl = cached.audioUrl;
        if (Array.isArray(m.songList) && cached.audioUrl) {
          for (const s of m.songList) {
            if (s && String(s.artId) === artId && !s.audio_url) s.audio_url = cached.audioUrl;
          }
        }
        return finish();
      }

      return fetchLegacyFullArticle(artId, (entry) => {
        if (entry && entry.audioUrl) {
          if (!m.audioUrl) m.audioUrl = entry.audioUrl;
          if (Array.isArray(m.songList)) {
            for (const s of m.songList) {
              if (s && String(s.artId) === artId && !s.audio_url) s.audio_url = entry.audioUrl;
            }
          }
        }
        return finish();
      });
    }

    // 9. 数字刊 WebView 正文接口（优先命中本地预热缓存 0ms 注入完整未截断 HTML，未命中则实时拉取旧版接口补齐全文）
    if (url.includes("/app/scribePosition")) {
      const m = obj.model;
      if (!args.unlock_mag || !m || typeof m !== "object") return finish();

      const artId = getQueryParam(url, "artId") || getQueryParam(url, "id");
      if (!artId) return finish();

      const curContent = typeof m.content === "string" ? m.content : "";
      const cached = readArticleCache();
      if (cached && cached.artId === String(artId) && cached.content.length > curContent.length) {
        m.content = cached.content;
        if (!m.title && cached.title) m.title = cached.title;
        if (!m.readTime && cached.readTime) m.readTime = cached.readTime;
        return finish();
      }

      return fetchLegacyFullArticle(artId, (entry) => {
        if (entry && entry.content.length > curContent.length) {
          m.content = entry.content;
          if (!m.title && entry.title) m.title = entry.title;
          if (!m.readTime && entry.readTime) m.readTime = entry.readTime;
        }
        return finish();
      });
    }
  } catch (_) {
    return $done({});
  }

  return finish();
})();
