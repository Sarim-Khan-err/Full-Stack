// Database tables, described with TypeORM EntitySchema (works in plain JavaScript, no decorators).
const { EntitySchema } = require('typeorm');

// numeric columns come back from PostgreSQL as strings; convert them to numbers.
const money = { to: value => value, from: value => (value === null ? null : Number(value)) };

const Product = new EntitySchema({
  name: 'Product',
  tableName: 'products',
  columns: {
    id: { type: 'int', primary: true, generated: 'increment' },
    n: { type: 'varchar', length: 120 },            // name
    cat: { type: 'varchar', length: 60 },           // category
    p: { type: 'numeric', precision: 10, scale: 2, transformer: money }, // price
    k: { type: 'varchar', length: 200, nullable: true }, // search keywords
    d: { type: 'jsonb', nullable: true }            // details: description, colours, sizes, size guide
  }
});

const Review = new EntitySchema({
  name: 'Review',
  tableName: 'reviews',
  columns: {
    id: { type: 'varchar', length: 64, primary: true }, // UUID or seed id like "seed-1"
    n: { type: 'varchar', length: 80 },                 // reviewer name
    t: { type: 'text' },                                // text
    s: { type: 'int' }                                  // stars 1-5
  }
});

const Cart = new EntitySchema({
  name: 'Cart',
  tableName: 'carts',
  columns: {
    id: { type: 'varchar', length: 64, primary: true }, // cart id chosen by the browser
    items: { type: 'jsonb', default: () => "'{}'" }     // { "productId|size|colour": quantity }
  }
});

const Order = new EntitySchema({
  name: 'Order',
  tableName: 'orders',
  columns: {
    id: { type: 'uuid', primary: true, generated: 'uuid' },
    email: { type: 'varchar', length: 254 },
    items: { type: 'jsonb' },
    subtotal: { type: 'numeric', precision: 12, scale: 2, transformer: money },
    shipping: { type: 'numeric', precision: 12, scale: 2, transformer: money },
    total: { type: 'numeric', precision: 12, scale: 2, transformer: money },
    date: { type: 'timestamptz', createDate: true }
  }
});

const entities = [Product, Review, Cart, Order];

module.exports = { Product, Review, Cart, Order, entities };
