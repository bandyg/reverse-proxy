const { createServiceA } = require('./service-a');
const { createServiceB } = require('./service-b');
const { createServiceC } = require('./service-c');

function startAll() {
  const a = createServiceA();
  const b = createServiceB();
  const c = createServiceC();

  const servers: Array<{ name: string; port: number; server: any }> = [];

  servers.push({ name: 'A', port: 4000, server: a.listen(4000) });
  servers.push({ name: 'B', port: 4001, server: b.listen(4001) });
  servers.push({ name: 'C', port: 4002, server: c.listen(4002) });

  servers.forEach(({ name, port }) => {
    console.log(`[mock] Service ${name} listening on :${port}`);
  });

  // Graceful shutdown on SIGINT/SIGTERM
  const shutdown = () => {
    servers.forEach(({ name, server }) => {
      server.close(() => console.log(`[mock] Service ${name} closed`));
    });
    setTimeout(() => process.exit(0), 200);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

if (require.main === module) {
  startAll();
}

module.exports = { startAll };