// JDPure.v9.js — 京东 16.2+ 界面精简与无损去广告脚本 (Hey-sayiwanna)
// v9 更新：消息页图标重新靠左——这次不复制「会话」，而是把原来的「优惠」「互动」两项留在原位、文字图标清空、红点清零（v6 复制会话造成刷新后会话列表顶部空白）；
//          首页顶栏默认去掉「新品」（参数可打开）；秒送页顶部图标默认整排去掉；「逛」页只留「关注」一个分栏（不再进视频沉浸流），去掉新人红包浮层
// v8 更新：消息页抽屉按 source 101 的响应特征（userFlagInfo + isRetry + title）把第 1 页和往下滑加载的每一页都回空，v7 漏了第 2 页起的数据；
//          去掉 v6 的消息页透明占位（它造成了右边两个灰方框，下拉刷新后会话列表顶部还多出两行空白）；顶栏「外卖」角标默认放回来；
//          消息页抽屉露出高度 msgConfig feedHeightTest.feedHeight 148→0；秒送页图标只留一行（参数可选），去掉「自提更省 · 领券中心 · 小说赚钱」横条；设置页去掉「我的生活 · 重要的人 · 小小陪伴 · 居家出行 · 兴趣爱好」
// v7 更新：推荐接口改白名单（只动首页 / 特价 / 购物车 / 消息页抽屉，商品卡片流和半屏商详页原样放行）；购物车「快点来看看」直接回空；
//          消息页抽屉关掉本地缓存（basicConfig JDUniformRecommend.cacheCardCount 101→0，之前回空了还在显示上次缓存的商品）；
//          首页商品点开走完整商品详情页（去掉 rec_mini 沉浸式卡片跳转）；搜索请求不再加密（JDSearch.searchRequest.isEncryptBody→0）；
//          首页净化只认 welcomeHome / homePage，不再误改根路径上带 floorList 的活动页
// v6 更新：首页顶栏默认把「秒送」放回来并去掉「外卖」角标图；特价页（babelChannel=ttt49）只留商品流：去活动楼层 / 浮层 / 非商品分栏 / 直播卡；
//          购物车去「推荐榜单」「优惠福利」券卡并打开 App 自带的「屏蔽底部推荐」开关；消息页三个图标靠左（右侧补两个透明占位）、底部推荐不再吸底；
//          底栏 readCustomSurfaceList 连同每一项里的 order / paramValues 一起去掉「逛」；消息页抽屉改按 recommend_message_tab 特征识别，绝不碰商详半屏页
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

  const TARGET_FID_RE = /^(?:basicConfig|start|navigation\w*|getNavigation\w*|welcomeHome|homePage\w*|personinfoBusiness|myOrderInfo|deliverLayer|orderTrackBusiness|getTabHomeInfo|queryFloorDataForColor|hours_home|wmHome|dp\w*|dianping\w*|uniformRecommend\w*|payFinish\w*|getPayFinish\w*|readCustomSurfaceList|queryMessages\w*|msgConfig|cart|qryAppBabelFloors|queryUpgradeMultiTab|hours_feeds_\d+|myjdSetBusiness|jdDiscoveryFloorWithList|videoHb_newCustomerHbLayer)$/;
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
    top_tabs_keep: "特价+首页+秒送",
    top_keep_new: 0,
    msg_icons_left: 1,
    guang_tabs_keep: "关注",
    top_tabs_no_label: 0,
    waimai_icons: "无",
    setting_no_life: 1,
    home_icons: "京东服务+京东快递+京东超市+充值中心+手机数码+看病买药+京东家政+京东生鲜+京东到家+全部频道",
    hide_home_promo: 1,
    home_no_waimai: 1,
    tejia_clean: 1,
    tejia_tabs_keep: "推荐+9.9包邮+今日特价+秒杀+京喜自营+特价二手+产地严选",
    cart_clean: 1,
    msg_no_promo: 1,
    msg_no_rec: 1,
    home_full_pd: 1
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
    "消息页去底部推荐": "msg_no_rec", msg_no_rec: "msg_no_rec",
    "顶栏去角标": "top_tabs_no_label", top_tabs_no_label: "top_tabs_no_label",
    "精简特价页": "tejia_clean", tejia_clean: "tejia_clean",
    "特价页分栏保留": "tejia_tabs_keep", tejia_tabs_keep: "tejia_tabs_keep",
    "精简购物车": "cart_clean", cart_clean: "cart_clean",
    "秒送页图标": "waimai_icons", waimai_icons: "waimai_icons",
    "顶栏保留新品": "top_keep_new", top_keep_new: "top_keep_new",
    "消息页图标靠左": "msg_icons_left", msg_icons_left: "msg_icons_left",
    "逛页面分栏保留": "guang_tabs_keep", guang_tabs_keep: "guang_tabs_keep",
    "设置页去生活档案": "setting_no_life", setting_no_life: "setting_no_life",
    "首页商品打开完整详情页": "home_full_pd", home_full_pd: "home_full_pd"
  };
  // 特价页的 babelChannel：首页顶栏「特价」的链接里带（16.2.0 是 ttt49），处理 welcomeHome 时顺手记下来，京东换了也能跟上
  const TEJIA_KEY = "JDPure_tejia_channel";
  const readStore = (k) => { try { return typeof $persistentStore !== "undefined" ? $persistentStore.read(k) : null; } catch (_) { return null; } };
  const writeStore = (v, k) => { try { if (typeof $persistentStore !== "undefined") $persistentStore.write(v, k); } catch (_) {} };
  const tejiaChannels = () => {
    const s = new Set(["ttt49"]);
    const saved = readStore(TEJIA_KEY);
    if (saved) for (const x of String(saved).split(",")) if (x) s.add(x);
    return s;
  };
  // 消息页占位图标用的透明图（模块里的 Map Local 在本地返回 1×1 透明 PNG）
  const BLANK_IMG = "https://storage.360buyimg.com/jdpure/blank.png";
  const isTejiaPage = (o) => {
    const cp = o && o.channelPoint;
    return !!(cp && typeof cp === "object" && cp.babelChannel && tejiaChannels().has(String(cp.babelChannel)));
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
        // v7：搜索请求体加密（isEncryptBody=1）时，所有抓包里一次搜索请求都没走到 Surge，搜索卡住；关掉加密，让搜索走普通 HTTPS
        if (d.JDSearch && d.JDSearch.searchRequest && d.JDSearch.searchRequest.isEncryptBody !== "0") {
          d.JDSearch.searchRequest.isEncryptBody = "0";
          modified = true;
        }
        // v7：消息页底部推荐抽屉（source 101）在本地缓存 4 张卡片，接口回空后 App 仍显示上次缓存；把缓存张数改成 0
        if (args.msg_no_rec && d.JDUniformRecommend && d.JDUniformRecommend.cacheCardCount && d.JDUniformRecommend.cacheCardCount.value && typeof d.JDUniformRecommend.cacheCardCount.value === "object") {
          if (d.JDUniformRecommend.cacheCardCount.value["101"] !== "0") {
            d.JDUniformRecommend.cacheCardCount.value["101"] = "0";
            modified = true;
          }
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

    if (!fid && (Array.isArray(obj.wareInfoList) || (obj.result && Array.isArray(obj.result.wareInfoList)))) return $done({});

    // 4. 通用推荐接口 uniformRecommend*（同一个接口承载首页 / 购物车 / 消息页推荐，也承载点开商品后的商品卡片流和 0.01 元红包半屏商详页）
    // v7：改成「白名单」——只动下面明确认出来的几个来源，其余（商品卡片流 source 38、47 等、根路径无 functionId 的）一律原样放行。
    //     v6 之前对所有来源都按 isMonetized / 广告模板过滤，13:19 的抓包里点开商品后的推荐流（source 38）被整列删空，商品页就只剩一张卡
    if (/^uniformRecommend/i.test(fid)) {
      if (args.clean_mine && /[?&]appid=MessageCenter(?:&|$)/i.test(url)) {
        return $done({ body: JSON.stringify({ code: "0", hasNext: false, wareInfoList: [], floors: [], data: [], list: [] }) });
      }
      // 消息页底部「推荐 / AI推荐」抽屉 = functionId 正好是 uniformRecommend，且分栏模板是 recommend_message_tab（只有消息页有）
      if (fid === "uniformRecommend") {
        // v8：往下滑加载的第 2 页起（eventId=MyMessageNew_FeedsSliding）不带 tabTnInfo，v7 漏掉了。消息页（source 101）的响应都带 userFlagInfo + isRetry + title，
        // 点开商品后的卡片流（source 38）三个都没有，按这个区分
        const isMsgFeed = (obj.tabTnInfo && JSON.stringify(obj.tabTnInfo).includes("recommend_message_tab")) ||
          ("userFlagInfo" in obj && "isRetry" in obj && "title" in obj);
        if (args.msg_no_rec && isMsgFeed) {
          obj.wareInfoList = [];
          obj.tabs = [];
          delete obj.interactiveTab;
          obj.hasNext = false;
          return $done({ body: JSON.stringify(obj) });
        }
        return $done({});
      }
      // v7：购物车底部「快点来看看」= uniformRecommend6（请求里 source=6、clientPageId=Shopcart_Main）。v6 打开的 isShieldBottomRecommFlag 实测没用，这里直接回空
      if (fid === "uniformRecommend6") {
        if (args.cart_clean && Array.isArray(obj.wareInfoList)) {
          obj.wareInfoList = [];
          obj.hasNext = false;
          if ("title" in obj) obj.title = "";
          if ("dmTitle" in obj) obj.dmTitle = "";
          return $done({ body: JSON.stringify(obj) });
        }
        return $done({});
      }
      const isHomeFeed = fid === "uniformRecommend9";
      // 特价页商品流（source 93）只留商品：itemType 66 是直播间卡片
      const isBabelFeed = fid === "uniformRecommend93" && args.tejia_clean;
      if (!isHomeFeed && !isBabelFeed) return $done({});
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
          if (isBabelFeed && it && String(it.itemType) === "66") return false;
          return true;
        });
        if (kept.length !== arr.length) modified = true;
        // 删光了就别删：宁可留着，也不能让页面变空白
        return kept.length > 0 ? kept : arr;
      };
      if (Array.isArray(obj.wareInfoList)) obj.wareInfoList = filterRecList(obj.wareInfoList);
      // v7：首页推荐流里的商品默认点开是「沉浸式商品卡片」（jumpUrlType=rec_mini → miniProductdetail，没有评论区）。
      // 去掉这三个跳转字段，商品就和购物车推荐流里的普通商品一样，点开走完整商品详情页（有评论、问答）
      if (isHomeFeed && args.home_full_pd && Array.isArray(obj.wareInfoList)) {
        for (const it of obj.wareInfoList) {
          if (it && it.jumpUrlType === "rec_mini") {
            delete it.jumpUrlType;
            delete it.jumpDesUrl;
            delete it.isJumpApp;
            modified = true;
          }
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
            // v6：深色模式第一项里还藏着一份 order「index,find,…」和 paramValues「Index_Discover_…」，和底栏条目对不上，一起改掉
            for (const n of m.navigationAll) {
              if (!n || typeof n !== "object") continue;
              if (typeof n.order === "string") {
                const o = n.order.split(",").filter((x) => !drop.has(x.trim()));
                if (o.join(",") !== n.order) { n.order = o.join(","); modified = true; }
              }
              if (typeof n.paramValues === "string") {
                const p = n.paramValues.split("_").filter((x) => !(drop.has("find") && x === "Discover") && !(drop.has("messagenew") && x === "MessageNew"));
                if (p.join("_") !== n.paramValues) { n.paramValues = p.join("_"); modified = true; }
              }
            }
          }
          if (r.fromLocalCache === "1") { r.fromLocalCache = "0"; modified = true; }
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
        const isPromo = (x) => x && /^(?:Promotion|Interact)$/.test(String(x.tabName));
        if (args.msg_icons_left) {
          // v9：App 会把顶部图标平均铺满一行。不删「优惠」「互动」，把它们挪到最右、文字和图标清空、红点清零，
          // 剩下三个就停在左边原来的位置。它们是 App 原本就认识的两项，不会像 v6 复制「会话」那样让会话列表多出空白行。误点空白处会打开优惠 / 互动列表
          const normal = obj.topTabList.filter((x) => !isPromo(x));
          const promo = obj.topTabList.filter(isPromo);
          if (promo.length > 0 && normal.length > 0) {
            for (const ph of promo) {
              ph.accountName = "";
              ph.reportAccountName = "";
              ph.landscapeAccountName = "";
              ph.iconUrl = BLANK_IMG;
              ph.iconUrl4Selected = BLANK_IMG;
              ph.backgroundUrl = BLANK_IMG;
              ph.darkBackgroundUrl = BLANK_IMG;
              ph.bubblesCount = 0;
              ph.oldBubblesCount = 0;
              ph.redPoint = false;
              ph.oldRedPoint = false;
              ph.msgTitle = "";
              ph.titleSelectedColor = "#00000000";
            }
            obj.topTabList = normal.concat(promo);
            modified = true;
          }
        } else {
          const kept = obj.topTabList.filter((x) => !isPromo(x));
          if (kept.length >= 1 && kept.length !== obj.topTabList.length) {
            obj.topTabList = kept;
            modified = true;
          }
        }
      }
      // v7：消息页推荐流开关（字段名带 harmony，iOS 是否读取未知；关掉无害）
      if (args.msg_no_rec && obj.harmonyShowTabFeeds === true) { obj.harmonyShowTabFeeds = false; modified = true; }
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }

    // 5c. v6 消息页底部推荐不再吸底：msgConfig.abtestResultMap.feedStickyBottom.result.hitFeedStickyBottom（1=抽屉吸在屏幕底部）
    if (fid === "msgConfig") {
      const fsb = obj.abtestResultMap && obj.abtestResultMap.feedStickyBottom;
      if (args.msg_no_rec && fsb && fsb.result && fsb.result.hitFeedStickyBottom === "1") {
        fsb.result.hitFeedStickyBottom = "0";
        modified = true;
      }
      // v8：hitFeedStickyBottom=0 实测抽屉照样露在底部；feedHeightTest.feedHeight（默认 148）是抽屉露出来的高度，改成 0
      const fht = obj.abtestResultMap && obj.abtestResultMap.feedHeightTest;
      if (args.msg_no_rec && fht && fht.result && fht.result.feedHeight !== "0") {
        fht.result.feedHeight = "0";
        modified = true;
      }
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }

    // 5d. v6 购物车：去「推荐榜单」（emptyCartRecommendFloor）、「恭喜您获得优惠福利」券卡（coupon），
    // 并打开 App 自带的 cartInfo.isShieldBottomRecommFlag（屏蔽底部「快点来看看」推荐流）
    if (fid === "cart") {
      if (args.cart_clean && obj.cartInfo && typeof obj.cartInfo === "object") {
        if ("emptyCartRecommendFloor" in obj) { delete obj.emptyCartRecommendFloor; modified = true; }
        if (obj.coupon && typeof obj.coupon === "object" && obj.coupon.couponId) { delete obj.coupon; modified = true; }
        if (obj.cartInfo.isShieldBottomRecommFlag === false) { obj.cartInfo.isShieldBottomRecommFlag = true; modified = true; }
      }
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }

    // 5e. v6 特价页（首页顶栏「特价」= babel 频道 ttt49）：只认 channelPoint.babelChannel 是特价频道的响应，别的活动页原样放行
    if (fid === "qryAppBabelFloors") {
      if (args.tejia_clean && isTejiaPage(obj) && Array.isArray(obj.floorList)) {
        // 只留商品流楼层（template=feeds）；限时疯抢 / 专属优惠券 / 每日签到导流 / 插进推荐流的活动卡全去掉
        const feeds = obj.floorList.filter((f) => f && f.template === "feeds");
        if (feeds.length > 0 && feeds.length !== obj.floorList.length) { obj.floorList = feeds; modified = true; }
        if (Array.isArray(obj.floatLayerList) && obj.floatLayerList.length > 0) { obj.floatLayerList = []; modified = true; }
      }
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }
    if (fid === "queryUpgradeMultiTab") {
      const mt = obj.upgradeMultiTab;
      if (args.tejia_clean && isTejiaPage(obj) && mt && Array.isArray(mt.topTabList)) {
        const keep = new Set(splitNames(args.tejia_tabs_keep));
        if (keep.size > 0 && !keep.has("全部")) {
          const first = mt.topTabList[0];
          const kept = mt.topTabList.filter((t, i) => t && (i === 0 || keep.has(String(t.name || "").trim())));
          if (kept.length >= 1 && kept.length !== mt.topTabList.length && kept[0] === first) { mt.topTabList = kept; mt.topTabIndex = 0; modified = true; }
        }
        // 进页面 10 秒后飘出来的活动动图
        if (mt.tabConfig && mt.tabConfig.beckonLayerConfig) { delete mt.tabConfig.beckonLayerConfig; modified = true; }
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
    if (fid === "welcomeHome" || /^homePage/i.test(fid)) {
      // v5-1 首页顶栏（特价 / 首页 / 秒送 / 新品）：multipleTabs.content.data[].tabName，按「首页顶栏保留」名单过滤，「首页」永远保留
      if (obj.multipleTabs && obj.multipleTabs.content && Array.isArray(obj.multipleTabs.content.data)) {
        const keepTabs = new Set(splitNames(args.top_tabs_keep));
        keepTabs.add("首页");
        if (args.top_keep_new) keepTabs.add("新品");
        const tabs = obj.multipleTabs.content.data;
        // v6：记下「特价」页的 babelChannel，特价页净化只认它
        for (const tb of tabs) {
          if (tb && String(tb.tabName || "").trim() === "特价" && typeof tb.url === "string") {
            const m = tb.url.match(/[?&]babelChannel=([A-Za-z0-9_]+)/);
            if (m && m[1] !== readStore(TEJIA_KEY)) writeStore(m[1], TEJIA_KEY);
          }
        }
        const kept = tabs.filter((tb) => tb && (keepTabs.has(String(tb.tabName || "").trim()) || String(tb.tabType) === "0"));
        if (kept.length >= 1 && kept.length !== tabs.length) { obj.multipleTabs.content.data = kept; modified = true; }
        // v6：去掉顶栏切换项旁边的角标图 / 角标字（「秒送」后面的「外卖」、「新品」后面的「苹果」之类）
        if (args.top_tabs_no_label) {
          for (const tb of obj.multipleTabs.content.data) {
            if (!tb || typeof tb !== "object") continue;
            let hit = false;
            for (const lk of ["labelNormal", "labelDark", "labelDeep", "labelText", "labelColors", "labelImg", "labelImgDark"]) {
              if (lk in tb) { delete tb[lk]; hit = true; }
            }
            if (hit) { tb.labelWidth = 40; modified = true; }
          }
        }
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

    // 8a. v9「逛」页：jdDiscoveryFloorWithList.indexBanner 是顶部分栏（JoyAI / AI穿搭 / 关注 / 推荐 / 直播 / 短剧 / 小说 / 视频），defaultTabId 是默认进哪个；
    //     底栏「逛」本身去不掉（主程序写死），这里只留「逛页面分栏保留」里的分栏，默认只留「关注」，不再自动进视频沉浸流
    if (fid === "jdDiscoveryFloorWithList") {
      const keep = splitNames(args.guang_tabs_keep);
      if (Array.isArray(obj.indexBanner) && keep.length > 0 && keep[0] !== "全部") {
        const kept = obj.indexBanner.filter((b) => b && keep.includes(String(b.title || "").trim()));
        if (kept.length > 0 && kept.length !== obj.indexBanner.length) {
          kept.sort((a, b) => keep.indexOf(String(a.title).trim()) - keep.indexOf(String(b.title).trim()));
          for (const b of kept) b.redPointStatus = 0;
          obj.indexBanner = kept;
          obj.defaultTabId = String(kept[0].id);
          obj.redShowTabId = "";
          modified = true;
        }
      }
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }
    // 「逛」页新人红包浮层 / 下滑引导 / 金币胶囊
    if (fid === "videoHb_newCustomerHbLayer") {
      const d = obj.data;
      if (d && typeof d === "object") {
        for (const k of ["popAlertInfo", "popSignInfo", "flipDownInfo", "layerConfigInfo", "layerGoldCoinCapsuleInfo", "newCustomerSignPopInfo", "popTipInfo", "guideDto", "interactiveInfoParam"]) {
          if (k in d) { delete d[k]; modified = true; }
        }
        d.isShow = 0; d.popHb = "0"; d.floatType = 0; d.desktopWidgetFlag = false;
        modified = true;
      }
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }

    // 8b. v8 设置页（myjdSetBusiness）：头像卡片里那排「我的生活 · 重要的人 · 小小陪伴 · 居家出行 · 兴趣爱好」= floors[].data.nodes[].lifeInfo
    if (fid === "myjdSetBusiness") {
      if (args.setting_no_life && Array.isArray(obj.floors)) {
        for (const f of obj.floors) {
          const nodes = f && f.data && Array.isArray(f.data.nodes) ? f.data.nodes : [];
          for (const n of nodes) if (n && typeof n === "object" && "lifeInfo" in n) { delete n.lifeInfo; modified = true; }
        }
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
          // v8：秒送页顶部图标（floorStyle 37，data[].tabWords，每行 config.maxNum 个、首屏 config.firstPageMaxLines 行）按「秒送页图标」保留并排序
          const wNames = splitNames(args.waimai_icons);
          if (wNames[0] === "无") {
            const before = obj.result.data.length;
            obj.result.data = obj.result.data.filter((fl) => !(fl && String(fl.floorStyle) === "37"));
            if (obj.result.data.length !== before) modified = true;
          } else if (wNames.length > 0 && wNames[0] !== "全部") {
            for (const fl of obj.result.data) {
              if (!fl || String(fl.floorStyle) !== "37" || !Array.isArray(fl.data)) continue;
              const byName = new Map();
              for (const ic of fl.data) if (ic && ic.tabWords && !byName.has(String(ic.tabWords).trim())) byName.set(String(ic.tabWords).trim(), ic);
              const picked = wNames.map((nm) => byName.get(nm)).filter(Boolean);
              if (picked.length > 0) {
                fl.data = picked;
                if (fl.config && typeof fl.config === "object") {
                  const per = Number(fl.config.maxNum) || 5;
                  fl.config.firstPageMaxLines = Math.max(1, Math.ceil(picked.length / per));
                }
                modified = true;
              }
            }
          }
        }
      } else if (/^hours_feeds_\d+$/.test(fid) && obj.result && Array.isArray(obj.result.homeChannelFloorVOS)) {
        // v8：秒送页图标下面那条「自提更省 · 领券中心 · 小说赚钱」= floorStyle 92
        const bLen = obj.result.homeChannelFloorVOS.length;
        obj.result.homeChannelFloorVOS = obj.result.homeChannelFloorVOS.filter((x) => !(x && String(x.floorStyle) === "92"));
        if (obj.result.homeChannelFloorVOS.length !== bLen) modified = true;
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
