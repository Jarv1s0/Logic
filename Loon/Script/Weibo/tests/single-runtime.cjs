// 单一运行文件：国际版、皮肤、图标的实际插件规则与兼容配置回归。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'weibo_feed.js'), 'utf8');
const plugin = fs.readFileSync(path.join(root, '../../weibo.lpx'), 'utf8');
const rules = [...plugin.matchAll(/response if \$\{url\} ~= \/(.+?)\/([a-z]*) then script\("([^"]+)"\)/g)]
  .map(m => ({ re: new RegExp(m[1], m[2]), url: m[3] }));
const intl = (action, host = 'weibointl.api.weibo.cn') => `https://${host}/portal.php?auth=synthetic&a=${action}`;
const skins = ['https://api.weibo.cn/2/!/client/light_skin', 'https://new.vip.weibo.cn/littleskin/preview',
  'https://new.vip.weibo.cn/aj/appicon/list'];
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
test('运行目录只有一个 JS，插件全部规则指向同一带缓存标识 URL', () => {
  assert.deepEqual(fs.readdirSync(root).filter(name => name.endsWith('.js')), ['weibo_feed.js']);
  assert.equal(rules.length, 10);
  assert.equal(new Set(rules.map(rule => rule.url)).size, 1);
  assert.match(rules[0].url, /\/weibo_feed\.js\?v=\d+$/);
  assert.doesNotMatch(source, /new Env|\beval\(|\brequire\(|\$httpClient|\$task|\$prefs/);
});
test('国际版六个 action 在 cn/com 均只命中单入口；前后查询参数不丢失', () => {
  for (const host of ['weibointl.api.weibo.cn', 'weibointl.api.weibo.com']) {
    for (const action of ['open_app', 'get_searching_info', 'search_topic', 'get_coopen_ads', 'trends', 'user_center']) {
      routed(intl(action, host));
      routed(`https://${host}/portal.php?a=${action}&lang=zh`);
      assert.equal(rules.some(rule => rule.re.test(intl(action + '_extra', host))), false);
    }
  }
});
test('皮肤与图标 cn/com api/mapi 路由精确匹配，无相邻接口误命中', () => {
  for (const host of ['api.weibo.cn', 'mapi.weibo.cn', 'api.weibo.com', 'mapi.weibo.com']) routed(`https://${host}/2/!/client/light_skin`);
  for (const url of skins.flatMap(url => [url, url.replace('.cn', '.com')])) {
    for (const suffix of ['', '?id=synthetic', '#result']) routed(url + suffix);
    assert.equal(rules.some(rule => rule.re.test(url + '_extra?id=1')), false);
  }
});
test('皮肤默认仅开放 canUse，不改版本下载链接和其他字段', () => {
  const input = { data: { canUse: 0, list: [{ version: 5, downloadlink: 'original', usetime: 3 }], normal: true }, code: 0 };
  assert.deepEqual(run(skins[0], input), { ...input, data: { ...input.data, canUse: 1 } });
});
test('旧 mainConfig 自定义皮肤版本与路径仍生效，边界 100 兼容', () => {
  for (const version of [100, 101, '200']) {
    const stored = JSON.stringify({ tabIconVersion: version, tabIconPath: 'https://example.invalid/skin.zip' });
    const input = { data: { list: [{ version: 1, downloadlink: 'old', usetime: 3 }, null] } };
    assert.deepEqual(run(skins[0], input, stored), { data: { canUse: 1, list: [
      { version, downloadlink: 'https://example.invalid/skin.zip', usetime: 3 }, null
    ] } });
  }
});
test('未配置路径或版本不足不替换皮肤，损坏本地配置不阻断处理', () => {
  for (const stored of [null, '{broken', 'null', '[]', '{}', '{"tabIconVersion":99,"tabIconPath":"x"}', '{"tabIconVersion":101}']) {
    assert.deepEqual(run(skins[0], { data: { list: [{ version: 1 }] } }, stored), { data: { canUse: 1, list: [{ version: 1 }] } });
  }
});
test('皮肤预览开放 status，保留实际皮肤和会员身份字段', () => {
  assert.deepEqual(run(skins[1], { data: { skin_info: { status: 0, id: 1 }, vip: 0 } }),
    { data: { skin_info: { status: 1, id: 1 }, vip: 0 } });
});
test('图标列表仅替换 cardType/tag，保留图标与身份信息', () => {
  const input = { data: { list: [{ cardType: '1', tag: '会员', id: 1, icon: 'icon.png' }, null], vip: 0 } };
  assert.deepEqual(run(skins[2], input), { data: { list: [{ cardType: '2', tag: '', id: 1, icon: 'icon.png' }, null], vip: 0 } });
});
test('国内版五开关不会影响国际版及皮肤图标独立行为', () => {
  const off = { simpleMode: false, hideRecommendations: false, hideVoteEntry: false, hideRewards: false, homeAutoRefresh: false };
  for (const [url, input] of [[skins[0], { data: { canUse: 0 } }], [skins[1], { data: { skin_info: { status: 0 } } }],
    [skins[2], { data: { list: [{ cardType: '1' }] } }], [intl('open_app'), { data: { close_ad_setting: 1, text: '正常' } }]]) {
    assert.deepEqual(run(url, input, null, off), run(url, input));
  }
});
test('国际版对象热搜列表与缺失/未知字段兼容，正常词保留', () => {
  assert.deepEqual(run(intl('search_topic'), { data: { search_topic: { cards: { a: { type: 'normal', word: '正常' }, b: { type: 'searchtop' } } }, trending_topic: {}, other: 1 } }),
    { data: { search_topic: { cards: [{ type: 'normal', word: '正常' }] }, other: 1 } });
  for (const url of skins) for (const input of [{}, { data: null }, { data: { list: 'unknown', skin_info: null } }]) {
    const output = run(url, input);
    if (url === skins[0] && input.data) assert.equal(output.data.canUse, 1);
    else assert.deepEqual(output, input);
  }
});
test('所有分支非 JSON/非对象逐字透传且仅结束一次，不输出响应内容', () => {
  for (const url of [...skins, ...['open_app', 'get_searching_info', 'search_topic', 'get_coopen_ads', 'trends', 'user_center'].map(action => intl(action))]) {
    for (const body of ['<html>error</html>', '', 'null', '[]', 'true', '42', '"text"', '{broken']) assert.equal(run(url, body, null, undefined, true), body);
  }
});
test('未知主机路径与 action 透传，未修改正文保留格式，所有行为幂等', () => {
  const body = '{ "data": { "list": [] }, "keep": 1 }';
  for (const url of ['https://example.invalid/aj/appicon/list', skins[2] + '_extra', intl('unknown'), intl('open_app_extra')]) assert.equal(run(url, body, null, undefined, true), body);
  assert.equal(run(intl('open_app'), '{ "data": { "text": "正常" } }', null, undefined, true), '{ "data": { "text": "正常" } }');
  for (const url of [...skins, ...['open_app', 'get_searching_info', 'search_topic', 'get_coopen_ads', 'trends', 'user_center'].map(action => intl(action))]) {
    const output = run(url, { data: { list: [{ cardType: '1' }], skin_info: { status: 0 }, cards: [], close_ad_setting: 1 } });
    assert.deepEqual(run(url, output), output);
  }
});
console.log(`单运行入口：${count} 项全部通过`);
