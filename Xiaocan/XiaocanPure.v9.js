/*
 * 小蚕霸王餐去广告与界面精简 v9（适配小蚕霸王餐 3.23.8）
 * Surge / Egern / Loon / Quantumult X 通用
 *
 * 小蚕业务接口统一走 https://gw.xiaocantech.com/rpc，按请求头 methodname 区分。
 *
 * v9：
 *   1. 修复开屏结束后首页先闪 0.25s 游客界面（「新人专属免单资格 · 登录领取」）及顶栏纯红底图跨洋走 GitHub
 *      Raw 加载引发的「外卖红包限时福利 → 白框 → 纯红顶栏」三段跳变：
 *      - Surge 端顶栏纯红占位图改为本地 web.xinyifm.cn Map Local Base64 0.5ms 直出，彻底消除跨洋拉图延迟；
 *      - 新增冷启动毫秒级本地预热（XiaocanPure-Boot 请求阶段）：自动缓存 4 份带随机时间戳防缓存的远程启动配置
 *        （version / native_order_config / mt_vip_config / app_config，6h 自动刷新，随版本号自动失效）、
 *        网关初始化 /g/pa（动态校准实时 server_time）、首波冷启动登录态 GetClientUserInfo（第 1 次 1ms 本地秒回让首页
 *        首帧直接以已登录 VIP 态挂载，10ms 后的第 2 次并发请求及会员/赚钱/我的页照常走线上实时同步蚕豆余额与等级）
 *        以及未定位首屏骨架 BatchMatchPlacement（动态套用当前金刚区开关参数，定位完成后自动走线上刷新）。
 *   2. 冷启动 x-vayne=0 窗口期的弹窗探测请求在请求阶段直接本地秒回安全空结果（保留响应阶段 401 兜底双保险），
 *      并恢复 Surge 无改动响应的 $done() 零拷贝直通，避免 60+ 条透传 RPC 触发多余桥接写回。
 *
 * 开关（Surge 模块参数 / Loon 插件参数）：
 *   kk（去掉首页金刚区）：1=整块去掉（默认），0=按 jg 参数显示顶部图标
 *   jg（金刚区保留）：当 kk=0 时生效，用 / 或 、 分隔想留下的图标名（默认「美团红包/淘宝红包/京东红包」）
 */
const IS_QX = typeof $task !== "undefined";
const IS_LOON = typeof $loon !== "undefined";
const IS_SURGE = !IS_QX && !IS_LOON && typeof $environment !== "undefined" && !!($environment["surge-version"] || $environment["surge-build"]);
const HEAD = IS_SURGE
  ? "https://web.xinyifm.cn/oss/xc-app-assets/xc_pure_head.gif"
  : "https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/Xiaocan/head.gif"; // 750x150 纯色 #ff1633
const HEAD_W = 750, HEAD_H = 150, HEAD_COLOR = "#ff1633";
const DEFAULT_JG = "美团红包/淘宝红包/京东红包";
const AD_EXP_IDS = new Set([181, 226]);
const AD_EXP_NAME_RE = /(?:tobid|gromore|pangle|csj|sigmob|splash|open_ad|adn)/i;

const TTL_CFG_MS = 6 * 3600 * 1000;      // 远程静态启动配置 6 小时自动刷新
const TTL_GPA_MS = 12 * 3600 * 1000;     // /g/pa 网关配置 12 小时自动刷新
const TTL_BMP0_MS = 6 * 3600 * 1000;     // 冷启动未定位首屏骨架 6 小时自动刷新
const TTL_UINFO_MS = 24 * 3600 * 1000;   // 登录态缓存（每次冷启动第 2 波及进我的/会员页实时覆盖更新）
const BOOT_WINDOW_MS = 4500;             // 仅在 /g/pa 触发后的 4.5 秒冷启动窗口内启用首屏秒回

function readStore(key) {
  try {
    if (typeof $persistentStore !== "undefined" && $persistentStore) return $persistentStore.read(key);
    if (typeof $prefs !== "undefined" && $prefs) return $prefs.valueForKey(key);
  } catch (_) {}
  return null;
}
function writeStore(key, val) {
  try {
    const s = typeof val === "string" ? val : JSON.stringify(val);
    if (typeof $persistentStore !== "undefined" && $persistentStore) return $persistentStore.write(s, key);
    if (typeof $prefs !== "undefined" && $prefs) return $prefs.setValueForKey(s, key);
  } catch (_) {}
  return false;
}

function opts() {
  const o = { kk: 1, jg: DEFAULT_JG };
  const MAP = { kk: "kk", "去掉首页金刚区": "kk", jg: "jg", "金刚区保留": "jg" };
  const put = (k, v) => {
    const key = MAP[k];
    if (!key || v === undefined || v === null) return;
    if (key === "kk") {
      if (typeof v === "boolean") { o.kk = v ? 1 : 0; return; }
      const s = String(v).trim().replace(/^["']+|["']+$/g, "");
      if (!s || s.startsWith("{{{")) return;
      o.kk = (s === "true" || (s !== "false" && Number(s))) ? 1 : 0;
    } else if (key === "jg") {
      const s = String(v).trim().replace(/^["']+|["']+$/g, "").trim();
      if (s.startsWith("{{{")) return;
      o.jg = s;
    }
  };
  try {
    if (Array.isArray($argument)) {
      if ($argument.length >= 1) put("kk", $argument[0]);
      if ($argument.length >= 2) put("jg", $argument.slice(1).join("/"));
    } else if (typeof $argument === "object" && $argument !== null) {
      for (const k of Object.keys($argument)) put(k, $argument[k]);
    } else if (typeof $argument === "string" && $argument) {
      const raw = $argument.trim();
      if (raw.indexOf("=") >= 0 && !raw.startsWith("[")) {
        for (const pair of raw.split("&")) {
          const i = pair.indexOf("=");
          if (i <= 0) continue;
          let k = pair.slice(0, i).trim(), v = pair.slice(i + 1).trim();
          try { k = decodeURIComponent(k); v = decodeURIComponent(v); } catch (_) {}
          put(k, v);
        }
      } else {
        const inner = raw.replace(/^\[|\]$/g, "");
        const comma = inner.indexOf(",");
        if (comma < 0) {
          put("kk", inner);
        } else {
          put("kk", inner.slice(0, comma));
          put("jg", inner.slice(comma + 1));
        }
      }
    }
  } catch (_) {}
  return o;
}

const SLUG_DROP = new Set([
  "HOME_BOTTOM", "AGG_HOME_BOTTOM", "SEARCH_BG_WORD", "SEARCH_RIGHT",
  "SAFETY_GUARANTEE_NEW", "BESTSELLERS_TAG", "EVENT_TAG", "TD_THEME_STICKER", "KJ_THEME_STICKER",
  "MESSAGE_PLACE", "MESSAGE_PLACE_NEW", "BARGAIN_HOME_SEEDS", "MAIN_TO_DAODIAN_MINI", "MAIN_TO_TANDIAN_MINI",
  "HOME_KJBANNER_TO_MINI", "UP_FRIST_PAGE_GIF", "DOUYIN_BANNER",
  "NEW_USER_VIDEO", "NEW_USER_THREE_ORDER", "NEWUSER_GUIDE_ABTEST",
  "USERCENTER_BWC", "USERCENTER_TD", "USERCENTER_NOTICE", "USERCENTER_FLOATING_WINDOW", "USERCENTER_AD",
  "MY_BOTTOM", "GAME_ENTRANCE", "USER_BAIDU_CPS", "MEITUAN_PERSONALTIPS", "FULI_MODEL", "FULI_MODEL_TWO",
  "FULI_MODEL_THREE", "MYPAGE_SHORTCUTS", "MYPAGE_LEFT_FLOATING",
  "MEMBER_FLOATING_WINDOW", "MEMBER_CENTER_POPUP", "MEMBER_COMMERCIAL_BENEFIT", "BQT_BANNER_AD",
  "VIP_BANNER", "MEMBER_CUBEBANNER", "VIP_LIMIT_TIME",
  "UPGRADE_POPUP", "OPS_POPUP", "POPUP_NEW", "NEW_AGREEMENT_SING_POPUP"
]);
const OWN = /^https?:\/\/(?:[\w-]+\.)*(?:hzaiguojiang\.com|djtaoke\.cn|xiaocantech\.com|xinyifm\.cn)\//i;

function pj(s) { try { return typeof s === "string" ? JSON.parse(s) : s; } catch (_) { return null; } }

function isOwnJG(c) {
  if (!c) return false;
  const u = String((String(c.redirection) === "2" ? c.app_web_url : c.web_url) || "").trim();
  return OWN.test(u) && !/groupqr/i.test(u);
}

function matchJGItem(c, kw) {
  if (!c || !kw) return false;
  const t = String(c.title_a || "").trim();
  const pic = String((Array.isArray(c.jg_pic_list) && c.jg_pic_list[0] && c.jg_pic_list[0].name) || "").trim();
  if (kw === "自家" || kw === "小蚕") return isOwnJG(c);
  if (kw === "淘宝红包" || kw === "闪购红包" || kw === "饿了么红包" || kw === "淘宝闪购红包") {
    return /^(?:闪购|淘宝|淘宝闪购|饿了么)红包$/.test(t) || (t.indexOf("红包") >= 0 && pic.indexOf("淘宝") >= 0);
  }
  if (kw === "淘宝" || kw === "淘宝闪购" || kw === "饿了么") {
    return t === "闪购红包" || t === "闪购叠红包" || t.indexOf("淘宝") >= 0 || t.indexOf("饿了么") >= 0;
  }
  if (kw === "猫超" || kw === "天猫" || kw === "天猫超市") {
    return t.indexOf("猫超") >= 0 || t.indexOf("天猫") >= 0 || pic.indexOf("天猫") >= 0;
  }
  if (kw === "抖音" || kw === "抖音券" || kw === "抖音红包") {
    return t.indexOf("抖音") >= 0;
  }
  return t.indexOf(kw) >= 0;
}

function filterJG(list, o) {
  if (o.kk) return list.length ? [] : null;
  const raw = String(o.jg || "").trim();
  const tokens = raw ? raw.split(/[\/、，,;；|\s]+/).map((s) => s.trim()).filter(Boolean) : [];
  if (tokens.some((t) => t === "全部" || t.toLowerCase() === "all")) return null;
  if (!tokens.length) {
    const v = list.filter((it) => isOwnJG(pj(it && it.content)));
    return v.length !== list.length ? v : null;
  }
  const parsed = list.map((it) => ({ it, c: pj(it && it.content) }));
  const picked = [];
  const used = new Set();
  for (const kw of tokens) {
    for (let i = 0; i < parsed.length; i++) {
      if (used.has(i)) continue;
      if (matchJGItem(parsed[i].c, kw)) {
        used.add(i);
        picked.push(Object.assign({}, parsed[i].it, { rank_id: picked.length }));
      }
    }
  }
  return picked;
}

function plainSkin(c) {
  const img = { name: "head.gif", url: HEAD, type: "image", id: 1, videoImg: "", width: HEAD_W, height: HEAD_H };
  const size = { width: HEAD_W, height: HEAD_H };
  const s = Object.assign({
    operational_theme: 1, hotspots: "1",
    redirection: 1, redirection1: 1, try_meituan_union: false, try_meituan_union1: false
  }, c || {});
  s.titlebar_color = HEAD_COLOR; s.mini_head_color = HEAD_COLOR; s.search_button_color = HEAD_COLOR;
  for (const k of ["app_head_image_d", "h5_head_image", "mini_head_image"]) {
    s[k] = HEAD; s[k + "_list"] = [img]; s[k + "_size"] = size;
  }
  s.app_newuser_videocover_list = []; s.video_url = "";
  for (const k of ["web_url", "web_url1", "app_web_url", "app_web_url1", "applet_web_url", "applet_web_url1",
    "wx_app_id", "wx_app_id1", "wx_gh_id", "wx_gh_id1", "app_app_id", "app_app_id1", "app_gh_id", "app_gh_id1",
    "applet_app_id", "applet_app_id1", "applet_gh_id", "applet_gh_id1"]) s[k] = "";
  for (const k of ["jump_type", "jump_type1", "app_jump_type", "app_jump_type1", "applet_jump_type", "applet_jump_type1",
    "activity_id", "activity_id1"]) s[k] = null;
  return s;
}

const H = {
  "PlacementMatchService.BatchMatchPlacement": (j, o) => {
    const rs = j.resources;
    if (!Array.isArray(rs)) return false;
    let ch = false;
    for (const r of rs) {
      if (!r || !Array.isArray(r.value)) continue;
      const s = r.resource_slug;
      if (s === "INTEGRATEHOME_THEMESKIN") {
        const first = r.value[0] || {};
        const c = pj(first.content);
        r.value = [Object.assign({ rank_id: 0, resource_id: r.resource_id || 0, placement_id: 0, ab_id: 0,
          resource_slug: s, need_report: false, tracing: "", report_actions: null }, first,
          { content: JSON.stringify(plainSkin(c)) })];
        ch = true; continue;
      }
      if (!r.value.length) continue;
      if (SLUG_DROP.has(s)) { r.value = []; ch = true; continue; }
      if (s === "HOME_TAB") {
        const v = r.value.filter((it) => { const c = pj(it && it.content); return !c || String(c.tab_type) === "1"; });
        if (v.length && v.length !== r.value.length) { r.value = v; ch = true; }
      } else if (s === "XC_JG") {
        const next = filterJG(r.value, o);
        if (next !== null) { r.value = next; ch = true; }
      } else if (s === "SIGNUP_AD_A") {
        for (const it of r.value) {
          const c = pj(it && it.content);
          if (c && c.native_ad_open !== 2) { c.native_ad_open = 2; it.content = JSON.stringify(c); ch = true; }
        }
      }
    }
    return ch;
  },

  "ExperimentService.CheckUserInGroup": (j) => {
    const g = j.group;
    if (!g || typeof g !== "object") return false;
    if (AD_EXP_NAME_RE.test(String(g.name || "")) || g.id === 476 || g.id === 580) {
      delete j.group;
      return true;
    }
    return false;
  },
  "ExperimentService.IndexTracking": (j) => {
    if (!Array.isArray(j.items)) return false;
    let ch = false;
    for (const it of j.items) {
      const exp = it && it.experiment;
      if (!exp || !exp.group) continue;
      if (AD_EXP_IDS.has(Number(exp.experiment_id)) || AD_EXP_NAME_RE.test(String(exp.group.name || ""))) {
        delete exp.group;
        ch = true;
      }
    }
    return ch;
  },

  "AdMobileService.MatchPlacement": (j) => {
    const d = j.data;
    if (!d || typeof d !== "object") return false;
    let ch = false;
    if (d.ad_open !== 0) { d.ad_open = 0; ch = true; }
    if (Array.isArray(d.ad_type) && d.ad_type.length) { d.ad_type = []; ch = true; }
    if (Array.isArray(d.ad_source) && d.ad_source.length) { d.ad_source = []; ch = true; }
    for (const k of ["ios_ad_id", "ios_slot_id", "android_ad_id", "android_slot_id", "harmony_ad_id", "harmony_slot_id", "ad_photo"]) {
      if (typeof d[k] === "string" && d[k] !== "") { d[k] = ""; ch = true; }
    }
    return ch;
  },

  "NudgeMarketingApiService.GetActivities": (j) => emptyList(j, "items"),
  "NudgeMarketingApiService.GetIndexTabActivity": (j) => {
    let ch = emptyList(j, "items");
    for (const k of ["item", "activity", "data"]) {
      if (j[k] != null) { j[k] = null; ch = true; }
    }
    return ch;
  },

  "TaskCenterMobile.IsInvited": (j) => {
    let ch = false;
    for (const k of ["is_invited", "has_stock", "has_ongoing"]) {
      if (j[k] === true) { j[k] = false; ch = true; }
    }
    return ch;
  },

  "ActivityTaskMobileService.WaitClaimedPoints": (j) => {
    const d = j.data;
    if (!d || typeof d !== "object") return false;
    let ch = false;
    if (d.unreceived_point) { d.unreceived_point = 0; ch = true; }
    if (d.task_detail != null) { d.task_detail = null; ch = true; }
    return ch;
  },

  "SilkwormRiskMobile.HonestyPopup": (j) => {
    const d = j.data;
    if (!d || typeof d !== "object") return false;
    let ch = false;
    if (d.is_showed !== true) { d.is_showed = true; ch = true; }
    if (Array.isArray(d.warnings) && d.warnings.length) { d.warnings = []; ch = true; }
    return ch;
  },

  "SilkwormFreeOrderClient.UserBeenInvited": (j, o, hd) => {
    if (!/^XC;/i.test(header(hd, "user-agent"))) return false;
    let ch = false;
    if (j.is_invited === true) { j.is_invited = false; ch = true; }
    if (j.is_participate === true) { j.is_participate = false; ch = true; }
    return ch;
  },

  "VipRightsService.UserSignInDays": (j, o, hd) => {
    if (header(hd, "env") !== "" || j.is_today_signed !== false) return false;
    j.is_today_signed = true; return true;
  },

  "FusionService.GetHomeWidgets": (j) => emptyList(j, "widgets"),

  "SilkwormVipAchievements.GetBadgeOverview": (j) => {
    if (!("notice" in j) || j.notice == null) return false;
    delete j.notice; return true;
  },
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
  "NewUserMobileService.IsShowActiveVipPopup": hideShow,
  "NewUserMobileService.IsShowOrderAwardPopup": hideShow,
  "NewUserMobileService.IsNewUserAndShowPopup": (j) => {
    let ch = hideShow(j);
    if (j.activity && j.activity.show === true) { j.activity.show = false; ch = true; }
    return ch;
  },
  "NewUserMobileService.NewMemberPopup": hideShow,
  "ChallengeService.MAChallengePopUp": (j) => {
    const d = j.data;
    if (!d || (d.pop_up == null && d.vip_pop_up == null)) return false;
    d.pop_up = null; d.vip_pop_up = null; return true;
  },
  "SilkwormShareSupportService.CheckActivityEligibility": (j) => {
    let ch = false;
    for (const k of ["show_red_packet_guide", "show_red_packet_rain_popup", "show_free_lottery_popup", "show_home_guide_v2"]) {
      if (j[k] === true) { j[k] = false; ch = true; }
    }
    return ch;
  },
  "SilkwormMobileMarketingService.GetUserMarketingInfoV2": (j) => {
    let ch = false;
    const off = (obj, k) => { if (obj && obj[k] === true) { obj[k] = false; ch = true; } };
    off(j, "if_force_screen"); off(j, "if_celebrate"); off(j, "if_page_gift"); off(j, "show_vip_gift_tip");
    if (Array.isArray(j.user_force_screen_list) && j.user_force_screen_list.length) { j.user_force_screen_list = null; ch = true; }
    if (j.show_free_lottery) off(j.show_free_lottery, "if_show");
    if (j.user_marketing) { off(j.user_marketing, "if_in_app_review"); off(j.user_marketing, "if_show_course"); off(j.user_marketing, "if_order_show_course"); }
    return ch;
  },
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
function header(hd, name) {
  if (!hd) return "";
  if (hd[name] !== undefined) return String(hd[name]);
  const low = name.toLowerCase();
  for (const k in hd) if (k.toLowerCase() === low) return String(hd[k]);
  return "";
}
function b64urlDecode(s) {
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  s = s.replace(/-/g, "+").replace(/_/g, "/").replace(/=+$/, "");
  let out = "", buf = 0, bits = 0;
  for (let i = 0; i < s.length; i++) {
    const v = A.indexOf(s[i]);
    if (v < 0) continue;
    buf = (buf << 6) | v; bits += 6;
    if (bits >= 8) { bits -= 8; out += String.fromCharCode((buf >> bits) & 0xff); }
  }
  return out;
}
function parseJwtPayload(hd) {
  const t = header(hd, "x-sivir");
  const p = t.split(".");
  if (p.length !== 3) return null;
  try {
    const j = JSON.parse(b64urlDecode(p[1]));
    if (j && Number(j.UserId) > 0 && Number(j.exp) * 1000 > Date.now()) return j;
  } catch (_) {}
  return null;
}
function tokenAlive(hd) {
  return !!parseJwtPayload(hd);
}
function jwtUserId(hd) {
  const j = parseJwtPayload(hd);
  return j ? String(j.UserId) : "";
}

function mockGuestSafeBody(method) {
  if (method === "NewUserMobileService.IsNewUserAndShowPopup") {
    return '{"status":{"code":0},"activity":{"show":false,"users":null,"is_new_user":false,"source":0}}';
  }
  if (method === "NewUserMobileService.IsShowOrderAwardPopup") {
    return '{"status":{"code":0},"show":false,"order_tip":null,"is_new_user":false,"target_show":false,"target_order_tip":null}';
  }
  if (method === "ActivityTaskMobileService.WaitClaimedPoints") {
    return '{"status":{"code":0},"data":{"unreceived_point":0,"task_detail":null}}';
  }
  if (method === "PlacementMatchService.BatchMatchPlacement") {
    return '{"status":{"code":0},"resources":[]}';
  }
  return '{"status":{"code":0}}';
}

function isGuestVayne(hd) {
  const v = header(hd, "x-vayne").trim();
  return !v || v === "0" || v === "null" || v === "undefined";
}

function echo200(body, contentType) {
  const headers = {
    "Content-Type": contentType || "application/json",
    "Access-Control-Allow-Origin": "*"
  };
  return IS_QX
    ? $done({ status: "HTTP/1.1 200 OK", headers, body })
    : $done({ response: { status: 200, headers, body } });
}

const CFG_URL_RE = /^https?:\/\/web2\.realtech-inc\.com\/oss\/xc-app-assets\/configs\/(mt_vip\/mt_vip_config|kmp\/native_order_config|version|app_config)\.json(?:\?(.*))?$/i;
const GPA_URL_RE = /^https?:\/\/gw\.xiaocantech\.com\/g\/pa(?:\?|$)/i;
const GUEST_SHORTCIRCUIT = new Set([
  "NewUserMobileService.IsNewUserAndShowPopup",
  "NewUserMobileService.IsShowOrderAwardPopup",
  "ActivityTaskMobileService.WaitClaimedPoints"
]);
const BOOT_RPC_SET = new Set([
  "SilkwormService.GetClientUserInfo",
  "PlacementMatchService.BatchMatchPlacement",
  "NewUserMobileService.IsNewUserAndShowPopup",
  "NewUserMobileService.IsShowOrderAwardPopup",
  "ActivityTaskMobileService.WaitClaimedPoints"
]);

function extractVerQuery(qs) {
  if (!qs) return "";
  const m = String(qs).match(/(?:^|&)v=([0-9]+\.[0-9]+\.[0-9]+(?:\.[0-9]+)?)(?:&|$)/);
  return m ? m[1] : "";
}

function isUnlocatedHomeBmp(reqJ) {
  return !!(reqJ && typeof reqJ === "object" && Number(reqJ.city_code || 0) === 0 &&
    Array.isArray(reqJ.resource_slug) && reqJ.resource_slug.indexOf("INTEGRATEHOME_THEMESKIN") >= 0);
}

function handleBootRequest(pass) {
  const url = ($request && $request.url) || "";
  const hd = ($request && $request.headers) || {};
  const now = Date.now();

  // 1. web2.realtech-inc.com 4 份带随机毫秒防缓存参数的静态启动配置：6h 缓存 1ms 直出，加快 x-vayne 登录态初始化
  const cm = url.match(CFG_URL_RE);
  if (cm) {
    const slug = cm[1].replace(/\//g, "_");
    const qVer = extractVerQuery(cm[2]);
    const rec = pj(readStore("xc_v9_cfg_" + slug));
    if (rec && typeof rec.b === "string" && rec.b && now - Number(rec.t || 0) < TTL_CFG_MS && (!qVer || !rec.v || rec.v === qVer)) {
      return echo200(rec.b, "application/json");
    }
    return pass();
  }

  // 2. /g/pa 网关初始化（每次冷启动仅调 1 次）：标记冷启动起点，并用实时 server_time 本地 1ms 秒回
  if (GPA_URL_RE.test(url)) {
    writeStore("xc_v9_boot_ts", String(now));
    writeStore("xc_v9_uinfo_hit_ts", "0");
    const xVer = header(hd, "x-version");
    const rec = pj(readStore("xc_v9_gpa"));
    if (rec && typeof rec.b === "string" && now - Number(rec.t || 0) < TTL_GPA_MS && (!xVer || !rec.v || rec.v === xVer)) {
      const j = pj(rec.b);
      if (j && j.status && j.status.code === 0 && j.rpc_url) {
        j.server_time = Math.floor(now / 1000);
        return echo200(JSON.stringify(j), "text/plain; charset=utf-8");
      }
    }
    return pass();
  }

  // 3. gw.xiaocantech.com/rpc：非目标方法第 1 行直接放行
  const method = header(hd, "methodname");
  if (!BOOT_RPC_SET.has(method)) return pass();

  // 冷启动 x-vayne=0 抢跑请求：有效 JWT 下直接在本地回安全空响应，避免打到服务端返 401
  if (GUEST_SHORTCIRCUIT.has(method)) {
    if (isGuestVayne(hd) && tokenAlive(hd)) {
      return echo200(mockGuestSafeBody(method), "application/json");
    }
    return pass();
  }

  // 以下仅在冷启动 4.5s 窗口且令牌有效时触发
  const bootTs = Number(readStore("xc_v9_boot_ts") || 0);
  if (!bootTs || now - bootTs > BOOT_WINDOW_MS || !tokenAlive(hd)) return pass();

  const reqJ = pj($request && $request.body);
  if (!reqJ || typeof reqJ !== "object") return pass();

  // 3a. 冷启动首页第 1 次 GetClientUserInfo({"user_id":...}) 1ms 秒回让首帧即以 VIP 登录态渲染；
  //     10ms 后的第 2 次并发请求及会员/赚钱/我的页（带 silk_id）全部走线上实时同步余额并刷新缓存
  if (method === "SilkwormService.GetClientUserInfo") {
    const reqUid = reqJ.user_id ? String(reqJ.user_id) : "";
    if (!reqUid || reqJ.silk_id || reqJ.app_id) return pass();
    const lastHit = Number(readStore("xc_v9_uinfo_hit_ts") || 0);
    if (lastHit && now - lastHit < 3500) return pass();
    const jwtUid = jwtUserId(hd);
    const rec = pj(readStore("xc_v9_uinfo"));
    if (rec && rec.uid === reqUid && rec.uid === jwtUid && typeof rec.b === "string" && rec.b && now - Number(rec.t || 0) < TTL_UINFO_MS) {
      writeStore("xc_v9_uinfo_hit_ts", String(now));
      return echo200(rec.b, "application/json");
    }
    return pass();
  }

  // 3b. 冷启动未定位首屏骨架 BatchMatchPlacement（city_code===0）：动态执行金刚区与纯红顶栏净化后 1.5ms 秒回
  if (method === "PlacementMatchService.BatchMatchPlacement" && isUnlocatedHomeBmp(reqJ)) {
    const vNum = String(reqJ.version_number || "");
    const rec = pj(readStore("xc_v9_bmp0"));
    if (rec && typeof rec.b === "string" && rec.b && now - Number(rec.t || 0) < TTL_BMP0_MS && (!vNum || !rec.v || rec.v === vNum)) {
      const j = pj(rec.b);
      if (j && Array.isArray(j.resources)) {
        try { H["PlacementMatchService.BatchMatchPlacement"](j, opts(), hd); } catch (_) {}
        return echo200(JSON.stringify(j), "application/json");
      }
    }
  }
  return pass();
}

(() => {
  const pass = () => (IS_QX ? $done({}) : $done());
  if (typeof $response === "undefined" || !$response) {
    try { return handleBootRequest(pass); } catch (_) { return pass(); }
  }

  const url = ($request && $request.url) || "";
  const hd = ($request && $request.headers) || {};
  const rawSt = $response.status || $response.statusCode || "";
  const status = typeof rawSt === "number" ? rawSt : (Number(rawSt) || Number(String(rawSt).replace(/^\S+\s+(\d+).*$/, "$1")) || 0);
  const rawBody = $response.body;

  // 缓存 4 份远程静态启动配置
  const cm = url.match(CFG_URL_RE);
  if (cm) {
    if (status === 200 && typeof rawBody === "string" && rawBody.length > 10) {
      const j = pj(rawBody);
      if (j && typeof j === "object") {
        const slug = cm[1].replace(/\//g, "_");
        writeStore("xc_v9_cfg_" + slug, { t: Date.now(), v: extractVerQuery(cm[2]), b: rawBody });
      }
    }
    return pass();
  }

  // 缓存 /g/pa 网关配置
  if (GPA_URL_RE.test(url)) {
    writeStore("xc_v9_boot_ts", String(Date.now()));
    if (status === 200 && typeof rawBody === "string" && rawBody.length > 20) {
      const j = pj(rawBody);
      if (j && j.status && j.status.code === 0 && j.rpc_url) {
        writeStore("xc_v9_gpa", { t: Date.now(), v: header(hd, "x-version"), b: rawBody });
      }
    }
    return pass();
  }

  const method = header(hd, "methodname");
  const guestWithValidJwt = isGuestVayne(hd) && tokenAlive(hd);

  if ((status === 401 || status === 403) && guestWithValidJwt) {
    const body = mockGuestSafeBody(method);
    const headers = {};
    const src = $response.headers || {};
    for (const k in src) if (!/^(content-length|content-encoding|transfer-encoding)$/i.test(k)) headers[k] = src[k];
    headers["Content-Type"] = "application/json";
    return $done({ status: IS_QX ? "HTTP/1.1 200 OK" : 200, headers, body });
  }

  const isUinfo = method === "SilkwormService.GetClientUserInfo";
  const fn = H[method];
  if (!fn && !isUinfo && !guestWithValidJwt) return pass();
  if (typeof rawBody !== "string" || !rawBody) return pass();

  let j;
  try { j = JSON.parse(rawBody); } catch (_) { return pass(); }
  if (!j || typeof j !== "object") return pass();

  if (guestWithValidJwt && j.status && (j.status.code === 401 || j.status.code === 10401 || j.status.code === 40001)) {
    return $done({ body: mockGuestSafeBody(method) });
  }

  // 实时刷新登录态缓存（涵盖冷启动第 2 波及每次进会员/赚钱/我的页）
  if (isUinfo) {
    if (status === 200 && j.status && j.status.code === 0 && j.user_info && Number(j.user_info.user_id) > 0) {
      writeStore("xc_v9_uinfo", { t: Date.now(), uid: String(j.user_info.user_id), b: rawBody });
    }
    return pass();
  }

  // 缓存未定位首屏骨架（预剔除纯广告槽位把体积从 78KB 压到 ~14KB，同时完整保留原始 XC_JG 确保随时改金刚区参数即时生效）
  if (method === "PlacementMatchService.BatchMatchPlacement" && status === 200 && j.status && j.status.code === 0 && Array.isArray(j.resources)) {
    const reqJ = pj($request && $request.body);
    if (isUnlocatedHomeBmp(reqJ)) {
      try {
        const snap = JSON.parse(rawBody);
        for (const r of snap.resources) if (r && Array.isArray(r.value) && r.value.length && SLUG_DROP.has(r.resource_slug)) r.value = [];
        writeStore("xc_v9_bmp0", { t: Date.now(), v: String(reqJ.version_number || ""), b: JSON.stringify(snap) });
      } catch (_) {}
    }
  }

  if (!fn) return pass();
  let changed = false;
  try { changed = fn(j, opts(), hd) === true; } catch (_) { changed = false; }
  return changed ? $done({ body: JSON.stringify(j) }) : pass();
})();
