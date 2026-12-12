/*
 * 小蚕霸王餐去广告与界面精简 v1（适配小蚕霸王餐 3.23.5）
 * Surge / Egern / Loon / Quantumult X 通用
 *
 * 小蚕所有接口都走 https://gw.xiaocantech.com/rpc，靠请求头 methodname 区分。
 * 只处理下面列出的方法，其余请求原样放行（第一行就返回，不解析 JSON）。
 *
 * 开关（Surge 模块参数 / Loon 插件参数）：
 *   dy：去掉底栏「抖音补贴」（默认开）
 *   jg：首页金刚区只留小蚕自家入口（挑战赛、红包雨、开红包、购物返现、爆品好价；默认开）
 */
function opts() {
  const o = { dy: 1, jg: 1 };
  const MAP = { dy: "dy", jg: "jg", "去掉底栏抖音补贴": "dy", "金刚区只留小蚕入口": "jg" };
  const put = (k, v) => {
    const key = MAP[k];
    if (!key || v === undefined || v === null) return;
    if (typeof v === "boolean") { o[key] = v ? 1 : 0; return; }
    const s = String(v).trim();
    if (!s || s.startsWith("{{{")) return;
    o[key] = (s === "true" || Number(s)) ? 1 : 0;
  };
  try {
    const POS = ["dy", "jg"]; // Loon 的 argument=[{dy},{jg}] 可能按顺序传成数组或「a,b」
    if (Array.isArray($argument)) {
      $argument.forEach((v, i) => put(POS[i], v));
    } else if (typeof $argument === "object" && $argument !== null) {
      for (const k of Object.keys($argument)) put(k, $argument[k]);
    } else if (typeof $argument === "string" && $argument && $argument.indexOf("=") < 0) {
      $argument.replace(/^\[|\]$/g, "").split(",").forEach((v, i) => put(POS[i], v.replace(/^["'\s]+|["'\s]+$/g, "")));
    } else if (typeof $argument === "string" && $argument) {
      for (const pair of $argument.split("&")) {
        const i = pair.indexOf("=");
        if (i <= 0) continue;
        let k = pair.slice(0, i).trim(), v = pair.slice(i + 1).trim();
        try { k = decodeURIComponent(k); v = decodeURIComponent(v); } catch (_) {}
        put(k, v);
      }
    }
  } catch (_) {}
  return o;
}

// 运营位：整组清空（value 置空数组，等于后台没配）
// 首页：底部横条、顶部广告皮肤、搜索框广告词 / 右侧图标、安心保障横条、资讯轮播、各种跳小程序横幅、贴纸角标
// 新人：新人视频、新人三单、新人教程
// 我的：入驻横幅、悬浮窗、小游戏、电商返利、福利专区三块、快捷入口广告、左侧悬浮、SDK 广告位
// 会员：悬浮窗、进页弹窗、商业权益（外卖红包 / 抖音券 / 打车券）、各类横幅
// 弹窗：升级 / 运营 / 新弹窗
const SLUG_DROP = new Set([
  "HOME_BOTTOM", "AGG_HOME_BOTTOM", "INTEGRATEHOME_THEMESKIN", "SEARCH_BG_WORD", "SEARCH_RIGHT",
  "SAFETY_GUARANTEE_NEW", "BESTSELLERS_TAG", "EVENT_TAG", "TD_THEME_STICKER", "KJ_THEME_STICKER",
  "MESSAGE_PLACE", "MESSAGE_PLACE_NEW", "BARGAIN_HOME_SEEDS", "MAIN_TO_DAODIAN_MINI", "MAIN_TO_TANDIAN_MINI",
  "HOME_KJBANNER_TO_MINI", "DOUYIN_BANNER", "UP_FRIST_PAGE_GIF",
  "NEW_USER_VIDEO", "NEW_USER_THREE_ORDER", "NEWUSER_GUIDE_ABTEST",
  "USERCENTER_BWC", "USERCENTER_TD", "USERCENTER_NOTICE", "USERCENTER_FLOATING_WINDOW", "USERCENTER_AD",
  "MY_BOTTOM", "GAME_ENTRANCE", "USER_BAIDU_CPS", "MEITUAN_PERSONALTIPS", "FULI_MODEL", "FULI_MODEL_TWO",
  "FULI_MODEL_THREE", "MYPAGE_SHORTCUTS", "MYPAGE_LEFT_FLOATING",
  "MEMBER_FLOATING_WINDOW", "MEMBER_CENTER_POPUP", "MEMBER_COMMERCIAL_BENEFIT", "BQT_BANNER_AD",
  "VIP_BANNER", "MEMBER_CUBEBANNER", "VIP_LIMIT_TIME",
  "UPGRADE_POPUP", "OPS_POPUP", "POPUP_NEW"
]);
// 金刚区保留：跳小蚕自家活动页的（挑战赛、红包雨、开红包、购物返现、爆品好价）；美团 / 淘宝 / 京东 / 抖音等外链、拉群一律去掉
const OWN = /^https?:\/\/(?:[\w-]+\.)*(?:hzaiguojiang\.com|djtaoke\.cn|xiaocantech\.com|xinyifm\.cn)\//i;

function pj(s) { try { return typeof s === "string" ? JSON.parse(s) : s; } catch (_) { return null; } }

const H = {
  "PlacementMatchService.BatchMatchPlacement": (j, o) => {
    const rs = j.resources;
    if (!Array.isArray(rs)) return false;
    let ch = false;
    for (const r of rs) {
      if (!r || !Array.isArray(r.value) || !r.value.length) continue;
      const s = r.resource_slug;
      if (SLUG_DROP.has(s) || (s === "SECOND_TAB" && o.dy)) { r.value = []; ch = true; continue; }
      if (s === "HOME_TAB") {
        // 首页列表上方的分类标签：只留小蚕原生的（tab_type 1，如「爆品好价」），去掉跳外部 H5 的（如「水果果切」）
        const v = r.value.filter((it) => { const c = pj(it && it.content); return !c || String(c.tab_type) === "1"; });
        if (v.length && v.length !== r.value.length) { r.value = v; ch = true; }
      } else if (s === "XC_JG" && o.jg) {
        const v = r.value.filter((it) => {
          const c = pj(it && it.content);
          if (!c) return true;
          const u = String((String(c.redirection) === "2" ? c.app_web_url : c.web_url) || "").trim();
          return OWN.test(u) && !/groupqr/i.test(u);
        });
        if (v.length !== r.value.length) { r.value = v; ch = true; }
      } else if (s === "SIGNUP_AD_A") {
        // 报名页原生广告：保持关闭（2）
        for (const it of r.value) {
          const c = pj(it && it.content);
          if (c && c.native_ad_open !== 2) { c.native_ad_open = 2; it.content = JSON.stringify(c); ch = true; }
        }
      }
    }
    return ch;
  },

  // 启动后的「勋章点亮」全屏动画弹窗（勋章墙照常能看）
  "SilkwormVipAchievements.GetBadgeOverview": (j) => {
    if (!("notice" in j) || j.notice == null) return false;
    delete j.notice; return true;
  },
  // 会员相关弹窗：标成「已经弹过」
  "SilkwormVipMobile.VipPopup": (j) => {
    if (!Array.isArray(j.list)) return false;
    let ch = false;
    for (const it of j.list) if (it && it.is_showed !== true) { it.is_showed = true; ch = true; }
    return ch;
  },
  "SilkwormVipMobile.RebornCouponPopup": (j) => {
    if (!j.data || j.data.is_showed === true) return false;
    j.data.is_showed = true; return true;
  },
  // 新人 / 开通会员 / 下单奖励弹窗
  "NewUserMobileService.IsShowActiveVipPopup": hideShow,
  "NewUserMobileService.IsShowOrderAwardPopup": hideShow,
  "NewUserMobileService.IsNewUserAndShowPopup": hideShow,
  "NewUserMobileService.NewMemberPopup": hideShow,
  // 挑战赛弹窗
  "ChallengeService.MAChallengePopUp": (j) => {
    const d = j.data;
    if (!d || (d.pop_up == null && d.vip_pop_up == null)) return false;
    d.pop_up = null; d.vip_pop_up = null; return true;
  },
  // 首页红包引导、红包雨弹窗、免费抽奖弹窗、首页新手引导
  "SilkwormShareSupportService.CheckActivityEligibility": (j) => {
    let ch = false;
    for (const k of ["show_red_packet_guide", "show_red_packet_rain_popup", "show_free_lottery_popup", "show_home_guide_v2"]) {
      if (j[k] === true) { j[k] = false; ch = true; }
    }
    return ch;
  },
  // 启动强制全屏页、庆祝动画、页面礼包、免费抽奖入口提示、App Store 评分弹窗
  "SilkwormMobileMarketingService.GetUserMarketingInfoV2": (j) => {
    let ch = false;
    const off = (obj, k) => { if (obj && obj[k] === true) { obj[k] = false; ch = true; } };
    off(j, "if_force_screen"); off(j, "if_celebrate"); off(j, "if_page_gift"); off(j, "show_vip_gift_tip");
    if (Array.isArray(j.user_force_screen_list) && j.user_force_screen_list.length) { j.user_force_screen_list = null; ch = true; }
    if (j.show_free_lottery) off(j.show_free_lottery, "if_show");
    if (j.user_marketing) { off(j.user_marketing, "if_in_app_review"); off(j.user_marketing, "if_show_course"); off(j.user_marketing, "if_order_show_course"); }
    return ch;
  },
  // 首页「xx 获得全额返」滚动条、会员页各种「xx 刚领了红包」滚动条
  "NewUserMobileService.GetFullRewardBanner": (j) => emptyList(j, "users"),
  "SilkwormFreeOrderClient.RollingInfo": (j) => emptyList(j, "list"),
  "VipRightsService.TencentVipUsersBanner": (j) => emptyList(j, "users"),
  "VipRightsService.SignInUsersBanner": (j) => emptyList(j, "users"),
  "VipRightsService.FreeOrderUsersBanner": (j) => emptyList(j, "users")
};

function hideShow(j) {
  let ch = false;
  for (const k of ["show", "target_show"]) if (j[k] === true) { j[k] = false; ch = true; }
  return ch;
}
function emptyList(j, k) {
  if (!Array.isArray(j[k]) || !j[k].length) return false;
  j[k] = []; return true;
}

(() => {
  const done = (o) => $done(o || {});
  if (typeof $response === "undefined" || !$response || typeof $response.body !== "string") return done();

  const hd = ($request && $request.headers) || {};
  let method = hd.methodname || hd.MethodName || hd.Methodname || "";
  if (!method) for (const k in hd) if (k.toLowerCase() === "methodname") { method = hd[k]; break; }
  const fn = H[method];
  if (!fn) return done();

  let j;
  try { j = JSON.parse($response.body); } catch (_) { return done(); }
  if (!j || typeof j !== "object") return done();
  let changed = false;
  try { changed = fn(j, opts()) === true; } catch (_) { changed = false; }
  return changed ? done({ body: JSON.stringify(j) }) : done();
})();
