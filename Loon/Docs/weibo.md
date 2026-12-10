# 微博响应净化

[插件](../weibo.lpx) 只有一个配置文件，全部响应（官方主版与轻享版）都由唯一运行 JS [weibo_feed.js](../Script/Weibo/weibo_feed.js) 处理。测试保留在独立的 `tests/` 目录，不属于运行依赖；无需安装其他微博脚本。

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

在 Loon 插件设置中只保留以下五项，默认全部开启；未设置旧配置时，原有净化行为保持不变，并增加任务红包和装饰清理：

| 参数 | 界面名称 | 范围 |
| --- | --- | --- |
| `simpleMode` | 界面精简 | 隐藏首页头像提示、红点、消息汇总数字、帖子 AI 入口、视频结束动作；清理帖子背景、评论气泡与会员推广按钮及头像装饰，保留认证与会员身份 |
| `hideRecommendations` | 隐藏推荐卡 | 清理已识别的首页超话/视频推荐卡、详情推荐卡和“我”页推荐卡；不隐藏首页“推荐”频道 |
| `hideVoteEntry` | 隐藏投票入口 | 隐藏 AI 话题投票和视频投票入口及相关显示实验；不删除正常投票微博、不影响发帖投票 |
| `hideRewards` | 屏蔽任务红包 | 隐藏点赞任务奖励负载、关联弹窗、红包按钮自定义图标与动画、任务中心弹层及指定任务账号通知；保留点赞、签到、任务、余额与提现结果 |
| `homeAutoRefresh` | 首页自动刷新 | 仅设置 `p_feed_home_auto_refresh_ea1`，保留字段类型；不改其他刷新间隔 |

参数优先级：**默认值 → 兼容旧 `mainConfig` → 有效原生参数逐项覆盖**。`simpleMode` 统一控制旧的 `hideHomeTabAvatar`、`hideHomeTabRedDot`、`hideMessageTabNumber`、`hideFeedAiButton`、`hidePlaybackCompletionActions`；未传此参数时，旧的五个独立布尔值继续生效。旧 `homeAutoRefresh: null` 仍表示保持原值，但有效原生参数可以覆盖它。

支持 Loon 对象参数、JSON 对象字符串及 `key=value&key=value` 字符串；布尔值、`1/0` 和对应字符串均可，字符串忽略大小写和首尾空格。缺失、空值、未展开占位符、损坏参数或未知键不会误判为开启/关闭；无效项回退到原配置，重复键以末项为准。只读旧设置，不写入或迁移 `mainConfig`，不注入 App 设置页。

## 新增任务红包与界面清理

- 点赞接口 `/2/like/set_like` 只清理已识别的任务、红包与激励附属字段；只有存在任务奖励结构时才清理关联 `popup/dialog/alert/float_info`，保留普通提示、点赞状态、互动计数、错误码和正文。
- 通过 `client/abserver_list.value` 与 `client/get_grayfeature.ab_data` 的精确灰度键关闭 `p_feed_vip_like_anim_enable`、`p_feed_push_taskrewards_like_enable`、`p_feed_attitude_bar_show_reward_enable`、`p_feed_content_show_reward_guide_enable`；`p_push_layer_reward_enable` 的字符串实验分组置空，布尔/数字开关按原类型关闭。不修改灰度版本号，不使用全局红包关键字正则。
- 本条和转发的 `like_video_animation`、`action_button_icon_dic` 以及奖励展示字段移除，恢复客户端默认点赞样式；`alchemy_params.ug_red_envelope` 按原类型关闭。详情扩展和视频附属红包同样处理，保留视频地址。
- `/2/checkin/popup`、`info`、`list`、`stream` 仅隐藏已有 `show/show_time` 和已知弹层；`m.weibo.cn/c/checkin/ug/v2/signin/signin` 仅清理已知活动/回归红包弹层。**不接管 `checkin/add`、`checkin/reward`、`ug/task/complete` 等写入接口，不伪造任务成功或清空余额。** 原有 `checkin/show` 定向净化继续保留。
- 消息任务推广仅按上游识别的官方任务账号 ID 精确过滤，不按“领取奖励”等正文关键词删除普通消息。
- 评论列表（包括 `data` 数组、`comments`、`hot_comments` 和 `reply_comment`）清理已知装饰字段，不改评论内容、分页、用户名、认证、会员等级及关注资料；不按 AI 账号昵称删除正常评论。
- 界面精简同时清理已知 AI 预载/提问入口及精确灰度键；不拦截普通私信，也不整块删除含点赞/评论按钮的底栏。

## 来源与许可证

2026-12-10 只读审阅了 [Hey-sayiwanna/Surge-Modules](https://github.com/Hey-sayiwanna/Surge-Modules) 的 [WeiboPure.plugin](https://github.com/Hey-sayiwanna/Surge-Modules/blob/main/WeiboPure.plugin) 和 [WeiboPure.v23.js](https://github.com/Hey-sayiwanna/Surge-Modules/blob/main/Weibo/WeiboPure.v23.js)。核验时主分支为 `fea4ee72cee25a78cb091d736290b4afe9c2a1e6`，GitHub 仓库 API 的 `license` 为 `null`，递归目录无 LICENSE/COPYING/NOTICE 授权文件，README 版权声明未授予明确开源许可。

因此本仓库**未复制、内置或加载其脚本代码**；仅参考其描述的接口行为与字段，基于 Logic 原有统一处理器独立实现，并用虚构合成数据测试。此说明不是上游授权声明。未引入其会员身份伪造、宽泛任务写入拒绝、按正文过滤投票整帖、广域直连或大范围灰度正则替换。

## 维护边界

- 仅处理已识别的广告结构，未知字段和结构默认透传
- 国内版统一处理 43 个业务入口（含更多功能与任务中心）和 3 个开屏入口；不改写请求或 `networktype`
- 仅对 `weibo.cn`、`weibo.com`、`weibocdn.com` 配置直连；`weibo.cn/com` 的 QUIC 拒绝规则排在直连之前，以回退 HTTP/2 并保障 MitM；未加入 `connect.qq.com`、`sina.cn` 等广域直连
- 仅维护官方主版，兼容轻享版；二者共用唯一运行文件，不注入设置入口、Env 框架或 `eval` 分派
- 五项原生参数的名称、默认值和主版行为不变；不改变轻享版六项净化行为，自动刷新仍作为明确用户偏好保留
- 轻享版沿用 `weibointl.api.weibo.cn/com` 的 `portal.php`，保留 `open_app`、`get_searching_info`、`search_topic`、`get_coopen_ads`、`trends`、`user_center` 六项 action：清理开屏/横幅、趋势和会员卡推广，移除搜索默认词、置顶热搜及 feed 热搜，同时保留正常词与导航结构；不另设或宣称支持其他独立版本
- 会员促销横幅、推广卡和已识别装饰属于界面净化，继续清理；用户会员等级、认证、身份及权限不伪造、不解锁
- 仅读取上述基础净化兼容开关和原生参数，不再读取旧皮肤配置；不写其他插件设置，不发起额外网络请求
- 所有分支非 JSON、非对象及未知响应均安全透传，处理失败回退原正文且仅结束一次
- 需启用 MitM

## 本次移除范围

- 删除 `tabSkin`、`skinPreview`、`appIcons` 三个路由和全部处理，以及 lpx 对应三条响应规则。`/2/!/client/light_skin` 不再设置 `canUse`；`/littleskin/preview` 不再开放 `skin_info.status`；`/aj/appicon/list` 不再改写 `cardType/tag`。
- 删除 `mainConfig.tabIconVersion`、`mainConfig.tabIconPath` 的读取及版本/下载地址替换；仅保留仍在使用的基础净化开关兼容，不写入、不删除用户原有存储。
- 删除仅为已停用旧脚本样本保留、当前 lpx 不可达的七个业务死路由：`/2/video/tiny_stream_video_list`、`/2/video/tiny_stream_mid_detail`、`/2/statuses/video_mixtimeline`、`/2/guest/timeline`、`/2/guest/statuses_unread_hot_timeline`、`/2/statuses/unread_topic_timeline`、`/2/statuses/container_detail_mix`，以及旧开屏 `/v1/ad/preload`。
- 同时删除 `legacyVideo/legacyHome/legacyTopic` 分派、旧视频 `video_info` 专属删字段和旧超话按 `follow` 按钮过滤逻辑；这些接口现在不匹配插件且响应逐字透传，不以删除断言代替验证。
- 现行主版广告净化、开屏 v2/v3、任务红包、会员促销与装饰净化、轻享版六 action、直连/QUIC 规则和五项开关全部保留。`video/home_channels` 是当前 lpx 可达接口，其未知频道透传边界仍保留。

轻享版命名核验：2026-12-10 只读核对上述上游 `WeiboPure.plugin` 描述，明确标注“微博轻享版”，且其轻享版入口继续使用 `weibointl.api` 域名。因此保留现有六 action 实际兼容并将处理函数命名为 `cleanLite`，不因域名含 `intl` 误删；未引入上游图标解锁、身份伪造或额外设置功能。此核验只确认命名和入口对应关系，不等同于本机真机全场景验证。

## 验证

```powershell
# 推荐：全部离线回归与所有 JS/CJS 语法检查（含合成 HAR）
node Loon/Script/Weibo/tests/run.cjs
# 也可逐套运行
node --check Loon/Script/Weibo/weibo_feed.js
node Loon/Script/Weibo/tests/regression.cjs
node Loon/Script/Weibo/tests/feed.cjs
node Loon/Script/Weibo/tests/cleanup.cjs
node Loon/Script/Weibo/tests/notice-profile.cjs
node Loon/Script/Weibo/tests/detail-profile.cjs
node Loon/Script/Weibo/tests/configuration.cjs
node Loon/Script/Weibo/tests/rewards.cjs
node Loon/Script/Weibo/tests/single-runtime.cjs
node Loon/Script/Weibo/tests/har-options.cjs
# 可选：默认强净化在本地HAR上的正文、身份、计数、分页及幂等不变量
node Loon/Script/Weibo/tests/har-default.cjs <本地HAR路径>
# 可选：回放本地 HAR 中的详情广告、评论及资料头部领会员横幅
node Loon/Script/Weibo/tests/detail-profile.cjs <本地HAR路径>
# 可选：用当前 HEAD 运行同一组合成详情广告与会员横幅测试
node Loon/Script/Weibo/tests/detail-profile.cjs --baseline
# 可选：回放本地 HAR 中的真实发现页响应（HAR 必须包含发现接口）
node Loon/Script/Weibo/tests/har-replay.cjs <本地HAR路径>
# 可选：回放本地 HAR 中的浮窗、评论提示和投票响应
node Loon/Script/Weibo/tests/cleanup.cjs <本地HAR路径>
# 可选：回放本地 HAR 中的动态和个人页广告响应
node Loon/Script/Weibo/tests/notice-profile.cjs <本地HAR路径>
```

HAR 回放验证响应结构和正常内容保留；手机界面的实际隐藏效果需真机验证。旧 `cleanup.cjs` / `detail-profile.cjs` 的 HAR 分支显式关闭本次新增装饰与奖励处理，继续逐字检查原有目标；默认强净化另由 `har-default.cjs` 验证内容、身份、计数、分页及幂等不变量，具体新增字段由合成测试逐类断言。

本次清理验证：9 套离线回归共 146 项通过，并通过所有 JS/CJS 语法检查及 `git diff --check`。旧解锁断言已替换为不拦截和逐字透传断言；七个业务死路由和旧开屏 v1 也实际验证不匹配 lpx 且原样返回。`single-runtime.cjs` 12 项覆盖全部 7 条响应规则使用同一个缓存版本 URL、轻享版六 action 在 cn/com 的精确入口、皮肤图标及相邻接口的权限/身份透传、旧皮肤配置无效且字段不再读取、基础净化开关仍有效、主版广告正常移除但不伪造身份、五开关隔离、非 JSON 安全回退、单次结束、幂等以及无网络/无写配置。`har-options.cjs` 在临时目录生成纯虚构 HAR，实际执行全部 5 个可选 HAR 回放分支；不使用或保存个人抓包。

上一轮已记录的本地个人 HAR 只读复验（本次未重新读取）：默认回放 17 份 JSON 响应、16 份有改写、0 份不变量失败；详情广告/会员横幅精确回放移除 2 张广告和 2 个横幅，并保留 3 份评论响应。该 HAR 不覆盖发现接口，也缺少旧浮窗/投票和动态全覆盖用例，故 `har-replay.cjs`、`cleanup.cjs <HAR>` 与 `notice-profile.cjs <HAR>` 的真实样本完整覆盖仍不满足，不能宣称这些真实场景已通过；其可选代码路径已通过前述纯合成 HAR 验证。真机界面及服务端实验变化仍需设备验证。未输出或提交个人 HAR 正文、Cookie 或凭证；未复制外部上游代码。
