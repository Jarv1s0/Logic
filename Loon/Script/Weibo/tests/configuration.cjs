// 两项原生参数、旧配置兼容及常驻净化边界；不依赖网络或个人数据。
// node Loon/Script/Weibo/tests/configuration.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../weibo.js'), 'utf8');
const plugin = fs.readFileSync(path.join(__dirname, '../../../weibo.lpx'), 'utf8');
let tests = 0;
function test(name, fn) { fn(); tests++; console.log(`通过：${name}`); }
function run(endpoint, input, args, stored, raw = false) {
  const body = raw ? input : JSON.stringify(input);
  let calls = 0, output;
  const context = {
    $request: { url: `https://api.weibo.cn/2/${endpoint}` },
    $response: { body },
    $persistentStore: {
      read(key) { assert.equal(key, 'mainConfig'); return stored ?? null; },
      write() { assert.fail('不得写入设置'); }
    },
    $httpClient: { get() { assert.fail('不得联网'); }, post() { assert.fail('不得联网'); } },
    $done(value) { calls++; output = value.body; }
  };
  if (args !== undefined) context.$argument = args;
  vm.runInNewContext(source, context, { timeout: 5000 });
  assert.equal(calls, 1);
  return raw ? output : JSON.parse(output);
}
const interfacePost = {
  id: 'normal', text: '正常微博与投票正文',
  extend_info: { ai_vote_info: { object_id: 'vote' }, normal: true },
  retweeted_status: { text: '原文', extend_info: { ai_vote_info: { object_id: 'original' } } },
  bottom_bar_dyna: { cell_item: { ai_search: { title: 'AI' }, comment: { count: 2 } } },
  page_info: { media_info: { vote_is_show: 1, play_completion_actions: [{ type: 'next' }], stream_url: 'https://example.com/v' } }
};
const home = { statuses: [interfacePost, { id: 'ad', is_ad: 1 }], next_cursor: 'next' };
const flags = { value: {
  p_feed_ai_vote_ios_enable: true, p_feed_ruibin_enable_ai_vote: 'true',
  p_vote_topic_guide_enable: true, p_ad_redPacket_enable: true,
  p_feed_home_auto_refresh_ea1: true, p_publisher_vote_enable: true,
  unknown: { enabled: true }
} };
function assertSimpleOff(args, stored) {
  const out = run('statuses/container_timeline', home, args, stored);
  assert.equal(out.statuses.length, 1);
  assert.deepEqual(out.statuses[0].bottom_bar_dyna, interfacePost.bottom_bar_dyna);
  assert.deepEqual(out.statuses[0].page_info.media_info.play_completion_actions,
    interfacePost.page_info.media_info.play_completion_actions);
  assert.equal(out.statuses[0].extend_info.ai_vote_info, undefined, '关闭精简仍清理投票入口');
  assert.equal(out.next_cursor, 'next');
}

const obsoleteToggles = { hideRecommendations: false, hideVoteEntry: false, hideRewards: false };
const permanentCleanupArguments = [
  undefined,
  { simpleMode: false },
  { ...obsoleteToggles, simpleMode: false },
  JSON.stringify({ ...obsoleteToggles, simpleMode: false }),
  'hideRecommendations=0&hide%56oteEntry=%30&hideRewards=+false+&simpleMode=false'
];

test('原生参数仅两项且默认开启，直连与QUIC仅限微博域名', () => {
  const section = plugin.split(/^\[Argument\]\s*$/m)[1]?.split(/^\[/m)[0];
  assert.ok(section, '必须声明原生参数');
  const declarations = section.split('\n').map(line => line.trim()).filter(line => line && !line.startsWith('#'));
  assert.deepEqual(declarations.map(line => line.match(/^(\w+)\s*=\s*switch,(true|false),tag=([^,]+)/)?.slice(1)), [
    ['simpleMode', 'true', '界面精简'], ['homeAutoRefresh', 'true', '首页自动刷新']
  ]);
  assert.deepEqual(plugin.split('[Rule]')[1].split('[Script]')[0].split('\n').filter(line => line && !line.startsWith('#')), [
    'AND,((DOMAIN-SUFFIX,weibo.cn),(PROTOCOL,QUIC)),REJECT',
    'AND,((DOMAIN-SUFFIX,weibo.com),(PROTOCOL,QUIC)),REJECT',
    'DOMAIN-SUFFIX,weibo.cn,DIRECT', 'DOMAIN-SUFFIX,weibo.com,DIRECT',
    'DOMAIN-SUFFIX,weibocdn.com,DIRECT'
  ]);
});
test('未传参数与原生全默认参数行为一致且保留帖子', () => {
  const defaults = { simpleMode: true, homeAutoRefresh: true };
  for (const [endpoint, input] of [['statuses/container_timeline', home], ['client/abserver_list', flags]]) {
    assert.deepEqual(run(endpoint, input), run(endpoint, input, defaults));
  }
  const out = run('statuses/container_timeline', home);
  assert.equal(out.statuses.length, 1);
  assert.equal(out.statuses[0].text, interfacePost.text);
  assert.equal(out.statuses[0].retweeted_status.text, '原文');
  assert.deepEqual(out.statuses[0].bottom_bar_dyna.cell_item, { comment: { count: 2 } });
  assert.deepEqual(out.statuses[0].page_info.media_info.play_completion_actions, []);
  assert.equal(run('client/abserver_list', { value: { p_feed_home_auto_refresh_ea1: false } })
    .value.p_feed_home_auto_refresh_ea1, true);
});
for (const value of [false, 0, 'false', '0', ' FALSE ']) {
  test(`对象布尔关闭界面精简：${JSON.stringify(value)}`, () => assertSimpleOff({ simpleMode: value }));
}
for (const args of ['{"simpleMode":false}', 'simpleMode=false', 'simpleMode=%30', 'simpleMode=+false+']) {
  test(`字符串参数关闭精简：${args}`, () => assertSimpleOff(args));
}
test('逐项参数优先于旧配置；未指定参数保留旧开关', () => {
  const stored = JSON.stringify({ hideFeedAiButton: false, hidePlaybackCompletionActions: false, homeAutoRefresh: false });
  assertSimpleOff(undefined, stored);
  const out = run('statuses/container_timeline', home, { simpleMode: true }, stored);
  assert.equal(out.statuses[0].bottom_bar_dyna.cell_item.ai_search, undefined);
  assert.deepEqual(out.statuses[0].page_info.media_info.play_completion_actions, []);
  assert.equal(run('client/abserver_list', flags, { homeAutoRefresh: true }, stored).value.p_feed_home_auto_refresh_ea1, true);
  assert.equal(run('client/abserver_list', flags, { simpleMode: false }, stored).value.p_feed_home_auto_refresh_ea1, false);
});
for (const args of [null, [], 42, true, '', '{broken', '[]', { simpleMode: 'maybe' },
  { simpleMode: null }, { simpleMode: [] }, { simpleMode: {} }, 'simpleMode=${simpleMode}',
  'simpleMode=%ZZ', '__proto__=false&constructor=false&unknown=false']) {
  test(`损坏空值未知参数回退：${JSON.stringify(args)}`, () => {
    assert.deepEqual(run('statuses/container_timeline', home, args), run('statuses/container_timeline', home));
  });
}
test('损坏单项不吞掉其他参数且重复键以末项为准', () => {
  assertSimpleOff('homeAutoRefresh=%XX&simpleMode=true&simpleMode=false');
});
test('旧配置损坏或不匹配类型也保持默认', () => {
  for (const stored of ['{broken', '[]', 'null', JSON.stringify({ hideFeedAiButton: 'false' })]) {
    assert.deepEqual(run('statuses/container_timeline', home, undefined, stored), run('statuses/container_timeline', home));
  }
});
test('推荐卡与显式广告常驻清理，保留首页推荐频道和正常内容', () => {
  const normal = { category: 'feed', data: { id: 'normal', text: '推荐音乐' } };
  const recommendations = ['super_topic_recommend_card', 'recommend_video_card']
    .map(trend_name => ({ category: 'group', trend_name, items: [normal] }));
  const input = { items: [normal, ...recommendations, { data: { is_ad: 1 } }], pageDatas: [{ pageId: 'homeHot' }] };
  // 详情净化可识别标题中的推荐词，正文中同样的词不应触发。
  const detail = { items: [normal, { header: { title: '为你推荐' } },
    { data: { card_ad_style: 1 } }, { category: 'card', data: { is_ad_card: true } },
    { data: { adType: '广告' } }, { data: { adType: '相关内容' } }] };
  const profile = { items: [normal, { category: 'cell', type: 'title', itemId: 'mine_attent_title' },
    { category: 'mine', type: 'mineAttent', itemId: '100505_-_meattent_-_123' }] };
  for (const args of permanentCleanupArguments) {
    assert.deepEqual(run('statuses/container_timeline', input, args), { ...input, items: [normal] });
    assert.deepEqual(run('statuses/container_detail', detail, args).items, [normal]);
    assert.deepEqual(run('profile/me', profile, args).items, [normal]);
  }
});
test('旧参数不会关闭投票或奖励净化，保留详情正文、转发、视频及发帖投票', () => {
  const detail = { detailInfo: { status: interfacePost, extend: { ai_vote_info: { id: 1 }, comments_count: 3 } } };
  const voteFreePost = structuredClone(interfacePost);
  delete voteFreePost.extend_info.ai_vote_info;
  delete voteFreePost.retweeted_status.extend_info.ai_vote_info;
  voteFreePost.page_info.media_info.vote_is_show = 0;
  const like = { ok: 1, attitudes_count: 2, reward_info: { coin: 1 }, popup: { title: '虚构领奖提示' } };
  const stored = JSON.stringify(obsoleteToggles);
  // 旧参数无论对象、JSON 还是 URL 编码字符串，以及残留的旧存储，都不能关闭任一净化。
  for (const args of permanentCleanupArguments) {
    const status = structuredClone(voteFreePost);
    if (args === undefined) {
      delete status.bottom_bar_dyna.cell_item.ai_search;
      status.page_info.media_info.play_completion_actions = [];
    }
    assert.deepEqual(run('statuses/container_detail', detail, args, stored),
      { detailInfo: { status, extend: { comments_count: 3 } } });
    assert.deepEqual(run('client/abserver_list', flags, args, stored).value, { ...flags.value,
      p_feed_ai_vote_ios_enable: false, p_feed_ruibin_enable_ai_vote: 'false',
      p_vote_topic_guide_enable: false, p_ad_redPacket_enable: false });
    assert.deepEqual(run('like/set_like', like, args, stored), { ok: 1, attitudes_count: 2 });
  }
});
test('自动刷新支持开关并保留字段类型和未知值，兼容旧null', () => {
  for (const [input, expected] of [[true, false], ['true', 'false'], [1, 1], ['group', 'group'], [null, null]]) {
    assert.equal(run('client/abserver_list', { value: { p_feed_home_auto_refresh_ea1: input } },
      { homeAutoRefresh: false }).value.p_feed_home_auto_refresh_ea1, expected);
  }
  assert.equal(run('client/abserver_list', flags, undefined, '{"homeAutoRefresh":null}').value.p_feed_home_auto_refresh_ea1, true);
  const without = { value: { unknown: true } };
  assert.deepEqual(run('client/abserver_list', without, { homeAutoRefresh: false }), without);
});
test('精简关闭后保留头像红点消息汇总数字，推广红点仍清理', () => {
  const input = { timeStamp: 123, remind_settings: {}, status_home: 4, status_hot_home: 2,
    folder_total_unread: 3, dm_total: 9, ext: { jieqian: 1 } };
  const out = run('remind/unread_count', input, { simpleMode: false });
  assert.deepEqual(out, { ...input, ext: { jieqian: 0 } });
  const avatar = { bubble_type: 0, scene: 0, group_type: 1, text: '', extparams: '', image: 'https://tvax1.sinaimg.cn/a' };
  assert.deepEqual(run('remind/hometab_dot', avatar, { simpleMode: false }), avatar);
});
test('未知路由和相邻路由及损坏正文逐字透传', () => {
  for (const endpoint of ['like/set_like_normal', 'checkin/add', 'ug/task/complete', 'unknown']) {
    const body = ' { "task": {"id": 1}, "reward_info": {} } ';
    assert.equal(run(endpoint, body, undefined, undefined, true), body);
  }
  for (const body of ['{broken', 'null', '[]', '']) {
    assert.equal(run('like/set_like', body, undefined, undefined, true), body);
  }
});
console.log(`配置回归：${tests} 项全部通过`);
