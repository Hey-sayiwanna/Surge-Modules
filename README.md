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

> [!TIP]
> 两个订阅地址长期保持不变，请根据设备选择对应模块安装（手机端与 iPad 端请勿混装），后续直接在 Surge 模块页点击「更新」即可。

## 二、更新日志

### v1.5.0 · 2026-12-01

- 去除了开屏、贴片、首页信息流、播放详情页双卡片、会员横幅与精选二创里那些烦人的广告。

### Surge 更新方式

本项目脚本与模块文件会持续维护；发现规则更新后，按以下方式同步：

1. 打开 Surge，进入 **模块** 页面。
2. 找到已安装的「腾讯视频去广告」或「腾讯视频 HD 去广告（iPad 极速专享版）」模块。
3. 点击模块上的「更新」按钮，随后上滑强制退出并重新打开腾讯视频即可生效。

## 三、相关文件说明

| 文件 | 作用 |
| --- | --- |
| `TencentVideoAdBlock.sgmodule` | iOS 端（iPhone）Surge 模块安装入口 |
| `Txvideoad.surge.js` | iOS 端核心去广告脚本 |
| `TencentVideoHD-iPad.sgmodule` | iPad 端（腾讯视频 HD）Surge 模块安装入口 |
| `Txvideoad-req.ipad.js` | iPad 端请求级本地极速短路脚本 |
| `Txvideoad.ipad.js` | iPad 端二进制响应净化与冷启动提速脚本 |

## 四、相关调试

如果个别广告仍然出现，可以按下面顺序排查：

1. 在 Surge「最近请求」中确认 `i.video.qq.com` 与 `iacc.qq.com` 请求已正常完成 HTTPS 解密且命中本模块脚本。
2. 日常观看时建议关闭 Surge「捕获流量」开关，避免全局抓包写盘拖慢冷启动速度。
3. 若更新模块后仍有旧开屏广告残留，优先卸载重装 App 清理本地缓存后再测试。
