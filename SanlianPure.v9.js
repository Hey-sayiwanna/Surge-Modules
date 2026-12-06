// SanlianPure.v9.js — 三联中读界面净化、保留原商城图标改「设置」面板与阅读增强脚本 (Hey-sayiwanna)
(() => {
  const url = ($request && $request.url) || "";
  const SETTINGS_KEY = "SanlianPure_Settings_v1";
  const CACHE_KEY = "SanlianPure_ArticleCache_v1";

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

  const PANEL_BOOL_KEYS = [
    "keep_recommend",
    "keep_youth_news",
    "keep_audiobook",
    "keep_course",
    "keep_podcast",
    "keep_youth_zone",
    "clean_tabs",
    "hide_banner",
    "clean_mine"
  ];

  const VALID_DEFAULT_TABS = new Set([
    "0", "数字刊", "推荐", "少年新闻", "听书", "课程", "播客", "青少专区"
  ]);

  const CHANNEL_SWITCH_BY_NAME = {
    "推荐": "keep_recommend",
    "少年新闻": "keep_youth_news",
    "听书": "keep_audiobook",
    "课程": "keep_course",
    "播客": "keep_podcast",
    "青少专区": "keep_youth_zone"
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

  const store = typeof $persistentStore !== "undefined" && $persistentStore ? $persistentStore : null;
  const readStore = (k) => { try { return store && typeof store.read === "function" ? store.read(k) : null; } catch (_) { return null; } };
  const writeStore = (v, k) => { try { if (store && typeof store.write === "function") return store.write(v, k); } catch (_) {} return false; };

  if (typeof $argument === "string" && $argument.length > 0) {
    for (const pair of $argument.split("&")) {
      const eq = pair.indexOf("=");
      if (eq <= 0) continue;
      let k = pair.slice(0, eq).trim();
      let v = pair.slice(eq + 1).trim();
      try { k = decodeURIComponent(k); } catch (_) {}
      try { v = decodeURIComponent(v); } catch (_) {}
      const mapped = ARG_MAP[k];
      if (!mapped || (v === "" && mapped !== "default_tab") || v.startsWith("{{")) continue;
      if (mapped === "default_tab") {
        args.default_tab = v || "0";
      } else {
        const lv = v.toLowerCase();
        if (lv === "false") {
          args[mapped] = 0;
        } else if (lv === "true") {
          args[mapped] = 1;
        } else {
          const n = Number(v);
          if (!Number.isNaN(n)) args[mapped] = n ? 1 : 0;
        }
      }
    }
  }

  let savedPanel = null;
  try {
    const rawSaved = readStore(SETTINGS_KEY);
    if (rawSaved && rawSaved.length > 2) {
      const p = JSON.parse(rawSaved);
      if (p && typeof p === "object") savedPanel = p;
    }
  } catch (_) {
    savedPanel = null;
  }
  if (savedPanel) {
    if (typeof savedPanel.default_tab === "string" && VALID_DEFAULT_TABS.has(savedPanel.default_tab.trim())) {
      args.default_tab = savedPanel.default_tab.trim();
    }
    for (const k of PANEL_BOOL_KEYS) {
      if (k in savedPanel) args[k] = Number(savedPanel[k]) ? 1 : 0;
    }
  }

  // 请求阶段：处理底栏「设置」面板页面与保存/重置（同时兜底拦截原商城根路径，冷启动未刷新前点击同样直达设置页）
  if (typeof $response === "undefined") {
    if (
      /^https?:\/\/(?:ny\.zdline\.cn|apis\.lifeweek\.com\.cn)\/slpure\//.test(url) ||
      /^https?:\/\/apputentnp99646\.h5\.(?:xiaoeknow|xet\.pomoho)\.com\/(?:(?:\?|#|$)|slpure\/)/.test(url)
    ) {
      return renderSettingsPanel();
    }
    return $done({});
  }

  function renderSettingsPanel() {
    const method = String(($request && $request.method) || "GET").toUpperCase();
    const reply = (status, ct, b) =>
      $done({
        response: {
          status,
          headers: {
            "Content-Type": ct,
            "Cache-Control": "no-store, no-cache, must-revalidate"
          },
          body: b
        }
      });

    if (/\/slpure\/save(?:[/?#]|$)/.test(url) && method === "POST") {
      let inc;
      try { inc = JSON.parse(($request && $request.body) || "{}"); } catch (_) { return reply(400, "application/json; charset=utf-8", '{"ok":false}'); }
      if (!inc || typeof inc !== "object") return reply(400, "application/json; charset=utf-8", '{"ok":false}');
      const next = {};
      const dt = typeof inc.default_tab === "string" ? inc.default_tab.trim() : "0";
      next.default_tab = VALID_DEFAULT_TABS.has(dt) ? dt : "0";
      for (const k of PANEL_BOOL_KEYS) {
        next[k] = k in inc ? (Number(inc[k]) ? 1 : 0) : 1;
      }
      const reqKey = CHANNEL_SWITCH_BY_NAME[next.default_tab];
      if (reqKey) next[reqKey] = 1;
      writeStore(JSON.stringify(next), SETTINGS_KEY);
      return reply(200, "application/json; charset=utf-8", '{"ok":true}');
    }

    if (/\/slpure\/reset(?:[/?#]|$)/.test(url)) {
      writeStore("", SETTINGS_KEY);
      return reply(200, "application/json; charset=utf-8", '{"ok":true}');
    }

    const TABS = [
      { v: "0", n: "跟随App" },
      { v: "数字刊", n: "数字刊" },
      { v: "推荐", n: "推荐" },
      { v: "少年新闻", n: "少年新闻" },
      { v: "听书", n: "听书" },
      { v: "课程", n: "课程" },
      { v: "播客", n: "播客" },
      { v: "青少专区", n: "青少专区" }
    ];
    const CH_ITEMS = [
      { k: "keep_recommend", n: "保留「推荐」", ch: "推荐" },
      { k: "keep_youth_news", n: "保留「少年新闻」", ch: "少年新闻" },
      { k: "keep_audiobook", n: "保留「听书」", ch: "听书" },
      { k: "keep_course", n: "保留「课程」", ch: "课程" },
      { k: "keep_podcast", n: "保留「播客」", ch: "播客" },
      { k: "keep_youth_zone", n: "保留「青少专区」", ch: "青少专区" }
    ];
    const UI_ITEMS = [
      { k: "clean_tabs", n: "精简顶栏营销入口", d: "剔除训练营、大会员、企业版、活人感、文明寻踪及频道花哨底图" },
      { k: "hide_banner", n: "隐藏轮播与金刚区", d: "去掉推荐页与数字刊页顶部的轮播横幅、图标排及促销栏" },
      { k: "clean_mine", n: "精简「我的」页面", d: "关闭「Hi~ Ai速读」横幅及礼品卡、推广分销、兑换红点等服务端推广项" }
    ];

    const cur = { default_tab: args.default_tab };
    for (const k of PANEL_BOOL_KEYS) cur[k] = args[k] ? 1 : 0;
    const payload = JSON.stringify({ tabs: TABS, chItems: CH_ITEMS, uiItems: UI_ITEMS, cur, saved: !!savedPanel }).replace(/</g, "\\u003c");

    const html =
      '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">' +
      '<title>去广告设置</title><style>' +
      ':root{--bg:#f2f2f7;--card:#fff;--fg:#1c1c1e;--sub:#8e8e93;--line:#e5e5ea;--pill:#f2f2f7;--acc:#5b578e;--sel:#5b578e;--selFg:#fff}' +
      '@media(prefers-color-scheme:dark){:root{--bg:#000;--card:#1c1c1e;--fg:#f2f2f7;--sub:#98989f;--line:#38383a;--pill:#2c2c2e;--acc:#7b76b8;--sel:#7b76b8;--selFg:#fff}}' +
      '*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}' +
      'body{margin:0;background:var(--bg);color:var(--fg);font:16px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;padding:calc(12px + env(safe-area-inset-top,0px)) 16px calc(98px + env(safe-area-inset-bottom,0px))}' +
      '.hd{display:flex;align-items:baseline;justify-content:space-between;margin:2px 4px 10px}.hd b{font-size:20px;font-weight:700}.hd span{font-size:12px;color:var(--sub)}' +
      '.sec{font-size:13px;color:var(--sub);margin:14px 4px 7px}' +
      '.card{background:var(--card);border-radius:12px;overflow:hidden}' +
      '.chips{display:flex;flex-wrap:wrap;gap:8px;padding:13px 14px 10px}' +
      '.chip{padding:7px 12px;border-radius:8px;background:var(--pill);color:var(--fg);font-size:13px;border:1px solid transparent;user-select:none;cursor:pointer}' +
      '.chip.on{background:var(--sel);color:var(--selFg);font-weight:600}' +
      '.cap{font-size:12px;color:var(--sub);padding:0 14px 12px;line-height:1.45}' +
      '.row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;border-top:.5px solid var(--line)}.row:first-child{border-top:0}' +
      '.t{font-size:16px;line-height:1.3}.d{font-size:12px;color:var(--sub);margin-top:3px;line-height:1.4}' +
      '.sw{position:relative;width:51px;height:31px;flex:none}.sw input{display:none}' +
      '.sw i{position:absolute;inset:0;border-radius:31px;background:var(--line);transition:background .15s}' +
      '.sw i:after{content:"";position:absolute;left:2px;top:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.22);transition:transform .15s}' +
      '.sw input:checked+i{background:#34c759}.sw input:checked+i:after{transform:translateX(20px)}' +
      '.note{font-size:12px;color:var(--sub);margin:10px 4px;line-height:1.5}' +
      '.bar{position:fixed;left:0;right:0;bottom:0;display:flex;gap:10px;padding:10px 16px calc(12px + env(safe-area-inset-bottom,0px));background:var(--bg);border-top:.5px solid var(--line)}' +
      '.bar button{flex:1;height:46px;border:0;border-radius:12px;font-size:16px;font-weight:600;cursor:pointer}' +
      '.reset{background:var(--card);color:var(--fg)}.save{background:var(--acc);color:#fff}' +
      '#toast{position:fixed;left:50%;top:42%;transform:translateX(-50%);background:rgba(0,0,0,.82);color:#fff;padding:10px 18px;border-radius:10px;font-size:14px;display:none;z-index:99;white-space:nowrap}' +
      '</style></head><body>' +
      '<div class="hd"><b>去广告设置</b><span id="src"></span></div>' +
      '<div class="sec">启动默认频道</div>' +
      '<div class="card"><div class="chips" id="tabs"></div><div class="cap">选「跟随App」时沿用三联中读「我的 → 右上角设置 → 设置默认频道」的选择；选具体频道则每次冷启动直达该栏。</div></div>' +
      '<div class="sec">首页顶栏保留频道（「数字刊」常驻保留）</div>' +
      '<div class="card" id="chBox"></div>' +
      '<div class="sec">界面与推广精简</div>' +
      '<div class="card" id="uiBox"></div>' +
      '<div class="note">开屏广告、弹窗、悬浮残影叉号、底栏大促商城与有赞带货一直自动去除；模块顶部两个基础参数保留在 Surge 模块「编辑参数」里。点「保存」后把三联中读从后台划掉重新打开生效。</div>' +
      '<div class="bar"><button type="button" class="reset" id="reset">恢复默认</button><button type="button" class="save" id="save">保存</button></div>' +
      '<div id="toast"></div>' +
      '<script>var D=' + payload + ',S={default_tab:D.cur.default_tab||"0"},CB={};' +
      'D.chItems.concat(D.uiItems).forEach(function(it){S[it.k]=D.cur[it.k]?1:0});' +
      'var srcEl=document.getElementById("src");srcEl.textContent=D.saved?"已保存自定义":"默认设置";' +
      'var tabsEl=document.getElementById("tabs");' +
      'function renderTabs(){tabsEl.innerHTML="";D.tabs.forEach(function(tb){var el=document.createElement("div");el.className="chip"+(S.default_tab===tb.v?" on":"");el.textContent=tb.n;el.onclick=function(){S.default_tab=tb.v;D.chItems.forEach(function(ci){if(ci.ch===tb.v){S[ci.k]=1;if(CB[ci.k])CB[ci.k].checked=true}});renderTabs()};tabsEl.appendChild(el)})}' +
      'function buildRows(boxId,list){var box=document.getElementById(boxId);list.forEach(function(it){var r=document.createElement("div");r.className="row";var left=document.createElement("div");var t=document.createElement("div");t.className="t";t.textContent=it.n;left.appendChild(t);if(it.d){var d=document.createElement("div");d.className="d";d.textContent=it.d;left.appendChild(d)}r.appendChild(left);var lb=document.createElement("label");lb.className="sw";var cb=document.createElement("input");cb.type="checkbox";cb.checked=!!S[it.k];CB[it.k]=cb;cb.onchange=function(){if(!cb.checked&&it.ch&&S.default_tab===it.ch){S.default_tab="0";renderTabs()}S[it.k]=cb.checked?1:0};lb.appendChild(cb);lb.appendChild(document.createElement("i"));r.appendChild(lb);box.appendChild(r)})}' +
      'renderTabs();buildRows("chBox",D.chItems);buildRows("uiBox",D.uiItems);' +
      'function toast(m){var t=document.getElementById("toast");t.textContent=m;t.style.display="block";setTimeout(function(){t.style.display="none"},1700)}' +
      'document.getElementById("save").onclick=function(){fetch("/slpure/save",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(S)}).then(function(r){return r.json()}).then(function(j){toast(j.ok?"已保存，划掉三联中读重开生效":"保存失败");if(j.ok)srcEl.textContent="已保存自定义"}).catch(function(){toast("保存失败：Surge 未接住请求")})};' +
      'var armed=0;document.getElementById("reset").onclick=function(){var b=this;if(!armed){armed=1;b.textContent="再点一次确认";setTimeout(function(){armed=0;b.textContent="恢复默认"},2500);return}fetch("/slpure/reset",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"}).then(function(){toast("已恢复默认设置");setTimeout(function(){location.reload()},800)})};' +
      '</script></body></html>';

    return reply(200, "text/html; charset=utf-8", html);
  }

  if (!$response || typeof $response.body !== "string" || $response.body.length < 2) {
    return $done({});
  }
  const rawBody = $response.body;
  let obj;
  try {
    obj = JSON.parse(rawBody);
  } catch (_) {
    return $done({});
  }
  if (!obj || typeof obj !== "object") return $done({});

  const PROMO_TAB_NAMES = new Set(["训练营", "大会员", "企业版", "活人感", "文明寻踪", "商城", "市集"]);
  const expText = () => (args.hide_expire ? "" : "2099-12-31");

  function finish(stripCache) {
    if (!stripCache) return $done({ body: JSON.stringify(obj) });
    const hdrs = Object.assign({}, ($response && $response.headers) || {});
    for (const hk of Object.keys(hdrs)) {
      if (/^(?:etag|last-modified|cache-control)$/i.test(hk)) delete hdrs[hk];
    }
    hdrs["Cache-Control"] = "no-store";
    return $done({ headers: hdrs, body: JSON.stringify(obj) });
  }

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
    const raw = readStore(CACHE_KEY);
    if (!raw || raw.length <= 2) return null;
    try { return JSON.parse(raw); } catch (_) { return null; }
  }

  function writeArticleCache(entry) {
    writeStore(JSON.stringify(entry), CACHE_KEY);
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
            if (entry.content.length > 0 || entry.audioUrl.length > 0) writeArticleCache(entry);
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

    // 2. 底部导航栏第 2 格保留原「商城」购物袋图标，仅将名称改为「设置」并指向去广告设置面板
    if (url.includes("/navigation/bottom/search")) {
      obj.model = {
        id: 1,
        name: "设置",
        routineDefaultIcon: "https://ny.zdline.cn/slpure/mall_light.png",
        routineDefaultFont: "#87868B",
        routineSelectedIcon: "https://ny.zdline.cn/slpure/mall_light_sel.png",
        routineSelectedFont: "#555184",
        darkDefaultIcon: "https://ny.zdline.cn/slpure/mall_dark.png",
        darkDefaultFont: "#677285",
        darkSelectedIcon: "https://ny.zdline.cn/slpure/mall_dark_sel.png",
        darkSelectedFont: "#8E8AC8",
        linkUrl: "https://ny.zdline.cn/slpure/settings",
        alternateField: "",
        cartShow: 0,
        userRegist: 0
      };
      obj.resultCode = "SUCCESS";
      obj.resultCodeBean = "SUCCESS";
      obj.resultMsg = "操作成功！";
      obj.success = true;
      return finish(true);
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
      return finish(true);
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
        if (args.unlock_mag || args.hide_expire) {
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
