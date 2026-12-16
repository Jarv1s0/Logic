// 仅合成数据；可选 HAR 内存回放不打印私人内容。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../weibo.js'), 'utf8');
const plugin = fs.readFileSync(path.join(__dirname, '../../../weibo.lpx'), 'utf8');
const api = p => 'https://api.weibo.cn/2/' + p;
const rules = [...plugin.matchAll(/response if \$\{url\} ~= \/(.+?)\/([a-z]*) then/g)].map(m => new RegExp(m[1], m[2]));
function run(url, input, arg) {
  let output, calls = 0;
  vm.runInNewContext(source, { $request: { url }, $response: { body: JSON.stringify(input) }, $argument: arg,
    $persistentStore: { read: () => null, write: () => assert.fail('不写配置') },
    $done: r => { calls++; output = JSON.parse(r.body); } }, { timeout: 5000 });
  assert.equal(calls, 1);
  return output;
}
let count = 0;
function test(name, fn) { fn(); count++; console.log('通过：' + name); }
const icon = { itemid: 'channel:1001', pic: 'https://example.invalid/normal.png' };
const row = data => ({ category: 'card', data: { card_type: 19, itemid: 'finder_channel', group: [icon], ...data } });
const drawer = { category: 'card', data: { card_type: 19, itemid: 'finder_more_channel', group: [icon] } };
const post = { category: 'feed', data: { text: '讨论bigday广告不删正文', user: { icons: ['会员装饰'] } } };
test('只移除明确广告槽位或商业背景的发现横排', () => {
  const adRows = [row({ posid: 'advert-slot' }), row({ posid: 123 }), row({ is_ads: true }),
    row({ actionlog: { source: 'ad' } }), row({ promotion: { type: 'ad' } }),
    { ...row({}), style: { background: { imgUrl: 'https://example.invalid/bigday/banner.png' } } }];
  for (const endpoint of ['search/finder', 'search/container_discover', 'search/container_timeline', 'cardlist', 'flowpage', 'searchall']) {
    const input = { items: [...adRows, row({}), drawer, post], moreInfo: { cursor: 'next' } };
    const expected = { ...input, items: [row({}), drawer, post] };
    for (const arg of [undefined, { simpleMode: false }]) {
      assert.deepEqual(run(api(endpoint), input, arg), expected);
      assert.deepEqual(run(api(endpoint), expected, arg), expected);
    }
  }
});
test('商业图标全广告横排移除，混合横排保留普通图标', () => {
  const adIcons = [{ itemid: 'pos:1|adid=business_42' }, { pic: 'https://example.invalid/ads/circle.png' },
    { action_log: { ext: 'adid:business_42|pos:2' } }];
  const similar = { itemid: 'not_adid=business_42', pic: 'https://example.invalid/mybigdaynormal' };
  const mixed = row({ group: [icon, ...adIcons, similar] });
  const input = { items: [row({ group: adIcons }), mixed, drawer] };
  assert.deepEqual(run(api('search/finder'), input), { items: [row({ group: [icon, similar] }), drawer] });
  const wrapped = group => ({ category: 'card', itemId: 'finder_channel', data: { card_type: 19, group } });
  const wrappedInput = { items: [wrapped(adIcons), wrapped([icon, ...adIcons])] };
  const wrappedExpected = { items: [wrapped([icon])] };
  assert.deepEqual(run(api('search/finder'), wrappedInput), wrappedExpected);
  assert.deepEqual(run(api('search/finder'), wrappedExpected), wrappedExpected);
});
test('普通19型、空槽位、更多频道和非发现路径保留', () => {
  const input = { items: [row({ posid: 0 }), row({ posid: '0' }), row({ posid: '' }), row({ posid: false }),
    { category: 'card', data: { card_type: 19, itemid: 'normal_grid', posid: 'normal-slot', group: [icon] } },
    { ...drawer, data: { ...drawer.data, posid: 'normal-slot' } }, post] };
  assert.deepEqual(run(api('search/finder'), input), input);
  const ads = { items: [row({ posid: 'advert-slot' })] };
  for (const endpoint of ['statuses/container_timeline', 'profile/me', 'video/flow_stream', 'search/finder_extra']) {
    assert.deepEqual(run(api(endpoint), ads), ads);
  }
});
test('过滤嵌套横排后删除空广告组，混合组与空未知组保留', () => {
  const wrap = items => ({ category: 'group', header: { title: '普通容器' }, items });
  const ad = row({ posid: 'advert-slot' });
  const input = { header: { data: { items: [wrap([wrap([ad])]), wrap([ad, drawer]), wrap([])] } },
    channelInfo: { channels: [{ key: 'future_channel', payload: { items: [ad, post] } }] } };
  assert.deepEqual(run(api('search/finder'), input, { simpleMode: false }), {
    header: { data: { items: [wrap([drawer]), wrap([])] } },
    channelInfo: { channels: [{ key: 'future_channel', payload: { items: [post] } }] } });
});
test('彩蛋仅移除带promotion.monitor_url的广告且不修改正常条目和轮询间隔', () => {
  const normal = { query: '虚构正常彩蛋', status: 1 };
  const unknown = { query: '未知结构', promotion: { monitor_url: 'unknown' } };
  const input = { requestInterval: 1800, data: [normal, { query: '广告', promotion: { monitor_url: {} } },
    { promotion: { monitor_url: [] } }, unknown, null], config: { keep: true } };
  const expected = { ...input, data: [normal, unknown, null] };
  assert.deepEqual(run(api('!/mi/api/sap'), input), expected);
  assert.deepEqual(run(api('!/mi/api/sap'), input, { simpleMode: false }), expected);
  assert.deepEqual(run(api('!/mi/api/sap'), expected), expected);
  for (const endpoint of ['!/mi/api/sap_extra', '!/mi/api/sap/']) assert.deepEqual(run(api(endpoint), input), input);
});
test('新增彩蛋入口严格匹配，未扩大任务写入或推送网关拦截', () => {
  for (const host of ['api.weibo.cn', 'mapi.weibo.com']) {
    assert.equal(rules.filter(re => re.test(`https://${host}/2/!/mi/api/sap?q=synthetic`)).length, 1);
  }
  for (const url of [api('!/mi/api/sap_extra'), api('!/mi/api/sap/'), api('checkin/add'), api('ug/task/complete'),
    'https://other.invalid/2/!/mi/api/sap']) assert.equal(rules.some(re => re.test(url)), false);
  assert.doesNotMatch(plugin, /gateway\.im|gw1\.im|DEST-PORT,8080|brandvideo\.biz/);
  assert.equal((plugin.split('[Argument]')[1].split('[Rule]')[0].match(/= switch,/g) || []).length, 2);
});
if (process.argv[2]) {
  try {
    let eggs = 0, removed = 0, drawers = 0;
    const collect = (x, list = []) => {
      if (!x || typeof x !== 'object') return list;
      if (x.card_type === 19 && x.itemid === 'finder_more_channel') list.push(x);
      for (const v of Object.values(x)) if (v && typeof v === 'object') collect(v, list);
      return list;
    };
    for (const entry of JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).log.entries) {
      const endpoint = new URL(entry.request.url).pathname;
      if (!['/2/!/mi/api/sap', '/2/search/finder'].includes(endpoint)) continue;
      const c = entry.response._loonOriginal?.content || entry.response.content;
      if (!c?.text) continue;
      const before = JSON.parse(c.encoding === 'base64' ? Buffer.from(c.text, 'base64').toString('utf8') : c.text);
      const after = run(entry.request.url, before);
      if (endpoint.endsWith('/sap')) {
        assert.equal(before.data.length, 3);
        assert.equal(after.data.length, 0);
        assert.equal(after.requestInterval, before.requestInterval);
        eggs++; removed += before.data.length;
      } else {
        const oldDrawer = collect(before), keptDrawer = collect(after);
        assert.ok(oldDrawer.length > 0);
        assert.deepEqual(keptDrawer, oldDrawer); drawers += oldDrawer.length;
      }
      assert.deepEqual(run(entry.request.url, after), after);
    }
    assert.ok(eggs && drawers);
    console.log(`真实HAR：${eggs}份彩蛋响应移除${removed}个广告；${drawers}份更多频道保持原样`);
  } catch { console.error('真实HAR验证失败（不输出私人内容）'); process.exitCode = 1; }
}
console.log(`商业推广专项：${count}项通过`);
