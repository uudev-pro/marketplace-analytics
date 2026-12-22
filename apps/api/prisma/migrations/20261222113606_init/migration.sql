-- CreateEnum
CREATE TYPE "SaleSource" AS ENUM ('manual', 'import');

-- CreateEnum
CREATE TYPE "ExpenseType" AS ENUM ('commission', 'logistics', 'ads');

-- CreateEnum
CREATE TYPE "SyncStatus" AS ENUM ('running', 'success', 'failed');

-- CreateTable
CREATE TABLE "products" (
    "id" SERIAL NOT NULL,
    "sku" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketplaces" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "marketplaces_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_listings" (
    "id" SERIAL NOT NULL,
    "product_id" INTEGER NOT NULL,
    "marketplace_id" INTEGER NOT NULL,
    "external_id" TEXT NOT NULL,

    CONSTRAINT "product_listings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "receipts" (
    "id" SERIAL NOT NULL,
    "product_id" INTEGER NOT NULL,
    "received_on" DATE NOT NULL,
    "qty" INTEGER NOT NULL,
    "unit_cost" BIGINT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "receipts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales" (
    "id" SERIAL NOT NULL,
    "product_id" INTEGER NOT NULL,
    "marketplace_id" INTEGER NOT NULL,
    "sold_on" DATE NOT NULL,
    "qty" INTEGER NOT NULL,
    "unit_price" BIGINT NOT NULL,
    "source" "SaleSource" NOT NULL,
    "external_id" TEXT,
    "uncovered_qty" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sales_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sale_expenses" (
    "id" SERIAL NOT NULL,
    "sale_id" INTEGER NOT NULL,
    "type" "ExpenseType" NOT NULL,
    "amount" BIGINT NOT NULL,

    CONSTRAINT "sale_expenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sale_allocations" (
    "id" SERIAL NOT NULL,
    "sale_id" INTEGER NOT NULL,
    "receipt_id" INTEGER NOT NULL,
    "qty" INTEGER NOT NULL,
    "unit_cost" BIGINT NOT NULL,

    CONSTRAINT "sale_allocations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "returns" (
    "id" SERIAL NOT NULL,
    "sale_id" INTEGER NOT NULL,
    "returned_on" DATE NOT NULL,
    "qty" INTEGER NOT NULL,
    "restock" BOOLEAN NOT NULL,
    "external_id" TEXT,

    CONSTRAINT "returns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "raw_events" (
    "id" SERIAL NOT NULL,
    "marketplace_id" INTEGER NOT NULL,
    "external_id" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "payload_hash" TEXT NOT NULL,
    "received_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "raw_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sync_runs" (
    "id" SERIAL NOT NULL,
    "marketplace_id" INTEGER NOT NULL,
    "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ(3),
    "status" "SyncStatus" NOT NULL DEFAULT 'running',
    "received" INTEGER NOT NULL DEFAULT 0,
    "created" INTEGER NOT NULL DEFAULT 0,
    "updated" INTEGER NOT NULL DEFAULT 0,
    "skipped" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,

    CONSTRAINT "sync_runs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "products_sku_key" ON "products"("sku");

-- CreateIndex
CREATE UNIQUE INDEX "marketplaces_code_key" ON "marketplaces"("code");

-- CreateIndex
CREATE INDEX "product_listings_product_id_idx" ON "product_listings"("product_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_listings_marketplace_id_external_id_key" ON "product_listings"("marketplace_id", "external_id");

-- CreateIndex
CREATE INDEX "receipts_product_id_received_on_idx" ON "receipts"("product_id", "received_on");

-- CreateIndex
CREATE INDEX "sales_sold_on_idx" ON "sales"("sold_on");

-- CreateIndex
CREATE INDEX "sales_product_id_sold_on_idx" ON "sales"("product_id", "sold_on");

-- CreateIndex
CREATE UNIQUE INDEX "sales_marketplace_id_external_id_key" ON "sales"("marketplace_id", "external_id");

-- CreateIndex
CREATE UNIQUE INDEX "sale_expenses_sale_id_type_key" ON "sale_expenses"("sale_id", "type");

-- CreateIndex
CREATE INDEX "sale_allocations_sale_id_idx" ON "sale_allocations"("sale_id");

-- CreateIndex
CREATE INDEX "sale_allocations_receipt_id_idx" ON "sale_allocations"("receipt_id");

-- CreateIndex
CREATE INDEX "returns_sale_id_idx" ON "returns"("sale_id");

-- CreateIndex
CREATE UNIQUE INDEX "raw_events_marketplace_id_external_id_payload_hash_key" ON "raw_events"("marketplace_id", "external_id", "payload_hash");

-- CreateIndex
CREATE INDEX "sync_runs_marketplace_id_started_at_idx" ON "sync_runs"("marketplace_id", "started_at");

-- AddForeignKey
ALTER TABLE "product_listings" ADD CONSTRAINT "product_listings_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_listings" ADD CONSTRAINT "product_listings_marketplace_id_fkey" FOREIGN KEY ("marketplace_id") REFERENCES "marketplaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receipts" ADD CONSTRAINT "receipts_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_marketplace_id_fkey" FOREIGN KEY ("marketplace_id") REFERENCES "marketplaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sale_expenses" ADD CONSTRAINT "sale_expenses_sale_id_fkey" FOREIGN KEY ("sale_id") REFERENCES "sales"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sale_allocations" ADD CONSTRAINT "sale_allocations_sale_id_fkey" FOREIGN KEY ("sale_id") REFERENCES "sales"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sale_allocations" ADD CONSTRAINT "sale_allocations_receipt_id_fkey" FOREIGN KEY ("receipt_id") REFERENCES "receipts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "returns" ADD CONSTRAINT "returns_sale_id_fkey" FOREIGN KEY ("sale_id") REFERENCES "sales"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "raw_events" ADD CONSTRAINT "raw_events_marketplace_id_fkey" FOREIGN KEY ("marketplace_id") REFERENCES "marketplaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sync_runs" ADD CONSTRAINT "sync_runs_marketplace_id_fkey" FOREIGN KEY ("marketplace_id") REFERENCES "marketplaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
