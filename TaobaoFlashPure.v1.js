// TaobaoFlashPure.v1.js — 淘宝闪购 (me.ele.ios.eleme 12.1+) 去广告与界面精简 v1：剥离全局弹窗配置与客户端 HTTP/3 预建通道，净化开屏与推广弹层 (Hey-sayiwanna)
(() => {
  const url = (typeof $request !== "undefined" && $request && $request.url) || "";
  if (typeof $response === "undefined" || !$response || typeof $response.body !== "string" || $response.body.length < 2) {
    return $done({});
  }

  const args = {
    block_popups: 1,
    disable_h3: 1
  };
  const ARG_MAP = {
    "去开屏与弹窗": "block_popups", block_popups: "block_popups",
    "关闭HTTP3预建": "disable_h3", disable_h3: "disable_h3"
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

  const rawBody = $response.body;

  // 1. 淘宝闪购全局命名空间配置 (alsc-config.ele.me/api/config/app/route)
  if (url.includes("alsc-config.ele.me/api/config/app/route")) {
    let obj;
    try {
      obj = JSON.parse(rawBody);
    } catch (_) {
      return $done({});
    }
    if (!obj || !obj.data || !Array.isArray(obj.data.allNamespaces)) {
      return $done({});
    }
    const dropSet = new Set();
    if (args.block_popups) {
      dropSet.add("popupWindow_globalConfig");
      dropSet.add("et_home_return");
      dropSet.add("ios_extlink_page");
      dropSet.add("extlink_page");
    }
    if (args.disable_h3) {
      dropSet.add("eleme_iOS_H3");
      dropSet.add("lmagex_prepush_config_home");
      dropSet.add("lmagex_prepush_config");
    }
    if (dropSet.size === 0) return $done({});

    const beforeLen = obj.data.allNamespaces.length;
    obj.data.allNamespaces = obj.data.allNamespaces.filter((it) => {
      const ns = String((it && it.namespace) || "");
      return !dropSet.has(ns);
    });
    if (obj.data.allNamespaces.length === beforeLen) {
      return $done({});
    }
    const outH = Object.assign({}, $response.headers || {});
    for (const hk of Object.keys(outH)) {
      if (hk.toLowerCase() === "content-length" || hk.toLowerCase() === "etag") {
        delete outH[hk];
      }
    }
    return $done({ headers: outH, body: JSON.stringify(obj) });
  }

  // 2. 淘宝系开屏接口兜底净化
  if (url.includes("mtop.taobao.wireless.home.splash")) {
    if (!args.block_popups) return $done({});
    try {
      const obj = JSON.parse(rawBody);
      if (obj && obj.data && typeof obj.data === "object") {
        if (obj.data.containers) obj.data.containers = {};
        if (obj.data.sections) obj.data.sections = [];
        return $done({ body: JSON.stringify(obj) });
      }
    } catch (_) {}
    return $done({});
  }

  return $done({});
})();
