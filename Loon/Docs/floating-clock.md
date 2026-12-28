# 悬浮时钟去广告

- 插件：[`FloatingClock_remove_ads.lpx`](../FloatingClock_remove_ads.lpx)，最低要求 Loon `3.5.1(998)`，本地导入并启用。清空抢购事件需启用 MitM，仅域名拦截不需要。

## 处理范围

拒绝以下广告服务主机：

- `s.tuia.cn`
- `tm.sigmob.cn`
- `sdk.1rtb.net`
- `c.tobidad.cn`
- `tnc3-alisc1.zijieapi.com`（字节主机名可能轮换，失效时按新抓包更新）
- `tdid.m.qq.com`
- `qumeng-log.yunxish.com`

域名规则对其他 App 使用同一广告 SDK 也生效。清空 `scheduled/featured/list` 用于隐藏首页“抢购事件”入口，会一并清空该接口的热门列表；2026-12-28 真机抓包验证改写生效。
