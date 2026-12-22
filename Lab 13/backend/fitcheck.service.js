const { BadRequestException, Inject, Injectable, NotFoundException } = require('@nestjs/common');
const { getDataSourceToken, getRepositoryToken } = require('@nestjs/typeorm');
const { randomUUID } = require('node:crypto');
const { In } = require('typeorm');
const { Product, Review, Cart, Order } = require('./database/entities');
const { trace } = require('./common/trace');

// Business logic. All data now lives in PostgreSQL and is reached through TypeORM
// repositories injected by Nest (one repository per table).
class FitcheckService {
  constructor(dataSource, products, reviews, carts, orders) {
    this.dataSource = dataSource;
    this.repos = { products, reviews, carts, orders };
  }

  // Product ids are numbers in the table; everything else is a string id.
  key(resource, id) {
    return resource === 'products' ? Number(id) : id;
  }

  async list(resource) {
    trace('service', `list ${resource} (SELECT)`);
    const order = resource === 'orders' ? { date: 'DESC' } : resource === 'products' ? { id: 'ASC' } : undefined;
    return this.repos[resource].find({ order });
  }

  async read(resource, id) {
    trace('service', `read ${resource} ${id} (findOneBy)`);
    const record = await this.repos[resource].findOneBy({ id: this.key(resource, id) });
    if (record) return record;
    if (resource === 'carts') return { id, items: {} }; // a cart that was never saved is empty
    throw new NotFoundException('Record not found');
  }

  async create(resource, body) {
    trace('service', `create ${resource} (INSERT)`);
    if (resource === 'products') return this.repos.products.save(body);
    if (resource === 'reviews') return this.repos.reviews.save({ id: randomUUID(), ...body });
    if (resource === 'orders') return this.placeOrder(body);
    throw new BadRequestException('Unsupported resource');
  }

  async update(resource, id, body) {
    trace('service', `update ${resource} ${id} (UPDATE)`);
    if (resource === 'carts') {
      await this.assertProductsExist(this.repos.products, body.items);
      return this.repos.carts.save({ id, items: body.items }); // upsert by primary key
    }
    const repo = this.repos[resource];
    const record = await repo.findOneBy({ id: this.key(resource, id) });
    if (!record) throw new NotFoundException('Record not found');
    return repo.save({ ...record, ...body });
  }

  async remove(resource, id) {
    trace('service', `remove ${resource} ${id} (DELETE)`);
    const result = await this.repos[resource].delete({ id: this.key(resource, id) });
    if (!result.affected && resource !== 'carts') throw new NotFoundException('Record not found');
  }

  async assertProductsExist(productRepo, items) {
    const ids = Object.keys(items).map(Number);
    if (!ids.length) return [];
    const found = await productRepo.findBy({ id: In(ids) });
    if (found.length !== ids.length) throw new BadRequestException('Invalid product or quantity');
    return found;
  }

  // Prices come from the products table, never from the client. Saving the order and
  // clearing the cart happen in one database transaction: both succeed or neither does.
  placeOrder({ email, items, cartId }) {
    return this.dataSource.transaction(async manager => {
      const products = await this.assertProductsExist(manager.getRepository(Product), items);
      let subtotalInCents = 0;
      for (const product of products) {
        subtotalInCents += Math.round(product.p * 100) * items[product.id];
      }
      const subtotal = subtotalInCents / 100;
      const shipping = subtotal >= 8000 ? 0 : 250;
      const order = await manager.getRepository(Order).save({ email, items, subtotal, shipping, total: subtotal + shipping });
      if (typeof cartId === 'string') await manager.getRepository(Cart).delete({ id: cartId });
      return order;
    });
  }
}
Injectable()(FitcheckService);
Inject(getDataSourceToken())(FitcheckService, undefined, 0);
Inject(getRepositoryToken(Product))(FitcheckService, undefined, 1);
Inject(getRepositoryToken(Review))(FitcheckService, undefined, 2);
Inject(getRepositoryToken(Cart))(FitcheckService, undefined, 3);
Inject(getRepositoryToken(Order))(FitcheckService, undefined, 4);

module.exports = { FitcheckService };
