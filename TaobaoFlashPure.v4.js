// TaobaoFlashPure.v4.js — 淘宝闪购 (me.ele.ios.eleme 12.1+) 去广告与界面精简 v4：拦截天降红包测试/广告弹窗 (trigger.respond.v2) 与开屏残存缓存、剔除信息流伪装竞价广告店 (adShopExt) 与 15 类广告卡、移除下拉二楼游戏引导与搜索轮播热词、净化主底栏/商超子底栏与「天天红包」内页、深度精简「我的」页悦享会员横条/背景皮肤/吃货卡气泡/活动中心与推荐流、去除购物车我常买 (Hey-sayiwanna)
(() => {
  try {
    const url = (typeof $request !== "undefined" && $request && $request.url) || "";
    if (typeof $response === "undefined" || !$response || typeof $response.body !== "string" || $response.body.length < 2) {
      return $done({});
    }

    const args = {
      block_popups: 1,
      hide_home_float: 1,
      hide_home_ads: 1,
      hide_search_words: 1,
      slim_bottom_and_redpacket: 1,
      slim_mine_page: 1,
      hide_cart_oftenbuy: 1,
      disable_h3: 1
    };

    const ARG_MAP = {
      "去开屏与弹窗": "block_popups", block_popups: "block_popups",
      "去首页悬浮与二楼": "hide_home_float", "去首页悬浮物": "hide_home_float", hide_home_float: "hide_home_float",
      "去首页广告与推广": "hide_home_ads", "去首页学生福利与横幅": "hide_home_ads", hide_home_ads: "hide_home_ads", hide_student_promo: "hide_home_ads",
      "去搜索框轮播词": "hide_search_words", hide_search_words: "hide_search_words",
      "精简底栏与天天红包": "slim_bottom_and_redpacket", "去底栏天天红包": "slim_bottom_and_redpacket", slim_bottom_and_redpacket: "slim_bottom_and_redpacket", hide_redpacket_tab: "slim_bottom_and_redpacket",
      "精简我的页面": "slim_mine_page", "去我的钱包": "slim_mine_page", "去我的页推荐": "slim_mine_page", slim_mine_page: "slim_mine_page", hide_my_wallet: "slim_mine_page", hide_mine_recommend: "slim_mine_page",
      "去购物车我常买": "hide_cart_oftenbuy", hide_cart_oftenbuy: "hide_cart_oftenbuy",
      "关闭HTTP3预建": "disable_h3", disable_h3: "disable_h3"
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

    const finalize = (obj) => {
      const outH = Object.assign({}, $response.headers || {});
      for (const hk of Object.keys(outH)) {
        const low = hk.toLowerCase();
        if (low === "content-length" || low === "etag") {
          delete outH[hk];
        }
      }
      return $done({ headers: outH, body: JSON.stringify(obj) });
    };

    const rawBody = $response.body;

    // 1. 全局命名空间配置 (alsc-config.ele.me/api/config/app/route)
    if (url.includes("alsc-config.ele.me/api/config/app/route")) {
      const obj = JSON.parse(rawBody);
      if (!obj || !obj.data || !Array.isArray(obj.data.allNamespaces)) {
        return $done({});
      }
      const dropSet = new Set();
      if (args.block_popups) {
        dropSet.add("popupWindow_globalConfig");
        dropSet.add("et_home_return");
        dropSet.add("ios_extlink_page");
        dropSet.add("extlink_page");
        dropSet.add("bootup_screen_config");
        dropSet.add("eleme_splash_config");
      }
      if (args.slim_bottom_and_redpacket) {
        dropSet.add("eleme_tabbar");
        dropSet.add("ele_tab_container");
      }
      if (args.disable_h3) {
        dropSet.add("eleme_iOS_H3");
        dropSet.add("lmagex_prepush_config_home");
        dropSet.add("lmagex_prepush_config");
      }
      if (dropSet.size === 0) return $done({});

      const beforeLen = obj.data.allNamespaces.length;
      obj.data.allNamespaces = obj.data.allNamespaces.filter((it) => {
        const ns = String((it && it.namespace) || "");
        return !dropSet.has(ns);
      });
      return obj.data.allNamespaces.length !== beforeLen ? finalize(obj) : $done({});
    }

    // 2. 原生开屏接口 (mtop.alsc.eleme.bootup.screen.data.get)：下发 cacheStrategy:1 与空 items 主动覆写清空本地磁盘残存开屏素材
    if (url.includes("mtop.alsc.eleme.bootup.screen.data.get")) {
      if (!args.block_popups) return $done({});
      const obj = JSON.parse(rawBody);
      if (!obj || !obj.data || typeof obj.data !== "object") return $done({});
      obj.data.data = {
        fields: {
          cacheStrategy: 1,
          items: [],
          ext: {},
          content: { compareThresholdValue: 0 }
        },
        items: []
      };
      if ("fields" in obj.data) obj.data.fields = {};
      return finalize(obj);
    }

    // 3. 首页及切回首页天降红包/权益全屏广告弹窗 (mtop.alsc.eleme.trigger.respond / v2 & trigger.opportunity.query)
    if (url.includes("mtop.alsc.eleme.trigger.respond")) {
      if (!args.block_popups && !args.hide_home_float) return $done({});
      if (rawBody.includes("TRIGGER_DECISION_EMPTY")) return $done({});
      const obj = JSON.parse(rawBody);
      if (!obj || typeof obj !== "object") return $done({});
      obj.data = {
        code: "500",
        errorName: "TRIGGER_DECISION_EMPTY",
        isSuccess: false,
        msg: "触点供给决策空"
      };
      return finalize(obj);
    }

    if (url.includes("mtop.alsc.eleme.trigger.opportunity.query")) {
      if (!args.block_popups && !args.hide_home_float) return $done({});
      const obj = JSON.parse(rawBody);
      if (obj && obj.data && obj.data.data && typeof obj.data.data === "object") {
        const inner = obj.data.data;
        const hadContent =
          (inner.events && Object.keys(inner.events).length > 0) ||
          (Array.isArray(inner.opportunities) && inner.opportunities.length > 0);
        if (hadContent) {
          inner.events = {};
          inner.opportunities = [];
          return finalize(obj);
        }
      }
      return $done({});
    }

    // 4. 底栏与子频道底栏净化：
    // 4a) 主底栏动态活动配置 (mtop.alsc.eleme.bottomtab)：清空第 2 栏「天天红包」(tab2rdConfig) 橙色动效换皮与「去领豆」角标 (CHIHUOD)
    if (url.includes("mtop.alsc.eleme.bottomtab")) {
      if (!args.slim_bottom_and_redpacket) return $done({});
      const obj = JSON.parse(rawBody);
      if (!obj || !obj.data || typeof obj.data !== "object") return $done({});
      const hasFields = obj.data.fields && Object.keys(obj.data.fields).length > 0;
      const hasTracks = obj.data.userTracks && Object.keys(obj.data.userTracks).length > 0;
      if (!hasFields && !hasTracks) return $done({});
      obj.data.fields = {};
      if (obj.data.userTracks) obj.data.userTracks = {};
      return finalize(obj);
    }

    // 4b) 商超便利子频道动态底栏 (mtop.hasee.pizzaservice.getresourcesdata?code=retail_bottom_tab)：移除「领福利」营销底栏项
    if (url.includes("mtop.hasee.pizzaservice.getresourcesdata")) {
      if (!args.slim_bottom_and_redpacket) return $done({});
      if (!rawBody.includes("retail_bottom_tab")) return $done({});
      const obj = JSON.parse(rawBody);
      const inner = obj && obj.data && obj.data.data;
      if (!inner || !Array.isArray(inner.retail_bottom_tab)) return $done({});
      const orig = inner.retail_bottom_tab;
      const filtered = orig.filter((tab) => {
        if (!tab || typeof tab !== "object") return false;
        const name = String(tab.tabName || "").trim();
        const td = tab.tabData || {};
        const code = String(td.data || "");
        const pTitle = String(td.pageTitle || "").trim();
        if (name === "领福利" || pTitle === "领福利" || code === "retail_welfare" || name.includes("红包") || name.includes("福利")) {
          return false;
        }
        return true;
      });
      if (filtered.length !== orig.length) {
        inner.retail_bottom_tab = filtered;
        return finalize(obj);
      }
      return $done({});
    }

    // 4c) 主底栏「消息」营销活动未读红点抑制 (mtop.alsc.notify.querymisthomecenterbyuserid)：仅清零营销活动未读数，100% 保留骑手/商家聊天与订单通知
    if (url.includes("mtop.alsc.notify.querymisthomecenterbyuserid")) {
      if (!args.slim_bottom_and_redpacket) return $done({});
      if (!rawBody.includes("activityMsgUnReadCount")) return $done({});
      const obj = JSON.parse(rawBody);
      const d = obj && obj.data && obj.data.data;
      if (d && d.activityMsgUnReadCount && String(d.activityMsgUnReadCount) !== "0") {
        d.activityMsgUnReadCount = "0";
        return finalize(obj);
      }
      return $done({});
    }

    // 5. 第 2 栏「天天红包」内页净化 (upp.tbet.send / rights.page.recall / rights.component.recall)
    // 5a) 进页自动发券弹窗 (mtop.alsc.upp.tbet.send)：响应层剥离全屏阻挡弹窗 UI，无损保留服务端已自动发放到账户的免费红包
    if (url.includes("mtop.alsc.upp.tbet.send")) {
      if (!args.block_popups && !args.slim_bottom_and_redpacket) return $done({});
      const isPopupReq = url.includes("RIGHT_CENTER_POP") || url.includes("_POP") || rawBody.includes("popupWindow") || rawBody.includes("ALSC_ELEPOPUP");
      if (!isPopupReq) return $done({});
      const obj = JSON.parse(rawBody);
      if (obj && obj.data && obj.data.resultObj && Object.keys(obj.data.resultObj).length > 0) {
        obj.data.resultObj = {};
        obj.data.canRetry = false;
        return finalize(obj);
      }
      return $done({});
    }

    // 5b) 天天红包主页面与异步组件召回：剔除老友头图、15人免单裂变、限时疯抢、多单挑战、超吃卡推销与底部广告商品流，仅保留「今日领红包」与「我的可用红包列表」
    if (url.includes("mtop.ele.rights.page.recall") || url.includes("mtop.ele.rights.component.recall")) {
      if (!args.slim_bottom_and_redpacket) return $done({});
      const obj = JSON.parse(rawBody);
      const inner = obj && obj.data && obj.data.data;
      if (!inner || typeof inner !== "object") return $done({});

      const KEEP_RIGHTS_COMPS = new Set([
        "emod-eat-coupon-center-get-coupon",
        "emod-coupon-center-coupon-list"
      ]);

      const stripGetCouponUpsell = (comp) => {
        let touched = false;
        if (!comp || comp.componentName !== "emod-eat-coupon-center-get-coupon") return touched;
        const rmap = comp.resourceRecallDataMap;
        const itemArr = rmap && rmap.item && Array.isArray(rmap.item.data) ? rmap.item.data : [];
        for (const entry of itemArr) {
          const rc = entry && entry.ET_RIGHTS_CENTER_PAGE && entry.ET_RIGHTS_CENTER_PAGE.RC_RED_PACKET_DAILY_RIGHTS_CENTER;
          if (rc && typeof rc === "object" && rc.skuSellResult != null) {
            delete rc.skuSellResult;
            touched = true;
          }
        }
        return touched;
      };

      let changed = false;

      if (url.includes("mtop.ele.rights.page.recall")) {
        const clrr = inner.componentListRecallResult;
        if (clrr && Array.isArray(clrr.componentData)) {
          const origList = clrr.componentData;
          const keptIds = [];
          const nextList = [];
          for (const comp of origList) {
            const cName = String((comp && comp.componentName) || "");
            if (KEEP_RIGHTS_COMPS.has(cName)) {
              if (stripGetCouponUpsell(comp)) changed = true;
              nextList.push(comp);
              if (comp.spComponentId) keptIds.push(String(comp.spComponentId));
            } else {
              changed = true;
            }
          }
          if (nextList.length !== origList.length) {
            clrr.componentData = nextList;
            if (Array.isArray(inner.recalledComponentIdList)) {
              inner.recalledComponentIdList = keptIds;
            }
            inner.hasMoreComponents = false;
            changed = true;
          }
        }
      } else {
        if (Array.isArray(inner.componentData)) {
          const origList = inner.componentData;
          const nextList = [];
          for (const comp of origList) {
            const cName = String((comp && comp.componentName) || "");
            if (KEEP_RIGHTS_COMPS.has(cName)) {
              if (stripGetCouponUpsell(comp)) changed = true;
              nextList.push(comp);
            } else {
              changed = true;
            }
          }
          if (nextList.length !== origList.length) {
            inner.componentData = nextList;
            changed = true;
          }
        }
      }

      return changed ? finalize(obj) : $done({});
    }

    // 6. 首页核心布局、搜索轮播热词与店铺推荐流 (homepagev1 / collection.homepagev1 / collection.homepagev2 / querykingkongs)
    const KINGKONG_DROP_TITLES = new Set([
      "0元领水果",
      "免费领水果",
      "天天抽奖",
      "天天赚现金",
      "天天夺宝",
      "赚吃货豆",
      "借钱",
      "信用卡",
      "数字藏品",
      "先享后付",
      "下单返"
    ]);

    if (url.includes("mtop.alsc.homepage.kingkong.querykingkongs")) {
      if (!args.hide_home_ads) return $done({});
      const obj = JSON.parse(rawBody);
      const inner = obj && obj.data && obj.data.data;
      if (!inner || !Array.isArray(inner.kingkongs)) return $done({});
      const orig = inner.kingkongs;
      const next = orig.filter((it) => {
        const name = String((it && (it.name || it.title)) || "").trim();
        const bc = String((it && it.bizCode) || "");
        if (KINGKONG_DROP_TITLES.has(name)) return false;
        if (bc.startsWith("JR#") || bc === "XXHF#1" || bc === "YH#1" || bc === "YH#4" || bc === "YH#7" || bc === "YH#9") return false;
        return true;
      });
      if (next.length !== orig.length) {
        inner.kingkongs = next;
        return finalize(obj);
      }
      return $done({});
    }

    if (url.includes("homepagev1") || url.includes("homepagev2")) {
      if (!args.hide_home_float && !args.hide_home_ads && !args.block_popups && !args.hide_search_words) {
        return $done({});
      }
      const obj = JSON.parse(rawBody);
      if (!obj || !obj.data || typeof obj.data !== "object") return $done({});

      const pageData = obj.data;
      const dataMap = pageData.data && typeof pageData.data === "object" ? pageData.data : null;
      const structRoot = pageData.structure && Array.isArray(pageData.structure.root) ? pageData.structure.root : null;
      let changed = false;

      const dropCodes = new Set();
      if (args.hide_home_float) {
        dropCodes.add("suspension_template");
        dropCodes.add("homepage_floating_template");
        dropCodes.add("anonymous_float_template");
        dropCodes.add("flexible_jgs_float");
        dropCodes.add("flexible_jgs_float_popup");
        dropCodes.add("home_float_redpacket_v1");
        dropCodes.add("tab_guide_v1");
        dropCodes.add("homepage_shake_action");
        dropCodes.add("magnetic_1t2_template_cdp");
        dropCodes.add("sync_magnetic_template");
        dropCodes.add("home_secondFloor_guide_template");
        dropCodes.add("home_navigation_atmosphere");
      }
      if (args.block_popups) {
        dropCodes.add("flexible_jgs_float_popup");
        dropCodes.add("home_float_redpacket_v1");
        dropCodes.add("tab_guide_v1");
      }
      if (args.hide_home_ads) {
        dropCodes.add("home_sceneCard_container_v3");
        dropCodes.add("home_sceneCardV3_timelinerefresh");
        dropCodes.add("homepage_redpackage_use_banner_v1");
      }

      if (dropCodes.size > 0) {
        if (structRoot) {
          const nextRoot = structRoot.filter((node) => {
            const c = String((node && node.code) || "");
            return !dropCodes.has(c);
          });
          if (nextRoot.length !== structRoot.length) {
            pageData.structure.root = nextRoot;
            changed = true;
          }
        }
        if (dataMap) {
          for (const code of dropCodes) {
            if (code in dataMap) {
              delete dataMap[code];
              changed = true;
            }
          }
        }
      }

      // 保留顶部原生搜索栏容器 (home_hotplace_words / toolbar_template)，仅清空搜索框轮播推广热词与切页刷新
      if (args.hide_search_words && dataMap && dataMap.home_hotplace_words && dataMap.home_hotplace_words.fields) {
        const hw = dataMap.home_hotplace_words.fields;
        for (const k of ["homeBgTextList", "homeHotTextList", "bgWordsCands", "homeCornerHotTextList"]) {
          if (Array.isArray(hw[k]) && hw[k].length > 0) {
            hw[k] = [];
            changed = true;
          }
        }
        if (hw.extras && hw.extras.abConfigs && hw.extras.abConfigs.refreshSwitchPageHome) {
          hw.extras.abConfigs.refreshSwitchPageHome = false;
          changed = true;
        }
      }

      // 净化首页金刚区 (main_kingkong_serverless_v2)：剔除果园/抽奖/借钱杂项并剥离图标 CDP 广告角标上报
      if (args.hide_home_ads && dataMap && dataMap.main_kingkong_serverless_v2 && dataMap.main_kingkong_serverless_v2.fields) {
        const mk = dataMap.main_kingkong_serverless_v2.fields;
        const cleanKingkongArr = (arr, filterTitles) => {
          if (!Array.isArray(arr)) return arr;
          const out = [];
          for (const it of arr) {
            if (!it || typeof it !== "object") continue;
            if (filterTitles) {
              const t = String(it.title || it.entryName || it.name || "").trim();
              const bc = String(it.bizCode || "");
              if (KINGKONG_DROP_TITLES.has(t) || bc.startsWith("JR#") || bc === "XXHF#1" || bc === "YH#1" || bc === "YH#4" || bc === "YH#7" || bc === "YH#9") {
                changed = true;
                continue;
              }
            }
            if (it.alsc_ad_infos) {
              delete it.alsc_ad_infos;
              it.isNeedCDPFeedBack = "false";
              changed = true;
            }
            for (const tagKey of ["iconTag", "bubble", "superscript", "cornerMark", "badge"]) {
              if (it[tagKey]) {
                delete it[tagKey];
                changed = true;
              }
            }
            out.push(it);
          }
          return out;
        };
        mk.staticKingKong = cleanKingkongArr(mk.staticKingKong, false);
        mk.dynamicKingKong = cleanKingkongArr(mk.dynamicKingKong, true);
      }

      // 过滤店铺流中的伪装竞价广告店 (adShopExt.isAd / recommend.isAd) 与 15 类信息流穿插广告卡
      const FEED_AD_BIZ_RE = /(?:^banner$|_ad_(?:1tn|cell|magex)|ad_carousel|puzzle_ad|brand_1tN|coupons_plus_ad|creative_erect_ad|creative_extra_ad|newretail_ad|hot_pot_lover_ad)/i;
      const isAdFeedItem = (it) => {
        if (!it || typeof it !== "object") return false;
        const bc = String(it.bizCode || "");
        const f = it.fields;
        const ct = String((f && f.cardType) || "");
        if (bc === "banner" || ct === "banner" || FEED_AD_BIZ_RE.test(bc) || FEED_AD_BIZ_RE.test(ct)) {
          return true;
        }
        const rest = f && f.restaurant;
        if (rest && typeof rest === "object") {
          const adExt = rest.adShopExt;
          if (adExt && typeof adExt === "object") {
            if (adExt.isAd === true || adExt.isAd === "true" || adExt.expo || adExt.o2o) return true;
          }
          const rec = rest.recommend;
          if (rec && typeof rec === "object") {
            if (rec.isAd === true || rec.isAd === "true" || rec.reason === "广告") return true;
          }
          const adInfo = rest.adInfo;
          if (adInfo && typeof adInfo === "object") {
            if (adInfo.isAd === true || adInfo.isAd === "true") return true;
          }
        }
        return false;
      };

      if (args.hide_home_ads && dataMap) {
        for (const k of Object.keys(dataMap)) {
          const comp = dataMap[k];
          if (comp && comp.fields && Array.isArray(comp.fields.items)) {
            const origItems = comp.fields.items;
            const filteredItems = origItems.filter((it) => !isAdFeedItem(it));
            if (filteredItems.length !== origItems.length) {
              comp.fields.items = filteredItems;
              changed = true;
            }
          }
        }
      }

      return changed ? finalize(obj) : $done({});
    }

    // 7.「我的」页面个人中心 (mtop.alsc.personal.queryminecenter)：
    // 移除悦享会员深蓝横条与背景皮肤、超级吃货卡优惠购卡气泡、我的钱包、大促/游戏中心/系统投放通知、更多功能内活动中心与推广杂项、底部你可能还喜欢瀑布流
    if (url.includes("mtop.alsc.personal.queryminecenter")) {
      if (!args.slim_mine_page && !args.block_popups) return $done({});
      const obj = JSON.parse(rawBody);
      if (!obj || !obj.data || typeof obj.data !== "object") return $done({});

      const pageData = obj.data;
      const dataMap = pageData.data && typeof pageData.data === "object" ? pageData.data : null;
      const structRoot = pageData.structure && Array.isArray(pageData.structure.root) ? pageData.structure.root : null;
      let changed = false;

      const mineDropCodes = new Set();
      if (args.slim_mine_page) {
        mineDropCodes.add("personal_my_wallet");
        mineDropCodes.add("eleme_personal_my_wallet");
        mineDropCodes.add("eleme_person_new_feedlist");
        mineDropCodes.add("new_eleme_personal_feed_list");
        mineDropCodes.add("eleme_personal_feed_header");
        mineDropCodes.add("eleme_personal_activties_compoent");
        mineDropCodes.add("eleme_personal_game_center_ab");
        mineDropCodes.add("eleme_personal_game_center");
        mineDropCodes.add("personal_system_notice");
        mineDropCodes.add("new_personal_page_background");
      }
      if (args.block_popups) {
        mineDropCodes.add("eleme_personal_my_shops_guide");
      }

      if (structRoot) {
        const nextRoot = structRoot.filter((node) => {
          const c = String((node && node.code) || "");
          return !mineDropCodes.has(c);
        });
        if (nextRoot.length !== structRoot.length) {
          pageData.structure.root = nextRoot;
          changed = true;
        }
      }
      if (dataMap) {
        for (const code of mineDropCodes) {
          if (code in dataMap) {
            delete dataMap[code];
            changed = true;
          }
        }
      }

      if (args.slim_mine_page && dataMap) {
        // 7a) 剥离头像下方深蓝「悦享会员｜高端权益全新上线」轮播条与顶部花哨皮肤背景图
        for (const uKey of ["eleme_personal_user_information_body_vic", "new_personal_user_information_float"]) {
          const uComp = dataMap[uKey];
          if (uComp && uComp.fields && typeof uComp.fields === "object") {
            const uf = uComp.fields;
            for (const bgKey of ["vipRankInfo", "bodyBgIcon", "floatBgIcon", "smallBodyBgIcon"]) {
              if (bgKey in uf && uf[bgKey] != null) {
                delete uf[bgKey];
                changed = true;
              }
            }
            if (uComp.props && uComp.props.supportSkin === "true") {
              uComp.props.supportSkin = "false";
              changed = true;
            }
          }
        }

        // 7b) 剥离「超级吃货卡」右上角「优惠购卡」广告气泡与购卡诱导文案，保留三项资产入口本身
        const rightsComp = dataMap.three_eleme_personal_rights_compoent;
        if (rightsComp && rightsComp.fields && Array.isArray(rightsComp.fields.items)) {
          for (const it of rightsComp.fields.items) {
            if (!it || typeof it !== "object") continue;
            if (it.badge != null) {
              delete it.badge;
              changed = true;
            }
            if (it.cdpLogExtInfo) {
              delete it.cdpLogExtInfo;
              changed = true;
            }
            if (it.cdpLogExtInfos) {
              delete it.cdpLogExtInfos;
              changed = true;
            }
            if (it.bizType === "vipCard" && typeof it.subTitle === "string" && it.subTitle.includes("购卡")) {
              it.subTitle = "";
              changed = true;
            }
          }
        }

        // 7c) 精简「更多功能」(personal_more_recommand)：移除整组「活动中心」及跑单/开店/先享后付/果园抽奖等凑数入口，完整保留地址/客服/发票/关注/常买/足迹/评价/账单等核心功能
        const moreComp = dataMap.personal_more_recommand;
        if (moreComp && moreComp.fields && typeof moreComp.fields === "object") {
          const mf = moreComp.fields;
          const DROP_MORE_TITLES = new Set([
            "下单返",
            "天天赚现金",
            "天天夺宝",
            "天天抽奖",
            "免费领水果",
            "0元领水果",
            "邀友跑单",
            "合作开店",
            "先享后付",
            "小饿评审",
            "碳账户",
            "我的公益",
            "借钱",
            "信用卡"
          ]);
          if (Array.isArray(mf.allFunctions)) {
            const nextGroups = [];
            for (const grp of mf.allFunctions) {
              if (!grp || typeof grp !== "object") continue;
              const gTitle = String(grp.title || "").trim();
              if (gTitle === "活动中心" || gTitle === "互动娱乐" || gTitle === "为你推荐") {
                changed = true;
                continue;
              }
              if (Array.isArray(grp.items)) {
                const origItems = grp.items;
                const cleanItems = origItems.filter((it) => {
                  const t = String((it && it.title) || "").trim();
                  if (DROP_MORE_TITLES.has(t)) return false;
                  if (it && it.badge != null) delete it.badge;
                  if (it && it.cdpLogExtInfo) delete it.cdpLogExtInfo;
                  if (it && it.cdpLogExtInfos) delete it.cdpLogExtInfos;
                  return true;
                });
                if (cleanItems.length !== origItems.length) changed = true;
                if (cleanItems.length > 0) {
                  grp.items = cleanItems;
                  nextGroups.push(grp);
                } else {
                  changed = true;
                }
              } else {
                nextGroups.push(grp);
              }
            }
            if (nextGroups.length !== mf.allFunctions.length) {
              mf.allFunctions = nextGroups;
              changed = true;
            }
          }
          if (Array.isArray(mf.items)) {
            for (const it of mf.items) {
              if (it && typeof it === "object") {
                if (it.badge != null) { delete it.badge; changed = true; }
                if (it.cdpLogExtInfo) { delete it.cdpLogExtInfo; changed = true; }
                if (it.cdpLogExtInfos) { delete it.cdpLogExtInfos; changed = true; }
              }
            }
          }
        }
      }

      return changed ? finalize(obj) : $done({});
    }

    // 8. 购物车底部推荐流接口 (mtop.alsc.eleme.cart.feeds)
    if (url.includes("mtop.alsc.eleme.cart.feeds")) {
      if (!args.hide_cart_oftenbuy) return $done({});
      const obj = JSON.parse(rawBody);
      if (!obj || !obj.data || typeof obj.data !== "object") return $done({});
      const pageData = obj.data;
      let changed = false;
      if (pageData.structure && Array.isArray(pageData.structure.root) && pageData.structure.root.length > 0) {
        pageData.structure.root = [];
        changed = true;
      }
      if (pageData.data && typeof pageData.data === "object" && Object.keys(pageData.data).length > 0) {
        pageData.data = {};
        changed = true;
      }
      return changed ? finalize(obj) : $done({});
    }

    // 9. 灰度实验开关 (victoria.abtest.app.query & jarvis.abtest.app.query)：关闭购物车瀑布流实验与首页店外弹窗实验桶
    if (url.includes("abtest.app.query")) {
      if (!args.hide_cart_oftenbuy && !args.block_popups) return $done({});
      const obj = JSON.parse(rawBody);
      const scenes = obj && obj.data && Array.isArray(obj.data.abScenes) ? obj.data.abScenes : null;
      if (!scenes) return $done({});
      let changed = false;
      for (const sc of scenes) {
        const exps = sc && Array.isArray(sc.abExperiments) ? sc.abExperiments : [];
        if (args.block_popups && sc && sc.sceneCode === "ELEME_HOME_PAGE") {
          const nextExps = exps.filter((exp) => {
            const bv = String((exp && exp.bucketValue) || "");
            const bn = String((exp && exp.bucketName) || "");
            if (bv.includes("popShow") || bv.includes("ASTRA_POP_TIMES") || bn.includes("浮层")) {
              return false;
            }
            return true;
          });
          if (nextExps.length !== exps.length) {
            sc.abExperiments = nextExps;
            changed = true;
          }
        }
        for (const exp of sc.abExperiments || []) {
          if (!exp || typeof exp !== "object") continue;
          const code = String(exp.experimentCode || "");
          if (args.hide_cart_oftenbuy && code === "GlobalCartsFeeds" && exp.bucketValue !== "{\"enable\":\"0\"}") {
            exp.bucketValue = "{\"enable\":\"0\"}";
            changed = true;
          }
        }
      }
      return changed ? finalize(obj) : $done({});
    }

    // 10. 全局购物车主接口 (alsc-buy2.ele.me/gw/mtop.alsc.trade.query.bag | mtop.trade.query.bag)
    if (url.includes("trade.query.bag")) {
      if (!args.hide_cart_oftenbuy) return $done({});
      const obj = JSON.parse(rawBody);
      if (!obj || !obj.data || typeof obj.data !== "object") return $done({});

      const bagData = obj.data;
      const dataMap = bagData.data && typeof bagData.data === "object" ? bagData.data : {};
      const OFTENBUY_KEY_RE = /(?:often_?buy|frequent_?buy|changmai|global_carts_feeds|cart_feeds|cart_recommend|recommend_shop|empty_recommend)/i;

      const oftenTemplateIds = new Set();
      if (bagData.template && typeof bagData.template === "object") {
        for (const [tid, tpl] of Object.entries(bagData.template)) {
          const tStr = `${tid} ${(tpl && tpl.name) || ""} ${(tpl && tpl.url) || ""}`;
          if (OFTENBUY_KEY_RE.test(tStr)) oftenTemplateIds.add(String(tid));
        }
      }
      if (bagData.container && Array.isArray(bagData.container.data)) {
        for (const c of bagData.container.data) {
          if (!c || typeof c !== "object") continue;
          const cStr = `${c.name || ""} ${c.url || ""}`;
          if (OFTENBUY_KEY_RE.test(cStr)) {
            if (c.name) oftenTemplateIds.add(String(c.name));
            if (Array.isArray(c.type)) {
              for (const t of c.type) oftenTemplateIds.add(String(t));
            }
          }
        }
      }

      const isOftenBuyComponent = (key, comp, nodeMeta) => {
        if (OFTENBUY_KEY_RE.test(String(key || ""))) return true;
        if (nodeMeta && typeof nodeMeta === "object") {
          if (OFTENBUY_KEY_RE.test(String(nodeMeta.code || ""))) return true;
          if (nodeMeta.templateId && oftenTemplateIds.has(String(nodeMeta.templateId))) return true;
        }
        if (!comp || typeof comp !== "object") return false;
        const tagStr = `${comp.tag || ""} ${comp.type || ""} ${comp.code || ""} ${comp.bizCode || ""} ${comp.containerType || ""}`;
        if (OFTENBUY_KEY_RE.test(tagStr)) return true;
        if (comp.type && oftenTemplateIds.has(String(comp.type))) return true;

        const f = comp.fields;
        if (f && typeof f === "object") {
          const title = String(f.title || f.headTitle || f.mainTitle || "").trim();
          const sub = String(f.subTitle || f.subtitle || f.desc || f.tips || "");
          if (title === "我常买" || sub.includes("常购门店")) return true;
          if (f.oftenBuy || f.oftenbuy || f.isOftenBuy === true || f.isOftenBuy === "true") return true;
        }
        if (comp.events && typeof comp.events === "object") {
          try {
            if (OFTENBUY_KEY_RE.test(JSON.stringify(comp.events))) return true;
          } catch (_) {}
        }
        return false;
      };

      let changed = false;

      if (bagData.hierarchy && bagData.hierarchy.structure && typeof bagData.hierarchy.structure === "object") {
        const struct = bagData.hierarchy.structure;
        const droppedKeys = new Set();

        const collectSubtree = (rootKey) => {
          if (droppedKeys.has(rootKey)) return;
          droppedKeys.add(rootKey);
          const children = struct[rootKey];
          if (Array.isArray(children)) {
            for (const ch of children) {
              collectSubtree(String(ch));
            }
          }
        };

        for (const k of Object.keys(dataMap)) {
          if (isOftenBuyComponent(k, dataMap[k], null)) {
            collectSubtree(k);
          }
        }
        for (const [parentKey, children] of Object.entries(struct)) {
          if (OFTENBUY_KEY_RE.test(parentKey)) {
            collectSubtree(parentKey);
            continue;
          }
          if (Array.isArray(children)) {
            for (const ch of children) {
              const ck = String(ch);
              if (isOftenBuyComponent(ck, dataMap[ck], null)) {
                collectSubtree(ck);
              }
            }
          }
        }

        if (droppedKeys.size > 0) {
          for (const parentKey of Object.keys(struct)) {
            if (droppedKeys.has(parentKey)) {
              delete struct[parentKey];
              changed = true;
              continue;
            }
            if (Array.isArray(struct[parentKey])) {
              const nextArr = struct[parentKey].filter((ch) => !droppedKeys.has(String(ch)));
              if (nextArr.length !== struct[parentKey].length) {
                struct[parentKey] = nextArr;
                changed = true;
              }
            }
          }
          for (const dk of droppedKeys) {
            if (dk in dataMap) {
              delete dataMap[dk];
              changed = true;
            }
          }
        }
      }

      if (bagData.structure && Array.isArray(bagData.structure.root)) {
        const origRoot = bagData.structure.root;
        const droppedCodes = new Set();
        const nextRoot = origRoot.filter((node) => {
          const code = String((node && node.code) || "");
          if (isOftenBuyComponent(code, dataMap[code], node)) {
            if (code) droppedCodes.add(code);
            return false;
          }
          return true;
        });
        if (nextRoot.length !== origRoot.length) {
          bagData.structure.root = nextRoot;
          changed = true;
        }
        for (const dc of droppedCodes) {
          if (dc in dataMap) {
            delete dataMap[dc];
            changed = true;
          }
        }
      }

      for (const topKey of ["oftenBuy", "oftenbuy", "oftenBuyData", "oftenBuyList", "oftenBuyShops", "cartFeeds", "recommendShops"]) {
        if (topKey in bagData && bagData[topKey] != null) {
          delete bagData[topKey];
          changed = true;
        }
      }

      return changed ? finalize(obj) : $done({});
    }

    // 11. 淘宝系闪屏开屏与视频闪屏兜底清空
    if (url.includes("mtop.taobao.wireless.home.splash")) {
      if (!args.block_popups) return $done({});
      const obj = JSON.parse(rawBody);
      if (obj && obj.data && typeof obj.data === "object") {
        if (obj.data.containers && typeof obj.data.containers === "object") {
          for (const key of ["splash_home_base", "splash_shopping_base"]) {
            const base = obj.data.containers[key] && obj.data.containers[key].base;
            if (base && Array.isArray(base.sections)) {
              for (const sec of base.sections) {
                if (sec && sec.bizData && typeof sec.bizData === "object") {
                  if ("taobao-splash" in sec.bizData) sec.bizData["taobao-splash"] = { data: [] };
                  if ("cite-splash" in sec.bizData) sec.bizData["cite-splash"] = { data: [] };
                }
              }
            }
          }
        }
        if (obj.data.preload && typeof obj.data.preload === "object") {
          obj.data.preload = {};
        }
        obj.data = Object.keys(obj.data.containers || {}).length > 0 ? obj.data : {};
        return finalize(obj);
      }
      return $done({});
    }

    if (url.includes("mtop.taobao.cloudvideo.video.query") || url.includes("miniapp.popup") || url.includes("eleme.bulletin") || url.includes("mtop.o2o.ad")) {
      if (!args.block_popups) return $done({});
      const obj = JSON.parse(rawBody);
      if (obj && obj.data && typeof obj.data === "object") {
        obj.data = {};
        return finalize(obj);
      }
      return $done({});
    }

    return $done({});
  } catch (_) {
    return $done({});
  }
})();
