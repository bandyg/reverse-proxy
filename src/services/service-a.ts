const express = require('express');

function createServiceA() {
  const app = express();
  app.use(express.json());

  // Root for simple health/content check
  app.get('/', (_req: any, res: any) => {
    res.send('Service A');
  });

  // Optional ping endpoint (not listed in config, useful for tests)
  app.get('/ping', (_req: any, res: any) => {
    res.send('pong A');
  });

  return app;
}

if (require.main === module) {
  const port = 4000;
  createServiceA().listen(port, () => {
    console.log(`[mock] Service A listening on :${port}`);
  });
}

module.exports = { createServiceA };