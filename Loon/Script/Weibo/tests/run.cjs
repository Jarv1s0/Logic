// 单命令运行全部离线微博回归与语法校验；不读取个人 HAR、不访问网络。
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const root = path.join(__dirname, '..');
const checks = [path.join(root, 'weibo.js'), ...fs.readdirSync(__dirname)
  .filter(name => name.endsWith('.cjs')).map(name => path.join(__dirname, name))];
function execute(args) {
  const result = cp.spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}
for (const file of checks) execute(['--check', file]);
for (const suite of ['regression', 'feed', 'cleanup', 'notice-profile', 'detail-profile', 'configuration', 'rewards', 'single-runtime', 'har-options', 'lite-settings', 'boot-orders', 'message-ai', 'hotsearch-title', 'promotions-v28']) {
  console.log('\n=== ' + suite + ' ===');
  execute([path.join(__dirname, suite + '.cjs')]);
}
console.log('\n全部 14 套离线回归（198 项）与 JS/CJS 语法检查通过。');
