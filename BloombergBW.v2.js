/*
 * 彭博商業周刊/中文版（繁體版）去廣告、去角標與圖片瘦身提速腳本 v2
 * 適用客戶端：iPhone / iPad 雙端通用（自動適配路徑與設備類型）
 * 核心提速：將欄目/專題子卡片（subArticleList / recentArticleList / CityLab / 市場）漏配後綴的 1~6MB 原圖自動改寫為 CDN 原生縮略圖（_480x480 / _640x0 / _300x300），單次刷新省去約 18~20MB 原圖下載，且無需解密 img.bbwhk.net。
 */
(function () {
  if (typeof $response === "undefined" || !$response || !$response.body) {
    return $done({});
  }

  function parseArgs(raw) {
    var res = { rm_ad: true, slim_img: true, rm_vip_icon: true, rm_sub_icon: true };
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
  var slimImg = args.slim_img;
  var rmVipIcon = args.rm_vip_icon;
  var rmSubIcon = args.rm_sub_icon;

  if (!rmAd && !slimImg && !rmVipIcon && !rmSubIcon) {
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

  // 僅匹配動態上傳的封面/配圖路徑（排除 /statics/、/icon/、.plist 等靜態資源）
  var RAW_UPLOAD_IMG_RE = /^(https?:\/\/img\.bbwhk\.net\/(?:issue_\d+\/(?:category|articles\/\d+)\/+|uploadfile\/)\d{4}\/\d{4}\/[a-f0-9]+)\.(jpe?g|png)$/i;
  var HEAVY_PNG_THUMB_RE = /^(https?:\/\/img\.bbwhk\.net\/(?:issue_\d+\/category\/+|uploadfile\/)\d{4}\/\d{4}\/[a-f0-9]+)_480x480\.(png)$/i;

  function rewriteImgUrl(u, sizeTag, shrinkHeavyPngThumb) {
    if (typeof u !== "string" || u.indexOf("img.bbwhk.net/") === -1) return u;
    var m = RAW_UPLOAD_IMG_RE.exec(u);
    if (m) {
      changed = true;
      return m[1] + "_" + sizeTag + "." + m[2];
    }
    if (shrinkHeavyPngThumb) {
      var mp = HEAVY_PNG_THUMB_RE.exec(u);
      if (mp) {
        changed = true;
        return mp[1] + "_300x300." + mp[2];
      }
    }
    return u;
  }

  function slimMediaField(fieldVal, sizeTag, shrinkHeavyPngThumb) {
    if (!fieldVal) return fieldVal;
    if (typeof fieldVal === "string") {
      return rewriteImgUrl(fieldVal, sizeTag, shrinkHeavyPngThumb);
    }
    if (Array.isArray(fieldVal)) {
      for (var i = 0; i < fieldVal.length; i++) {
        var el = fieldVal[i];
        if (typeof el === "string") {
          fieldVal[i] = rewriteImgUrl(el, sizeTag, shrinkHeavyPngThumb);
        } else if (el && typeof el === "object") {
          if (typeof el.url === "string") {
            el.url = rewriteImgUrl(el.url, sizeTag, shrinkHeavyPngThumb);
          }
          if (typeof el.preview === "string") {
            el.preview = rewriteImgUrl(el.preview, sizeTag, shrinkHeavyPngThumb);
          }
        }
      }
    } else if (typeof fieldVal === "object") {
      if (typeof fieldVal.url === "string") {
        fieldVal.url = rewriteImgUrl(fieldVal.url, sizeTag, shrinkHeavyPngThumb);
      }
      if (typeof fieldVal.preview === "string") {
        fieldVal.preview = rewriteImgUrl(fieldVal.preview, sizeTag, shrinkHeavyPngThumb);
      }
    }
    return fieldVal;
  }

  function slimItemImages(it, picSizeTag) {
    var pTag = picSizeTag || "640x0";
    if (!it || typeof it !== "object") return;
    if (it.thumb !== undefined) {
      it.thumb = slimMediaField(it.thumb, "480x480", true);
    }
    if (it.picture !== undefined) {
      it.picture = slimMediaField(it.picture, pTag, pTag === "480x480");
    }
    if (it.pic !== undefined) {
      it.pic = slimMediaField(it.pic, pTag, pTag === "480x480");
    if (it.shot_share && typeof it.shot_share === "object" && typeof it.shot_share.url === "string") {
      it.shot_share.url = rewriteImgUrl(it.shot_share.url, pTag, false);
    }
    }
    if (it.Coverimage !== undefined) {
      it.Coverimage = slimMediaField(it.Coverimage, "480x480", false);
    }
    if (it.coverimage !== undefined) {
      it.coverimage = slimMediaField(it.coverimage, "480x480", false);
    }
    if (it.article_audio_list && typeof it.article_audio_list === "object") {
      var ak = Object.keys(it.article_audio_list);
      for (var i = 0; i < ak.length; i++) {
        var au = it.article_audio_list[ak[i]];
        if (au && typeof au === "object") {
          if (typeof au.Coverimage === "string") {
            au.Coverimage = rewriteImgUrl(au.Coverimage, "480x480", false);
          }
          if (typeof au.coverimage === "string") {
            au.coverimage = rewriteImgUrl(au.coverimage, "480x480", false);
          }
        }
      }
    }
  }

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
  }

  function processSerializedDataField(it, clearPrefix) {
    if (!it || typeof it.data !== "string" || it.data.length <= 2) return;
    var needBadge = rmVipIcon && /"(?:level|prefix|showvip|ispay)"\s*:\s*"?[1-9]/.test(it.data);
    var needSlim = slimImg && it.data.indexOf("img.bbwhk.net") !== -1;
    if (!needBadge && !needSlim) return;

    try {
      var inner = JSON.parse(it.data);
      if (inner && typeof inner === "object") {
        var beforeChange = changed;
        if (rmVipIcon) cleanItemBadge(inner, clearPrefix);
        if (slimImg) slimItemImages(inner);
        if (changed !== beforeChange) {
          it.data = JSON.stringify(inner);
        }
        return;
      }
    } catch (e) {
      if (needBadge) {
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

  function processArticleItem(item, clearPrefix, isSubCard) {
    if (!item || typeof item !== "object") return;
    if (rmVipIcon) {
      cleanItemBadge(item, clearPrefix);
    }
    if (slimImg) {
      slimItemImages(item, isSubCard ? "480x480" : "640x0");
    }
    if (typeof item.data === "string") {
      processSerializedDataField(item, clearPrefix);
    }
    if (Array.isArray(item.subArticleList)) {
      item.subArticleList = processArticleArray(item.subArticleList, clearPrefix, true);
    }
  }

  function processArticleArray(arr, clearPrefix, isSubCard) {
    if (!Array.isArray(arr)) return arr;
    var out = rmAd ? [] : arr;
    for (var i = 0; i < arr.length; i++) {
      var item = arr[i];
      if (rmAd && isAdItem(item)) {
        changed = true;
        continue;
      }
      processArticleItem(item, clearPrefix, isSubCard);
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
      tag.article = processArticleArray(tag.article, true, false);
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
    obj.recommend = processArticleArray(obj.recommend, true, false);
  }
  if (Array.isArray(obj.list)) {
    for (var l = 0; l < obj.list.length; l++) {
      var sec = obj.list[l];
      if (sec && Array.isArray(sec.article_list)) {
        sec.article_list = processArticleArray(sec.article_list, true, false);
      }
    }
  }

  if (obj.data && typeof obj.data === "object") {
    if (Array.isArray(obj.data.list)) {
      obj.data.list = processArticleArray(obj.data.list, !isMarketsApi, false);
    } else {
      var keys = Object.keys(obj.data);
      for (var k = 0; k < keys.length; k++) {
        var entry = obj.data[keys[k]];
        if (entry && typeof entry === "object" && entry.article) {
          if (Array.isArray(entry.article)) {
            entry.article = processArticleArray(entry.article, !isMarketsApi, false);
          } else if (typeof entry.article === "object") {
            if (rmAd && isAdItem(entry.article)) {
              delete entry.article;
              changed = true;
            } else {
              processArticleItem(entry.article, !isMarketsApi, false);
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
