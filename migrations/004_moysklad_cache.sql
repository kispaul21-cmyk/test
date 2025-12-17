-- =====================================================
-- МИГРАЦИЯ 004: Кэш таблицы МойСклад
-- Префикс: moysklad_
-- Поддержка существующих таблиц
-- =====================================================

BEGIN;

-- 1. Товары из МойСклад (создаём если нет)
CREATE TABLE IF NOT EXISTS moysklad_products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    moysklad_id VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    article VARCHAR(100),
    description TEXT,
    price DECIMAL(15,2) DEFAULT 0,
    stock DECIMAL(15,3) DEFAULT 0,
    unit VARCHAR(50),
    raw_data JSONB,
    synced_at TIMESTAMPTZ DEFAULT NOW()
);

-- Добавляем новые столбцы
ALTER TABLE moysklad_products ADD COLUMN IF NOT EXISTS external_id VARCHAR(100);
ALTER TABLE moysklad_products ADD COLUMN IF NOT EXISTS code VARCHAR(100);
ALTER TABLE moysklad_products ADD COLUMN IF NOT EXISTS buy_price DECIMAL(15,2) DEFAULT 0;
ALTER TABLE moysklad_products ADD COLUMN IF NOT EXISTS reserve DECIMAL(15,3) DEFAULT 0;
ALTER TABLE moysklad_products ADD COLUMN IF NOT EXISTS uom_id VARCHAR(100);
ALTER TABLE moysklad_products ADD COLUMN IF NOT EXISTS group_id VARCHAR(100);
ALTER TABLE moysklad_products ADD COLUMN IF NOT EXISTS group_name VARCHAR(255);
ALTER TABLE moysklad_products ADD COLUMN IF NOT EXISTS is_archived BOOLEAN DEFAULT false;

-- Миграция: moysklad_id → external_id
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'moysklad_products' AND column_name = 'moysklad_id') THEN
        UPDATE moysklad_products SET external_id = moysklad_id WHERE moysklad_id IS NOT NULL AND external_id IS NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_moysklad_products_external ON moysklad_products(external_id);
CREATE INDEX IF NOT EXISTS idx_moysklad_products_moysklad ON moysklad_products(moysklad_id);
CREATE INDEX IF NOT EXISTS idx_moysklad_products_article ON moysklad_products(article);
CREATE INDEX IF NOT EXISTS idx_moysklad_products_name ON moysklad_products(name);
CREATE INDEX IF NOT EXISTS idx_moysklad_products_group ON moysklad_products(group_id);

-- 2. Контрагенты из МойСклад (создаём если нет)
CREATE TABLE IF NOT EXISTS moysklad_counterparties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    moysklad_id VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    inn VARCHAR(12),
    kpp VARCHAR(9),
    phone VARCHAR(50),
    email VARCHAR(255),
    company_id BIGINT REFERENCES core_companies(id) ON DELETE SET NULL,
    raw_data JSONB,
    synced_at TIMESTAMPTZ DEFAULT NOW()
);

-- Добавляем новые столбцы
ALTER TABLE moysklad_counterparties ADD COLUMN IF NOT EXISTS external_id VARCHAR(100);
ALTER TABLE moysklad_counterparties ADD COLUMN IF NOT EXISTS full_name TEXT;
ALTER TABLE moysklad_counterparties ADD COLUMN IF NOT EXISTS ogrn VARCHAR(15);
ALTER TABLE moysklad_counterparties ADD COLUMN IF NOT EXISTS legal_address TEXT;
ALTER TABLE moysklad_counterparties ADD COLUMN IF NOT EXISTS actual_address TEXT;
ALTER TABLE moysklad_counterparties ADD COLUMN IF NOT EXISTS company_type VARCHAR(50);
ALTER TABLE moysklad_counterparties ADD COLUMN IF NOT EXISTS is_archived BOOLEAN DEFAULT false;

-- Миграция: moysklad_id → external_id
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'moysklad_counterparties' AND column_name = 'moysklad_id') THEN
        UPDATE moysklad_counterparties SET external_id = moysklad_id WHERE moysklad_id IS NOT NULL AND external_id IS NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_moysklad_counterparties_external ON moysklad_counterparties(external_id);
CREATE INDEX IF NOT EXISTS idx_moysklad_counterparties_moysklad ON moysklad_counterparties(moysklad_id);
CREATE INDEX IF NOT EXISTS idx_moysklad_counterparties_inn ON moysklad_counterparties(inn);
CREATE INDEX IF NOT EXISTS idx_moysklad_counterparties_name ON moysklad_counterparties(name);
CREATE INDEX IF NOT EXISTS idx_moysklad_counterparties_company ON moysklad_counterparties(company_id);

-- 3. Заказы покупателей из МойСклад (создаём если нет)
CREATE TABLE IF NOT EXISTS moysklad_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    moysklad_id VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255),
    order_number VARCHAR(100),
    counterparty_id VARCHAR(100),
    sum DECIMAL(15,2) DEFAULT 0,
    status VARCHAR(100),
    deal_id BIGINT REFERENCES crm_deals(id) ON DELETE SET NULL,
    raw_data JSONB,
    synced_at TIMESTAMPTZ DEFAULT NOW()
);

-- Добавляем новые столбцы
ALTER TABLE moysklad_orders ADD COLUMN IF NOT EXISTS external_id VARCHAR(100);
ALTER TABLE moysklad_orders ADD COLUMN IF NOT EXISTS moment TIMESTAMPTZ;
ALTER TABLE moysklad_orders ADD COLUMN IF NOT EXISTS counterparty_name VARCHAR(255);
ALTER TABLE moysklad_orders ADD COLUMN IF NOT EXISTS organization_id VARCHAR(100);
ALTER TABLE moysklad_orders ADD COLUMN IF NOT EXISTS vat_sum DECIMAL(15,2) DEFAULT 0;
ALTER TABLE moysklad_orders ADD COLUMN IF NOT EXISTS paid_sum DECIMAL(15,2) DEFAULT 0;
ALTER TABLE moysklad_orders ADD COLUMN IF NOT EXISTS shipped_sum DECIMAL(15,2) DEFAULT 0;
ALTER TABLE moysklad_orders ADD COLUMN IF NOT EXISTS status_name VARCHAR(100);
ALTER TABLE moysklad_orders ADD COLUMN IF NOT EXISTS state_id VARCHAR(100);
ALTER TABLE moysklad_orders ADD COLUMN IF NOT EXISTS is_applicable BOOLEAN DEFAULT true;

-- Миграция: moysklad_id → external_id
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'moysklad_orders' AND column_name = 'moysklad_id') THEN
        UPDATE moysklad_orders SET external_id = moysklad_id WHERE moysklad_id IS NOT NULL AND external_id IS NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_moysklad_orders_external ON moysklad_orders(external_id);
CREATE INDEX IF NOT EXISTS idx_moysklad_orders_moysklad ON moysklad_orders(moysklad_id);
CREATE INDEX IF NOT EXISTS idx_moysklad_orders_number ON moysklad_orders(order_number);
CREATE INDEX IF NOT EXISTS idx_moysklad_orders_counterparty ON moysklad_orders(counterparty_id);
CREATE INDEX IF NOT EXISTS idx_moysklad_orders_deal ON moysklad_orders(deal_id);
CREATE INDEX IF NOT EXISTS idx_moysklad_orders_moment ON moysklad_orders(moment DESC);

-- 4. Группы товаров из МойСклад (новая таблица)
CREATE TABLE IF NOT EXISTS moysklad_product_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    path_name TEXT,
    parent_id VARCHAR(100),
    is_archived BOOLEAN DEFAULT false,
    synced_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_moysklad_product_groups_external ON moysklad_product_groups(external_id);
CREATE INDEX IF NOT EXISTS idx_moysklad_product_groups_parent ON moysklad_product_groups(parent_id);

-- RLS политики
ALTER TABLE moysklad_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE moysklad_counterparties ENABLE ROW LEVEL SECURITY;
ALTER TABLE moysklad_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE moysklad_product_groups ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'moysklad_products' AND policyname = 'moysklad_products_all') THEN
        CREATE POLICY "moysklad_products_all" ON moysklad_products FOR ALL USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'moysklad_counterparties' AND policyname = 'moysklad_counterparties_all') THEN
        CREATE POLICY "moysklad_counterparties_all" ON moysklad_counterparties FOR ALL USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'moysklad_orders' AND policyname = 'moysklad_orders_all') THEN
        CREATE POLICY "moysklad_orders_all" ON moysklad_orders FOR ALL USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'moysklad_product_groups' AND policyname = 'moysklad_product_groups_all') THEN
        CREATE POLICY "moysklad_product_groups_all" ON moysklad_product_groups FOR ALL USING (true);
    END IF;
END $$;

COMMIT;

-- =====================================================
-- Таблицы:
--   moysklad_products        - Товары (кэш)
--   moysklad_counterparties  - Контрагенты (кэш)
--   moysklad_orders          - Заказы покупателей (кэш)
--   moysklad_product_groups  - Группы товаров (кэш)
-- =====================================================
