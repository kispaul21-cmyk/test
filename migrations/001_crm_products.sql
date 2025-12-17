-- =====================================================
-- МИГРАЦИЯ 001: CRM таблицы товаров
-- Префикс: crm_
-- Поддержка существующих таблиц (ALTER вместо CREATE)
-- =====================================================

BEGIN;

-- 1. Категории товаров (создаём если нет)
CREATE TABLE IF NOT EXISTS crm_product_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    parent_id UUID REFERENCES crm_product_categories(id) ON DELETE SET NULL,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_product_categories_parent
ON crm_product_categories(parent_id);

-- 2. Каталог товаров (создаём если нет)
CREATE TABLE IF NOT EXISTS crm_products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    article VARCHAR(100),
    description TEXT,
    price DECIMAL(15,2) DEFAULT 0,
    unit VARCHAR(50) DEFAULT 'шт',
    category_id UUID REFERENCES crm_product_categories(id) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Добавляем недостающие столбцы к существующей таблице
ALTER TABLE crm_products ADD COLUMN IF NOT EXISTS external_id VARCHAR(100);
ALTER TABLE crm_products ADD COLUMN IF NOT EXISTS external_source VARCHAR(50);
ALTER TABLE crm_products ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES crm_product_categories(id) ON DELETE SET NULL;
ALTER TABLE crm_products ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
ALTER TABLE crm_products ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Миграция данных: moysklad_id → external_id (если есть старый столбец)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'crm_products' AND column_name = 'moysklad_id') THEN
        UPDATE crm_products SET external_id = moysklad_id, external_source = 'moysklad' WHERE moysklad_id IS NOT NULL AND external_id IS NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_crm_products_name ON crm_products(name);
CREATE INDEX IF NOT EXISTS idx_crm_products_article ON crm_products(article);
CREATE INDEX IF NOT EXISTS idx_crm_products_category ON crm_products(category_id);
CREATE INDEX IF NOT EXISTS idx_crm_products_external ON crm_products(external_id, external_source);

-- 3. Товары в сделках (создаём если нет)
CREATE TABLE IF NOT EXISTS crm_deal_products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id BIGINT NOT NULL REFERENCES crm_deals(id) ON DELETE CASCADE,
    product_id UUID REFERENCES crm_products(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    quantity DECIMAL(15,3) DEFAULT 1,
    price DECIMAL(15,2) DEFAULT 0,
    discount DECIMAL(5,2) DEFAULT 0,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_deal_products_deal ON crm_deal_products(deal_id);
CREATE INDEX IF NOT EXISTS idx_crm_deal_products_product ON crm_deal_products(product_id);

-- RLS политики (IF NOT EXISTS не поддерживается, используем DO блок)
ALTER TABLE crm_product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_deal_products ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'crm_product_categories' AND policyname = 'crm_product_categories_all') THEN
        CREATE POLICY "crm_product_categories_all" ON crm_product_categories FOR ALL USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'crm_products' AND policyname = 'crm_products_all') THEN
        CREATE POLICY "crm_products_all" ON crm_products FOR ALL USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'crm_deal_products' AND policyname = 'crm_deal_products_all') THEN
        CREATE POLICY "crm_deal_products_all" ON crm_deal_products FOR ALL USING (true);
    END IF;
END $$;

COMMIT;

-- =====================================================
-- Таблицы:
--   crm_product_categories  - Категории товаров
--   crm_products            - Каталог товаров
--   crm_deal_products       - Товары в сделках
-- =====================================================
