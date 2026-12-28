<div align="center">

# Logic

**Mihomo 覆写配置 · Loon 插件**

个人自用维护，规则以真机抓包为准，尽量只动广告、不动功能。

</div>

---

## 📦 Mihomo / Clash 覆写

> 只做覆写，不含节点。先导入自己的订阅，再在「覆写 / 脚本」入口加载。

| 配置 | 形式 | 策略组 | 特点 |
| :--- | :--- | :--- | :--- |
| [Overwrite.js](Clash/configs/Overwrite.js) | JS 脚本 | 动态 | 按可用地区数自动切换单组 / 多组；含个人域名与 Windows 进程规则 |
| [Overwrite.yaml](Clash/configs/Overwrite.yaml) | YAML | 多组 | `Proxy` / `Google` / `AI` / `Games` / `GitHub` / `Telegram` / `Fallback` + 地区组 |
| [OneOverwrite.yaml](Clash/configs/OneOverwrite.yaml) | YAML | 单组 | 仅 `Proxy` 一组，适合轻量使用 |

<details>
<summary>Raw 地址与使用说明</summary>

```text
https://raw.githubusercontent.com/Jarv1s0/Logic/master/Clash/configs/Overwrite.js
https://raw.githubusercontent.com/Jarv1s0/Logic/master/Clash/configs/Overwrite.yaml
https://raw.githubusercontent.com/Jarv1s0/Logic/master/Clash/configs/OneOverwrite.yaml
```

1. 在客户端先导入自己的节点或订阅。
2. 在**覆写 / 脚本**入口加载对应文件，不要当作完整配置直接运行。
3. 合并后核对 TUN、局域网访问及个人规则，再启用代理。

三份配置默认开启 TUN、Fake-IP DNS 和局域网访问，不含节点与 `proxy-providers`；`YouTube` 已合并进 `Google` 组，未命中流量交给 `Proxy`。两份 YAML 的 DNS 段使用 `dns!` 键，需确认客户端支持该覆写语法；`Overwrite.js` 直接覆盖 `config.dns`。

</details>

## 🧩 Loon 插件

> 复制 Raw 链接到 Loon 插件管理中添加并启用；需要改写响应的插件必须开启 MitM 并信任证书。
> 所有插件使用新版 [Rewrite](https://nsloon.app/docs/Rewrite/rewrite_v2) / [Script](https://nsloon.app/docs/Script/script_v2) 语法，图标自托管于 [`Loon/Icon/`](Loon/Icon/)。

### 去广告

| 插件 | 处理范围 | 说明 |
| :--- | :--- | :--- |
| [微博](Loon/weibo.lpx) | 开屏、信息流、发现、详情、评论与个人页广告；兼容轻享版，保留评论气泡与会员装饰 | [文档](Loon/Docs/weibo.md) |
| [小红书](Loon/xiaohognshu.lpx) | 开屏、信息流、搜索、详情与评论区广告 | 参数见插件头部 |
| [哔哩哔哩](Loon/bilibili.lpx) | 开屏、信息流、搜索、直播与评论区广告，首页及导航调整 | [文档](Loon/Docs/bilibili.md) · Actions 同步上游 |
| [YouTube](Loon/YouTube.lpx) | 播放、信息流与搜索广告，双语字幕、底栏控制、频道屏蔽 | [文档](Loon/Docs/youtube.md) |
| [Spotify](Loon/Spotify.lpx) | 音频广告、首页、搜索及播放页推广（适配 9.1.98+） | [文档](Loon/Docs/spotify.md) · 未真机验证 |
| [小宇宙](Loon/XiaoYuZhou.lpx) | 开屏、搜索与首页推广、会员引导与运营活动、相关与播放列表推荐、推送授权引导 | ✅ 2026-12-28 真机验证 |
| [闲鱼](Loon/Xianyu_remove_ads.lpx) | 开屏、广告视频、首页、搜索、详情及我的页推广 | [文档](Loon/Docs/xianyu.md) · 未真机验证 |
| [高德地图](Loon/Amap_remove_ads.lpx) | 开屏、信息流、搜索、打车页优惠券活动、地点详情推广 | [文档](Loon/Docs/amap.md) · ✅ 2026-12-28 真机验证 |
| [航旅纵横](Loon/umetrip.plugin) | 开屏、首页、个人页与行程页推广 | [文档](Loon/Docs/umetrip.md) |
| [好轻](Loon/Haoqing_remove_ads.lpx) | 开屏、轮播、横幅、商品推荐、悬浮推广、免费领会员活动、轻享付费入口 | [文档](Loon/Docs/haoqing.md) · ✅ 2026-12-28 真机验证 |
| [悬浮时钟](Loon/FloatingClock_remove_ads.lpx) | 拦截推啊、Sigmob、1rtb、Tobid、字节、腾讯优量汇等广告服务，清空抢购事件 | [文档](Loon/Docs/floating-clock.md) · 域名规则影响其他 App |

### 工具与其他

| 插件 | 说明 |
| :--- | :--- |
| [捷停车签到](Loon/JTC_checkin.lpx) | 每日 08:32 签到、浏览找优惠与车位优选，默认关闭看视频；脚本 [jtc.js](Loon/Script/JTC/jtc.js)，抓取后建议关闭 `capture` |
| [Google 搜索重定向](Loon/GoogleRedirect.lpx) | 将指定 Google 地区域名的首页与搜索入口跳转至 `www.google.com`；[文档](Loon/Docs/google-redirect.md) |
| [Fine Pro](Loon/FinePro.lpx) | 修改订阅信息响应；直接引用上游脚本，内容随上游变动 |

<details>
<summary>全部 Raw 安装链接</summary>

```text
微博          https://raw.githubusercontent.com/Jarv1s0/Logic/master/Loon/weibo.lpx
小红书        https://raw.githubusercontent.com/Jarv1s0/Logic/master/Loon/xiaohognshu.lpx
哔哩哔哩      https://raw.githubusercontent.com/Jarv1s0/Logic/master/Loon/bilibili.lpx
YouTube       https://raw.githubusercontent.com/Jarv1s0/Logic/master/Loon/YouTube.lpx
Spotify       https://raw.githubusercontent.com/Jarv1s0/Logic/master/Loon/Spotify.lpx
小宇宙        https://raw.githubusercontent.com/Jarv1s0/Logic/master/Loon/XiaoYuZhou.lpx
闲鱼          https://raw.githubusercontent.com/Jarv1s0/Logic/master/Loon/Xianyu_remove_ads.lpx
高德地图      https://raw.githubusercontent.com/Jarv1s0/Logic/master/Loon/Amap_remove_ads.lpx
航旅纵横      https://raw.githubusercontent.com/Jarv1s0/Logic/master/Loon/umetrip.plugin
好轻          https://raw.githubusercontent.com/Jarv1s0/Logic/master/Loon/Haoqing_remove_ads.lpx
悬浮时钟      https://raw.githubusercontent.com/Jarv1s0/Logic/master/Loon/FloatingClock_remove_ads.lpx
捷停车签到    https://raw.githubusercontent.com/Jarv1s0/Logic/master/Loon/JTC_checkin.lpx
Google 重定向 https://raw.githubusercontent.com/Jarv1s0/Logic/master/Loon/GoogleRedirect.lpx
Fine Pro      https://raw.githubusercontent.com/Jarv1s0/Logic/master/Loon/FinePro.lpx
```

最低 Loon 版本：多数插件 3.5.1 (983)；哔哩哔哩 3.5.1 (992)；小宇宙、闲鱼、好轻、悬浮时钟、Google 重定向 3.5.1 (998)。

</details>

## 🗂️ 目录结构

```text
Clash/configs/   Mihomo 覆写脚本与 YAML 配置
Loon/            Loon 插件入口（.lpx / .plugin）
Loon/Script/     插件配套脚本与离线测试
Loon/Docs/       各插件功能、参数与验证说明
Loon/Icon/       插件图标（自托管）
scripts/         仓库维护脚本（上游同步、离线测试）
```

## ⚠️ 使用边界

- 应用接口和灰度实验会变动，离线检查不能替代真机验证；标注「未真机验证」的插件请自行评估。
- 修改本地响应中的订阅或会员字段不代表获得服务端权益；Spotify 的下载、音质和 Jam 等能力仍由服务端决定。
- 部分插件包含非广告功能调整或域名拦截，可能影响其他应用；启用前建议先看对应文档。
- B 站插件通过 [sync-bilibili.yml](.github/workflows/sync-bilibili.yml) 定时检查上游并尝试三方合并。

## 📄 来源与许可

仓库根目录没有统一许可证，不能把全部文件视为 MIT 授权；第三方来源与署名见各插件头部、文档及脚本说明：

- 哔哩哔哩插件及上游文件（GPL-3.0）：[LICENSE](Loon/Script/Bilibili/LICENSE)
- 航旅纵横插件及脚本（GPL-3.0）：[LICENSE](Loon/Script/Umetrip/LICENSE)
- YouTube 来源与许可：[SOURCE.md](Loon/Script/YouTube/SOURCE.md)、[licenses](Loon/Script/YouTube/licenses/)

转载或修改请保留对应署名，并遵守各文件适用的许可证。
