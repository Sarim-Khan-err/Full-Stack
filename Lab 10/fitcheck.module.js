require('reflect-metadata');
const { Module } = require('@nestjs/common');
const { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE, NestFactory } = require('@nestjs/core');
const { TypeOrmModule } = require('@nestjs/typeorm');
const { join } = require('node:path');
const { connectionOptions } = require('./database/data-source');
const { entities } = require('./database/entities');
const { ProductsController, CartsController, OrdersController, ReviewsController } = require('./fitcheck.controller');
const { FitcheckService } = require('./fitcheck.service');
const { RequestLoggerMiddleware } = require('./common/request-logger.middleware');
const { AdminGuard } = require('./common/admin.guard');
const { TimingInterceptor } = require('./common/timing.interceptor');
const { JsonBodyPipe } = require('./common/pipes');
const { HttpExceptionFilter } = require('./common/http-exception.filter');

const storefront = join(__dirname, '..', 'Lab 7 Part 2');

// Request pipeline (from Lab 9) + PostgreSQL through TypeORM (Lab 10):
// middleware -> guard -> interceptor -> pipes -> controller -> service -> repository -> database
class FitcheckModule {
  configure(consumer) {
    consumer.apply(RequestLoggerMiddleware).forRoutes('*');
  }

  static register(databaseOverrides = {}) {
    return {
      module: FitcheckModule,
      imports: [
        TypeOrmModule.forRoot(connectionOptions(databaseOverrides)), // opens the connection
        TypeOrmModule.forFeature(entities) // makes a repository per table injectable
      ],
      controllers: [ProductsController, CartsController, OrdersController, ReviewsController],
      providers: [
        FitcheckService,
        { provide: APP_GUARD, useClass: AdminGuard },
        { provide: APP_INTERCEPTOR, useClass: TimingInterceptor },
        { provide: APP_PIPE, useClass: JsonBodyPipe },
        { provide: APP_FILTER, useClass: HttpExceptionFilter }
      ]
    };
  }
}
Module({})(FitcheckModule);

async function createApp(databaseOverrides) {
  const app = await NestFactory.create(FitcheckModule.register(databaseOverrides), { logger: ['error', 'warn'] });
  app.useStaticAssets(join(storefront, 'vendor'), { prefix: '/vendor' });
  app.useStaticAssets(join(storefront, 'assets'), { prefix: '/assets' });
  const express = app.getHttpAdapter().getInstance();
  express.get(['/', '/FITCHECK.html'], (_request, response) => {
    response.sendFile(join(storefront, 'FITCHECK.html'));
  });
  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3005);
  createApp()
    .then(app => app.listen(port, '127.0.0.1'))
    .then(() => console.log(`Fitcheck (PostgreSQL): http://localhost:${port}`))
    .catch(error => {
      console.error(error.message);
      console.error('Is PostgreSQL running? Try: npm run db:check');
      process.exitCode = 1;
    });
}

module.exports = { FitcheckModule, createApp };
