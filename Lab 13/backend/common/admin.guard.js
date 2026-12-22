const { Inject, Injectable, SetMetadata, UnauthorizedException } = require('@nestjs/common');
const { Reflector } = require('@nestjs/core');
const { trace } = require('./trace');

const ADMIN_ONLY = 'adminOnly';
// Decorator used on routes that change the catalog.
const AdminOnly = () => SetMetadata(ADMIN_ONLY, true);

// 2. GUARD - runs after middleware, before interceptors and pipes.
// Shoppers can browse, keep carts, order and review freely, but creating,
// editing or deleting products needs the admin key in the x-admin-key header.
class AdminGuard {
  constructor(reflector) {
    this.reflector = reflector;
  }

  canActivate(executionContext) {
    const adminOnly = this.reflector.getAllAndOverride(ADMIN_ONLY, [
      executionContext.getHandler(),
      executionContext.getClass()
    ]);
    if (!adminOnly) {
      trace('guard: AdminGuard', 'public route, allowed');
      return true;
    }
    const key = executionContext.switchToHttp().getRequest().headers['x-admin-key'];
    if (key !== (process.env.ADMIN_KEY || 'fitcheck-admin')) {
      trace('guard: AdminGuard', 'missing or wrong admin key, rejected');
      throw new UnauthorizedException('Admin key required to change products');
    }
    trace('guard: AdminGuard', 'admin key accepted');
    return true;
  }
}
Injectable()(AdminGuard);
Inject(Reflector)(AdminGuard, undefined, 0);

module.exports = { AdminGuard, AdminOnly };
