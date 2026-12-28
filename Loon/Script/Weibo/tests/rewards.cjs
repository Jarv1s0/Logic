// 上游行为参考的独立合成测试，全部标识为虚构样本，无HAR或凭证。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../weibo.js'), 'utf8');
const simpleOff = { simpleMode: false };
let tests = 0;
function test(name, fn) { fn(); tests++; console.log(`通过：${name}`); }
function run(endpoint, input, args = {}) {
  let calls = 0, output;
  vm.runInNewContext(source, {
    $request: { url: endpoint.startsWith('https:') ? endpoint : `https://api.weibo.cn/2/${endpoint}` },
    $response: { body: JSON.stringify(input) }, $argument: args,
    $persistentStore: { read() { return null; }, write() { assert.fail('不得写配置'); } },
    $done(value) { calls++; output = JSON.parse(value.body); }
  }, { timeout: 5000 });
  assert.equal(calls, 1);
  return output;
}
test('点赞成功与失败状态保留，只移除奖励负载及关联弹层', () => {
  for (const result of [{ ok: 1, attitudes_count: 7 }, { ok: 0, error_code: 21301, error: '登录失效' }]) {
    const input = { ...result, task_info: { id: 'synthetic-task' }, reward_info: { coin: 2 },
      popup: { title: '领取奖励' }, dialog: {}, alert: {}, float_info: {},
      status: { id: 'synthetic-status', attitudes_count: 7 }, toast: '已点赞', unknown: { enabled: true } };
    const expected = { ...result, status: input.status, toast: '已点赞', unknown: input.unknown };
    assert.deepEqual(run('like/set_like', input), expected);
    assert.deepEqual(run('like/set_like', input, simpleOff), expected);
  }
  const ordinary = { ok: 1, popup: { title: '普通提示' }, toast: '已点赞', unknown: {} };
  assert.deepEqual(run('like/set_like', ordinary), ordinary);
});
test('点赞按钮红包图标和动画、原文转发奖励清理，计数与默认按钮保留', () => {
  const post = { id: 'synthetic', text: '正常微博', attitudes_count: 8,
    like_video_animation: { url: 'https://example.com/animation' },
    action_button_icon_dic: { like: { url: 'https://example.com/redpacket' } },
    reward_info: {}, reward_scheme: 'synthetic://reward', reward_exhibition_type: 1,
    alchemy_params: { ug_red_envelope: true, normal: true },
    video_info: { forward_redpacket_info: {}, video_reward: {}, stream_url: 'https://example.com/v' },
    bottom_bar_dyna: { cell_item: { like: { count: 8 }, comment: { count: 2 } } } };
  const wrapper = { statuses: [{ ...post, retweeted_status: post }] };
  const clean = { id: post.id, text: post.text, attitudes_count: 8,
    alchemy_params: { ug_red_envelope: false, normal: true },
    video_info: { stream_url: 'https://example.com/v' }, bottom_bar_dyna: post.bottom_bar_dyna };
  const expected = { statuses: [{ ...clean, retweeted_status: clean }] };
  assert.deepEqual(run('statuses/container_timeline', wrapper), expected);
  assert.deepEqual(run('statuses/container_timeline', wrapper, simpleOff), expected);
});
test('奖励与AI灰度仅精确键关闭，推送分组清空，保留刷新和正常发帖投票', () => {
  const input = { value: {
    p_push_layer_reward_enable: 'g1', p_feed_push_taskrewards_like_enable: true,
    p_feed_attitude_bar_show_reward_enable: 'true', p_feed_content_show_reward_guide_enable: true,
    p_feed_vip_like_anim_enable: true, p_mm_half_ai_search_ios: true,
    p_searchall_half_zhisou: 'true', p_enable_detail_dyna_btn_bar: true,
    p_publisher_vote_enable: true, p_feed_home_auto_refresh_ea1: false,
    p_normal_redpacket_fix: true, unknown: 'g1'
  } };
  const expected = structuredClone(input);
  for (const key of ['p_feed_push_taskrewards_like_enable', 'p_feed_content_show_reward_guide_enable',
    'p_feed_vip_like_anim_enable', 'p_mm_half_ai_search_ios', 'p_enable_detail_dyna_btn_bar']) expected.value[key] = false;
  expected.value.p_push_layer_reward_enable = '';
  expected.value.p_feed_attitude_bar_show_reward_enable = 'false';
  expected.value.p_searchall_half_zhisou = 'false';
  expected.value.p_feed_home_auto_refresh_ea1 = true;
  assert.deepEqual(run('client/abserver_list', input), expected);
  const grayExpected = structuredClone(expected.value);
  grayExpected.p_feed_home_auto_refresh_ea1 = false;
  assert.deepEqual(run('client/get_grayfeature', { ab_data: input.value, ab_version: 7 }),
    { ab_data: grayExpected, ab_version: 7 });
  const reducedOffValue = { ...grayExpected, p_mm_half_ai_search_ios: true,
    p_searchall_half_zhisou: 'true', p_enable_detail_dyna_btn_bar: true };
  assert.deepEqual(run('client/get_grayfeature', { ab_data: input.value, ab_version: 7 }, simpleOff),
    { ab_data: reducedOffValue, ab_version: 7 });
  assert.deepEqual(run('client/abserver_list', input, simpleOff),
    { value: { ...reducedOffValue, p_feed_home_auto_refresh_ea1: true } });
  assert.deepEqual(run('client/abserver_list', input, { ...simpleOff, homeAutoRefresh: false }),
    { value: reducedOffValue });
  for (const value of [true, 1, '1']) {
    assert.equal(run('client/abserver_list', { value: { p_push_layer_reward_enable: value } }).value.p_push_layer_reward_enable,
      typeof value === 'string' ? '' : value === true ? false : 0);
  }
});
test('任务中心仅清弹层，签到任务余额与提现数据不修改', () => {
  const input = { ok: 1, data: { task_list: [{ id: 'synthetic-task', completed: true }],
    balance: 3, withdraw: { available: true }, signin: { days: 2 },
    activityLayer: {}, business_layer: {}, newback_popup: {}, newback_layer: {},
    newback_redpacket_layer: {}, channel_redpacket_layer: {}, windfall_layer: {}, guest_withdraw_layer: {},
    unknown: { popup: '保留未知正常弹层' } } };
  const endpoint = 'https://m.weibo.cn/c/checkin/ug/v2/signin/signin?test=1';
  const expected = { ok: 1, data: { task_list: input.data.task_list, balance: 3,
    withdraw: input.data.withdraw, signin: input.data.signin, unknown: input.data.unknown } };
  assert.deepEqual(run(endpoint, input), expected);
  assert.deepEqual(run(endpoint, input, simpleOff), expected);
  for (const path of ['checkin/add', 'checkin/reward', 'ug/task/complete', '!/task/complete']) {
    assert.deepEqual(run(path, input), input, '写入任务接口不得被阻断或伪造结果');
  }
});
test('任务账号领奖通知精确移除，正文提及领取奖励的普通动态保留', () => {
  const normal = { type: 47, msg_card: { title: { main_user: { idstr: 'synthetic-user' }, text: '领取奖励的经验' } } };
  const task = { type: 47, msg_card: { title: { main_user: { idstr: '6336710565' }, text: '任务完成' } } };
  const input = { messages: [normal, task], next_cursor: 'next' };
  const expected = { messages: [normal], next_cursor: 'next' };
  assert.deepEqual(run('messageflow/notice', input), expected);
  assert.deepEqual(run('messageflow/notice', input, simpleOff), expected);
});
test('任意精简状态均保留评论装饰、用户身份和微博背景，仅按开关清理 AI', () => {
  const display = { comment_bubble: { style: 'synthetic' }, comment_badge: { label: '虚构徽章' },
    vip_button: { title: '虚构按钮' }, comment_bullet_screens_message: { text: '虚构弹幕' },
    pic_bg_new: 'https://example.invalid/background', pic_bg_type: 1,
    pic_bg_scheme: 'synthetic://background', pic_bg_biz: { theme: 'synthetic' },
    user: { id: 'synthetic-user', screen_name: '测试', verified: true, mbtype: 12, mbrank: 7,
      avatargj_id: 'ornament', avatar_extend_info: { style: 'synthetic' }, cardid: 'theme',
      icons: [{ name: 'synthetic' }], mb_like_privilege: { level: 1 } } };
  const normal = { id: 'synthetic-comment', text: '正常评论', ...display };
  const comment = { ...normal, ask_zhisou: { title: 'AI' }, ai_search_config: { enabled: true } };
  const decorateComment = value => ({ ...value,
    reply_comment: { ...value, id: 'synthetic-reply' },
    comments: [{ ...value, id: 'synthetic-child' }],
    hot_comments: [{ ...value, id: 'synthetic-hot' }] });
  const buildComments = value => ({ data: [decorateComment(value)], max_id: 'next' });
  const detailComments = value => ({ items: [{ category: 'detail', type: 'comment', data: decorateComment(value) }],
    pageData: { cursor: 'next' } });
  const timeline = value => ({ statuses: [{ id: 'synthetic-status', text: '转发正文', ...value,
    retweeted_status: { ...value, id: 'synthetic-original', text: '原文' } }], next_cursor: 'next' });
  const post = { ...display, ask_zhisou: comment.ask_zhisou, ai_search_config: comment.ai_search_config };
  for (const args of [undefined, { simpleMode: true }, simpleOff]) {
    const expectedComment = args?.simpleMode === false ? comment : normal;
    assert.deepEqual(run('comments/build_comments', buildComments(comment), args), buildComments(expectedComment));
    assert.deepEqual(run('statuses/container_detail_comment', detailComments(comment), args), detailComments(expectedComment));
    assert.deepEqual(run('statuses/container_timeline', timeline(post), args),
      timeline(args?.simpleMode === false ? post : display));
  }
});
test('推送配置红包与AI预载按字段净化，保留未知浮窗及正常配置', () => {
  const input = { checkin_popup: {}, video_redpacket: {}, task_popup: {}, ug_red_paper: {},
    video_config: { red_packet: { enable: '1', normal: true }, normal: true },
    ai_preload_config: { preload: true }, unknown: true };
  const expected = { video_config: { red_packet: { enable: '0', normal: true }, normal: true },
    ai_preload_config: {}, unknown: true };
  assert.deepEqual(run('push/active', input), expected);
  assert.deepEqual(run('push/active', input, simpleOff), { ...expected, ai_preload_config: input.ai_preload_config });
});
test('AI预提问成功响应清空已知数据，错误码及普通私信接口原样透传', () => {
  for (const endpoint of ['direct_messages/ai_may_be_ask_show', 'direct_messages/ai_may_be_ask_generate']) {
    const input = { code: 0, data: { questions: ['synthetic'] }, unknown: true };
    assert.deepEqual(run(endpoint, input), { ...input, data: {} });
    assert.deepEqual(run(endpoint, input, { simpleMode: false }), input);
    const error = { code: 21301, data: { error: '登录失效' } };
    assert.deepEqual(run(endpoint, error), error);
  }
  assert.deepEqual(run('direct_messages/new', { code: 0, data: { text: '私信' } }), { code: 0, data: { text: '私信' } });
});
test('任务展示接口清理弹层但不伪造任务成功或清空余额数据', () => {
  const input = { status: 40000, show: 1, show_time: 30, msg: 'ok', popup: {}, popup_new: {},
    popup_202512: {}, data: { tasks: [{ id: 'synthetic-task' }], balance: 5 }, unknown: true };
  for (const endpoint of ['checkin/popup', 'checkin/info', 'checkin/list', 'checkin/stream']) {
    const expected = { status: 40000, show: 0, show_time: 0, msg: 'ok', data: input.data, unknown: true };
    assert.deepEqual(run(endpoint, input), expected);
    assert.deepEqual(run(endpoint, input, simpleOff), expected);
  }
});
console.log(`奖励与装饰回归：${tests} 项全部通过`);
