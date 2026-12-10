// 单一运行文件：主版/轻享版入口与已删除解锁、历史路由的透传回归。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'weibo_feed.js'), 'utf8');
const plugin = fs.readFileSync(path.join(root, '../../weibo.lpx'), 'utf8');
const rules = [...plugin.matchAll(/response if \$\{url\} ~= \/(.+?)\/([a-z]*) then script\("([^"]+)"\)/g)]
  .map(m => ({ re: new RegExp(m[1], m[2]), url: m[3] }));
const lite = (action, host = 'weibointl.api.weibo.cn') => `https://${host}/portal.php?auth=synthetic&a=${action}`;
const actions = ['open_app', 'get_searching_info', 'search_topic', 'get_coopen_ads', 'trends', 'user_center'];
const skins = ['https://api.weibo.cn/2/!/client/light_skin', 'https://new.vip.weibo.cn/littleskin/preview',
  'https://new.vip.weibo.cn/aj/appicon/list'];
const off = { simpleMode: false, hideRecommendations: false, hideVoteEntry: false, hideRewards: false, homeAutoRefresh: false };
let count = 0;
function test(name, fn) { fn(); count++; console.log('通过：' + name); }
function run(url, input, stored = null, argument, raw = false) {
  let calls = 0, output;
  vm.runInNewContext(source, {
    $request: { url }, $response: { body: raw ? input : JSON.stringify(input) }, $argument: argument,
    $persistentStore: { read(key) { assert.equal(key, 'mainConfig'); return stored; }, write() { assert.fail('禁止写入配置'); } },
    $httpClient: { get() { assert.fail('禁止网络请求'); }, post() { assert.fail('禁止网络请求'); } },
    $done(value) { calls++; output = value.body; }, console: { log() {} }
  }, { timeout: 5000 });
  assert.equal(calls, 1);
  return raw ? output : JSON.parse(output);
}
function routed(url) {
  const matches = rules.filter(rule => rule.re.test(url));
  assert.equal(matches.length, 1, url);
  assert.equal(new URL(matches[0].url).pathname.split('/').pop(), 'weibo_feed.js');
}
function transparent(url, body, stored = null, argument) {
  assert.equal(rules.some(rule => rule.re.test(url)), false, '不应拦截：' + url);
  assert.equal(run(url, body, stored, argument, true), body, '必须逐字透传：' + url);
}
test('运行目录只有一个 JS，全部七条规则共用带缓存标识 URL', () => {
  assert.deepEqual(fs.readdirSync(root).filter(name => name.endsWith('.js')), ['weibo_feed.js']);
  assert.equal(rules.length, 7);
  assert.equal(new Set(rules.map(rule => rule.url)).size, 1);
  assert.match(rules[0].url, /\/weibo_feed\.js\?v=\d+$/);
  assert.doesNotMatch(source, /new Env|\beval\(|\brequire\(|\$httpClient|\$task|\$prefs/);
  assert.doesNotMatch(source, /tabSkin|skinPreview|appIcons|tabIconVersion|tabIconPath|storedConfig|legacyVideo|legacyHome|legacyTopic|cleanInternational/);
});
test('轻享版六个 action 在 cn/com 均只命中单入口；相邻 action 不拦截', () => {
  for (const host of ['weibointl.api.weibo.cn', 'weibointl.api.weibo.com']) {
    for (const action of actions) {
      routed(lite(action, host));
      routed(`https://${host}/portal.php?a=${action}&lang=zh`);
      transparent(lite(action + '_extra', host), '{ "data": { "vip": 0 } }');
    }
  }
});
test('皮肤图标及相邻接口 cn/com api/mapi 不拦截且保留权限身份和原始格式', () => {
  const body = ' { "data": { "canUse": 0, "skin_info": { "status": 0 }, "list": [{ "cardType": "1", "tag": "会员", "version": 5, "downloadlink": "original" }], "vip": 0, "mbrank": 0, "verified": false } }\n';
  const urls = [...skins, 'https://mapi.weibo.cn/2/!/client/light_skin'];
  for (const url of urls.flatMap(url => [url, url.replace('.cn', '.com')])) {
    for (const suffix of ['', '?id=synthetic', '#result', '_extra?id=1', '/normal']) {
      transparent(url + suffix, body);
      transparent(url + suffix, body, null, off);
    }
  }
});
test('旧皮肤配置不再改变响应，缺失损坏和历史边界配置均透传', () => {
  const body = ' { "data": { "canUse": 0, "list": [{ "version": 1, "downloadlink": "old" }] } } ';
  for (const stored of [null, '{broken', 'null', '[]', '{}', ...[99, 100, 101, '200'].map(version =>
    JSON.stringify({ tabIconVersion: version, tabIconPath: 'https://example.invalid/skin.zip' }))]) {
    for (const url of skins) transparent(url, body, stored);
  }
});
test('旧配置只读取基础净化键，绝不访问皮肤配置字段', () => {
  const original = JSON.parse;
  const stored = JSON.stringify({ hideFeedAiButton: true, homeAutoRefresh: false });
  const guardedJSON = { stringify: JSON.stringify, parse(text) {
    const parsed = original(text);
    if (text === stored) return new Proxy(parsed, { get(target, key) {
      assert.ok(!['tabIconVersion', 'tabIconPath'].includes(key), '禁止读取皮肤配置');
      return target[key];
    } });
    return parsed;
  } };
  let result;
  vm.runInNewContext(source, { JSON: guardedJSON, $request: { url: 'https://api.weibo.cn/2/client/abserver_list' },
    $response: { body: '{"value":{"p_feed_home_auto_refresh_ea1":true,"p_mm_half_ai_search_ios":true}}' },
    $persistentStore: { read: () => stored, write() { assert.fail('禁止写入配置'); } },
    $done(value) { result = original(value.body); } });
  assert.deepEqual(result.value, { p_feed_home_auto_refresh_ea1: false, p_mm_half_ai_search_ios: false });
});
test('旧开屏 v1 不拦截且逐字透传，当前 v2 仍净化广告', () => {
  const body = ' { "ads": [{ "id": 1 }], "config": 1 } ';
  transparent('https://bootpreload.uve.weibo.com/v1/ad/preload?x=1', body);
  routed('https://bootpreload.uve.weibo.com/v2/ad/preload?x=1');
  assert.deepEqual(run('https://bootpreload.uve.weibo.com/v2/ad/preload', JSON.parse(body)),
    { ads: [], config: 1, last_ad_show_interval: 86400 });
});
test('主版净化正常广告但不伪造用户权限身份', () => {
  const user = { id: 1, vip: false, is_vip: 0, mbrank: 0, mbtype: 0, verified: false, verified_type: -1 };
  const normal = { category: 'feed', data: { id: 1, text: '正常微博', user } };
  for (const endpoint of ['statuses/container_timeline', 'statuses/container_detail', 'profile/me', 'video/flow_stream']) {
    const url = `https://api.weibo.cn/2/${endpoint}`;
    routed(url);
    const input = { items: [normal, { category: 'feed', data: { is_ad: 1 } }], user };
    assert.deepEqual(run(url, input), { items: [normal], user });
    assert.deepEqual(run(url, input, null, off), { items: [normal], user });
  }
});
test('轻享版清理会员促销卡但保留正常会员等级与认证', () => {
  const user = { vip: false, mbrank: 0, verified: false };
  const normal = { items: [{ type: 'profile', user }] };
  assert.deepEqual(run(lite('user_center'), { data: { user, cards: [normal, { items: [{ type: 'personal_vip' }] }] } }),
    { data: { user, cards: [normal] } });
});
test('主版五开关不会影响轻享版已有六项广告净化', () => {
  for (const action of actions) {
    const input = { data: { close_ad_setting: 1, cards: [], text: '正常' } };
    assert.deepEqual(run(lite(action), input, null, off), run(lite(action), input));
  }
});
test('轻享版对象热搜列表与缺失字段兼容，正常词保留', () => {
  assert.deepEqual(run(lite('search_topic'), { data: { search_topic: { cards: { a: { type: 'normal', word: '正常' }, b: { type: 'searchtop' } } }, trending_topic: {}, other: 1 } }),
    { data: { search_topic: { cards: [{ type: 'normal', word: '正常' }] }, other: 1 } });
});
test('非 JSON/非对象逐字透传且仅结束一次，不输出响应内容', () => {
  for (const url of [...skins, ...actions.map(action => lite(action))]) {
    for (const body of ['<html>error</html>', '', 'null', '[]', 'true', '42', '"text"', '{broken']) assert.equal(run(url, body, null, undefined, true), body);
  }
});
test('未知身份图标接口透传，未修改正文保留格式，净化幂等', () => {
  const body = '{ "data": { "vip": 0, "mbrank": 0 }, "keep": 1 }';
  for (const url of ['https://example.invalid/aj/appicon/list', 'https://new.vip.weibo.cn/aj/iconstyle/list',
    lite('get_user'), lite('appicon'), lite('unknown'), lite('open_app_extra')]) transparent(url, body);
  assert.equal(run(lite('open_app'), body, null, undefined, true), body);
  for (const action of actions) {
    const url = lite(action);
    const output = run(url, { data: { cards: [], close_ad_setting: 1 } });
    assert.deepEqual(run(url, output), output);
  }
});
console.log(`单运行入口：${count} 项全部通过`);
