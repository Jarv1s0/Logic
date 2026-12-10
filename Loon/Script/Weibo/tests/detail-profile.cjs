// node Loon/Script/Weibo/tests/detail-profile.cjs [本地HAR路径] [--baseline]
// 合成数据不含账号；可选 HAR 仅读取内存，不打印 URL 参数、响应正文或断言差异。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const cp = require('node:child_process');
const args = process.argv.slice(2);
const harPath = args.find(arg => arg !== '--baseline');
const source = args.includes('--baseline')
  ? cp.execFileSync('git', ['show', 'HEAD:Loon/Script/Weibo/weibo_feed.js'], { encoding: 'utf8' })
  : fs.readFileSync(path.join(__dirname, '..', 'weibo_feed.js'), 'utf8');
const plugin = fs.readFileSync(path.join(__dirname, '../../../weibo.lpx'), 'utf8');
let failures = 0;
function test(name, fn) {
  try { fn(); console.log('通过：' + name); }
  catch (error) {
    failures++;
    const location = error.stack?.match(/detail-profile\.cjs:\d+:\d+/)?.[0] || '';
    console.error('失败：' + name + ' ' + location);
  }
}
function replay(endpoint, input, argument) {
  let body, calls = 0;
  vm.runInNewContext(source, {
    $request: { url: 'https://api.weibo.cn' + endpoint },
    $response: { body: JSON.stringify(input) }, $argument: argument,
    $persistentStore: { read: () => null, write: () => { throw Error('禁止写入配置'); } },
    $done: result => { body = result.body; calls++; }
  }, { timeout: 5000 });
  assert.equal(calls, 1);
  return JSON.parse(body);
}
const detailRoutes = ['/2/statuses/container_detail', '/2/statuses/container_detail_comment',
  '/2/statuses/container_detail_forward', '/2/comments/build_comments'];
test('目标接口由插件响应规则覆盖，且不匹配相邻接口', () => {
  const matchers = [...plugin.matchAll(/response if \$\{url\} ~= \/(.+)\/i then/g)].map(m => new RegExp(m[1], 'i'));
  for (const endpoint of [...detailRoutes, '/2/profile/me', '/2/profile/container_timeline']) {
    assert.equal(matchers.filter(re => re.test('https://api.weibo.cn' + endpoint + '?test=1')).length, 1);
    assert.equal(matchers.some(re => re.test('https://api.weibo.cn' + endpoint + '_unknown')), false);
  }
});
for (const endpoint of detailRoutes) test(endpoint + ' 只删明确广告卡，保留普通同型卡和评论分页', () => {
  const normalCard = { category: 'card', data: { card_type: 222, is_ad_card: 0, desc: '普通卡片' } };
  const unknownCard = { category: 'card', data: { card_type: 222, is_ad_card: 'unknown' } };
  const comment = { category: 'comment', data: { text: '正常评论', is_ad_card: 1 } };
  const input = {
    pageHeader: { data: { pageData: { cursor: 'next' }, items: [
      { category: 'detail', type: 'status' }, normalCard, unknownCard,
      ...[true, 1, '1'].map(is_ad_card => ({ category: 'card', data: { card_type: 222, is_ad_card,
        promotion: { monitor_url: [{ wb_real_expo: 'https://example.invalid/ad' }] } } }))
    ] } },
    items: [comment], detailInfo: { status: { text: '正文谈论基金与领会员', user: { vip: true } } },
    moreInfo: { max_id: 'next' }, total_number: 1
  };
  const expected = structuredClone(input);
  expected.pageHeader.data.items = input.pageHeader.data.items.slice(0, 3);
  const output = replay(endpoint, input);
  assert.deepEqual(output, expected);
  assert.deepEqual(replay(endpoint, output), output);
});
test('仅移除资料头部旧版与 fhy 会员广告视图，保留会员身份和未知结构', () => {
  for (const endpoint of ['/2/profile/me', '/2/profile/container_timeline']) {
    for (const itemId of ['vipcenter_out_12_adsystem', 'vipcenter_fhy_out_12_adsystem',
      'vip_status', 'vipcenter_fhy_out_unknown_adsystem', 'vipcenter_other_out_12_adsystem']) {
      const header = { category: 'mine', type: 'header', itemId: 'profileme_mine_head',
        vipIcon: { type: 'icon', iconUrl: 'https://example.invalid/member.png' },
        vipView: { itemId, content1: { contents: [{ content: '会员视图' }] } } };
      const input = { items: [{ category: 'group', header, items: [{ category: 'cell', itemId: 'mainnums_statuses' }] }],
        mineinfo: { vip: true, mbrank: 3 }, moreInfo: { cursor: 'next' } };
      const expected = structuredClone(input);
      if (['vipcenter_out_12_adsystem', 'vipcenter_fhy_out_12_adsystem'].includes(itemId)) delete expected.items[0].header.vipView;
      const output = replay(endpoint, input);
      assert.deepEqual(output, expected);
      assert.deepEqual(replay(endpoint, output), output);
    }
  }
});
test('非资料头部的同名 vipView 及未知路由保持原样', () => {
  const input = { items: [{ category: 'card', type: 'header', itemId: 'ordinary_header',
    vipView: { itemId: 'vipcenter_fhy_out_12_adsystem' }, data: { card_type: 222, is_ad_card: 1 } }] };
  assert.deepEqual(replay('/2/profile/me', input), input);
  assert.deepEqual(replay('/2/unknown', input), input);
});
if (harPath) test('真实 HAR：详情原生广告和领会员横幅消失，正常评论资料分页保留', () => {
  const har = JSON.parse(fs.readFileSync(harPath, 'utf8').replace(/^\uFEFF/, ''));
  let ads = 0, banners = 0, comments = 0;
  for (const entry of har.log.entries) {
    const endpoint = new URL(entry.request.url).pathname;
    if (![...detailRoutes, '/2/profile/me'].includes(endpoint)) continue;
    const content = entry.response._loonOriginal?.content || entry.response.content;
    if (!content?.text) continue;
    const input = JSON.parse(content.encoding === 'base64'
      ? Buffer.from(content.text, 'base64').toString('utf8') : content.text);
    // 旧HAR精确对比完整作者对象：关闭本次新增装饰清理；默认精简另有 rewards.cjs 覆盖。
    const argument = { simpleMode: false, hideRewards: false };
    const output = replay(endpoint, input, argument);
    if (endpoint === '/2/profile/me') {
      const before = input.items.find(item => item.itemId === 'profileme_mine');
      assert.ok(before);
      const expected = structuredClone(before);
      assert.match(expected.header.vipView.itemId, /^vipcenter_fhy_out_\d+_adsystem$/);
      delete expected.header.vipView;
      assert.deepEqual(output.items.find(item => item.itemId === 'profileme_mine'), expected);
      for (const key of ['mineinfo', 'moreInfo', 'pageData', 'config']) assert.deepEqual(output[key], input[key]);
      banners++;
    } else {
      const before = input.pageHeader?.data?.items || [];
      const targets = before.filter(item => item.category === 'card' && item.data?.is_ad_card === 1);
      for (const target of targets) {
        assert.equal(target.data.card_type, 222);
        assert.ok(target.data.promotion.monitor_url.length > 0);
        assert.equal(output.pageHeader.data.items.some(item => item.data?.itemid === target.data.itemid), false);
        ads++;
      }
      if (endpoint === '/2/statuses/container_detail_comment') {
        // 列表原有提示卡与 trend 广告按既有规则清除，普通评论及排序筛选器逐字保留。
        const normal = item => ['comment', 'comment_header_filter'].includes(item.type)
          && ![true, 1, '1'].includes(item.commentAdType)
          && !['广告', '廣告', '相关内容', '相关评论', '推荐', '热推', '推薦', '荐读'].includes(item.data?.adType);
        assert.deepEqual((output.items || []).filter(normal), (input.items || []).filter(normal));
        comments++;
      }
      for (const key of ['moreInfo', 'pageData', 'channelInfo', 'refreshInfo']) assert.deepEqual(output[key], input[key]);
      // 既有处理器会清理正文附属推广/AI 标签；正文、作者及互动计数必须保留。
      for (const key of ['id', 'idstr', 'text', 'text_raw', 'user', 'comments_count', 'reposts_count', 'attitudes_count']) {
        assert.deepEqual(output.detailInfo?.status?.[key], input.detailInfo?.status?.[key]);
      }
    }
    assert.deepEqual(replay(endpoint, output, argument), output);
  }
  assert.ok(ads > 0 && banners > 0 && comments > 0);
  console.log(`真实样本：移除 ${ads} 张详情广告、${banners} 个会员横幅，保留 ${comments} 份评论响应`);
});
process.exitCode = failures ? 1 : 0;
