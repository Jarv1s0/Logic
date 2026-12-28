# 捷停车签到

- 插件：[`JTC_checkin.lpx`](../JTC_checkin.lpx)，要求 Loon 3.5.1(998) 或更高，启用 MitM 并信任证书。
- [安装直链](https://raw.githubusercontent.com/Jarv1s0/Logic/master/Loon/JTC_checkin.lpx)。

## 使用方式

1. 保持 `capture` 开启，用微信打开「捷停车」小程序，脚本自动保存有效登录态（持久化键 `jtc_data`，游客态会被过滤）。
2. 抓取成功后建议关闭 `capture`。
3. 每日 08:32 自动执行签到与浏览任务（找优惠、车位优选），结果推送通知。

## 参数

- `capture`：抓包开关，默认开启
- `doBrowse`：浏览任务，默认开启
- `videoMax`：看视频次数上限，默认 `0` 关闭（上游提示有封号风险，按需开启）
- `notify`：结果通知，默认开启
- `debugTasks`：任务明细日志，默认关闭

脚本 [`jtc.js`](../Script/JTC/jtc.js) 基于 Tag36 的 Surge 模块适配 Loon，修复超时单位、游客态抓包污染与签到状态误判。
