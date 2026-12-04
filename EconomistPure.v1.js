// EconomistPure.v1.js — 经济学人 (The Economist) 去广告、首页净化与客户端全文+朗读音频权限解锁脚本 (Hey-sayiwanna)
(() => {
  if (typeof $response === "undefined" || !$response || typeof $response.body !== "string" || $response.body.length < 2) {
    return $done({});
  }
  const rawBody = $response.body;
  const url = ($request && $request.url) || "";

  // 0. 首方广告配置接口双保险秒空
  if (url.includes("/bff/api/") && url.includes("/ads")) {
    return $done({ body: '{"data":{"bsc":[],"abs":[]}}' });
  }

  const args = {
    unlock_entitlements: 1,
    clean_home_promos: 1,
    hide_games: 0
  };
  const ARG_MAP = {
    "解锁全文与音频": "unlock_entitlements", unlock_entitlements: "unlock_entitlements",
    "精简首页推广栏": "clean_home_promos", clean_home_promos: "clean_home_promos",
    "隐藏首页游戏栏": "hide_games", hide_games: "hide_games"
  };

  if (typeof $argument === "string" && $argument.length > 0) {
    for (const pair of $argument.split("&")) {
      const eq = pair.indexOf("=");
      if (eq <= 0) continue;
      let k = pair.slice(0, eq).trim();
      let v = pair.slice(eq + 1).trim();
      try { k = decodeURIComponent(k); } catch (_) {}
      try { v = decodeURIComponent(v); } catch (_) {}
      const mapped = ARG_MAP[k];
      if (mapped && v !== "" && !v.startsWith("{{{")) {
        const n = Number(v);
        args[mapped] = Number.isNaN(n) ? args[mapped] : n;
      }
    }
  }

  // 1. 客户端订阅权限与免费阅读额度接口解锁（激活全套 TE.INSIDERDIGITAL 权限并清空 metered 计量墙）
  if (url.includes("/teg/user/entitlements/api/")) {
    if (!args.unlock_entitlements) return $done({});
    const unlocked = {
      economist: {
        active: {
          set_code: "TE.INSIDERDIGITAL",
          fcx: {
            entitlements: [
              "TE.WEB",
              "TE.APP",
              "TE.PODCAST",
              "TE.PODCASTWEB",
              "TE.PODCASTNL",
              "TE.NEWSLETTER",
              "TE.ESPRESSOAPP",
              "TE.ESPRESSOWEB",
              "TE.ESPRESSOPOD",
              "TE.ESPRESSONL",
              "TE.INSIDER",
              "TE.PLAY"
            ],
            metered: []
          }
        },
        sampling: {
          content: []
        }
      }
    };
    return $done({ body: JSON.stringify(unlocked) });
  }

  // 2. GraphQL 核心内容网关：零解析快速直通无广告查询，定向剥离文章/简报内嵌广告槽位、播客赞助商与首页营销栏
  if (url.includes("/cp2-gateway/graphql")) {
    const hasAds = rawBody.includes('"adData"') || rawBody.includes('"sponsor"');
    const isHomepage = url.includes("operationName=FindHomepage") || rawBody.includes('"findHomepage"');
    if (!hasAds && !isHomepage) {
      return $done({});
    }

    let obj;
    try {
      obj = JSON.parse(rawBody);
    } catch (_) {
      return $done({});
    }
    if (!obj || typeof obj !== "object" || !obj.data) return $done({});

    let changed = false;

    function scrubNode(node) {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) {
        for (const item of node) scrubNode(item);
        return;
      }
      if (node.ads && typeof node.ads === "object" && node.ads.adData) {
        node.ads.adData = { ABS: [], BSC: [] };
        changed = true;
      }
      if ("sponsor" in node && node.sponsor !== null) {
        node.sponsor = null;
        changed = true;
      }
      for (const k of Object.keys(node)) {
        const val = node[k];
        if (val && typeof val === "object") {
          // 跳过正文大数组 ParagraphComponent，避免无意义深层遍历耗时
          if (k === "body" || k === "tags" || k === "leadComponent" || k === "teaserImage") continue;
          scrubNode(val);
        }
      }
    }

    if (isHomepage && obj.data.findHomepage && Array.isArray(obj.data.findHomepage.components)) {
      const comps = obj.data.findHomepage.components;
      const origLen = comps.length;
      obj.data.findHomepage.components = comps.filter((c) => {
        if (!c || typeof c !== "object") return false;
        const tn = String(c.__typename || "");
        const tp = String(c.type || "");
        const hl = String(c.headline || "").trim();
        if (args.clean_home_promos) {
          if (
            tn === "FeaturedInsiderEventCollection" ||
            tp === "FEATURED_INSIDER_EVENT" ||
            hl === "Newsletter highlights" ||
            /^(?:Sponsored|Advertisement|Promoted)$/i.test(hl)
          ) {
            return false;
          }
        }
        if (args.hide_games && (tn === "DiscoverRailCollection" || tp === "DISCOVER_RAIL" || hl === "Games")) {
          return false;
        }
        return true;
      });
      if (obj.data.findHomepage.components.length !== origLen) changed = true;
    }

    if (hasAds) {
      scrubNode(obj.data);
    }

    return changed ? $done({ body: JSON.stringify(obj) }) : $done({});
  }

  return $done({});
})();
