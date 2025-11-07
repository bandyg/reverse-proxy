const { errorHandler } = require('../middlewares/errorHandler');

describe('Error Handler Middleware', () => {
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it('should send a 500 error response', () => {
    const err = new Error('Test error');
    const req = {};
    const res: any = {
      status: jest.fn(() => res),
      send: jest.fn(),
    };
    const next = jest.fn();

    errorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.send).toHaveBeenCalledWith('Something broke!');
  });
});