# http-proxy-middleware 使用指南（完整示例与最佳实践）

本文档系统性介绍 `http-proxy-middleware`（下文简称 HPM）的安装、基本用法、配置选项、进阶特性、注意事项、示例项目结构以及故障排除。所有示例代码均可直接运行。

## 1. 安装说明

- 使用 npm 安装：

```bash
npm install http-proxy-middleware --save
```

- 使用 yarn 安装：

```bash
yarn add http-proxy-middleware
```

如需在 Koa 集成 HPM，请额外安装 `koa-connect`（用于将 Connect/Express 中间件适配到 Koa）与可选的 `koa-mount`：

```bash
npm install koa-connect koa-mount --save
# 或
yarn add koa-connect koa-mount
```

## 2. 基本使用方法

### 2.1 在 Express 中使用（最小可运行示例）

```js
// filename: express-proxy.js
const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();

// 将 /api 下的请求转发到后端服务 http://localhost:4001
app.use('/api', createProxyMiddleware({
  target: 'http://localhost:4001',
  changeOrigin: true, // 修改 Host 头为目标服务，避免基于 Host 的路由/校验失败
}));

app.get('/health', (req, res) => res.send('OK'));

app.listen(3000, () => {
  console.log('Gateway on http://localhost:3000');
});
```

运行：

```bash
node express-proxy.js
```

### 2.2 在 Koa 中使用（适配 Connect 中间件）

```js
// filename: koa-proxy.js
const Koa = require('koa');
const mount = require('koa-mount');
const koaConnect = require('koa-connect');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = new Koa();

const apiProxy = createProxyMiddleware({
  target: 'http://localhost:4001',
  changeOrigin: true,
});

app.use(mount('/api', koaConnect(apiProxy)));

app.use(async (ctx) => {
  if (ctx.path === '/health') ctx.body = 'OK';
});

app.listen(3000, () => {
  console.log('Koa Gateway on http://localhost:3000');
});
```

运行：

```bash
node koa-proxy.js
```

## 3. 配置选项详解（常用）

- `target`：必填。后端服务地址，如 `http://localhost:4001`。
- `changeOrigin`：将转发请求的 `Host` 头改为目标地址，常用于后端基于 `Host` 的虚拟主机或校验。
- `pathRewrite`：对象或函数，用于重写路径。例如将 `/api/getc` 改写为 `/get`：

```js
createProxyMiddleware({
  target: 'http://localhost:4001',
  changeOrigin: true,
  pathRewrite: {
    '^/api/getc': '/get',
  },
});
```

- `router`：根据请求动态选择目标地址（多后端切换）：

```js
createProxyMiddleware({
  target: 'http://localhost:4001', // 默认目标
  router: (req) => {
    // 按请求头/路径/查询参数动态路由
    return req.headers['x-use-service-c'] ? 'http://localhost:4002' : 'http://localhost:4001';
  },
});
```

- `logLevel`：日志级别（`silent` | `error` | `warn` | `info` | `debug`）。调试时建议 `debug`。
- `ws`：启用 WebSocket 代理，配合 HTTP Server 的 `upgrade` 事件使用（见下文）。
- `xfwd`：添加 `X-Forwarded-*` 头（`for`、`host`、`proto`），有助于后端识别真实客户端。
- `secure`：当代理 HTTPS 且使用自签名证书时，可设为 `false` 跳过证书校验（生产请谨慎）。
- `headers`：为代理请求附加/覆盖特定头部。
- `timeout` / `proxyTimeout`：前端连接与代理连接的超时（毫秒）。
- `onProxyReq` / `onProxyRes` / `onError`：生命周期钩子，可用于自定义请求/响应处理与错误处理。

示例：修复被上游解析后的 JSON 请求体（配合 `body-parser`），以确保后端收到完整 body：

```js
const { createProxyMiddleware, fixRequestBody } = require('http-proxy-middleware');

app.use('/api', createProxyMiddleware({
  target: 'http://localhost:4001',
  changeOrigin: true,
  onProxyReq: fixRequestBody, // 上游已解析 req.body 时，自动重写请求体到代理流
}));
```

更多选项请参阅官方文档（与版本对应）。

## 4. 高级功能

### 4.1 多个代理的组合

```js
const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const app = express();

// /api -> 服务 B
app.use('/api', createProxyMiddleware({ target: 'http://localhost:4001', changeOrigin: true }));

// /auth -> 服务 C
app.use('/auth', createProxyMiddleware({ target: 'http://localhost:4002', changeOrigin: true }));

app.listen(3000);
```

### 4.2 WebSocket 连接代理

```js
const http = require('http');
const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const server = http.createServer(app);

// 创建支持 WebSocket 的代理
const wsProxy = createProxyMiddleware('/socket', {
  target: 'ws://localhost:4001',
  ws: true,
  logLevel: 'debug',
});

// Express 正常挂载
app.use(wsProxy);

// 将 HTTP Server 的 upgrade 事件交给 HPM 处理
server.on('upgrade', wsProxy.upgrade);

server.listen(3000, () => console.log('WS Gateway on :3000'));
```

### 4.3 自定义过滤逻辑（按条件选择是否代理）

```js
const { createProxyMiddleware } = require('http-proxy-middleware');

const filter = (pathname, req) => {
  // 仅代理包含 ?proxy=true 的请求，或携带特定头部的请求
  const hasQuery = req.url.includes('proxy=true');
  const hasHeader = req.headers['x-proxy'] === '1';
  return hasQuery || hasHeader;
};

app.use('/api', createProxyMiddleware(filter, {
  target: 'http://localhost:4001',
  changeOrigin: true,
}));
```

## 5. 注意事项

- 安全：
  - 谨慎使用 `secure: false`；生产环境应使用有效证书。
  - 对外暴露的路由应做白名单/认证校验，防止任意开放代理导致 SSRF 风险。
  - 如需透传认证信息（Cookie/Authorization），注意跨域与可信域策略。
- 常见问题：
  - 上游使用 `body-parser` 后，后端收到空 body：使用 `onProxyReq: fixRequestBody`。
  - 后端基于 `Host` 路由失败：启用 `changeOrigin: true` 或设置 `headers`。
  - WebSocket 不工作：确保使用 `http.createServer(app)` 并在 `server.on('upgrade', proxy.upgrade)` 挂载。
- 生产部署最佳实践：
  - 设置合理的 `timeout`/`proxyTimeout` 防止长时间占用连接。
  - 使用 `xfwd: true` 让后端获知真实客户端。
  - 结合进程管理（PM2/Docker/K8s）与健康检查路由（如 `/health`）。
- 性能优化建议：
  - 复用连接：可设置自定义 `agent`（开启 `keepAlive`）。
  - 减少不必要的重写与复杂过滤逻辑，降低开销。
  - 调整日志级别，避免在高并发场景下大量 I/O。

## 6. 示例项目结构

```text
my-gateway/
├─ package.json
├─ server.js           # 网关入口（Express/Koa）
├─ proxies/
│  ├─ index.js        # 统一创建与导出多个代理
│  └─ config.js       # 目标服务、pathRewrite、白名单等配置
└─ README.md
```

示例 `server.js`（Express 网关）：

```js
const express = require('express');
const { createProxyMiddleware, fixRequestBody } = require('http-proxy-middleware');

const services = {
  B: { target: 'http://localhost:4001', pathRewrite: { '^/api/getc': '/get' } },
  C: { target: 'http://localhost:4002' },
};

const app = express();

app.use('/api', createProxyMiddleware({
  target: services.B.target,
  changeOrigin: true,
  pathRewrite: services.B.pathRewrite,
  onProxyReq: fixRequestBody,
  logLevel: 'info',
}));

app.use('/auth', createProxyMiddleware({
  target: services.C.target,
  changeOrigin: true,
}));

app.get('/health', (req, res) => res.send('OK'));

app.listen(3000, () => console.log('Gateway on http://localhost:3000'));
```

## 7. 故障排除（Troubleshooting）

- `ECONNREFUSED` / `ENOTFOUND`：目标地址不可达或端口未监听。检查 `target` 与后端服务状态。
- 请求体丢失或为空：上游解析后未写入代理流。使用 `onProxyReq: fixRequestBody`。
- 404/路径不匹配：核对 `pathRewrite` 规则是否准确（正则表达式与前缀），或调整代理挂载前缀。
- WebSocket 无法连接：确认 `ws: true`、HTTP Server 监听 `upgrade`、目标服务支持 WS。
- HTTPS 与自签名证书：如为测试环境，可暂时设 `secure: false`；生产使用有效证书。
- 开发服务器报 “Invalid Host header”：启用 `changeOrigin: true` 或通过 `headers` 设置匹配的 `host`。
- 调试技巧：
  - 将 `logLevel` 设为 `debug` 以查看转发细节。
  - 使用 `onError` 捕获并记录代理错误：

```js
app.use('/api', createProxyMiddleware({
  target: 'http://localhost:4001',
  changeOrigin: true,
  logLevel: 'debug',
  onError(err, req, res) {
    console.error('Proxy error:', err.message);
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'text/plain' });
    }
    res.end('Bad gateway');
  },
}));
```

---

以上内容覆盖了 HPM 的核心用法和实战细节。根据你的业务需求（多后端动态路由、WebSocket、路径重写、请求体透传、安全策略等），选择合适的配置即可快速稳定地搭建网关代理层。