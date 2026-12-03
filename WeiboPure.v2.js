/**
 * WeiboPure.v2.js — 微博 & 微博轻享版（国际版）二合一全功能去广告与极致精简脚本
 * 1. 单模块全包：100% 融合墨鱼 (ddgksf2013 V2.0.142)、可莉 (LoonKissSurge)、RuCu6、kokoryh、fmz200 双端全部去广告与皮肤/图标解锁能力
 * 2. 深度界面净化：彻底清除首页与视频页顶部加号旁红包/签到与创作中心图标、收拢发现页顶部多余「热点」频道栏、砍掉双端智搜/罗伯特AI与轻享版开屏竞价/VIP诱导/红包点赞图标
 * 3. 设备无关：不硬编码任何机型、UID 或设备标识，iPhone / iPad 自动通用，兼容 Surge JSC 高并发极速运行
 */
(() => {
  if (typeof $response === "undefined" || !$response || !$response.body) {
    return $done({});
  }

  const rawBody = $response.body;
  if (typeof rawBody !== "string" || rawBody.length < 2) {
    return $done({});
  }

  const url = ($request && $request.url) || "";

  // 解析模块参数 (#!arguments)
  const args = {
    default_follow: 1,
    hide_home_hot: 0,
    clean_discover: 1,
    single_col_hot: 1,
    clean_profile: 1,
    clean_message: 1,
    clean_ai: 1
  };
  if (typeof $argument === "string" && $argument.length > 0) {
    for (const pair of $argument.split("&")) {
      const eq = pair.indexOf("=");
      if (eq > 0) {
        const k = pair.slice(0, eq).trim();
        const v = pair.slice(eq + 1).trim();
        if (k in args && v !== "" && !v.startsWith("{{{")) {
          const n = Number(v);
          args[k] = Number.isNaN(n) ? v : n;
        }
      }
    }
  }

  // 详情页右上角「...」菜单白名单（复制链接置顶，剔除挂件/卡片背景/推广/赞赏/寄微博/投稿等杂项）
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
    mblog_menus_video_later: false
  };

  // 私信列表隐藏的营销/打扰通知夹名称与 UID 集合（保留：服务通知、系统通知、未关注人私信、微博管理员、微博小秘书及真实联系人）
  const DM_JUNK_NAMES = new Set([
    "活动通知",
    "钱包通知",
    "热搜简报",
    "微博智搜",
    "创作者小助手",
    "上新通知",
    "微博会员小秘书",
    "微博会员",
    "微博红包",
    "种草小星星",
    "闪聊",
    "绿洲",
    "微博任务",
    "微博钱包",
    "超话小秘书"
  ]);
  const DM_JUNK_UIDS = new Set([
    "4771252927990411", // 活动通知
    "4773092491265397", // 钱包通知
    "5032082252763255", // 热搜简报
    "7892270010",       // 微博智搜
    "4773091677573953", // 创作者小助手
    "4891891982403966", // 上新通知
    "5743923782",       // 微博会员小秘书
    "2715025067",       // 微博会员
    "5136362277",       // 微博红包
    "6571964646"        // 种草小星星
  ]);

  // 1. 单独处理 sdkad.php（可能带尾缀 "OK"）
  if (url.includes("/interface/sdk/sdkad.php")) {
    try {
      const first = rawBody.indexOf("{");
      const last = rawBody.lastIndexOf("}");
      if (first < 0 || last <= first) return $done({});
      const suffix = /OK\s*$/.test(rawBody) ? "OK" : "";
      const obj = JSON.parse(rawBody.slice(first, last + 1));
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) return $done({});
      obj.needlocation = false;
      obj.show_push_splash_ad = false;
      obj.background_delay_display_time = 31536000;
      obj.lastAdShow_delay_display_time = 31536000;
      obj.realtime_ad_video_stall_time = 0;
      obj.realtime_ad_timeout_duration = 0;
      if (Array.isArray(obj.ads)) obj.ads = [];
      if (obj.cached_ad && Array.isArray(obj.cached_ad.ads)) obj.cached_ad.ads = [];
      return $done({ body: JSON.stringify(obj) + suffix });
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
  if (!obj || typeof obj !== "object") {
    return $done({});
  }

  try {
    // 2. 双端开屏预下载接口 (bootpreload / wbpullad.lua / preload/get_ad)
    if (
      url.includes("/ad/preload") ||
      url.includes("/wbapplua/wbpullad.lua") ||
      url.includes("/preload/get_ad")
    ) {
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

    // 3. 微博轻享版（原微博国际版 weibointl.api.weibo.cn/portal.php）全接口净化
    if (url.includes("weibointl.api.weibo.") && url.includes("/portal.php")) {
      handleWeiboIntlPortal(url, obj);
      return $done({ body: JSON.stringify(obj) });
    }

    // 4. 会员应用图标与底栏主题皮肤解锁（同步上游 RuCu6 / 墨鱼 / zmqcherish 完整能力）
    if (url.includes("/aj/appicon/list")) {
      if (obj.data && Array.isArray(obj.data.list)) {
        for (const item of obj.data.list) {
          if (item && item.cardType) item.cardType = 2;
        }
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/!/client/light_skin")) {
      if (obj.data && typeof obj.data === "object") {
        obj.data.canUse = 1;
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/littleskin/preview")) {
      if (obj.data && obj.data.skin_info && typeof obj.data.skin_info === "object") {
        obj.data.skin_info.status = 1;
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 5. 双端登录返回配置 (/2/account/login) — 同步默认关注流防跳回推荐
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

    // 6. 主版全局活跃配置 /2/push/active 与 /2/client/interrupt
    // 关键修复：即使客户端带 push_version 返回增量空包 {}，也无条件覆写过期空 feed_redpacket，彻底清除本地缓存的首页右上角加号旁红包签到图标！
    if (url.includes("/2/push/active")) {
      const dropKeys = [
        "compose_add_guide",
        "floating_windows_force_show",
        "interceptad",
        "interceptad_cardlist",
        "loginconfig",
        "profile_lotties",
        "ug_red_paper",
        "weibo_pic_banner",
        "pic_viewer_banner",
        "surprise_config",
        "appointment_info",
        "vchannel_benefits",
        "free_traffic_config",
        "evaluation_composer_data",
        "recom_interest_content"
      ];
      for (const k of dropKeys) delete obj[k];

      // 无条件写入远期失效且无图标的 feed_redpacket，直接覆盖客户端持久化的 hongbao.png 缓存
      obj.feed_redpacket = {
        type: "0",
        icon: "",
        icon_reverse: "",
        pre_icon: "",
        pre_icon_reverse: "",
        finish_icon: "",
        scheme: "",
        pre_scheme: "",
        guide: "",
        ext: "",
        interval: "31536000",
        starttime: "2208960000",
        endtime: "2209046399"
      };
      obj.home_leftbar_icon = "";
      obj.navigate_extend = { navigate_type: 0, navigate_scheme: "" };
      obj.disable_floating_window = "1";
      obj.floating_window_for_live_streaming = false;
      obj.floating_window_show_interval = 31536000;
      obj.floating_windows = [];
      obj.feed_bubbles = { is_show: "0", show_times: [] };
      obj.video_edit_button_list = [];
      obj.remind_list = [];
      obj.check_clipboard_switch = 0;
      obj.open_check_passcode = "0";
      obj.passcode_rules = [];
      obj.forbid_open_spotlight = 1;
      if (args.default_follow) {
        obj.feedlist_change_group = [];
      }
      if (args.clean_ai) {
        obj.ai_preload_config = {};
      }
      if (obj.video_config && typeof obj.video_config === "object") {
        obj.video_config.red_packet = { enable: "0" };
      }
      patchTabbarDefaultFollow(obj);
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/client/interrupt")) {
      patchTabbarDefaultFollow(obj);
      return $done({ body: JSON.stringify(obj) });
    }

    // 7. 灰度与 AB 实验开关 (/2/client/abserver_list, /2/client/get_grayfeature) — 从实验源头关掉顶栏签到红包、视频红包与动画气泡
    if (url.includes("/2/client/abserver_list") || url.includes("/2/client/get_grayfeature")) {
      const dict = obj.value || obj.ab_data;
      if (dict && typeof dict === "object") {
        const forceFalseExact = [
          "p_checkin_enable",
          "p_checkin_feed_enable",
          "p_checkin_roller",
          "p_checkin_ui_v3_enable",
          "p_checkin_new_ui_enable",
          "p_sg_checkin_dialog_scheme_ios",
          "p_sg_one_checkin_c92_a_enable",
          "p_sg_one_checkin_c92_ios_enable",
          "p_sg_one_checkin_widget_d34_ios_enable",
          "p_sg_lucky_bag_alert_op_enable_ios_f93",
          "p_hot_channel_bubble_enable_d94",
          "p_discover_tab_lottie_a_enable"
        ];
        for (const fk of forceFalseExact) {
          if (fk in dict) {
            dict[fk] = typeof dict[fk] === "string" ? "false" : false;
          }
        }
        for (const k of Object.keys(dict)) {
          const kl = k.toLowerCase();
          if (
            (kl.includes("redpacket") || kl.includes("red_packet")) &&
            !kl.includes("disable") &&
            !kl.includes("fix")
          ) {
            const cur = dict[k];
            if (cur === true || cur === "true" || cur === "True") {
              dict[k] = typeof cur === "string" ? "false" : false;
            }
          }
        }
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 8. 签到气泡、右上角加号菜单、视频假红点、全局未读红点净化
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
          if (String(el.scheme || "").includes("content=#")) return false; // 过滤春晚等节日话题夹带项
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
      obj.tag_image_english = "";
      obj.tag_image_english_dark = "";
      obj.tag_image_normal = "";
      obj.tag_image_normal_dark = "";
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/remind/unread_count")) {
      obj.video = {};
      obj.hot = {};
      obj.featured_channel = 0;
      obj.new_timeline_recommend = 0;
      obj.profile_visitor = 0;
      if (obj.ext && typeof obj.ext === "object") {
        for (const k of Object.keys(obj.ext)) {
          if (k !== "follower" && k !== "likeuser") obj.ext[k] = 0;
        }
      }
      if (obj.ext_new && typeof obj.ext_new === "object") {
        for (const k of Object.keys(obj.ext_new)) {
          if (k !== "follower" && k !== "likeuser" && obj.ext_new[k] && typeof obj.ext_new[k] === "object") {
            obj.ext_new[k].count = 0;
            if ("text" in obj.ext_new[k]) obj.ext_new[k].text = "";
          }
        }
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 9. 双端首页顶部分组栏 (/2/groups/allgroups/v2 与轻享版 /2/groups/allgroups)
    if (url.includes("/2/groups/allgroups/v")) {
      const isIntl = url.includes("c=weicoabroad");
      if (args.default_follow) {
        obj.defaultPageId = "homeFeed";
        obj.feed_default = 0;
      }
      if (Array.isArray(obj.pageDatas)) {
        const allowDefaultGroups = new Set([
          "全部关注",
          "最新微博",
          "特别关注",
          "好友圈",
          "互相关注",
          "原创",
          "视频"
        ]);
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
          const allowDefaultGroups = new Set([
            "全部关注",
            "最新微博",
            "特别关注",
            "好友圈",
            "互相关注",
            "原创",
            "视频"
          ]);
          for (const grp of obj.groups) {
            if (grp && grp.title === "默认分组" && Array.isArray(grp.group)) {
              grp.group = grp.group.filter((g) => allowDefaultGroups.has(g && g.title));
            }
          }
        }
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 10. 长文批量展开接口 /2/statuses/longtext_show_batch
    if (url.includes("/2/statuses/longtext_show_batch")) {
      if (obj.longtexts && Array.isArray(obj.longtexts.data)) {
        for (const st of obj.longtexts.data) cleanMblog(st);
      }
      if (Array.isArray(obj.statuses)) {
        for (const st of obj.statuses) cleanMblog(st);
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 11. 微博正文详情页 (/2/statuses/container_detail, /2/statuses/extend, /2/statuses/show)
    if (url.includes("/2/statuses/container_detail") && !url.includes("container_detail_")) {
      if (obj.pageHeader && obj.pageHeader.data && Array.isArray(obj.pageHeader.data.items)) {
        obj.pageHeader.data.items = obj.pageHeader.data.items.filter(
          (item) =>
            item &&
            ((item.category === "detail" && item.type === "status") ||
              (item.category === "cell" && item.type === "span"))
        );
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

    // 12. 详情页评论区与转发流 (container_detail_comment / mix / forward / build_comments / mix_comments / repost_timeline)
    if (url.includes("/2/statuses/container_detail_comment") || url.includes("/2/statuses/container_detail_mix")) {
      delete obj.tip_msg;
      if (obj.pageHeader && obj.pageHeader.data && Array.isArray(obj.pageHeader.data.items)) {
        obj.pageHeader.data.items = obj.pageHeader.data.items.filter((item) => item && item.category === "detail");
      }
      if (Array.isArray(obj.items)) {
        const adTypes = new Set(["广告", "廣告", "相关内容", "推荐", "热推", "推薦", "荐读", "相关评论"]);
        obj.items = obj.items.filter((item) => {
          if (!item) return false;
          if (item.type === "trend" || item.commentAdType) return false;
          if (item.type === "comment_header_tip") return false;
          if (item.category === "card" || item.category === "wboxcard" || item.category === "group") {
            return false;
          }
          const d = item.data;
          if (d) {
            if (isAd(d) || adTypes.has(d.adType || "") || [6, 236].includes(d.card_type)) {
              return false;
            }
            if (d.user && /^(?:超话社区|微博视频|微博智搜|罗伯特)$/.test(d.user.name || "")) {
              return false;
            }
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
          if ([6, 15, 41].includes(item.type)) return false;
          const d = item.data;
          if (!d || isAd(d)) return false;
          if (d.user && /(?:超话社区|微博视频|微博智搜|微博开新年|微博热搜|罗伯特)/.test(d.user.name || "")) {
            return false;
          }
          cleanCommentItem(d);
          return true;
        });
      }
      if (Array.isArray(obj.root_comments)) {
        obj.root_comments = obj.root_comments.filter((item) => {
          if (!item || isAd(item)) return false;
          if (item.user && /(?:超话社区|微博视频|微博智搜|罗伯特)/.test(item.user.name || "")) return false;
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

    // 13. 超话页面 (container_timeline_topicpage, unread_topic_timeline, container_timeline_topic, discovery_home_bottom_channels)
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
            if (["guess_like_title", "cats_top_title", "chaohua_home_readpost_samecity_title"].includes(firstId)) {
              return false;
            }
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
        const out = [];
        for (const item of obj.items) {
          if (!item || isAd(item.data)) continue;
          const cat = item.category;
          const dt = item.data || {};
          if (cat === "feed") {
            cleanMblog(dt);
            if (dt.title && typeof dt.title.text === "string" && dt.title.text.includes("新人导师")) {
              delete dt.title;
            }
            out.push(item);
          } else if (cat === "cell") {
            out.push(item);
          } else if (cat === "card") {
            const ctype = dt.card_type;
            const iid = String(dt.itemid || item.itemId || "");
            if (ctype === 31 || iid.includes("search_input")) {
              if (Array.isArray(dt.hotwords)) dt.hotwords = [{ word: "搜索超话", tip: "" }];
              out.push(item);
            } else if (ctype === 179 || ctype === 202 || iid.includes("mine_topics")) {
              out.push(item);
            }
          } else if (cat === "group") {
            if (item.style) delete item.style.topHover;
            const hdrTitle = item.header && item.header.title && item.header.title.content;
            if (hdrTitle && hdrTitle.includes("空降")) continue;
            if (item.header && item.header.arrayText && Array.isArray(item.header.arrayText.contents)) continue;
            if (Array.isArray(item.items)) {
              item.items = item.items.filter((sub) => {
                const sd = (sub && sub.data) || {};
                const sid = String(sd.itemid || "");
                const aid = String((sub && sub.itemExt && sub.itemExt.anchorId) || "");
                if (
                  sid.includes("guesslike") ||
                  sid.includes("may_interest") ||
                  sid.includes("top_title") ||
                  sid.includes("banner") ||
                  [4, 22, 197, 215, 236, 1012, 1022].includes(sd.card_type) ||
                  ["multi_feed_entrance", "bottom_mix_activity", "cats_top_content", "chaohua_discovery_banner_1"].includes(aid)
                ) {
                  return false;
                }
                if (sd.hotwords) sd.hotwords = [{ word: "搜索超话", tip: "" }];
                cleanMblog(sd);
                return true;
              });
              const hasRealContent = item.items.some(
                (s) => s.category === "feed" || [31, 179, 202].includes(s.data && s.data.card_type)
              );
              if (hasRealContent) out.push(item);
            }
          }
        }
        obj.items = out;
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/!/huati/discovery_home_bottom_channels")) {
      delete obj.button_configs;
      if (obj.channelInfo && Array.isArray(obj.channelInfo.channel_list)) {
        obj.channelInfo.channel_list = obj.channelInfo.channel_list.filter((t) => t && t.title !== "广场");
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 14. 双端首页推荐流、关注流与未登录流
    if (
      url.includes("/2/statuses/container_timeline_hot") ||
      url.includes("/2/statuses/unread_hot_timeline") ||
      url.includes("statuses_unread_hot_timeline")
    ) {
      for (const k of ["ad", "advertises", "trends", "headers", "common_struct", "ad_version_2_weibo"]) {
        delete obj[k];
      }
      if (obj.loadedInfo) delete obj.loadedInfo.headers;
      if (Array.isArray(obj.items)) {
        obj.items = obj.items.filter((item) => {
          if (!item || item.category !== "feed") return false;
          const src = item.data || item.status;
          if (!src || isAd(src)) return false;
          const tText = src.title && src.title.text;
          if (typeof tText === "string" && /(?:的人也关注|你可能感兴趣|精选|热推)/.test(tText)) return false;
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
      for (const k of ["ad", "advertises", "trends", "headers", "common_struct", "ad_version_2_weibo"]) {
        delete obj[k];
      }
      if (obj.loadedInfo) delete obj.loadedInfo.headers;
      if (Array.isArray(obj.items)) {
        const out = [];
        for (const item of obj.items) {
          if (!item) continue;
          if (checkJunkTopic(item)) continue;
          if (item.category === "feed") {
            const src = item.data || item.status;
            if (!src || isAd(src)) continue;
            if (src.title && Array.isArray(src.title.structs) && src.title.structs.length > 0) continue;
            if (src.title && typeof src.title.text === "string" && /(?:精选|为你推荐|热门)/.test(src.title.text)) continue;
            if (
              Array.isArray(src.screen_name_suffix_new) &&
              src.screen_name_suffix_new[3] &&
              src.screen_name_suffix_new[3].content === "快转了"
            ) {
              continue;
            }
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
          if (!s || isAd(s)) return false;
          if (s.category === "group") return false;
          cleanMblog(s);
          return true;
        });
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 15. 主版发现页、收拢「热点」频道栏与热搜净化 (/2/search/finder, container_discover, search/container_timeline, searchall, hot_word)
    if (url.includes("/2/search/hot_word")) {
      if (args.clean_discover >= 1) {
        obj.data = [];
      } else if (Array.isArray(obj.data)) {
        obj.data = obj.data.filter((w) => !w.ad && !w.promotion);
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/search/finder")) {
      if (obj.header) {
        delete obj.header.insert_data;
        if (obj.header.data) {
          cleanDiscoverHeaderInfo(obj.header.data.loadedInfo);
          if (Array.isArray(obj.header.data.items)) {
            obj.header.data.items = cleanDiscoverItems(obj.header.data.items);
          }
        }
      }
      if (obj.channelInfo) {
        if (args.clean_discover >= 1) {
          delete obj.channelInfo.moreChannels;
          delete obj.channelInfo.channelConfig;
        }
        if (Array.isArray(obj.channelInfo.channels)) {
          if (args.clean_discover >= 1) {
            obj.channelInfo.channels = obj.channelInfo.channels.filter(
              (ch) => ch && (ch.id === 1001 || ch.key === "discover_channel")
            );
          } else {
            const keepKeys = new Set(["discover_channel", "band_channel", "trends_channel"]);
            obj.channelInfo.channels = obj.channelInfo.channels.filter((ch) => ch && keepKeys.has(ch.key));
          }
          for (const ch of obj.channelInfo.channels) {
            if (args.clean_discover >= 1) {
              // 把单独支出来的「热点」频道头与右侧更多按钮直接收拢折叠，热搜榜直接紧贴搜索框下方展示
              delete ch.titleInfoAbsorb;
              delete ch.titleInfo;
              delete ch.title;
              delete ch.name;
            } else if (ch.titleInfo && ch.titleInfo.style) {
              delete ch.titleInfo.style.iconUrl;
            }
            if (ch.payload) {
              cleanDiscoverHeaderInfo(ch.payload.loadedInfo);
              if (args.clean_discover >= 1) {
                ch.payload.items = (ch.payload.items || []).filter((it) => {
                  const ct = it && it.data && it.data.card_type;
                  return ct === 17 || ct === 235;
                });
                ch.payload.items = cleanDiscoverItems(ch.payload.items);
              } else if (Array.isArray(ch.payload.items)) {
                ch.payload.items = cleanDiscoverItems(ch.payload.items);
              }
            }
          }
        }
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/search/container_discover") || url.includes("/2/search/container_timeline")) {
      cleanDiscoverHeaderInfo(obj.loadedInfo);
      if (obj.header && obj.header.data && Array.isArray(obj.header.data.items)) {
        obj.header.data.items = cleanDiscoverItems(obj.header.data.items);
      }
      if (Array.isArray(obj.items)) {
        if (url.includes("container_timeline") && args.clean_discover >= 1) {
          obj.items = [];
        } else {
          obj.items = cleanDiscoverItems(obj.items);
        }
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/!/was/list/creatorreportpage")) {
      delete obj.banner;
      if (Array.isArray(obj.board_list)) {
        for (const board of obj.board_list) {
          if (board && Array.isArray(board.list)) {
            board.list = board.list.filter(
              (r) => r && !r.promotion && !r.is_ad && !String(r.itemid || "").includes("is_ad_pos")
            );
          }
        }
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/searchall")) {
      if (obj.hotwords) obj.hotwords = [];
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
        if (Array.isArray(obj.footer.data.menus)) {
          obj.footer.data.menus = obj.footer.data.menus.filter(
            (m) => m && !/\d+_ai\./.test(m.pic || "") && m.button_style !== "search_expand"
          );
        }
      }
      if (Array.isArray(obj.cards)) {
        cleanLegacyCards(obj);
      }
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
              if ([3, 17, 22, 30, 89, 101, 118, 171, 206, 291].includes(sd.card_type)) return false;
              if (sd.card_type === 42 && (sd.is_ads || sd.title_extra_text === "广告" || ["4009", "582"].includes(cate))) {
                return false;
              }
              if (["4009", "4013", "582", "638", "640"].includes(cate)) return false;
              if (args.clean_ai && (cate === "647" || iid.includes("ai_summary") || [25, 236].includes(sd.card_type))) {
                return false;
              }
              if (sub.category === "feed") cleanMblog(sd);
              return true;
            });
            const hasUseful = item.items.some((s) => s.category === "feed" || (s.data && s.data.card_type !== 6));
            if (hasUseful) out.push(item);
          } else if (item.category === "card") {
            const sd = item.data || {};
            if (![3, 17, 22, 25, 30, 89, 118, 171, 206, 236, 291].includes(sd.card_type)) {
              out.push(item);
            }
          }
        }
        obj.items = out;
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 16. 通用卡片与流接口 (/2/flowlist, /2/flowpage, /2/0flowpage, /2/cardlist, /2/page, /2/container/asyn, /2/container/get_item)
    if (url.includes("/2/flowlist")) {
      const decodedUrl = safeDecode(url);
      if (decodedUrl.includes("VIP页") || decodedUrl.includes("heroProduct")) {
        obj.items = [];
        return $done({ body: JSON.stringify(obj) });
      }
      if (obj.channelInfo && Array.isArray(obj.channelInfo.channels)) {
        obj.channelInfo.channels = obj.channelInfo.channels.filter(
          (t) => t && !/_selfrecomm|_chaohua/.test(t.flowId || "")
        );
      }
      if (Array.isArray(obj.items)) {
        obj.items = obj.items.filter((item) => {
          if (!item || isAd(item.data)) return false;
          const dt = item.data || {};
          if ([22, 118, 283, 284, 286].includes(dt.card_type)) return false;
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
      obj.pageHeader = {};
      delete obj.channelInfo;
      if (Array.isArray(obj.items)) {
        obj.items = obj.items.filter((item) => item && (!item.data || item.data.itemid !== "hot-search-push-notice"));
        for (const item of obj.items) {
          if (Array.isArray(item.items)) {
            item.items = item.items.filter((sub) => {
              const sd = (sub && sub.data) || {};
              const iid = String(sd.itemid || "");
              return (
                !sd.promotion &&
                !iid.includes("c_type:51") &&
                !iid.includes("is_ad_pos") &&
                !iid.includes("region_data") &&
                !/_img_search_stick/.test(sd.pic || "")
              );
            });
          }
        }
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/cardlist") || url.includes("/2/page")) {
      delete obj.top;
      if (obj.hotwords) obj.hotwords = [];
      cleanLegacyCards(obj);
      if (Array.isArray(obj.items)) {
        obj.items = cleanDiscoverItems(obj.items);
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
          if (/infeed_may_interest_in/.test(item.itemId || "")) return false;
          if (isAd(item.data)) return false;
          if (item.data) cleanMblog(item.data);
          if (Array.isArray(item.items)) {
            for (const sub of item.items) {
              if (sub && sub.data) cleanMblog(sub.data);
            }
          }
          return true;
        });
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 17. 视频顶栏红包与短视频流 (/2/video/home_channels, flow_stream, flow_stream_cache, tiny_stream_*, video_mixtimeline)
    if (url.includes("/2/video/home_channels")) {
      // 彻底移除视频页顶部右上角红包浮标 (redPacketInfo -> mall.e.weibo.com/h5/redenvelope/redlist)
      if (obj.loadedInfo) {
        delete obj.loadedInfo.redPacketInfo;
      }
      // 移除视频顶栏右上角创作中心按钮 (mold 10)，仅保留搜索按钮 (mold 7)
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
        // 移除视频顶栏「播客」小程序与「短剧」推广频道，仅保留纯净「推荐」视频流
        obj.channelInfo.channels = obj.channelInfo.channels.filter(
          (c) => c && !String(c.apiPath || "").includes("podcast") && c.title !== "短剧"
        );
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/video/flow_stream_cache")) {
      if (Array.isArray(obj.lists)) {
        for (const list of obj.lists) {
          if (list && Array.isArray(list.items)) {
            list.items = filterVideoStreamItems(list.items);
          }
        }
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (
      url.includes("/2/video/flow_stream") ||
      url.includes("/2/video/full_screen_stream") ||
      url.includes("/2/video/tiny_stream_mid_detail") ||
      url.includes("/2/video/community_tab")
    ) {
      if (Array.isArray(obj.items)) {
        obj.items = filterVideoStreamItems(obj.items);
      }
      if (Array.isArray(obj.statuses)) {
        obj.statuses = filterVideoStreamItems(obj.statuses);
      }
      if (Array.isArray(obj.cards)) cleanLegacyCards(obj);
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/video/tiny_stream_video_list") || url.includes("/2/statuses/video_mixtimeline")) {
      if (Array.isArray(obj.statuses)) {
        obj.statuses = obj.statuses.filter((m) => !isAd(m));
        for (const m of obj.statuses) cleanMblog(m);
      }
      if (Array.isArray(obj.tab_list)) obj.tab_list = [];
      return $done({ body: JSON.stringify(obj) });
    }

    // 18. 主版「我」页面与个人主页 (/2/profile/me, userinfo, container_timeline, statuses/tab, dealatt, friendships/*)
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
              if (args.clean_profile) {
                delete item.header.social_status;
              }
            }
            if (Array.isArray(item.items)) {
              for (const d of item.items) {
                if (
                  d &&
                  d.itemId === "mainnums_friends" &&
                  d.click &&
                  Array.isArray(d.click.modules) &&
                  d.click.modules[0] &&
                  typeof d.click.modules[0].scheme === "string"
                ) {
                  d.click.modules[0].scheme = d.click.modules[0].scheme.replace(
                    "231093_-_selfrecomm",
                    "231093_-_selffollowed"
                  );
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
                if (sub && sub.click && Array.isArray(sub.click.modules)) {
                  sub.click.modules = sub.click.modules.filter((m) => m && m.type !== "dot");
                }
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
          if (dt.left_hint && dt.left_hint[0] && dt.left_hint[0].content === "全部微博(0)" && dt.card_type === 216) {
            break;
          }
          if (/内容/.test(dt.name || "") && dt.card_type === 58) {
            break;
          }
          if (item.category === "card") {
            if ([58, 216].includes(dt.card_type) && /没有公开博文/.test(dt.name || "")) continue;
            out.push(item);
          } else if (item.category === "group") {
            if (item.header && item.header.data) delete item.header.data.icon;
            if ((item.itemId || "").includes("INTEREST_PEOPLE") || item.profile_type_id === "weibo_cardpics") continue;
            if (
              Array.isArray(item.items) &&
              item.items[0] &&
              item.items[0].data &&
              item.items[0].data.desc === "可能感兴趣的人"
            ) {
              continue;
            }
            if (Array.isArray(item.items)) {
              item.items = item.items.filter((sub) => {
                if (!sub) return false;
                if (sub.category === "feed") {
                  if (isAd(sub.data)) return false;
                  cleanMblog(sub.data);
                  return true;
                }
                if (sub.category === "card") {
                  const sd = sub.data || {};
                  if ([10, 48, 176].includes(sd.card_type)) return false;
                  delete sd.rightImage;
                  delete sd.backgroundImage;
                }
                return true;
              });
            }
            out.push(item);
          } else if (item.category === "feed") {
            if (isAd(dt)) continue;
            if ((dt.source || "").includes("生日动态")) continue;
            if (dt.title && dt.title.text !== "热门" && Array.isArray(dt.title.structs) && dt.title.structs.length > 0) {
              continue;
            }
            cleanMblog(dt);
            out.push(item);
          }
        }
        obj.items = out;
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/profile/statuses/tab")) {
      cleanLegacyCards(obj);
      if (obj.cardlistInfo && obj.cardlistInfo.page_type === "08") {
        delete obj.cardlistInfo;
      }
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

    // 19. 消息页私信列表与消息动态流 (/2/direct_messages/user_list, /2/messageflow/notice)
    if (url.includes("/2/direct_messages/user_list")) {
      if (Array.isArray(obj.user_list)) {
        obj.user_list = obj.user_list.filter((entry) => {
          const usr = entry && entry.user;
          if (!usr) return true;
          const name = String(usr.name || usr.screen_name || "");
          const uid = String(usr.idstr || usr.id || "");
          if (args.clean_message) {
            if (DM_JUNK_NAMES.has(name) || DM_JUNK_UIDS.has(uid)) return false;
          } else {
            if (name === "活动通知" || name === "闪聊") return false;
          }
          return true;
        });
      }
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/messageflow/notice")) {
      obj.show_refresh_guide = 0;
      if (obj.notice_settings && Array.isArray(obj.notice_settings.remind_materiels)) {
        obj.notice_settings.remind_materiels = [];
      }
      if (Array.isArray(obj.messages)) {
        obj.messages = obj.messages.filter((msg) => {
          if (!msg) return false;
          if (msg.msg_card && msg.msg_card.ad_tag) return false;
          if (msg.isrecommend) return false;
          if (args.clean_message) {
            if (msg.wild_type && msg.isInsert && [25, 26, 42, 43, 51, 55].includes(msg.type)) {
              return false;
            }
          }
          return true;
        });
      }
      return $done({ body: JSON.stringify(obj) });
    }
  } catch (_) {
    return $done({});
  }

  return $done({ body: JSON.stringify(obj) });

  // ================= 微博轻享版（国际版）portal.php 处理器 =================

  function handleWeiboIntlPortal(reqUrl, root) {
    if (!root || typeof root !== "object") return;
    const d = root.data;

    // (A) 轻享版启动全局开关 (a=open_app) — 覆盖墨鱼 removeAdBanner + 7.2.7+ 全量广告/HTTPDNS/会员诱导/智搜清理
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
      d.vip_lead = 0;
      d.intl_vip_lead = 0;
      d.show_intl_vip = 0;
      d.show_vipicon = 0;
      d.vip_title_blog = "";
      d.vip_title_ad = "";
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

    // (B) 轻享版开屏与广点通视频广告配置 (a=get_coopen_ads) — 融合 kokoryh + 墨鱼
    if (reqUrl.includes("a=get_coopen_ads")) {
      root.data = {
        ad_list: [],
        pic_ad: [],
        gdt_video_ad_ios: [],
        gdt_video_ad_android: {},
        display_ad: 0,
        close_cyt: 1,
        ad_ios_id: null,
        app_ad_ios_id: null,
        reserve_ad_ios_id: "",
        reserve_app_ad_ios_id: "",
        ad_duration: 604800,
        ad_cd_interval: 604800
      };
      return;
    }

    // (C) 轻享版「探索 -> 趋势」页 (a=trends) — 融合可莉 + 墨鱼 + kokoryh
    if (reqUrl.includes("a=trends") && d && typeof d === "object" && !Array.isArray(d)) {
      delete d.banner;
      delete d.user_footprint;
      delete d.profile_accessrecord;
      delete d.native_content;
      if (Array.isArray(d.discover)) {
        d.discover = d.discover.filter((x) => x && x.schema !== "尊享会员");
      }
      if (d.search_topic && Array.isArray(d.search_topic.cards)) {
        d.search_topic.cards = filterIntlHotCards(d.search_topic.cards);
      }
      if (args.clean_discover >= 2) {
        delete d.search_topic;
        delete d.topics;
        d.order = [];
      } else if (args.clean_discover >= 1) {
        delete d.topics;
        d.order = ["search_topic"];
      }
      return;
    }

    // (D) 轻享版热搜榜详情 (a=search_topic) — 兼容 7.2.7+ 新版顶层数组结构与旧版对象结构
    if (reqUrl.includes("a=search_topic")) {
      if (Array.isArray(d)) {
        root.data = filterIntlHotCards(d);
      } else if (d && typeof d === "object") {
        delete d.trending_topic;
        if (d.search_topic && Array.isArray(d.search_topic.cards)) {
          d.search_topic.cards = filterIntlHotCards(d.search_topic.cards);
        }
      }
      if (root.ext && root.ext.search_hot) {
        root.ext.search_hot.desc = "";
      }
      return;
    }

    // (E) 轻享版「我的」个人中心 (a=user_center) — 移除会员中心、会员专属设置、主页访客、设置首页背景图
    if (reqUrl.includes("a=user_center") && d && Array.isArray(d.cards)) {
      const dropTypes = args.clean_profile
        ? new Set(["personal_vip", "ic_profile_wallpaper", "personal_accessrecord", "personal_wallpaper"])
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

    // (F) 轻享版用户屏蔽上限放宽 (a=get_user_preference)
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

  function filterIntlHotCards(cards) {
    if (!Array.isArray(cards)) return [];
    return cards.filter((c) => {
      if (!c) return false;
      if (c.type === "searchtop" || c.type === "ad" || c.is_ad || c.promotion) return false;
      const pic = String(c.pic || c.icon || "");
      if (pic.includes("_ad") || pic.includes("ic_top.png")) return false;
      return true;
    });
  }

  // ================= 公共工具函数 =================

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
    // 防误删：微博会给关注博主的高赞自然帖打 WeiboADNatural 对照标记 (ad_state=1)，绝不可误删
    if (
      data.ad_state === 1 &&
      !String(data.mark || "").includes("WeiboADNatural") &&
      !(data.user && data.user.following === true)
    ) {
      return true;
    }
    const mtype = data.mblogtypename || "";
    if (typeof mtype === "string" && /(?:广告|廣告|热推|熱推|推广)/.test(mtype)) {
      return true;
    }
    if (data.promotion && typeof data.promotion.type === "string" && data.promotion.type.includes("ad")) {
      return true;
    }
    if (data.promotion && data.promotion.adtype) return true;
    if (data.page_info && data.page_info.actionlog && data.page_info.actionlog.source === "ad") {
      return true;
    }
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

  function checkJunkTopic(item) {
    if (!item || item.category !== "group") return false;
    if (["super_topic_recommend_card", "recommend_video_card"].includes(item.trend_name || "")) return true;
    if (Array.isArray(item.items) && !JSON.stringify(item.items).includes("profile_top")) {
      const firstDesc = item.items[0] && item.items[0].data && item.items[0].data.desc;
      if (firstDesc === "可能感兴趣的人") return true;
    }
    return false;
  }

  function removeAvatarAndDecor(data) {
    if (!data || typeof data !== "object") return;
    delete data.block_card_bg;
    delete data.buttons;
    delete data.cardid;
    delete data.icons;
    delete data.icons_material;       // 移除轻享版/主版将点赞按钮替换成红包图标 (redbag_v2.png)
    delete data.like_video_animation; // 移除点赞后弹出的会员全屏爱心视频动画
    delete data.mblog_buttons;
    delete data.pic_bg_new;
    delete data.pic_bg_type;
    delete data.pic_bg_scheme;        // 移除点击博文空白处误触跳转稀缺卡片装扮商城
    delete data.pic_bg_biz;
    delete data.action_button_icon_dic;
    if (data.user && typeof data.user === "object") {
      delete data.user.avatargj_id;
      delete data.user.avatar_extend_info;
      delete data.user.cardid;
      delete data.user.icons;
      delete data.user.mbtype;
      if (data.user.unfollowing_recom_switch === 1) {
        data.user.unfollowing_recom_switch = 0;
      }
    }
  }

  function cleanVideoStruct(mblog) {
    if (!mblog || !mblog.video_info || typeof mblog.video_info !== "object") return;
    const vi = mblog.video_info;
    for (const k of [
      "forward_redpacket_info",
      "shopping",
      "float_info",
      "tags",
      "video_reward",
      "menu_card_ticket",
      "async_info"
    ]) {
      delete vi[k];
    }
    if (args.clean_ai) {
      delete vi.hot_search_words;
    }
    if (Array.isArray(vi.menus)) {
      vi.menus = vi.menus.filter((m) => m && m.name !== "为ta助威");
    }
  }

  function cleanMblog(mblog) {
    if (!mblog || typeof mblog !== "object") return;
    removeAvatarAndDecor(mblog);
    if (mblog.retweeted_status) {
      cleanMblog(mblog.retweeted_status);
    }
    if (mblog.ad_state) delete mblog.ad_state;
    if (mblog.readtimetype === "adMblog") mblog.readtimetype = "mblog";
    delete mblog.mark;
    delete mblog.common_struct;
    delete mblog.semantic_brand_params;
    delete mblog.comment_summary;
    delete mblog.title_source;
    delete mblog.source_tag_struct;
    delete mblog.reward_exhibition_type;
    delete mblog.reward_scheme;
    if (mblog.alchemy_params && typeof mblog.alchemy_params === "object") {
      mblog.alchemy_params.ug_red_envelope = false;
    }
    if (mblog.extend_info) {
      delete mblog.extend_info.shopwindow_cards;
      delete mblog.extend_info.ad_semantic_brand;
    }
    if (Array.isArray(mblog.tag_struct)) {
      mblog.tag_struct = mblog.tag_struct.filter((t) => t && t.tag_type === 1);
    }
    if (args.clean_ai) {
      delete mblog.bottom_bar_dyna;
      delete mblog.voice;
      delete mblog.ask_zhisou;
    }
    if (mblog.enable_comment_guide) mblog.enable_comment_guide = false;
    delete mblog.comment_guide_placeholder;
    if (mblog.page_info) {
      // 保留墨鱼功能：解除视频 20s 预览限制
      delete mblog.page_info.video_limit;
      if (mblog.page_info.media_info) {
        delete mblog.page_info.media_info.vote_info;
      }
      if (Array.isArray(mblog.page_info.cards)) {
        for (const c of mblog.page_info.cards) {
          if (c && c.media_info) delete c.media_info.vote_info;
        }
      }
    }
    cleanVideoStruct(mblog);
  }

  function cleanDetailExtend(ext) {
    if (!ext || typeof ext !== "object") return;
    const dropFields = [
      "bubble_guide_data",
      "button_extra_info",
      "display_info",
      "extend_info",
      "floating_button",
      "follow_data",
      "head_cards",
      "highlight",
      "interaction_extra_info",
      "page_alerts",
      "reward_info",
      "reward_scheme",
      "reward_exhibition_type",
      "source_tag_struct",
      "title_source",
      "top_cards",
      "trend",
      "loyal_fans_guide_info",
      "hot_page_head_card",
      "dynamic_share_items",
      "comment_data",
      "comment_guide_placeholder",
      "semantic_brand_params",
      "ad_tag_nature"
    ];
    for (const f of dropFields) delete ext[f];
    if (args.clean_ai) {
      delete ext.voice;
      delete ext.ai_search_config;
      delete ext.bottom_bar_dyna;
      delete ext.ask_zhisou;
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
        const t = item.type;
        const allow = MENU_ALLOW[t];
        if (t === "mblog_menus_copy_url") {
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
    delete c.hot_icon;
    delete c.vip_button;
    delete c.comment_badge;
    removeAvatarAndDecor(c);
    if (c.reply_comment) {
      delete c.reply_comment.comment_badge;
      delete c.reply_comment.comment_bubble;
      removeAvatarAndDecor(c.reply_comment);
    }
    if (Array.isArray(c.comments)) {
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
      const pic = String(g.pic || "");
      if (
        g.promotion ||
        iid.includes("is_ad_pos") ||
        iid.includes("ads_word") ||
        iid.includes("t:51") ||
        iid.includes("c_type:51") ||
        iid.includes("city_code") ||
        /_img_search_stick/.test(pic)
      ) {
        groups.splice(i, 1);
      }
    }
  }

  function cleanDiscoverItems(items) {
    if (!Array.isArray(items)) return [];
    const out = [];
    const junkCardTypes = new Set([19, 22, 101, 118, 182, 192, 206, 208, 217, 236, 247, 249, 261]);
    for (const item of items) {
      if (!item) continue;
      if (item.type === "picCard") continue;
      const cat = item.category;
      const dt = item.data || {};
      const ctype = dt.card_type;

      if (cat === "feed") {
        if (args.clean_discover >= 1) continue;
        if (!isAd(dt)) {
          cleanMblog(dt);
          out.push(item);
        }
      } else if (cat === "cell") {
        out.push(item);
      } else if (cat === "card") {
        if (args.clean_discover >= 2 && (ctype === 17 || ctype === 235)) continue;
        if (junkCardTypes.has(ctype)) continue;
        if (["finder_window", "discover_gallery", "more_frame", "ads_slide"].includes(dt.itemid || "")) continue;
        if (ctype === 196 && "rank" in dt) continue;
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
        if (item.header && item.header.type === "guess" && (!item.itemExt || item.itemExt.filterType !== "search")) {
          continue;
        }
        item.items = cleanDiscoverItems(item.items);
        if (item.items.length > 0) out.push(item);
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

  function cleanLegacyCards(target) {
    if (Array.isArray(target.cards)) {
      const containerId = String((target.cardlistInfo && target.cardlistInfo.containerid) || "");
      const newCards = [];
      for (let card of target.cards) {
        if (!card) continue;
        // 同步墨鱼对搜索框下拉缓存猜你想搜(17)/搜索偏好(58)/热搜(11)的屏蔽兼容
        if (containerId === "232082type=1" && [11, 17, 58].includes(card.card_type)) {
          card = { card_type: card.card_type + 1 };
          newCards.push(card);
          continue;
        }
        const iid = String(card.itemid || "");
        if (
          iid.includes("feed_-_invite") ||
          iid.includes("infeed_friends_recommend") ||
          iid.includes("infeed_may_interest_in") ||
          iid.includes("infeed_pagemanual3") ||
          iid.includes("infeed_weibo_mall")
        ) {
          continue;
        }
        if (Array.isArray(card.card_group)) {
          card.card_group = card.card_group.filter((g) => {
            if (!g) return false;
            const ct = g.card_type;
            const giid = String(g.itemid || "");
            if ([6, 22, 101, 118, 120, 145, 192].includes(ct)) return false;
            if (ct === 42 && g.title_extra_text === "广告") return false;
            if (ct === 3 && Array.isArray(g.pics) && g.pics.length > 0) return false;
            if (g.promotion || giid.includes("ads_word") || giid.includes("t:51")) return false;
            if (g.actionlog && typeof g.actionlog.ext === "string" && g.actionlog.ext.includes("ads_word")) {
              return false;
            }
            if (JSON.stringify(g).includes("res_from:ads")) return false;
            if (g.mblog) {
              if (isAd(g.mblog)) return false;
              cleanMblog(g.mblog);
            }
            return true;
          });
          if (card.card_group.length > 0) newCards.push(card);
        } else {
          if ([17, 22, 58, 118, 180, 1007].includes(card.card_type)) continue;
          if (card.mblog) {
            if (isAd(card.mblog)) continue;
            cleanMblog(card.mblog);
          }
          newCards.push(card);
        }
      }
      target.cards = newCards;
    }
  }

  function safeDecode(str) {
    let cur = str;
    for (let i = 0; i < 3; i++) {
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
