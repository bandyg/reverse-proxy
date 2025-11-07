const dotenv = require('dotenv');

dotenv.config();

const whichService = process.env.WHICH_SERVICE || '1';

const services = {
  A: {
    target: 'http://localhost:4000',
    paths: [],
    pathRewrite: {},
  },
  B: {
    target: 'http://localhost:4001',
    paths: ['/ping', '/send1', '/send2', '/getc', '/download', '/query'],
    pathRewrite: {
      '^/send1': '/send1',
      '^/send2': '/send2',
      '^/getc': '/get',
    },
  },
  C: {
    target: 'http://localhost:4002',
    paths: ['/ping', '/send1', '/send2', '/new', '/c'],
    pathRewrite: {
      '^/send1': '/send1',
      '^/send2': '/send2',
    },
  },
  D: {
    target: 'http://localhost:4003',
    paths: ['/ping', '/send', '/get', '/download', '/query', '/new', '/d'],
    pathRewrite: {
      '^/send': '/send',
      '^/get': '/get',
      '^/download': '/download',
      '^/query': '/query',
      '^/new': '/new',
    },
  },
};

module.exports = { whichService, services };