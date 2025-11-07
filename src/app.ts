const express = require('express');
const proxyRouter = require('./proxies/router');
const logger = require('./middlewares/logger');
const { authMiddleware } = require('./middlewares/auth');
const { errorHandler } = require('./middlewares/errorHandler');
const { Request, Response } = require('express');

const app = express();

app.use(logger);
// app.use(authMiddleware);

app.get('/health', (req: any, res: any) => {
  res.status(200).send('OK');
});

app.get('/ping', (req: any, res: any) => {
  res.send('pong');
});

app.use('/', proxyRouter);
app.use(errorHandler);

module.exports = app;