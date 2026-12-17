/*
 * Hey公考雷达！v2（适配公考雷达 6.8.0）
 * 只改 api.gongkaoleida.com 的五个接口返回值，别的请求不碰：
 *   · v2/ad/info：广告位全部清空（1002 首页弹窗、1003 右下角浮窗、1007 / 1023 我的页横条、1027 社区横条…），isOpenAd 置 0；
 *   · v5/getGlobalPopupInfo：不弹全局弹窗；v1/getUserOpenCreenAdStatus：不出开屏广告；
 *   · home/v6/index：仅处理首页（跳过消息页 versionType=MSG），去图标右上角角标、公告 / 职位旁的「99+」、国央企角标；
 *   · v5/my/index：只去掉工具图标右上角的角标，保留活动与帮助中心板块，避免页面高度塌陷影响横滑。
 */
(() => {
  const url = (typeof $request !== "undefined" && $request && $request.url) || "";
  const path = url.replace(/^https?:\/\/[^/]+/, "").split("?")[0];
  const body = typeof $response !== "undefined" && $response ? $response.body : null;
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
    if (/[?&]versionType=MSG(?:&|$)/.test(url)) return $done({});
    clearTags(d.toolBars, "tag");
    set(d, "newArticleNum", 0);
    set(d, "newJobNum", 0);
    if (Array.isArray(d.guideCardList)) for (const c of d.guideCardList) set(c, "newCount", 0);
    if (d.enterpriseBadge && typeof d.enterpriseBadge === "object") { set(d.enterpriseBadge, "stableText", ""); set(d.enterpriseBadge, "newCount", "0"); }
  } else if (/\/my\/index$/.test(path)) {
    clearTags(d.toolBar, "tag");
    clearTags(d.userBar, "tag");
  }
  $done(changed ? { body: JSON.stringify(j) } : {});
})();
