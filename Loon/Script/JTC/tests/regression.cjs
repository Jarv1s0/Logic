const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const source = fs.readFileSync(path.join(__dirname, '../jtc.js'), 'utf8');
const plugin = fs.readFileSync(path.join(__dirname, '../../../JTC_checkin.lpx'), 'utf8');

function extractRule(text) {
  const m = text.match(/^response if \$\{url\} ~= \/(.+)\/([ims]*) then script\(/m);
  assert.ok(m, 'plugin should define response capture rule');
  return new RegExp(m[1], m[2]);
}

function createHarness(opts = {}) {
  const store = new Map(Object.entries(opts.store ?? {}));
  const logs = [];
  const notifications = [];
  const requests = [];
  const doneValues = [];

  let resolveDone;
  const donePromise = new Promise(resolve => { resolveDone = resolve; });

  const sandbox = {
    console: { log: msg => logs.push(String(msg)) },
    setTimeout: (fn) => { fn(); return 0; },
    TextDecoder,
    $persistentStore: {
      read: key => (store.has(key) ? store.get(key) : null),
      write: (val, key) => { store.set(key, String(val)); return true; },
    },
    $notification: {
      post: (title, sub, content) => notifications.push({ title, sub, content }),
    },
    $httpClient: {
      post: (req, cb) => {
        requests.push({ method: 'POST', req });
        const reply = opts.onHttp ? opts.onHttp('POST', req) : { status: 200, body: '{}' };
        cb(null, { status: reply.status ?? 200, headers: {} }, reply.body ?? '{}');
      },
      get: (req, cb) => {
        requests.push({ method: 'GET', req });
        const reply = opts.onHttp ? opts.onHttp('GET', req) : { status: 200, body: '{}' };
        cb(null, { status: reply.status ?? 200, headers: {} }, reply.body ?? '{}');
      },
    },
    $done: value => {
      doneValues.push(value);
      resolveDone(value);
    },
  };

  if (opts.loon !== false) sandbox.$loon = 'iPhone 3.5.5(1037)';
  if (opts.argument !== undefined) sandbox.$argument = opts.argument;
  if (opts.request !== undefined) sandbox.$request = opts.request;
  if (opts.response !== undefined) sandbox.$response = opts.response;

  vm.runInNewContext(source, sandbox);
  return { store, logs, notifications, requests, doneValues, donePromise };
}

(async () => {
  const captureRegex = extractRule(plugin);
  assert.ok(captureRegex.test('https://www.jslife.com.cn/wxhttp/weixin/xcx/get_openid_by_code'));
  assert.ok(!captureRegex.test('https://mbr.jparking.cn/member-core-gateway/integral/v2/show/query'));

  // 1) 插件配置指向仓库内脚本
  assert.ok(plugin.includes('https://raw.githubusercontent.com/Jarv1s0/Logic/master/Loon/Script/JTC/jtc.js?v=20261228-1'));
  assert.ok(/^#!date = \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/m.test(plugin));

  // 2) 抓包应跳过无 userId 的游客态响应
  const hGuest = createHarness({
    request: { url: 'https://www.jslife.com.cn/wxhttp/weixin/xcx/get_openid_by_code' },
    response: { body: JSON.stringify({ data: { token: 'guest-tok', openId: 'oid-1' } }) },
    argument: { capture: true, notify: true },
  });
  await hGuest.donePromise;
  assert.equal(hGuest.store.get('jtc_data'), undefined);
  assert.equal(hGuest.notifications.length, 0);
  assert.ok(hGuest.logs.some(l => l.includes('跳过未登录态响应')));

  // 3) 抓包有效登录态时应自动清理同 openId 游客槽位，且日志不打印明文手机号/ID
  const hReal = createHarness({
    store: {
      jtc_data: JSON.stringify([
        { token: 'guest-1', userId: '', openId: 'oid-1', mobile: '', capturedAt: 1 },
        { token: 'other-user-tok', userId: 'u-other', openId: 'oid-other', mobile: '13900000000', capturedAt: 2 },
      ]),
    },
    request: { url: 'https://www.jslife.com.cn/wxhttp/weixin/xcx/get_openid_by_code' },
    response: { body: JSON.stringify({ obj: { token: 'real-tok', userId: 'u-12345', serviceId: 'oid-1', telephone: '13812345678' } }) },
    argument: { capture: true, notify: true },
  });
  await hReal.donePromise;
  const saved = JSON.parse(hReal.store.get('jtc_data'));
  assert.equal(saved.length, 2);
  assert.equal(saved[0].userId, 'u-other');
  assert.equal(saved[1].userId, 'u-12345');
  assert.ok(hReal.logs.every(l => !l.includes('13812345678') && !l.includes('u-12345') && !l.includes('oid-1')));

  // 4) Loon 下 timeout 必须为 20000ms，auto-cookie 为 false；跳过无 userId 游客槽位且 signStatus=2 识别为失效
  const hCronLoon = createHarness({
    loon: true,
    store: {
      jtc_data: JSON.stringify([
        { token: 'guest-1', userId: '', openId: 'oid-1', mobile: '', capturedAt: 1 },
        { token: 'real-tok', userId: 'u-12345', openId: 'oid-1', mobile: '13812345678', capturedAt: 2 },
      ]),
    },
    argument: { doBrowse: false, videoMax: '0', notify: true, debugTasks: false },
    onHttp: (method, req) => {
      if (req.url.includes('/show/query')) {
        return { status: 200, body: JSON.stringify({ code: '0', success: true, data: { infoArea: { userIntegral: 0 }, signArea: { signStatus: 2 } } }) };
      }
      return { status: 200, body: JSON.stringify({ code: '0', success: true, data: [] }) };
    },
  });
  await hCronLoon.donePromise;
  assert.equal(hCronLoon.requests.length, 1);
  assert.equal(hCronLoon.requests[0].req.timeout, 20000);
  assert.equal(hCronLoon.requests[0].req['auto-cookie'], false);
  assert.ok(hCronLoon.notifications[0].content.includes('成功0个, 失败1个'));
  assert.ok(!hCronLoon.logs.some(l => l.includes('今日已签到')));

  // 5) Surge 下 timeout 必须为 20 秒
  const hCronSurge = createHarness({
    loon: false,
    store: {
      jtc_data: JSON.stringify([
        { token: 'real-tok', userId: 'u-12345', openId: 'oid-1', mobile: '', capturedAt: 2 },
      ]),
    },
    argument: 'doBrowse=false&videoMax=0&notify=true',
    onHttp: () => ({
      status: 200,
      body: JSON.stringify({ code: '0', success: true, data: { infoArea: { userIntegral: 12 }, signArea: { signStatus: 1 } } }),
    }),
  });
  await hCronSurge.donePromise;
  const showReq = hCronSurge.requests.find(r => r.req.url.includes('/show/query'));
  assert.ok(showReq);
  assert.equal(showReq.req.timeout, 20);
  assert.ok(hCronSurge.logs.some(l => l.includes('今日已签到')));
  assert.ok(hCronSurge.notifications[0].content.includes('成功1个, 失败0个'));

  // 6) capture=false 时即使触发 response 也不写入存储
  const hCaptureOff = createHarness({
    request: { url: 'https://www.jslife.com.cn/wxhttp/weixin/xcx/get_openid_by_code' },
    response: { body: JSON.stringify({ obj: { token: 'real-tok', userId: 'u-1', serviceId: 'oid-1' } }) },
    argument: { capture: false, notify: true },
  });
  await hCaptureOff.donePromise;
  assert.equal(hCaptureOff.store.get('jtc_data'), undefined);

  // 7) 通知格式：已签到且有额外收益时保留 +gained
  let showCalls = 0;
  const hAlreadyWithGain = createHarness({
    loon: true,
    store: {
      jtc_data: JSON.stringify([
        { token: 'real-tok', userId: 'u-12345', openId: 'oid-1', mobile: '', capturedAt: 2 },
      ]),
    },
    argument: { doBrowse: false, videoMax: '0', notify: true },
    onHttp: (method, req) => {
      if (req.url.includes('/show/query')) {
        showCalls += 1;
        return {
          status: 200,
          body: JSON.stringify({
            code: '0',
            success: true,
            data: { infoArea: { userIntegral: showCalls > 1 ? 22 : 12 }, signArea: { signStatus: 1 } },
          }),
        };
      }
      return { status: 200, body: JSON.stringify({ code: '0', success: true, data: [] }) };
    },
  });
  await hAlreadyWithGain.donePromise;
  assert.ok(
    hAlreadyWithGain.notifications[0].content.includes('12+10 (已签到)'),
    'unexpected notify content: ' + JSON.stringify(hAlreadyWithGain.notifications[0]) + ' logs=' + JSON.stringify(hAlreadyWithGain.logs)
  );

  console.log('OK: all 7 JTC regression checks passed');
})();
