# 小红书净化增强

- 插件：[`xiaohognshu.lpx`](../xiaohognshu.lpx)，要求 Loon 3.5.1(983) 或更高，启用 MitM 并信任证书。
- [安装直链](https://raw.githubusercontent.com/Jarv1s0/Logic/master/Loon/xiaohognshu.lpx)。

## 处理范围

- 开屏：清理开屏配置中的广告
- 信息流：移除首页、本地、关注流中的广告与推广笔记
- 搜索：清理搜索横幅、热搜与联想中的推广
- 详情与评论：移除详情页挂件广告和评论区广告
- 其他：拒绝广告素材、营销弹窗、惊喜盒子等接口及秒针等第三方跟踪域名；含图片/视频去水印与下载增强

参数 `xhs_enable` 为脚本总开关，默认开启。域名规则（`miaozhen.com` 等）对其他 App 也生效。
