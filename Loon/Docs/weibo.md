# 微博响应净化

[插件](../weibo.lpx) 用于国内版微博去广告与开屏净化，响应由 [weibo_feed.js](../Script/Weibo/weibo_feed.js) 处理。

## 功能

- 首页、发现页、搜索、视频、详情、评论及个人页的广告与推广清理，保留正常内容和分页
- 隐藏首页及详情的帖子车型推广标签、详情页的“大家都在搜”、行内分享与赞赏栏及店铺热卖卡
- 移除“我”页的“为你推荐”和资料头部会员促销视图，以及消息「动态」里的广告、“荐读”和“粉丝头条”；双十一会员广告随动态卡移除
- 清除未读接口中已识别的借款、理财、红包和会员装扮推广红点；保留私信、互动、订单和混合动态计数
- 清理“更多功能”里的钱包广告、借款额度推广及已识别的活动和购物推广，保留钱包和常用功能
- 开屏与推送广告清理
- 顶部分组保留“全部关注”和“超话社区”，并优先选择“最新微博”
- 关闭首页左上角超话的入口实验，隐藏首页右上角已识别的签到红包入口；保留发帖按钮和普通分组
- 移除首页“点击激活”所属的已识别红包、广告和活动浮窗及强制展示配置，保留普通消息、直播与未知浮窗
- 整张移除详情评论区的提示卡，避免只删提示文字后残留空白条；清理本条和转发微博的 AI 话题投票入口及视频投票显示标记
- 移除详情正文与评论间 `category=card` 且 `data.is_ad_card` 明确为 `true`、`1` 或 `"1"` 的广告卡（已观察到 `card_type=222`）；不按卡片类型或正文关键词整类过滤
- 资料头部 `vipView.itemId` 精确匹配 `vipcenter_out_<数字>_adsystem` 或 `vipcenter_fhy_out_<数字>_adsystem` 时移除整块促销视图，保留 `vipIcon`、会员身份、资料及关注计数；未知会员视图透传

## 配置

读取已有 `mainConfig` 中的以下开关，默认均为 `true`：

`homeAutoRefresh`、`hideHomeTabAvatar`、`hideHomeTabRedDot`、`hideMessageTabNumber`、`hideFeedAiButton`、`hidePlaybackCompletionActions`

自动刷新允许 `null` 表示保持响应原值；其他键不参与处理。

## 维护边界

- 仅处理已识别的广告结构，未知字段和结构默认透传
- 国内版处理 35 个业务接口和 3 个开屏入口，不改写请求或网络类型
- 国际版、皮肤和图标使用各自独立脚本；历史 `weibo_main.js`、`weibo_ads.js`、`weibo_launch.js` 不再加载
- 仅读取上述开关，不读写其他插件的设置，不发起额外网络请求
- 需启用 MitM

## 验证

```powershell
node --check Loon/Script/Weibo/weibo_feed.js
node Loon/Script/Weibo/tests/regression.cjs
node Loon/Script/Weibo/tests/feed.cjs
node Loon/Script/Weibo/tests/cleanup.cjs
node Loon/Script/Weibo/tests/notice-profile.cjs
node Loon/Script/Weibo/tests/detail-profile.cjs
# 可选：回放本地 HAR 中的详情广告、评论及资料头部领会员横幅
node Loon/Script/Weibo/tests/detail-profile.cjs <本地HAR路径>
# 可选：重现当前 HEAD 在合成详情广告与 fhy 会员横幅样本上的遗漏（修复提交前预期失败）
node Loon/Script/Weibo/tests/detail-profile.cjs --baseline
# 可选：回放本地 HAR 中的真实发现页响应（HAR 必须包含发现接口）
node Loon/Script/Weibo/tests/har-replay.cjs <本地HAR路径>
# 可选：回放本地 HAR 中的浮窗、评论提示和投票响应
node Loon/Script/Weibo/tests/cleanup.cjs <本地HAR路径>
# 可选：回放本地 HAR 中的动态和个人页广告响应
node Loon/Script/Weibo/tests/notice-profile.cjs <本地HAR路径>
```

HAR 回放验证响应结构和正常内容保留；手机界面的实际隐藏效果需真机验证。
