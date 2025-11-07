const config = require('../config');

describe('Config', () => {
  const OLD_ENV = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...OLD_ENV };
  });

  afterAll(() => {
    process.env = OLD_ENV;
  });

  it('should load service1 config', () => {
    process.env.WHICH_SERVICE = 'B';
    const config = require('../config');
    expect(config.whichService).toBe('B');
  });

  it('should load service2 config', () => {
    process.env.WHICH_SERVICE = 'C';
    const config = require('../config');
    expect(config.whichService).toBe('C');
  });

  it('should default to service1 if WHICH_SERVICE is not set', () => {
    delete process.env.WHICH_SERVICE;
    const config = require('../config');
    expect(config.whichService).toBe('1');
  });

  it('should default to service1 if WHICH_SERVICE is an empty string', () => {
    process.env.WHICH_SERVICE = '';
    const config = require('../config');
    expect(config.whichService).toBe('1');
  });
});