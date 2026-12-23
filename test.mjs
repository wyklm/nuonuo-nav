import worker from './worker.js';
const store=new Map();
const env={ADMIN_PASSWORD:'test123',NAV_KV:{get:async k=>store.get(k)||null,put:async(k,v)=>store.set(k,v),delete:async k=>store.delete(k)}};
const call=(p,m='GET',body,headers={})=>worker.fetch(new Request('http://x'+p,{method:m,body:body?JSON.stringify(body):undefined,headers}),env);
let r=await call('/'); console.log('首页',r.status,(await r.text()).includes('后台'));
r=await call('/api/data'); let d=await r.json(); console.log('默认数据 分类',d.categories.length,'书签',d.sites.length);
for(const c of d.categories){const n=d.sites.filter(s=>s.cat===c.id).length; console.log('分类',c.name,n); if(n<5) throw new Error(c.name+' 少于5个');}
if(d.categories.length!==6||d.sites.length!==36) throw new Error('默认数据应为6类36个');
r=await call('/api/login','POST',{password:'wrong'}); console.log('错密码',r.status);
r=await call('/api/login','POST',{password:'test123'}); console.log('对密码',r.status);
d.sites.push({id:9999,name:'测试站',url:'https://example.com',desc:'t',cat:d.categories[0].id});
r=await call('/api/data','PUT',d,{'x-admin-password':'test123'}); console.log('增改保存',r.status);
r=await call('/api/data'); d=await r.json(); console.log('回读含测试站',d.sites.some(s=>s.id===9999),'总数',d.sites.length);
d.sites=d.sites.filter(s=>s.id!==9999);
r=await call('/api/data','PUT',d,{'x-admin-password':'test123'});
r=await call('/api/export','GET',null,{'x-admin-password':'test123'}); console.log('导出',r.status,(await r.text()).length>100);
r=await call('/api/data','PUT',d,{}); console.log('无密码改',r.status);

// 管理 API 测试
const envNoToken={ADMIN_PASSWORD:'test123',NAV_KV:env.NAV_KV};
const call2=(p,m='GET',body,headers={},e=env)=>worker.fetch(new Request('http://x'+p,{method:m,body:body?JSON.stringify(body):undefined,headers}),e);
r=await call2('/api/health','GET',null,{},envNoToken); console.log('未设令牌 health',r.status); if(r.status!==503) throw new Error('未设令牌应503');
r=await call2('/api/bookmarks','POST',{name:'x',url:'https://x.com'}); console.log('无令牌加书签',r.status); if(r.status!==503) throw new Error('无令牌应拒绝(未启用)');
env.API_TOKEN='tok123';
r=await call2('/api/bookmarks','POST',{name:'x',url:'https://x.com'}); console.log('设令牌后无令牌加',r.status); if(r.status!==401) throw new Error('无令牌应401');
r=await call2('/api/health','GET',null,{authorization:'Bearer wrong'}); console.log('错令牌',r.status); if(r.status!==401) throw new Error('错令牌应401');
r=await call2('/api/health','GET',null,{authorization:'Bearer tok123'}); let h=await r.json(); console.log('对令牌 health',r.status,h); if(!h.ok) throw new Error('health失败');
r=await call2('/api/data','GET',null,{authorization:'Bearer tok123'}); d=await r.json(); console.log('对令牌读',r.status,d.sites.length);
r=await call2('/api/bookmarks','POST',{name:'接口测试站',url:'https://api-test.example.com',desc:'api',category:'常用'},{authorization:'Bearer tok123'}); console.log('对令牌加书签',r.status,await r.text()); if(r.status!==200) throw new Error('加书签失败');
r=await call2('/api/data'); d=await r.json(); if(!d.sites.some(s=>s.name==='接口测试站')) throw new Error('加完回读不到'); console.log('回读含接口测试站 总数',d.sites.length);
r=await call2('/api/bookmarks','DELETE',{name:'接口测试站'},{authorization:'Bearer tok123'}); console.log('对令牌删书签',r.status,await r.text());
r=await call2('/api/data'); d=await r.json(); if(d.sites.some(s=>s.name==='接口测试站')) throw new Error('删完还在'); console.log('删后总数',d.sites.length);
r=await call2('/api/data','PUT',d,{authorization:'Bearer tok123'}); console.log('对令牌整体保存',r.status); if(r.status!==200) throw new Error('令牌PUT失败');
// v2 合并功能测试：PWA / 快照 / 批量 / 图标置顶 / 安全清洗
r=await call('/'); const home=await r.text();
for(const s of ['manifest.webmanifest','serviceWorker','装到桌面','cycleLayout','toggleTheme','iconFail','后台管理','href="/admin"','导航','收藏','tiles','setMode'])
  if(!home.includes(s)) throw new Error('前台缺功能标记: '+s);
console.log('前台 v3 功能标记齐全（顶栏/双模式/大图标/后台入口）');
r=await call('/admin'); const adminPage=await r.text();
console.log('后台页',r.status,adminPage.length);
for(const s of ['后台管理','管理员密码','概览','书签管理','分类管理','备份快照','导入 / 导出','管理接口','返回前台','退出登录','批量移到此分类','拖拽'])
  if(!adminPage.includes(s)) throw new Error('后台页缺标记: '+s);
if(adminPage===home) throw new Error('后台页不能和前台一样');
console.log('后台独立整页标记齐全');
r=await call('/manifest.webmanifest'); let mf=await r.json();
console.log('PWA manifest',r.status,mf.name,mf.display); if(mf.display!=='standalone') throw new Error('manifest 不对');
r=await call('/sw.js'); console.log('Service Worker',r.status,(await r.text()).includes('nuonuo-nav-v3'));
r=await call('/icon.svg'); console.log('图标',r.status,(await r.text()).includes('<svg'));
// 快照：无密码拒绝、建、列表、改数据、恢复、删
r=await call('/api/snapshots'); console.log('无密码看快照',r.status); if(r.status!==401) throw new Error('快照应要密码');
r=await call('/api/snapshots','POST',{label:'测试快照'},{'x-admin-password':'test123'});
let snap=(await r.json()).snapshot; console.log('建快照',r.status,snap&&snap.label,snap&&snap.sites);
if(!snap||!snap.id) throw new Error('建快照失败');
r=await call('/api/data'); d=await r.json(); const beforeCount=d.sites.length;
d.sites.push({id:8888,name:'快照后加的',url:'https://after.example.com',desc:'',cat:d.categories[0].id});
await call('/api/data','PUT',d,{'x-admin-password':'test123'});
r=await call('/api/data'); d=await r.json(); if(d.sites.length!==beforeCount+1) throw new Error('快照后加站失败');
r=await call('/api/snapshots/restore','POST',{id:snap.id},{'x-admin-password':'test123'});
console.log('恢复快照',r.status,await r.text()); if(r.status!==200) throw new Error('恢复失败');
r=await call('/api/data'); d=await r.json();
if(d.sites.some(s=>s.id===8888)||d.sites.length!==beforeCount) throw new Error('恢复后数据不对');
r=await call('/api/snapshots','GET',null,{'x-admin-password':'test123'});
let snaps=(await r.json()).snapshots; console.log('快照列表',snaps.length,'含恢复前自动备份',snaps.some(m=>m.label==='恢复前自动备份'));
if(!snaps.some(m=>m.label==='恢复前自动备份')) throw new Error('恢复前应自动备份');
r=await call('/api/snapshots','DELETE',{id:snap.id},{'x-admin-password':'test123'}); console.log('删快照',r.status);
r=await call('/api/snapshots/restore','POST',{id:'不存在'},{'x-admin-password':'test123'});
console.log('恢复不存在快照',r.status); if(r.status!==404) throw new Error('应404');
// 批量接口：移动+置顶、删除
r=await call2('/api/bookmarks','POST',{name:'批量站A',url:'https://a.example.com',category:'常用',icon:'⭐',pinned:true},{authorization:'Bearer tok123'});
let siteA=(await r.json()).site; console.log('加带图标置顶站',r.status,siteA.icon,siteA.pinned);
if(siteA.icon!=='⭐'||!siteA.pinned) throw new Error('图标/置顶没存住');
r=await call2('/api/bookmarks/batch','POST',{ids:[siteA.id],category:'开发',pinned:false},{authorization:'Bearer tok123'});
console.log('批量移动+取消置顶',r.status,await r.text());
r=await call('/api/data'); d=await r.json();
let moved=d.sites.find(s=>s.id===siteA.id);
if(!moved||moved.pinned||d.categories.find(c=>c.id===moved.cat).name!=='开发') throw new Error('批量移动不对');
r=await call2('/api/bookmarks/batch','POST',{ids:[siteA.id],delete:true},{authorization:'Bearer tok123'});
console.log('批量删除',r.status,await r.text());
r=await call('/api/data'); d=await r.json(); if(d.sites.some(s=>s.id===siteA.id)) throw new Error('批量删除没删掉');
// 安全清洗：javascript: 网址被剔除、坏分类归到第一类
r=await call('/api/data'); d=await r.json();
d.sites.push({id:7777,name:'坏站',url:'javascript:alert(1)',desc:'',cat:99999});
d.sites.push({id:7778,name:'<script>x</script>',url:'https://ok.example.com',desc:'',cat:99999});
await call('/api/data','PUT',d,{'x-admin-password':'test123'});
r=await call('/api/data'); d=await r.json();
if(d.sites.some(s=>s.id===7777)) throw new Error('javascript 网址应被剔除');
let okSite=d.sites.find(s=>s.id===7778);
if(!okSite||okSite.cat!==d.categories[0].id) throw new Error('坏分类应归第一类');
console.log('安全清洗通过');
d.sites=d.sites.filter(s=>s.id!==7778);
await call('/api/data','PUT',d,{'x-admin-password':'test123'});
r=await call2('/api/health','GET',null,{authorization:'Bearer tok123'}); h=await r.json();
console.log('health v3',h.version,h.features); if(h.version!=='3.0') throw new Error('版本不对');
console.log('全部测试通过');
