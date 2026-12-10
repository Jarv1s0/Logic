// 本地默认强净化HAR不变量验证；不输出URL、账号、正文或断言差异。
// node Loon/Script/Weibo/tests/har-default.cjs <本地HAR路径>
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const harPath = process.argv[2];
assert.ok(harPath, '需提供本地HAR路径');
const source = fs.readFileSync(path.join(__dirname, '../weibo_feed.js'), 'utf8');
const plugin = fs.readFileSync(path.join(__dirname, '../../../weibo.lpx'), 'utf8');
const rules = [...plugin.matchAll(/response if \$\{url\} ~= \/(.+?)\/([a-z]*) then script\("([^\"]+)"\)/g)]
  .filter(m => m[3].includes('/weibo_feed.js?')).map(m => new RegExp(m[1], m[2]));
function run(url, input) {
  let calls = 0, output;
  vm.runInNewContext(source, {
    $request: { url }, $response: { body: JSON.stringify(input) },
    $persistentStore: { read() { return null; }, write() { assert.fail(); } },
    $done(value) { calls++; output = JSON.parse(value.body); }
  }, { timeout: 5000 });
  assert.equal(calls, 1);
  return output;
}
function verify(before, after) {
  if (!before || typeof before !== 'object' || !after || typeof after !== 'object') return;
  for (const key of ['text', 'text_raw', 'attitudes_count', 'comments_count', 'reposts_count',
    'verified', 'verified_type', 'mbtype', 'mbrank', 'screen_name', 'followers_count', 'friends_count',
    'pageData', 'moreInfo', 'refreshInfo', 'max_id', 'next_cursor', 'error_code', 'error']) {
    if (Object.hasOwn(before, key)) assert.deepEqual(after[key], before[key]);
  }
  if (Array.isArray(before) && Array.isArray(after)) {
    // 按稳定ID核对保留的内容；无ID结构由合成测试逐类覆盖。
    const identity = item => item && typeof item === 'object' ? String(item.idstr ?? item.id ?? item.itemId ?? item.data?.idstr ?? item.data?.id ?? '') : '';
    for (const item of after) {
      const id = identity(item);
      if (!id) continue;
      const old = before.find(candidate => identity(candidate) === id);
      if (old) verify(old, item);
    }
  } else {
    for (const key of Object.keys(after)) if (Object.hasOwn(before, key)) verify(before[key], after[key]);
  }
}
let total = 0, changed = 0, failed = 0;
for (const entry of JSON.parse(fs.readFileSync(harPath, 'utf8').replace(/^\uFEFF/, '')).log.entries) {
  const url = entry.request.url;
  if (!rules.some(rule => rule.test(url))) continue;
  const content = entry.response._loonOriginal?.content || entry.response.content;
  if (!content?.text) continue;
  let input;
  try { input = JSON.parse(content.encoding === 'base64' ? Buffer.from(content.text, 'base64').toString('utf8') : content.text); }
  catch { continue; }
  total++;
  try {
    const output = run(url, input);
    verify(input, output);
    assert.deepEqual(run(url, output), output, '应保持幂等');
    if (JSON.stringify(input) !== JSON.stringify(output)) changed++;
  } catch { failed++; }
}
console.log(`默认强净化HAR：${total} 份JSON响应，${changed} 份有改写，${failed} 份不变量失败`);
assert.ok(total > 0, 'HAR需覆盖插件目标接口');
process.exitCode = failed ? 1 : 0;
