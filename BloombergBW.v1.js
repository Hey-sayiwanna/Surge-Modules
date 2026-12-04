/*
 * 彭博商業周刊/中文版（繁體版）去廣告與精簡圖標腳本 v1
 * 適用客戶端：iPhone / iPad 雙端通用（自動適配路徑與設備類型）
 * 作用範圍：僅隱藏客戶端界面廣告卡片與視覺角標圖標（content.bbwhk.net / api.bbwhk.net）
 */
(function () {
  if (typeof $response === "undefined" || !$response || !$response.body) {
    return $done({});
  }

  function parseArgs(raw) {
    var res = { rm_ad: true, rm_vip_icon: true, rm_sub_icon: true };
    if (!raw) return res;
    if (typeof raw === "object") {
      for (var k in raw) {
        if (Object.prototype.hasOwnProperty.call(raw, k)) {
          res[k] = raw[k] !== false && raw[k] !== "false" && raw[k] !== "0";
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
  var rmAd = args.rm_ad;
  var rmVipIcon = args.rm_vip_icon;
  var rmSubIcon = args.rm_sub_icon;

  if (!rmAd && !rmVipIcon && !rmSubIcon) {
    return $done({});
  }

  var body = $response.body;
  var firstChar = body.charAt(0);
  if (firstChar !== "{" && firstChar !== "[") {
    var trimmed = body.trimLeft ? body.trimLeft() : body.replace(/^\s+/, "");
    if (!trimmed || (trimmed.charAt(0) !== "{" && trimmed.charAt(0) !== "[")) {
      return $done({});
    }
  }

  var obj;
  try {
    obj = JSON.parse(body);
  } catch (e) {
    return $done({});
  }
  if (!obj || typeof obj !== "object") {
    return $done({});
  }

  var url = (typeof $request !== "undefined" && $request && $request.url) ? $request.url : "";
  var isMarketsApi = url.indexOf("api.bbwhk.net/web/markets/") !== -1;
  var changed = false;

  function isAdItem(it) {
    if (!it || typeof it !== "object") return false;
    if (it.isadv == 1 || it.is_adv == 1 || it.promotion == 1) return true;
    if (it.type === "ad" || it.articletype === "ad" || it.ad_id) return true;
    var p = it.property;
    if (p && typeof p === "object") {
      if (p.isadv == 1 || p.promotion == 1) return true;
    }
    return false;
  }

  function cleanItemBadge(it, clearPrefix) {
    if (!it || typeof it !== "object") return;
    if (it.showvip !== undefined && it.showvip != 0) {
      it.showvip = 0;
      changed = true;
    }
    if (it.ispay !== undefined && it.ispay != 0) {
      it.ispay = 0;
      changed = true;
    }
    if (it.level !== undefined && it.level != 0) {
      it.level = 0;
      changed = true;
    }
    if (clearPrefix && it.prefix !== undefined && it.prefix != 0) {
      it.prefix = 0;
      changed = true;
    }
    var p = it.property;
    if (p && typeof p === "object") {
      if (p.level !== undefined && p.level != 0) {
        p.level = 0;
        changed = true;
      }
      if (p.ispay !== undefined && p.ispay != 0) {
        p.ispay = 0;
        changed = true;
      }
    }
    if (typeof it.data === "string" && it.data.length > 2) {
      if (/"(?:level|prefix|showvip|ispay)"\s*:\s*"?[1-9]/.test(it.data)) {
        var nextData = it.data.replace(
          /"(level|prefix|showvip|ispay)"(\s*:\s*)"?[1-9]\d*"?/g,
          '"$1"$20'
        );
        if (nextData !== it.data) {
          it.data = nextData;
          changed = true;
        }
      }
    }
  }

  function processArticleArray(arr, clearPrefix) {
    if (!Array.isArray(arr)) return arr;
    var out = rmAd ? [] : arr;
    for (var i = 0; i < arr.length; i++) {
      var item = arr[i];
      if (rmAd && isAdItem(item)) {
        changed = true;
        continue;
      }
      if (rmVipIcon) {
        cleanItemBadge(item, clearPrefix);
      }
      if (item && Array.isArray(item.subArticleList)) {
        item.subArticleList = processArticleArray(item.subArticleList, clearPrefix);
      }
      if (rmAd) {
        out.push(item);
      }
    }
    return out;
  }

  function processTagNode(tag) {
    if (!tag || typeof tag !== "object") return;
    if (rmSubIcon && tag.appProperty && typeof tag.appProperty === "object") {
      if (tag.appProperty.haveSubscribe !== undefined && tag.appProperty.haveSubscribe != 0) {
        tag.appProperty.haveSubscribe = 0;
        changed = true;
      }
    }
    if (rmVipIcon && tag.ispay !== undefined && tag.ispay != 0) {
      tag.ispay = 0;
      changed = true;
    }
    if (Array.isArray(tag.article)) {
      tag.article = processArticleArray(tag.article, true);
    }
    if (Array.isArray(tag.child)) {
      for (var i = 0; i < tag.child.length; i++) {
        processTagNode(tag.child[i]);
      }
    }
  }

  if (rmAd && Array.isArray(obj.adver) && obj.adver.length > 0) {
    obj.adver = [];
    changed = true;
  }

  if (Array.isArray(obj.articletag)) {
    for (var t = 0; t < obj.articletag.length; t++) {
      processTagNode(obj.articletag[t]);
    }
  }

  if (Array.isArray(obj.recommend)) {
    obj.recommend = processArticleArray(obj.recommend, true);
  }
  if (Array.isArray(obj.list)) {
    for (var l = 0; l < obj.list.length; l++) {
      var sec = obj.list[l];
      if (sec && Array.isArray(sec.article_list)) {
        sec.article_list = processArticleArray(sec.article_list, true);
      }
    }
  }

  if (rmVipIcon && (obj.articleid !== undefined || obj.property !== undefined)) {
    cleanItemBadge(obj, !isMarketsApi);
  }

  if (obj.data && typeof obj.data === "object") {
    if (Array.isArray(obj.data.list)) {
      obj.data.list = processArticleArray(obj.data.list, !isMarketsApi);
    } else {
      var keys = Object.keys(obj.data);
      for (var k = 0; k < keys.length; k++) {
        var entry = obj.data[keys[k]];
        if (entry && typeof entry === "object" && entry.article) {
          if (Array.isArray(entry.article)) {
            entry.article = processArticleArray(entry.article, !isMarketsApi);
          } else if (typeof entry.article === "object") {
            if (rmAd && isAdItem(entry.article)) {
              delete entry.article;
              changed = true;
            } else if (rmVipIcon) {
              cleanItemBadge(entry.article, !isMarketsApi);
            }
          }
        }
      }
    }
  }

  if (!changed) {
    return $done({});
  }
  return $done({ body: JSON.stringify(obj) });
})();
