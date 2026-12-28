const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../weibo.js'), 'utf8');
const plugin = fs.readFileSync(path.join(__dirname, '../../../weibo.lpx'), 'utf8');
const rules = [...plugin.matchAll(/response if \$\{url\} ~= \/(.+?)\/([a-z]*) then script\("([^"]+)"\)/g)].map(m=>({re:new RegExp(m[1],m[2]),script:m[3]}));
const requests = [...plugin.matchAll(/request if \$\{url\} ~= \/(.+?)\/([a-z]*) then script\("([^"]+)"\) with requires_body=(\w+)/g)]
  .map(m => ({ re: new RegExp(m[1],m[2]), script: m[3], body: m[4] }));
const urls = [1,2,12].map(v=>'https://bootpreload.uve.weibo.com/v'+v+'/ad/preload').concat([
  'https://sdkapp.uve.weibo.com/interface/sdk/sdkad.php',
  'https://wbapp.uve.weibo.com/preload/get_ad',
  'https://wbapp.uve.weibo.com/wbapplua/wbpullad.lua'
]);
const sdk=urls[3];
let count=0;
function test(name,fn){fn();count++;console.log('通过：'+name);}
function run(url,input){
  const body=typeof input==='string'?input:JSON.stringify(input);let output,calls=0;
  vm.runInNewContext(source,{$request:{url},$response:{body},$persistentStore:{read:()=>null,write(){assert.fail('开屏不写设置');}},$done(v){output=v.body;calls++;}},{timeout:3000});
  assert.equal(calls,1);return output;
}
function json(url,input){return JSON.parse(run(url,input));}
test('实时开屏所有数字版本在请求阶段返回4016，关闭精简也生效',()=>{
  for (const version of [1,3,12]) for (const suffix of ['', '?x=1', '#response']) {
    const url = `https://bootrealtime.uve.weibo.com/v${version}/ad/realtime${suffix}`;
    const hits = requests.filter(rule => rule.re.test(url));
    assert.equal(hits.length, 1);
    assert.equal(hits[0].body, 'false');
    assert.equal(rules.some(rule => rule.re.test(url)), false, '不得与响应规则重叠');
    let output, calls = 0;
    vm.runInNewContext(source, { $request: { url }, $argument: { simpleMode: false },
      $persistentStore: { read: () => null, write() { assert.fail('不得写配置'); } },
      $httpClient: { get() { assert.fail('不得请求服务端'); }, post() { assert.fail('不得请求服务端'); } },
      $done(result) { calls++; output = result; } }, { timeout: 3000 });
    assert.equal(calls, 1);
    assert.equal(output.response.status, 200);
    assert.deepEqual(JSON.parse(output.response.body), { code: 4016 });
  }
  for (const url of ['https://bootrealtime.uve.weibo.com/vx/ad/realtime',
    'https://bootrealtime.uve.weibo.com/v3/ad/realtime_extra',
    'https://bootrealtime.uve.weibo.com/v3/ad/realtime/other',
    'https://bootrealtime.uve.weibo.com.evil.invalid/v3/ad/realtime']) {
    assert.equal(requests.some(rule => rule.re.test(url)), false);
    let output;
    vm.runInNewContext(source, { $request: { url }, $persistentStore: { read: () => null },
      $done(result) { output = result; } });
    assert.deepEqual(JSON.parse(JSON.stringify(output)), {});
  }
});
test('所有数字版本和双端订单接口均只命中唯一脚本',()=>{
  for(const url of urls)for(const suffix of ['','?x=1','#result']){
    const hits=rules.filter(r=>r.re.test(url+suffix));assert.equal(hits.length,1);assert.match(hits[0].script,/weibo\.js\?v=\d+$/);
  }
  assert.equal(new Set(rules.map(r=>r.script)).size,1);
});
test('精确路径和域名，相邻资源不误拦且逐字透传',()=>{
  const original=' { "ads": [1], "cached_ad": { "ads": [2] } } ';
  const neighbors=urls.flatMap(url=>[url+'_extra',url+'/other',url+'/',url.replace('.uve.weibo.com','.uve.weibo.com.evil.invalid')]).concat([
    'https://bootpreload.uve.weibo.com/vx/ad/preload','https://bootpreload.uve.weibo.com/v2/ad/preload_more',
    'https://wbapp.uve.weibo.com/preload/get_ads','https://sdkapp.uve.weibo.com/interface/sdk/sdkad.phpx',
    'https://wbapp.uve.weibo.com/interface/sdk/sdkad.php','https://sdkapp.uve.weibo.com/preload/get_ad'
  ]);
  for(const url of neighbors){assert.equal(rules.some(r=>r.re.test(url)),false,url);assert.equal(run(url,original),original);}
});
test('ads数组及cached_ad.ads订单清空，不损失身份计数分页',()=>{
  for(const url of urls){
    const input={ads:[{id:'order1'}],cached_ad:{ads:[{id:'cached'}],expires:123},user:{vip:0,mbrank:0},next_cursor:8,count:9,config:{keep:true}};
    const out=json(url,input);assert.deepEqual(out.ads,[]);assert.deepEqual(out.cached_ad,{ads:[],expires:123});
    for(const k of ['user','next_cursor','count','config'])assert.deepEqual(out[k],input[k]);
    assert.equal(run(url,JSON.stringify(out)),JSON.stringify(out));
  }
});
test('ads.creatives对象订单清空但保留其他配置和缓存',()=>{
  for(const url of urls){const out=json(url,{ads:{creatives:[{order_id:3}],other:'keep'},cached_ad:{ads:[1],other:1}});
    assert.deepEqual(out.ads,{creatives:[],other:'keep'});assert.deepEqual(out.cached_ad,{ads:[],other:1});}
});
test('未知订单类型、嵌套正文广告键保持原样',()=>{
  for(const url of urls){
    const input=' { "ads": {"creatives":"unknown"}, "cached_ad": {"ads":null}, "post":{"ads":[1]}, "other":1 } ';
    assert.equal(run(url,input),input);
  }
});
test('现有间隔按类型延长，不修改其他超时定位字段',()=>{
  for (const url of urls) {
    assert.equal(json(url,{ads:[],last_ad_show_interval:'90000'}).last_ad_show_interval,'90000');
    assert.equal(json(url,{ads:[],last_ad_show_interval:999999}).last_ad_show_interval,999999);
  }
  const input={ads:[1],background_delay_display_time:'1',lastAdShow_delay_display_time:3,last_ad_show_interval:999999,needlocation:true,realtime_ad_timeout_duration:7,other_delay:3};
  const out=json(sdk,input);assert.equal(out.background_delay_display_time,'86400');assert.equal(out.lastAdShow_delay_display_time,86400);assert.equal(out.last_ad_show_interval,999999);
  for(const key of ['needlocation','realtime_ad_timeout_duration','other_delay'])assert.equal(out[key],input[key]);
  assert.deepEqual(json(sdk,{ads:[],background_delay_display_time:-1,lastAdShow_delay_display_time:'not-number'}),{ads:[],background_delay_display_time:-1,lastAdShow_delay_display_time:'not-number'});
});
test('SDK纯JSON对象净化正常且缺少订单不新增字段',()=>{
  assert.deepEqual(json(sdk,{ads:[1],count:1}),{ads:[],count:1});
  const body=' { "retcode": 500, "message": "no orders" }\n';assert.equal(run(sdk,body),body);
});
test('SDK JSON+OK包装保留开头空白和尾部每个字节',()=>{
  for(const prefix of ['', ' \n'])for(const tail of ['OK',' OK\r\n','\n\tOK \n']){
    const input=prefix+'{"ads":[1],"cached_ad":{"ads":[2]},"text":"brace } { in string"}'+tail;
    const out=run(sdk,input);assert.ok(out.startsWith(prefix+'{'));assert.ok(out.endsWith(tail));
    assert.deepEqual(JSON.parse(out.slice(prefix.length,out.length-tail.length)),{ads:[],cached_ad:{ads:[]},text:'brace } { in string'});
    assert.equal(run(sdk,out),out);
  }
});
test('SDK拒绝非JSON前缀、JSONP、未知尾缀及多JSON',()=>{
  for(const body of ['banner {"ads":[1]}OK','callback({"ads":[1]});','{"ads":[1]}OKother','{"ads":[1]}OKOK','{"ads":[1]} {}OK','{"ads":[1]}oopsOK','[]OK','trueOK','{"ads": [1] OK','<html>{"ads":[1]}</html>'])assert.equal(run(sdk,body),body);
});
test('非SDK不接受OK包装，全部接口非JSON非对象安全透传',()=>{
  for(const url of urls){
    for(const body of ['', '<html>error</html>', '{broken', 'null','[]','true','42','"text"'])assert.equal(run(url,body),body);
    if(url!==sdk)assert.equal(run(url,'{"ads":[1]}OK'),' {"ads":[1]}OK'.trimStart());
  }
});
test('所有新增主机均由MITM和QUIC回退规则覆盖',()=>{
  const mitm=plugin.split('[MITM]')[1];assert.match(mitm,/\*\.weibo\.com/);
  assert.match(plugin,/AND,\(\(DOMAIN-SUFFIX,weibo\.com\),\(PROTOCOL,QUIC\)\),REJECT/);
  assert.equal(/DOMAIN(?:-SUFFIX)?,\s*(?:sdkapp|wbapp|bootpreload)\.uve\.weibo\.com,\s*REJECT/.test(plugin),false);
});
console.log(`开屏订单与包装：${count} 项全部通过`);
