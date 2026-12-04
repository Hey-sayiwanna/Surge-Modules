# Surge-Modules

感谢 **Gemini4Carbon**，终于把烦人的腾讯视频广告清空了。

腾讯视频 iPhone / iPad HD 的 Surge 去广告模块（底层协议解析逻辑参考自 @ZenmoFeiShi 并针对双端深度重构适配）。需卸载重装软件哦！！！

> [!IMPORTANT]
> 首次启用本模块时，请先 **卸载并重新安装腾讯视频 / 腾讯视频 HD App**，以确保清除 App 本地缓存的广告视频。
> 完成后，请安装并信任 Surge MITM 证书，开启 HTTPS 解密，并开启屏蔽 QUIC。

## 一、安装

iOS 端（iPhone 腾讯视频）模块订阅链接：

```text
https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/TencentVideoAdBlock.sgmodule
```

iPad 端（腾讯视频 HD 极速专享版）模块订阅链接：

```text
https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/TencentVideoHD-iPad.sgmodule
```

微博 / 微博轻享版模块订阅链接：

```text
https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/WeiboPure.sgmodule
```

三联中读模块订阅链接：

```text
https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/SanlianPure.sgmodule
```

经济学人模块订阅链接：

```text
https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/EconomistPure.sgmodule
```

> [!TIP]
> 两个订阅地址长期保持不变，请根据设备选择对应模块安装（手机端与 iPad 端请勿混装），后续直接在 Surge 模块页点击「更新」即可。


## 二、Surge 更新方式

本项目脚本与模块文件会持续维护；发现规则更新后，按以下方式同步：

1. 打开 Surge，进入 **模块** 页面。
2. 找到已安装的「腾讯视频去广告」或「腾讯视频 HD 去广告（iPad 极速专享版）」模块。
3. 点击模块上的「更新」按钮，随后上滑强制退出并重新打开腾讯视频即可生效。


## 三、更新日志

### 2026-12-04

- **微博去广告与极致精简 v13**：新增双端首页顶部「推荐」子频道强力锁定（默认锁定 `热门/实时/同城`，阻断微博大赏、精选等官方活动栏自动塞入与后台强制刷新），并本地秒空 `sdkmonitor` 动效资源预拉取。
- **三联中读去广告与数字刊全文解锁 v4**：根除数字刊右侧残留悬浮广告关闭叉号 `×`，支持仅点亮全站会员皇冠图标并一键清空「会员」页面全部卖卡套餐、价格卡片与「数字刊」顶部未开通促销条。
- **经济学人去广告与全文音频解锁 v1**：全新上线，拦截首方广告位、文章/简报内嵌广告、Sourcepoint 隐私弹窗、Permutive 画像及 Amplitude/Tealium 等百余次追踪请求，精简首页推广栏并解锁客户端全文阅读与真人朗读音频权限。

### v1.6.0 · 2026-12-01

- 根治冷启动底栏白屏复发并大幅提速起播：彻底移除 iPad 端 `i.video.qq.com` 请求级脚本拦截与 `config.ab.qq.com` 冗余规则，消除发包前跨进程排队等待；按会员免前贴片原则跳过起播贴片无效拆包，并为接口与视频流 CDN 建立免 DNS 直连快速通道、秒断超时黑洞域名。
- 修复 iPad HD（9.04.90）视频暂停广告残留：适配新版 `iacc.qq.com` 暂停广告单体结构与预载订单列表双重清空，配合 `*.l.qq.com` 本地空响应兜底彻底清除暂停广告。

### v1.5.0 · 2026-12-01

- 新增详情页「精选二创」异步广告根治，同时移除播放窗下方会员黄金促销横幅。
- 彻底解决 iPad 冷启动底部导航栏闪白：移除无命中的冗余配置拦截与埋点键假阳性扫描，压缩精简双脚本体积并在首行加入零分配秒退门控，疏通冷启动并发请求下的 Surge 单线程 JSC 队列阻塞。

### v1.4.1 · 2026-12-01

- 修复缓冲上限过小导致超过的首页下滑翻页与详情页主请求断连问题。新增灾备兜底通道二进制响应净化，防止主请求异常回退时漏出原生广告；同时为冷启动海量超小包加入首层快速放行。

### v1.3.0 · 2026-12-01

- 深度拆包接管广告 SDK 总控配置：强制将冷热启动闪屏等待超时全部清零。移除 iPad 视频播放页下方左、右双槽游戏/广告运营轮播卡片。
### v1.2.0 · 2026-12-01

- 升级请求级本地极速短路：清楚纯广告与推广弹窗接口直接，消除空包导致的白框闪烁与重试风暴。新增 iPad 首页与频道页横滑列表混排广告清理，并大幅精简 MITM 主机名列表。

### v1.1.0 · 2026-12-01

- 双端正式确立：针对 iPad 腾讯视频 HD大体积多列布局单独拆分，采用轻量请求短路与二进制响应净化双脚本分离架构，与手机端互不干扰。

### v1.0.1 · 2026-12-01

- 补齐 iPhone 端视频播放详情页横幅广告与双列推荐瀑布流广告清理。新增拦截私有旁路调度域名，防止客户端绕过 HTTPS 解密下发广告。

### v1.0.0 · 2026-11-30

- 告别早期粗暴封禁配置域名的方案，参考 @ZenmoFeiShi 协议思路重构，在 Surge 上完整实现双协议拆包改写。统一清理 iPhone 端开屏广告、前贴/中插/暂停广告、首页焦点图与信息流广告、青少年弹窗及个人中心推广等；经测试确立手机端独立纯净维护路线。

### v0.2.0 · 2026-08-08

- 收窄早期纯域名规则范围至核心域名，避免误伤正常配置加载，仅可去除开屏广告。
### v0.1.0 · 2026-06-24

- 项目初始化：基于抓包对比，初步尝试拦截腾讯视频开屏广告。


## 四、相关文件说明

| 文件 | 作用 |
| --- | --- |
| `TencentVideoAdBlock.sgmodule` | iOS 端（iPhone）Surge 模块安装入口 |
| `Txvideoad.surge.js` | iOS 端核心去广告脚本 |
| `TencentVideoHD-iPad.sgmodule` | iPad 端（腾讯视频 HD）Surge 模块安装入口 |
| `Txvideoad-req.ipad.js` | iPad 端旧版兼容空置占位文件（v1.6 起已移除请求级拦截） |
| `Txvideoad.ipad.js` | iPad 端二进制响应净化与冷启动提速脚本 |


