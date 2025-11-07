const morgan = require('morgan');

const stream = {
  write: (message: any) => console.log(message),
};

const logger = morgan(':method :url :status :res[content-length] - :response-time ms', { stream });

module.exports = logger;