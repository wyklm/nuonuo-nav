// 诺诺导航 nuonuo-nav v2（仿制 AnGe-Panel 风格，非官方；功能思路借鉴公开 Workers 导航包，代码独立编写）
// 单文件 Worker：KV 绑定 NAV_KV，环境变量 ADMIN_PASSWORD（后台密码）、API_TOKEN（管理接口令牌，未设则接口关闭）
// v2 新增：拖拽排序、批量编辑、备份快照/恢复、PWA（可装到手机桌面）、图标编辑、置顶、布局/主题切换、分类折叠
const DEFAULT_DATA = {"categories": [{"id": 1, "name": "常用"}, {"id": 2, "name": "AI 工具"}, {"id": 3, "name": "开发"}, {"id": 4, "name": "视频影音"}, {"id": 5, "name": "搜索资讯"}, {"id": 6, "name": "云服务"}], "sites": [{"id": 1, "name": "Google", "url": "https://www.google.com", "desc": "全球搜索", "cat": 1}, {"id": 2, "name": "百度", "url": "https://www.baidu.com", "desc": "中文搜索", "cat": 1}, {"id": 3, "name": "必应 Bing", "url": "https://www.bing.com", "desc": "微软搜索", "cat": 1}, {"id": 4, "name": "知乎", "url": "https://www.zhihu.com", "desc": "问答社区", "cat": 1}, {"id": 5, "name": "微博", "url": "https://weibo.com", "desc": "社交资讯", "cat": 1}, {"id": 6, "name": "淘宝", "url": "https://www.taobao.com", "desc": "购物", "cat": 1}, {"id": 7, "name": "ChatGPT", "url": "https://chatgpt.com", "desc": "AI 对话", "cat": 2}, {"id": 8, "name": "Claude", "url": "https://claude.ai", "desc": "AI 对话", "cat": 2}, {"id": 9, "name": "Gemini", "url": "https://gemini.google.com", "desc": "谷歌 AI", "cat": 2}, {"id": 10, "name": "DeepSeek", "url": "https://chat.deepseek.com", "desc": "深度求索 AI", "cat": 2}, {"id": 11, "name": "豆包", "url": "https://www.doubao.com", "desc": "字节 AI 助手", "cat": 2}, {"id": 12, "name": "Kimi", "url": "https://www.kimi.com", "desc": "月之暗面 AI", "cat": 2}, {"id": 13, "name": "GitHub", "url": "https://github.com", "desc": "代码托管", "cat": 3}, {"id": 14, "name": "GitLab", "url": "https://gitlab.com", "desc": "代码托管", "cat": 3}, {"id": 15, "name": "Stack Overflow", "url": "https://stackoverflow.com", "desc": "编程问答", "cat": 3}, {"id": 16, "name": "MDN", "url": "https://developer.mozilla.org", "desc": "Web 开发文档", "cat": 3}, {"id": 17, "name": "npm", "url": "https://www.npmjs.com", "desc": "JS 包仓库", "cat": 3}, {"id": 18, "name": "Docker Hub", "url": "https://hub.docker.com", "desc": "容器镜像仓库", "cat": 3}, {"id": 19, "name": "YouTube", "url": "https://www.youtube.com", "desc": "视频", "cat": 4}, {"id": 20, "name": "哔哩哔哩", "url": "https://www.bilibili.com", "desc": "视频弹幕", "cat": 4}, {"id": 21, "name": "抖音", "url": "https://www.douyin.com", "desc": "短视频", "cat": 4}, {"id": 22, "name": "腾讯视频", "url": "https://v.qq.com", "desc": "影视", "cat": 4}, {"id": 23, "name": "爱奇艺", "url": "https://www.iqiyi.com", "desc": "影视", "cat": 4}, {"id": 24, "name": "网易云音乐", "url": "https://music.163.com", "desc": "音乐", "cat": 4}, {"id": 25, "name": "DuckDuckGo", "url": "https://duckduckgo.com", "desc": "隐私搜索", "cat": 5}, {"id": 26, "name": "今日头条", "url": "https://www.toutiao.com", "desc": "资讯推荐", "cat": 5}, {"id": 27, "name": "新浪新闻", "url": "https://news.sina.com.cn", "desc": "新闻", "cat": 5}, {"id": 28, "name": "网易新闻", "url": "https://news.163.com", "desc": "新闻", "cat": 5}, {"id": 29, "name": "澎湃新闻", "url": "https://www.thepaper.cn", "desc": "新闻", "cat": 5}, {"id": 30, "name": "36氪", "url": "https://36kr.com", "desc": "科技资讯", "cat": 5}, {"id": 31, "name": "Cloudflare", "url": "https://dash.cloudflare.com", "desc": "Cloudflare 控制台", "cat": 6}, {"id": 32, "name": "阿里云", "url": "https://www.aliyun.com", "desc": "云服务器", "cat": 6}, {"id": 33, "name": "腾讯云", "url": "https://cloud.tencent.com", "desc": "云服务器", "cat": 6}, {"id": 34, "name": "华为云", "url": "https://www.huaweicloud.com", "desc": "云服务器", "cat": 6}, {"id": 35, "name": "Vercel", "url": "https://vercel.com", "desc": "前端部署", "cat": 6}, {"id": 36, "name": "Netlify", "url": "https://www.netlify.com", "desc": "静态站部署", "cat": 6}]};
const KEY = "nav_data";
const SNAP_INDEX = "snap_index";
const SNAP_KEEP = 10;
const VERSION = "2.0";
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json;charset=utf-8" } });
function validUrl(u) { try { const x = new URL(u); return x.protocol === "http:" || x.protocol === "https:"; } catch (e) { return false; } }
function sanitize(data) {
  if (!data || !Array.isArray(data.categories) || !Array.isArray(data.sites)) return null;
  const cats = [], seen = new Set();
  for (const c of data.categories) {
    const id = Number(c && c.id), name = String((c && c.name) || "").trim().slice(0, 60);
    if (!Number.isFinite(id) || !name || seen.has(id)) continue;
    seen.add(id); cats.push({ id, name });
  }
  if (!cats.length) cats.push({ id: 1, name: "常用" });
  const catIds = new Set(cats.map(c => c.id)), sites = [], sSeen = new Set();
  for (const s of data.sites) {
    const id = Number(s && s.id), name = String((s && s.name) || "").trim().slice(0, 120), url = String((s && s.url) || "").trim();
    if (!Number.isFinite(id) || sSeen.has(id) || !name || !validUrl(url)) continue;
    sSeen.add(id);
    sites.push({ id, name, url, desc: String(s.desc || "").slice(0, 300), cat: catIds.has(Number(s.cat)) ? Number(s.cat) : cats[0].id, icon: String(s.icon || "").slice(0, 500), pinned: !!s.pinned });
  }
  return { categories: cats, sites };
}
async function getData(env) {
  if (env.NAV_KV) { const v = await env.NAV_KV.get(KEY); if (v) { const d = sanitize(JSON.parse(v)); if (d) return d; } }
  return sanitize(JSON.parse(JSON.stringify(DEFAULT_DATA)));
}
async function saveData(env, data) { if (env.NAV_KV) await env.NAV_KV.put(KEY, JSON.stringify(data)); }
function auth(req, env) { return req.headers.get("x-admin-password") === (env.ADMIN_PASSWORD || "admin"); }
function apiAuth(req, env) {
  if (!env.API_TOKEN) return json({ ok: false, error: "管理 API 未启用：请先设置环境变量 API_TOKEN" }, 503);
  if ((req.headers.get("authorization") || "") !== "Bearer " + env.API_TOKEN) return json({ ok: false, error: "令牌错误" }, 401);
  return null;
}
async function snapIndex(env) {
  if (!env.NAV_KV) return [];
  try { return JSON.parse(await env.NAV_KV.get(SNAP_INDEX) || "[]"); } catch (e) { return []; }
}
async function createSnapshot(env, label) {
  if (!env.NAV_KV) return null;
  const data = await getData(env);
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const meta = { id, ts: Date.now(), label: String(label || "手动备份").slice(0, 60), categories: data.categories.length, sites: data.sites.length };
  await env.NAV_KV.put("snap:" + id, JSON.stringify({ ...meta, data }));
  let idx = [meta, ...(await snapIndex(env))];
  const drop = idx.slice(SNAP_KEEP); idx = idx.slice(0, SNAP_KEEP);
  await env.NAV_KV.put(SNAP_INDEX, JSON.stringify(idx));
  if (env.NAV_KV.delete) for (const m of drop) await env.NAV_KV.delete("snap:" + m.id);
  return meta;
}
const MANIFEST = JSON.stringify({ name: "诺诺导航", short_name: "诺诺导航", start_url: "/", scope: "/", display: "standalone", background_color: "#203a43", theme_color: "#203a43", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }] });
const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f2027"/><stop offset="1" stop-color="#2c7be5"/></linearGradient></defs><rect width="512" height="512" rx="110" fill="url(#g)"/><circle cx="256" cy="256" r="150" fill="none" stroke="#fff" stroke-width="26" opacity=".9"/><polygon points="256,150 305,256 256,362 207,256" fill="#ffd166"/><circle cx="256" cy="256" r="26" fill="#fff"/></svg>`;
const SW = `const C='nuonuo-nav-v2';self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['/','/icon.svg','/manifest.webmanifest'])).then(()=>self.skipWaiting()))});self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.pathname.startsWith('/api/')&&u.pathname!=='/api/data')return;e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('/'))))});`;
export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (p === "/manifest.webmanifest") return new Response(MANIFEST, { headers: { "content-type": "application/manifest+json;charset=utf-8" } });
    if (p === "/icon.svg") return new Response(ICON, { headers: { "content-type": "image/svg+xml;charset=utf-8", "cache-control": "public,max-age=86400" } });
    if (p === "/sw.js") return new Response(SW, { headers: { "content-type": "application/javascript;charset=utf-8", "cache-control": "no-cache" } });
    if (p === "/api/health" && req.method === "GET") {
      const e = apiAuth(req, env); if (e) return e;
      const d = await getData(env);
      return json({ ok: true, api: true, version: VERSION, categories: d.categories.length, sites: d.sites.length, features: ["drag-sort", "batch-edit", "snapshots", "pwa", "icon-edit", "pinned"] });
    }
    if (p === "/api/bookmarks" && req.method === "POST") {
      const e = apiAuth(req, env); if (e) return e;
      const b = await req.json().catch(() => ({}));
      if (!b.name || !b.url || !validUrl(b.url)) return json({ ok: false, error: "name 和合法 url（http/https）必填" }, 400);
      const d = await getData(env);
      let cat = d.categories.find(c => c.id === b.cat || c.name === b.category);
      const nid = () => Math.max(0, ...d.categories.map(c => c.id), ...d.sites.map(s => s.id)) + 1;
      if (!cat) { cat = { id: nid(), name: String(b.category || "常用").slice(0, 60) }; d.categories.push(cat); }
      const site = { id: nid(), name: String(b.name).slice(0, 120), url: b.url, desc: String(b.desc || "").slice(0, 300), cat: cat.id, icon: String(b.icon || "").slice(0, 500), pinned: !!b.pinned };
      d.sites.push(site); await saveData(env, d);
      return json({ ok: true, site, category: cat.name });
    }
    if (p === "/api/bookmarks" && req.method === "DELETE") {
      const e = apiAuth(req, env); if (e) return e;
      const b = await req.json().catch(() => ({}));
      const name = b.name || url.searchParams.get("name"), target = b.url || url.searchParams.get("url");
      if (!name && !target) return json({ ok: false, error: "请提供 name 或 url" }, 400);
      const d = await getData(env), before = d.sites.length;
      d.sites = d.sites.filter(s => !(name && s.name === name) && !(target && s.url === target));
      const deleted = before - d.sites.length;
      if (!deleted) return json({ ok: false, error: "没找到这个书签", deleted: 0 }, 404);
      await saveData(env, d);
      return json({ ok: true, deleted, sites: d.sites.length });
    }
    if ((p === "/api/bookmarks/batch" && req.method === "POST") || (p === "/api/bookmarks" && req.method === "PATCH")) {
      const e = apiAuth(req, env); if (e) return e;
      const b = await req.json().catch(() => ({}));
      const ids = Array.isArray(b.ids) ? b.ids.map(Number) : [];
      if (!ids.length) return json({ ok: false, error: "ids 必填（书签 id 数组）" }, 400);
      const d = await getData(env);
      let changed = 0;
      if (b.delete) { const before = d.sites.length; d.sites = d.sites.filter(s => !ids.includes(s.id)); changed = before - d.sites.length; }
      else {
        let cat = d.categories.find(c => c.id === Number(b.cat) || c.name === b.category);
        for (const s of d.sites) if (ids.includes(s.id)) {
          if (cat) s.cat = cat.id;
          if (b.pinned !== undefined) s.pinned = !!b.pinned;
          if (b.desc !== undefined) s.desc = String(b.desc).slice(0, 300);
          changed++;
        }
      }
      await saveData(env, d);
      return json({ ok: true, changed, sites: d.sites.length });
    }
    if (p === "/api/snapshots" && req.method === "GET") {
      if (!auth(req, env)) return json({ error: "密码错误" }, 401);
      return json({ ok: true, snapshots: await snapIndex(env) });
    }
    if (p === "/api/snapshots" && req.method === "POST") {
      if (!auth(req, env)) return json({ error: "密码错误" }, 401);
      if (!env.NAV_KV) return json({ ok: false, error: "未绑 KV，快照存不住" }, 503);
      const b = await req.json().catch(() => ({}));
      return json({ ok: true, snapshot: await createSnapshot(env, b.label) });
    }
    if (p === "/api/snapshots/restore" && req.method === "POST") {
      if (!auth(req, env)) return json({ error: "密码错误" }, 401);
      if (!env.NAV_KV) return json({ ok: false, error: "未绑 KV" }, 503);
      const b = await req.json().catch(() => ({}));
      const raw = b.id && await env.NAV_KV.get("snap:" + b.id);
      if (!raw) return json({ ok: false, error: "快照不存在" }, 404);
      const snap = JSON.parse(raw), data = sanitize(snap.data);
      if (!data) return json({ ok: false, error: "快照数据损坏" }, 400);
      await createSnapshot(env, "恢复前自动备份");
      await saveData(env, data);
      return json({ ok: true, restored: b.id, categories: data.categories.length, sites: data.sites.length });
    }
    if (p === "/api/snapshots" && req.method === "DELETE") {
      if (!auth(req, env)) return json({ error: "密码错误" }, 401);
      const b = await req.json().catch(() => ({}));
      if (!b.id || !env.NAV_KV) return json({ ok: false, error: "id 必填" }, 400);
      if (env.NAV_KV.delete) await env.NAV_KV.delete("snap:" + b.id);
      await env.NAV_KV.put(SNAP_INDEX, JSON.stringify((await snapIndex(env)).filter(m => m.id !== b.id)));
      return json({ ok: true });
    }
    if (p === "/api/data" && req.method === "GET") {
      if (req.headers.get("authorization")) { const e = apiAuth(req, env); if (e) return e; }
      return json(await getData(env));
    }
    if (p === "/api/data" && req.method === "PUT") {
      if (req.headers.get("authorization")) { const e = apiAuth(req, env); if (e) return e; }
      else if (!auth(req, env)) return json({ error: "密码错误" }, 401);
      const data = sanitize(await req.json().catch(() => null));
      if (!data) return json({ error: "格式不对" }, 400);
      if (env.NAV_KV && req.headers.get("x-no-snapshot") !== "1") {
        const cur = await getData(env);
        if (JSON.stringify(cur) !== JSON.stringify(data)) await createSnapshot(env, "修改前自动备份");
      }
      await saveData(env, data); return json({ ok: true, categories: data.categories.length, sites: data.sites.length });
    }
    if (p === "/api/login" && req.method === "POST") {
      const b = await req.json().catch(() => ({}));
      return (b.password || "") === (env.ADMIN_PASSWORD || "admin") ? json({ ok: true }) : json({ error: "密码错误" }, 401);
    }
    if (p === "/api/export") {
      if (!auth(req, env)) return json({ error: "密码错误" }, 401);
      return new Response(JSON.stringify(await getData(env), null, 2), { headers: { "content-type": "application/json", "content-disposition": "attachment; filename=nav-backup.json" } });
    }
    return new Response(HTML, { headers: { "content-type": "text/html;charset=utf-8" } });
  }
};
const HTML = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>诺诺导航</title>
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/icon.svg"><link rel="apple-touch-icon" href="/icon.svg">
<meta name="theme-color" content="#203a43"><meta name="mobile-web-app-capable" content="yes">
<style>
*{box-sizing:border-box;margin:0}body{font-family:system-ui,"PingFang SC","Microsoft YaHei",sans-serif;color:#fff;min-height:100vh;
background:linear-gradient(135deg,#0f2027,#203a43,#2c5364) fixed;padding:24px 16px 60px}
body.light{color:#17303c;background:linear-gradient(135deg,#dceef7,#f4f9fb,#d8e8f0) fixed}
.wrap{max-width:1180px;margin:0 auto}
#clock{text-align:center;font-size:56px;font-weight:200;letter-spacing:2px;text-shadow:0 2px 20px #0008}
body.light #clock{text-shadow:none}
#date{text-align:center;opacity:.85;margin:4px 0 22px}
.search{display:flex;gap:8px;max-width:640px;margin:0 auto 30px;background:#ffffff22;backdrop-filter:blur(14px);
border:1px solid #ffffff33;border-radius:999px;padding:6px}
body.light .search{background:#ffffff88;border-color:#00000018}
.search select,.search input{background:transparent;border:0;color:inherit;outline:0;font-size:15px}
.search select option{color:#111}.search input{flex:1;padding:8px;min-width:0}.search input::placeholder{color:inherit;opacity:.6}
.search button{background:#2c7be5;color:#fff;border:0;border-radius:999px;padding:8px 22px;cursor:pointer;font-weight:600}
h2{font-size:17px;margin:26px 4px 12px;cursor:pointer;user-select:none}
h2 .cnt{font-size:12px;background:#ffffff2e;border-radius:999px;padding:1px 8px;margin-left:6px;vertical-align:2px}
h2 .arr{opacity:.6;font-size:13px;margin-left:4px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
body[data-layout=list] .grid{grid-template-columns:1fr}
body[data-layout=compact] .grid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
body[data-layout=compact] .card{padding:9px}body[data-layout=compact] .card span{display:none}
.card{position:relative;display:flex;gap:12px;align-items:center;background:#ffffff1c;backdrop-filter:blur(14px);
border:1px solid #ffffff2a;border-radius:16px;padding:14px;color:inherit;text-decoration:none;transition:.18s;overflow:hidden}
body.light .card{background:#ffffffa8;border-color:#00000014}
.card:hover{background:#ffffff33;transform:translateY(-2px)}
.card .ico{width:40px;height:40px;border-radius:10px;flex:none;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;color:#fff;text-shadow:0 1px 3px #0006}
.card img.ico{object-fit:contain;background:#ffffffdd;padding:5px}
.card b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.card span{font-size:12px;opacity:.75;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.pin{position:absolute;top:5px;right:8px;font-size:12px}
.top{position:fixed;right:16px;bottom:16px;display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;z-index:5}
.top button{background:#203a43cc;backdrop-filter:blur(10px);color:#fff;border:1px solid #ffffff3a;
border-radius:999px;padding:10px 16px;cursor:pointer}
dialog{border:0;border-radius:18px;padding:22px;width:min(94vw,640px);max-height:88vh;overflow:auto;color:#17303c}
dialog::backdrop{background:#0009}dialog input,dialog select{padding:8px;margin:4px 0 9px;
border:1px solid #ccc;border-radius:9px}dialog input[type=text],dialog input:not([type]),dialog input[type=password],dialog select{width:100%}
dialog button{padding:7px 14px;border-radius:9px;border:0;cursor:pointer;margin:3px;background:#e8eef2}
.primary{background:#2c7be5!important;color:#fff}.danger{background:#e5484d!important;color:#fff}
.row{display:flex;justify-content:space-between;align-items:center;gap:6px;
padding:6px 4px;border-bottom:1px solid #eee;font-size:14px;border-radius:8px}
.row.dragging{opacity:.4}.row.over{outline:2px dashed #2c7be5}
.row .nm{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.row button{padding:3px 9px;margin:1px}.handle{cursor:grab;opacity:.55;padding:2px 4px;touch-action:none}
.bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;background:#f2f6f8;border-radius:12px;padding:8px;margin:8px 0}
.bar select{width:auto;margin:0}.hint{font-size:12px;opacity:.65;margin:4px 0}
@media(max-width:600px){#clock{font-size:40px}.grid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
body[data-layout=list] .grid{grid-template-columns:1fr}}
</style></head><body><div class="wrap">
<div id="clock"></div><div id="date"></div>
<form class="search" id="sf"><select id="eng">
<option value="https://www.google.com/search?q=">Google</option>
<option value="https://www.bing.com/search?q=">Bing</option>
<option value="https://www.baidu.com/s?wd=">百度</option>
<option value="https://duckduckgo.com/?q=">DuckDuckGo</option></select>
<input id="q" placeholder="搜索，或输入关键词过滤书签（按 / 快速聚焦）"><button>搜索</button></form>
<div id="main"></div></div>
<div class="top"><button id="installBtn" hidden onclick="installApp()">📲 装到桌面</button>
<button onclick="cycleLayout()" id="layoutBtn">▦ 网格</button>
<button onclick="toggleTheme()" id="themeBtn">☀ 浅色</button>
<button onclick="openAdmin()">⚙ 后台</button></div>
<dialog id="dlg"></dialog>
<script>
let D={categories:[],sites:[]},PW=sessionStorage.getItem('pw')||'';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function tick(){const n=new Date();$('clock').textContent=n.toTimeString().slice(0,5);
$('date').textContent=n.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'});}
tick();setInterval(tick,10000);
const layouts=[['grid','▦ 网格'],['list','☰ 列表'],['compact','▤ 紧凑']];
let layout=localStorage.getItem('layout')||'grid';
function applyLayout(){document.body.dataset.layout=layout;
 $('layoutBtn').textContent=(layouts.find(l=>l[0]===layout)||layouts[0])[1];}
function cycleLayout(){layout=layouts[(layouts.findIndex(l=>l[0]===layout)+1)%layouts.length][0];
 localStorage.setItem('layout',layout);applyLayout();}
let theme=localStorage.getItem('theme')||'dark';
function applyTheme(){document.body.classList.toggle('light',theme==='light');
 $('themeBtn').textContent=theme==='light'?'🌙 深色':'☀ 浅色';}
function toggleTheme(){theme=theme==='light'?'dark':'light';localStorage.setItem('theme',theme);applyTheme();}
applyLayout();applyTheme();
let collapsed=new Set(JSON.parse(localStorage.getItem('collapsed')||'[]'));
function toggleCat(id){collapsed.has(id)?collapsed.delete(id):collapsed.add(id);
 localStorage.setItem('collapsed',JSON.stringify([...collapsed]));render($('q').value.trim().toLowerCase());}
function letterIco(name){let h=0;for(const c of name)h=(h*31+c.charCodeAt(0))%360;
 return '<div class="ico" style="background:hsl('+h+',55%,45%)">'+esc(name.trim()[0]||'?').toUpperCase()+'</div>';}
function ico(s){
 if(s.icon&&/^https?:\\/\\//.test(s.icon))return '<img class="ico" loading="lazy" src="'+esc(s.icon)+'" onerror="iconFail(this)" data-name="'+esc(s.name)+'">';
 if(s.icon)return '<div class="ico" style="background:#ffffff2e">'+esc(s.icon.slice(0,2))+'</div>';
 let host='';try{host=new URL(s.url).origin}catch(e){}
 return host?'<img class="ico" loading="lazy" src="'+host+'/favicon.ico" onerror="iconFail(this)" data-name="'+esc(s.name)+'">':letterIco(s.name);}
function iconFail(el){const d=document.createElement('div');d.innerHTML=letterIco(el.dataset.name||'?');el.replaceWith(d.firstChild);}
function render(f=''){let h='';for(const c of D.categories){
 const ss=D.sites.filter(s=>s.cat===c.id&&(!f||(s.name+s.desc+s.url).toLowerCase().includes(f)))
   .slice().sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0));
 if(f&&!ss.length)continue;
 const open=f||!collapsed.has(c.id);
 h+='<h2 onclick="toggleCat('+c.id+')">'+esc(c.name)+'<span class="cnt">'+ss.length+'</span><span class="arr">'+(open?'▾':'▸')+'</span></h2>';
 if(open)h+='<div class="grid">'+ss.map(s=>
  '<a class="card" href="'+esc(s.url)+'" target="_blank" rel="noopener">'+(s.pinned?'<span class="pin">📌</span>':'')+ico(s)+
  '<div style="min-width:0"><b>'+esc(s.name)+'</b><span>'+esc(s.desc||s.url)+'</span></div></a>').join('')+'</div>';}
 $('main').innerHTML=h||'<p style="text-align:center;opacity:.8">没有匹配的书签</p>';}
fetch('/api/data').then(r=>r.json()).then(d=>{D=d;render()});
$('q').addEventListener('input',e=>render(e.target.value.trim().toLowerCase()));
$('sf').onsubmit=e=>{e.preventDefault();const q=$('q').value.trim();if(q)open($('eng').value+encodeURIComponent(q),'_blank')};
document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();$('q').focus();}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
let installEvent=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;$('installBtn').hidden=false;});
async function installApp(){if(!installEvent)return alert('用浏览器菜单「添加到主屏幕」即可安装');
 installEvent.prompt();await installEvent.userChoice;installEvent=null;$('installBtn').hidden=true;}
async function save(){const r=await fetch('/api/data',{method:'PUT',headers:{'x-admin-password':PW,'content-type':'application/json'},body:JSON.stringify(D)});
 if(!r.ok){alert('保存失败：密码错误');return false}
 const d=await r.json().catch(()=>({}));render($('q').value.trim().toLowerCase());return true}
function openAdmin(){if(PW)return admin();
 $('dlg').innerHTML='<h3>后台登录</h3><input type="password" id="pw" placeholder="管理员密码">'+
 '<button class="primary" onclick="login()">登录</button> <button onclick="dlg.close()">取消</button>';
 $('dlg').showModal();}
async function login(){PW=$('pw').value;const r=await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:PW})});
 if(r.ok){sessionStorage.setItem('pw',PW);admin()}else alert('密码错误')}
const nid=()=>Math.max(0,...D.categories.map(c=>c.id),...D.sites.map(s=>s.id))+1;
let dragInfo=null;
function dragStart(e,type,id){dragInfo={type,id};e.currentTarget.classList.add('dragging');
 e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',type+':'+id)}catch(err){}}
function dragOver(e){e.preventDefault();e.currentTarget.classList.add('over');}
function dragLeave(e){e.currentTarget.classList.remove('over');}
async function dropOn(e,type,id){e.preventDefault();e.currentTarget.classList.remove('over');
 if(!dragInfo||dragInfo.type!==type||dragInfo.id===id)return;
 const arr=type==='cat'?D.categories:D.sites;
 const from=arr.findIndex(x=>x.id===dragInfo.id),to=arr.findIndex(x=>x.id===id);
 if(from<0||to<0)return;const [m]=arr.splice(from,1);arr.splice(to,0,m);dragInfo=null;
 if(await save())admin();}
async function moveItem(type,id,dir){const arr=type==='cat'?D.categories:D.sites;
 const i=arr.findIndex(x=>x.id===id),j=i+dir;if(i<0||j<0||j>=arr.length)return;
 [arr[i],arr[j]]=[arr[j],arr[i]];if(await save())admin();}
function rowAttrs(type,id){return ' draggable="true" ondragstart="dragStart(event,\\''+type+'\\','+id+')"'+
 ' ondragover="dragOver(event)" ondragleave="dragLeave(event)" ondrop="dropOn(event,\\''+type+'\\','+id+')"'+
 ' ondragend="this.classList.remove(\\'dragging\\')"';}
function admin(){let h='<h3>后台管理</h3><p class="hint">拖拽 ☰ 排序（手机用 ↑↓）；每次修改前自动存一份快照，可在下方恢复。</p>';
 h+='<h4 style="margin:12px 0 4px">分类（'+D.categories.length+'）</h4>';
 h+=D.categories.map(c=>'<div class="row"'+rowAttrs('cat',c.id)+'><span class="handle">☰</span><span class="nm">'+esc(c.name)+
  ' <small style="opacity:.55">'+D.sites.filter(s=>s.cat===c.id).length+' 个</small></span><span>'+
  '<button onclick="moveItem(\\'cat\\','+c.id+',-1)">↑</button><button onclick="moveItem(\\'cat\\','+c.id+',1)">↓</button>'+
  '<button onclick="editCat('+c.id+')">改</button><button onclick="delCat('+c.id+')">删</button></span></div>').join('');
 h+='<button class="primary" onclick="editCat(0)">+ 加分类</button>';
 h+='<h4 style="margin:16px 0 4px">书签（'+D.sites.length+'）</h4>';
 h+='<div class="bar"><label><input type="checkbox" id="selAll" onchange="toggleAll(this)"> 全选</label>'+
  '<span id="selCnt">已选 0</span><select id="batchCat">'+D.categories.map(c=>'<option value="'+c.id+'">'+esc(c.name)+'</option>').join('')+'</select>'+
  '<button onclick="batchMove()">批量移到此分类</button><button onclick="batchPin(true)">批量置顶</button>'+
  '<button onclick="batchPin(false)">取消置顶</button><button class="danger" onclick="batchDel()">批量删除</button></div>';
 h+=D.sites.map(s=>'<div class="row"'+rowAttrs('site',s.id)+'><input type="checkbox" class="sel" value="'+s.id+'" onchange="updSel()">'+
  '<span class="handle">☰</span><span class="nm">'+(s.pinned?'📌 ':'')+esc(s.name)+
  ' <small style="opacity:.55">'+esc((D.categories.find(c=>c.id===s.cat)||{}).name||'')+'</small></span><span>'+
  '<button onclick="moveItem(\\'site\\','+s.id+',-1)">↑</button><button onclick="moveItem(\\'site\\','+s.id+',1)">↓</button>'+
  '<button onclick="editSite('+s.id+')">改</button><button onclick="delSite('+s.id+')">删</button></span></div>').join('');
 h+='<button class="primary" onclick="editSite(0)">+ 加书签</button> '+
 '<button onclick="exp()">导出 JSON</button> <label style="cursor:pointer">导入 JSON<input type="file" accept=".json" hidden onchange="imp(this)"></label>';
 h+='<h4 style="margin:16px 0 4px">备份快照</h4><div id="snaps"><p class="hint">加载中…</p></div>'+
 '<button onclick="makeSnap()">立即备份一份</button> <button onclick="dlg.close()">关闭</button>';
 $('dlg').innerHTML=h;if(!$('dlg').open)$('dlg').showModal();loadSnaps();}
function selectedIds(){return [...document.querySelectorAll('.sel:checked')].map(x=>+x.value);}
function updSel(){$('selCnt').textContent='已选 '+selectedIds().length;}
function toggleAll(el){document.querySelectorAll('.sel').forEach(x=>x.checked=el.checked);updSel();}
async function batchMove(){const ids=selectedIds();if(!ids.length)return alert('先勾选书签');
 const cat=+$('batchCat').value;D.sites.forEach(s=>{if(ids.includes(s.id))s.cat=cat;});
 if(await save())admin();}
async function batchPin(v){const ids=selectedIds();if(!ids.length)return alert('先勾选书签');
 D.sites.forEach(s=>{if(ids.includes(s.id))s.pinned=v;});if(await save())admin();}
async function batchDel(){const ids=selectedIds();if(!ids.length)return alert('先勾选书签');
 if(!confirm('批量删除已选 '+ids.length+' 个书签？（修改前快照可恢复）'))return;
 D.sites=D.sites.filter(s=>!ids.includes(s.id));if(await save())admin();}
async function loadSnaps(){try{const r=await fetch('/api/snapshots',{headers:{'x-admin-password':PW}});
 const d=await r.json();const el=$('snaps');if(!el)return;
 if(!r.ok){el.innerHTML='<p class="hint">快照列表读取失败</p>';return;}
 el.innerHTML=d.snapshots.length?d.snapshots.map(m=>'<div class="row"><span class="nm">'+esc(m.label)+
  ' <small style="opacity:.55">'+new Date(m.ts).toLocaleString('zh-CN')+' · '+m.sites+' 书签</small></span><span>'+
  '<button onclick="restoreSnap(\\''+m.id+'\\')">恢复</button><button onclick="delSnap(\\''+m.id+'\\')">删</button></span></div>').join('')
  :'<p class="hint">暂无快照（绑 KV 后，修改时自动生成，最多留 10 份）</p>';
 }catch(e){}}
async function makeSnap(){const r=await fetch('/api/snapshots',{method:'POST',headers:{'x-admin-password':PW,'content-type':'application/json'},body:JSON.stringify({label:'手动备份'})});
 if(r.ok){alert('备份好了');loadSnaps();}else alert('备份失败：先绑 KV');}
async function restoreSnap(id){if(!confirm('恢复到这份快照？当前数据会先自动备份一份。'))return;
 const r=await fetch('/api/snapshots/restore',{method:'POST',headers:{'x-admin-password':PW,'content-type':'application/json'},body:JSON.stringify({id})});
 if(!r.ok)return alert('恢复失败');
 D=await (await fetch('/api/data')).json();render();admin();alert('已恢复');}
async function delSnap(id){if(!confirm('删这份快照？'))return;
 await fetch('/api/snapshots',{method:'DELETE',headers:{'x-admin-password':PW,'content-type':'application/json'},body:JSON.stringify({id})});loadSnaps();}
function editCat(id){const c=D.categories.find(x=>x.id===id)||{name:''};
 $('dlg').innerHTML='<h3>'+(id?'改':'加')+'分类</h3><input id="f1" value="'+esc(c.name)+'" placeholder="分类名">'+
 '<button class="primary" onclick="saveCat('+id+')">保存</button> <button onclick="admin()">返回</button>';}
async function saveCat(id){const n=$('f1').value.trim();if(!n)return;
 if(id)D.categories.find(x=>x.id===id).name=n;else D.categories.push({id:nid(),name:n});
 if(await save())admin();}
async function delCat(id){if(!confirm('删分类？里面书签一起删（快照可恢复）'))return;
 D.categories=D.categories.filter(c=>c.id!==id);D.sites=D.sites.filter(s=>s.cat!==id);
 if(await save())admin();}
function editSite(id){const s=D.sites.find(x=>x.id===id)||{name:'',url:'',desc:'',icon:'',pinned:false,cat:D.categories[0]?.id};
 $('dlg').innerHTML='<h3>'+(id?'改':'加')+'书签</h3><input id="f1" value="'+esc(s.name)+'" placeholder="名称">'+
 '<input id="f2" value="'+esc(s.url)+'" placeholder="网址 https://…"><input id="f3" value="'+esc(s.desc||'')+'" placeholder="描述（可空）">'+
 '<input id="f5" value="'+esc(s.icon||'')+'" placeholder="图标：图片网址或表情文字（可空，默认抓网站图标）">'+
 '<select id="f4">'+D.categories.map(c=>'<option value="'+c.id+'"'+(c.id===s.cat?' selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select>'+
 '<label style="display:block;margin:6px 0"><input type="checkbox" id="f6"'+(s.pinned?' checked':'')+'> 置顶（排在分类最前）</label>'+
 '<button class="primary" onclick="saveSite('+id+')">保存</button> <button onclick="admin()">返回</button>';}
async function saveSite(id){const v={name:$('f1').value.trim(),url:$('f2').value.trim(),desc:$('f3').value.trim(),
 icon:$('f5').value.trim(),pinned:$('f6').checked,cat:+$('f4').value};
 if(!v.name||!/^https?:\\/\\//.test(v.url))return alert('名称必填，网址要以 http:// 或 https:// 开头');
 if(id)Object.assign(D.sites.find(x=>x.id===id),v);else D.sites.push({id:nid(),...v});
 if(await save())admin();}
async function delSite(id){if(!confirm('删这个书签？'))return;
 D.sites=D.sites.filter(s=>s.id!==id);if(await save())admin();}
async function exp(){const r=await fetch('/api/export',{headers:{'x-admin-password':PW}});
 const a=document.createElement('a');a.href=URL.createObjectURL(await r.blob());a.download='nav-backup.json';a.click();}
function imp(inp){const f=inp.files[0];if(!f)return;f.text().then(async t=>{try{const d=JSON.parse(t);
 if(d.category&&d.sites){D={categories:d.category.map(c=>({id:c.id,name:c.catelog})),
  sites:d.sites.map(s=>({id:s.id,name:s.name,url:s.url,desc:s.desc||'',cat:s.catelog_id}))};}
 else D=d;if(await save()){alert('导入成功（导入前数据已自动快照）');admin();}}catch(e){alert('文件格式不对')}});}
</script></body></html>`;
