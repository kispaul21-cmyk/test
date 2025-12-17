-- =====================================================
-- МИГРАЦИЯ: Создание таблиц для каталога товаров и МойСклад
-- Дата: 2025-12-16
-- =====================================================

BEGIN;

-- =====================================================
-- CRM ТАБЛИЦЫ (префикс crm_)
-- =====================================================

-- 1. Категории товаров
CREATE TABLE IF NOT EXISTS crm_product_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    parent_id UUID REFERENCES crm_product_categories(id) ON DELETE SET NULL,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Каталог товаров
CREATE TABLE IF NOT EXISTS crm_products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    article VARCHAR(100),
    description TEXT,
    price DECIMAL(15,2) DEFAULT 0,
    unit VARCHAR(50) DEFAULT 'шт',
    category_id UUID REFERENCES crm_product_categories(id) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT true,
    moysklad_id VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_name ON crm_products(name);
CREATE INDEX IF NOT EXISTS idx_products_article ON crm_products(article);
CREATE INDEX IF NOT EXISTS idx_products_category ON crm_products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_moysklad ON crm_products(moysklad_id);

-- 3. Товары в сделках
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

CREATE INDEX IF NOT EXISTS idx_deal_products_deal ON crm_deal_products(deal_id);

-- =====================================================
-- МОЙСКЛАД ТАБЛИЦЫ (префикс moysklad_)
-- =====================================================

-- 4. Настройки интеграции МойСклад
CREATE TABLE IF NOT EXISTS moysklad_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    login VARCHAR(255),
    password_hash VARCHAR(255),
    is_active BOOLEAN DEFAULT false,
    sync_products BOOLEAN DEFAULT true,
    sync_counterparties BOOLEAN DEFAULT true,
    sync_orders BOOLEAN DEFAULT false,
    last_sync_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Лог синхронизации МойСклад
CREATE TABLE IF NOT EXISTS moysklad_sync_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sync_type VARCHAR(50) NOT NULL,
    status VARCHAR(20) NOT NULL,
    items_total INT DEFAULT 0,
    items_synced INT DEFAULT 0,
    items_failed INT DEFAULT 0,
    error_message TEXT,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_moysklad_sync_log_type
ON moysklad_sync_log(sync_type, started_at DESC);

-- 6. Товары из МойСклад (кэш)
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

CREATE INDEX IF NOT EXISTS idx_moysklad_products_id ON moysklad_products(moysklad_id);

-- 7. Контрагенты из МойСклад (кэш)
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

CREATE INDEX IF NOT EXISTS idx_moysklad_counterparties_id ON moysklad_counterparties(moysklad_id);
CREATE INDEX IF NOT EXISTS idx_moysklad_counterparties_inn ON moysklad_counterparties(inn);

-- 8. Заказы из МойСклад (кэш)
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

CREATE INDEX IF NOT EXISTS idx_moysklad_orders_id ON moysklad_orders(moysklad_id);

-- =====================================================
-- RLS ПОЛИТИКИ
-- =====================================================

ALTER TABLE crm_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_deal_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE moysklad_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE moysklad_sync_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE moysklad_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE moysklad_counterparties ENABLE ROW LEVEL SECURITY;
ALTER TABLE moysklad_orders ENABLE ROW LEVEL SECURITY;

-- CRM политики
CREATE POLICY "crm_products_all" ON crm_products FOR ALL USING (true);
CREATE POLICY "crm_product_categories_all" ON crm_product_categories FOR ALL USING (true);
CREATE POLICY "crm_deal_products_all" ON crm_deal_products FOR ALL USING (true);

-- МойСклад политики
CREATE POLICY "moysklad_settings_all" ON moysklad_settings FOR ALL USING (true);
CREATE POLICY "moysklad_sync_log_all" ON moysklad_sync_log FOR ALL USING (true);
CREATE POLICY "moysklad_products_all" ON moysklad_products FOR ALL USING (true);
CREATE POLICY "moysklad_counterparties_all" ON moysklad_counterparties FOR ALL USING (true);
CREATE POLICY "moysklad_orders_all" ON moysklad_orders FOR ALL USING (true);

COMMIT;

-- =====================================================
-- СОЗДАННЫЕ ТАБЛИЦЫ:
--
-- CRM:
--   crm_product_categories  - Категории товаров
--   crm_products            - Каталог товаров
--   crm_deal_products       - Товары в сделках
--
-- МОЙСКЛАД:
--   moysklad_settings       - Настройки интеграции
--   moysklad_sync_log       - Лог синхронизации
--   moysklad_products       - Товары (кэш)
--   moysklad_counterparties - Контрагенты (кэш)
--   moysklad_orders         - Заказы (кэш)
--
-- ИТОГО: 8 таблиц
-- =====================================================
