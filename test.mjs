import worker from './worker.js';
const store=new Map();
const env={ADMIN_PASSWORD:'test123',NAV_KV:{get:async k=>store.get(k)||null,put:async(k,v)=>store.set(k,v)}};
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
console.log('全部测试通过');
