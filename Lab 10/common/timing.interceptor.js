const { Injectable } = require('@nestjs/common');
const { tap } = require('rxjs');
const { trace } = require('./trace');

// 3. INTERCEPTOR - wraps the pipes + controller + service.
// Code before next.handle() runs on the way in; the tap() runs on the way out.
// It adds an X-Response-Time header but leaves the JSON body unchanged,
// so the existing Fitcheck frontend keeps working.
class TimingInterceptor {
  intercept(executionContext, next) {
    const started = Date.now();
    const http = executionContext.switchToHttp();
    const handler = `${executionContext.getClass().name}.${executionContext.getHandler().name}`;
    trace('interceptor: before', handler);
    return next.handle().pipe(
      tap({
        next: () => {
          http.getResponse().setHeader('X-Response-Time', `${Date.now() - started}ms`);
          trace('interceptor: after', `${handler} finished in ${Date.now() - started}ms`);
        },
        error: error => trace('interceptor: error', `${handler} threw ${error.status ?? 500}`)
      })
    );
  }
}
Injectable()(TimingInterceptor);

module.exports = { TimingInterceptor };
