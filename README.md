# Surge-Modules

感谢 **Gemini4Carbon**，终于把烦人的腾讯视频广告清空了。

腾讯视频 iPhone / iPad HD 的 Surge 去广告模块（底层协议解析逻辑参考自 @ZenmoFeiShi，并针对双端深度重构适配）。

> [!WARNING]
> iOS 和 iPad 模块不要装混，二者逻辑不一样。

> [!IMPORTANT]
> 首次启用本模块时，请先 **卸载并重新安装腾讯视频 / 腾讯视频 HD App**，以确保清除 App 本地缓存的广告视频。
> 完成后，请安装并信任 Surge MITM 证书，开启 HTTPS 解密，并开启屏蔽 QUIC。

## 一、安装

**iOS 端**（iPhone 腾讯视频）模块订阅链接：

```text
https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/TencentVideoAdBlock.sgmodule
```

**iPad 端**（腾讯视频 HD 或腾讯视频 iPad 端）模块订阅链接：

```text
https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/TencentVideoHD-iPad.sgmodule
```

**微博 / 微博轻享版**（一个模块同时接管两个 App，去广告并精简界面）模块订阅链接：

```text
https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/WeiboPure.sgmodule
```

**京东 / 京东外卖**（去开屏、首页图标和各页广告，两个 App 都生效，开关在京东「我的 → 设置 → 去广告设置」）模块订阅链接：

```text
https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/JDPure.sgmodule
```

**拼多多**（去开屏、弹窗和首页广告，同时接管标准版与长辈版首页，底栏只留「首页 · 聊天 · 个人中心」）模块订阅链接：

```text
https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/PDDPure.sgmodule
```

## 二、Surge 更新方式

本项目脚本与模块文件会持续维护；发现规则更新后，按以下方式同步：

1. 打开 Surge，进入 **模块** 页面。
2. 找到已安装的「腾讯视频去广告」或「腾讯视频 HD 去广告（iPad 极速专享版）」模块。
3. 点击模块上的「更新」按钮，随后上滑强制退出并重新打开腾讯视频即可生效。

## 三、更新日志

### 2026-12-06

- **京东 v18**：京东与京东外卖去广告并精简界面。

### 2026-12-05

- **微博 v19**：微博与微博轻享版去广告，屏蔽投票水帖。
- **拼多多 v2**：标准版与长辈版去广告，底栏只留三栏。

### 2026-12-01

- **腾讯视频 v1.6.0**：iPad HD（9.04.90）腾讯视频 bug，启动时底部会白屏闪一下，无解。
- **腾讯视频 v1.5.0**：新增详情页「精选二创」异步广告根治，同时移除播放窗下方会员黄金促销横幅。
- **腾讯视频 v1.4.1**：修复缓冲上限过小导致超过的首页下滑翻页与详情页主请求断连问题。新增灾备兜底通道二进制响应净化，防止主请求异常回退时漏出原生广告；同时为冷启动海量超小包加入首层快速放行。
- **腾讯视频 v1.3.0**：深度拆包接管广告 SDK 总控配置：强制将冷热启动闪屏等待超时全部清零。移除 iPad 视频播放页下方左、右双槽游戏 / 广告运营轮播卡片。
- **腾讯视频 v1.2.0**：升级请求级本地极速短路：清楚纯广告与推广弹窗接口直接，消除空包导致的白框闪烁与重试风暴。新增 iPad 首页与频道页横滑列表混排广告清理，并大幅精简 MITM 主机名列表。
- **腾讯视频 v1.1.0**：双端正式确立：针对 iPad 腾讯视频 HD 大体积多列布局单独拆分，采用轻量请求短路与二进制响应净化双脚本分离架构，与手机端互不干扰。
- **腾讯视频 v1.0.1**：补齐 iPhone 端视频播放详情页横幅广告与双列推荐瀑布流广告清理。新增拦截私有旁路调度域名，防止客户端绕过 HTTPS 解密下发广告。

### 2026-11-30

- **腾讯视频 v1.0.0**：告别早期粗暴封禁配置域名的方案，参考 @ZenmoFeiShi 协议思路重构，在 Surge 上完整实现双协议拆包改写。统一清理 iPhone 端开屏广告、前贴 / 中插 / 暂停广告、首页焦点图与信息流广告、青少年弹窗及个人中心推广等；经测试确立手机端独立纯净维护路线。

### 2026-08-08

- **腾讯视频 v0.2.0**：收窄早期纯域名规则范围至核心域名，避免误伤正常配置加载，仅可去除开屏广告。

### 2026-06-24

- **腾讯视频 v0.1.0**：项目初始化：基于抓包对比，初步尝试拦截腾讯视频开屏广告。

## 四、相关文件说明

| 文件 | 作用 |
| --- | --- |
| `TencentVideoAdBlock.sgmodule` | iOS 端（iPhone）Surge 模块安装入口 |
| `Txvideoad.surge.js` | iOS 端核心去广告脚本 |
| `TencentVideoHD-iPad.sgmodule` | iPad 端（腾讯视频 HD）Surge 模块安装入口 |
| `Txvideoad-req.ipad.js` | iPad 端旧版兼容空置占位文件（v1.6 起已移除请求级拦截） |
| `Txvideoad.ipad.js` | iPad 端二进制响应净化与冷启动提速脚本 |

## 五、仓库其他模块链接，去广告与拓展功能，不做详细说明

三联中读模块订阅链接：

```text
https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/SanlianPure.sgmodule
```

经济学人模块订阅链接：

```text
https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/EconomistPure.sgmodule
```
