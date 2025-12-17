-- =====================================================
-- МИГРАЦИЯ 005: Кэш таблицы 1С:Предприятие
-- Префикс: onec_
-- OData entities: Catalog_*, Document_*, InformationRegister_*
-- =====================================================

BEGIN;

-- 1. Номенклатура из 1С (Catalog_Номенклатура)
CREATE TABLE IF NOT EXISTS onec_products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ref_key VARCHAR(100) UNIQUE NOT NULL,
    code VARCHAR(50),
    name VARCHAR(255) NOT NULL,
    full_name TEXT,
    description TEXT,
    article VARCHAR(100),
    is_group BOOLEAN DEFAULT false,
    is_folder BOOLEAN DEFAULT false,
    parent_key VARCHAR(100),
    parent_name VARCHAR(255),
    unit_key VARCHAR(100),
    unit_name VARCHAR(50),
    unit_code VARCHAR(10),
    base_unit_key VARCHAR(100),
    vat_rate VARCHAR(50),
    weight_gross DECIMAL(15,4),
    weight_net DECIMAL(15,4),
    deletion_mark BOOLEAN DEFAULT false,
    raw_data JSONB,
    synced_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_onec_products_ref
ON onec_products(ref_key);

CREATE INDEX IF NOT EXISTS idx_onec_products_code
ON onec_products(code);

CREATE INDEX IF NOT EXISTS idx_onec_products_article
ON onec_products(article);

CREATE INDEX IF NOT EXISTS idx_onec_products_name
ON onec_products(name);

CREATE INDEX IF NOT EXISTS idx_onec_products_parent
ON onec_products(parent_key);

CREATE INDEX IF NOT EXISTS idx_onec_products_group
ON onec_products(is_group) WHERE is_group = true;

-- 2. Контрагенты из 1С (Catalog_Контрагенты)
CREATE TABLE IF NOT EXISTS onec_counterparties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ref_key VARCHAR(100) UNIQUE NOT NULL,
    code VARCHAR(50),
    name VARCHAR(255) NOT NULL,
    full_name TEXT,
    description TEXT,
    inn VARCHAR(12),
    kpp VARCHAR(9),
    ogrn VARCHAR(15),
    okpo VARCHAR(10),
    legal_form VARCHAR(100),
    legal_address TEXT,
    actual_address TEXT,
    phone VARCHAR(100),
    email VARCHAR(255),
    is_group BOOLEAN DEFAULT false,
    is_folder BOOLEAN DEFAULT false,
    parent_key VARCHAR(100),
    deletion_mark BOOLEAN DEFAULT false,
    company_id BIGINT REFERENCES core_companies(id) ON DELETE SET NULL,
    raw_data JSONB,
    synced_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_onec_counterparties_ref
ON onec_counterparties(ref_key);

CREATE INDEX IF NOT EXISTS idx_onec_counterparties_code
ON onec_counterparties(code);

CREATE INDEX IF NOT EXISTS idx_onec_counterparties_inn
ON onec_counterparties(inn);

CREATE INDEX IF NOT EXISTS idx_onec_counterparties_name
ON onec_counterparties(name);

CREATE INDEX IF NOT EXISTS idx_onec_counterparties_company
ON onec_counterparties(company_id);

-- 3. Заказы покупателей из 1С (Document_ЗаказПокупателя)
CREATE TABLE IF NOT EXISTS onec_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ref_key VARCHAR(100) UNIQUE NOT NULL,
    number VARCHAR(50),
    date TIMESTAMPTZ,
    posted BOOLEAN DEFAULT false,
    deletion_mark BOOLEAN DEFAULT false,
    counterparty_key VARCHAR(100),
    counterparty_name VARCHAR(255),
    organization_key VARCHAR(100),
    organization_name VARCHAR(255),
    contract_key VARCHAR(100),
    contract_name VARCHAR(255),
    currency_key VARCHAR(100),
    currency_code VARCHAR(10) DEFAULT 'RUB',
    sum_total DECIMAL(15,2) DEFAULT 0,
    sum_vat DECIMAL(15,2) DEFAULT 0,
    comment TEXT,
    status VARCHAR(100),
    payment_status VARCHAR(100),
    shipment_status VARCHAR(100),
    deal_id BIGINT REFERENCES crm_deals(id) ON DELETE SET NULL,
    raw_data JSONB,
    synced_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_onec_orders_ref
ON onec_orders(ref_key);

CREATE INDEX IF NOT EXISTS idx_onec_orders_number
ON onec_orders(number);

CREATE INDEX IF NOT EXISTS idx_onec_orders_date
ON onec_orders(date DESC);

CREATE INDEX IF NOT EXISTS idx_onec_orders_counterparty
ON onec_orders(counterparty_key);

CREATE INDEX IF NOT EXISTS idx_onec_orders_deal
ON onec_orders(deal_id);

-- 4. Цены номенклатуры из 1С (InformationRegister_ЦеныНоменклатуры)
CREATE TABLE IF NOT EXISTS onec_prices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_key VARCHAR(100) NOT NULL,
    price_type_key VARCHAR(100) NOT NULL,
    price_type_name VARCHAR(255),
    price DECIMAL(15,2) DEFAULT 0,
    currency_key VARCHAR(100),
    currency_code VARCHAR(10) DEFAULT 'RUB',
    unit_key VARCHAR(100),
    unit_name VARCHAR(50),
    period TIMESTAMPTZ,
    raw_data JSONB,
    synced_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(product_key, price_type_key)
);

CREATE INDEX IF NOT EXISTS idx_onec_prices_product
ON onec_prices(product_key);

CREATE INDEX IF NOT EXISTS idx_onec_prices_type
ON onec_prices(price_type_key);

CREATE INDEX IF NOT EXISTS idx_onec_prices_product_type
ON onec_prices(product_key, price_type_key);

-- 5. Типы цен из 1С (Catalog_ТипыЦенНоменклатуры)
CREATE TABLE IF NOT EXISTS onec_price_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ref_key VARCHAR(100) UNIQUE NOT NULL,
    code VARCHAR(50),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    currency_key VARCHAR(100),
    currency_code VARCHAR(10) DEFAULT 'RUB',
    is_default BOOLEAN DEFAULT false,
    deletion_mark BOOLEAN DEFAULT false,
    raw_data JSONB,
    synced_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_onec_price_types_ref
ON onec_price_types(ref_key);

-- 6. Единицы измерения из 1С (Catalog_ЕдиницыИзмерения)
CREATE TABLE IF NOT EXISTS onec_units (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ref_key VARCHAR(100) UNIQUE NOT NULL,
    code VARCHAR(50),
    name VARCHAR(100) NOT NULL,
    full_name VARCHAR(255),
    international_abbr VARCHAR(20),
    deletion_mark BOOLEAN DEFAULT false,
    raw_data JSONB,
    synced_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_onec_units_ref
ON onec_units(ref_key);

CREATE INDEX IF NOT EXISTS idx_onec_units_code
ON onec_units(code);

-- 7. Организации из 1С (Catalog_Организации)
CREATE TABLE IF NOT EXISTS onec_organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ref_key VARCHAR(100) UNIQUE NOT NULL,
    code VARCHAR(50),
    name VARCHAR(255) NOT NULL,
    full_name TEXT,
    inn VARCHAR(12),
    kpp VARCHAR(9),
    ogrn VARCHAR(15),
    legal_address TEXT,
    actual_address TEXT,
    phone VARCHAR(100),
    email VARCHAR(255),
    deletion_mark BOOLEAN DEFAULT false,
    raw_data JSONB,
    synced_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_onec_organizations_ref
ON onec_organizations(ref_key);

CREATE INDEX IF NOT EXISTS idx_onec_organizations_inn
ON onec_organizations(inn);

-- RLS политики
ALTER TABLE onec_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE onec_counterparties ENABLE ROW LEVEL SECURITY;
ALTER TABLE onec_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE onec_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE onec_price_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE onec_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE onec_organizations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "onec_products_all" ON onec_products FOR ALL USING (true);
CREATE POLICY "onec_counterparties_all" ON onec_counterparties FOR ALL USING (true);
CREATE POLICY "onec_orders_all" ON onec_orders FOR ALL USING (true);
CREATE POLICY "onec_prices_all" ON onec_prices FOR ALL USING (true);
CREATE POLICY "onec_price_types_all" ON onec_price_types FOR ALL USING (true);
CREATE POLICY "onec_units_all" ON onec_units FOR ALL USING (true);
CREATE POLICY "onec_organizations_all" ON onec_organizations FOR ALL USING (true);

COMMIT;

-- =====================================================
-- Таблицы:
--   onec_products        - Номенклатура (кэш)
--   onec_counterparties  - Контрагенты (кэш)
--   onec_orders          - Заказы покупателей (кэш)
--   onec_prices          - Цены номенклатуры (кэш)
--   onec_price_types     - Типы цен (кэш)
--   onec_units           - Единицы измерения (кэш)
--   onec_organizations   - Организации (кэш)
--
-- OData entities:
--   Catalog_Номенклатура         -> onec_products
--   Catalog_Контрагенты          -> onec_counterparties
--   Document_ЗаказПокупателя     -> onec_orders
--   InformationRegister_ЦеныНоменклатуры -> onec_prices
--   Catalog_ТипыЦенНоменклатуры  -> onec_price_types
--   Catalog_ЕдиницыИзмерения     -> onec_units
--   Catalog_Организации          -> onec_organizations
-- =====================================================
