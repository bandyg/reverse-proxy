const request = require('supertest');
const nock = require('nock');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');

describe('Proxy Router', () => {
  let token: string;

  beforeAll(() => {
    token = jwt.sign({ user: 'test' }, JWT_SECRET);
  });

  describe('with standard server setup', () => {
    let app: import('express').Express;
    let server: import('http').Server;

    beforeEach(() => {
      jest.resetModules();
      app = require('../app');
      server = app.listen(0);
    });

    afterEach((done) => {
      nock.cleanAll();
      server.close(done);
    });

    it('should proxy to service B when WHICH_SERVICE is 1', async () => {
      process.env.WHICH_SERVICE = '1';
      const { services } = require('../config');
      const scope = nock(services.B.target).get('/').reply(200, 'Service B');
      const res = await request(server).get('/').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.text).toBe('Service B');
      scope.done();
    });

    it('should proxy to service C when WHICH_SERVICE is 2', async () => {
      process.env.WHICH_SERVICE = '2';
      const { services } = require('../config');
      const scope = nock(services.C.target).get('/').reply(200, 'Service C');
      const res = await request(server).get('/').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.text).toBe('Service C');
      scope.done();
    });

    it('should proxy to service A by default', async () => {
      process.env.WHICH_SERVICE = '0';
      const { services } = require('../config');
      const scope = nock(services.A.target).get('/').reply(200, 'Service A');
      const res = await request(server).get('/').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.text).toBe('Service A');
      scope.done();
    });

    it('should trigger the fallback after multiple timeouts', async () => {
      process.env.WHICH_SERVICE = '1';
      const { services } = require('../config');
      const scope = nock(services.B.target)
        .get('/')
        .times(11)
        .delay(6000)
        .reply(200, 'Service B');

      const requests = Array(10).fill(0).map(() =>
        request(server).get('/').set('Authorization', `Bearer ${token}`)
      );
      await Promise.all(requests).catch(err => {
        // ignore errors
      });

      const res = await request(server).get('/').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(503);
      expect(res.text).toBe('Service unavailable');
      scope.done();
    }, 20000);

    it('should trigger the proxy on-error handler', async () => {
      process.env.WHICH_SERVICE = '1';
      const { services } = require('../config');
      const logger = require('../middlewares/logger');
      const errorSpy = jest.spyOn(logger, 'error').mockImplementation(() => {});

      const error = new Error('ECONNRESET');
      const scope = nock(services.B.target).get('/').replyWithError(error);

      await request(server).get('/').set('Authorization', `Bearer ${token}`);

      expect(errorSpy).toHaveBeenCalledWith(expect.objectContaining({
        message: 'ECONNRESET'
      }));
      scope.done();
      errorSpy.mockRestore();
    });
  });

  describe('when the breaker itself fails', () => {
    it('should call the error handler', async () => {
      jest.resetModules();

      const error = new Error('Breaker failure');
      jest.doMock('../proxies/router', () => {
        const original = jest.requireActual('../proxies/router');
        const breaker = original.getBreaker();
        jest.spyOn(breaker, 'fire').mockRejectedValue(error);
        return original;
      });

      const localApp = require('../app');
      const localServer = localApp.listen(0);

      const res = await request(localServer).get('/').set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(500);
      expect(res.body.message).toBe('Breaker failure');

      await new Promise(resolve => localServer.close(resolve));
      nock.cleanAll();
      jest.resetModules();
    });
  });
});