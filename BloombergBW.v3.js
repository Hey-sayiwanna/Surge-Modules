/*
 * 彭博商業周刊/中文版（繁體版）去廣告、欄目精簡與圖片瘦身提速腳本 v3
 * 適用客戶端：iPhone / iPad 雙端通用
 * 核心改進：
 * 1. 修復 v2 將原圖 .png 改寫為 _480x480.png / _640x0.png 導致單張仍達 446~601KB 的問題，所有動態上傳 PNG 列表圖統一壓至 _300x300.png（單張降至 ~125KB，實測省 72%~79%），且嚴格跳過舊刊 _0x0 封面與靜態圖標。
 * 2. 支持剔除「焦點活動（cat_1404）」「CityTraveller（cat_3186）」冗餘商業活動欄目，減少冷啟動併發 HTTP/1.1 握手排隊。
 * 3. 嚴守合規邊界：不篡改文章 level / ispay 付費標記，避免列表誤導點擊未訂閱鎖文後無法閱讀。
 */
(function () {
  if (typeof $response === "undefined" || !$response || !$response.body) {
    return $done({});
  }

  function parseArgs(raw) {
    var res = { rm_ad: true, slim_img: true, slim_tabs: true, rm_sub_icon: false };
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
  var rmAd = args.rm_ad;
  var slimImg = args.slim_img;
  var slimTabs = args.slim_tabs;
  var rmSubIcon = args.rm_sub_icon;

  if (!rmAd && !slimImg && !slimTabs && !rmSubIcon) {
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
  var isSubscribeCol = url.indexOf("/tag/subscribelistcol") !== -1;
  var changed = false;

  // 僅匹配標準動態上傳目錄（排除 /statics/、/icon/、/category/tag/ 下的 _0x0 舊刊封面及 .plist）
  var RAW_UPLOAD_IMG_RE = /^(https?:\/\/img\.bbwhk\.net\/(?:issue_\d+\/(?:category|articles\/\d+)\/+|uploadfile\/)\d{4}\/\d{4}\/[a-f0-9]+)\.(jpe?g|png)$/i;
  var HEAVY_PNG_THUMB_RE = /^(https?:\/\/img\.bbwhk\.net\/(?:issue_\d+\/(?:category|articles\/\d+)\/+|uploadfile\/)\d{4}\/\d{4}\/[a-f0-9]+)_(?:480x480|640x0)\.(png)$/i;

  var PROMO_TABS = {
    cat_1404: true, // 焦點活動
    cat_3186: true  // CityTraveller
  };

  function rewriteImgUrl(u, jpgSizeTag) {
    if (typeof u !== "string" || u.indexOf("img.bbwhk.net/") === -1) return u;
    var m = RAW_UPLOAD_IMG_RE.exec(u);
    if (m) {
      var ext = m[2];
      var isPng = ext.toLowerCase() === "png";
      var targetTag = isPng ? "300x300" : (jpgSizeTag || "480x480");
      changed = true;
      return m[1] + "_" + targetTag + "." + ext;
    }
    var mp = HEAVY_PNG_THUMB_RE.exec(u);
    if (mp) {
      changed = true;
      return mp[1] + "_300x300." + mp[2];
    }
    return u;
  }

  function slimMediaField(fieldVal, jpgSizeTag) {
    if (!fieldVal) return fieldVal;
    if (typeof fieldVal === "string") {
      return rewriteImgUrl(fieldVal, jpgSizeTag);
    }
    if (Array.isArray(fieldVal)) {
      for (var i = 0; i < fieldVal.length; i++) {
        var el = fieldVal[i];
        if (typeof el === "string") {
          fieldVal[i] = rewriteImgUrl(el, jpgSizeTag);
        } else if (el && typeof el === "object") {
          if (typeof el.url === "string") {
            el.url = rewriteImgUrl(el.url, jpgSizeTag);
          }
          if (typeof el.preview === "string") {
            el.preview = rewriteImgUrl(el.preview, jpgSizeTag);
          }
        }
      }
    } else if (typeof fieldVal === "object") {
      if (typeof fieldVal.url === "string") {
        fieldVal.url = rewriteImgUrl(fieldVal.url, jpgSizeTag);
      }
      if (typeof fieldVal.preview === "string") {
        fieldVal.preview = rewriteImgUrl(fieldVal.preview, jpgSizeTag);
      }
    }
    return fieldVal;
  }

  function slimItemImages(it, picSizeTag) {
    var pTag = picSizeTag || "640x0";
    if (!it || typeof it !== "object") return;
    if (it.thumb !== undefined) {
      it.thumb = slimMediaField(it.thumb, "480x480");
    }
    if (it.picture !== undefined) {
      it.picture = slimMediaField(it.picture, pTag);
    }
    if (it.pic !== undefined) {
      it.pic = slimMediaField(it.pic, pTag);
    }
    if (it.shot_share && typeof it.shot_share === "object" && typeof it.shot_share.url === "string") {
      it.shot_share.url = rewriteImgUrl(it.shot_share.url, pTag);
    }
    if (it.Coverimage !== undefined) {
      it.Coverimage = slimMediaField(it.Coverimage, "480x480");
    }
    if (it.coverimage !== undefined) {
      it.coverimage = slimMediaField(it.coverimage, "480x480");
    }
    if (it.article_audio_list && typeof it.article_audio_list === "object") {
      var ak = Object.keys(it.article_audio_list);
      for (var i = 0; i < ak.length; i++) {
        var au = it.article_audio_list[ak[i]];
        if (au && typeof au === "object") {
          if (typeof au.Coverimage === "string") {
            au.Coverimage = rewriteImgUrl(au.Coverimage, "480x480");
          }
          if (typeof au.coverimage === "string") {
            au.coverimage = rewriteImgUrl(au.coverimage, "480x480");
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

  function processSerializedDataField(it) {
    if (!slimImg || !it || typeof it.data !== "string" || it.data.length <= 2) return;
    if (it.data.indexOf("img.bbwhk.net") === -1) return;
    try {
      var inner = JSON.parse(it.data);
      if (inner && typeof inner === "object") {
        var beforeChange = changed;
        slimItemImages(inner, "480x480");
        if (changed !== beforeChange) {
          it.data = JSON.stringify(inner);
        }
      }
    } catch (e) {}
  }

  function processArticleItem(item, isSubCard) {
    if (!item || typeof item !== "object") return;
    if (slimImg) {
      slimItemImages(item, isSubCard ? "480x480" : "640x0");
    }
    if (typeof item.data === "string") {
      processSerializedDataField(item);
    }
    if (Array.isArray(item.subArticleList)) {
      item.subArticleList = processArticleArray(item.subArticleList, true);
    }
  }

  function processArticleArray(arr, isSubCard) {
    if (!Array.isArray(arr)) return arr;
    var out = rmAd ? [] : arr;
    for (var i = 0; i < arr.length; i++) {
      var item = arr[i];
      if (rmAd && isAdItem(item)) {
        changed = true;
        continue;
      }
      processArticleItem(item, isSubCard);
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
    if (slimImg && tag.phoneColumnProperty && typeof tag.phoneColumnProperty === "object") {
      if (tag.phoneColumnProperty.subscriptPicture_l !== undefined) {
        tag.phoneColumnProperty.subscriptPicture_l = slimMediaField(tag.phoneColumnProperty.subscriptPicture_l, "480x480");
      }
    }
    if (Array.isArray(tag.article)) {
      tag.article = processArticleArray(tag.article, false);
    }
    if (Array.isArray(tag.child)) {
      if (slimTabs) {
        var nextChild = [];
        for (var c = 0; c < tag.child.length; c++) {
          var ch = tag.child[c];
          if (ch && ch.tagname && PROMO_TABS[ch.tagname]) {
            changed = true;
            continue;
          }
          processTagNode(ch);
          nextChild.push(ch);
        }
        tag.child = nextChild;
      } else {
        for (var i = 0; i < tag.child.length; i++) {
          processTagNode(tag.child[i]);
        }
      }
    }
  }

  if (rmAd && Array.isArray(obj.adver) && obj.adver.length > 0) {
    obj.adver = [];
    changed = true;
  }

  if (Array.isArray(obj.articletag)) {
    if (slimTabs && isSubscribeCol) {
      var filteredTags = [];
      for (var t = 0; t < obj.articletag.length; t++) {
        var tg = obj.articletag[t];
        if (tg && tg.tagname && PROMO_TABS[tg.tagname]) {
          changed = true;
          continue;
        }
        processTagNode(tg);
        filteredTags.push(tg);
      }
      obj.articletag = filteredTags;
    } else {
      for (var t2 = 0; t2 < obj.articletag.length; t2++) {
        processTagNode(obj.articletag[t2]);
      }
    }
  }

  if (Array.isArray(obj.recommend)) {
    obj.recommend = processArticleArray(obj.recommend, false);
  }
  if (Array.isArray(obj.list)) {
    for (var l = 0; l < obj.list.length; l++) {
      var sec = obj.list[l];
      if (sec && Array.isArray(sec.article_list)) {
        sec.article_list = processArticleArray(sec.article_list, false);
      }
    }
  }

  if (obj.data && typeof obj.data === "object") {
    if (Array.isArray(obj.data.list)) {
      obj.data.list = processArticleArray(obj.data.list, false);
    } else {
      var keys = Object.keys(obj.data);
      for (var k = 0; k < keys.length; k++) {
        var entry = obj.data[keys[k]];
        if (entry && typeof entry === "object" && entry.article) {
          if (Array.isArray(entry.article)) {
            entry.article = processArticleArray(entry.article, false);
          } else if (typeof entry.article === "object") {
            if (rmAd && isAdItem(entry.article)) {
              delete entry.article;
              changed = true;
            } else {
              processArticleItem(entry.article, false);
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
