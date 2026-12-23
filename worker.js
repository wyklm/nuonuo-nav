// 诺诺导航 nuonuo-nav v3（仿制 AnGe-Panel 风格，非官方；功能思路借鉴公开 Workers 导航包，代码独立编写）
// 单文件 Worker：KV 绑定 NAV_KV，环境变量 ADMIN_PASSWORD（后台密码）、API_TOKEN（管理接口令牌，未设则接口关闭）
// v3：前台 / 与后台 /admin 独立双页；拖拽排序、批量编辑、备份快照/恢复、PWA（可装到手机桌面）、图标编辑、置顶、布局/主题切换、分类折叠
const DEFAULT_DATA = {"categories": [{"id": 1, "name": "常用"}, {"id": 2, "name": "AI 工具"}, {"id": 3, "name": "开发"}, {"id": 4, "name": "视频影音"}, {"id": 5, "name": "搜索资讯"}, {"id": 6, "name": "云服务"}], "sites": [{"id": 1, "name": "Google", "url": "https://www.google.com", "desc": "全球搜索", "cat": 1}, {"id": 2, "name": "百度", "url": "https://www.baidu.com", "desc": "中文搜索", "cat": 1}, {"id": 3, "name": "必应 Bing", "url": "https://www.bing.com", "desc": "微软搜索", "cat": 1}, {"id": 4, "name": "知乎", "url": "https://www.zhihu.com", "desc": "问答社区", "cat": 1}, {"id": 5, "name": "微博", "url": "https://weibo.com", "desc": "社交资讯", "cat": 1}, {"id": 6, "name": "淘宝", "url": "https://www.taobao.com", "desc": "购物", "cat": 1}, {"id": 7, "name": "ChatGPT", "url": "https://chatgpt.com", "desc": "AI 对话", "cat": 2}, {"id": 8, "name": "Claude", "url": "https://claude.ai", "desc": "AI 对话", "cat": 2}, {"id": 9, "name": "Gemini", "url": "https://gemini.google.com", "desc": "谷歌 AI", "cat": 2}, {"id": 10, "name": "DeepSeek", "url": "https://chat.deepseek.com", "desc": "深度求索 AI", "cat": 2}, {"id": 11, "name": "豆包", "url": "https://www.doubao.com", "desc": "字节 AI 助手", "cat": 2}, {"id": 12, "name": "Kimi", "url": "https://www.kimi.com", "desc": "月之暗面 AI", "cat": 2}, {"id": 13, "name": "GitHub", "url": "https://github.com", "desc": "代码托管", "cat": 3}, {"id": 14, "name": "GitLab", "url": "https://gitlab.com", "desc": "代码托管", "cat": 3}, {"id": 15, "name": "Stack Overflow", "url": "https://stackoverflow.com", "desc": "编程问答", "cat": 3}, {"id": 16, "name": "MDN", "url": "https://developer.mozilla.org", "desc": "Web 开发文档", "cat": 3}, {"id": 17, "name": "npm", "url": "https://www.npmjs.com", "desc": "JS 包仓库", "cat": 3}, {"id": 18, "name": "Docker Hub", "url": "https://hub.docker.com", "desc": "容器镜像仓库", "cat": 3}, {"id": 19, "name": "YouTube", "url": "https://www.youtube.com", "desc": "视频", "cat": 4}, {"id": 20, "name": "哔哩哔哩", "url": "https://www.bilibili.com", "desc": "视频弹幕", "cat": 4}, {"id": 21, "name": "抖音", "url": "https://www.douyin.com", "desc": "短视频", "cat": 4}, {"id": 22, "name": "腾讯视频", "url": "https://v.qq.com", "desc": "影视", "cat": 4}, {"id": 23, "name": "爱奇艺", "url": "https://www.iqiyi.com", "desc": "影视", "cat": 4}, {"id": 24, "name": "网易云音乐", "url": "https://music.163.com", "desc": "音乐", "cat": 4}, {"id": 25, "name": "DuckDuckGo", "url": "https://duckduckgo.com", "desc": "隐私搜索", "cat": 5}, {"id": 26, "name": "今日头条", "url": "https://www.toutiao.com", "desc": "资讯推荐", "cat": 5}, {"id": 27, "name": "新浪新闻", "url": "https://news.sina.com.cn", "desc": "新闻", "cat": 5}, {"id": 28, "name": "网易新闻", "url": "https://news.163.com", "desc": "新闻", "cat": 5}, {"id": 29, "name": "澎湃新闻", "url": "https://www.thepaper.cn", "desc": "新闻", "cat": 5}, {"id": 30, "name": "36氪", "url": "https://36kr.com", "desc": "科技资讯", "cat": 5}, {"id": 31, "name": "Cloudflare", "url": "https://dash.cloudflare.com", "desc": "Cloudflare 控制台", "cat": 6}, {"id": 32, "name": "阿里云", "url": "https://www.aliyun.com", "desc": "云服务器", "cat": 6}, {"id": 33, "name": "腾讯云", "url": "https://cloud.tencent.com", "desc": "云服务器", "cat": 6}, {"id": 34, "name": "华为云", "url": "https://www.huaweicloud.com", "desc": "云服务器", "cat": 6}, {"id": 35, "name": "Vercel", "url": "https://vercel.com", "desc": "前端部署", "cat": 6}, {"id": 36, "name": "Netlify", "url": "https://www.netlify.com", "desc": "静态站部署", "cat": 6}]};
const KEY = "nav_data";
const SNAP_INDEX = "snap_index";
const SNAP_KEEP = 10;
const VERSION = "3.0";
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
const SW = `const C='nuonuo-nav-v3';self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['/','/icon.svg','/manifest.webmanifest'])).then(()=>self.skipWaiting()))});self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.pathname.startsWith('/api/')&&u.pathname!=='/api/data')return;e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('/'))))});`;
export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (p === "/manifest.webmanifest") return new Response(MANIFEST, { headers: { "content-type": "application/manifest+json;charset=utf-8" } });
    if (p === "/icon.svg") return new Response(ICON, { headers: { "content-type": "image/svg+xml;charset=utf-8", "cache-control": "public,max-age=86400" } });
    if (p === "/sw.js") return new Response(SW, { headers: { "content-type": "application/javascript;charset=utf-8", "cache-control": "no-cache" } });
    if (p === "/api/health" && req.method === "GET") {
      const e = apiAuth(req, env); if (e) return e;
      const d = await getData(env);
      return json({ ok: true, api: true, version: VERSION, categories: d.categories.length, sites: d.sites.length, features: ["frontend","admin-page","dual-mode","drag-sort", "batch-edit", "snapshots", "pwa", "icon-edit", "pinned"] });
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
    if (p === "/admin" || p === "/admin/") return new Response(ADMIN_HTML, { headers: { "content-type": "text/html;charset=utf-8" } });
    return new Response(HTML, { headers: { "content-type": "text/html;charset=utf-8" } });
  }
};
const HTML = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>诺诺导航 · 前台</title>
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/icon.svg"><link rel="apple-touch-icon" href="/icon.svg">
<meta name="theme-color" content="#203a43"><meta name="mobile-web-app-capable" content="yes">
<style>
*{box-sizing:border-box;margin:0}body{font-family:system-ui,"PingFang SC","Microsoft YaHei",sans-serif;color:#fff;min-height:100vh;
background:
radial-gradient(900px 520px at 85% -10%,#7b5cff55,transparent 60%),
radial-gradient(800px 500px at -10% 15%,#00c2a855,transparent 60%),
radial-gradient(700px 460px at 55% 115%,#ff7eb655,transparent 62%),
linear-gradient(135deg,#0f2027,#203a43,#2c5364) fixed}
body::before{content:'';position:fixed;left:0;right:0;bottom:0;height:42vh;z-index:-1;pointer-events:none;background:url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1440 420' preserveAspectRatio='none'><path d='M0 300 L220 150 L420 270 L650 110 L900 280 L1120 160 L1440 300 L1440 420 L0 420 Z' fill='%230a1a22' fill-opacity='0.42'/><path d='M0 360 L300 240 L560 340 L860 220 L1180 350 L1440 260 L1440 420 L0 420 Z' fill='%2307141c' fill-opacity='0.55'/></svg>") bottom/100% 100% no-repeat}
body.light{color:#17303c;background:linear-gradient(140deg,#cfe8f3,#eef6fa 55%,#cfe0f5) fixed}
.topbar{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:10px;padding:10px 16px;
background:#0f202799;backdrop-filter:blur(18px);border-bottom:1px solid #ffffff22}
body.light .topbar{background:#ffffffb8;border-color:#00000014}
.logo{display:flex;align-items:center;gap:9px;font-weight:700;font-size:17px;white-space:nowrap}
.logo img{width:32px;height:32px;border-radius:9px}
.mode{display:flex;background:#ffffff22;border-radius:999px;padding:3px}
body.light .mode{background:#00000010}
.mode button{border:0;background:transparent;color:inherit;padding:6px 18px;border-radius:999px;cursor:pointer;font-size:14px}
.mode button.on{background:#2c7be5;color:#fff;font-weight:600}
.topbar .sp{flex:1}
.tbtn{background:#ffffff22;color:inherit;border:1px solid #ffffff2e;border-radius:999px;padding:7px 14px;cursor:pointer;text-decoration:none;font-size:14px;white-space:nowrap}
body.light .tbtn{background:#ffffff99;border-color:#00000018}
.tbtn.admin{background:#ffd166;color:#203a43;font-weight:700;border:0}
.layout{display:flex;max-width:1240px;margin:0 auto}
.side{width:150px;flex:none;padding:26px 10px;position:sticky;top:57px;height:calc(100vh - 57px);overflow:auto}
.side a{display:flex;justify-content:space-between;color:inherit;text-decoration:none;padding:9px 12px;border-radius:11px;font-size:14px;opacity:.9}
.side a:hover{background:#ffffff26}.side .cnt{opacity:.6;font-size:12px}
main{flex:1;min-width:0;padding:20px 18px 70px}
#clock{text-align:center;font-size:54px;font-weight:200;letter-spacing:2px;text-shadow:0 2px 20px #0008}
body.light #clock{text-shadow:none}
#date{text-align:center;opacity:.85;margin:2px 0 18px}
.search{display:flex;gap:8px;max-width:640px;margin:0 auto 8px;background:#ffffff22;backdrop-filter:blur(14px);
border:1px solid #ffffff33;border-radius:999px;padding:6px}
body.light .search{background:#ffffff88;border-color:#00000018}
.search select,.search input{background:transparent;border:0;color:inherit;outline:0;font-size:15px}
.search select option{color:#111}.search input{flex:1;padding:8px;min-width:0}.search input::placeholder{color:inherit;opacity:.6}
.search button{background:#2c7be5;color:#fff;border:0;border-radius:999px;padding:8px 22px;cursor:pointer;font-weight:600}
h2{font-size:17px;margin:28px 4px 13px;cursor:pointer;user-select:none;scroll-margin-top:76px}
h2 .cnt{font-size:12px;background:#ffffff2e;border-radius:999px;padding:1px 8px;margin-left:6px;vertical-align:2px}
h2 .arr{opacity:.6;font-size:13px;margin-left:4px}
/* 导航模式：大图标方块 */
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:14px}
.tile{position:relative;display:flex;flex-direction:column;align-items:center;gap:9px;padding:20px 8px 14px;
background:#ffffff1f;backdrop-filter:blur(14px);border:1px solid #ffffff2c;border-radius:20px;
color:inherit;text-decoration:none;transition:.18s}
body.light .tile{background:#ffffffb0;border-color:#00000012}
.tile:hover{background:#ffffff38;transform:translateY(-3px)}
.tile .ico{width:58px;height:58px;border-radius:16px;display:flex;align-items:center;justify-content:center;
font-size:26px;font-weight:700;color:#fff;text-shadow:0 1px 3px #0006}
.tile img.ico{object-fit:contain;background:#ffffffea;padding:7px}
.tile b{font-size:13px;font-weight:500;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pin{position:absolute;top:7px;right:9px;font-size:12px}
/* 收藏模式：宽条列表 */
.rows{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.rowcard{position:relative;display:flex;gap:12px;align-items:center;background:#ffffff1c;backdrop-filter:blur(14px);
border:1px solid #ffffff2a;border-radius:16px;padding:14px;color:inherit;text-decoration:none;transition:.18s}
body.light .rowcard{background:#ffffffa8;border-color:#00000014}
.rowcard:hover{background:#ffffff33;transform:translateY(-2px)}
.rowcard .ico{width:42px;height:42px;border-radius:11px;flex:none;display:flex;align-items:center;justify-content:center;font-size:19px;font-weight:700;color:#fff}
.rowcard img.ico{object-fit:contain;background:#ffffffdd;padding:5px}
.rowcard b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rowcard span{font-size:12px;opacity:.75;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
body[data-layout=compact] .tiles{grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:9px}
body[data-layout=compact] .tile{padding:13px 5px 9px}body[data-layout=compact] .tile .ico{width:42px;height:42px;font-size:19px}
.foot{text-align:center;opacity:.65;font-size:12px;margin-top:44px}
@media(max-width:760px){.side{display:none}#clock{font-size:40px}.logo span{display:none}
.mode button{padding:6px 13px}.tbtn{padding:7px 10px}.tiles{grid-template-columns:repeat(auto-fill,minmax(96px,1fr))}}
</style></head><body>
<header class="topbar">
 <div class="logo"><img src="/icon.svg" alt=""><span>诺诺导航</span></div>
 <nav class="mode"><button id="mNav" onclick="setMode('nav')">导航</button><button id="mFav" onclick="setMode('fav')">收藏</button></nav>
 <div class="sp"></div>
 <button class="tbtn" id="installBtn" hidden onclick="installApp()">📲 装到桌面</button>
 <button class="tbtn" onclick="cycleLayout()" id="layoutBtn">▦ 大图标</button>
 <button class="tbtn" onclick="toggleTheme()" id="themeBtn">☀ 浅色</button>
 <a class="tbtn admin" href="/admin">⚙ 后台管理</a>
</header>
<div class="layout"><aside class="side" id="side"></aside>
<main><div id="clock"></div><div id="date"></div>
<form class="search" id="sf"><select id="eng">
<option value="https://www.google.com/search?q=">Google</option>
<option value="https://www.bing.com/search?q=">Bing</option>
<option value="https://www.baidu.com/s?wd=">百度</option>
<option value="https://duckduckgo.com/?q=">DuckDuckGo</option></select>
<input id="q" placeholder="搜索，或输入关键词过滤书签（按 / 快速聚焦）"><button>搜索</button></form>
<div id="main"></div>
<p class="foot">诺诺导航 v3 · 前台 / · 后台 <a href="/admin" style="color:inherit">/admin</a></p>
</main></div>
<script>
let D={categories:[],sites:[]};
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function tick(){const n=new Date();$('clock').textContent=n.toTimeString().slice(0,5);
$('date').textContent=n.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'});}
tick();setInterval(tick,10000);
let mode=localStorage.getItem('mode')||'nav';
function setMode(m){mode=m;localStorage.setItem('mode',m);
 $('mNav').classList.toggle('on',m==='nav');$('mFav').classList.toggle('on',m==='fav');
 render($('q').value.trim().toLowerCase());}
let layout=localStorage.getItem('layout')||'big';
function applyLayout(){document.body.dataset.layout=layout;
 $('layoutBtn').textContent=layout==='big'?'▦ 大图标':'▤ 紧凑';}
function cycleLayout(){layout=layout==='big'?'compact':'big';localStorage.setItem('layout',layout);applyLayout();}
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
function card(s){
 if(mode==='nav')return '<a class="tile" href="'+esc(s.url)+'" target="_blank" rel="noopener" title="'+esc(s.desc||s.url)+'">'+
  (s.pinned?'<span class="pin">📌</span>':'')+ico(s)+'<b>'+esc(s.name)+'</b></a>';
 return '<a class="rowcard" href="'+esc(s.url)+'" target="_blank" rel="noopener">'+(s.pinned?'<span class="pin">📌</span>':'')+ico(s)+
  '<div style="min-width:0"><b>'+esc(s.name)+'</b><span>'+esc(s.desc||s.url)+'</span></div></a>';}
function render(f=''){let h='',side='';
 for(const c of D.categories){
  const ss=D.sites.filter(s=>s.cat===c.id&&(!f||(s.name+s.desc+s.url).toLowerCase().includes(f)))
    .slice().sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0));
  side+='<a href="#cat-'+c.id+'"><span>'+esc(c.name)+'</span><span class="cnt">'+D.sites.filter(s=>s.cat===c.id).length+'</span></a>';
  if(f&&!ss.length)continue;
  const open=f||!collapsed.has(c.id);
  h+='<h2 id="cat-'+c.id+'" onclick="toggleCat('+c.id+')">'+esc(c.name)+'<span class="cnt">'+ss.length+'</span><span class="arr">'+(open?'▾':'▸')+'</span></h2>';
  if(open)h+='<div class="'+(mode==='nav'?'tiles':'rows')+'">'+ss.map(card).join('')+'</div>';}
 $('side').innerHTML=side;
 $('main').innerHTML=h||'<p style="text-align:center;opacity:.8;margin-top:30px">没有匹配的书签</p>';}
fetch('/api/data').then(r=>r.json()).then(d=>{D=d;setMode(mode);});
$('q').addEventListener('input',e=>render(e.target.value.trim().toLowerCase()));
$('sf').onsubmit=e=>{e.preventDefault();const q=$('q').value.trim();if(q)open($('eng').value+encodeURIComponent(q),'_blank')};
document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();$('q').focus();}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
let installEvent=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;$('installBtn').hidden=false;});
async function installApp(){if(!installEvent)return alert('用浏览器菜单「添加到主屏幕」即可安装');
 installEvent.prompt();await installEvent.userChoice;installEvent=null;$('installBtn').hidden=true;}
</script></body></html>`;
const ADMIN_HTML = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>诺诺导航 · 后台管理</title>
<link rel="icon" href="/icon.svg"><meta name="theme-color" content="#203a43">
<style>
*{box-sizing:border-box;margin:0}body{font-family:system-ui,"PingFang SC","Microsoft YaHei",sans-serif;
background:
radial-gradient(900px 520px at 85% -10%,#7b5cff55,transparent 60%),
radial-gradient(800px 500px at -10% 15%,#00c2a855,transparent 60%),
radial-gradient(700px 460px at 55% 115%,#ff7eb655,transparent 62%),
linear-gradient(135deg,#0f2027,#203a43,#2c5364) fixed;color:#eaf4f8;min-height:100vh}
body::before{content:'';position:fixed;left:0;right:0;bottom:0;height:42vh;z-index:-1;pointer-events:none;background:url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1440 420' preserveAspectRatio='none'><path d='M0 300 L220 150 L420 270 L650 110 L900 280 L1120 160 L1440 300 L1440 420 L0 420 Z' fill='%230a1a22' fill-opacity='0.42'/><path d='M0 360 L300 240 L560 340 L860 220 L1180 350 L1440 260 L1440 420 L0 420 Z' fill='%2307141c' fill-opacity='0.55'/></svg>") bottom/100% 100% no-repeat}
/* 登录页 */
#loginPage{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;
background:
radial-gradient(900px 520px at 85% -10%,#7b5cff55,transparent 60%),
radial-gradient(800px 500px at -10% 15%,#00c2a855,transparent 60%),
radial-gradient(700px 460px at 55% 115%,#ff7eb655,transparent 62%),
linear-gradient(135deg,#0f2027,#203a43,#2c5364) fixed}
.loginCard{background:#ffffff14;backdrop-filter:blur(18px);border:1px solid #ffffff33;border-radius:24px;
padding:38px 34px;width:min(92vw,380px);color:#fff;text-align:center}
.loginCard img{width:64px;height:64px;border-radius:18px}
.loginCard h1{font-size:22px;margin:14px 0 4px}.loginCard p{opacity:.8;font-size:13px;margin-bottom:20px}
.loginCard input{width:100%;padding:12px 14px;border-radius:12px;border:1px solid #ffffff44;
background:#ffffff1c;color:#fff;font-size:15px;outline:0;margin-bottom:12px}
.loginCard input::placeholder{color:#ffffffaa}
.loginCard button{width:100%;padding:12px;border:0;border-radius:12px;background:#ffd166;color:#203a43;
font-size:15px;font-weight:700;cursor:pointer}
.loginCard a{display:inline-block;margin-top:16px;color:#ffffffcc;font-size:13px}
/* 后台框架 */
#app{display:none;min-height:100vh}
.side{width:216px;flex:none;background:#0b1e28b8;backdrop-filter:blur(18px);border-right:1px solid #ffffff22;color:#dbe9f0;display:flex;flex-direction:column;
position:sticky;top:0;height:100vh}
.brand{display:flex;gap:10px;align-items:center;padding:18px;font-weight:700;color:#fff}
.brand img{width:36px;height:36px;border-radius:10px}.brand small{display:block;font-weight:400;opacity:.65;font-size:11px}
.menu{padding:6px 12px;flex:1}
.menu button{display:flex;width:100%;gap:10px;align-items:center;background:transparent;border:0;color:inherit;
padding:11px 13px;border-radius:12px;cursor:pointer;font-size:14.5px;text-align:left;margin-bottom:3px}
.menu button:hover{background:#ffffff1a}.menu button.on{background:#2c7be5;color:#fff;font-weight:600}
.sideFoot{padding:14px}.sideFoot a,.sideFoot button{display:block;width:100%;text-align:center;padding:10px;
border-radius:11px;margin-top:8px;font-size:14px;cursor:pointer;text-decoration:none}
.sideFoot a{background:#ffd166;color:#203a43;font-weight:700}
.sideFoot button{background:transparent;border:1px solid #ffffff44;color:#dbe9f0}
.content{flex:1;min-width:0;padding:26px 30px 60px}
.content h1{font-size:22px;margin-bottom:4px}.sub{opacity:.62;font-size:13px;margin-bottom:20px}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:14px;margin-bottom:22px}
.stat{background:#ffffff16;backdrop-filter:blur(16px);border:1px solid #ffffff2a;border-radius:18px;padding:20px;box-shadow:0 8px 28px #00000033}
.stat b{font-size:30px;display:block}.stat span{opacity:.6;font-size:13px}
.panel{background:#ffffff14;backdrop-filter:blur(16px);border:1px solid #ffffff26;border-radius:18px;padding:20px;box-shadow:0 8px 28px #00000030;margin-bottom:18px}
.panel h3{margin-bottom:12px}
.bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:14px}
.bar input[type=search]{flex:1;min-width:160px;padding:9px 13px;border:1px solid #ffffff33;border-radius:11px;font-size:14px;background:#ffffff18;color:#fff;outline:0}.bar input[type=search]::placeholder{color:#ffffff99}
.bar select{padding:9px;border:1px solid #ffffff33;border-radius:11px;background:#203a43;color:#fff}
button.btn{padding:9px 16px;border-radius:11px;border:1px solid #ffffff2c;background:#ffffff1f;color:#eaf4f8;cursor:pointer;font-size:14px}button.btn:hover{background:#ffffff30}
button.primary{background:#2c7be5;color:#fff;font-weight:600}
button.danger{background:#e5484d;color:#fff}
table{width:100%;border-collapse:collapse;font-size:14px}
th{text-align:left;opacity:.6;font-weight:500;padding:8px 6px;border-bottom:2px solid #ffffff2a}
td{padding:8px 6px;border-bottom:1px solid #ffffff1e;vertical-align:middle}
tr.dragging{opacity:.4}tr.over td{box-shadow:inset 0 2px 0 #2c7be5}
.handle{cursor:grab;opacity:.5;padding:2px 5px;touch-action:none}
td .ops button{padding:4px 10px;border-radius:8px;border:1px solid #ffffff28;background:#ffffff1c;color:#eaf4f8;cursor:pointer;margin:1px}td .ops button:hover{background:#ffffff30}
.tag{background:#2c7be544;color:#bcd9ff;border-radius:999px;padding:1px 9px;font-size:12px;white-space:nowrap}
.url{opacity:.55;font-size:12px;word-break:break-all}
.hint{font-size:12.5px;opacity:.62;margin:6px 0;line-height:1.7}
code{background:#ffffff22;color:#ffe1a8;border-radius:6px;padding:1px 6px;font-size:12.5px}
dialog{border:1px solid #ffffff33;border-radius:18px;padding:24px;width:min(94vw,480px);max-height:88vh;overflow:auto;background:#1b3542f2;color:#eaf4f8;backdrop-filter:blur(18px)}
dialog::backdrop{background:#0009}
dialog input,dialog select{width:100%;padding:10px;margin:4px 0 10px;border:1px solid #ffffff33;border-radius:10px;font-size:14px;background:#ffffff16;color:#fff;outline:0}dialog select option{color:#111}
dialog label{font-size:13px;opacity:.75}
@media(max-width:760px){#app{flex-direction:column}.side{width:auto;height:auto;position:static}
.menu{display:flex;overflow-x:auto;padding:6px}.menu button{white-space:nowrap;width:auto}
.sideFoot{display:flex;gap:8px}.content{padding:18px 14px 50px}td.urlcol,th.urlcol{display:none}}
</style></head><body>
<div id="loginPage"><div class="loginCard">
<img src="/icon.svg" alt=""><h1>诺诺导航后台</h1><p>输入管理员密码进入管理</p>
<input type="password" id="pw" placeholder="管理员密码" onkeydown="if(event.key==='Enter')login()">
<button onclick="login()">登 录</button>
<a href="/">← 返回前台</a>
</div></div>
<div id="app">
<aside class="side">
 <div class="brand"><img src="/icon.svg" alt=""><div>诺诺导航<small>后台管理 v3</small></div></div>
 <nav class="menu" id="menu">
  <button data-page="dash" onclick="showPage('dash')">📊 概览</button>
  <button data-page="sites" onclick="showPage('sites')">🔖 书签管理</button>
  <button data-page="cats" onclick="showPage('cats')">🗂 分类管理</button>
  <button data-page="snaps" onclick="showPage('snaps')">💾 备份快照</button>
  <button data-page="io" onclick="showPage('io')">⇅ 导入 / 导出</button>
  <button data-page="api" onclick="showPage('api')">🔌 管理接口</button>
 </nav>
 <div class="sideFoot"><a href="/">← 返回前台</a><button onclick="logout()">退出登录</button></div>
</aside>
<main class="content" id="content"></main>
</div>
<dialog id="dlg"></dialog>
<script>
let D={categories:[],sites:[]},PW=sessionStorage.getItem('pw')||'',page='dash',filter='',catFilter='all';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function login(){PW=$('pw').value;
 const r=await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:PW})});
 if(!r.ok)return alert('密码错误');
 sessionStorage.setItem('pw',PW);enter();}
function logout(){PW='';sessionStorage.removeItem('pw');location.reload();}
async function enter(){$('loginPage').style.display='none';$('app').style.display='flex';
 D=await (await fetch('/api/data')).json();showPage('dash');}
if(PW){fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:PW})})
 .then(r=>{if(r.ok)enter();});}
const nid=()=>Math.max(0,...D.categories.map(c=>c.id),...D.sites.map(s=>s.id))+1;
async function save(){const r=await fetch('/api/data',{method:'PUT',headers:{'x-admin-password':PW,'content-type':'application/json'},body:JSON.stringify(D)});
 if(!r.ok){alert('保存失败：登录已失效，请重新登录');return false}return true}
function showPage(p){page=p;
 document.querySelectorAll('#menu button').forEach(b=>b.classList.toggle('on',b.dataset.page===p));
 ({dash:pageDash,sites:pageSites,cats:pageCats,snaps:pageSnaps,io:pageIo,api:pageApi}[p])();}
function pageDash(){const pinned=D.sites.filter(s=>s.pinned).length;
 $('content').innerHTML='<h1>概览</h1><p class="sub">前台地址 / · 后台地址 /admin · 每次修改前自动备份快照</p>'+
 '<div class="cards"><div class="stat"><b>'+D.sites.length+'</b><span>书签总数</span></div>'+
 '<div class="stat"><b>'+D.categories.length+'</b><span>分类总数</span></div>'+
 '<div class="stat"><b>'+pinned+'</b><span>置顶书签</span></div>'+
 '<div class="stat"><b>v3</b><span>诺诺导航版本</span></div></div>'+
 '<div class="panel"><h3>各分类书签数</h3>'+D.categories.map(c=>
  '<p style="padding:7px 0;border-bottom:1px solid #ffffff22">'+esc(c.name)+
  ' <span class="tag">'+D.sites.filter(s=>s.cat===c.id).length+' 个</span></p>').join('')+'</div>'+
 '<div class="panel"><h3>快捷操作</h3><div class="bar">'+
 '<button class="btn primary" onclick="editSite(0)">+ 加书签</button>'+
 '<button class="btn" onclick="editCat(0)">+ 加分类</button>'+
 '<button class="btn" onclick="makeSnap()">立即备份</button>'+
 '<a class="btn" style="text-decoration:none;color:inherit" href="/" target="_blank">打开前台 ↗</a></div></div>';}
let dragInfo=null;
function dragStart(e,type,id){dragInfo={type,id};e.currentTarget.classList.add('dragging');
 e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',type+':'+id)}catch(err){}}
async function dropOn(e,type,id){e.preventDefault();e.currentTarget.classList.remove('over');
 if(!dragInfo||dragInfo.type!==type||dragInfo.id===id)return;
 const arr=type==='cat'?D.categories:D.sites;
 const from=arr.findIndex(x=>x.id===dragInfo.id),to=arr.findIndex(x=>x.id===id);
 if(from<0||to<0)return;const [m]=arr.splice(from,1);arr.splice(to,0,m);dragInfo=null;
 if(await save())showPage(page);}
async function moveItem(type,id,dir){const arr=type==='cat'?D.categories:D.sites;
 const i=arr.findIndex(x=>x.id===id),j=i+dir;if(i<0||j<0||j>=arr.length)return;
 [arr[i],arr[j]]=[arr[j],arr[i]];if(await save())showPage(page);}
function rowAttrs(type,id){return ' draggable="true" ondragstart="dragStart(event,\\''+type+'\\','+id+')"'+
 ' ondragover="event.preventDefault();this.classList.add(\\'over\\')" ondragleave="this.classList.remove(\\'over\\')"'+
 ' ondrop="dropOn(event,\\''+type+'\\','+id+')" ondragend="this.classList.remove(\\'dragging\\')"';}
function pageSites(){
 const list=D.sites.filter(s=>(catFilter==='all'||s.cat===+catFilter)&&
  (!filter||(s.name+s.desc+s.url).toLowerCase().includes(filter)));
 $('content').innerHTML='<h1>书签管理</h1><p class="sub">拖拽 ☰ 排序（手机用 ↑↓）；勾选后可批量操作；共 '+D.sites.length+' 个，当前显示 '+list.length+' 个</p>'+
 '<div class="panel"><div class="bar">'+
 '<input type="search" placeholder="搜索书签…" value="'+esc(filter)+'" oninput="filter=this.value.trim().toLowerCase();pageSites();this.focus();this.setSelectionRange(this.value.length,this.value.length)">'+
 '<select onchange="catFilter=this.value;pageSites()"><option value="all">全部分类</option>'+
 D.categories.map(c=>'<option value="'+c.id+'"'+(catFilter==c.id?' selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select>'+
 '<button class="btn primary" onclick="editSite(0)">+ 加书签</button></div>'+
 '<div class="bar"><label><input type="checkbox" onchange="toggleAll(this)"> 全选</label><span id="selCnt">已选 0</span>'+
 '<select id="batchCat">'+D.categories.map(c=>'<option value="'+c.id+'">'+esc(c.name)+'</option>').join('')+'</select>'+
 '<button class="btn" onclick="batchMove()">批量移到此分类</button>'+
 '<button class="btn" onclick="batchPin(true)">批量置顶</button>'+
 '<button class="btn" onclick="batchPin(false)">取消置顶</button>'+
 '<button class="btn danger" onclick="batchDel()">批量删除</button></div>'+
 '<table><tr><th></th><th></th><th>名称</th><th class="urlcol">网址</th><th>分类</th><th>操作</th></tr>'+
 list.map(s=>'<tr'+rowAttrs('site',s.id)+'><td><input type="checkbox" class="sel" value="'+s.id+'" onchange="updSel()"></td>'+
  '<td class="handle">☰</td><td>'+(s.pinned?'📌 ':'')+'<b>'+esc(s.name)+'</b>'+
  (s.desc?'<div class="url">'+esc(s.desc)+'</div>':'')+'</td>'+
  '<td class="urlcol url">'+esc(s.url)+'</td>'+
  '<td><span class="tag">'+esc((D.categories.find(c=>c.id===s.cat)||{}).name||'')+'</span></td>'+
  '<td class="ops"><button onclick="moveItem(\\'site\\','+s.id+',-1)">↑</button><button onclick="moveItem(\\'site\\','+s.id+',1)">↓</button>'+
  '<button onclick="editSite('+s.id+')">编辑</button><button onclick="delSite('+s.id+')">删除</button></td></tr>').join('')+
 '</table></div>';}
function pageCats(){
 $('content').innerHTML='<h1>分类管理</h1><p class="sub">拖拽 ☰ 排序，前台按这个顺序显示；删分类会连带删里面书签（快照可恢复）</p>'+
 '<div class="panel"><div class="bar"><button class="btn primary" onclick="editCat(0)">+ 加分类</button></div>'+
 '<table><tr><th></th><th>分类名</th><th>书签数</th><th>操作</th></tr>'+
 D.categories.map(c=>'<tr'+rowAttrs('cat',c.id)+'><td class="handle">☰</td><td><b>'+esc(c.name)+'</b></td>'+
  '<td><span class="tag">'+D.sites.filter(s=>s.cat===c.id).length+' 个</span></td>'+
  '<td class="ops"><button onclick="moveItem(\\'cat\\','+c.id+',-1)">↑</button><button onclick="moveItem(\\'cat\\','+c.id+',1)">↓</button>'+
  '<button onclick="editCat('+c.id+')">编辑</button><button onclick="delCat('+c.id+')">删除</button></td></tr>').join('')+
 '</table></div>';}
function selectedIds(){return [...document.querySelectorAll('.sel:checked')].map(x=>+x.value);}
function updSel(){$('selCnt').textContent='已选 '+selectedIds().length;}
function toggleAll(el){document.querySelectorAll('.sel').forEach(x=>x.checked=el.checked);updSel();}
async function batchMove(){const ids=selectedIds();if(!ids.length)return alert('先勾选书签');
 const cat=+$('batchCat').value;D.sites.forEach(s=>{if(ids.includes(s.id))s.cat=cat;});
 if(await save())pageSites();}
async function batchPin(v){const ids=selectedIds();if(!ids.length)return alert('先勾选书签');
 D.sites.forEach(s=>{if(ids.includes(s.id))s.pinned=v;});if(await save())pageSites();}
async function batchDel(){const ids=selectedIds();if(!ids.length)return alert('先勾选书签');
 if(!confirm('批量删除已选 '+ids.length+' 个书签？（修改前快照可恢复）'))return;
 D.sites=D.sites.filter(s=>!ids.includes(s.id));if(await save())pageSites();}
async function pageSnaps(){
 $('content').innerHTML='<h1>备份快照</h1><p class="sub">每次修改前自动备份，最多留 10 份；恢复前也会自动备份当前数据</p>'+
 '<div class="panel"><div class="bar"><button class="btn primary" onclick="makeSnap()">立即备份一份</button></div>'+
 '<div id="snapList"><p class="hint">加载中…</p></div></div>';
 const r=await fetch('/api/snapshots',{headers:{'x-admin-password':PW}});const d=await r.json();
 $('snapList').innerHTML=r.ok&&d.snapshots.length?
  '<table><tr><th>备份说明</th><th>时间</th><th>内容</th><th>操作</th></tr>'+
  d.snapshots.map(m=>'<tr><td><b>'+esc(m.label)+'</b></td><td>'+new Date(m.ts).toLocaleString('zh-CN')+'</td>'+
   '<td><span class="tag">'+m.categories+' 类 · '+m.sites+' 书签</span></td>'+
   '<td class="ops"><button onclick="restoreSnap(\\''+m.id+'\\')">恢复</button>'+
   '<button onclick="delSnap(\\''+m.id+'\\')">删除</button></td></tr>').join('')+'</table>'
  :'<p class="hint">暂无快照（绑 KV 后，修改时自动生成）</p>';}
async function makeSnap(){const r=await fetch('/api/snapshots',{method:'POST',
 headers:{'x-admin-password':PW,'content-type':'application/json'},body:JSON.stringify({label:'手动备份'})});
 if(r.ok){alert('备份好了');if(page==='snaps')pageSnaps();}else alert('备份失败：先绑 KV');}
async function restoreSnap(id){if(!confirm('恢复到这份快照？当前数据会先自动备份一份。'))return;
 const r=await fetch('/api/snapshots/restore',{method:'POST',
 headers:{'x-admin-password':PW,'content-type':'application/json'},body:JSON.stringify({id})});
 if(!r.ok)return alert('恢复失败');
 D=await (await fetch('/api/data')).json();pageSnaps();alert('已恢复');}
async function delSnap(id){if(!confirm('删这份快照？'))return;
 await fetch('/api/snapshots',{method:'DELETE',headers:{'x-admin-password':PW,'content-type':'application/json'},
 body:JSON.stringify({id})});pageSnaps();}
function pageIo(){
 $('content').innerHTML='<h1>导入 / 导出</h1><p class="sub">导出是完整 JSON 备份；导入会覆盖当前数据（导入前自动快照）</p>'+
 '<div class="panel"><h3>导出备份</h3><p class="hint">下载 nav-backup.json，含全部分类和书签。</p>'+
 '<button class="btn primary" onclick="exp()">导出 JSON</button></div>'+
 '<div class="panel"><h3>导入备份</h3><p class="hint">支持本系统导出的 JSON，也兼容 iori-nav 备份格式。</p>'+
 '<label class="btn primary" style="display:inline-block;cursor:pointer">选择 JSON 文件导入'+
 '<input type="file" accept=".json" hidden onchange="imp(this)"></label></div>';}
async function exp(){const r=await fetch('/api/export',{headers:{'x-admin-password':PW}});
 const a=document.createElement('a');a.href=URL.createObjectURL(await r.blob());a.download='nav-backup.json';a.click();}
function imp(inp){const f=inp.files[0];if(!f)return;f.text().then(async t=>{try{const d=JSON.parse(t);
 if(d.category&&d.sites){D={categories:d.category.map(c=>({id:c.id,name:c.catelog})),
  sites:d.sites.map(s=>({id:s.id,name:s.name,url:s.url,desc:s.desc||'',cat:s.catelog_id}))};}
 else D=d;if(await save()){alert('导入成功（导入前数据已自动快照）');showPage('dash');}}catch(e){alert('文件格式不对')}});}
function pageApi(){
 $('content').innerHTML='<h1>管理接口</h1><p class="sub">给诺诺（Muse）管理书签用，令牌在 Cloudflare 环境变量 API_TOKEN 里设置，未设则接口关闭</p>'+
 '<div class="panel"><table><tr><th>接口</th><th>作用</th></tr>'+
 [['GET /api/health','健康检查，返回版本与数量'],['GET /api/data','读全部书签'],
  ['PUT /api/data','整体保存（令牌或后台密码）'],['POST /api/bookmarks','加书签'],
  ['DELETE /api/bookmarks','删书签'],['POST /api/bookmarks/batch','批量移动/置顶/删除'],
  ['/api/snapshots','快照（只认后台密码，令牌不可用）']]
  .map(x=>'<tr><td><code>'+x[0]+'</code></td><td>'+x[1]+'</td></tr>').join('')+
 '</table><p class="hint">请求头带 <code>Authorization: Bearer 令牌</code>。部署完把 Worker 地址告诉诺诺，令牌走安全卡保存，之后说「加个某某网站」即可。</p></div>';}
function editCat(id){const c=D.categories.find(x=>x.id===id)||{name:''};
 $('dlg').innerHTML='<h3>'+(id?'编辑':'添加')+'分类</h3><label>分类名</label>'+
 '<input id="f1" value="'+esc(c.name)+'" placeholder="分类名">'+
 '<button class="btn primary" onclick="saveCat('+id+')">保存</button> <button class="btn" onclick="dlg.close()">取消</button>';
 $('dlg').showModal();}
async function saveCat(id){const n=$('f1').value.trim();if(!n)return;
 if(id)D.categories.find(x=>x.id===id).name=n;else D.categories.push({id:nid(),name:n});
 if(await save()){$('dlg').close();showPage(page);}}
async function delCat(id){if(!confirm('删分类？里面书签一起删（快照可恢复）'))return;
 D.categories=D.categories.filter(c=>c.id!==id);D.sites=D.sites.filter(s=>s.cat!==id);
 if(await save())showPage(page);}
function editSite(id){const s=D.sites.find(x=>x.id===id)||{name:'',url:'',desc:'',icon:'',pinned:false,cat:D.categories[0]?.id};
 $('dlg').innerHTML='<h3>'+(id?'编辑':'添加')+'书签</h3>'+
 '<label>名称</label><input id="f1" value="'+esc(s.name)+'" placeholder="名称">'+
 '<label>网址</label><input id="f2" value="'+esc(s.url)+'" placeholder="https://…">'+
 '<label>描述</label><input id="f3" value="'+esc(s.desc||'')+'" placeholder="描述（可空）">'+
 '<label>图标（图片网址或表情文字，可空，默认抓网站图标）</label><input id="f5" value="'+esc(s.icon||'')+'" placeholder="https://…/icon.png 或 ⭐">'+
 '<label>分类</label><select id="f4">'+D.categories.map(c=>'<option value="'+c.id+'"'+(c.id===s.cat?' selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select>'+
 '<label style="display:block;margin:8px 0"><input type="checkbox" id="f6" style="width:auto"'+(s.pinned?' checked':'')+'> 置顶（排在分类最前）</label>'+
 '<button class="btn primary" onclick="saveSite('+id+')">保存</button> <button class="btn" onclick="dlg.close()">取消</button>';
 $('dlg').showModal();}
async function saveSite(id){const v={name:$('f1').value.trim(),url:$('f2').value.trim(),desc:$('f3').value.trim(),
 icon:$('f5').value.trim(),pinned:$('f6').checked,cat:+$('f4').value};
 if(!v.name||!/^https?:\\/\\//.test(v.url))return alert('名称必填，网址要以 http:// 或 https:// 开头');
 if(id)Object.assign(D.sites.find(x=>x.id===id),v);else D.sites.push({id:nid(),...v});
 if(await save()){$('dlg').close();showPage(page);}}
async function delSite(id){if(!confirm('删这个书签？'))return;
 D.sites=D.sites.filter(s=>s.id!==id);if(await save())showPage(page);}
</script></body></html>`;
