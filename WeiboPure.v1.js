/**
 * WeiboPure.v1.js — 微博去广告与极致精简合并脚本 (Surge JSC / WebView 通用)
 * 整合上游去广告规则 (RuCu6 / zmqcherish / fmz200) 并针对 Weibo iOS/iPadOS 16.10+ 全量接口深度重构
 * 设备无关：不硬编码任何机型、UID 或设备标识，iPhone / iPad 自动通用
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
    clean_discover: 1,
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

  // 私信列表需要隐藏的营销/打扰通知夹名称与 UID 集合（保留：服务通知、系统通知、未关注人私信、微博管理员、微博小秘书及真实联系人）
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
    // 2. 开屏预下载接口 (bootpreload / wbpullad.lua / preload/get_ad)
    if (
      url.includes("/ad/preload") ||
      url.includes("/wbapplua/wbpullad.lua") ||
      url.includes("/preload/get_ad")
    ) {
      if (Array.isArray(obj.ads)) obj.ads = [];
      if (obj.ads && Array.isArray(obj.ads.creatives)) obj.ads.creatives = [];
      if (obj.cached_ad && Array.isArray(obj.cached_ad.ads)) obj.cached_ad.ads = [];
      if ("background_interval" in obj) obj.background_interval = 31536000;
      if ("last_ad_show_interval" in obj) obj.last_ad_show_interval = 31536000;
      if ("realtime_api_timeout" in obj) obj.realtime_api_timeout = 0;
      if ("realtime_video_stall_time" in obj) obj.realtime_video_stall_time = 0;
      if ("foreground_req_preload" in obj) obj.foreground_req_preload = 0;
      return $done({ body: JSON.stringify(obj) });
    }

    // 3. 全局活跃配置 /2/push/active 与 /2/client/interrupt
    if (url.includes("/2/push/active")) {
      const dropKeys = [
        "compose_add_guide",
        "feed_redpacket",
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

      obj.disable_floating_window = "1";
      obj.floating_window_for_live_streaming = false;
      obj.floating_window_show_interval = 31536000;
      obj.floating_windows = [];
      obj.feed_bubbles = { is_show: "0", show_times: [] };
      obj.video_edit_button_list = [];
      obj.remind_list = [];
      // 关闭剪贴板口令偷读与弹窗
      obj.check_clipboard_switch = 0;
      obj.open_check_passcode = "0";
      obj.passcode_rules = [];
      obj.forbid_open_spotlight = 1;

      if (args.clean_ai) {
        obj.ai_preload_config = {};
      }
      if (obj.video_config && typeof obj.video_config === "object") {
        delete obj.video_config.red_packet;
      }
      patchTabbarDefaultFollow(obj);
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/client/interrupt")) {
      patchTabbarDefaultFollow(obj);
      return $done({ body: JSON.stringify(obj) });
    }

    // 4. 签到气泡、右上角发布菜单、视频假红点、全局未读红点净化
    if (url.includes("/2/checkin/show")) {
      obj.show = 0;
      obj.show_time = 0;
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/client/publisher_list")) {
      if (Array.isArray(obj.elements)) {
        const keep = new Set(["写微博", "图片", "视频", "拍摄"]);
        obj.elements = obj.elements.filter((i) => keep.has(i && i.app_name));
      }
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
      // 清空底部视频红点、热搜红点与钱包/理财/加好友/彩票等诱导红点，保留真实私信/评论/@/赞计数
      obj.video = {};
      obj.hot = {};
      if (obj.ext && typeof obj.ext === "object") {
        for (const k of Object.keys(obj.ext)) {
          if (k !== "follower" && k !== "likeuser") obj.ext[k] = 0;
        }
      }
      if (obj.ext_new && typeof obj.ext_new === "object") {
        for (const k of Object.keys(obj.ext_new)) {
          if (k !== "follower" && k !== "likeuser" && obj.ext_new[k] && typeof obj.ext_new[k] === "object") {
            obj.ext_new[k].count = 0;
          }
        }
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 5. 首页顶部分组栏 /2/groups/allgroups/v2
    if (url.includes("/2/groups/allgroups/v2")) {
      if (args.default_follow) {
        obj.defaultPageId = "homeFeed";
        obj.feed_default = 0;
      }
      if (Array.isArray(obj.pageDatas)) {
        const newTabs = [];
        for (const item of obj.pageDatas) {
          if (!item || item.pageDataType === "homeExtend") continue;
          if (args.default_follow && Array.isArray(item.categories)) {
            const allowDefaultGroups = new Set(["全部关注", "最新微博", "特别关注", "好友圈", "原创", "视频"]);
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

    // 6. 长文批量展开接口 /2/statuses/longtext_show_batch（防展开全文后冒出微博智搜浮球与商品橱窗）
    if (url.includes("/2/statuses/longtext_show_batch")) {
      if (obj.longtexts && Array.isArray(obj.longtexts.data)) {
        for (const st of obj.longtexts.data) cleanMblog(st);
      }
      if (Array.isArray(obj.statuses)) {
        for (const st of obj.statuses) cleanMblog(st);
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 7. 微博正文详情页 (/2/statuses/container_detail, /2/statuses/extend, /2/statuses/show)
    if (url.includes("/2/statuses/container_detail") && !url.includes("container_detail_")) {
      if (obj.pageHeader && obj.pageHeader.data && Array.isArray(obj.pageHeader.data.items)) {
        // 仅保留正文主体与必要细分割线，移除「大家都在搜(card 248)」「铁粉互动(card 227)」「京东/品牌横幅广告(card 224 / wboxcard 236)」「关注推荐(group)」及巨型内嵌分享栏(share)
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

    // 8. 详情页评论区与转发流 (container_detail_comment / mix / forward / build_comments / mix_comments / repost_timeline)
    if (url.includes("/2/statuses/container_detail_comment") || url.includes("/2/statuses/container_detail_mix")) {
      if (Array.isArray(obj.items)) {
        obj.items = obj.items.filter((item) => {
          if (!item) return false;
          if (item.type === "trend" || item.commentAdType) return false;
          // 移除评论区顶部铁粉关系横幅
          if (item.type === "comment_header_tip") return false;
          // 移除评论区夹杂的商业卡片与「罗伯特总结」AI 卡片 (card_type 236 / ai_summary_entrance)
          if (item.category === "card" || item.category === "wboxcard" || item.category === "group") {
            return false;
          }
          const d = item.data;
          if (d) {
            if (isAd(d) || d.adType === "广告" || ["推荐", "相关内容", "相关评论"].includes(d.adType)) {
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
      if (Array.isArray(obj.datas)) {
        obj.datas = obj.datas.filter((item) => {
          if (!item) return false;
          if (item.adType === "广告" || ["推荐", "相关内容", "相关评论"].includes(item.adType)) return false;
          if ([6, 15, 41].includes(item.type)) return false;
          const d = item.data;
          if (!d || isAd(d)) return false;
          if (d.user && /(?:超话社区|微博视频|微博智搜)/.test(d.user.name || "")) return false;
          cleanCommentItem(d);
          return true;
        });
      }
      if (Array.isArray(obj.root_comments)) {
        obj.root_comments = obj.root_comments.filter((item) => {
          if (!item || isAd(item)) return false;
          if (item.user && /(?:超话社区|微博视频|微博智搜)/.test(item.user.name || "")) return false;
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

    // 9. 超话页面 (/2/statuses/container_timeline_topic, container_timeline_topicpage, discovery_home_bottom_channels)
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

    if (url.includes("/2/statuses/container_timeline_topic")) {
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
            // 仅保留超话搜索框 (31) 与我关注的超话 (179)，砍掉超话活动(101/1024)、明星空降(236)、横幅广告(22)、超话分类(180)、可能感兴趣(4/197/1012)
            if (ctype === 31 || iid.includes("search_input")) {
              if (Array.isArray(dt.hotwords)) dt.hotwords = [{ word: "搜索超话" }];
              out.push(item);
            } else if (ctype === 179 || iid.includes("mine_topics")) {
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
                  sid.includes("banner") ||
                  [4, 22, 197, 215, 236, 1012, 1022].includes(sd.card_type) ||
                  ["multi_feed_entrance", "bottom_mix_activity", "cats_top_content", "chaohua_discovery_banner_1"].includes(aid)
                ) {
                  return false;
                }
                if (sd.hotwords) sd.hotwords = [{ word: "搜索超话" }];
                cleanMblog(sd);
                return true;
              });
              // 若 group 内只剩空壳或一个孤立标题卡片则整组丢弃
              const hasRealContent = item.items.some(
                (s) => s.category === "feed" || [31, 179].includes(s.data && s.data.card_type)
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

    // 10. 首页推荐流与关注流 (container_timeline_hot / unread_hot_timeline / container_timeline / container_timeline_unread / friends/timeline)
    if (url.includes("/2/statuses/container_timeline_hot") || url.includes("/2/statuses/unread_hot_timeline")) {
      for (const k of ["ad", "advertises", "trends", "headers", "common_struct"]) delete obj[k];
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
      url.includes("/2/statuses/friends_timeline")
    ) {
      for (const k of ["ad", "advertises", "trends", "headers", "common_struct"]) delete obj[k];
      if (obj.loadedInfo) delete obj.loadedInfo.headers;
      if (Array.isArray(obj.items)) {
        const out = [];
        for (const item of obj.items) {
          if (!item) continue;
          if (checkJunkTopic(item)) continue;
          if (item.category === "feed") {
            const src = item.data || item.status;
            if (!src || isAd(src)) continue;
            // 移除关注流强插的「未关注人动态 / 好友赞过推荐 / 精选营销」
            if (src.title && Array.isArray(src.title.structs) && src.title.structs.length > 0) continue;
            if (src.title && typeof src.title.text === "string" && /(?:精选|为你推荐|热门)/.test(src.title.text)) continue;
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
          cleanMblog(s);
          return true;
        });
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 11. 发现页、热搜与综合搜索 (/2/search/finder, container_discover, search/container_timeline, searchall, hot_word, creatorreportpage)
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
      if (obj.channelInfo && Array.isArray(obj.channelInfo.channels)) {
        if (args.clean_discover >= 1) {
          // 仅保留「热点 (1001 / discover_channel)」单页，砍掉封面、星品、V发布、热转、指数等全部商业/杂项频道
          obj.channelInfo.channels = obj.channelInfo.channels.filter(
            (ch) => ch && (ch.id === 1001 || ch.key === "discover_channel")
          );
        } else {
          const keepKeys = new Set(["discover_channel", "band_channel", "trends_channel"]);
          obj.channelInfo.channels = obj.channelInfo.channels.filter((ch) => ch && keepKeys.has(ch.key));
        }
        for (const ch of obj.channelInfo.channels) {
          if (ch.titleInfo && ch.titleInfo.style) {
            delete ch.titleInfo.style.iconUrl;
          }
          if (ch.payload) {
            cleanDiscoverHeaderInfo(ch.payload.loadedInfo);
            if (args.clean_discover >= 1) {
              // 砍掉发现页热搜榜下方无限刷新的杂乱推荐瀑布流，只留清爽热搜面板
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
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/search/container_discover") || url.includes("/2/search/container_timeline")) {
      cleanDiscoverHeaderInfo(obj.loadedInfo);
      if (obj.header && obj.header.data && Array.isArray(obj.header.data.items)) {
        obj.header.data.items = cleanDiscoverItems(obj.header.data.items);
      }
      if (Array.isArray(obj.items)) {
        if (url.includes("container_timeline") && args.clean_discover >= 1) {
          // 阻止发现页底部继续下拉刷出无尽营销瀑布流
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
              // 剔除商业推广(3/22/89/206)、相关搜索(4009/17)、话题主持人推荐(582/30)、大家都在问(638/640/101)、观点二楼讨论流(4013/171/291)及 DeepSeek/智搜 AI 总结(647)
              if ([3, 17, 22, 30, 89, 101, 171, 206, 291].includes(sd.card_type)) return false;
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
            if (![3, 17, 22, 25, 30, 89, 171, 206, 236, 291].includes(sd.card_type)) {
              out.push(item);
            }
          }
        }
        obj.items = out;
      }
      return $done({ body: JSON.stringify(obj) });
    }

    // 12. 通用流接口 (/2/flowlist, /2/flowpage, /2/cardlist, /2/page, /2/container/asyn, /2/container/get_item)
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

    if (url.includes("/2/flowpage")) {
      obj.pageHeader = {};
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

    if (url.includes("/2/cardlist") || url.includes("/2/page")) {
      delete obj.top;
      cleanLegacyCards(obj);
      return $done({ body: JSON.stringify(obj) });
    }

    if (url.includes("/2/container/asyn") || url.includes("/2/container/get_item")) {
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

    // 13. 视频流与视频频道 (/2/video/home_channels, flow_stream, flow_stream_cache, tiny_stream_video_list, video_mixtimeline)
    if (url.includes("/2/video/home_channels")) {
      if (obj.channelInfo && Array.isArray(obj.channelInfo.channels)) {
        // 移除视频顶栏夹杂的「播客」小程序频道
        obj.channelInfo.channels = obj.channelInfo.channels.filter(
          (c) => c && !String(c.apiPath || "").includes("podcast")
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

    // 14. 「我」页面与个人主页 (/2/profile/me, userinfo, container_timeline, statuses/tab, dealatt, friendships/*)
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
                delete item.header.social_status; // 移除昵称旁「+ 状态」按钮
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
                  // 点击「关注」直接进已关注列表，不进推荐关注页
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
            delete item.body; // 移除更多功能框内「超友趣 / 我的钱包 / 超话社区」推广格，仅留清爽单行入口
            if (item.header && item.header.dot) delete item.header.dot;
            out.push(item);
          } else if (!args.clean_profile && (iid === "100505_-_chaohua" || iid === "100505_-_recentlyuser")) {
            out.push(item);
          }
          // 其余诸如 card_type 236 (用户任务/微博购/短剧/稀缺装扮四合一卡)、100505_-_chds (超话大赏) 全部丢弃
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
      if (obj.loadedInfo) delete obj.loadedInfo.follow_guide_info;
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

    // 15. 消息页私信列表与消息动态流 (/2/direct_messages/user_list, /2/messageflow/notice)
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
        obj.notice_settings.remind_materiels = []; // 清空「开启数字提醒，不再错过新消息！」横幅模板
      }
      if (Array.isArray(obj.messages)) {
        obj.messages = obj.messages.filter((msg) => {
          if (!msg) return false;
          if (msg.msg_card && msg.msg_card.ad_tag) return false;
          if (msg.isrecommend) return false;
          if (args.clean_message) {
            // 过滤消息动态流强插的「@XX 发微博了(26/51/55)」「你是XX的铁粉(42)」「超话更新了(25)」「参与的投票已结束(43)」刷屏卡片，仅留真实互动提醒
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

  // ================= 工具函数 =================

  function patchTabbarDefaultFollow(target) {
    if (!args.default_follow || !target || !target.tabbar || !Array.isArray(target.tabbar.uids)) return;
    for (const u of target.tabbar.uids) {
      if (u && u.feed && typeof u.feed === "object") {
        u.feed.homeDefaultPageId = "homeFeed";
        u.feed.feedlistChangeGroup = []; // 禁止每隔 60/720 分钟强制切回推荐流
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
    // 注意：微博会把高赞自然帖标记为 WeiboADNatural (ad_state=1, readtimetype=adMblog) 做自然曝光对照，严禁误删关注博主的正常帖子！
    if (
      data.ad_state === 1 &&
      !String(data.mark || "").includes("WeiboADNatural") &&
      !(data.user && data.user.following === true)
    ) {
      return true;
    }
    const mtype = data.mblogtypename || "";
    if (typeof mtype === "string" && (mtype.includes("广告") || mtype.includes("热推") || mtype.includes("推广"))) {
      return true;
    }
    if (data.promotion && typeof data.promotion.type === "string" && data.promotion.type.includes("ad")) {
      return true;
    }
    if (data.promotion && data.promotion.adtype) return true;
    if (
      data.content_auth_info &&
      typeof data.content_auth_info.content_auth_title === "string" &&
      data.content_auth_info.content_auth_title.includes("广告")
    ) {
      return true;
    }
    if (data.ads_material_info && data.ads_material_info.is_ads === true) return true;
    return false;
  }

  function checkJunkTopic(item) {
    if (!item || item.category !== "group") return false;
    return ["super_topic_recommend_card", "recommend_video_card"].includes(item.trend_name || "");
  }

  function removeAvatarAndDecor(data) {
    if (!data || typeof data !== "object") return;
    delete data.block_card_bg;
    delete data.buttons;
    delete data.cardid;
    delete data.icons;
    delete data.mblog_buttons;
    delete data.pic_bg_new;
    delete data.pic_bg_type;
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

  function cleanMblog(mblog) {
    if (!mblog || typeof mblog !== "object") return;
    removeAvatarAndDecor(mblog);
    if (mblog.retweeted_status) {
      removeAvatarAndDecor(mblog.retweeted_status);
      delete mblog.retweeted_status.common_struct;
      delete mblog.retweeted_status.semantic_brand_params;
      if (args.clean_ai) {
        delete mblog.retweeted_status.bottom_bar_dyna;
        delete mblog.retweeted_status.voice;
      }
    }
    // 清除 WeiboADNatural 自然帖身上的广告对照埋点，避免触发曝光上报
    if (mblog.ad_state) delete mblog.ad_state;
    if (mblog.readtimetype === "adMblog") mblog.readtimetype = "mblog";
    delete mblog.mark;
    delete mblog.common_struct;         // 商品橱窗 / 绿洲 / 超话尾巴大卡片
    delete mblog.semantic_brand_params; // 品牌蓝词推广
    delete mblog.comment_summary;       // 信息流内嵌热评框
    delete mblog.title_source;
    delete mblog.source_tag_struct;
    if (mblog.extend_info) {
      delete mblog.extend_info.shopwindow_cards;
      delete mblog.extend_info.ad_semantic_brand;
    }
    // 清除博文下方「XX的橱窗 / 热文指数30000+ / 潜力博主TOP50」等营销标签，仅保留真实地点签到 (tag_type === 1)
    if (Array.isArray(mblog.tag_struct)) {
      mblog.tag_struct = mblog.tag_struct.filter((t) => t && t.tag_type === 1);
    }
    if (args.clean_ai) {
      delete mblog.bottom_bar_dyna; // 移除左下角「微博智搜」悬浮聊天入口
      delete mblog.voice;           // 移除 AI 男声/女声播客朗读浮窗
    }
    if (mblog.enable_comment_guide) mblog.enable_comment_guide = false;
    delete mblog.comment_guide_placeholder;
    if (mblog.page_info && mblog.page_info.media_info) {
      delete mblog.page_info.media_info.vote_info;
    }
    if (mblog.page_info && Array.isArray(mblog.page_info.cards)) {
      for (const c of mblog.page_info.cards) {
        if (c && c.media_info) delete c.media_info.vote_info;
      }
    }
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
    const junkCardTypes = new Set([19, 22, 118, 182, 192, 206, 208, 217, 236, 247, 249, 261]);
    for (const item of items) {
      if (!item) continue;
      // 移除发现页顶部 AI 搜索大图横幅 (picCard)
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
        if (dt.itemid === "finder_window" || dt.itemid === "more_frame" || dt.itemid === "ads_slide") continue;
        if (ctype === 101 && String(dt.cate_id || "") === "1114") continue;
        if (ctype === 196 && "rank" in dt) continue;
        if (ctype === 17) {
          cleanHotSearchGroups(dt.group);
        } else if (ctype === 235 && Array.isArray(dt.channel_list)) {
          for (const ch of dt.channel_list) {
            if (ch) cleanHotSearchGroups(ch.group);
          }
        }
        out.push(item);
      } else if (cat === "group" && Array.isArray(item.items)) {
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
      const newCards = [];
      for (const card of target.cards) {
        if (!card) continue;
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
            if (g. actionlog && typeof g.actionlog.ext === "string" && g.actionlog.ext.includes("ads_word")) {
              return false;
            }
            if (g.mblog) {
              if (isAd(g.mblog)) return false;
              cleanMblog(g.mblog);
            }
            return true;
          });
          if (card.card_group.length > 0) newCards.push(card);
        } else {
          if ([17, 22, 58, 118].includes(card.card_type)) continue;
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
