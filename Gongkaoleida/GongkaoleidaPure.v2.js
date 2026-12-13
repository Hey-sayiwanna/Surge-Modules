/*
 * Hey公考雷达！（适配公考雷达 6.8.0）脚本 v2，比 v1 多三处：
 *   · 国央企：首页 enterpriseBadge 整个置空（服务器有时自己就回 null），标签栏不再出「海量好岗稳定优选」图片，只显示「国央企」文字；
 *   · 公告 / 职位标签的「99+」：公告页（home/v5/index）、职位页（v5_4_8/index/jobs）的返回是加密的改不了，
 *     改成在请求里把「上次看职位 / 公告的时间」报成现在，服务器算出来的新增数就是 0（请求脚本）；
 *   · 我的页：「开星钻 VIP」卡片下面每秒跳一次的「限时优惠券」倒计时去掉（v5_4_3/my/vipCardInfo），
 *     怀疑是它每秒刷新页面，打断了下面两排横滑图标。
 * v1 原有：
 *   · v2/ad/info：广告位全部清空（1002 首页弹窗、1003 右下角浮窗、1007 / 1023 我的页省考横条、1027 社区横条…），isOpenAd 置 0；
 *   · v5/getGlobalPopupInfo：不弹全局弹窗；v1/getUserOpenCreenAdStatus：不出开屏广告；
 *   · home/v6/index：首页去角标（图标右上角「放心学 / 省考」、公告 / 职位旁「99+」），精选考试、推荐公告等内容不动；
 *   · v5/my/index：我的页去掉「活动」「帮助中心」两块，工具图标右上角的角标也去掉。
 */
(() => {
  const url = (typeof $request !== "undefined" && $request && $request.url) || "";
  const path = url.replace(/^https?:\/\/[^/]+/, "").split("?")[0];
  const isResp = typeof $response !== "undefined" && $response;

  if (!isResp) {
    // 请求：只改 body 里对方标签的「上次刷新时间」，格式原样保留
    const rb = $request && $request.body;
    if (typeof rb !== "string" || !rb) return $done({});
    const now = String(Math.floor(Date.now() / 1000));
    const key = /\/home\/v5\/index$/.test(path) ? "jobLastRefreshTime"
      : /\/index\/jobs$/.test(path) ? "articleLastRefreshTime" : "";
    if (!key) return $done({});
    const re = new RegExp('("' + key + '"\\s*:\\s*)"?\\d*"?');
    if (!re.test(rb)) return $done({});
    const nb = rb.replace(re, '$1"' + now + '"');
    return $done(nb !== rb ? { body: nb } : {});
  }

  const body = $response.body;
  if (typeof body !== "string" || !body) return $done({});
  let j;
  try { j = JSON.parse(body); } catch (e) { return $done({}); }
  const d = j && j.data;
  if (!d || typeof d !== "object") return $done({});
  let changed = false;
  const set = (o, k, v) => { if (o && typeof o === "object" && k in o && JSON.stringify(o[k]) !== JSON.stringify(v)) { o[k] = v; changed = true; } };
  const clearTags = (arr, key) => { if (Array.isArray(arr)) for (const x of arr) set(x, key, ""); };

  if (/\/ad\/info$/.test(path)) {
    set(d, "list", []);
    set(d, "isOpenAd", 0);
  } else if (/\/getGlobalPopupInfo$/.test(path)) {
    set(d, "isPopup", 0);
    set(d, "popupInfo", null);
  } else if (/\/getUserOpenCreenAdStatus$/.test(path)) {
    set(d, "isOpenAd", 0);
  } else if (/\/home\/v6\/index$/.test(path)) {
    clearTags(d.toolBars, "tag");
    set(d, "newArticleNum", 0);
    set(d, "newJobNum", 0);
    if (Array.isArray(d.guideCardList)) for (const c of d.guideCardList) set(c, "newCount", 0);
    set(d, "enterpriseBadge", null);
  } else if (/\/my\/vipCardInfo$/.test(path)) {
    set(d, "couponInfo", null);
  } else if (/\/my\/index$/.test(path)) {
    set(d, "activitiesBar", []);
    set(d, "helpCenterBar", []);
    clearTags(d.toolBar, "tag");
    clearTags(d.userBar, "tag");
  }
  $done(changed ? { body: JSON.stringify(j) } : {});
})();
