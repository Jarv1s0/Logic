// 精确注册消息页和智搜入口；仅使用合成回包，不连接微博。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../weibo.js'), 'utf8');
const plugin = fs.readFileSync(path.join(__dirname, '../../../weibo.lpx'), 'utf8');
const api = endpoint => 'https://api.weibo.cn/2/' + endpoint;
const entrance = 'https://dp.im.weibo.cn/entrance';
const preload = 'https://ai.s.weibo.com/api/chat/pm/preload.json';
const dm = api('direct_messages/user_list');
const half = api('video/comment_half_screen');
const detail = api('statuses/container_detail');
const search = api('searchall');
const off = { simpleMode: false };
const oldOff = { hideFeedAiButton: false };
let count = 0;
function test(name, fn) { fn(); count++; console.log('通过：' + name); }
function run(url, raw, argument, stored) {
  const calls = [];
  const sandbox = { $request: { url }, $argument: argument,
    $persistentStore: { read: key => key === 'mainConfig' ? JSON.stringify(stored ?? {}) : null,
      write: () => { throw new Error('unexpected write'); } },
    $done: output => calls.push(JSON.parse(JSON.stringify(output))) };
  if (raw !== undefined) sandbox.$response = { body: raw };
  vm.runInNewContext(source, sandbox, { timeout: 5000 });
  assert.equal(calls.length, 1);
  return calls[0];
}
function response(url, input, argument, stored) {
  return JSON.parse(run(url, JSON.stringify(input), argument, stored).body);
}
test('发现群入口只移除专用字段，关闭保留整包', () => {
  const input = { ext: { discovery_group_scheme: 'discovery', normal_group_scheme: 'group', keep: 1 },
    multilingualism: { discovery_group_label: '发现群', inbox_label: '私信' }, groups: [{ id: 1 }] };
  assert.deepEqual(response(entrance, input), { ...input,
    ext: { normal_group_scheme: 'group', keep: 1 }, multilingualism: { discovery_group_label: '', inbox_label: '私信' } });
  assert.deepEqual(response(entrance, input, off), input);
});
test('启动发现群跳转只在登录 active 响应移除，保留消息子导航', () => {
  const input = { groupscheme: 'sinaweibo://cardlist?containerid=fixture',
    remind_list: { cards: [{ id: 'message', childnode: [{ id: 'normal_chat' }] }] } };
  assert.deepEqual(response(api('push/active'), input), { remind_list: input.remind_list });
  const unknown = { ...input, groupscheme: 'sinaweibo://groupchat' };
  assert.deepEqual(response(api('push/active'), unknown), unknown);
  for (const endpoint of ['guest/push_active', 'push/daily', 'push/info']) {
    assert.deepEqual(response(api(endpoint), input), input);
  }
  assert.deepEqual(response(api('push/active'), input, off), input);
});
test('仅隐藏已识别通知夹，保留私信、群聊、同名用户及分页', () => {
  const user = (name, more) => ({ user: { name, ...more }, text: '通知' });
  const normal = user('微博小秘书', { id: 123, verified: false });
  const group = { ...user('钱包通知', { idstr: '1642909335' }), group_id: 'group-1' };
  const ordinarySystem = user('正常订单通知', { verified: true, verified_type: 2 });
  const unknown = { name: '活动通知' };
  const folder = name => user(name, { verified: true, verified_type: 2 });
  const input = { user_list: [folder('活动通知'), group, folder('微博小秘书'), normal, folder('钱包通知'), unknown,
    user('更名的系统通知', { id: 1642909335 }), ordinarySystem, null], next_cursor: 11, unread: 6 };
  assert.deepEqual(response(dm, input), { ...input, user_list: [group, normal, unknown, ordinarySystem, null] });
  assert.deepEqual(response(dm, input, off), input);
});
const detailInput = { pageFooter: { type: 'detail_dynamic', data: { like: 1, comment: 2 } }, ai_search_config: {},
  bottom_bar_dyna: { cell_item: { ai_search: {}, comment: {}, repost: {} } },
  detailInfo: { status: { text: '保留正文' }, extend: { ai_search_config: { ai_preload_time: 1 }, ask_zhisou: {}, keep: 1 } },
  comments: [{ id: 1, text: '智搜结果不代表评论广告', user: { name: '罗伯特同名用户' } }], next_cursor: 5 };
for (const url of [detail, half]) test(`${url} 只移除智搜结构，保留正常底栏、评论和分页`, () => {
  const out = response(url, detailInput);
  assert.deepEqual(out, { pageFooter: { ...detailInput.pageFooter, type: 'detail_default' },
    bottom_bar_dyna: { cell_item: { comment: {}, repost: {} } },
    detailInfo: { status: detailInput.detailInfo.status, extend: { keep: 1 } },
    comments: detailInput.comments, next_cursor: 5 });
  assert.deepEqual(response(url, out), out);
  assert.deepEqual(response(url, detailInput, off, { hideFeedAiButton: true }), detailInput);
  assert.deepEqual(response(url, detailInput, undefined, oldOff), detailInput);
});
test('详情翻页不改变同名底栏类型，关闭保留原详情智搜卡', () => {
  const card = { category: 'card', data: { card_type: 236 } };
  assert.deepEqual(response(detail, { items: [card] }, off), { items: [card] });
  const data = { pageFooter: detailInput.pageFooter, comments: detailInput.comments };
  assert.deepEqual(response(api('statuses/container_detail_comment'), data), data);
});
test('搜索只移除明确智搜菜单和卡，不删除正常搜索内容或标签', () => {
  const normal = { button_style: 'search', pic: 'https://example.test/spin_ai.png' };
  const similar = { button_style: 'search_expand_more', pic: 'https://example.test/123_ai.pngx' };
  const post = { category: 'feed', data: { card_type: 236, text: '微博智搜', user: { id: 1 } } };
  const userCard = { card_type: 236, user: { id: 1 } };
  const input = { footer: { data: { menus: [normal, { button_style: 'search_expand' }, similar,
    { pic: 'https://example.test/123_ai.png?theme=light' }, null], keep: 1 } },
  cards: [{ card_type: 236 }, userCard], items: [post, { category: 'card', data: { cate_id: '647' } },
    { category: 'card', data: { itemid: 'search_ai_summary_1' } }], tabs: ['全部', '用户'], next_cursor: 7 };
  const out = response(search, input);
  assert.deepEqual(out, { ...input, footer: { data: { menus: [normal, similar, null], keep: 1 } }, cards: [userCard], items: [post] });
  assert.deepEqual(response(search, out), out);
  assert.deepEqual(response(search, input, off), input);
  assert.deepEqual(response(search, input, undefined, oldOff), input);
});
test('发现页头部与频道内的问智搜卡及空组移除，保留普通搜索与分页', () => {
  const aiCards = [{ category: 'card', data: { card_type: 236 } },
    { category: 'card', data: { cate_id: '647' } },
    { category: 'card', data: { itemid: 'finder_ai_summary_1' } }];
  const normal = { category: 'card', data: { card_type: 22, title: '普通热搜卡' } };
  const post = { category: 'feed', data: { text: '我在讨论问智搜', user: { id: 1 }, card_type: 236 } };
  const group = (...items) => ({ category: 'group', header: { title: '入口' }, items });
  const block = { items: [...aiCards, group(...aiCards), group(...aiCards, normal), normal, post], moreInfo: { cursor: 'next' } };
  const kept = { ...block, items: [group(normal), normal, post] };
  for (const endpoint of ['search/finder', 'search/container_discover', 'search/container_timeline',
    'cardlist', 'flowpage', '!/was/finder/searchbarchange']) {
    const input = { ...block, header: { data: block },
      channelInfo: { channels: [{ key: 'discover_channel', payload: block }, { key: 'future_channel' }] } };
    const expected = { ...kept, header: { data: kept },
      channelInfo: { channels: [{ key: 'discover_channel', payload: kept }, { key: 'future_channel' }] } };
    const url = api(endpoint);
    assert.deepEqual(response(url, input), expected);
    assert.deepEqual(response(url, expected), expected);
    assert.deepEqual(response(url, input, off), input);
    assert.deepEqual(response(url, input, undefined, oldOff), input);
    assert.deepEqual(response(url, input, { simpleMode: true }, oldOff), expected);
  }
});
test('发现页搜索框问智搜样式按精简开关清理，保留普通配置与未知字段', () => {
  const loadedInfo = { searchBarStyleInfo: { title: '问智搜', scheme: 'synthetic://ai' },
    normal_search: { placeholder: '搜索微博' }, unknown: { searchBarStyleInfo: '保留未知容器' } };
  const cleaned = { ...loadedInfo };
  delete cleaned.searchBarStyleInfo;
  const input = { loadedInfo, header: { data: { loadedInfo } },
    channelInfo: { channels: [{ payload: { loadedInfo } }] } };
  const expected = { loadedInfo: cleaned, header: { data: { loadedInfo: cleaned } },
    channelInfo: { channels: [{ payload: { loadedInfo: cleaned } }] } };
  for (const endpoint of ['search/finder', 'search/container_discover', 'search/container_timeline']) {
    const url = api(endpoint);
    assert.deepEqual(response(url, input), expected);
    assert.deepEqual(response(url, input, off), input);
    assert.deepEqual(response(url, input, undefined, oldOff), input);
  }
});
test('发现页智搜只按结构标记过滤，正常正文用户卡和其他路由同型卡保留', () => {
  const input = { loadedInfo: { searchBarStyleInfo: { title: '问智搜' } }, items: [
    { category: 'card', data: { cate_id: 647, text: '正常正文' } },
    { category: 'card', data: { card_type: 236, user: { id: 1 } } },
    { category: 'card', data: { itemid: 'ai_summary_2', mblog: { text: '正常微博' } } },
    { category: 'cell', data: { cate_id: '647', title: '正常单元格' } },
    { category: 'card', data: { card_type: 22, title: '问智搜', itemid: 'not_ai_summaryx' } }
  ] };
  assert.deepEqual(response(api('search/finder'), input), { ...input, loadedInfo: {} });
  const elsewhere = { items: [{ category: 'card', data: { card_type: 236 } }], loadedInfo: input.loadedInfo };
  for (const endpoint of ['statuses/container_timeline', 'video/flow_stream', 'search/finder_extra']) {
    assert.deepEqual(response(api(endpoint), elsewhere), elsewhere);
  }
});
test('旧 AI 关闭仍有效，有效 simpleMode 显式覆盖且不影响消息精简', () => {
  const input = { ai_preload_config: { delay: 1 }, groupscheme: 'sinaweibo://cardlist?containerid=fixture' };
  assert.deepEqual(response(api('push/active'), input, undefined, oldOff), { ai_preload_config: input.ai_preload_config });
  assert.deepEqual(response(api('push/active'), input, 'simpleMode=true', oldOff), { ai_preload_config: {} });
  const prompt = api('direct_messages/ai_may_be_ask_show');
  const body = { code: 0, data: { query: '?' }, other: 1 };
  assert.deepEqual(response(prompt, body), { ...body, data: {} });
  assert.deepEqual(response(prompt, body, undefined, oldOff), body);
});
test('轻享启动智搜入口遵守同一开关，不改正常搜索字段', () => {
  const url = 'https://weibointl.api.weibo.cn/portal.php?a=open_app';
  const data = { search_ai_tab_enable: '1', search_ai_tab_scheme: 'ai', ai_search_tips: 'tips', normal_search: 'keep' };
  const before = response(url, { retcode: 0, data }, off).data;
  const after = response(url, { retcode: 0, data }).data;
  const expected = { ...before, search_ai_tab_enable: '0', search_ai_tab_scheme: '' };
  delete expected.ai_search_tips;
  assert.deepEqual(after, expected);
});
test('独立预载仅在开启时按已知包装本地秒回', () => {
  const out = run(preload + '?test=1');
  assert.equal(out.response.status, 200);
  assert.match(out.response.headers['Content-Type'], /^application\/json\b/);
  assert.deepEqual(JSON.parse(out.response.body), { status: 200, msg: 'success', data: {} });
  assert.deepEqual(run(preload, undefined, off, { hideFeedAiButton: true }), {});
  assert.deepEqual(run(preload, undefined, 'simpleMode=invalid', oldOff), {});
  assert.deepEqual(run(preload, undefined, '{"simpleMode":"1"}', oldOff), out);
  const raw = ' { "status": 500, "data": {"keep": 1} } ';
  assert.deepEqual(run(preload, raw), { body: raw });
});
test('插件与运行时仅匹配精确端点；共享单一缓存版本与两项参数', () => {
  const rules = [...plugin.matchAll(/^(request|response) if \$\{url\} ~= \/(.+?)\/([a-z]*) then script\("([^"]+)"\) with requires_body=(\w+)/gm)]
    .map(m => ({ phase: m[1], re: new RegExp(m[2], m[3]), script: m[4], body: m[5] }));
  assert.equal(new Set(rules.map(rule => rule.script)).size, 1);
  const date = /^#!date=(.+)$/m.exec(plugin)[1].replace(/\D/g, '');
  assert.ok(rules[0].script.endsWith('/weibo.js?v=' + date));
  assert.equal((plugin.split('[Argument]')[1].split('[Rule]')[0].match(/^[a-z]\w* = switch,/gm) || []).length, 2);
  const raw = ' { "data": {"keep": 1} } ';
  for (const target of [dm, half, detail, search, entrance, preload, dm.replace('api.weibo.cn', 'mapi.weibo.com')]) {
    for (const suffix of ['', '?id=1', '#fragment']) {
      const hits = rules.filter(rule => rule.re.test(target + suffix));
      assert.equal(hits.length, 1);
      assert.equal(hits[0].phase, target === preload ? 'request' : 'response');
      assert.equal(hits[0].body, target === preload ? 'false' : 'true');
    }
    for (const invalid of [target + '/', target + '_extra?x=1', target.replace(/https:\/\/([^/]+)/, 'https://$1.invalid')]) {
      assert.equal(rules.some(rule => rule.re.test(invalid)), false);
      assert.deepEqual(run(invalid), {});
      assert.deepEqual(run(invalid, raw), { body: raw });
    }
  }
  for (const nonTarget of [api('direct_messages/send'), api('direct_messages/conversation'), api('groups/chat'),
    api('video/comment_half_screen_list'), 'https://ai.s.weibo.com/api/chat/pm/send.json']) {
    assert.equal(rules.some(rule => rule.re.test(nonTarget)), false);
    assert.deepEqual(run(nonTarget), {});
  }
});
console.log(`消息与智搜：${count} 项全部通过`);
