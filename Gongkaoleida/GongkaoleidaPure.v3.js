/*
 * Hey公考雷达！v3（适配公考雷达 6.8.0）
 * 只改 api.gongkaoleida.com 的七个接口返回值，别的请求不碰：
 *   · v2/ad/info：广告位全部清空（1002 首页弹窗、1003 右下角浮窗、1007 / 1023 我的页横条、1027 社区横条…），isOpenAd 置 0；
 *   · v5/getGlobalPopupInfo：不弹全局弹窗；v1/getUserOpenCreenAdStatus：不出开屏广告；
 *   · home/v6/index：消息页（versionType=MSG）清空底部「推荐公告」列表；首页去图标角标、公告 / 职位旁「99+」、国央企角标；
 *   · v5/my/index：只去掉工具图标右上角的角标，保留活动与帮助中心板块，避免页面高度塌陷影响横滑；
 *   · v5_3_0/faq/remind/index & v6/remind/examDynamic：清掉「新考试提醒」顽固红点并同步扣减消息未读总数，消息列表标为已读。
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
    if (/[?&]versionType=MSG(?:&|$)/.test(url)) {
      set(d, "list", []);
      set(d, "isLastPage", "1");
    } else {
      clearTags(d.toolBars, "tag");
      set(d, "newArticleNum", 0);
      set(d, "newJobNum", 0);
      if (Array.isArray(d.guideCardList)) for (const c of d.guideCardList) set(c, "newCount", 0);
      if (d.enterpriseBadge && typeof d.enterpriseBadge === "object") { set(d.enterpriseBadge, "stableText", ""); set(d.enterpriseBadge, "newCount", "0"); }
    }
  } else if (/\/my\/index$/.test(path)) {
    clearTags(d.toolBar, "tag");
    clearTags(d.userBar, "tag");
  } else if (/\/faq\/remind\/index$/.test(path)) {
    let removed = 0;
    if (Array.isArray(d.list)) {
      for (const x of d.list) {
        if (x && (x.type === "new_exam" || x.title === "新考试提醒")) {
          const n = Number(x.unReadNum) || 0;
          if (n > 0) removed += n;
          set(x, "unReadNum", 0);
        }
      }
    }
    if (removed > 0 && typeof d.unReadTotal === "number") {
      set(d, "unReadTotal", Math.max(0, d.unReadTotal - removed));
    }
  } else if (/\/remind\/examDynamic$/.test(path)) {
    if (Array.isArray(d.list)) {
      for (const x of d.list) set(x, "isRead", 1);
    }
  }
  $done(changed ? { body: JSON.stringify(j) } : {});
})();
