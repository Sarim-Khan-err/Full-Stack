const { BadRequestException, Injectable } = require('@nestjs/common');
const { trace } = require('./trace');

// 4. PIPES - run after the guard and interceptor, just before the controller.
// They validate and clean route params and bodies, so the controller and
// service only ever receive correct data.

const hasText = value => typeof value === 'string' && value.trim().length > 0;

function onlyFields(body, allowed) {
  const extra = Object.keys(body).filter(key => !allowed.includes(key));
  if (extra.length) throw new BadRequestException(`Unknown field(s): ${extra.join(', ')}`);
}

// Global pipe: every @Body() must be a JSON object.
class JsonBodyPipe {
  transform(value, metadata) {
    if (metadata.type !== 'body') return value;
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      trace('pipe: JsonBodyPipe', 'rejected');
      throw new BadRequestException('JSON object required');
    }
    trace('pipe: JsonBodyPipe', 'body is a JSON object');
    return value;
  }
}

// Product IDs are positive whole numbers: "abc", "1.5", "0" and "-2" fail.
class ProductIdPipe {
  transform(value) {
    if (!/^[1-9]\d*$/.test(value)) {
      trace('pipe: ProductIdPipe', `rejected "${value}"`);
      throw new BadRequestException('Product id must be a positive whole number');
    }
    trace('pipe: ProductIdPipe', `id ${value}`);
    return value;
  }
}

// Cart, order and review IDs are UUIDs or short slugs (letters, digits, dashes).
class RecordIdPipe {
  transform(value) {
    if (!/^[A-Za-z0-9-]{1,64}$/.test(value)) {
      trace('pipe: RecordIdPipe', 'rejected');
      throw new BadRequestException('Invalid id');
    }
    trace('pipe: RecordIdPipe', `id ${value}`);
    return value;
  }
}

class ProductBodyPipe {
  transform(body) {
    onlyFields(body, ['n', 'cat', 'p']);
    if (!hasText(body.n) || !hasText(body.cat) || !Number.isFinite(body.p) || body.p < 0) {
      throw new BadRequestException('Product requires n, cat and nonnegative numeric p');
    }
    trace('pipe: ProductBodyPipe', 'valid product');
    return { n: body.n.trim(), cat: body.cat.trim(), p: body.p };
  }
}

class ReviewBodyPipe {
  transform(body) {
    onlyFields(body, ['n', 't', 's']);
    if (!hasText(body.n) || !hasText(body.t) || !Number.isInteger(body.s) || body.s < 1 || body.s > 5) {
      throw new BadRequestException('Review requires n, t and s from 1 to 5');
    }
    trace('pipe: ReviewBodyPipe', 'valid review');
    return { n: body.n.trim(), t: body.t.trim(), s: body.s };
  }
}

// A cart line is "productId|size|colour", for example "1|M|Olive".
// Products without options use just "productId".
const ITEM_KEY = /^[1-9]\d*(\|[^|]{1,20}\|[^|]{1,40})?$/;

function checkItems(items) {
  if (!items || typeof items !== 'object' || Array.isArray(items)) {
    throw new BadRequestException('items must map products to quantities');
  }
  for (const [id, quantity] of Object.entries(items)) {
    if (!ITEM_KEY.test(id) || !Number.isSafeInteger(quantity) || quantity < 1) {
      throw new BadRequestException('Invalid product or quantity');
    }
  }
}

class CartBodyPipe {
  transform(body) {
    onlyFields(body, ['items']);
    checkItems(body.items);
    trace('pipe: CartBodyPipe', 'valid cart');
    return { items: body.items };
  }
}

// The client may send a total, but it is ignored: the service prices orders itself.
class OrderBodyPipe {
  transform(body) {
    onlyFields(body, ['email', 'items', 'cartId', 'total']);
    checkItems(body.items);
    if (!Object.keys(body.items).length) throw new BadRequestException('Order needs at least one item');
    if (!hasText(body.email) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
      throw new BadRequestException('A valid email is required');
    }
    if (body.cartId !== undefined && typeof body.cartId !== 'string') {
      throw new BadRequestException('cartId must be a string');
    }
    trace('pipe: OrderBodyPipe', 'valid order');
    return { email: body.email.trim().toLowerCase(), items: body.items, cartId: body.cartId };
  }
}

for (const pipe of [JsonBodyPipe, ProductIdPipe, RecordIdPipe, ProductBodyPipe, ReviewBodyPipe, CartBodyPipe, OrderBodyPipe]) {
  Injectable()(pipe);
}

module.exports = {
  JsonBodyPipe, ProductIdPipe, RecordIdPipe, ProductBodyPipe, ReviewBodyPipe, CartBodyPipe, OrderBodyPipe
};
