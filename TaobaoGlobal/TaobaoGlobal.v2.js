/*
 * Hey淘宝Global！ v2
 * v2：顶栏频道的页面按 content.type 区分（穿搭 _1、家具 _2…），v1 复制穿搭时连 type 一起抄了，点「闪购」显示的是穿搭页；改成独立的 type
 * 只处理淘宝地区选「全球」时的首页（接口里容器名带 _intl）；国内版首页原样放行。
 * 1. 顶栏：「推荐」后面插一个「闪购」频道（国内版闪购频道同一个页面 TBTakeout/et-home）
 * 2. 图标排：最前面插一个「淘宝闪购」（国内版首页图标同一个页面 alsc-user-growth/sgyx）
 * 开关：Surge 模块参数 顶栏闪购 / 图标闪购；Loon 插件开关 shangou_tab / shangou_icon（1/true=开）
 */
(function () {
  var CHANNEL_INFO = "%7B%22channel%22%3A%22miniapp%22%2C%22subChannel%22%3A%22miniapp.taobao%22%2C%22subSubChannel%22%3A%22miniapp.taobao.et%22%7D";
  var TAB_URL = "https://tb.ele.me/app/TBTakeout/et-home/home?wh_weex=true&weex_mode=dom&tms_force=true&from=miniapp.taobao&channelInfo=" + CHANNEL_INFO + "&alsc_exsrc=ES0006258436&wx_snapshot_key=wx-etHome-cache";
  var ICON_URL = "https://tb.ele.me/app/alsc-user-growth/sgyx/home?miniappSourceChannel=homepage&uniapp_id=1100755&uniapp_page=weex&wh_weex=true&weex_mode=dom&tms_force=true&_wx_statusbar_hidden=true&wx_navbar_hidden=true&disableNav=YES&status_bar_transparent=true&isTab=false&from=miniapp.taobao&channelInfo=" + CHANNEL_INFO + "&page_name=sgyx&alsc_exsrc=ES0008967284&mode=fast";
  var ICON_IMG = "https://img.alicdn.com/imgextra/i4/O1CN01qx2aCf1oPtm2Apm9E_!!6000000005218-2-tps-183-144.png";
  var CODE = "hey_shangou";

  function flag(v, def) {
    if (v === undefined || v === null) return def;
    var s = String(v).trim().toLowerCase();
    if (s === "" || s.indexOf("{{{") === 0) return def;
    return !(s === "0" || s === "false" || s === "off" || s === "no");
  }
  function readArgs() {
    var o = { tab: true, icon: true };
    var a = typeof $argument !== "undefined" ? $argument : null;
    var raw = {};
    if (Array.isArray(a)) { raw.shangou_tab = a[0]; raw.shangou_icon = a[1]; }
    else if (a && typeof a === "object") raw = a;
    else if (typeof a === "string" && a) {
      a.split("&").forEach(function (p) { var i = p.indexOf("="); if (i > 0) raw[decodeURIComponent(p.slice(0, i).trim())] = decodeURIComponent(p.slice(i + 1).trim()); });
    }
    o.tab = flag(raw.shangou_tab, true);
    o.icon = flag(raw.shangou_icon, true);
    return o;
  }

  function numKeys(d) { return Object.keys(d).filter(function (k) { return /^\d+$/.test(k); }).sort(function (x, y) { return x - y; }); }
  function insertAt(d, pos, item) {
    var ks = numKeys(d), arr = ks.map(function (k) { return d[k]; });
    if (pos > arr.length) pos = arr.length;
    arr.splice(pos, 0, item);
    ks.forEach(function (k) { delete d[k]; });
    arr.forEach(function (v, i) { d[String(i)] = v; });
  }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function setSpm(obj, suffix) {
    // a2141.8294655.dxnewallsearchbar.1_woman → a2141.8294655.dxnewallsearchbar.1_hey_shangou
    if (obj && obj.args && typeof obj.args.spm === "string") obj.args.spm = obj.args.spm.replace(/\.[^.]*$/, "." + suffix);
    if (obj && obj.args && "nIds" in obj.args) obj.args.nIds = CODE;
    if (obj && "itemId" in obj) obj.itemId = CODE;
  }
  function collect(root, test) {
    var out = [], stack = [[root, 0]];
    while (stack.length) {
      var cur = stack.pop(), o = cur[0];
      if (!o || typeof o !== "object" || cur[1] > 40) continue;
      if (test(o)) out.push(o);
      for (var k in o) { var v = o[k]; if (v && typeof v === "object") stack.push([v, cur[1] + 1]); }
    }
    return out;
  }

  // 顶栏：subSection.tabBar.item = {"0":推荐,"1":穿搭,...}
  function addTab(container) {
    var n = 0;
    collect(container, function (o) { return o.tabBar && o.tabBar.item && typeof o.tabBar.item === "object" && !Array.isArray(o.tabBar.item); })
      .forEach(function (o) {
        var items = o.tabBar.item, ks = numKeys(items);
        if (!ks.length) return;
        var has = ks.some(function (k) { var c = items[k] && items[k].content; return c && (c.bizCode === CODE || c.title === "闪购"); });
        if (has) return;
        var tpl = items[ks.length > 1 ? ks[1] : ks[0]];
        if (!tpl || !tpl.content || !tpl.content.title) return;
        var it = clone(tpl), c = it.content;
        c.title = "闪购"; c.selectTitle = "闪购"; c.bizCode = CODE; c.scm = CODE; c.bgImage = "";
        // 每个频道的 type 必须独一份，客户端按它找页面；末尾数字换成 88，不跟服务器的 _1～_6 撞
        if (typeof c.type === "string") c.type = /_\d+$/.test(c.type) ? c.type.replace(/_\d+$/, "_88") : c.type + "_88";
        c.targetUrl = TAB_URL;
        it.itemBizCode = CODE;
        it.targetUrl = TAB_URL + "&spm=a2141.8294655.dxnewallsearchbar.1_" + CODE;
        setSpm(it.clickParam, "1_" + CODE); setSpm(it.exposureParam, "1_" + CODE);
        var pos = 1;
        ks.forEach(function (k, i) { var cc = items[k].content || {}; if (cc.title === "推荐" || cc.bizCode === "tuijian") pos = i + 1; });
        insertAt(items, pos, it);
        n++;
      });
    return n;
  }

  // 图标排：sectionBizCode 以 icon_convert_slide 开头，subSection["0"].item 是第一段
  function addIcon(container) {
    var n = 0;
    collect(container, function (o) { return typeof o.sectionBizCode === "string" && o.sectionBizCode.indexOf("icon_convert_slide") === 0 && o.subSection; })
      .forEach(function (sec) {
        var sub = sec.subSection["0"] || sec.subSection[numKeys(sec.subSection)[0]];
        if (!sub || !sub.item) return;
        var items = sub.item, ks = numKeys(items);
        if (!ks.length) return;
        var all = numKeys(sec.subSection).map(function (k) { return sec.subSection[k]; });
        var has = all.some(function (s) { return s && s.item && numKeys(s.item).some(function (k) { var sc = s.item[k].smartContent; return sc && (sc.bizCode === CODE || sc.title === "淘宝闪购"); }); });
        if (has) return;
        var tpl = items[ks[0]];
        if (!tpl || !tpl.smartContent) return;
        var it = clone(tpl), sc = it.smartContent;
        sc.img = ICON_IMG; sc.title = "淘宝闪购"; sc.targetUrl = ICON_URL; sc.bizCode = CODE;
        it.targetUrl = ICON_URL + "&spm=a2141.8294655.icon_convert_slide_one_scroll.0_" + CODE;
        setSpm(it.clickParam, "0_" + CODE); setSpm(it.exposureParam, "0_" + CODE);
        insertAt(items, 0, it);
        n++;
      });
    return n;
  }

  var body = $response && $response.body;
  if (!body || typeof body !== "string" || body.indexOf("_intl") < 0) { $done({}); return; }
  var obj;
  try { obj = JSON.parse(body); } catch (e) { $done({}); return; }
  var cs = obj && obj.data && obj.data.containers;
  if (!cs || typeof cs !== "object") { $done({}); return; }
  var opt = readArgs(), changed = 0;
  Object.keys(cs).forEach(function (name) {
    if (!/_intl$/.test(name)) return;   // 只动全球版首页
    if (opt.tab) changed += addTab(cs[name]);
    if (opt.icon) changed += addIcon(cs[name]);
  });
  if (!changed) { $done({}); return; }
  $done({ body: JSON.stringify(obj) });
})();
