const { authMiddleware } = require('../middlewares/auth');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

describe('Auth Middleware', () => {
  it('should return 401 if no token is provided', () => {
    const req: any = { headers: {} };
    const res: any = {
      status: jest.fn(() => res),
      send: jest.fn(),
    };
    const next = jest.fn();

    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.send).toHaveBeenCalledWith('Access Denied: No Token Provided!');
  });

  it('should return 400 if token is invalid', () => {
    const req: any = { headers: { authorization: 'Bearer invalidtoken' } };
    const res: any = {
      status: jest.fn(() => res),
      send: jest.fn(),
    };
    const next = jest.fn();

    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.send).toHaveBeenCalledWith('Invalid Token');
  });

  it('should call next if token is valid', () => {
    const token = jwt.sign({ id: 'test' }, JWT_SECRET);
    const req: any = { headers: { authorization: `Bearer ${token}` } };
    const res: any = {
      status: jest.fn(() => res),
      send: jest.fn(),
    };
    const next = jest.fn();

    authMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
  });
});