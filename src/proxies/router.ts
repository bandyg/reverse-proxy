const { Router } = require('express');
const { createProxyMiddleware, fixRequestBody } = require('http-proxy-middleware');
const { services } = require('../config');

const router = Router();

const proxies = {
  A: createProxyMiddleware({ target: services.A.target, changeOrigin: true, onProxyReq: fixRequestBody }),
  B: createProxyMiddleware({ target: services.B.target, changeOrigin: true, onProxyReq: fixRequestBody }),
  C: createProxyMiddleware({ target: services.C.target, changeOrigin: true, onProxyReq: fixRequestBody }),
};

const proxyAction = (req: any, res: any, next: any) => {
  return new Promise<void>((resolve, reject) => {
    res.on('finish', () => {
      if (res.statusCode >= 500) {
        reject(new Error(`Request failed with status code ${res.statusCode}`));
      } else {
        resolve();
      }
    });

    res.on('error', reject);

    let selectedProxy;
    if (process.env.WHICH_SERVICE === '1') {
      selectedProxy = proxies.B;
    } else if (process.env.WHICH_SERVICE === '2') {
      const path = req.path || req.url || '';
      if (path === '/ping' || path === '/download' || path === '/query') {
        selectedProxy = proxies.B;
      } else if (path.startsWith('/send1') || path.startsWith('/send2')) {
        selectedProxy = proxies.C;
      } else {
        selectedProxy = proxies.C;
      }
    } else {
      selectedProxy = proxies.A;
    }

    selectedProxy(req, res, next);
  });
};

router.use(async (req: any, res: any, next: any) => {
  try {
    await proxyAction(req, res, next);
  } catch (error) {
    if (!res.headersSent) {
      next(error);
    }
  }
});

module.exports = router;
// module.exports.getBreaker = () => breaker;