// 用虚构 HAR 验证全部可选回放分支；临时目录自动清理，不读取个人 HAR。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cp = require('node:child_process');
const entries = [];
const display = { comment_bubble: { style: 'synthetic' }, comment_badge: { title: '虚构徽章' },
  comment_bullet_screens_message: { text: '虚构弹幕' }, vip_button: { title: '虚构按钮' },
  pic_bg_new: 'https://example.invalid/background', pic_bg_type: 1,
  pic_bg_scheme: 'synthetic://background', pic_bg_biz: { theme: 'synthetic' },
  user: { id: 'synthetic-user', verified: true, mbtype: 12, mbrank: 7,
    avatargj_id: 'ornament', avatar_extend_info: { style: 'synthetic' }, cardid: 'theme',
    icons: [{ name: 'synthetic' }], mb_like_privilege: { level: 1 } } };
function add(endpoint, data) {
  const content = { text: JSON.stringify(data) };
  entries.push({ request: { url: 'https://api.weibo.cn/2/' + endpoint }, response: {
    content, _loonOriginal: { content }
  } });
}
add('search/finder', { channelInfo: { channels: [{ key: 'discover_channel', pageId: 'synthetic', apiPath: '/2/search/container_discover',
  payload: { items: [{ category: 'feed', data: { id: 1, text: '虚构正常微博', ...display } }, { category: 'feed', data: { id: 2, ad_state: 1 } }], moreInfo: { cursor: 'next' } }
}] } });
add('statuses/container_detail', { items: [], pageHeader: { data: { items: [{ category: 'card', data: {
  itemid: 'synthetic_ad', card_type: 222, is_ad_card: 1, promotion: { monitor_url: ['https://example.invalid/ad'] }
} }] } }, detailInfo: { status: { id: 1, text: '虚构正文', user: { verified: true } } } });
add('statuses/container_detail_comment', { items: [
  { category: 'detail', type: 'comment_header_tip', data: { tip_msg: '提示' } },
  { category: 'detail', type: 'comment', data: { id: 3, text: '虚构评论', ...display,
    reply_comment: { id: 4, text: '虚构回复', ...display }, comments: [{ id: 5, text: '虚构子评论', ...display }] } },
  { category: 'detail', type: 'comment_header_filter', data: { title: '按热度' } }
] });
add('profile/me', { items: [{ category: 'group', itemId: 'profileme_mine', header: {
  category: 'mine', type: 'header', itemId: 'profileme_mine_head', vipIcon: { id: 1 },
  vipView: { itemId: 'vipcenter_fhy_out_12_adsystem' }
}, items: [] }] });
add('messageflow/notice', { messages: [
  { id: 1, type: 57, msg_card: { content: '普通动态' } },
  { id: 2, type: 47, msg_card: { ad_tag: { text: '粉丝头条' }, title: { main_user: { icons: [{ scheme: 'https://example.invalid/activity/double202611/event' }] } } } }
] });
add('push/active', { floating_windows: [{ type: 'native', subtype: 'ad' }, { type: 'native', subtype: 'wb_msg' }], floating_windows_force_show: ['ad', 'wb_msg'] });
add('client/abserver_list', { value: { p_feed_ai_vote_ios_enable: true, p_vote_topic_guide_enable: 'true' } });
add('statuses/container_timeline', { items: [{ category: 'feed', data: { idstr: 'synthetic_post', text: '虚构转发',
  retweeted_status: { text: '虚构原文', extend_info: { ai_vote_info: { ai_vote_object_id: 'synthetic' } } }
} }] });
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'logic-weibo-har-'));
try {
  const har = path.join(dir, 'synthetic.har');
  fs.writeFileSync(har, JSON.stringify({ log: { entries } }));
  for (const suite of ['har-default', 'har-replay', 'detail-profile', 'cleanup', 'notice-profile']) {
    const result = cp.spawnSync(process.execPath, [path.join(__dirname, suite + '.cjs'), har], { encoding: 'utf8' });
    // 固定虚构样本，无 Cookie、账号或个人响应。
    if (result.status !== 0) console.error(result.stdout, result.stderr);
    assert.equal(result.status, 0, suite + ' 的合成 HAR 回放必须通过');
    console.log('通过：' + suite + ' 可选 HAR 分支（合成数据）');
  }
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
