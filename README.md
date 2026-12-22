# 诺诺导航 nuonuo-nav（仿制自 AnGe-Panel 风格，非官方）

![部署效果图](preview.svg)

单文件 Worker，免费额度够用。公开版预置 6 类 36 个常用书签（常用 / AI 工具 / 开发 / 视频影音 / 搜索资讯 / 云服务，每类 6 个）；私人版 worker-private.js 预置整理版 9 类 141 个（不公开，部署时粘贴私人版即可，勿推公开仓库），数据存 KV，后台改完自动保存。

## 功能
- 首页：时钟、搜索框（Google/Bing/百度/DuckDuckGo，输入即过滤书签）、分类卡片网格、深色毛玻璃、手机适配
- 后台（右下角「⚙ 后台」，密码登录）：分类/书签增删改、导出 JSON、导入 JSON（兼容 iori-nav 备份格式）

## 部署步骤（你自己在 Cloudflare 后台操作，截图发我带练）

### 第 1 步：建 KV（存书签的仓库）
1. 打开 dash.cloudflare.com 登录
2. 左侧菜单点 **Storage & Databases（存储和数据库）→ KV**
3. 点 **Create a namespace（创建命名空间）**，名字填 `nuonuo-nav`，点 **Add（添加）**

### 第 2 步：建 Worker
1. 左侧菜单点 **Workers & Pages（Workers 和 Pages）**
2. 点 **Create（创建）→ Create Worker（创建 Worker）**
3. 名字填 `nuonuo-nav`，点 **Deploy（部署）**（先部署默认的，下一步换代码）

### 第 3 步：绑 KV（先绑，再粘代码）
1. 回到这个 Worker 页面，点 **Settings（设置）→ Bindings（绑定）**
2. 点 **Add（添加）→ KV namespace（KV 命名空间）**
3. Variable name（变量名）填 `NAV_KV`（必须一字不差），KV namespace 选第 1 步建的 `nuonuo-nav`
4. 点 **Deploy（部署）/ Save（保存）**

### 第 4 步：设后台密码（粘代码前先设，避免默认密码公开）
1. **Settings（设置）→ Variables and Secrets（变量和密钥）**
2. 点 **Add（添加）**，Type（类型）选 **Secret（密钥）**
3. Variable name 填 `ADMIN_PASSWORD`，Value 填你自己定的密码（别发聊天里）
4. 点 **Deploy（部署）**

### 第 5 步：粘贴代码（最后一步）
1. 点 **Edit code（编辑代码）**
2. 把编辑器里原有代码全选删除，粘贴 `worker.js` 全部内容
3. 点右上角 **Deploy（部署）**

### 第 6 步：打开验证
- Worker 页面上方有地址，形如 `nuonuo-nav.你的账号.workers.dev`，手机打开看书签在不在
- 点右下角「⚙ 后台」输密码，能进就是全通了
- 想绑自己域名：**Settings → Domains & Routes（域名和路由）→ Add（添加）→ Custom Domain（自定义域名）**，填子域名即可（等 eu.org 过审后绑那个，手机直连不被重置）

## 注意
- 没绑 KV 也能打开（显示预置书签），但后台改动存不住，绑了才持久
- 没设 ADMIN_PASSWORD 时默认密码是 `admin`，务必设自己的
- 免费版 Workers 每天 10 万次请求、KV 每天 10 万次读，个人导航用不完
