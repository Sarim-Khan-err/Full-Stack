const { Catch, HttpException, HttpStatus } = require('@nestjs/common');
const { trace } = require('./trace');

// 5. EXCEPTION FILTER - catches any error thrown by a guard, pipe, controller
// or service and sends one consistent JSON shape. The frontend shows
// `error`, so it holds the readable message. Unexpected errors become a
// plain 500 without leaking stack traces.
class HttpExceptionFilter {
  catch(exception, host) {
    const http = host.switchToHttp();
    const request = http.getRequest();
    const response = http.getResponse();

    const isHttp = exception instanceof HttpException;
    const statusCode = isHttp ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    if (isHttp) {
      const body = exception.getResponse();
      message = typeof body === 'string' ? body : [].concat(body.message ?? exception.message).join(', ');
    } else {
      console.error(exception);
    }

    trace('filter: HttpExceptionFilter', `${statusCode} ${message}`);
    response.status(statusCode).json({
      statusCode,
      error: message,
      path: request.originalUrl.split('?')[0],
      method: request.method,
      requestId: request.requestId,
      timestamp: new Date().toISOString()
    });
  }
}
Catch()(HttpExceptionFilter);

module.exports = { HttpExceptionFilter };
