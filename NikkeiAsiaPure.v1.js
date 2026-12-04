/*
 * 日经亚洲 Nikkei Asia (nikkeiasia-iOS) 去广告与首页精简脚本 v1
 * 作用范围：过滤 GetPage (LandingPage) blocks 数组中的 PageWideBannerWithAdBlock 广告模块及 EventReportsBlock / Spotify CodeBlock 推广块。
 * 合规边界：严格不触碰 ValidateReceipt、GetPurchases、SignNaAccessToken 及文章 free / paywallState 等订阅鉴权字段。
 */
(function () {
  if (typeof $response === "undefined" || !$response || !$response.body) {
    return $done({});
  }

  function parseArgs(raw) {
    var res = { rm_ad: true, rm_promo: true, rm_banner: false };
    if (!raw) return res;
    if (typeof raw === "object") {
      for (var k in raw) {
        if (Object.prototype.hasOwnProperty.call(raw, k)) {
          var v = String(raw[k]).toLowerCase();
          res[k] = v !== "false" && v !== "0" && v !== "off";
        }
      }
      return res;
    }
    if (typeof raw === "string") {
      var pairs = raw.split("&");
      for (var i = 0; i < pairs.length; i++) {
        var idx = pairs[i].indexOf("=");
        if (idx > 0) {
          var key = decodeURIComponent(pairs[i].slice(0, idx).trim());
          var val = decodeURIComponent(pairs[i].slice(idx + 1).trim()).toLowerCase();
          res[key] = val !== "false" && val !== "0" && val !== "off";
        }
      }
    }
    return res;
  }

  var args = parseArgs(typeof $argument !== "undefined" ? $argument : null);
  if (!args.rm_ad && !args.rm_promo && !args.rm_banner) {
    return $done({});
  }

  var obj;
  try {
    obj = JSON.parse($response.body);
  } catch (e) {
    return $done({});
  }

  var page = obj && obj.data && obj.data.getPage;
  if (!page || !Array.isArray(page.blocks)) {
    return $done({});
  }

  var origBlocks = page.blocks;
  var nextBlocks = [];
  var changed = false;

  for (var i = 0; i < origBlocks.length; i++) {
    var blk = origBlocks[i];
    if (!blk || typeof blk !== "object") {
      nextBlocks.push(blk);
      continue;
    }
    var tn = blk.__typename || "";
    var vw = blk.view || "";
    var nm = (blk.name || "").toLowerCase();

    if (args.rm_ad && (tn === "PageWideBannerWithAdBlock" || vw === "pagewide_banner_with_ad" || vw.indexOf("_ad") !== -1)) {
      changed = true;
      continue;
    }
    if (args.rm_promo && (tn === "EventReportsBlock" || vw === "event_reports" || (tn === "CodeBlock" && (vw === "spotify" || nm === "spotify")))) {
      changed = true;
      continue;
    }
    if (args.rm_banner && (tn === "PagewideBannerBlock" || vw === "pagewide_banner")) {
      changed = true;
      continue;
    }
    nextBlocks.push(blk);
  }

  if (!changed) {
    return $done({});
  }

  page.blocks = nextBlocks;
  return $done({ body: JSON.stringify(obj) });
})();
