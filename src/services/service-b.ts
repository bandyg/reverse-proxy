const express = require('express');

function createServiceB() {
  const app = express();
  app.use(express.json());

  // Root endpoint for simple checks
  app.get('/', (_req: any, res: any) => {
    res.send('Service B');
  });

  // /ping
  app.get('/ping', (_req: any, res: any) => {
    res.send('pong B');
  });

  // /send1 (GET & POST)
  app.get('/send1', (_req: any, res: any) => {
    res.json({ ok: true, from: 'B', action: 'send1:get' });
  });
  app.post('/send1', (req: any, res: any) => {
    res.json({ ok: true, from: 'B', action: 'send1:post', body: req.body });
  });

  // /send2 (GET & POST)
  app.get('/send2', (_req: any, res: any) => {
    res.json({ ok: true, from: 'B', action: 'send2:get' });
  });
  app.post('/send2', (req: any, res: any) => {
    res.json({ ok: true, from: 'B', action: 'send2:post', body: req.body });
  });

  // /get (config pathRewrite: '^/getc' -> '/get')
  app.get('/get', (_req: any, res: any) => {
    res.json({ ok: true, from: 'B', action: 'get' });
  });

  // /download
  app.get('/download', (_req: any, res: any) => {
    res.type('text/plain').send('download from B');
  });

  // /query
  app.get('/query', (req: any, res: any) => {
    res.json({ ok: true, from: 'B', query: req.query });
  });

  return app;
}

if (require.main === module) {
  const port = 4001;
  createServiceB().listen(port, () => {
    console.log(`[mock] Service B listening on :${port}`);
  });
}

module.exports = { createServiceB };