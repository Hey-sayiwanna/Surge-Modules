// WeiboPure.v4.js — 微博 & 微博轻享版全合一极速去广告与精简脚本 (Hey-sayiwanna)
(() => {
  if (typeof $response === "undefined" || !$response || typeof $response.body !== "string" || $response.body.length < 2) {
    return $done({});
  }
  const rawBody = $response.body;
  const url = ($request && $request.url) || "";
  const args = {
    default_follow: 1,
    hide_home_hot: 0,
    single_col_hot: 0,
    clean_comment: 1,
    clean_profile: 1,
    clean_message: 1,
    clean_ai: 1
  };
  const keyMap = {
    "默认进关注": "default_follow",
    default_follow: "default_follow",
    "隐藏顶栏推荐": "hide_home_hot",
    hide_home_hot: "hide_home_hot",
    "热搜改单列": "single_col_hot",
    single_col_hot: "single_col_hot",
    "精简评论区": "clean_comment",
    clean_comment: "clean_comment",
    "精简我的页": "clean_profile",
    clean_profile: "clean_profile",
    "精简消息页": "clean_message",
    "精简私信夹": "clean_message",
    clean_message: "clean_message",
    "去除AI智搜": "clean_ai",
    clean_ai: "clean_ai"
  };
  if (typeof $argument === "string" && $argument.length > 0) {
    for (const pair of $argument.split("&")) {
      const eq = pair.indexOf("=");
      if (eq > 0) {
        let k = pair.slice(0, eq).trim();
        let v = pair.slice(eq + 1).trim();
        try { k = decodeURIComponent(k); } catch (_) {}
        try { v = decodeURIComponent(v); } catch (_) {}
        const mapped = keyMap[k];
        if (mapped && v !== "" && !v.startsWith("{{{")) {
          const n = Number(v);
          args[mapped] = Number.isNaN(n) ? v : n;
        }
      }
    }
  }

  // 灰度开关快速热补丁（零 JSON.parse 开销处理 240KB~380KB 大体积 AB 表）
  if (url.includes("/2/client/abserver_list") || url.includes("/2/client/get_grayfeature")) {
    const fastRe = /("(?:p_checkin_(?:enable|feed_enable|roller|ui_v3_enable|new_ui_enable)|p_sg_(?:checkin_dialog_scheme_ios|one_checkin_\w+|lucky_bag_alert_\w+|top_super_group_\w+|v_supergroup_\w+|home_supertopic_icon_\w+|left_discover\w*|topleft_guide_\w+|comment_luck_bag_\w+|page_ai_\w+|new_home_ai_\w+)|p_feed_(?:content_supertopic_enable|super_topic_forward_title_enable|detail_floating_ai_\w+|ai_float_show_\w+|detail_ai_\w+|detail_dyna_bottom_bar_\w+|vip_like_anim_enable)|p_enable_detail_(?:dyna_btn_bar\w*|page_dyna_btn_bar\w*)|p_wbl_half_comment_float_\w+|p_video_comment_hot_search_header_\w+|p_msg_(?:noticeflow_supertopic_enable|super_topic_tags_enable|ai_\w+)|p_hot_channel_bubble_enable_d94|p_discover_tab_lottie_a_enable|[^"]*(?:redpacket|red_packet)(?![^"]*(?:disable|fix))[^"]*)"\s*:\s*)(true|"true"|"True")/g;
    const patched = rawBody.replace(fastRe, (_, prefix, val) => prefix + (val.charAt(0) === '"' ? '"false"' : "false"));
    return $done(patched === rawBody ? {} : { body: patched });
  }

  // SDK 开屏广告（尾部可能附带非标准 "OK" 字符串）
  if (url.includes("/interface/sdk/sdkad.php")) {
    try {
      const first = rawBody.indexOf("{");
      const last = rawBody.lastIndexOf("}");
      if (first < 0 || last <= first) return $done({});
      const suffix = /OK\s*$/.test(rawBody) ? "OK" : "";
      const o = JSON.parse(rawBody.slice(first, last + 1));
      if (!o || typeof o !== "object" || Array.isArray(o)) return $done({});
      o.needlocation = false;
      o.show_push_splash_ad = false;
      o.background_delay_display_time = 31536000;
      o.lastAdShow_delay_display_time = 31536000;
      o.realtime_ad_video_stall_time = 0;
      o.realtime_ad_timeout_duration = 0;
      if (Array.isArray(o.ads)) o.ads = [];
      if (o.cached_ad && Array.isArray(o.cached_ad.ads)) o.cached_ad.ads = [];
      return $done({ body: JSON.stringify(o) + suffix });
    } catch (_) {
      return $done({});
    }
  }

  let obj;
  try {
    obj = JSON.parse(rawBody);
  } catch (_) {
    return $done({});
  }
  if (!obj || typeof obj !== "object") return $done({});

  const MENU_ALLOW = {
    mblog_menus_copy_url: true,
    mblog_menus_favorite: true,
    mblog_menus_long_picture: true,
    mblog_menus_follow: true,
    mblog_menus_comment_manager: true,
    mblog_menus_delete: true,
    mblog_menus_edit: true,
    mblog_menus_edit_history: true,
    mblog_menus_edit_video: true,
    mblog_menus_sticking: true,
    mblog_menus_modify_visible: true,
    mblog_menus_bullet_shield: true,
    mblog_menus_shield: true,
    mblog_menus_report: true,
    mblog_menus_apeal: true,
    creatortypeask: false,
    creator_task: false,
    mblog_menus_avatar_widget: false,
    mblog_menus_card_bg: false,
    mblog_menus_custom: false,
    mblog_menus_home: false,
    mblog_menus_novelty: false,
    mblog_menus_open_reward: false,
    mblog_menus_popularize: false,
    mblog_menus_promote: false,
    mblog_menus_video_feedback: false,
    mblog_menus_video_later: false,
    vip_like_animation: false
  };

  const DM_JUNK_NAMES = new Set([
    "活动通知", "钱包通知", "热搜简报", "微博智搜", "创作者小助手",
    "上新通知", "微博会员小秘书", "微博会员", "微博红包", "种草小星星",
    "闪聊", "绿洲", "微博任务", "微博钱包", "超话小秘书"
  ]);
  const DM_JUNK_UIDS = new Set([
    "4771252927990411", "4773092491265397", "5032082252763255", "7892270010",
    "4773091677573953", "4891891982403966", "5743923782", "2715025067",
    "5136362277", "6571964646"
  ]);

  try {
    // 1. 开屏预载清理
    if (url.includes("/ad/preload") || url.includes("/wbapplua/wbpullad.lua") || url.includes("/preload/get_ad")) {
      if (Array.isArray(obj.ads)) obj.ads = [];
      if (obj.ads && Array.isArray(obj.ads.creatives)) obj.ads.creatives = [];
      if (obj.cached_ad && Array.isArray(obj.cached_ad.ads)) obj.cached_ad.ads = [];
      obj.last_ad_show_interval = 31536000;
      if ("background_interval" in obj) obj.background_interval = 31536000;
      if ("realtime_api_timeout" in obj) obj.realtime_api_timeout = 0;
      if ("realtime_video_stall_time" in obj) obj.realtime_video_stall_time = 0;
      if ("foreground_req_preload" in obj) obj.foreground_req_preload = 0;
      return $done({ body: JSON.stringify(obj) });
    }

    // 2. 主版私信长连接入口配置（dp.im.weibo.cn/entrance）：隐藏消息页左上角「发现群」、福袋与 AI 智搜机器人
    if (url.includes("dp.im.weibo.cn/entrance")) {
      if (args.clean_message) {
        obj.enable_lucky_bag = 0;
        if (obj.ext && typeof obj.ext === "object") {
          delete obj.ext.discovery_group_scheme;
          delete obj.ext.goldfans_scheme;
          delete obj.ext.goldfans_icon_url;
        }
        if (obj.multilingualism && typeof obj.multilingualism === "object") {
          obj.multilingualism.discovery_group_label = "";
        }
      }
      if (args.clean_ai) {
        obj.chatbot_ids = [];
        obj.chatbot = {};
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 3. 微博轻享版 portal.php 全接口处理
    if (url.includes("weibointl.api.weibo.") && url.includes("/portal.php")) {
      handleWeiboIntlPortal(url, obj);
      return $done({ body: JSON.stringify(obj) });
    }

    // 4. 桌面应用图标与底栏浅色皮肤本地预览解锁 + 微博来源底部推广条清理
    if (url.includes("/aj/appicon/")) {
      if (obj.data && Array.isArray(obj.data.list)) {
        for (const item of obj.data.list) {
          if (item && item.cardType) item.cardType = 2;
        }
      }
      return $done({ body: JSON.stringify(obj) });
    }
    if (url.includes("/!/client/light_skin")) {
      if (obj.data && typeof obj.data === "object") obj.data.canUse = 1;
      return $done({ body: JSON.stringify(obj) });
    }
    if (url.includes("/littleskin/preview")) {
      if (obj.data && obj.data.skin_info && typeof obj.data.skin_info === "object") {
        obj.data.skin_info.status = 1;
      }
      return $done({ body: JSON.stringify(obj) });
    }
    if (url.includes("/2/device/get")) {
      if (Array.isArray(obj.cards)) obj.cards = [];
      return $done({ body: JSON.stringify(obj) });
    }

    // 5. 登录与全局激活配置 (/2/account/login, /2/push/active)
    if (url.includes("/2/account/login")) {
      if (args.default_follow) {
        if (typeof obj.tabbar === "string" && obj.tabbar.length > 2) {
          try {
            const tb = JSON.parse(obj.tabbar);
            patchTabbarObject(tb);
            obj.tabbar = JSON.stringify(tb);
          } catch (_) {}
        } else if (obj.tabbar && typeof obj.tabbar === "object") {
          patchTabbarObject(obj.tabbar);
        }
      }
      obj.interceptad_type = "";
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/push/active")) {
      for (const k of [
        "compose_add_guide", "floating_windows_force_show", "interceptad", "interceptad_cardlist",
        "loginconfig", "profile_lotties", "ug_red_paper", "weibo_pic_banner", "pic_viewer_banner",
        "surprise_config", "appointment_info", "vchannel_benefits", "free_traffic_config",
        "evaluation_composer_data", "recom_interest_content"
      ]) {
        delete obj[k];
      }
      obj.feed_redpacket = {
        type: "0", icon: "", icon_reverse: "", pre_icon: "", pre_icon_reverse: "", finish_icon: "",
        scheme: "", pre_scheme: "", guide: "", ext: "",
        interval: "31536000", starttime: "2208960000", endtime: "2209046399"
      };
      obj.home_leftbar_icon = "";
      obj.navigate_extend = { navigate_type: 0, navigate_scheme: "" };
      obj.disable_floating_window = "1";
      obj.floating_window_for_live_streaming = false;
      obj.floating_window_show_interval = 31536000;
      obj.floating_windows = [];
      obj.feed_bubbles = { is_show: "0", show_times: [] };
      obj.video_edit_button_list = [];
      obj.check_clipboard_switch = 0;
      obj.open_check_passcode = "0";
      obj.passcode_rules = [];
      obj.forbid_open_spotlight = 1;
      if (args.default_follow) obj.feedlist_change_group = [];
      if (args.clean_ai) obj.ai_preload_config = {};
      if (args.clean_message) {
        obj.groupscheme = "";
        delete obj.groupscheme;
      }
      if (obj.remind_list && Array.isArray(obj.remind_list.cards)) {
        obj.remind_list.cards = obj.remind_list.cards.filter((c) => {
          if (!c) return false;
          if (c.id === "supertopic_unread") return false;
          if (args.clean_message && c.id === "message") {
            c.childnode = [];
          }
          if (c.id === "public_function_entrance" && Array.isArray(c.childnode)) {
            c.childnode = c.childnode.filter((sub) => sub && sub.id !== "home_super_group");
          }
          return true;
        });
      }
      if (obj.video_config && typeof obj.video_config === "object") {
        obj.video_config.red_packet = { enable: "0" };
      }
      patchTabbarDefaultFollow(obj);
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/checkin/show")) {
      obj.show = 0;
      obj.show_time = 0;
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/client/publisher_list")) {
      const keepNames = new Set(["写微博", "图片", "相册", "视频", "拍摄", "图片/视频", "长文", "文章", "头条文章"]);
      const allowedIds = new Set();
      if (Array.isArray(obj.elements)) {
        obj.elements = obj.elements.filter((el) => {
          if (!el || !keepNames.has(el.app_name)) return false;
          if (String(el.scheme || "").includes("content=#")) return false;
          if (el.id) allowedIds.add(String(el.id));
          return true;
        });
      }
      if (obj.config && typeof obj.config === "object" && allowedIds.size > 0) {
        for (const scene of Object.keys(obj.config)) {
          const cfg = obj.config[scene];
          if (cfg && Array.isArray(cfg.element_ids)) {
            cfg.element_ids = cfg.element_ids.filter((id) => allowedIds.has(String(id)));
          }
        }
      }
      obj.tips = [];
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/video/remind_info")) {
      obj.bubble_dismiss_time = 0;
      obj.exist_remind = false;
      obj.image_dismiss_time = 0;
      obj.image = "";
      obj.tips = "";
      return $done({ body: JSON.stringify(obj) });
    }

    // 6. 首页顶栏标签与默认分组（已彻底移除推荐/关注换位逻辑，消除切页卡死）
    if (url.includes("/2/groups/allgroups/v")) {
      const isIntl = url.includes("c=weicoabroad");
      if (args.default_follow) {
        obj.defaultPageId = "homeFeed";
        obj.feed_default = 0;
      }
      if (Array.isArray(obj.pageDatas)) {
        const allowDefaultGroups = new Set(["全部关注", "最新微博", "特别关注", "好友圈", "互相关注", "原创", "视频"]);
        const newTabs = [];
        for (const item of obj.pageDatas) {
          if (!item || item.pageDataType === "homeExtend") continue;
          if (!isIntl && args.hide_home_hot && item.pageDataType === "homeHot") continue;
          if (args.default_follow && Array.isArray(item.categories)) {
            for (const cate of item.categories) {
              if (cate && cate.title === "默认分组" && Array.isArray(cate.pageDatas)) {
                cate.pageDatas = cate.pageDatas.filter((g) => allowDefaultGroups.has(g && g.title));
              }
            }
          }
          newTabs.push(item);
        }
        obj.pageDatas = newTabs;
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/groups/allgroups") && !url.includes("/allgroups/v")) {
      if (args.default_follow) {
        obj.feed_default = 0;
        if (Array.isArray(obj.groups)) {
          const allowDefaultGroups = new Set(["全部关注", "最新微博", "特别关注", "好友圈", "互相关注", "原创", "视频"]);
          for (const grp of obj.groups) {
            if (grp && grp.title === "默认分组" && Array.isArray(grp.group)) {
              grp.group = grp.group.filter((g) => allowDefaultGroups.has(g && g.title));
            }
          }
        }
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 7. 长文批量展开 (/2/statuses/longtext_show_batch) — 清理 AI 智搜左浮球与超话后缀
    if (url.includes("/2/statuses/longtext_show_batch")) {
      if (obj.longtexts && Array.isArray(obj.longtexts.data)) {
        for (const lt of obj.longtexts.data) {
          cleanMblog(lt);
        }
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 8. 帖子详情、视频半屏评论区框架 (/2/statuses/container_detail, /2/video/comment_half_screen)
    if (
      (url.includes("/2/statuses/container_detail") && !url.includes("container_detail_")) ||
      url.includes("/2/video/comment_half_screen")
    ) {
      if (obj.pageHeader && obj.pageHeader.data && Array.isArray(obj.pageHeader.data.items)) {
        obj.pageHeader.data.items = obj.pageHeader.data.items.filter(
          (item) =>
            item &&
            ((item.category === "detail" && item.type === "status") ||
              (item.category === "cell" && item.type === "span"))
        );
      }
      if (args.clean_ai) {
        delete obj.bottom_bar_dyna;
        delete obj.ai_search_config;
        if (obj.pageTitle && obj.pageTitle.data) {
          delete obj.pageTitle.data.hot_search_words;
        }
      }
      if (obj.detailInfo) {
        if (obj.detailInfo.status) cleanMblog(obj.detailInfo.status);
        if (obj.detailInfo.extend) cleanDetailExtend(obj.detailInfo.extend);
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/statuses/extend")) {
      cleanDetailExtend(obj);
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/statuses/show")) {
      cleanMblog(obj);
      if (obj.text && typeof obj.text === "object") cleanMblog(obj.text);
      delete obj.reward_info;
      return $done({ body: JSON.stringify(obj) });
    }

    // 9. 评论区列表（主版与双端统一极简：去广告、去 AI 机器人评论、去首评、去会员皇冠徽章）
    if (url.includes("/2/statuses/container_detail_comment") || url.includes("/2/statuses/container_detail_mix")) {
      delete obj.tip_msg;
      if (obj.pageHeader && obj.pageHeader.data && Array.isArray(obj.pageHeader.data.items)) {
        obj.pageHeader.data.items = obj.pageHeader.data.items.filter((item) => item && item.category === "detail");
      }
      if (Array.isArray(obj.items)) {
        const adTypes = new Set(["广告", "廣告", "相关内容", "推荐", "热推", "推薦", "荐读", "相关评论"]);
        obj.items = obj.items.filter((item) => {
          if (!item) return false;
          if (item.type === "trend" || item.commentAdType || item.type === "comment_header_tip") return false;
          if (item.category === "card" || item.category === "wboxcard" || item.category === "group") return false;
          const d = item.data;
          if (d) {
            if (isAd(d) || adTypes.has(d.adType || "") || d.card_type === 6 || d.card_type === 236) return false;
            if (isCommentBotOrOfficialJunk(d.user)) return false;
            cleanCommentItem(d);
          }
          return true;
        });
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/statuses/container_detail_forward")) {
      if (Array.isArray(obj.items)) {
        obj.items = obj.items.filter((item) => item && item.type === "forward" && !isAd(item.data));
        for (const item of obj.items) {
          if (item.data) cleanMblog(item.data);
        }
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/comments/build_comments") || url.includes("/2/comments/mix_comments")) {
      const adTypes = new Set(["广告", "廣告", "推荐", "推薦", "相关内容", "相关评论", "热推", "荐读"]);
      if (Array.isArray(obj.datas)) {
        obj.datas = obj.datas.filter((item) => {
          if (!item) return false;
          if (adTypes.has(item.adType || "")) return false;
          if (item.type === 6 || item.type === 15 || item.type === 41) return false;
          const d = item.data;
          if (!d || isAd(d)) return false;
          if (isCommentBotOrOfficialJunk(d.user)) return false;
          cleanCommentItem(d);
          return true;
        });
      }
      if (Array.isArray(obj.root_comments)) {
        obj.root_comments = obj.root_comments.filter((item) => {
          if (!item || isAd(item)) return false;
          if (isCommentBotOrOfficialJunk(item.user)) return false;
          cleanCommentItem(item);
          return true;
        });
      }
      if (Array.isArray(obj.comments)) {
        for (const item of obj.comments) cleanCommentItem(item);
      }
      if (obj.rootComment) cleanCommentItem(obj.rootComment);
      if (obj.status) cleanMblog(obj.status);
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/statuses/repost_timeline")) {
      if (Array.isArray(obj.reposts)) {
        obj.reposts = obj.reposts.filter((i) => !isAd(i));
        for (const i of obj.reposts) cleanMblog(i);
      }
      if (Array.isArray(obj.hot_reposts)) {
        obj.hot_reposts = obj.hot_reposts.filter((i) => !isAd(i));
        for (const i of obj.hot_reposts) cleanMblog(i);
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 10. 超话流、热门流与关注流
    if (url.includes("/2/statuses/container_timeline_topicpage")) {
      if (Array.isArray(obj.items)) {
        obj.items = obj.items.filter((item) => {
          if (!item || isAd(item.data)) return false;
          if (item.data) cleanMblog(item.data);
          return true;
        });
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/statuses/unread_topic_timeline")) {
      if (Array.isArray(obj.cards)) {
        obj.cards = obj.cards.filter((c) => {
          if (!c) return false;
          if (c.mblog) {
            if (isAd(c.mblog)) return false;
            cleanMblog(c.mblog);
            return true;
          }
          if (c.itemid === "bottom_mix_activity" || (c.top && c.top.title === "正在活跃")) return false;
          if (c.card_type === 200 && c.group) return false;
          if (Array.isArray(c.card_group) && c.card_group.length > 0) {
            const firstId = String((c.card_group[0] && c.card_group[0].itemid) || "");
            if (["guess_like_title", "cats_top_title", "chaohua_home_readpost_samecity_title"].includes(firstId)) return false;
            c.card_group = c.card_group.filter(
              (n) => n && !["chaohua_discovery_banner_1", "bottom_mix_activity"].includes(String(n.itemid || ""))
            );
          }
          return true;
        });
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/statuses/container_timeline_topic")) {
      if (obj.loadedInfo) delete obj.loadedInfo.headers;
      if (obj.header && obj.header.data) delete obj.header.data.follow_guide_info;
      if (Array.isArray(obj.items)) {
        obj.items = obj.items.filter((item) => {
          if (!item || isAd(item.data)) return false;
          if (item.category === "feed" && item.data) cleanMblog(item.data);
          if (item.category === "group" && Array.isArray(item.items)) {
            item.items = item.items.filter((sub) => {
              const sd = (sub && sub.data) || {};
              const sid = String(sd.itemid || "");
              const aid = String((sub && sub.itemExt && sub.itemExt.anchorId) || "");
              if (isAd(sd) || sid.includes("banner") || aid === "chaohua_discovery_banner_1") return false;
              if (sub.category === "feed") cleanMblog(sd);
              return true;
            });
            return item.items.length > 0;
          }
          return true;
        });
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/!/huati/discovery_home_bottom_channels")) {
      delete obj.button_configs;
      return $done({ body: JSON.stringify(obj) });
    }

    if (
      url.includes("/2/statuses/container_timeline_hot") ||
      url.includes("/2/statuses/unread_hot_timeline") ||
      url.includes("statuses_unread_hot_timeline")
    ) {
      delete obj.ad;
      delete obj.advertises;
      delete obj.trends;
      delete obj.headers;
      delete obj.ad_version_2_weibo;
      if (obj.loadedInfo) delete obj.loadedInfo.headers;
      if (Array.isArray(obj.items)) {
        obj.items = obj.items.filter((item) => {
          if (!item || item.category !== "feed") return false;
          const src = item.data || item.status;
          if (!src || isAd(src)) return false;
          const tText = src.title && src.title.text;
          if (typeof tText === "string" && /(?:的人也关注|你可能感兴趣|热推)/.test(tText)) return false;
          cleanMblog(src);
          return true;
        });
      }
      if (Array.isArray(obj.statuses)) {
        obj.statuses = obj.statuses.filter((s) => {
          if (!s || isAd(s)) return false;
          cleanMblog(s);
          return true;
        });
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (
      url.includes("/2/statuses/container_timeline") ||
      url.includes("/2/statuses/unread_friends_timeline") ||
      url.includes("/2/statuses/friends/timeline") ||
      url.includes("/2/statuses/friends_timeline") ||
      url.includes("/2/groups/timeline") ||
      /\/2\/\w{5}\/timeline/.test(url)
    ) {
      delete obj.ad;
      delete obj.advertises;
      delete obj.trends;
      delete obj.headers;
      delete obj.ad_version_2_weibo;
      if (obj.loadedInfo) delete obj.loadedInfo.headers;
      if (Array.isArray(obj.items)) {
        const out = [];
        for (const item of obj.items) {
          if (!item) continue;
          if (isJunkFollowGroup(item)) continue;
          if (item.category === "feed") {
            const src = item.data || item.status;
            if (!src || isAd(src)) continue;
            if (src.title && typeof src.title.text === "string" && /(?:为你推荐|热推)/.test(src.title.text)) continue;
            if (src.user && src.user.following === false && !src.retweeted_status) continue;
            cleanMblog(src);
            out.push(item);
          } else if (item.category === "feedBiz") {
            out.push(item);
          } else if (item.category === "group" && Array.isArray(item.items)) {
            item.items = item.items.filter((sub) => {
              if (!sub || sub.category !== "feed") return false;
              const sd = sub.data || sub.status;
              if (!sd || isAd(sd)) return false;
              cleanMblog(sd);
              return true;
            });
            if (item.items.length > 0) out.push(item);
          }
        }
        obj.items = out;
      }
      if (Array.isArray(obj.statuses)) {
        obj.statuses = obj.statuses.filter((s) => {
          if (!s || isAd(s) || s.category === "group") return false;
          cleanMblog(s);
          return true;
        });
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 11. 发现页与搜索流
    if (url.includes("/2/search/finder")) {
      if (obj.header) {
        delete obj.header.insert_data;
        if (obj.header.data) {
          cleanDiscoverHeaderInfo(obj.header.data.loadedInfo);
          if (Array.isArray(obj.header.data.items)) {
            obj.header.data.items = filterDiscoverAdOnly(obj.header.data.items);
          }
        }
      }
      if (obj.channelInfo && Array.isArray(obj.channelInfo.channels)) {
        obj.channelInfo.channels = obj.channelInfo.channels.filter(
          (ch) => ch && ch.key !== "star_product_channel" && ch.title !== "星品"
        );
        for (const ch of obj.channelInfo.channels) {
          if (ch.titleInfo && ch.titleInfo.style) {
            delete ch.titleInfo.style.iconUrl;
          }
          if (ch.payload) {
            cleanDiscoverHeaderInfo(ch.payload.loadedInfo);
            if (Array.isArray(ch.payload.items)) {
              ch.payload.items = filterDiscoverAdOnly(ch.payload.items);
            }
          }
        }
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/search/container_discover") || url.includes("/2/search/container_timeline")) {
      cleanDiscoverHeaderInfo(obj.loadedInfo);
      if (obj.header && obj.header.data && Array.isArray(obj.header.data.items)) {
        obj.header.data.items = filterDiscoverAdOnly(obj.header.data.items);
      }
      if (Array.isArray(obj.items)) {
        obj.items = filterDiscoverAdOnly(obj.items);
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/searchall")) {
      if (obj.header && obj.header.data) {
        delete obj.header.data.bg_img;
        delete obj.header.data.background_scheme;
        delete obj.header.data.background_url;
      }
      if (obj.loadedInfo && obj.loadedInfo.serviceMap) {
        delete obj.loadedInfo.serviceMap.layer;
      }
      if (obj.footer && obj.footer.data) {
        delete obj.footer.data.bg_lottie;
        delete obj.footer.data.bg_lottie_dark;
        delete obj.footer.data.discuss_avatars;
        if (Array.isArray(obj.footer.data.menus) && args.clean_ai) {
          obj.footer.data.menus = obj.footer.data.menus.filter(
            (m) => m && !/\d+_ai\./.test(m.pic || "") && m.button_style !== "search_expand"
          );
        }
      }
      if (Array.isArray(obj.cards)) cleanCardlistAdOnly(obj);
      if (Array.isArray(obj.items)) {
        const out = [];
        for (const item of obj.items) {
          if (!item || isAd(item.data)) continue;
          if (item.category === "feed") {
            cleanMblog(item.data);
            out.push(item);
          } else if (item.category === "cell") {
            out.push(item);
          } else if (item.category === "group" && Array.isArray(item.items)) {
            item.items = item.items.filter((sub) => {
              if (!sub || isAd(sub.data)) return false;
              const sd = sub.data || {};
              const cate = String(sd.cate_id || sub.cate_id || "");
              const iid = String(sd.itemid || "");
              if ([22, 118, 206, 291].includes(sd.card_type)) return false;
              if (sd.card_type === 42 && (sd.is_ads || sd.title_extra_text === "广告" || cate === "4009" || cate === "582")) {
                return false;
              }
              if (cate === "4009" || cate === "582") return false;
              if (args.clean_ai && (cate === "647" || iid.includes("ai_summary") || sd.card_type === 236)) return false;
              if (sub.category === "feed") cleanMblog(sd);
              return true;
            });
            if (item.items.length > 0) out.push(item);
          } else if (item.category === "card") {
            const sd = item.data || {};
            if (![22, 118, 206, 291].includes(sd.card_type) && !(args.clean_ai && sd.card_type === 236)) {
              out.push(item);
            }
          }
        }
        obj.items = out;
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/flowlist")) {
      const dec = safeDecode(url);
      if (dec.includes("heroProduct")) {
        obj.items = [];
        return $done({ body: JSON.stringify(obj) });
      }
      if (Array.isArray(obj.items)) {
        obj.items = obj.items.filter((item) => {
          if (!item || isAd(item.data)) return false;
          const dt = item.data || {};
          if (dt.card_type === 22 || dt.card_type === 118) return false;
          if (item.category === "feed") cleanMblog(dt);
          if (Array.isArray(item.items)) {
            item.items = item.items.filter((sub) => {
              if (!sub || isAd(sub.data)) return false;
              if (sub.data) cleanMblog(sub.data);
              return true;
            });
          }
          return true;
        });
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/flowpage") || url.includes("/2/0flowpage")) {
      if (Array.isArray(obj.items)) {
        obj.items = obj.items.filter((item) => item && (!item.data || item.data.itemid !== "hot-search-push-notice"));
        for (const item of obj.items) {
          if (Array.isArray(item.items)) {
            item.items = item.items.filter((sub) => {
              const sd = (sub && sub.data) || {};
              const iid = String(sd.itemid || "");
              return !sd.promotion && !iid.includes("c_type:51") && !iid.includes("is_ad_pos");
            });
          }
        }
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/cardlist") || url.includes("/2/page")) {
      cleanCardlistAdOnly(obj);
      if (Array.isArray(obj.items)) {
        obj.items = filterDiscoverAdOnly(obj.items);
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/container/asyn") || url.includes("/2/container/get_item")) {
      if (obj.card_type_name === "超话里的好友" || /infeed_may_interest_in|infeed_friends_recommend/.test(obj.itemid || "")) {
        obj.card_group = [];
      }
      if (Array.isArray(obj.items)) {
        obj.items = obj.items.filter((item) => {
          if (!item || item.itemId === null) return false;
          if (/infeed_may_interest_in/.test(item.itemId || "") || isAd(item.data)) return false;
          if (item.data) cleanMblog(item.data);
          return true;
        });
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 12. 视频频道、视频流与详情顶栏
    if (url.includes("/2/video/home_channels")) {
      if (obj.loadedInfo) delete obj.loadedInfo.redPacketInfo;
      if (obj.pageTitle && obj.pageTitle.data && obj.pageTitle.data.infos) {
        const infos = obj.pageTitle.data.infos;
        for (const k of Object.keys(infos)) {
          const entry = infos[k];
          if (entry && Array.isArray(entry.button_configs_right)) {
            entry.button_configs_right = entry.button_configs_right.filter(
              (btn) => btn && btn.mold !== 10 && !String(btn.scheme || "").includes("videoHome")
            );
          }
        }
      }
      if (obj.channelInfo && Array.isArray(obj.channelInfo.channels)) {
        obj.channelInfo.channels = obj.channelInfo.channels.filter(
          (c) => c && !String(c.apiPath || "").includes("podcast") && c.title !== "短剧"
        );
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/video/detail_frame")) {
      if (obj.pageTitle && obj.pageTitle.data && Array.isArray(obj.pageTitle.data.rightButtons)) {
        obj.pageTitle.data.rightButtons = obj.pageTitle.data.rightButtons.filter(
          (btn) => btn && btn.mold !== 10 && !String(btn.scheme || "").includes("videoHome")
        );
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (
      url.includes("/2/video/flow_video_list") ||
      url.includes("/2/video/flow_stream") ||
      url.includes("/2/video/full_screen_stream") ||
      url.includes("/2/video/tiny_stream_mid_detail") ||
      url.includes("/2/video/community_tab") ||
      url.includes("/2/video/tiny_stream_video_list") ||
      url.includes("/2/statuses/video_mixtimeline")
    ) {
      if (obj.loadedInfo) delete obj.loadedInfo.headers;
      if (Array.isArray(obj.items)) obj.items = filterVideoStreamItems(obj.items);
      if (Array.isArray(obj.statuses)) obj.statuses = filterVideoStreamItems(obj.statuses);
      if (Array.isArray(obj.cards)) cleanCardlistAdOnly(obj);
      return $done({ body: JSON.stringify(obj) });
    }

    // 13. 「我」页面与个人主页
    if (url.includes("/2/profile/me")) {
      delete obj.vipHeaderBgImage;
      if (Array.isArray(obj.items)) {
        const out = [];
        for (const item of obj.items) {
          if (!item) continue;
          const iid = item.itemId || "";
          if (iid === "profileme_mine") {
            if (item.header) {
              delete item.header.vipView;
              delete item.header.vipCenter;
              delete item.header.vipIcon;
              if (args.clean_profile) delete item.header.social_status;
            }
            if (Array.isArray(item.items)) {
              for (const d of item.items) {
                if (
                  d && d.itemId === "mainnums_friends" &&
                  d.click && Array.isArray(d.click.modules) &&
                  d.click.modules[0] && typeof d.click.modules[0].scheme === "string"
                ) {
                  d.click.modules[0].scheme = d.click.modules[0].scheme.replace("231093_-_selfrecomm", "231093_-_selffollowed");
                }
              }
            }
            out.push(item);
          } else if (iid === "100505_-_top8") {
            if (Array.isArray(item.items)) {
              if (args.clean_profile) {
                const keepTop = new Set([
                  "100505_-_album",        // 我的相册
                  "100505_-_like",         // 赞/收藏
                  "100505_-_watchhistory", // 浏览记录
                  "100505_-_draft"         // 草稿箱
                ]);
                item.items = item.items.filter((sub) => sub && keepTop.has(sub.itemId));
              }
              for (const sub of item.items) {
                if (sub && sub.dot) delete sub.dot;
              }
            }
            out.push(item);
          } else if (iid === "100505_-_manage" || iid === "100505_-_manage2") {
            delete item.style;
            delete item.images;
            delete item.footer;
            delete item.body;
            if (item.header && item.header.dot) delete item.header.dot;
            out.push(item);
          } else if (!args.clean_profile && (iid === "100505_-_chaohua" || iid === "100505_-_recentlyuser")) {
            out.push(item);
          }
        }
        obj.items = out;
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/profile/userinfo")) {
      if (obj.header && obj.header.data && obj.header.data.userInfo) {
        delete obj.header.data.userInfo.avatar_extend_info;
      }
      if (obj.profileSkin) delete obj.profileSkin.data;
      if (obj.footer && obj.footer.data && obj.footer.data.toolbar_menus_new) {
        const tb = obj.footer.data.toolbar_menus_new;
        delete tb.lottie_guide;
        if (tb.servicePopup) delete tb.servicePopup.subData;
        if (Array.isArray(tb.items)) {
          tb.items = tb.items.filter(
            (i) => i && i.identifier !== "recommend" && i.identifier !== "urge" && !/^reward_/.test(i.identifier || "")
          );
        }
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/profile/container_timeline")) {
      if (obj.loadedInfo) {
        delete obj.loadedInfo.follow_guide_info;
        delete obj.loadedInfo.headers;
      }
      if (Array.isArray(obj.items)) {
        const out = [];
        for (const item of obj.items) {
          if (!item) continue;
          const dt = item.data || {};
          if (item.category === "group") {
            if ((item.itemId || "").includes("INTEREST_PEOPLE") || item.profile_type_id === "weibo_cardpics") continue;
            if (item.items && item.items[0] && item.items[0].data && item.items[0].data.desc === "可能感兴趣的人") continue;
            if (Array.isArray(item.items)) {
              item.items = item.items.filter((sub) => {
                if (!sub) return false;
                if (sub.category === "feed") {
                  if (isAd(sub.data)) return false;
                  cleanMblog(sub.data);
                }
                return true;
              });
            }
            out.push(item);
          } else if (item.category === "feed") {
            if (isAd(dt)) continue;
            cleanMblog(dt);
            out.push(item);
          } else {
            out.push(item);
          }
        }
        obj.items = out;
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/profile/statuses/tab")) {
      cleanCardlistAdOnly(obj);
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/profile/dealatt") || url.includes("/2/friendships/")) {
      if (Array.isArray(obj.cards)) obj.cards = [];
      if (obj.toolbar_menus_new && Array.isArray(obj.toolbar_menus_new.items)) {
        obj.toolbar_menus_new.items = obj.toolbar_menus_new.items.filter(
          (i) => i && i.identifier !== "recommend" && !/^reward_/.test(i.identifier || "")
        );
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 14. 消息私信列表与动态页（隐藏右上角小扫帚与营销通知夹，绝不误伤正常动态）
    if (url.includes("/2/direct_messages/user_list")) {
      if (args.clean_message) {
        obj.show_clear_trash_button = 0;
      }
      if (Array.isArray(obj.user_list)) {
        obj.user_list = obj.user_list.filter((entry) => {
          const usr = entry && entry.user;
          if (!usr) return true;
          const name = String(usr.name || usr.screen_name || "");
          const uid = String(usr.idstr || usr.id || "");
          if (args.clean_message) {
            if (DM_JUNK_NAMES.has(name) || DM_JUNK_UIDS.has(uid)) return false;
          } else if (name === "活动通知" || name === "闪聊") {
            return false;
          }
          return true;
        });
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/messageflow/notice")) {
      if (Array.isArray(obj.messages)) {
        obj.messages = obj.messages.filter((msg) => msg && !(msg.msg_card && msg.msg_card.ad_tag));
      }
      return $done({ body: JSON.stringify(obj) });
    }
  } catch (_) {
    return $done({});
  }

  return $done({ body: JSON.stringify(obj) });

  function handleWeiboIntlPortal(reqUrl, root) {
    if (!root || typeof root !== "object") return;
    const d = root.data;
    if (reqUrl.includes("a=open_app") && d && typeof d === "object" && !Array.isArray(d)) {
      delete d.close_ad_setting;
      delete d.pull_refresh_config;
      d.detail_banner_ad = [];
      d.uve_feed_ad = 0;
      d.uve_hot_ad = 0;
      d.uve_feed_ad_block = 1;
      d.new_ad_uve_android = 0;
      d.new_ad_status_timeline = 0;
      d.new_ad_status_search = 0;
      d.new_ad_status_hot = 0;
      d.ad_cyt_regist_enable = 0;
      d.cytad_show_max_count = 0;
      d.httpdns_enable = 0;
      d.httpdns_enable_ios = 0;
      d.httpdns_weibo_enable = 0;
      d.show_vipicon = 0;
      d.vip_title_blog = "";
      d.vip_title_ad = "";
      // 关键修复：解除轻享版「我的赞 -> 评论」客户端非会员拦截门控，避免与去VIP引导叠加成白屏
      d.comment_liked_open = 1;
      d.like_comment_need_vip_open = 0;
      if (d.vip_info && typeof d.vip_info === "object") {
        delete d.vip_info.vipicon;
        delete d.vip_info.tips;
      }
      if (args.clean_ai) {
        d.search_ai_tab_enable = 0;
        d.search_ai_tab_scheme = "";
        d.detail_top_card_to_ai_disable = 1;
        d.detail_top_card_ai_menu_disable = 1;
        delete d.ai_search_tips;
      }
      return;
    }
    if (reqUrl.includes("a=get_coopen_ads")) {
      root.data = {
        ad_list: [], pic_ad: [], gdt_video_ad_ios: [], gdt_video_ad_android: {},
        display_ad: 0, close_cyt: 1, ad_ios_id: null, app_ad_ios_id: null,
        reserve_ad_ios_id: "", reserve_app_ad_ios_id: "", ad_duration: 604800, ad_cd_interval: 604800
      };
      return;
    }
    if (reqUrl.includes("a=trends") && d && typeof d === "object" && !Array.isArray(d)) {
      delete d.banner;
      delete d.profile_accessrecord;
      if (Array.isArray(d.order)) {
        d.order = d.order.filter((k) => k !== "banner" && k !== "profile_accessrecord");
      }
      if (Array.isArray(d.discover)) {
        d.discover = d.discover.filter((x) => x && x.schema !== "尊享会员");
      }
      if (d.search_topic && Array.isArray(d.search_topic.cards)) {
        d.search_topic.cards = filterIntlHotAdOnly(d.search_topic.cards);
      }
      return;
    }
    if (reqUrl.includes("a=search_topic")) {
      if (Array.isArray(d)) {
        root.data = filterIntlHotAdOnly(d);
      } else if (d && typeof d === "object" && d.search_topic && Array.isArray(d.search_topic.cards)) {
        d.search_topic.cards = filterIntlHotAdOnly(d.search_topic.cards);
      }
      return;
    }
    if (reqUrl.includes("a=user_center") && d && Array.isArray(d.cards)) {
      const dropTypes = args.clean_profile
        ? new Set(["personal_vip", "ic_profile_wallpaper", "personal_accessrecord", "personal_wallpaper", "personal_topic"])
        : new Set(["personal_vip"]);
      const newCards = [];
      for (const card of d.cards) {
        if (!card || !Array.isArray(card.items)) continue;
        card.items = card.items.filter((it) => it && !dropTypes.has(it.type || ""));
        if (card.items.length > 0) newCards.push(card);
      }
      d.cards = newCards;
      return;
    }
    if (reqUrl.includes("a=get_user_preference") && d && typeof d === "object") {
      if (d.block && typeof d.block === "object") d.block.block_keyword_limit = 999;
      if (d.block_limit && typeof d.block_limit === "object") {
        d.block_limit.keyword_limit = 999;
        d.block_limit.user_limit = 999;
        d.block_limit.topic_limit = 999;
      }
      d.block_msg = "";
    }
  }

  function filterIntlHotAdOnly(cards) {
    if (!Array.isArray(cards)) return [];
    return cards.filter((c) => {
      if (!c) return false;
      if (c.type === "ad" || c.is_ad || c.promotion) return false;
      const pic = String(c.pic || c.icon || "");
      if (pic.includes("_ad.") || pic.includes("_ad_")) return false;
      return true;
    });
  }

  function patchTabbarDefaultFollow(target) {
    if (!args.default_follow || !target || !target.tabbar) return;
    patchTabbarObject(target.tabbar);
  }

  function patchTabbarObject(tb) {
    if (!tb || !Array.isArray(tb.uids)) return;
    for (const u of tb.uids) {
      if (u && u.feed && typeof u.feed === "object") {
        u.feed.homeDefaultPageId = "homeFeed";
        u.feed.feedlistChangeGroup = [];
      }
      if (u && u.ug && typeof u.ug === "object") {
        u.ug.tab_selected_index = "";
        u.ug.tab_selected_index_times = 0;
      }
    }
  }

  function isAd(data) {
    if (!data || typeof data !== "object") return false;
    if (data.is_ad === 1 || data.ad_marked === true || data.is_ad_card === 1) return true;
    if (
      data.ad_state === 1 &&
      !String(data.mark || "").includes("WeiboADNatural") &&
      !(data.user && data.user.following === true)
    ) {
      return true;
    }
    const mtype = data.mblogtypename || "";
    if (typeof mtype === "string" && /(?:广告|廣告|热推|熱推|推广)/.test(mtype)) return true;
    if (data.promotion && ((typeof data.promotion.type === "string" && data.promotion.type.includes("ad")) || data.promotion.adtype)) {
      return true;
    }
    if (data.page_info && data.page_info.actionlog && data.page_info.actionlog.source === "ad") return true;
    if (
      data.content_auth_info &&
      typeof data.content_auth_info.content_auth_title === "string" &&
      /(?:广告|廣告)/.test(data.content_auth_info.content_auth_title)
    ) {
      return true;
    }
    if (data.ads_material_info && data.ads_material_info.is_ads === true) return true;
    return false;
  }

  function isJunkFollowGroup(item) {
    if (!item || item.category !== "group") return false;
    if (item.trend_name === "super_topic_recommend_card" || item.trend_name === "recommend_video_card") return true;
    if (Array.isArray(item.items) && item.items.length > 0) {
      const first = item.items[0] && item.items[0].data;
      if (first && first.desc === "可能感兴趣的人") return true;
    }
    return false;
  }

  function isCommentBotOrOfficialJunk(user) {
    if (!user || typeof user !== "object") return false;
    const nm = String(user.name || user.screen_name || "");
    if (/^(?:超话社区|微博视频|微博开新年|微博热搜)$/.test(nm)) return true;
    if (args.clean_ai) {
      if (/(?:微博智搜|罗伯特)/.test(nm)) return true;
      if (user.extend && user.extend.ai_type === 1) return true;
    }
    return false;
  }

  function stripUserVipIcons(u) {
    if (!u || typeof u !== "object") return;
    delete u.avatargj_id;
    delete u.avatar_extend_info;
    delete u.cardid;
    delete u.icons;
    if (u.unfollowing_recom_switch === 1) u.unfollowing_recom_switch = 0;
    if (args.clean_comment) {
      u.mbtype = 0;
      u.mbrank = 0;
      u.svip = 0;
      u.vvip = 0;
      u.hardfan_ability = 0;
      u.vclub_member = 0;
      delete u.badge;
      delete u.mb_like_privilege;
      delete u.svip_verified_detail;
    }
  }

  function removeAvatarAndDecor(data) {
    if (!data || typeof data !== "object") return;
    delete data.block_card_bg;
    delete data.cardid;
    delete data.icons;
    delete data.icons_material;
    delete data.like_video_animation;
    delete data.pic_bg_new;
    delete data.pic_bg_type;
    delete data.pic_bg_scheme;
    delete data.pic_bg_biz;
    delete data.action_button_icon_dic;
    if (data.user && typeof data.user === "object") {
      stripUserVipIcons(data.user);
    }
  }

  function cleanMblog(mblog) {
    if (!mblog || typeof mblog !== "object") return;
    removeAvatarAndDecor(mblog);
    if (mblog.retweeted_status) cleanMblog(mblog.retweeted_status);
    if (mblog.ad_state) delete mblog.ad_state;
    if (mblog.readtimetype === "adMblog") mblog.readtimetype = "mblog";
    delete mblog.common_struct;
    delete mblog.title_source;
    delete mblog.screen_name_suffix_new;
    delete mblog.semantic_brand_params;
    delete mblog.reward_exhibition_type;
    delete mblog.reward_scheme;
    delete mblog.reward_info;
    if (mblog.alchemy_params && typeof mblog.alchemy_params === "object") {
      mblog.alchemy_params.ug_red_envelope = false;
    }
    if (mblog.extend_info) {
      delete mblog.extend_info.shopwindow_cards;
      delete mblog.extend_info.ad_semantic_brand;
      if (args.clean_ai) {
        delete mblog.extend_info.video_summary;
        delete mblog.extend_info.ai_vote_info;
      }
    }
    if (args.clean_ai) {
      delete mblog.bottom_bar_dyna;
      delete mblog.voice;
      delete mblog.ask_zhisou;
    }
    if (mblog.page_info) {
      delete mblog.page_info.video_limit;
    }
    if (mblog.video_info && typeof mblog.video_info === "object") {
      const vi = mblog.video_info;
      delete vi.forward_redpacket_info;
      delete vi.shopping;
      delete vi.float_info;
      delete vi.video_reward;
      if (args.clean_ai) delete vi.hot_search_words;
    }
  }

  function cleanDetailExtend(ext) {
    if (!ext || typeof ext !== "object") return;
    for (const f of [
      "bubble_guide_data", "button_extra_info", "display_info", "extend_info",
      "floating_button", "follow_data", "head_cards", "highlight",
      "interaction_extra_info", "page_alerts", "reward_info", "reward_scheme",
      "reward_exhibition_type", "top_cards", "trend", "loyal_fans_guide_info",
      "hot_page_head_card", "comment_guide_placeholder", "semantic_brand_params", "ad_tag_nature"
    ]) {
      delete ext[f];
    }
    if (args.clean_ai) {
      delete ext.voice;
      delete ext.ai_search_config;
      delete ext.bottom_bar_dyna;
      delete ext.ask_zhisou;
    }
    if (Array.isArray(ext.dynamic_share_items)) {
      ext.dynamic_share_items = ext.dynamic_share_items.filter((x) => x && x.text !== "超话");
    }
    ext.has_common_struct = false;
    ext.enable_comment_guide = false;
    ext.forbid_bullet_screens = 1;
    if (ext.alchemy_params && typeof ext.alchemy_params === "object") {
      ext.alchemy_params.ug_red_envelope = false;
    }
    if (Array.isArray(ext.custom_action_list)) {
      const actions = [];
      for (const item of ext.custom_action_list) {
        if (!item) continue;
        const allow = MENU_ALLOW[item.type];
        if (item.type === "mblog_menus_copy_url") {
          actions.unshift(item);
        } else if (allow === true || allow === undefined) {
          actions.push(item);
        }
      }
      ext.custom_action_list = actions;
    }
  }

  function cleanCommentItem(c) {
    if (!c || typeof c !== "object") return;
    delete c.comment_bubble;
    delete c.comment_bullet_screens_message;
    delete c.vip_button;
    delete c.comment_badge;
    if (args.clean_comment) {
      delete c.hot_icon;       // 首评 / 热评角标
      delete c.title_tag;
      delete c.comment_tag;
      delete c.suffix_icons;
      delete c.mark_type;
    }
    removeAvatarAndDecor(c);
    if (c.reply_comment) {
      cleanCommentItem(c.reply_comment);
    }
    if (Array.isArray(c.comments)) {
      c.comments = c.comments.filter((sub) => sub && !isCommentBotOrOfficialJunk(sub.user));
      for (const sub of c.comments) cleanCommentItem(sub);
    }
  }

  function cleanDiscoverHeaderInfo(loadedInfo) {
    if (!loadedInfo || typeof loadedInfo !== "object") return;
    loadedInfo.searchBarContent = [];
    delete loadedInfo.searchBarStyleInfo;
    if (loadedInfo.headerBack) delete loadedInfo.headerBack;
  }

  function cleanHotSearchGroups(groups) {
    if (!Array.isArray(groups)) return;
    for (let i = groups.length - 1; i >= 0; i--) {
      const g = groups[i];
      if (!g) {
        groups.splice(i, 1);
        continue;
      }
      const iid = String(g.itemid || "");
      if (
        g.promotion ||
        iid.includes("is_ad_pos") ||
        iid.includes("ads_word") ||
        iid.includes("t:51") ||
        iid.includes("c_type:51")
      ) {
        groups.splice(i, 1);
      }
    }
  }

  function filterDiscoverAdOnly(items) {
    if (!Array.isArray(items)) return [];
    const out = [];
    for (const item of items) {
      if (!item) continue;
      if (item.type === "picCard") continue;
      const cat = item.category;
      const dt = item.data || {};
      const ctype = dt.card_type;
      const iid = String(dt.itemid || "");
      if (cat === "feed") {
        if (!isAd(dt)) {
          cleanMblog(dt);
          out.push(item);
        }
      } else if (cat === "cell") {
        out.push(item);
      } else if (cat === "card") {
        if (ctype === 22 || ctype === 118 || ctype === 206) continue;
        if (iid === "finder_window" || iid === "ads_slide" || dt.is_ads === true || dt.title_extra_text === "广告") continue;
        if (args.clean_ai && ctype === 236) continue;
        if (ctype === 17) {
          cleanHotSearchGroups(dt.group);
          if (args.single_col_hot) dt.col = 1;
        } else if (ctype === 235 && Array.isArray(dt.channel_list)) {
          for (const ch of dt.channel_list) {
            if (ch) cleanHotSearchGroups(ch.group);
          }
        }
        out.push(item);
      } else if (cat === "group" && Array.isArray(item.items)) {
        item.items = filterDiscoverAdOnly(item.items);
        if (item.items.length > 0) out.push(item);
      } else {
        out.push(item);
      }
    }
    return out;
  }

  function filterVideoStreamItems(items) {
    if (!Array.isArray(items)) return [];
    return items.filter((item) => {
      if (!item) return false;
      const dt = item.data || item;
      if (isAd(dt)) return false;
      cleanMblog(dt);
      return true;
    });
  }

  function cleanCardlistAdOnly(target) {
    if (!Array.isArray(target.cards)) return;
    const newCards = [];
    for (const card of target.cards) {
      if (!card) continue;
      const iid = String(card.itemid || "");
      if (
        iid.includes("infeed_weibo_mall") ||
        iid.includes("ads_word") ||
        card.promotion ||
        (card.card_type === 42 && card.title_extra_text === "广告")
      ) {
        continue;
      }
      if (card.mblog) {
        if (isAd(card.mblog)) continue;
        cleanMblog(card.mblog);
      }
      if (Array.isArray(card.card_group)) {
        card.card_group = card.card_group.filter((g) => {
          if (!g) return false;
          const giid = String(g.itemid || "");
          const ext = (g.actionlog && typeof g.actionlog.ext === "string" && g.actionlog.ext) || "";
          if (g.card_type === 42 && g.title_extra_text === "广告") return false;
          if (g.promotion || giid.includes("ads_word") || giid.includes("t:51") || ext.includes("ads_word") || ext.includes("res_from:ads")) {
            return false;
          }
          if (g.mblog) {
            if (isAd(g.mblog)) return false;
            cleanMblog(g.mblog);
          }
          return true;
        });
        if (card.card_group.length === 0) continue;
      }
      newCards.push(card);
    }
    target.cards = newCards;
  }

  function safeDecode(str) {
    let cur = str;
    for (let i = 0; i < 2; i++) {
      try {
        const next = decodeURIComponent(cur);
        if (next === cur) break;
        cur = next;
      } catch (_) {
        break;
      }
    }
    return cur;
  }
})();
