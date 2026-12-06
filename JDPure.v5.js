// JDPure.v5.js — 京东 16.2+ 界面精简与无损去广告脚本 (Hey-sayiwanna)
// v5 更新：按 16.2.0 真实抓包重写首页 / 底栏 / 我的 / 消息页净化：底栏读 readCustomSurfaceList、首页顶栏读 multipleTabs、右上角轮播读 promotionTabs、
//          金刚区读 dynamicIcon（支持自定义保留哪些图标及顺序）、我的页钱包栏是 simpleCardFloorTN、消息页顶部图标读 queryMessagesV1326.topTabList
// v4 更新：修复 uniformRecommend 半屏红包商详页/凑单页空白与无 fid 场景误清图片隐患；新增流内广告卡/问卷卡剥离、订单种草与支付完成页抽奖广告楼层净化
(() => {
  if (typeof $response === "undefined" || !$response || typeof $response.body !== "string" || $response.body.length < 10) {
    return $done({});
  }
  const rawBody = $response.body;
  const firstChar = rawBody.trimStart().charAt(0);
  if (firstChar !== "{" && firstChar !== "[") return $done({});

  const url = ($request && $request.url) || "";
  const fidMatch = url.match(/[?&]functionId=([^&#]+)/);
  const fid = fidMatch ? decodeURIComponent(fidMatch[1]) : "";

  const TARGET_FID_RE = /^(?:basicConfig|start|navigation\w*|getNavigation\w*|welcomeHome|homePage\w*|personinfoBusiness|myOrderInfo|deliverLayer|orderTrackBusiness|getTabHomeInfo|queryFloorDataForColor|hours_home|wmHome|dp\w*|dianping\w*|uniformRecommend\w*|payFinish\w*|getPayFinish\w*|readCustomSurfaceList|queryMessages\w*)$/;
  if (fid && !TARGET_FID_RE.test(fid)) {
    return $done({});
  }
  if (
    !fid &&
    (url.includes("api.m.jd.com") || url.includes("api-ai.jd.com")) &&
    !rawBody.includes('"JDHttpToolKit"') &&
    !rawBody.includes('"JDTabBar"') &&
    !rawBody.includes('"floorList"') &&
    !rawBody.includes('"floors"') &&
    !rawBody.includes('"tabList"') &&
    !rawBody.includes('"showTimesDaily"') &&
    !rawBody.includes('"nodes"') &&
    !rawBody.includes('"wareInfoList"') &&
    !rawBody.includes('"pay_finish_')
  ) {
    return $done({});
  }

  // 1. 参数解析
  const args = {
    clean_bottom: 1,
    keep_msg_tab: 1,
    clean_top_tabs: 1,
    clean_sub_cats: 1,
    hide_kingkong: 1,
    clean_mine: 1,
    hide_wallet_game: 1,
    clean_waimai: 1,
    top_tabs_keep: "特价+首页+新品",
    home_icons: "京东服务+京东快递+京东超市+充值中心+手机数码+看病买药+京东家政+京东生鲜+京东到家+全部频道",
    hide_home_promo: 1,
    home_no_waimai: 1,
    msg_no_promo: 1,
    msg_no_rec: 1
  };
  const ARG_MAP = {
    "底栏去逛与秒送": "clean_bottom", "底栏去逛": "clean_bottom", clean_bottom: "clean_bottom",
    "底栏保留消息": "keep_msg_tab", keep_msg_tab: "keep_msg_tab",
    "精简首页顶栏": "clean_top_tabs", clean_top_tabs: "clean_top_tabs",
    "精简首页分类栏": "clean_sub_cats", clean_sub_cats: "clean_sub_cats",
    "隐藏首页金刚区": "hide_kingkong", hide_kingkong: "hide_kingkong",
    "精简我的页": "clean_mine", clean_mine: "clean_mine",
    "隐藏我的钱包与游戏栏": "hide_wallet_game", hide_wallet_game: "hide_wallet_game",
    "精简秒送外卖页": "clean_waimai", clean_waimai: "clean_waimai",
    "首页顶栏保留": "top_tabs_keep", top_tabs_keep: "top_tabs_keep",
    "首页图标": "home_icons", home_icons: "home_icons",
    "隐藏首页活动": "hide_home_promo", hide_home_promo: "hide_home_promo",
    "首页去外卖": "home_no_waimai", home_no_waimai: "home_no_waimai",
    "消息页去优惠互动": "msg_no_promo", msg_no_promo: "msg_no_promo",
    "消息页去底部推荐": "msg_no_rec", msg_no_rec: "msg_no_rec"
  };
  // 名单参数：用 + 分隔（模块参数里不能用英文逗号），也兼容 、 ， | 空格
  const splitNames = (v) => String(v == null ? "" : v).split(/[+|、，,\s]+/).map((s) => s.trim()).filter(Boolean);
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
        args[mapped] = Number.isNaN(n) ? v : n;
      }
    }
  }

  function isExplicitAdItem(it) {
    if (!it || typeof it !== "object") return false;
    if (it.isAd === 1 || it.isAd === true || it.isAd === "1") return true;
    if (it.adFlag === 1 || it.adFlag === true || it.adFlag === "1") return true;
    if (Boolean(it.ad_info) || Boolean(it.advertInfo) || Boolean(it.adInfo) || Boolean(it.adSource)) return true;
    if (typeof it.clickUrl === "string" && /(?:jzt|img-x|c-nfa|cm|bdsp(?:-x)?|dsp-x)\.jd\.com|ad\.3\.cn/i.test(it.clickUrl)) {
      return true;
    }
    const tpl = String(it.templateId || it.mId || it.refId || it.floorType || it.moduleId || "").trim();
    if (/^(?:recommend_surveyPositive|recommend_surveyProfile|recommend_JDUR_interactive|recommend_ad_\w+)$/i.test(tpl)) {
      return true;
    }
    return false;
  }

  try {
    const obj = JSON.parse(rawBody);
    if (!obj || typeof obj !== "object") return $done({});
    let modified = false;

    // 2. 全局底层配置 basicConfig（兼容 16.2+ 根路径 POST 无 query 参数形态）
    if (fid === "basicConfig" || (obj.data && (obj.data.JDHttpToolKit || obj.data.JDTabBar))) {
      const d = obj.data;
      if (d && typeof d === "object") {
        if (d.JDHttpToolKit) {
          if (d.JDHttpToolKit.httpdns) {
            d.JDHttpToolKit.httpdns.httpdns = "0";
            d.JDHttpToolKit.httpdns.dnsvip = "";
          }
          if (d.JDHttpToolKit.dnsvipV6) d.JDHttpToolKit.dnsvipV6.dnsvip_v6 = "";
          modified = true;
        }
        // 关闭端到端加密开关与 React 独立 DNS，保持标准 HTTPS JSON 明文可净化
        if (d.JDFoundationConfig) {
          if (d.JDFoundationConfig.NetworkConfig) {
            d.JDFoundationConfig.NetworkConfig.encryptTransmission = "0";
            d.JDFoundationConfig.NetworkConfig.encryptFailedThreshold = 1;
          }
          if (d.JDFoundationConfig.PhcEngineConfig) {
            d.JDFoundationConfig.PhcEngineConfig.phcEngineConfig = "0";
          }
          modified = true;
        }
        if (d.JDReact && d.JDReact.JDReactDNS) {
          d.JDReact.JDReactDNS.switch = "0";
          modified = true;
        }
        if (d.JDCart && d.JDCart.requestEncryption) {
          d.JDCart.requestEncryption.isRequestBodyEncrypt = "0";
          modified = true;
        }
        if (d.JDSearch && d.JDSearch.couponEncryptBodySwitcher) {
          d.JDSearch.couponEncryptBodySwitcher.shouldOpenEncrypt = "0";
          modified = true;
        }
        if (d.JDMyJd && d.JDMyJd.recommendPreloadSwitchV15110) {
          d.JDMyJd.recommendPreloadSwitchV15110.value = "0";
          modified = true;
        }
        if (args.clean_bottom && d.JDTabBar) {
          if (d.JDTabBar.ConfigCenter) d.JDTabBar.ConfigCenter.needRequest = "1";
          if (d.JDTabBar.TabbarConfig) d.JDTabBar.TabbarConfig.enableBackup = "0";
          modified = true;
        }
        if (d.JDMessage) {
          if (d.JDMessage.socketmonitor) {
            d.JDMessage.socketmonitor.isSocketEstablishedAhead = 0;
            d.JDMessage.socketmonitor.isSocketReport = 0;
          }
          if (d.JDMessage.pushguide) {
            d.JDMessage.pushguide.popUpTimes = "0";
            d.JDMessage.pushguide.requestTimes = "0";
            d.JDMessage.pushguide.pushDialogStyle4 = "0";
          }
          modified = true;
        }
        if (d.JDXView) {
          if (d.JDXView.TejiaTabTip && d.JDXView.TejiaTabTip.config) {
            d.JDXView.TejiaTabTip.config.disable = true;
          }
          if (d.JDXView.xviewLaunchReqOptA2) {
            d.JDXView.xviewLaunchReqOptA2.close = 1;
          }
          modified = true;
        }
      }
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }

    // 3. 开屏广告 (start) —— 无 fid 时严格校验开屏特征字段，绝不误清商详/评价页 images 数组
    if (fid === "start" || (!fid && Array.isArray(obj.images) && ("showTimesDaily" in obj || "countdown" in obj || "skipText" in obj))) {
      if (Array.isArray(obj.images) && obj.images.length > 0) {
        obj.images = [];
        modified = true;
      }
      if (fid === "start" && Array.isArray(obj.data) && obj.data.length > 0) {
        obj.data = [];
        modified = true;
      }
      if ("showTimesDaily" in obj && obj.showTimesDaily !== 0) {
        obj.showTimesDaily = 0;
        modified = true;
      }
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }

    // 4. 通用推荐接口 uniformRecommend*（承载 0.01 元红包半屏商详页 recommend_jdur_mini_product_page、优惠换购与凑单流）
    // 仅在消息中心底部推荐流且开启「精简我的页」时清空；商详半屏页与凑单页完整保留真实商品，仅手术式剔除带明确商业标记的广告卡与问卷卡
    if (/^uniformRecommend/i.test(fid) || (!fid && (Array.isArray(obj.wareInfoList) || (obj.result && Array.isArray(obj.result.wareInfoList))))) {
      if (args.clean_mine && /[?&]appid=MessageCenter(?:&|$)/i.test(url)) {
        return $done({
          body: JSON.stringify({
            code: "0",
            hasNext: false,
            wareInfoList: [],
            floors: [],
            data: [],
            list: []
          })
        });
      }
      // v5：消息页底部「推荐 / AI推荐」抽屉 = functionId 正好是 uniformRecommend 且带 interactiveTab（请求体里 source=101，响应脚本读不到请求体，只能按响应特征判断）
      if (args.msg_no_rec && fid === "uniformRecommend" && obj.interactiveTab && typeof obj.interactiveTab === "object" && Array.isArray(obj.tabs)) {
        obj.wareInfoList = [];
        obj.tabs = [];
        delete obj.interactiveTab;
        obj.hasNext = false;
        return $done({ body: JSON.stringify(obj) });
      }
      const isHomeFeed = fid === "uniformRecommend9";
      const filterRecList = (arr) => {
        if (!Array.isArray(arr) || arr.length === 0) return arr;
        const kept = arr.filter((it) => {
          if (isExplicitAdItem(it)) return false;
          if (it && (it.isMonetized === true || it.isMonetized === "true" || it.isMonetized === "True")) return false;
          if (isHomeFeed && it) {
            // 首页推荐流：itemType 66 = 直播间卡片；isStoreGoods=1 = 秒送外卖门店商品（炸鸡、汉堡等）
            if (args.hide_home_promo && String(it.itemType) === "66") return false;
            if (args.home_no_waimai && String(it.isStoreGoods) === "1") return false;
          }
          return true;
        });
        if (kept.length !== arr.length) modified = true;
        return kept;
      };
      if (Array.isArray(obj.wareInfoList)) obj.wareInfoList = filterRecList(obj.wareInfoList);
      if (Array.isArray(obj.data)) obj.data = filterRecList(obj.data);
      if (Array.isArray(obj.list)) obj.list = filterRecList(obj.list);
      if (Array.isArray(obj.floors)) obj.floors = filterRecList(obj.floors);
      if (obj.result && typeof obj.result === "object") {
        if (Array.isArray(obj.result)) {
          obj.result = filterRecList(obj.result);
        } else {
          if (Array.isArray(obj.result.wareInfoList)) obj.result.wareInfoList = filterRecList(obj.result.wareInfoList);
          if (Array.isArray(obj.result.list)) obj.result.list = filterRecList(obj.result.list);
          if (Array.isArray(obj.result.data)) obj.result.data = filterRecList(obj.result.data);
        }
      }
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }

    // 5a. v5 底栏：readCustomSurfaceList.result.modeMap.{normal,dark,...}.navigationAll（functionId: index/find/messagenew/cart/home）
    if (fid === "readCustomSurfaceList" || (!fid && obj.result && obj.result.modeMap && obj.result.navigationOrder)) {
      const r = obj.result;
      if (r && r.modeMap && typeof r.modeMap === "object") {
        const drop = new Set();
        if (args.clean_bottom) drop.add("find");
        if (!args.keep_msg_tab) drop.add("messagenew");
        if (drop.size > 0) {
          for (const mode of Object.keys(r.modeMap)) {
            const m = r.modeMap[mode];
            if (!m || !Array.isArray(m.navigationAll)) continue;
            const kept = m.navigationAll.filter((n) => !(n && drop.has(String(n.functionId))));
            if (kept.length >= 2 && kept.length !== m.navigationAll.length) {
              kept.forEach((n, i) => { n.position = i + 1; });
              m.navigationAll = kept;
              modified = true;
            }
          }
          if (typeof r.navigationOrder === "string") {
            const order = r.navigationOrder.split(",").filter((x) => !drop.has(x.trim()));
            if (order.length >= 2) { r.navigationOrder = order.join(","); modified = true; }
          }
          if (typeof r.paramValues === "string") {
            const pv = r.paramValues.split("_").filter((x) => !(drop.has("find") && x === "Discover") && !(drop.has("messagenew") && x === "MessageNew"));
            if (pv.length >= 2) { r.paramValues = pv.join("_"); modified = true; }
          }
        }
      }
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }

    // 5b. v5 消息页顶部图标：queryMessagesV1326.topTabList（tabName: CService 会话 / Logistics 物流 / Notification 提醒 / Promotion 优惠 / Interact 互动）
    if (/^queryMessages/.test(fid) || (!fid && Array.isArray(obj.topTabList) && obj.taroConfig)) {
      if (args.msg_no_promo && Array.isArray(obj.topTabList)) {
        const kept = obj.topTabList.filter((x) => !(x && /^(?:Promotion|Interact)$/.test(String(x.tabName))));
        if (kept.length >= 1 && kept.length !== obj.topTabList.length) { obj.topTabList = kept; modified = true; }
      }
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }

    // 5. 底部导航栏精简 (navigation / navigationAll / bottomTabs)
    function filterBottomTabArray(arr) {
      if (!Array.isArray(arr) || arr.length < 3) return arr;
      const dropRe = /^(?:finder|discover|guang|newProduct|hourlyGo|miaosong|jddj|nearby|live|video|逛|发现|新品|秒送|附近|直播)$/i;
      const msgRe = /^(?:message|msg|dongdong|消息)$/i;
      const kept = arr
        .filter((item) => {
          if (!item || typeof item !== "object") return false;
          const tags = [item.functionId, item.tabId, item.code, item.type, item.lableName, item.labelName, item.name, item.title]
            .filter(Boolean)
            .map((s) => String(s).trim());
          if (args.clean_bottom && tags.some((t) => dropRe.test(t))) return false;
          if (!args.keep_msg_tab && tags.some((t) => msgRe.test(t))) return false;
          return true;
        })
        .map((item) => {
          const copy = Object.assign({}, item);
          for (const bk of ["iconLabel", "bubble", "bubbleInfo", "lottie", "lottieUrl", "marketingLottie", "redDot", "tagText", "cornerTitle"]) {
            delete copy[bk];
          }
          return copy;
        });
      return kept.length >= 2 ? kept : arr;
    }

    if (/^(?:navigation\w*|getNavigation\w*)$/.test(fid) || (!fid && obj.data && Array.isArray(obj.data.nodes) && !obj.floors && !obj.floorList)) {
      if (Array.isArray(obj.nodes)) { obj.nodes = filterBottomTabArray(obj.nodes); modified = true; }
      if (obj.data && Array.isArray(obj.data.nodes)) { obj.data.nodes = filterBottomTabArray(obj.data.nodes); modified = true; }
      if (obj.data && Array.isArray(obj.data.navigationList)) { obj.data.navigationList = filterBottomTabArray(obj.data.navigationList); modified = true; }
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }

    // 6. 首页精简 (welcomeHome / homePageV9)
    if (fid === "welcomeHome" || /^homePage/i.test(fid) || Array.isArray(obj.floorList)) {
      // v5-1 首页顶栏（特价 / 首页 / 秒送 / 新品）：multipleTabs.content.data[].tabName，按「首页顶栏保留」名单过滤，「首页」永远保留
      if (obj.multipleTabs && obj.multipleTabs.content && Array.isArray(obj.multipleTabs.content.data)) {
        const keepTabs = new Set(splitNames(args.top_tabs_keep));
        keepTabs.add("首页");
        const tabs = obj.multipleTabs.content.data;
        const kept = tabs.filter((tb) => tb && (keepTabs.has(String(tb.tabName || "").trim()) || String(tb.tabType) === "0"));
        if (kept.length >= 1 && kept.length !== tabs.length) { obj.multipleTabs.content.data = kept; modified = true; }
      }
      // v5-2 右上角轮播活动（抽免单惊喜 / 超级补贴日 / 巅峰秒杀）= promotionTabs；往下滑出现的活动日历引导 = calender
      if (args.hide_home_promo) {
        for (const pk of ["promotionTabs", "calender"]) {
          if (pk in obj) { delete obj[pk]; modified = true; }
        }
      }
      if (Array.isArray(obj.floorList)) {
        const iconNames = splitNames(args.home_icons);
        const out = [];
        for (const fl of obj.floorList) {
          if (!fl || typeof fl !== "object") continue;
          const ft = String(fl.type || "");
          // v5-3 首页活动卡片：国家补贴×超级补贴、品质生活（秒送/外卖）、9.9 包邮、直播低价、学生专区、限时好券等都是 type=hybrid
          if (args.hide_home_promo && ft === "hybrid") { modified = true; continue; }
          // v5-4 金刚区（搜索框下面的图标）= type=dynamicIcon，content.data[].name；按「首页图标」名单保留并按名单顺序排列
          if (ft === "dynamicIcon" && fl.content && Array.isArray(fl.content.data) && iconNames.length > 0 && iconNames[0] !== "全部") {
            if (iconNames[0] === "无") { modified = true; continue; }
            const byName = new Map();
            for (const ic of fl.content.data) {
              if (ic && ic.name && !byName.has(String(ic.name).trim())) byName.set(String(ic.name).trim(), ic);
            }
            const picked = [];
            for (const nm of iconNames) {
              const ic = byName.get(nm);
              if (ic) { const c = Object.assign({}, ic); c.labelText = []; picked.push(c); }
            }
            if (picked.length > 0) {
              picked.forEach((ic, i) => { ic.order = i + 1; });
              fl.content.data = picked;
              if (picked.length <= 10) fl.content.hideIndicator = "1";
              modified = true;
            }
          } else if (ft === "dynamicIcon" && fl.content && Array.isArray(fl.content.data)) {
            for (const ic of fl.content.data) { if (ic && Array.isArray(ic.labelText) && ic.labelText.length) { ic.labelText = []; modified = true; } }
          }
          out.push(fl);
        }
        obj.floorList = out;
      }
      for (const bKey of ["bottomTabs", "navigationBar", "tabBarList", "navigationList"]) {
        if (Array.isArray(obj[bKey])) {
          obj[bKey] = filterBottomTabArray(obj[bKey]);
          modified = true;
        }
      }

      if (args.clean_top_tabs) {
        const keepHomeTop = (tab) => {
          if (!tab || typeof tab !== "object") return false;
          const labels = [tab.name, tab.title, tab.lableName, tab.labelName, tab.tabName, tab.code, tab.id, tab.type]
            .filter((x) => x !== undefined && x !== null)
            .map((x) => String(x).trim());
          return labels.some((s) => /^(?:首页|home|main|index|0)$/i.test(s)) || tab.isDefault === 1 || tab.selected === true;
        };
        for (const tKey of ["topTab", "topTabs", "topTabList", "headTab", "headTabList", "multiTab", "headerTabs"]) {
          if (Array.isArray(obj[tKey])) {
            const filtered = obj[tKey].filter(keepHomeTop);
            obj[tKey] = filtered.length > 0 ? filtered : [];
            modified = true;
          } else if (obj[tKey] && typeof obj[tKey] === "object") {
            for (const subK of ["list", "tabs", "tabList", "data", "nodes"]) {
              if (Array.isArray(obj[tKey][subK])) {
                const filtered = obj[tKey][subK].filter(keepHomeTop);
                obj[tKey][subK] = filtered.length > 0 ? filtered : [];
                modified = true;
              }
            }
          }
        }
      }

      if (Array.isArray(obj.webViewFloorList) && obj.webViewFloorList.length > 0) {
        obj.webViewFloorList = [];
        modified = true;
      }
      for (const fk of ["floatLayer", "topBgImgBig", "pullDownFloor", "skinConfig", "searchIcon"]) {
        if (fk in obj) { delete obj[fk]; modified = true; }
      }

      if (Array.isArray(obj.floorList)) {
        const dropFloorTypes = new Set([
          "bottomXview",
          "float",
          "photoCeiling",
          "ruleFloat",
          "searchIcon",
          "topRotate",
          "tabBarAtmosphere",
          "xview",
          "popWindow"
        ]);
        if (args.hide_kingkong) {
          dropFloorTypes.add("appcenter");
          dropFloorTypes.add("kingkong");
        }
        if (args.clean_sub_cats) {
          dropFloorTypes.add("categoryTab");
          dropFloorTypes.add("category");
          dropFloorTypes.add("subTab");
          dropFloorTypes.add("navTab");
        }
        if (args.clean_top_tabs) {
          dropFloorTypes.add("topTab");
          dropFloorTypes.add("headTab");
          dropFloorTypes.add("multiTab");
        }

        const beforeLen = obj.floorList.length;
        obj.floorList = obj.floorList.filter((fl) => {
          if (!fl || typeof fl !== "object") return false;
          const fType = String(fl.type || "").trim();
          const fMid = String(fl.mId || fl.refId || fl.floorId || "").trim();
          if (dropFloorTypes.has(fType) || dropFloorTypes.has(fMid)) return false;
          if (args.clean_sub_cats && /category|classifyTab|channelTab/i.test(fType + "_" + fMid)) return false;
          if (args.clean_top_tabs && /topTab|headTab|headerTab/i.test(fType + "_" + fMid)) return false;
          if (isExplicitAdItem(fl)) return false;
          if (fl.data && Array.isArray(fl.data.nodes)) {
            const nBefore = fl.data.nodes.length;
            fl.data.nodes = fl.data.nodes.filter((n) => !isExplicitAdItem(n));
            if (fl.data.nodes.length !== nBefore) modified = true;
          }
          if (Array.isArray(fl.subFloors)) {
            const sBefore = fl.subFloors.length;
            fl.subFloors = fl.subFloors.filter((sf) => !isExplicitAdItem(sf));
            if (fl.subFloors.length !== sBefore) modified = true;
          }
          return true;
        });
        if (obj.floorList.length !== beforeLen) modified = true;
      }
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }

    // 7. 支付完成页抽奖/外卖引流楼层、订单详情种草楼层与物流页横幅净化（严禁触碰收银台 paycore）
    const PAY_FINISH_AD_FLOORS = new Set([
      "pay_finish_waimai_rec_floor",
      "pay_finish_plus_prize_floor",
      "pay_finish_three_gift_floor",
      "pay_finish_pull_weed_floor",
      "pay_finish_nine_box_floor",
      "pay_finish_compress_nineBox_floor",
      "pay_finish_channel_flow_floor",
      "pay_finish_share_growth_floor",
      "recommendfloor",
      "recommendFloor",
      "bannerFloor"
    ]);
    if (/^(?:payFinish\w*|getPayFinish\w*)$/.test(fid) || (!fid && rawBody.includes('"pay_finish_'))) {
      const stripPayFloors = (arr) => {
        if (!Array.isArray(arr)) return arr;
        const kept = arr.filter((f) => {
          if (!f || typeof f !== "object") return false;
          const mid = String(f.mId || f.refId || f.moduleId || f.floorId || "").trim();
          return !PAY_FINISH_AD_FLOORS.has(mid) && !isExplicitAdItem(f);
        });
        if (kept.length !== arr.length) modified = true;
        return kept;
      };
      if (Array.isArray(obj.floors)) obj.floors = stripPayFloors(obj.floors);
      if (obj.data && Array.isArray(obj.data.floors)) obj.data.floors = stripPayFloors(obj.data.floors);
      if (obj.result && Array.isArray(obj.result.floors)) obj.result.floors = stripPayFloors(obj.result.floors);
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }

    if (fid === "myOrderInfo" && Array.isArray(obj.floors)) {
      const before = obj.floors.length;
      obj.floors = obj.floors.filter((f) => {
        if (!f) return false;
        const mid = String(f.mId || f.refId || "").trim();
        return !["bannerFloor", "bpDynamicFloor", "plusFloor", "recommendfloor", "recommendFloor", "order_detail_plant_grass", "plantGrassFloor", "waimaiRecFloor"].includes(mid);
      });
      if (obj.floors.length !== before) modified = true;
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }
    if (fid === "deliverLayer" || fid === "orderTrackBusiness") {
      if ("bannerInfo" in obj) { delete obj.bannerInfo; modified = true; }
      if (Array.isArray(obj.floors)) {
        const before = obj.floors.length;
        obj.floors = obj.floors.filter((f) => {
          if (!f) return false;
          const mid = String(f.mId || f.refId || "").trim();
          return !["banner", "jdDeliveryBanner", "recommendfloor", "recommendFloor", "order_detail_plant_grass", "plantGrassFloor"].includes(mid);
        });
        if (obj.floors.length !== before) modified = true;
      }
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }
    if (fid === "getTabHomeInfo" && obj.result) {
      delete obj.result.iconInfo;
      delete obj.result.roofTop;
      return $done({ body: JSON.stringify(obj) });
    }
    if (fid === "queryFloorDataForColor" && obj.CHANNEL_FLOOR_RES && obj.CHANNEL_FLOOR_RES.itemDataMap) {
      obj.CHANNEL_FLOOR_RES.itemDataMap = {};
      return $done({ body: JSON.stringify(obj) });
    }

    // 8. 「我的」页面深度净化（兼容旧版 floors/others.floors 与 16.2+ Taro Native jdmine_page v26/TN 架构）
    function cleanMineFloors(floors) {
      if (!Array.isArray(floors)) return floors;
      const dropIds = new Set([
        "bigSaleFloor", "conciseBigSaleFloor", "conciseBigSaleTNFloor", "conciseBigSaleFloorTNLarge",
        "newBigSaleFloor", "newBigSaleFloorTN", "behaviorFloor", "behaviorFloor_v26", "jdmine_behavior_move",
        "buyOften", "newAttentionCard", "newStyleAttentionCard", "wmAttentionTN", "elder_attention",
        "newsFloor", "noticeFloor", "plusFloor", "recommendfloor", "recommendFloor", "recommendFloorTN",
        "iconToolFloor", "joyFloor", "gameFloor", "loanFloor", "financeFloor"
      ]);
      if (args.hide_wallet_game) {
        dropIds.add("actionTNFloor");
        dropIds.add("simpleCardFloorTN"); // v5：16.2 我的页「钱包 · 京东服务 · 互动游戏」整卡
      }

      const out = [];
      for (const floor of floors) {
        if (!floor || typeof floor !== "object") continue;
        const id = String(floor.mId || floor.refId || "").trim();
        const refId = String(floor.refId || floor.mId || "").trim();
        if (dropIds.has(id) || dropIds.has(refId)) {
          modified = true;
          continue;
        }

        if (floor.data && typeof floor.data === "object") {
          const fd = floor.data;
          for (const pk of [
            "commonPopup", "commonPopup_dynamic", "floatLayer",
            "equityTips", "equityWindows", "equityFloatLayer",
            "page_tips", "page_windows", "vpage_windows", "freqCardInfoList",
            "lottieFatigue", "lottieFatigueInfo",
            "sidebarXview", "dialogXview", "tipsXview",
            "newPlusBlackCard", "plusBlackCard", "studentCard",
            "titleBarIconBubble", "titleBarIconBubbleHeadGp",
            "serviceStripInfo"
          ]) {
            if (pk in fd) { delete fd[pk]; modified = true; }
          }
          if (Array.isArray(fd.commonTips) && fd.commonTips.length > 0) { fd.commonTips = []; modified = true; }
          if (Array.isArray(fd.commonWindows) && fd.commonWindows.length > 0) { fd.commonWindows = []; modified = true; }
          if (fd.commentRemindInfo && Array.isArray(fd.commentRemindInfo.infos) && fd.commentRemindInfo.infos.length > 0) {
            fd.commentRemindInfo.infos = [];
            modified = true;
          }
          if (fd.tnData && typeof fd.tnData === "object") {
            for (const tk of ["cardList", "cardListStatic", "giftInfo", "lottieList", "lottieFatigue", "redDotList", "bannerList", "tipsInfo", "newsInfo", "concisePlusInfo"]) {
              if (tk in fd.tnData) { delete fd.tnData[tk]; modified = true; }
            }
            if (args.hide_wallet_game && "walletList" in fd.tnData) {
              delete fd.tnData.walletList;
              modified = true;
            }
          }
        }
        out.push(floor);
      }
      return out;
    }

    const isMinePayload =
      fid === "personinfoBusiness" ||
      (!fid &&
        (Array.isArray(obj.floors) || (obj.others && Array.isArray(obj.others.floors))) &&
        (rawBody.includes("userInfoSns") || rawBody.includes("orderIdFloor") || rawBody.includes("equityFloor") || rawBody.includes("jdmine") || rawBody.includes("actionTNFloor")));
    if (args.clean_mine && isMinePayload) {
      if (Array.isArray(obj.floors)) obj.floors = cleanMineFloors(obj.floors);
      if (obj.others && Array.isArray(obj.others.floors)) obj.others.floors = cleanMineFloors(obj.others.floors);
      for (const topK of ["titleBarIconBubble", "titleBarIconBubbleHeadGp", "equityTips", "equityWindows", "equityFloatLayer"]) {
        if (topK in obj) { delete obj[topK]; modified = true; }
      }
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }

    // 9. 京东秒送 / 外卖与点评页净化 (hours_home / wmHome / tabList)
    if (args.clean_waimai) {
      if (fid === "hours_home" && obj.result) {
        if (obj.result.config && obj.result.config.searchFloor && Array.isArray(obj.result.config.searchFloor.data)) {
          for (const s of obj.result.config.searchFloor.data) {
            if (s && "searchWords" in s) { delete s.searchWords; modified = true; }
          }
        }
        if (Array.isArray(obj.result.data)) {
          const bLen = obj.result.data.length;
          obj.result.data = obj.result.data.filter(
            (x) => !(x && x.tnConfigVO && x.tnConfigVO.businessCode === "nearby_HourlyGo_Operation_Tags") && !isExplicitAdItem(x)
          );
          if (obj.result.data.length !== bLen) modified = true;
        }
      } else if (fid === "wmHome" && Array.isArray(obj.floors)) {
        obj.floors = obj.floors
          .filter((f) => f && f.mId !== "newWalletIdFloor" && f.mId !== "recommendfloor")
          .map((f) => {
            if (f.data && f.data.tnData) {
              delete f.data.tnData.newsInfo;
              delete f.data.tnData.cardList;
              delete f.data.tnData.cardListStatic;
              delete f.data.tnData.walletList;
            }
            return f;
          });
        modified = true;
      } else if (obj.data && (obj.data.tabList || obj.data.searchDTO || obj.data.wishlistDTO)) {
        if (obj.data.searchDTO && "searchWords" in obj.data.searchDTO) { delete obj.data.searchDTO.searchWords; modified = true; }
        if (obj.data.wishlistDTO && "bubbleTip" in obj.data.wishlistDTO) { delete obj.data.wishlistDTO.bubbleTip; modified = true; }
        if (Array.isArray(obj.data.tabList)) {
          obj.data.tabList = obj.data.tabList
            .filter((t) => t && (t.code === "recommendation" || t.code === "find_food"))
            .map((t) => {
              if (t.code === "recommendation" && Array.isArray(t.dpHomeFeedTabResultDTOList)) {
                t.dpHomeFeedTabResultDTOList = t.dpHomeFeedTabResultDTOList.slice(0, 2);
              }
              t.dpHomeBannerResultDTOList = [];
              return t;
            });
          modified = true;
        }
      }
    }

    return $done(modified ? { body: JSON.stringify(obj) } : {});
  } catch (_) {
    return $done({});
  }
})();
