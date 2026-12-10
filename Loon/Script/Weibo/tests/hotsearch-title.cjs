// 热搜标题真机结构的合成回归；可选 HAR 仅读内存，不打印私人内容或断言差异。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../weibo.js'), 'utf8');
const api = endpoint => 'https://api.weibo.cn/2/' + endpoint;
function run(url, input, argument) {
  let output, calls = 0;
  vm.runInNewContext(source, { $request: { url }, $response: { body: JSON.stringify(input) },
    $argument: argument, $persistentStore: { read: () => null, write: () => assert.fail('不得写配置') },
    $done: value => { output = JSON.parse(value.body); calls++; } }, { timeout: 5000 });
  assert.equal(calls, 1);
  return output;
}
const title = { category: 'cell', type: 'picCard', itemExt: { filterType: 'search' },
  style: { background: { type: 'image', imgUrl: 'https://simg.s.weibo.com/imgtool/20261203_band_ai_title_v5.png', darkMode: 'urlAppend' } },
  picCard: { iconUrl: 'https://simg.s.weibo.com/imgtool/20261106_finder_new_click.png',
    style: { width: 106, height: 40 }, hotPoints: [{ click: {
      scheme: 'sinaweibo://messagelist?send_from=trending_discover_zhisou&uid=synthetic' } }] } };
const hot = { category: 'card', data: { card_type: 17, col: 2, group: [{ word: '虚构热搜', icon: '保留热搜标记' }] } };
const input = { header: { data: { items: [{ category: 'group', items: [title, hot] }] } }, moreInfo: { cursor: 'next' } };
let count = 0;
function test(name, fn) { fn(); count++; console.log('通过：' + name); }
test('图片标题改为纯文字，同时保留热搜列表和布局容器', () => {
  for (const endpoint of ['search/finder', 'search/container_timeline', 'search/container_discover']) {
    const output = run(api(endpoint), input);
    const replaced = output.header.data.items[0].items[0];
    assert.equal(replaced.type, 'title');
    assert.equal(replaced.title.content, '微博热搜');
    assert.equal(replaced.picCard, undefined);
    assert.equal(replaced.style.background.imgUrl, undefined);
    assert.equal(replaced.style.background.type, 'color');
    assert.deepEqual(replaced.itemExt, title.itemExt);
    assert.deepEqual(output.header.data.items[0].items[1], hot);
    assert.deepEqual(output.moreInfo, input.moreInfo);
    assert.deepEqual(run(api(endpoint), output), output);
  }
});
test('关闭界面精简保留原始图片及智搜点击入口', () => {
  assert.deepEqual(run(api('search/finder'), input, { simpleMode: false }), input);
});
test('相邻图片名称、其他点击路由及非发现页不修改', () => {
  for (const changed of [
    { ...title, style: { background: { ...title.style.background, imgUrl: title.style.background.imgUrl + '.extra' } } },
    { ...title, picCard: { ...title.picCard, iconUrl: title.picCard.iconUrl + '.extra' } },
    { ...title, picCard: { ...title.picCard, hotPoints: [{ click: { scheme: 'sinaweibo://messagelist?send_from=normal' } }] } },
    { ...title, category: 'feed' }
  ]) assert.deepEqual(run(api('search/finder'), { items: [changed] }), { items: [changed] });
  for (const endpoint of ['statuses/container_timeline', 'profile/me', 'search/finder_extra']) {
    assert.deepEqual(run(api(endpoint), input), input);
  }
});
test('缺失或未知图片结构保持原样且处理仅结束一次', () => {
  for (const item of [{ category: 'cell', type: 'picCard' }, { ...title, picCard: null },
    { ...title, picCard: { ...title.picCard, hotPoints: null } }]) {
    assert.deepEqual(run(api('search/finder'), { items: [item] }), { items: [item] });
  }
});
if (process.argv[2]) {
  try {
    let matches = 0;
    for (const entry of JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).log.entries) {
      if (new URL(entry.request.url).pathname !== '/2/search/finder') continue;
      const c = entry.response._loonOriginal?.content || entry.response.content;
      if (!c?.text) continue;
      const before = JSON.parse(c.encoding === 'base64' ? Buffer.from(c.text, 'base64').toString('utf8') : c.text);
      const after = run(entry.request.url, before);
      const old = before.header.data.items[0].items;
      const kept = after.header.data.items[0].items;
      assert.equal(old[1].style.background.imgUrl, title.style.background.imgUrl);
      assert.equal(kept[1].title.content, '微博热搜');
      assert.equal(kept[1].picCard, undefined);
      assert.equal(kept[1].style.background.imgUrl, undefined);
      // 原有推广热搜继续过滤；普通热搜内容、双列布局与图标逐字保留。
      const expectedHot = structuredClone(old.find(x => x.data?.card_type === 17));
      expectedHot.data.group = expectedHot.data.group.filter(x => x.ad_marked !== true && !x.promotion
        && !(typeof x.itemid === 'string' && /is_ad_pos|city_code/.test(x.itemid)));
      assert.deepEqual(kept.find(x => x.data?.card_type === 17), expectedHot);
      assert.deepEqual(run(entry.request.url, after), after);
      for (const key of ['moreInfo', 'pageData', 'refreshInfo']) assert.deepEqual(after[key], before[key]);
      matches++;
    }
    assert.ok(matches > 0);
    console.log(`真实HAR：${matches}份发现页标题去除双侧智搜图标，热搜列表完整保留`);
  } catch { console.error('真实HAR回放失败：结构或不变量不符（不输出私人内容）'); process.exitCode = 1; }
}
console.log(`热搜标题：${count}项合成回归通过`);
