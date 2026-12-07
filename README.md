# Surge-Modules

感谢 **Gemini4 Carbon & Clauded Opus5.5**，终于把烦人的腾讯视频广告清空了。同时补充一些其他软件的去广告与精简模块，例如：微博/微博轻享版、京东/京东外卖、拼多多等。更新日志会详细说明～～～

腾讯视频 iPhone / iPad HD 的 Surge 去广告模块（底层协议解析逻辑参考自 @ZenmoFeiShi，并针对双端深度重构适配），iOS 和 iPad 模块不要装混，二者逻辑不一样。

> [!IMPORTANT]
> 首次启用本模块时，请先 **卸载并重新安装腾讯视频 / 腾讯视频 HD App**，以确保清除 App 本地缓存的广告视频。
> 完成后，请安装并信任 Surge MITM 证书，开启 HTTPS 解密，并开启屏蔽 QUIC。

## 一、安装

已适配的 App 版本：腾讯视频 iPhone 9.00.30、腾讯视频 HD 9.04.90、微博轻享版 7.2.7、京东 16.2.0、京东外卖 16.1.83、拼多多 8.34.0。

在手机上点对应软件的「一键安装」即可，Egern 直接使用 Surge 模块：

| App | <img src="https://raw.githubusercontent.com/sub-store-org/Sub-Store-Front-End/master/src/assets/icons/egern_color.png" width="40" alt="Egern"><br>Egern | <img src="https://raw.githubusercontent.com/sub-store-org/Sub-Store-Front-End/master/src/assets/icons/surge_color.png" width="40" alt="Surge"><br>Surge | <img src="https://raw.githubusercontent.com/sub-store-org/Sub-Store-Front-End/master/src/assets/icons/loon_color.png" width="40" alt="Loon"><br>Loon | <img src="https://raw.githubusercontent.com/sub-store-org/Sub-Store-Front-End/master/src/assets/icons/quanx_color.png" width="40" alt="QuanX"><br>QuanX |
| :-- | :-: | :-: | :-: | :-: |
| **腾讯视频（iPhone 端）** | [一键安装](https://hey-sayiwanna.github.io/Surge-Modules/go.html?app=egern&m=TencentVideoAdBlock) | [一键安装](https://hey-sayiwanna.github.io/Surge-Modules/go.html?app=surge&m=TencentVideoAdBlock) | [一键安装](https://hey-sayiwanna.github.io/Surge-Modules/go.html?app=loon&m=TencentVideoAdBlock) | [一键安装](https://hey-sayiwanna.github.io/Surge-Modules/go.html?app=qx&m=TencentVideoAdBlock) |
| **腾讯视频 HD（iPad 端）** | [一键安装](https://hey-sayiwanna.github.io/Surge-Modules/go.html?app=egern&m=TencentVideoHD-iPad) | [一键安装](https://hey-sayiwanna.github.io/Surge-Modules/go.html?app=surge&m=TencentVideoHD-iPad) | [一键安装](https://hey-sayiwanna.github.io/Surge-Modules/go.html?app=loon&m=TencentVideoHD-iPad) | [一键安装](https://hey-sayiwanna.github.io/Surge-Modules/go.html?app=qx&m=TencentVideoHD-iPad) |
| **微博 / 微博轻享版** | [一键安装](https://hey-sayiwanna.github.io/Surge-Modules/go.html?app=egern&m=WeiboPure) | [一键安装](https://hey-sayiwanna.github.io/Surge-Modules/go.html?app=surge&m=WeiboPure) | [一键安装](https://hey-sayiwanna.github.io/Surge-Modules/go.html?app=loon&m=WeiboPure) | [一键安装](https://hey-sayiwanna.github.io/Surge-Modules/go.html?app=qx&m=WeiboPure) |
| **京东 / 京东外卖** | [一键安装](https://hey-sayiwanna.github.io/Surge-Modules/go.html?app=egern&m=JDPure) | [一键安装](https://hey-sayiwanna.github.io/Surge-Modules/go.html?app=surge&m=JDPure) | [一键安装](https://hey-sayiwanna.github.io/Surge-Modules/go.html?app=loon&m=JDPure) | [一键安装](https://hey-sayiwanna.github.io/Surge-Modules/go.html?app=qx&m=JDPure) |
| **拼多多** | [一键安装](https://hey-sayiwanna.github.io/Surge-Modules/go.html?app=egern&m=PDDPure) | [一键安装](https://hey-sayiwanna.github.io/Surge-Modules/go.html?app=surge&m=PDDPure) | [一键安装](https://hey-sayiwanna.github.io/Surge-Modules/go.html?app=loon&m=PDDPure) | — |

**腾讯视频（iPhone 端）** 模块订阅链接：

```text
https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/TencentVideoAdBlock.sgmodule
```

**腾讯视频 HD（iPad 端）** 模块订阅链接：

```text
https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/TencentVideoHD-iPad.sgmodule
```

**微博 / 微博轻享版** 模块订阅链接：

```text
https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/WeiboPure.sgmodule
```

**京东 / 京东外卖** 模块订阅链接：

```text
https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/JDPure.sgmodule
```

**拼多多** 模块订阅链接：

```text
https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/PDDPure.sgmodule
```

## 二、Surge 更新方式

本项目脚本与模块文件会持续维护；发现规则更新后，按以下方式同步：

1. 打开 Surge，进入 **模块** 页面。

2. 找到已安装的「腾讯视频去广告」或「腾讯视频 HD 去广告（iPad 极速专享版）」模块，或者其他在本仓库安装的模块

3. 点击模块上的「更新」按钮，并更新「外部资源」，随后上滑强制退出并重新打开软件即可生效。

## 三、更新日志

### 2026-12-07

- **腾讯视频 v1.21**：iPhone 端新增 Loon 插件，iPhone 与 iPad HD 新增 Quantumult X 重写；去广告内容和 Surge 版一样。

- **微博 v20**：脚本兼容 Quantumult X，新增 Loon 与 Quantumult X 版。

- **京东 v19**：新增 Loon 与 Quantumult X 版；修复「我的」页钱包楼层，以及 Quantumult X 设置页钱包开关关不掉的问题。

- **拼多多 v3 ~ v6**：拦截新版裸 IP 加密通道与 Titan 私有长连接；去个人中心「优惠券即将过期」红包横幅；新增「隐藏商品页问一问」参数（默认保留），商品页更快；新增 Loon 版。

- **仓库整理**：脚本按软件放进各自文件夹，订阅链接不变，老用户不用重装；三联下架删除；安装改为 Egern / Surge / Loon / QuanX 一键安装。

### 2026-12-06

- **京东 v18**：去开屏、首页图标和各页广告，京东与京东外卖 App 都生效，开关在京东「**我的 → 设置 → 去广告设置**」。首次使用需卸载重装京东，否则消息栏抽屉无法清除，其他广告不卸载直接清除。

### 2026-12-05

- **微博 v19**：一个模块同时接管微博和微博轻享版（原国际版），去广告并精简界面，屏蔽投票水帖。

- **拼多多 v2**：去开屏、弹窗和首页广告，同时接管标准版与长辈版首页，底栏只留「首页 · 聊天 · 个人中心」。

- **京东 v3**：首发，去开屏、弹窗和首页营销图标。

### 2026-12-04

- **微博 v15**：轻享版可用**我的——设置——极简模式**调整相关设置，微博拦截点赞后的领金币任务。

### 2026-12-03

- **微博 v3**：首发，微博与微博轻享版合成一个模块。

### 2026-12-01

- **腾讯视频 v1.6.0**：**已知 bug，无解**：iPad HD（9.04.90）启动时底部会白屏闪一下。

- **腾讯视频 v1.3.0 ~ v1.5.0**：接管广告 SDK 总控配置，冷热启动闪屏等待清零；修首页翻页与详情页断连，新增灾备通道净化；去「精选二创」广告、会员促销横幅和 iPad 播放页游戏 / 运营轮播卡片。

- **腾讯视频 v1.0.1 ~ v1.2.0**：补齐 iPhone 详情页横幅与双列瀑布流广告，拦截私有旁路调度域名；iPhone 与 iPad HD 拆成两套脚本；请求级本地短路消除白框闪烁，清理 iPad 首页与频道页横滑广告。

### 2026-11-30

- **腾讯视频 v1.0.0**：告别早期粗暴封禁配置域名的方案，参考 @ZenmoFeiShi 协议思路重构，在 Surge 上完整实现双协议拆包改写。统一清理 iPhone 端开屏广告、前贴 / 中插 / 暂停广告、首页焦点图与信息流广告、青少年弹窗及个人中心推广等；确立手机端独立纯净维护路线。

### 2026-08-08

- **腾讯视频 v0.2.0**：收窄早期纯域名规则范围至核心域名，避免误伤正常配置加载，仅可去除开屏广告。

### 2026-06-24

- **腾讯视频 v0.1.0**：项目初始化：基于抓包对比，初步尝试拦截腾讯视频开屏广告。

## 四、注意事项

- 本仓库所有模块与脚本仅供个人学习、研究与交流 Surge 使用，**禁止用于任何商业用途**。

- 禁止将本仓库内容转载、二次打包、售卖或以任何形式进行商业传播。

- 本仓库不保证模块的可用性、准确性与安全性。使用本仓库内容造成的任何直接或间接后果（包括但不限于账号异常、数据丢失、App 功能异常），均由使用者自行承担，**与本人无关**。

- 涉及的 App 名称、商标及内容版权归各自权利人所有；部分思路参考了上游开源作者，相关权利归原作者所有。如有侵权，请通过 Issues 联系，核实后删除。

- 请在下载后 24 小时内删除。一旦使用、复制或修改本仓库内容，即视为已阅读并同意以上事项。
