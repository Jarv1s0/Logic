# 微博响应净化

[插件](../weibo.lpx) 只有一个配置文件，全部响应（官方主版与轻享版）都由唯一运行 JS [weibo.js](../Script/Weibo/weibo.js) 处理。测试保留在独立的 `tests/` 目录，不属于运行依赖；无需安装其他微博脚本。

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
- 移除详情正文与评论间带明确广告标记的 `card` 和 `wboxcard`，识别 `data.is_ad_card` 为 `true`、`1`、`"1"` 或 `data.actionlog.source` 为 `ad`。品牌专区（已观察到 `card_type=8`）若整组只剩被清除的广告，连标题和容器一并移除；混合分组保留普通卡，不按品牌、卡型或按钮文案过滤
- 资料头部 `vipView.itemId` 精确匹配 `vipcenter_out_<数字>_adsystem` 或 `vipcenter_fhy_out_<数字>_adsystem` 时移除整块促销视图，保留 `vipIcon`、会员身份、资料及关注计数；未知会员视图透传

## 配置

在 Loon 插件设置中只保留以下两项，默认全部开启：

| 参数 | 界面名称 | 范围 |
| --- | --- | --- |
| `simpleMode` | 界面精简 | 隐藏首页头像提示、红点、消息汇总数字、帖子 AI 入口及视频结束动作；**保留评论气泡、角标、会员头像装饰及背景**，关闭不影响广告过滤 |
| `homeAutoRefresh` | 首页自动刷新 | 仅设置 `p_feed_home_auto_refresh_ea1`，保留字段类型；不改其他刷新间隔 |

推荐卡、投票入口、任务红包继续按原有定向规则净化，但不再提供开关。旧 `hideRecommendations`、`hideVoteEntry`、`hideRewards` 参数不再读取；即使旧客户端残留 `false`，也不会关闭对应净化。正常微博、评论、会员等级、认证、签到和余额数据仍保留。

参数优先级：**默认值 → 兼容旧 `mainConfig` → 有效原生参数逐项覆盖**。`simpleMode` 统一控制旧的 `hideHomeTabAvatar`、`hideHomeTabRedDot`、`hideMessageTabNumber`、`hideFeedAiButton`、`hidePlaybackCompletionActions`；未传此参数时，旧的五个独立布尔值继续生效。旧 `homeAutoRefresh: null` 仍表示保持原值，但有效原生参数可以覆盖它。

支持 Loon 对象参数、JSON 对象字符串及 `key=value&key=value` 字符串；布尔值、`1/0` 和对应字符串均可，字符串忽略大小写和首尾空格。缺失、空值、未展开占位符、损坏参数或未知键不会误判为开启/关闭；无效项回退到原配置，重复键以末项为准。只读旧设置，不写入或迁移 `mainConfig`，不注入 App 设置页。轻享版另外使用 App 原有极简页面控制以下 15 项本地偏好，不增加 Loon 参数。

## 任务红包与界面清理

- 点赞接口 `/2/like/set_like` 只清理已识别的任务、红包与激励附属字段；只有存在任务奖励结构时才清理关联 `popup/dialog/alert/float_info`，保留普通提示、点赞状态、互动计数、错误码和正文。
- 通过 `client/abserver_list.value` 与 `client/get_grayfeature.ab_data` 的精确灰度键关闭 `p_feed_vip_like_anim_enable`、`p_feed_push_taskrewards_like_enable`、`p_feed_attitude_bar_show_reward_enable`、`p_feed_content_show_reward_guide_enable`；`p_push_layer_reward_enable` 的字符串实验分组置空，布尔/数字开关按原类型关闭。不修改灰度版本号，不使用全局红包关键字正则。
- 本条和转发的 `like_video_animation`、`action_button_icon_dic` 以及奖励展示字段移除，恢复客户端默认点赞样式；`alchemy_params.ug_red_envelope` 按原类型关闭。详情扩展和视频附属红包同样处理，保留视频地址。
- `/2/checkin/popup`、`info`、`list`、`stream` 仅隐藏已有 `show/show_time` 和已知弹层；`m.weibo.cn/c/checkin/ug/v2/signin/signin` 仅清理已知活动/回归红包弹层。**不接管 `checkin/add`、`checkin/reward`、`ug/task/complete` 等写入接口，不伪造任务成功或清空余额。** 原有 `checkin/show` 定向净化继续保留。
- 消息任务推广仅按上游识别的官方任务账号 ID 精确过滤，不按“领取奖励”等正文关键词删除普通消息。
- 评论列表（包括 `data` 数组、`comments`、`hot_comments` 和 `reply_comment`）完整保留评论气泡、会员按钮、角标、头像挂件、背景及用户资料，不受界面精简影响；不按 AI 账号昵称删除正常评论。点赞任务奖励的自定义按钮与红包动画继续清理。
- 界面精简同时清理已知 AI 预载/提问入口及精确灰度键；不拦截普通私信，也不整块删除含点赞/评论按钮的底栏。

## 消息页与 AI 智搜

- 沿用「界面精简」`simpleMode`，不新增 Loon 参数。显式关闭保留下面的发现群、营销通知夹和智搜结构，其他广告、推荐、投票和任务红包功能仍各按原规则运行。没传有效 `simpleMode` 时，消息精简默认开启；智搜遵循旧 `mainConfig.hideFeedAiButton`（未配置则开启）。
- `dp.im.weibo.cn/entrance` 只隐藏发现群跳转和标签；主版 `/2/push/active` 只移除已识别的发现群卡片跳转，不清空消息子导航。`/2/direct_messages/user_list` 按固定系统账号 ID，或精确通知夹名称加机构认证，隐藏钱包、活动、微博小秘书等营销会话入口。普通同名账号、群聊、分页和计数保留；不删除服务端消息，不处理私信收发、群聊或钱包业务。未识别的通知夹不猜测。
- `/2/statuses/container_detail` 与 `/2/video/comment_half_screen` 将已知动态详情底栏切回默认底栏，并移除明确的智搜配置与按钮成员，不整块清掉共用底栏，不按昵称或正文删评论。`/2/searchall` 定向清理智搜菜单和摘要卡，保留普通帖子、用户、标签与分页；轻享版 `open_app` 只收起已下发的智搜标签配置。
- 发现页顶部「问智搜」沿用同一界面精简开关：递归清理头部和频道负载中已识别的 AI 卡（`card_type=236`、`cate_id=647`、`ai_summary` 标识），移除清空后的分组标题；清理 `loadedInfo.searchBarStyleInfo` 搜索框样式配置。保留正常搜索框、热搜、帖子、用户卡、未知频道及分页；不按「问智搜」文字过滤正文。已对照参考插件的发现页处理字段，未复制代码。现有新 HAR 已包含两份发现页响应：标题为 `category=cell/type=picCard`，左图 `20261203_band_ai_title_v5.png` 已绘入彩色图标，右图为 `20261106_finder_new_click.png`，点击路由 `send_from=trending_discover_zhisou`。三项标记同时符合才移除整行标题，图片、智搜点击区域及占位一并删除，不再生成纯文字「微博热搜」；不更改热搜双列布局、普通热搜及其标记，原有推广热搜仍按原规则清理。两份真实响应回放通过，实际显示待真机确认。
- `ai.s.weibo.com/api/chat/pm/preload.json` 仅在 AI 净化开启时按已观察的成功包装本地应答（HTTP 200，`status: 200`、`msg: "success"`、空 `data`），无需转发专用预载。关闭时原请求透传；其他 AI 聊天路径及普通私信不注册请求规则。既有 `ai_may_be_ask_show/generate` 仍在响应阶段处理，仅改写成功回包的对象负载。

## 2026-12-16 推广净化补充

- 参考上游 v28 行为独立实现，未转载脚本。商业圆形图标横排仅处理 `card_type=19`、`finder_channel` 且有广告槽位、广告标记或商业背景的结构；混合横排仅删除带广告标记的图标，普通 19 型模块、`finder_more_channel` 和「我」页宫格保留。商业横排的新结构由合成数据覆盖，现有真实 HAR 验证了更多频道不变。
- 精确响应接口 `/2/!/mi/api/sap` 仅删除带 `promotion.monitor_url` 对象/数组的广告条目，保留正常彩蛋、未知结构及 `requestInterval`。本地 HAR 验证 1 份响应清掉 3 个广告条目。未整域封禁 `brandvideo.biz.weibo.com`，也不拦其他视频内容。
- 详情响应只清空已有 `detailInfo.extend.sharecontent`、`loadedInfo.serviceMap.shareData` 中的 `rp_alert_scheme`、`rp_share_tip`、`rp_passcode`；普通分享、正文、评论及会员装饰保留。不会通过这些字段推断或删除评论。
- 不封任务中心、签到写入和推送长连接，不伪造会员状态，不修改灰度版本号；保留两项无说明开关。上述推广过滤不依赖界面精简开关。
- 本轮 14 套、197 项回归通过；实际 iOS 页面、广告规则变更及缓存效果仍需真机确认。私人 HAR 仅本地内存回放，不提交数据或凭据。

## 来源与许可证

2026-12-10 只读审阅了 [Hey-sayiwanna/Surge-Modules](https://github.com/Hey-sayiwanna/Surge-Modules) 的 [WeiboPure.plugin](https://github.com/Hey-sayiwanna/Surge-Modules/blob/main/WeiboPure.plugin) 和 [WeiboPure.v23.js](https://github.com/Hey-sayiwanna/Surge-Modules/blob/main/Weibo/WeiboPure.v23.js)。核验时主分支为 `fea4ee72cee25a78cb091d736290b4afe9c2a1e6`，GitHub 仓库 API 的 `license` 为 `null`，递归目录无 LICENSE/COPYING/NOTICE 授权文件，README 版权声明未授予明确开源许可。

因此本仓库**未复制、内置或加载其脚本代码**；仅参考其描述的接口行为与字段，基于 Logic 原有统一处理器独立实现，并用虚构合成数据测试。此说明不是上游授权声明。未引入其会员身份伪造、宽泛任务写入拒绝、按正文过滤投票整帖、广域直连或大范围灰度正则替换。

## 维护边界

- 仅处理已识别的广告结构，未知字段和结构默认透传
- 业务、图标与开屏仅处理精确注册入口；普通业务不改写请求或 `networktype`，只有轻享极简设置和独立智搜预载两个本地请求应答入口
- 仅对 `weibo.cn`、`weibo.com`、`weibocdn.com` 配置直连；`weibo.cn/com` 的 QUIC 拒绝规则排在直连之前，以回退 HTTP/2 并保障 MitM；未加入 `connect.qq.com`、`sina.cn` 等广域直连
- 仅维护官方主版，兼容轻享版；二者共用唯一运行文件，不注入设置入口、Env 框架或 `eval` 分派
- 两项原生参数均默认开启；推荐卡、投票入口、任务红包固定净化，不再提供独立开关；轻享版保留既有广告净化和原生极简偏好，自动刷新仍作为明确用户偏好保留
- 轻享版沿用 `weibointl.api.weibo.cn/com` 的 `portal.php`，保留 `open_app`、`get_searching_info`、`search_topic`、`get_coopen_ads`、`trends`、`user_center` 六项 action：清理开屏/横幅、趋势和会员卡推广，移除搜索默认词、置顶热搜及 feed 热搜，同时保留正常词与导航结构；不另设或宣称支持其他独立版本
- 会员促销横幅、推广卡继续清理；评论气泡、角标、头像装饰及背景保留。用户会员等级、认证、身份不伪造；仅本地图标皮肤展示开放，不声称取得服务端权益
- 只读基础净化兼容开关和原生参数，不读取旧皮肤配置；只写独立轻享版极简键，不写其他插件设置，不发起额外网络请求
- 所有分支非 JSON、非对象及未知响应均安全透传，处理失败回退原正文且仅结束一次
- 需启用 MitM

## 轻享版原生极简页面与图标皮肤

本轮最新需求取代此前“删除全部皮肤解锁”的要求。主版仍为主要维护对象，轻享版使用同一 JS，不另列独立版本。

- `portal.php?a=simple` 只对 `data.cards[].items[]` 中白名单 ID 回填数值 `content`，设置条目 `status="10"`，不改未知项。
- 独立持久化键为 `Logic.Weibo.LiteSimple.v1`，默认值为：
  ```json
  {"1":1,"32":1,"5":1,"29":1,"8":0,"2":1,"28":0,"6":1,"7":1,"33":1,"3":1,"9":1,"36":1,"35":1,"25":0}
  ```
- `a=simple_setting` 在**请求阶段本地应答**：URL 解码 `content` 的逗号分隔 `id:value`，仅接受上述 ID 和严格的 `0/1`。合法重复 ID 末值生效，未提供的 ID 保留；任一非法项则整次拒绝。仅持久化返回 `true` 后回本地 HTTP 200 / `retcode=0`；缺参、编码错误或写失败返回本地 503 / 非零码，**不把设置发送给服务端，也不伪造写成功**。JS 另保留响应阶段兼容处理，但当前插件只为此 action 注册请求规则。
- `open_app` 的首页推荐由 1 控制；趋势入口由 29/8/2/28/6/7 的 OR 控制；文娱 3、同城 9、消息趋势 35 控制对应已有协议展示字段；25 关闭时清空现有助手名称/URL数组。开启原生极简与更换图标入口，不改会员等级、到期时间、认证、计数、PDF 或原图下载权限。
- `discover_all` 对应 `trends=33`、`native_topic=32`、`native_tl=5`。`trends` 对应 `user_footprint=29`、`banner=8`、`discover=2`、`profile_accessrecord=28`、`topics=6`、`native_content=7`，移除关闭项时同步过滤 `order`；33/3/9/36 全关闭才隐藏搜索块。横幅广告无论偏好均清理，未知模块、正常内容及分页保留。15 项均可保存和读回；**36（热搜分类）目前仅参与搜索块整体显隐的组合判定，尚未实现单独分类筛选**：已注册接口缺少明确分类列表/标题结构的真实样本，不猜测字段或扩大未知 action；因此不能宣称 15 项都有完整独立 UI 效果。
- 轻享图标仅处理显式列举的 `appicon/iconstyle/icon/skin` 读取 action，且节点须有 `icon_id/icon_name`；沿 `card/cards/items/list/icons/data` 容器递归。图标节点为可选 `status=0`，清已有 `forbidden/need_vip/lock/is_lock` 并开放已有 `have`，不等同于设置条目的 `status="10"`。不遍历 `user/vip_info`，不伪造动作 retcode，不拦截 `icon_delete` 等写动作。动作名尚无本机真实 HAR 验证，不做上游的任意包含 icon/skin 宽匹配。
- 主版只读接口：api/mapi 的 `/2/!/client/light_skin` 设置 `data.canUse=1`；`new.vip.weibo.cn/com` 的 `/aj/appicon/list` 修改现有 `cardType=2`，`/aj/iconstyle/list` 设置 `have=true`，`/littleskin/preview` 设置现有 `skin_info.status=1`。相邻路径不拦截，不改用户身份或客户端版本/下载地址。
- 不恢复 `tabIconVersion/tabIconPath`，不恢复七个业务死路由及其旧分派。开屏的版本路径由下节说明。
- 首页 `allgroups/v2` 保留完整 `homeFeed/homeHot`，不靠删推荐页实现隐藏，避免轻享版关注空白；`c=weicoabroad` 时连默认分组和子分组排序也逐字保留，主版仍默认最新微博。

## 双端开屏预下载订单

- 精确处理 `bootpreload.uve.weibo.com/v<数字>/ad/preload`、`sdkapp.uve.weibo.com/interface/sdk/sdkad.php`、`wbapp.uve.weibo.com/preload/get_ad` 和 `/wbapplua/wbpullad.lua`，继续保留已有 `bootrealtime.../v3/ad/realtime`。数字版本含 v1 是最新开屏要求，不代表恢复旧业务死路由。
- 清空存在且为数组的 `ads`、`ads.creatives`、`cached_ad.ads`；保留其他配置、缓存元信息、用户、正文、计数和分页。这里清的是响应携带的缓存广告订单，不承诺删除 App 已落盘的历史广告文件。
- 保留已有间隔类型，并只将有效非负 `last_ad_show_interval/background_delay_display_time/lastAdShow_delay_display_time` 延长到至少 86400 秒，不缩短已有更长间隔。预下载识别到订单且缺少 `last_ad_show_interval` 时补入 86400，以维持既有行为。不修改定位权限和无关网络超时。
- SDK 支持完整 JSON 对象，或严格的 `[空白]JSON对象[空白]OK[空白]` 包装；改写时保留包装前空白及完整尾部。不会从任意文本找花括号截取；JSONP、未知前后缀、多 JSON、非对象和解析失败逐字透传，处理仅结束一次。非 SDK 不接受 OK 包装。
- 每条规则有结尾边界且使用对应主机；相邻路径、错误主机不拦截。现有 `*.weibo.cn, *.weibo.com` MITM 覆盖全部入口，不额外扩大 MITM。保留 QUIC 回退和正常业务直连。

## 验证

```powershell
# 推荐：全部离线回归与所有 JS/CJS 语法检查（含合成 HAR）
node Loon/Script/Weibo/tests/run.cjs
# 也可逐套运行
node --check Loon/Script/Weibo/weibo.js
node Loon/Script/Weibo/tests/regression.cjs
node Loon/Script/Weibo/tests/feed.cjs
node Loon/Script/Weibo/tests/cleanup.cjs
node Loon/Script/Weibo/tests/notice-profile.cjs
node Loon/Script/Weibo/tests/detail-profile.cjs
node Loon/Script/Weibo/tests/configuration.cjs
node Loon/Script/Weibo/tests/rewards.cjs
node Loon/Script/Weibo/tests/single-runtime.cjs
node Loon/Script/Weibo/tests/har-options.cjs
node Loon/Script/Weibo/tests/lite-settings.cjs
node Loon/Script/Weibo/tests/boot-orders.cjs
node Loon/Script/Weibo/tests/message-ai.cjs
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
# 可选：回放发现页图片标题、智搜点击入口与热搜保留
node Loon/Script/Weibo/tests/hotsearch-title.cjs <本地HAR路径>
# 可选：回放本地 HAR 中的动态和个人页广告响应
node Loon/Script/Weibo/tests/notice-profile.cjs <本地HAR路径>
```

HAR 回放验证响应结构和正常内容保留；手机界面的实际隐藏效果需真机验证。`detail-profile.cjs` 可回放品牌专区广告：读取 `_loonOriginal` 优先，验证广告卡和空广告分组移除、普通评论及正文作者保留；`har-default.cjs` 额外核对默认参数下正文、身份、计数、分页及幂等不变量。私密 HAR 仅在本地内存回放，不提交原文件或提取出的响应。

本轮验证：`tests/run.cjs` 全部 **13 套、189 项**通过，含两项开关、永久净化、气泡及会员装饰保留、品牌专区广告、混合分组和发现页智搜新增 3 项回归；所有 JS/CJS 语法检查与 `git diff --check` 通过。2026-12-10 用户提供的 HAR 本地回放：移除 1 组品牌专区广告，检查 1 份评论响应；8 份目标 JSON 响应的正文、身份、计数、分页及幂等不变量全部通过。Loon 本地请求响应使用数值 `status:200`（与本仓库既有 Loon 请求应答形式一致），仍需真机确认当前客户端页面反馈。

离线固定回归使用纯虚构数据；用户 HAR 仅按需本地回放，不提交个人 HAR、Cookie、token，也不输出私人正文或请求参数。广告/正文/身份/计数/分页不变量及合成 HAR 分支保留。真机原生极简页面、图标接口 action 名、服务端校验及实验变化仍需设备验证；本地展示开放不承诺服务端授权或会员权益。上游无明确许可证，仅依据接口行为独立实现，未复制代码表达。

新 HAR 另确认 2 份发现页的图片标题改写、智搜点击入口删除及普通热搜保留；18 份目标 JSON 响应中 13 份改写，正文、身份、计数、分页及幂等不变量零失败。消息页、半屏评论和搜索智搜的实际显示仍需真机确认。
