/*
 * 金融时报 Financial Times (ft-app-ios) 去广告与界面精简脚本 v1
 * 作用范围：
 * 1. app.ft.com/policies：关闭客户端全系原生广告槽位开关（避免拦截广告后留下空白占位框）及应用内促销浮层/Cookie 横幅。
 * 2. app-api.ft.com/structure/v14：按开关剔除首页底部线下活动推广栏及可选播客/视频栏。
 * 合规边界：严格不触碰 check-access、startupcheck 及文章 accessLevel 等订阅鉴权逻辑。
 */
(function () {
  if (typeof $response === "undefined" || !$response || !$response.body) {
    return $done({});
  }

  function parseArgs(raw) {
    var res = { rm_ad: true, rm_promo: true, rm_events: true, hide_media: false };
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
  if (!args.rm_ad && !args.rm_promo && !args.rm_events && !args.hide_media) {
    return $done({});
  }

  var body = $response.body;
  var url = (typeof $request !== "undefined" && $request && $request.url) ? $request.url : "";

  var obj;
  try {
    obj = JSON.parse(body);
  } catch (e) {
    return $done({});
  }
  if (!obj || typeof obj !== "object") {
    return $done({});
  }

  var changed = false;

  // 1) 处理 app.ft.com/policies 客户端开关
  if (url.indexOf("/policies") !== -1) {
    var adFalseKeys = [
      "adsaskftpage",
      "adsenablebrandmetrics",
      "adsenablefomocarousel",
      "adsenablegpp",
      "adsenableliveramp",
      "adsenablenativeccpa",
      "adsenablesequentialvideo",
      "adsenabletestcreatives",
      "adsextramobileslot",
      "adshighimpact",
      "adsilluma",
      "adsillumapasstimestamp",
      "adspermutive",
      "adsstreamluxuryslots",
      "adsusepg",
      "adsusepglocal",
      "adsvideoplayeradvertising",
      "appnativeadarticle",
      "appnativeadhome",
      "appnativeadsections",
      "articleextrampu",
      "appsflyersdk",
      "cpclientmetrics",
      "sendmetricstoclientmetrics",
      "trackerkmpenabled",
      "trackerlegacyenabled"
    ];

    var promoFalseKeys = [
      "privacycookiebanner",
      "appwelcomescreen",
      "appwelcomescreenvideo",
      "crosswordhomepagepromo",
      "carplaypromotooltip",
      "myftdigestpromo",
      "myftpromotionoverlay",
      "ioshomeiapsubscribebanner",
      "ioshomesubscribebanner",
      "showhomesubscribebanner",
      "qualtricsfeedback"
    ];

    if (args.rm_ad) {
      for (var i = 0; i < adFalseKeys.length; i++) {
        var ak = adFalseKeys[i];
        if (obj[ak] === true) {
          obj[ak] = false;
          changed = true;
        }
        if (obj.trackingdata && obj.trackingdata[ak] === true) {
          obj.trackingdata[ak] = false;
          changed = true;
        }
      }
      if (obj.adsappdisableinternalcmp === false) {
        obj.adsappdisableinternalcmp = true;
        changed = true;
      }
    }

    if (args.rm_promo) {
      for (var j = 0; j < promoFalseKeys.length; j++) {
        var pk = promoFalseKeys[j];
        if (obj[pk] === true) {
          obj[pk] = false;
          changed = true;
        }
      }
      if (args.rm_events && obj.communityeventshomepage === true) {
        obj.communityeventshomepage = false;
        changed = true;
      }
    }

    if (!changed) return $done({});
    return $done({ body: JSON.stringify(obj) });
  }

  // 2) 处理 app-api.ft.com/structure/v14 首页与顶栏槽位精简
  if (url.indexOf("/structure/") !== -1) {
    var blockedSlotIds = {};
    if (args.rm_events) {
      blockedSlotIds["community_homepage_events"] = true;
    }
    if (args.hide_media) {
      blockedSlotIds["podcast_promo"] = true;
      blockedSlotIds["video"] = true;
    }

    if (obj.sections && obj.sections.home && Array.isArray(obj.sections.home.slots)) {
      var origSlots = obj.sections.home.slots;
      var nextSlots = [];
      for (var s = 0; s < origSlots.length; s++) {
        var slot = origSlots[s];
        if (slot && slot.id && blockedSlotIds[slot.id]) {
          changed = true;
          continue;
        }
        nextSlots.push(slot);
      }
      if (nextSlots.length !== origSlots.length) {
        obj.sections.home.slots = nextSlots;
      }
    }

    if (args.hide_media && Array.isArray(obj.sectionlist)) {
      var nextSecList = [];
      for (var n = 0; n < obj.sectionlist.length; n++) {
        if (obj.sectionlist[n] === "podcasts") {
          changed = true;
          continue;
        }
        nextSecList.push(obj.sectionlist[n]);
      }
      obj.sectionlist = nextSecList;
    }

    if (!changed) return $done({});
    return $done({ body: JSON.stringify(obj) });
  }

  return $done({});
})();
