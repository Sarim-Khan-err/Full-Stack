// Migration: adds the "d" column (description, colours, sizes, size guide) to products.
// Products that are already in the table get their details here, so no data is lost.
// Three names lose their colour, because those products now come in several colours.
const { products } = require('../../seed.json');

const RENAMED = [
  ['Heavyweight Ecru Tee', 'Heavyweight Tee'],
  ['Chocolate Rib Baby Tee', 'Rib Baby Tee'],
  ['Washed Olive Cap', 'Washed Cap']
];

class AddProductDetails1764800000000 {
  name = 'AddProductDetails1764800000000';

  async up(queryRunner) {
    await queryRunner.query('ALTER TABLE "products" ADD COLUMN "d" jsonb');
    for (const [before, after] of RENAMED) {
      await queryRunner.query('UPDATE "products" SET "n" = $1 WHERE "n" = $2', [after, before]);
    }
    for (const { n, d } of products) {
      await queryRunner.query('UPDATE "products" SET "d" = $1 WHERE "n" = $2', [JSON.stringify(d), n]);
    }
  }

  async down(queryRunner) {
    for (const [before, after] of RENAMED) {
      await queryRunner.query('UPDATE "products" SET "n" = $1 WHERE "n" = $2', [before, after]);
    }
    await queryRunner.query('ALTER TABLE "products" DROP COLUMN "d"');
  }
}

module.exports = { AddProductDetails1764800000000 };
