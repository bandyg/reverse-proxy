const express = require('express');

function createServiceC() {
  const app = express();
  app.use(express.json());

  // Root endpoint for simple checks
  app.get('/', (_req: any, res: any) => {
    res.send('Service C');
  });

  // /ping
  app.get('/ping', (_req: any, res: any) => {
    res.send('pong C');
  });

  // /send1 (GET & POST)
  app.get('/send1', (_req: any, res: any) => {
    res.json({ ok: true, from: 'C', action: 'send1:get' });
  });
  app.post('/send1', (req: any, res: any) => {
    res.json({ ok: true, from: 'C', action: 'send1:post', body: req.body });
  });

  // /send2 (GET & POST)
  app.get('/send2', (_req: any, res: any) => {
    res.json({ ok: true, from: 'C', action: 'send2:get' });
  });
  app.post('/send2', (req: any, res: any) => {
    res.json({ ok: true, from: 'C', action: 'send2:post', body: req.body });
  });

  // /new (POST)
  app.post('/new', (req: any, res: any) => {
    res.json({ ok: true, from: 'C', action: 'new:post', body: req.body });
  });

  // /c
  app.get('/c', (_req: any, res: any) => {
    res.json({ ok: true, from: 'C', action: 'c:get' });
  });

  return app;
}

if (require.main === module) {
  const port = 4002;
  createServiceC().listen(port, () => {
    console.log(`[mock] Service C listening on :${port}`);
  });
}

module.exports = { createServiceC };