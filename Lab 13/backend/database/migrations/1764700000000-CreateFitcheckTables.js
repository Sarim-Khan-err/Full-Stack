// Migration: creates the four Fitcheck tables. `npm run db:migrate` runs it once;
// TypeORM records it in the "migrations" table so it is never applied twice.
class CreateFitcheckTables1764700000000 {
  name = 'CreateFitcheckTables1764700000000';

  async up(queryRunner) {
    await queryRunner.query(`
      CREATE TABLE "products" (
        "id" SERIAL PRIMARY KEY,
        "n" varchar(120) NOT NULL,
        "cat" varchar(60) NOT NULL,
        "p" numeric(10,2) NOT NULL CHECK ("p" >= 0),
        "k" varchar(200)
      )`);
    await queryRunner.query(`
      CREATE TABLE "reviews" (
        "id" varchar(64) PRIMARY KEY,
        "n" varchar(80) NOT NULL,
        "t" text NOT NULL,
        "s" int NOT NULL CHECK ("s" BETWEEN 1 AND 5)
      )`);
    await queryRunner.query(`
      CREATE TABLE "carts" (
        "id" varchar(64) PRIMARY KEY,
        "items" jsonb NOT NULL DEFAULT '{}'
      )`);
    await queryRunner.query(`
      CREATE TABLE "orders" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "email" varchar(254) NOT NULL,
        "items" jsonb NOT NULL,
        "subtotal" numeric(12,2) NOT NULL,
        "shipping" numeric(12,2) NOT NULL,
        "total" numeric(12,2) NOT NULL,
        "date" timestamptz NOT NULL DEFAULT now()
      )`);
  }

  async down(queryRunner) {
    await queryRunner.query('DROP TABLE "orders"');
    await queryRunner.query('DROP TABLE "carts"');
    await queryRunner.query('DROP TABLE "reviews"');
    await queryRunner.query('DROP TABLE "products"');
  }
}

module.exports = { CreateFitcheckTables1764700000000 };
