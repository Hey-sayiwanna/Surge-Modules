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

### 2026-12-05 ~ 2026-12-06

- **京东 v1 ~ v18**：京东与京东外卖去广告并精简界面。

### 2026-12-05

- **拼多多 v1 ~ v2**：标准版与长辈版去广告，底栏只留三栏。

### 2026-12-03 ~ 2026-12-05

- **微博 v1 ~ v19**：微博与微博轻享版去广告，屏蔽投票水帖。

### 2026-12-01

- **腾讯视频 v1.6.0**：**已知 bug，无解**：iPad HD（9.04.90）启动时底部会白屏闪一下。
- **腾讯视频 v1.3.0 ~ v1.5.0**：接管广告 SDK 总控配置，冷热启动闪屏等待清零；修首页翻页与详情页断连，新增灾备通道净化；去「精选二创」广告、会员促销横幅和 iPad 播放页游戏 / 运营轮播卡片。
- **腾讯视频 v1.0.1 ~ v1.2.0**：补齐 iPhone 详情页横幅与双列瀑布流广告，拦截私有旁路调度域名；iPhone 与 iPad HD 拆成两套脚本；请求级本地短路消除白框闪烁，清理 iPad 首页与频道页横滑广告。

### 2026-11-30

- **腾讯视频 v1.0.0**：告别早期粗暴封禁配置域名的方案，参考 @ZenmoFeiShi 协议思路重构，在 Surge 上完整实现双协议拆包改写。统一清理 iPhone 端开屏广告、前贴 / 中插 / 暂停广告、首页焦点图与信息流广告、青少年弹窗及个人中心推广等；经测试确立手机端独立纯净维护路线。

### 2026-08-08

- **腾讯视频 v0.2.0**：收窄早期纯域名规则范围至核心域名，避免误伤正常配置加载，仅可去除开屏广告。

### 2026-06-24

- **腾讯视频 v0.1.0**：项目初始化：基于抓包对比，初步尝试拦截腾讯视频开屏广告。

## 四、仓库其他模块链接，去广告与拓展功能，不做详细说明

三联中读模块订阅链接：

```text
https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/SanlianPure.sgmodule
```

经济学人模块订阅链接：

```text
https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/EconomistPure.sgmodule
```
