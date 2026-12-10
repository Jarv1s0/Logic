const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../weibo_feed.js'), 'utf8');
const plugin = fs.readFileSync(path.join(__dirname, '../../../weibo.lpx'), 'utf8');
const key = 'Logic.Weibo.LiteSimple.v1';
const defaults = {'1':1,'32':1,'5':1,'29':1,'8':0,'2':1,'28':0,'6':1,'7':1,'33':1,'3':1,'9':1,'36':1,'35':1,'25':0};
const lite = action => 'https://weibointl.api.weibo.cn/portal.php?a=' + action;
let count = 0;
function test(name, fn) { fn(); count++; console.log('通过：' + name); }
function run(url, input, store = {}, options = {}) {
  let calls = 0, out, writes = [];
  const context = { $request: {url}, $persistentStore: {
    read(k) { return store[k] ?? null; },
    write(v, k) { writes.push(k); assert.equal(k, key); if (options.throws) throw Error('disk'); if (options.fail) return false; store[k] = v; return true; }
  }, $done(v) { calls++; out = v; } };
  if (!options.request) context.$response = { body: typeof input === 'string' ? input : JSON.stringify(input) };
  vm.runInNewContext(source, context, {timeout: 3000});
  assert.equal(calls, 1);
  return { data: options.request ? JSON.parse(out.response.body) : JSON.parse(out.body), out, writes };
}
test('原生极简页面15项默认值与未知项保留', () => {
  const items = Object.keys(defaults).map(id => ({id, status:'0', content:9, img:'vip'}));
  items.push({id:'999', content:9, status:'locked'});
  const out = run(lite('simple'), {data:{cards:[null, {items}]}, user:{mbrank:0}}).data;
  for (const it of out.data.cards[1].items.slice(0,15)) { assert.equal(it.content, defaults[it.id]); assert.equal(it.status, '10'); }
  assert.deepEqual(out.data.cards[1].items[15], items[15]);
  assert.deepEqual(out.user, {mbrank:0});
});
test('15项逐个翻转保存后读回，不写mainConfig', () => {
  const store = {mainConfig:'{"simpleMode":false}'};
  for (const id of Object.keys(defaults)) {
    const result = run(lite('simple_setting') + '&content=' + encodeURIComponent(id + ':' + (1-defaults[id])), {}, store, {request:true});
    assert.equal(result.out.response.status, 200); assert.equal(result.data.retcode, 0);
  }
  assert.equal(store.mainConfig, '{"simpleMode":false}');
  const saved = JSON.parse(store[key]);
  assert.deepEqual(saved, Object.fromEntries(Object.entries(defaults).map(([id,v])=>[id,1-v])));
  const items = Object.keys(defaults).map(id=>({id}));
  const out = run(lite('simple'), {data:{cards:[{items}]}}, store).data;
  for(const item of out.data.cards[0].items) assert.equal(item.content,saved[item.id]);
});
test('损坏存储和非白名单值安全回退', () => {
  for(const stored of ['{broken','[]','null', '{"1":"0","8":2,"999":1}']) {
    const out=run(lite('simple'),{data:{cards:[{items:[{id:1},{id:8}]}]}},{[key]:stored}).data;
    assert.deepEqual(out.data.cards[0].items.map(it=>it.content),[1,0]);
  }
});
test('非法或缺失content整体不写且不得回本地成功', () => {
  for(const content of [undefined,'','1:2','999:1','1:0,999:1','1:0,8:1,','__proto__:1','1:true','1:00','%ZZ']) {
    const url=lite('simple_setting')+(content===undefined?'':'&content='+encodeURIComponent(content));
    const out=run(url,{}, {},{request:true});
    assert.equal(out.out.response.status,503); assert.notEqual(out.data.retcode,0); assert.deepEqual(out.writes,[]);
  }
});
test('写入false或抛错均失败，response兼容也不假成功', () => {
  for(const options of [{fail:true},{throws:true}]) {
    const url=lite('simple_setting')+'&content=1%3A0';
    assert.equal(run(url,{}, {}, {...options,request:true}).out.response.status,503);
    assert.deepEqual(run(url,{retcode:500,info:'server'}, {}, options).data,{retcode:500,info:'server'});
  }
});
test('编码逗号空格及重复项末值有效，保留其余14项', () => {
  const store={};run(lite('simple_setting')+'&content='+encodeURIComponent(' 1:0, 1:1, 25:1 '),{},store,{request:true});
  assert.deepEqual(JSON.parse(store[key]),{...defaults,'25':1});
});
test('open_app仅改展示偏好，不伪造会员权限和计数', () => {
  const allOff=Object.fromEntries(Object.keys(defaults).map(id=>[id,0]));
  const user={is_vip:0,mbrank:0,endtime:123,friends_count:4};
  const data={vip_info:user,show_pdf_button:0,vip_download_img_orignal:0,assistant_name:['a'],assistant_url:['u'],count:9};
  const out=run(lite('open_app'),{data},{[key]:JSON.stringify(allOff)}).data.data;
  for(const field of ['vip_lite_index_recommand','vip_lite_trend_recommand','vip_lite_search_ent','vip_lite_search_city','at_trends_mode','gray_trends_mode']) assert.equal(out[field],0);
  assert.deepEqual(out.vip_info,user);assert.equal(out.show_pdf_button,0);assert.equal(out.vip_download_img_orignal,0);assert.equal(out.count,9);assert.deepEqual(out.assistant_name,[]);
  for(const id of ['29','8','2','28','6','7']) assert.equal(run(lite('open_app'),{data:{}},{[key]:JSON.stringify({...allOff,[id]:1})}).data.data.vip_lite_trend_recommand,1);
});
test('discover_all三种展示开关和未知结构不混淆', () => {
  const items=[{type:'trends'},{type:'native_topic'},{type:'native_tl'},{type:'normal'},null];
  assert.deepEqual(run(lite('discover_all'),{data:items},{[key]:'{"33":0,"32":0,"5":0}'}).data.data,[{type:'normal'},null]);
});
test('trends移除关闭项且同步order，正常内容分页保留', () => {
  const fields=['user_footprint','banner','discover','profile_accessrecord','topics','native_content','search_topic'];
  const data=Object.fromEntries(fields.map(k=>[k,{text:'normal'}]));data.order=[...fields,'unknown'];data.next_cursor=88;
  const out=run(lite('trends'),{data},{[key]:JSON.stringify(Object.fromEntries(Object.keys(defaults).map(id=>[id,0])))}).data.data;
  assert.deepEqual(out,{order:['unknown'],next_cursor:88});
});
test('图标只遍历受限容器和图标节点，用户会员身份原封不动', () => {
  const user={is_vip:0,status:0,have:false};
  const data={cards:[{items:[{icon_id:1,status:'0',forbidden:1,need_vip:1,lock:1,have:false,user},{status:0,is_vip:0}]}],vip_info:user};
  for(const action of ['appicon','iconstyle','icon','skin']) {
    const out=run(lite(action),{retcode:100,data}).data;
    const icon=out.data.cards[0].items[0];assert.equal(icon.status,0);assert.equal(icon.forbidden,0);assert.equal(icon.have,true);assert.equal(icon.need_vip,0);assert.deepEqual(icon.user,user);assert.deepEqual(out.data.vip_info,user);assert.equal(out.retcode,100);
    assert.deepEqual(out.data.cards[0].items[1],{status:0,is_vip:0});
  }
});
test('主版cn/com图标皮肤精确字段及身份保留', () => {
  for(const tld of ['cn','com']) {
    const base='https://new.vip.weibo.'+tld;
    assert.deepEqual(run(base+'/aj/appicon/list',{data:{list:[{cardType:'1',tag:'会员',version:7,downloadlink:'original'},null],vip:0}}).data,{data:{list:[{cardType:2,tag:'会员',version:7,downloadlink:'original'},null],vip:0}});
    assert.equal(run(base+'/aj/iconstyle/list',{data:{list:[{have:false}]}}).data.data.list[0].have,true);
    assert.equal(run(base+'/littleskin/preview',{data:{skin_info:{status:0},mbrank:0}}).data.data.skin_info.status,1);
    assert.equal(run('https://api.weibo.'+tld+'/2/!/client/light_skin',{data:{canUse:0}}).data.data.canUse,1);
  }
});
test('request仅simple_setting，response不注册设置写请求，邻居路径不拦',()=>{
  const rules=[...plugin.matchAll(/(request|response) if \$\{url\} ~= \/(.+?)\/([a-z]*) then script/g)].map(m=>({phase:m[1],re:new RegExp(m[2],m[3])}));
  assert.deepEqual(rules.filter(r=>r.re.test(lite('simple_setting'))).map(r=>r.phase),['request']);
  for(const url of [lite('simple_setting_extra'),lite('icon_delete'), 'https://new.vip.weibo.cn/aj/appicon/save', 'https://new.vip.weibo.cn/aj/iconstyle/list_extra']) assert.equal(rules.some(r=>r.re.test(url)),false);
});
test('轻享c=weicoabroad完整保留关注推荐双页及原默认分组',()=>{
  const data={defaultPageId:'homeHot',pageDatas:[{pageId:'homeFeed',categories:[{pageDatas:[{title:'全部关注'},{title:'最新微博'}]}]},{pageId:'homeHot',categories:[]}],next_cursor:8};
  const base='https://api.weibo.cn/2/groups/allgroups/v2';
  assert.deepEqual(run(base+'?c=weicoabroad',data).data,data);
  assert.deepEqual(run(base+'?x=1&c=weicoabroad',data).data,data);
  const main=run(base+'?c=iphone',data).data;
  assert.equal(main.defaultPageId,'homeFeed');
  assert.equal(main.pageDatas[0].categories[0].pageDatas[0].title,'最新微博');
  assert.deepEqual(main.pageDatas.map(p=>p.pageId),['homeFeed','homeHot']);
});
console.log(`极简设置与图标：${count} 项全部通过`);
