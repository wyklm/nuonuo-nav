// 诺诺导航 nuonuo-nav（仿制自 AnGe-Panel 风格，非官方）
// 单文件 Worker：KV 绑定 NAV_KV，环境变量 ADMIN_PASSWORD（后台密码）、API_TOKEN（管理接口令牌，未设则接口关闭）
const DEFAULT_DATA = {"categories": [{"id": 1, "name": "常用"}, {"id": 2, "name": "AI 工具"}, {"id": 3, "name": "开发"}, {"id": 4, "name": "视频影音"}, {"id": 5, "name": "搜索资讯"}, {"id": 6, "name": "云服务"}], "sites": [{"id": 1, "name": "Google", "url": "https://www.google.com", "desc": "全球搜索", "cat": 1}, {"id": 2, "name": "百度", "url": "https://www.baidu.com", "desc": "中文搜索", "cat": 1}, {"id": 3, "name": "必应 Bing", "url": "https://www.bing.com", "desc": "微软搜索", "cat": 1}, {"id": 4, "name": "知乎", "url": "https://www.zhihu.com", "desc": "问答社区", "cat": 1}, {"id": 5, "name": "微博", "url": "https://weibo.com", "desc": "社交资讯", "cat": 1}, {"id": 6, "name": "淘宝", "url": "https://www.taobao.com", "desc": "购物", "cat": 1}, {"id": 7, "name": "ChatGPT", "url": "https://chatgpt.com", "desc": "AI 对话", "cat": 2}, {"id": 8, "name": "Claude", "url": "https://claude.ai", "desc": "AI 对话", "cat": 2}, {"id": 9, "name": "Gemini", "url": "https://gemini.google.com", "desc": "谷歌 AI", "cat": 2}, {"id": 10, "name": "DeepSeek", "url": "https://chat.deepseek.com", "desc": "深度求索 AI", "cat": 2}, {"id": 11, "name": "豆包", "url": "https://www.doubao.com", "desc": "字节 AI 助手", "cat": 2}, {"id": 12, "name": "Kimi", "url": "https://www.kimi.com", "desc": "月之暗面 AI", "cat": 2}, {"id": 13, "name": "GitHub", "url": "https://github.com", "desc": "代码托管", "cat": 3}, {"id": 14, "name": "GitLab", "url": "https://gitlab.com", "desc": "代码托管", "cat": 3}, {"id": 15, "name": "Stack Overflow", "url": "https://stackoverflow.com", "desc": "编程问答", "cat": 3}, {"id": 16, "name": "MDN", "url": "https://developer.mozilla.org", "desc": "Web 开发文档", "cat": 3}, {"id": 17, "name": "npm", "url": "https://www.npmjs.com", "desc": "JS 包仓库", "cat": 3}, {"id": 18, "name": "Docker Hub", "url": "https://hub.docker.com", "desc": "容器镜像仓库", "cat": 3}, {"id": 19, "name": "YouTube", "url": "https://www.youtube.com", "desc": "视频", "cat": 4}, {"id": 20, "name": "哔哩哔哩", "url": "https://www.bilibili.com", "desc": "视频弹幕", "cat": 4}, {"id": 21, "name": "抖音", "url": "https://www.douyin.com", "desc": "短视频", "cat": 4}, {"id": 22, "name": "腾讯视频", "url": "https://v.qq.com", "desc": "影视", "cat": 4}, {"id": 23, "name": "爱奇艺", "url": "https://www.iqiyi.com", "desc": "影视", "cat": 4}, {"id": 24, "name": "网易云音乐", "url": "https://music.163.com", "desc": "音乐", "cat": 4}, {"id": 25, "name": "DuckDuckGo", "url": "https://duckduckgo.com", "desc": "隐私搜索", "cat": 5}, {"id": 26, "name": "今日头条", "url": "https://www.toutiao.com", "desc": "资讯推荐", "cat": 5}, {"id": 27, "name": "新浪新闻", "url": "https://news.sina.com.cn", "desc": "新闻", "cat": 5}, {"id": 28, "name": "网易新闻", "url": "https://news.163.com", "desc": "新闻", "cat": 5}, {"id": 29, "name": "澎湃新闻", "url": "https://www.thepaper.cn", "desc": "新闻", "cat": 5}, {"id": 30, "name": "36氪", "url": "https://36kr.com", "desc": "科技资讯", "cat": 5}, {"id": 31, "name": "Cloudflare", "url": "https://dash.cloudflare.com", "desc": "Cloudflare 控制台", "cat": 6}, {"id": 32, "name": "阿里云", "url": "https://www.aliyun.com", "desc": "云服务器", "cat": 6}, {"id": 33, "name": "腾讯云", "url": "https://cloud.tencent.com", "desc": "云服务器", "cat": 6}, {"id": 34, "name": "华为云", "url": "https://www.huaweicloud.com", "desc": "云服务器", "cat": 6}, {"id": 35, "name": "Vercel", "url": "https://vercel.com", "desc": "前端部署", "cat": 6}, {"id": 36, "name": "Netlify", "url": "https://www.netlify.com", "desc": "静态站部署", "cat": 6}]};
const KEY = "nav_data";
async function getData(env){
  if(env.NAV_KV){ const v = await env.NAV_KV.get(KEY); if(v) return JSON.parse(v); }
  return JSON.parse(JSON.stringify(DEFAULT_DATA));
}
async function saveData(env,data){ if(env.NAV_KV) await env.NAV_KV.put(KEY, JSON.stringify(data)); }
function auth(req,env){
  const pw = env.ADMIN_PASSWORD || "admin";
  return req.headers.get("x-admin-password") === pw;
}
// 管理 API 令牌鉴权：环境变量 API_TOKEN，未设时接口关闭
function apiAuth(req,env){
  if(!env.API_TOKEN) return json({ok:false,error:"管理 API 未启用：请先设置环境变量 API_TOKEN"},503);
  const h = req.headers.get("authorization") || "";
  if(h !== "Bearer " + env.API_TOKEN) return json({ok:false,error:"令牌错误"},401);
  return null;
}
const json = (o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{"content-type":"application/json;charset=utf-8"}});
export default {
  async fetch(req, env){
    const url = new URL(req.url);
    // 管理 API（供诺诺管理）：Authorization: Bearer <API_TOKEN>
    if(url.pathname === "/api/health" && req.method==="GET"){
      const e = apiAuth(req,env); if(e) return e;
      const d = await getData(env);
      return json({ok:true,api:true,categories:d.categories.length,sites:d.sites.length});
    }
    if(url.pathname === "/api/bookmarks" && req.method==="POST"){
      const e = apiAuth(req,env); if(e) return e;
      const b = await req.json().catch(()=>({}));
      if(!b.name || !b.url) return json({ok:false,error:"name 和 url 必填"},400);
      const d = await getData(env);
      let cat = d.categories.find(c=>c.id===b.cat || c.name===b.category);
      if(!cat){ cat = {id:Math.max(0,...d.categories.map(c=>c.id),...d.sites.map(s=>s.id))+1, name:b.category||"常用"}; d.categories.push(cat); }
      const site = {id:Math.max(0,...d.categories.map(c=>c.id),...d.sites.map(s=>s.id))+1, name:b.name, url:b.url, desc:b.desc||"", cat:cat.id};
      d.sites.push(site); await saveData(env,d);
      return json({ok:true,site,category:cat.name});
    }
    if(url.pathname === "/api/bookmarks" && req.method==="DELETE"){
      const e = apiAuth(req,env); if(e) return e;
      const b = await req.json().catch(()=>({}));
      const name = b.name || url.searchParams.get("name");
      const target = b.url || url.searchParams.get("url");
      if(!name && !target) return json({ok:false,error:"请提供 name 或 url"},400);
      const d = await getData(env);
      const before = d.sites.length;
      d.sites = d.sites.filter(s=>!(name && s.name===name) && !(target && s.url===target));
      const deleted = before - d.sites.length;
      if(!deleted) return json({ok:false,error:"没找到这个书签",deleted:0},404);
      await saveData(env,d);
      return json({ok:true,deleted,sites:d.sites.length});
    }
    if(url.pathname === "/api/data" && req.method==="GET"){
      // 带令牌时校验令牌（管理读）；不带令牌是首页公开读
      if(req.headers.get("authorization")){ const e = apiAuth(req,env); if(e) return e; }
      return json(await getData(env));
    }
    if(url.pathname === "/api/data" && req.method==="PUT"){
      // 后台密码或管理令牌任一通过即可整体保存
      if(req.headers.get("authorization")){ const e = apiAuth(req,env); if(e) return e; }
      else if(!auth(req,env)) return json({error:"密码错误"},401);
      const data = await req.json();
      if(!Array.isArray(data.categories)||!Array.isArray(data.sites)) return json({error:"格式不对"},400);
      await saveData(env,data); return json({ok:true});
    }
    if(url.pathname === "/api/login" && req.method==="POST"){
      const b = await req.json().catch(()=>({}));
      return auth(new Request(req.url,{headers:{"x-admin-password":b.password||""}}),env) ? json({ok:true}) : json({error:"密码错误"},401);
    }
    if(url.pathname === "/api/export"){
      if(!auth(req,env)) return json({error:"密码错误"},401);
      return new Response(JSON.stringify(await getData(env),null,2),{headers:{"content-type":"application/json","content-disposition":"attachment; filename=nav-backup.json"}});
    }
    return new Response(HTML,{headers:{"content-type":"text/html;charset=utf-8"}});
  }
};
const HTML = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>诺诺导航</title><style>
*{box-sizing:border-box;margin:0}body{font-family:system-ui,"PingFang SC","Microsoft YaHei",sans-serif;color:#fff;min-height:100vh;
background:linear-gradient(135deg,#0f2027,#203a43,#2c5364) fixed;padding:24px 16px 60px}
.wrap{max-width:1180px;margin:0 auto}
#clock{text-align:center;font-size:56px;font-weight:200;letter-spacing:2px;text-shadow:0 2px 20px #0008}
#date{text-align:center;opacity:.85;margin:4px 0 22px}
.search{display:flex;gap:8px;max-width:640px;margin:0 auto 30px;background:#ffffff22;backdrop-filter:blur(14px);
border:1px solid #ffffff33;border-radius:999px;padding:6px}
.search select,.search input{background:transparent;border:0;color:#fff;outline:0;font-size:15px}
.search select option{color:#111}.search input{flex:1;padding:8px}.search input::placeholder{color:#ffffffaa}
.search button{background:#fff;color:#203a43;border:0;border-radius:999px;padding:8px 22px;cursor:pointer;font-weight:600}
h2{font-size:17px;margin:26px 4px 12px;text-shadow:0 1px 8px #0009}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
.card{display:flex;gap:12px;align-items:center;background:#ffffff1c;backdrop-filter:blur(14px);
border:1px solid #ffffff2a;border-radius:16px;padding:14px;color:#fff;text-decoration:none;transition:.18s}
.card:hover{background:#ffffff33;transform:translateY(-2px)}
.card .ico{width:40px;height:40px;border-radius:10px;flex:none;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;color:#fff;text-shadow:0 1px 3px #0006}
.card b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.card span{font-size:12px;opacity:.75;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.top{position:fixed;right:16px;bottom:16px;display:flex;gap:8px}
.top button{background:#ffffff2a;backdrop-filter:blur(10px);color:#fff;border:1px solid #ffffff3a;
border-radius:999px;padding:10px 18px;cursor:pointer}
dialog{border:0;border-radius:18px;padding:22px;width:min(92vw,560px);max-height:86vh;overflow:auto}
dialog::backdrop{background:#0009}dialog input,dialog select{width:100%;padding:9px;margin:5px 0 10px;
border:1px solid #ccc;border-radius:9px}dialog button{padding:8px 16px;border-radius:9px;border:0;cursor:pointer;margin:3px}
.primary{background:#2c7be5;color:#fff}.row{display:flex;justify-content:space-between;align-items:center;
padding:7px 0;border-bottom:1px solid #eee;font-size:14px}.row button{padding:3px 10px}
@media(max-width:600px){#clock{font-size:40px}.grid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}}
</style></head><body><div class="wrap">
<div id="clock"></div><div id="date"></div>
<form class="search" id="sf"><select id="eng">
<option value="https://www.google.com/search?q=">Google</option>
<option value="https://www.bing.com/search?q=">Bing</option>
<option value="https://www.baidu.com/s?wd=">百度</option>
<option value="https://duckduckgo.com/?q=">DuckDuckGo</option></select>
<input id="q" placeholder="搜索，或输入关键词过滤书签…"><button>搜索</button></form>
<div id="main"></div></div>
<div class="top"><button onclick="openAdmin()">⚙ 后台</button></div>
<dialog id="dlg"></dialog>
<script>
let D={categories:[],sites:[]},PW=sessionStorage.getItem('pw')||'';
const $=id=>document.getElementById(id);
function tick(){const n=new Date();$('clock').textContent=n.toTimeString().slice(0,5);
$('date').textContent=n.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'});}
tick();setInterval(tick,10000);
const ico=n=>{let h=0;for(const c of n)h=(h*31+c.charCodeAt(0))%360;return '<div class="ico" style="background:hsl('+h+',55%,45%)">'+n.trim()[0].toUpperCase()+'</div>'};
function render(f=''){let h='';for(const c of D.categories){
 const ss=D.sites.filter(s=>s.cat===c.id&&(!f||(s.name+s.desc+s.url).toLowerCase().includes(f)));
 if(!ss.length)continue;h+='<h2>'+c.name+'</h2><div class="grid">'+ss.map(s=>
 '<a class="card" href="'+s.url+'" target="_blank" rel="noopener">'+ico(s.name)+'<div><b>'+s.name+'</b><span>'+(s.desc||s.url)+'</span></div></a>').join('')+'</div>';}
 $('main').innerHTML=h||'<p style="text-align:center;opacity:.8">没有匹配的书签</p>';}
fetch('/api/data').then(r=>r.json()).then(d=>{D=d;render()});
$('q').addEventListener('input',e=>render(e.target.value.trim().toLowerCase()));
$('sf').onsubmit=e=>{e.preventDefault();const q=$('q').value.trim();if(q)open($('eng').value+encodeURIComponent(q),'_blank')};
async function save(){const r=await fetch('/api/data',{method:'PUT',headers:{'x-admin-password':PW,'content-type':'application/json'},body:JSON.stringify(D)});
 if(!r.ok){alert('保存失败：密码错误');return false}render();return true}
function openAdmin(){if(PW)return admin();
 $('dlg').innerHTML='<h3>后台登录</h3><input type="password" id="pw" placeholder="管理员密码">'+
 '<button class="primary" onclick="login()">登录</button> <button onclick="dlg.close()">取消</button>';
 $('dlg').showModal();}
async function login(){PW=$('pw').value;const r=await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:PW})});
 if(r.ok){sessionStorage.setItem('pw',PW);admin()}else alert('密码错误')}
const nid=()=>Math.max(0,...D.categories.map(c=>c.id),...D.sites.map(s=>s.id))+1;
function admin(){let h='<h3>后台管理</h3><h4 style="margin:12px 0 4px">分类</h4>';
 h+=D.categories.map(c=>'<div class="row"><span>'+c.name+'</span><span>'+
 '<button onclick="editCat('+c.id+')">改</button><button onclick="delCat('+c.id+')">删</button></span></div>').join('');
 h+='<button class="primary" onclick="editCat(0)">+ 加分类</button><h4 style="margin:16px 0 4px">书签（'+D.sites.length+'）</h4>';
 h+=D.sites.map(s=>'<div class="row"><span>'+s.name+'</span><span>'+
 '<button onclick="editSite('+s.id+')">改</button><button onclick="delSite('+s.id+')">删</button></span></div>').join('');
 h+='<button class="primary" onclick="editSite(0)">+ 加书签</button> '+
 '<button onclick="exp()">导出 JSON</button> <label style="cursor:pointer">导入 JSON<input type="file" accept=".json" hidden onchange="imp(this)"></label> '+
 '<button onclick="dlg.close()">关闭</button>';
 $('dlg').innerHTML=h;if(!$('dlg').open)$('dlg').showModal();}
function editCat(id){const c=D.categories.find(x=>x.id===id)||{name:''};
 $('dlg').innerHTML='<h3>'+(id?'改':'加')+'分类</h3><input id="f1" value="'+c.name+'" placeholder="分类名">'+
 '<button class="primary" onclick="saveCat('+id+')">保存</button> <button onclick="admin()">返回</button>';}
async function saveCat(id){const n=$('f1').value.trim();if(!n)return;
 if(id)D.categories.find(x=>x.id===id).name=n;else D.categories.push({id:nid(),name:n});
 if(await save())admin();}
async function delCat(id){if(!confirm('删分类？里面书签一起删'))return;
 D.categories=D.categories.filter(c=>c.id!==id);D.sites=D.sites.filter(s=>s.cat!==id);
 if(await save())admin();}
function editSite(id){const s=D.sites.find(x=>x.id===id)||{name:'',url:'',desc:'',cat:D.categories[0]?.id};
 $('dlg').innerHTML='<h3>'+(id?'改':'加')+'书签</h3><input id="f1" value="'+s.name+'" placeholder="名称">'+
 '<input id="f2" value="'+s.url+'" placeholder="网址 https://…"><input id="f3" value="'+(s.desc||'')+'" placeholder="描述（可空）">'+
 '<select id="f4">'+D.categories.map(c=>'<option value="'+c.id+'"'+(c.id===s.cat?' selected':'')+'>'+c.name+'</option>').join('')+'</select>'+
 '<button class="primary" onclick="saveSite('+id+')">保存</button> <button onclick="admin()">返回</button>';}
async function saveSite(id){const v={name:$('f1').value.trim(),url:$('f2').value.trim(),desc:$('f3').value.trim(),cat:+$('f4').value};
 if(!v.name||!v.url)return alert('名称和网址必填');
 if(id)Object.assign(D.sites.find(x=>x.id===id),v);else D.sites.push({id:nid(),...v});
 if(await save())admin();}
async function delSite(id){if(!confirm('删这个书签？'))return;
 D.sites=D.sites.filter(s=>s.id!==id);if(await save())admin();}
async function exp(){const r=await fetch('/api/export',{headers:{'x-admin-password':PW}});
 const a=document.createElement('a');a.href=URL.createObjectURL(await r.blob());a.download='nav-backup.json';a.click();}
function imp(inp){const f=inp.files[0];if(!f)return;f.text().then(async t=>{try{const d=JSON.parse(t);
 if(d.category&&d.sites){D={categories:d.category.map(c=>({id:c.id,name:c.catelog})),
  sites:d.sites.map(s=>({id:s.id,name:s.name,url:s.url,desc:s.desc||'',cat:s.catelog_id}))};}
 else D=d;if(await save()){alert('导入成功');admin();}}catch(e){alert('文件格式不对')}});}
</script></body></html>`;
