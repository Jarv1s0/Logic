# Logic

个人维护的 Mihomo（Clash Meta）覆写配置与 Loon 插件集合。

## 目录结构

```text
Clash/configs/   Mihomo 覆写脚本与 YAML 配置
Loon/            Loon 插件入口（.lpx / .plugin）
Loon/Script/     插件配套脚本与离线测试
Loon/Docs/       各插件功能、参数与验证说明
Loon/Icon/       插件图标（自托管，避免外部图床失效）
scripts/         仓库维护脚本（上游同步、离线测试）
```

## Mihomo / Clash 覆写配置

| 文件 | 格式 | 策略组 | 特点 |
| --- | --- | --- | --- |
| [Overwrite.js](Clash/configs/Overwrite.js) | JS 覆写脚本 | 动态切换 | 按可用地区数（`≤ 1` 切单组 `Proxy`，否则建 `Proxy`、`Google`、`AI`、`Games`、`GitHub`、`Telegram`、`Fallback` 及地区组）；含个人域名与 Windows 进程规则 |
| [Overwrite.yaml](Clash/configs/Overwrite.yaml) | YAML 覆写 | 多组 | `Proxy`、`Google`、`AI`、`Games`、`GitHub`、`Telegram`、`Fallback` 及地区组；不含个人进程规则 |
| [OneOverwrite.yaml](Clash/configs/OneOverwrite.yaml) | YAML 覆写 | 单组 | 仅保留 `Proxy` 选择组；含个人域名与 Windows 进程规则 |

三份配置都不含节点与 `proxy-providers`，默认开启 TUN、Fake-IP DNS 和局域网访问。`YouTube` 已合并进 `Google`（`666OS/rules` 的 `Google.mrs` 已包含 YouTube 域名），未命中流量交给 `Proxy`。

### Raw 订阅地址

- `Overwrite.js`：https://raw.githubusercontent.com/Jarv1s0/Logic/master/Clash/configs/Overwrite.js
- `Overwrite.yaml`：https://raw.githubusercontent.com/Jarv1s0/Logic/master/Clash/configs/Overwrite.yaml
- `OneOverwrite.yaml`：https://raw.githubusercontent.com/Jarv1s0/Logic/master/Clash/configs/OneOverwrite.yaml

### 使用方式

1. 在客户端先导入自己的节点或订阅。
2. 在**覆写 / 脚本**入口加载上述对应文件（不要当作完整配置直接运行）。
3. 合并后按设备环境核对 TUN、局域网访问以及个人域名 / 进程规则，再启用代理。

两份 YAML 的 DNS 段使用 `dns!` 键，加载前需确认客户端支持该覆写语法；`Overwrite.js` 直接覆盖 `config.dns`。

## Loon 插件

在 Loon 插件管理中导入对应文件的 Raw 链接并启用。需要改写响应的插件必须开启 MitM 并安装信任证书。Loon 插件不能导入 Mihomo / Clash。

部分插件图标自托管于 `Loon/Icon/`（官方 App Store 图标），不依赖外部图床。

所有插件均使用新版 [Rewrite](https://nsloon.app/docs/Rewrite/rewrite_v2) / [Script](https://nsloon.app/docs/Script/script_v2) 语法，参数按[插件文档](https://nsloon.app/docs/Plugin/)配置。

| 插件 | 最低 Loon 版本 | 处理范围 | 说明 |
| --- | --- | --- | --- |
| [微博](Loon/weibo.lpx) | 3.5.1 (983) | 主版为主、兼容轻享版；清理开屏、信息流、发现、详情（含品牌专区）、评论与个人页广告，保留评论气泡与会员装饰 | [功能与验证边界](Loon/Docs/weibo.md)；仅保留 `界面精简`、`首页自动刷新` 两个开关 |
| [小红书](Loon/xiaohognshu.lpx) | 3.5.1 (983) | 开屏、信息流、搜索、详情与评论区广告 | 参数见插件头部 |
| [哔哩哔哩](Loon/bilibili.lpx) | 3.5.1 (992) | 开屏、信息流、搜索、直播与评论区广告，首页及导航调整 | [同步机制与边界](Loon/Docs/bilibili.md)；GitHub Actions 定时三方合并上游 |
| [YouTube](Loon/YouTube.lpx) | 3.5.1 (983) | 播放、信息流与搜索广告，双语字幕、底栏控制及频道屏蔽 | [功能、设置与来源](Loon/Docs/youtube.md) |
| [Spotify](Loon/Spotify.lpx) | 3.5.1 (983) | 音频广告、首页、搜索及播放页推广，适配 Spotify 9.1.98+ | [适配说明](Loon/Docs/spotify.md)；未完成真机验证 |
| [小宇宙](Loon/XiaoYuZhou.lpx) | 3.5.1 (998) | 开屏、搜索与首页推广、会员引导与运营活动配置、相关推荐与播放列表推荐、推送授权引导，保留我的页 Plus 入口 | 参考 ddgksf2013、fmz200；含非广告调整，2026-12-28 真机抓包验证并优化 |
| [闲鱼](Loon/Xianyu_remove_ads.lpx) | 3.5.1 (998) | 开屏、广告视频、首页、搜索、详情及我的页推广 | [安装与验证边界](Loon/Docs/xianyu.md)；未完成真机验证 |
| [高德地图](Loon/Amap_remove_ads.lpx) | 3.5.1 (983) | 开屏、信息流、搜索、打车页优惠券活动组件与地点详情推广 | [处理范围与来源](Loon/Docs/amap.md)；2026-12-28 真机抓包验证 |
| [航旅纵横](Loon/umetrip.plugin) | 3.5.1 (983) | 开屏、首页、个人页与行程页推广 | [处理范围与限制](Loon/Docs/umetrip.md) |
| [好轻](Loon/Haoqing_remove_ads.lpx) | 3.5.1 (998) | 开屏、轮播、横幅、商品推荐、下拉广告、悬浮推广、免费领会员活动与轻享付费入口 | [处理范围与验证边界](Loon/Docs/haoqing.md)；2026-12-28 真机抓包验证 |
| [悬浮时钟](Loon/FloatingClock_remove_ads.lpx) | 3.5.1 (998) | 拦截推啊、Sigmob、1rtb、Tobid、字节、腾讯优量汇等广告服务，清空抢购事件 | [影响范围与验证边界](Loon/Docs/floating-clock.md)；域名规则影响其他 App |
| [Google 搜索重定向](Loon/GoogleRedirect.lpx) | 3.5.1 (998) | 将指定 Google 地区域名的首页与搜索入口跳转至 `www.google.com` | [支持域名与说明](Loon/Docs/google-redirect.md) |
| [Fine Pro](Loon/FinePro.lpx) | 3.5.1 (983) | 修改订阅信息响应 | 直接引用上游脚本，内容会随上游变动 |
| [捷停车签到](Loon/JTC_checkin.lpx) | 3.5.1 (983) | 每日 08:32 签到、浏览找优惠与浏览车位优选，默认关闭看视频 | 配套脚本 [jtc.js](Loon/Script/JTC/jtc.js)；已适配 Loon 超时与参数，过滤游客态抓包，抓取后建议关闭 `capture` |

## 使用边界

- 应用接口和灰度实验会变动，离线脚本检查不能替代真机验证。
- 修改本地响应中的订阅或会员字段不代表获得服务端权益；Spotify 的下载、音质和 Jam 等能力仍由服务端决定。
- 部分插件包含非广告功能调整或域名拦截，可能影响其他应用；启用前建议先看对应文档。
- B 站插件通过 [sync-bilibili.yml](.github/workflows/sync-bilibili.yml) 定时检查上游并尝试三方合并。

## 来源与许可

仓库根目录没有统一许可证，不能把全部文件视为 MIT 授权；第三方来源与署名见各插件头部、文档及脚本说明：

- 哔哩哔哩插件及上游文件（GPL-3.0）：[LICENSE](Loon/Script/Bilibili/LICENSE)
- 航旅纵横插件及脚本（GPL-3.0）：[LICENSE](Loon/Script/Umetrip/LICENSE)
- YouTube 来源与许可：[SOURCE.md](Loon/Script/YouTube/SOURCE.md)、[licenses](Loon/Script/YouTube/licenses/)

转载或修改请保留对应署名，并遵守各文件适用的许可证。
