/*
 * Txvideoad-req.ipad.js
 * Lightweight tRPC request short-circuit handler for Tencent Video iPad HD (Surge)
 * Inspects only the tRPC frame header and returns an instant local tRPC ret=10404 error frame (<0.2ms)
 * matching real upstream Xet behavior, preventing ret=0 empty-popup white flashes and retry storms.
 */
(() => {
  const BLOCK_SET = new Set([
    "/trpc.business_splash.ad_ssp_splash.splashService/GetSplashPreload",
    "/trpc.business_splash.ad_ssp_splash.splashService/GetSplashRealtimePoll",
    "/trpc.business_inside_video.ad_ssp_time_point.push_ad_point/GetPushAd",
    "/trpc.business_inside_video.ad_ssp_time_point.push_ad_point/GetPushAdPoint",
    "/trpc.business_inside_video.ad_ssp_widget.Widget/GetSpeedPanelAd",
    "/trpc.business_feeds.video_ad_ssp_feeds.ServerAdFeedsVideo/GetSlotAdData",
    "/trpc.business_feeds.video_ad_ssp_feeds.ServerAdFeedsVideo/GetSearchAdData",
    "/trpc.business_feeds.video_ad_ssp_feeds.ServerAdFeedsVideo/GetDownloadAdData",
    "/trpc.business_feeds.video_ad_ssp_feeds.Independent/GetAds",
    "/trpc.business_feeds.video_ad_ssp_feeds.Independent/GetUnifiedRefreshAds",
    "/trpc.vipcontent.promotional_slot.PromotionalSlot/InPlayTouchpoints",
    "/trpc.vip_ad_promotion.promotion.PromotionHub/GetPromotionHub",
    "/trpc.video_pay_ffgn.vipcenter.VCUpgradeDialogService/getUpgradeDialogData",
    "/trpc.activity.memberExperience.ActivityTcp/getHomeGrowPopupUrl",
    "/trpc.reward_ad_ssp.reward_judgment.pendant/GetRewardPendant",
    "/trpc.reward_ad_ssp.reward_ad_ssp_service.adService/GetFollowHeartRewardAdInfo",
    "/trpc.reward_ad_ssp.reward_judgment.reward_free_mode/GetRewardEntranceInfo",
    "/trpc.business_feeds.video_ad_ssp_feeds.ServerAdFeedsVideo/GetPersonalCenterAdData"
  ]);

  // Field 4: ret = 10404 (0x20, 0xa4, 0x51 = ERR_FUNC_NOT_FOUND), matching real Tencent gateway Xet response
  // so client popup/splash controllers enter onError instead of rendering an empty white WebView/banner on ret=0.
  const RET_ERR_10404 = new Uint8Array([0x20, 0xa4, 0x51]);

  // Minimal valid qqlive_rsp_head trans_info entry (field 8): \n\x0fqqlive_rsp_head\x12\x02B\x00
  const RSP_TRANS_INFO = new Uint8Array([
    0x42, 0x15, 0x0a, 0x0f,
    0x71, 0x71, 0x6c, 0x69, 0x76, 0x65, 0x5f, 0x72, 0x73, 0x70, 0x5f, 0x68, 0x65, 0x61, 0x64,
    0x12, 0x02, 0x42, 0x00
  ]);

  let VP = 0;
  function rv(b, p, e) {
    let x = 0, m = 1, c;
    do {
      if (p >= e || m > 72057594037927936) return -1;
      c = b[p++];
      x += (c & 127) * m;
      m *= 128;
    } while (c & 128);
    VP = p;
    return x;
  }

  function ev(v) {
    const a = [];
    while (v >= 128) { a.push((v % 128) | 128); v = Math.floor(v / 128); }
    a.push(v);
    return new Uint8Array(a);
  }

  function ascii(b, s, e) {
    let r = "";
    for (let i = s; i < e; i++) {
      const c = b[i];
      if (c < 32 || c > 126) return null;
      r += String.fromCharCode(c);
    }
    return r;
  }

  function toU8(x) {
    if (!x) return null;
    if (x instanceof Uint8Array) return x;
    if (x instanceof ArrayBuffer) return new Uint8Array(x);
    if (ArrayBuffer.isView(x)) return new Uint8Array(x.buffer, x.byteOffset, x.byteLength);
    return null;
  }

  function buildErrorTrpcRsp(reqU8, reqId) {
    const idTag = reqId > 0 ? ev(24) : new Uint8Array(0);
    const idVal = reqId > 0 ? ev(reqId) : new Uint8Array(0);
    const hl = idTag.length + idVal.length + RET_ERR_10404.length + RSP_TRANS_INFO.length;
    const total = 16 + hl;
    const out = new Uint8Array(total);
    out[0] = 0x09;
    out[1] = 0x30;
    out[4] = (total >>> 24) & 255;
    out[5] = (total >>> 16) & 255;
    out[6] = (total >>> 8) & 255;
    out[7] = total & 255;
    out[8] = (hl >>> 8) & 255;
    out[9] = hl & 255;
    // Preserve stream_id bytes [10..13] from request frame
    out[10] = reqU8[10];
    out[11] = reqU8[11];
    out[12] = reqU8[12];
    out[13] = reqU8[13];
    let p = 16;
    if (idTag.length) {
      out.set(idTag, p); p += idTag.length;
      out.set(idVal, p); p += idVal.length;
    }
    out.set(RET_ERR_10404, p); p += RET_ERR_10404.length;
    out.set(RSP_TRANS_INFO, p);
    return out;
  }

  try {
    const raw = $request ? ($request.bodyBytes !== undefined ? $request.bodyBytes : $request.body) : null;
    const u8 = toU8(raw);
    if (!u8 || u8.length < 16 || u8[0] !== 0x09 || u8[1] !== 0x30) {
      $done({});
      return;
    }
    const total = ((u8[4] << 24) >>> 0) + (u8[5] << 16) + (u8[6] << 8) + u8[7];
    const hl = (u8[8] << 8) | u8[9];
    if (total !== u8.length || 16 + hl > total) {
      $done({});
      return;
    }
    let p = 16;
    const he = 16 + hl;
    let reqId = 0;
    let func = null;
    let funcVs = 0, funcVe = 0;
    while (p < he) {
      const k = rv(u8, p, he);
      if (k < 8) break;
      p = VP;
      const f = Math.floor(k / 8), w = k % 8;
      if (w === 0) {
        const v = rv(u8, p, he);
        if (v < 0) break;
        p = VP;
        if (f === 3) reqId = v;
      } else if (w === 1) {
        p += 8;
      } else if (w === 5) {
        p += 4;
      } else if (w === 2) {
        const l = rv(u8, p, he);
        if (l < 0 || VP + l > he) break;
        p = VP;
        if (f === 7) {
          func = ascii(u8, p, p + l);
          funcVs = p;
          funcVe = p + l;
          if (reqId > 0) break; // Both f=3 and f=7 found — stop before large f=9 trans_info!
        }
        p += l;
      } else {
        break;
      }
    }

    if (!func || !BLOCK_SET.has(func)) {
      $done({});
      return;
    }

    const argStr = typeof $argument === "string" ? $argument : "";
    const disableFastMock = /(?:^|&)fast_mock=(?:0|false)(?:&|$)/.test(argStr);
    const isQX = typeof $task !== "undefined";

    if (!disableFastMock && !isQX) {
      const rspBytes = buildErrorTrpcRsp(u8, reqId);
      $done({
        response: {
          status: 200,
          headers: {
            "Content-Type": "application/octet-stream",
            "Content-Encoding": "identity"
          },
          body: rspBytes
        }
      });
      return;
    }

    // Fallback Xet mutation if fast_mock=0 or running in QX
    const slash = func.lastIndexOf("/");
    const methodStart = funcVs + (slash >= 0 ? slash + 1 : 0);
    if (methodStart < funcVe) {
      const out = u8.slice();
      out[methodStart] = out[methodStart] === 0x58 ? 0x59 : 0x58;
      $done(isQX ? { bodyBytes: out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength) } : { body: out });
      return;
    }
    $done({});
  } catch (e) {
    $done({});
  }
})();
