const { Injectable } = require('@nestjs/common');
const { randomUUID } = require('node:crypto');
const { context, trace } = require('./trace');

// 1. MIDDLEWARE - runs first for every request.
// Gives each request an ID (X-Request-Id header) and logs method, path,
// final status and duration once the response is sent (also for errors).
class RequestLoggerMiddleware {
  use(request, response, next) {
    const requestId = randomUUID();
    const started = Date.now();
    request.requestId = requestId;
    response.setHeader('X-Request-Id', requestId);
    response.on('finish', () => {
      const path = request.originalUrl.split('?')[0];
      trace('middleware: response sent', `${request.method} ${path} ${response.statusCode} ${Date.now() - started}ms`);
    });
    context.run({ requestId }, () => {
      trace('middleware: request received', `${request.method} ${request.originalUrl.split('?')[0]}`);
      next();
    });
  }
}
Injectable()(RequestLoggerMiddleware);

module.exports = { RequestLoggerMiddleware };
