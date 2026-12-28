# Logic

个人自用的 Mihomo 覆写配置与 Loon 插件。规则以真机抓包为准，尽量只动广告、不动功能。

## Mihomo 覆写

只做覆写，不含节点。先导入自己的订阅，再在「覆写 / 脚本」入口加载，不要当作完整配置直接运行。

- [Overwrite.js](Clash/configs/Overwrite.js) — JS 脚本，按可用地区数动态切换单组 / 多组策略，含个人域名与 Windows 进程规则
- [Overwrite.yaml](Clash/configs/Overwrite.yaml) — YAML 多组版（`Proxy` / `Google` / `AI` / `Games` / `GitHub` / `Telegram` / `Fallback` + 地区组）
- [OneOverwrite.yaml](Clash/configs/OneOverwrite.yaml) — YAML 单组版，仅 `Proxy` 一组

三份默认开启 TUN、Fake-IP DNS 和局域网访问；`YouTube` 已合并进 `Google` 组，未命中流量交给 `Proxy`。YAML 的 DNS 段使用 `dns!` 键，需客户端支持该覆写语法。

## Loon 插件

复制插件的 Raw 链接到 Loon 插件管理中添加并启用；需要改写响应的插件必须开启 MitM 并信任证书。插件使用新版 [Rewrite](https://nsloon.app/docs/Rewrite/rewrite_v2) / [Script](https://nsloon.app/docs/Script/script_v2) 语法，图标自托管于 [`Loon/Icon/`](Loon/Icon/)，最低 Loon 3.5.1。

去广告：

- [微博](Loon/weibo.lpx) — 开屏、信息流、发现、详情、评论与个人页广告，兼容轻享版（[文档](Loon/Docs/weibo.md)）
- [小红书](Loon/xiaohognshu.lpx) — 开屏、信息流、搜索、详情与评论区广告
- [哔哩哔哩](Loon/bilibili.lpx) — 开屏、信息流、搜索、直播与评论区广告，Actions 定时同步上游（[文档](Loon/Docs/bilibili.md)）
- [YouTube](Loon/YouTube.lpx) — 播放、信息流与搜索广告，双语字幕、底栏控制、频道屏蔽（[文档](Loon/Docs/youtube.md)）
- [Spotify](Loon/Spotify.lpx) — 音频广告与推广，适配 9.1.98+，未真机验证（[文档](Loon/Docs/spotify.md)）
- [小宇宙](Loon/XiaoYuZhou.lpx) — 开屏、首页与搜索推广、会员引导、相关与播放列表推荐
- [闲鱼](Loon/Xianyu_remove_ads.lpx) — 开屏、首页、搜索、详情及我的页推广，未真机验证（[文档](Loon/Docs/xianyu.md)）
- [高德地图](Loon/Amap_remove_ads.lpx) — 开屏、信息流、搜索、打车页优惠券活动、地点详情推广（[文档](Loon/Docs/amap.md)）
- [航旅纵横](Loon/umetrip.plugin) — 开屏、首页、个人页与行程页推广（[文档](Loon/Docs/umetrip.md)）
- [好轻](Loon/Haoqing_remove_ads.lpx) — 开屏、轮播、商品推荐、悬浮推广、免费领会员活动、轻享付费入口（[文档](Loon/Docs/haoqing.md)）
- [悬浮时钟](Loon/FloatingClock_remove_ads.lpx) — 拦截第三方广告服务，清空抢购事件；域名规则影响其他 App（[文档](Loon/Docs/floating-clock.md)）

其他：

- [捷停车签到](Loon/JTC_checkin.lpx) — 每日签到与浏览任务，抓取后建议关闭 `capture`
- [Google 搜索重定向](Loon/GoogleRedirect.lpx) — 地区域名跳转至 `www.google.com`（[文档](Loon/Docs/google-redirect.md)）
- [Fine Pro](Loon/FinePro.lpx) — 修改订阅信息响应，引用上游脚本

Raw 链接格式：`https://raw.githubusercontent.com/Jarv1s0/Logic/master/Loon/<插件文件名>`

## 说明

- 接口和灰度实验会变动，离线检查不能替代真机验证；标注「未真机验证」的插件请自行评估。
- 修改本地响应中的订阅或会员字段不代表获得服务端权益。
- 部分插件包含非广告调整或域名拦截，可能影响其他应用，启用前先看对应文档。
- 仓库无统一许可证；哔哩哔哩与航旅纵横为 GPL-3.0，YouTube 来源见 [SOURCE.md](Loon/Script/YouTube/SOURCE.md)，转载或修改请保留署名。
