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
