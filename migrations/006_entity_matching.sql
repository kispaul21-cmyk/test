-- =====================================================
-- МИГРАЦИЯ 006: Таблицы сопоставления сущностей
-- Matching между разными источниками интеграций
-- =====================================================

BEGIN;

-- 1. Сопоставление товаров из разных источников
CREATE TABLE IF NOT EXISTS com_product_matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    crm_product_id UUID REFERENCES crm_products(id) ON DELETE CASCADE,

    -- Источник 1 (например, МойСклад)
    source_1 VARCHAR(50) NOT NULL,           -- 'moysklad', 'onec'
    external_id_1 VARCHAR(100) NOT NULL,     -- ID в системе 1

    -- Источник 2 (например, 1С)
    source_2 VARCHAR(50),                    -- NULL если связь только с CRM
    external_id_2 VARCHAR(100),              -- ID в системе 2

    -- Метаданные
    match_type VARCHAR(20) DEFAULT 'auto',   -- 'auto', 'manual'
    match_field VARCHAR(50),                 -- 'article', 'name', 'manual'
    confidence DECIMAL(3,2) DEFAULT 1.0,     -- 0.00 - 1.00 (для fuzzy matching)

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    -- Уникальность: один внешний ID на один источник
    UNIQUE(source_1, external_id_1),
    UNIQUE(source_2, external_id_2)
);

-- Индексы для быстрого поиска
CREATE INDEX IF NOT EXISTS idx_product_matches_crm ON com_product_matches(crm_product_id);
CREATE INDEX IF NOT EXISTS idx_product_matches_source1 ON com_product_matches(source_1, external_id_1);
CREATE INDEX IF NOT EXISTS idx_product_matches_source2 ON com_product_matches(source_2, external_id_2);

-- 2. Сопоставление контрагентов из разных источников
CREATE TABLE IF NOT EXISTS com_counterparty_matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id BIGINT REFERENCES core_companies(id) ON DELETE CASCADE,

    -- Источник 1
    source_1 VARCHAR(50) NOT NULL,
    external_id_1 VARCHAR(100) NOT NULL,

    -- Источник 2
    source_2 VARCHAR(50),
    external_id_2 VARCHAR(100),

    -- Метаданные
    match_type VARCHAR(20) DEFAULT 'auto',
    match_field VARCHAR(50),                 -- 'inn', 'name', 'manual'
    confidence DECIMAL(3,2) DEFAULT 1.0,

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE(source_1, external_id_1),
    UNIQUE(source_2, external_id_2)
);

CREATE INDEX IF NOT EXISTS idx_counterparty_matches_company ON com_counterparty_matches(company_id);
CREATE INDEX IF NOT EXISTS idx_counterparty_matches_source1 ON com_counterparty_matches(source_1, external_id_1);
CREATE INDEX IF NOT EXISTS idx_counterparty_matches_source2 ON com_counterparty_matches(source_2, external_id_2);

-- 3. Сопоставление заказов
CREATE TABLE IF NOT EXISTS com_order_matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id BIGINT REFERENCES crm_deals(id) ON DELETE CASCADE,

    source_1 VARCHAR(50) NOT NULL,
    external_id_1 VARCHAR(100) NOT NULL,

    source_2 VARCHAR(50),
    external_id_2 VARCHAR(100),

    match_type VARCHAR(20) DEFAULT 'auto',
    match_field VARCHAR(50),                 -- 'order_number', 'manual'

    created_at TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE(source_1, external_id_1),
    UNIQUE(source_2, external_id_2)
);

CREATE INDEX IF NOT EXISTS idx_order_matches_deal ON com_order_matches(deal_id);

-- RLS политики
ALTER TABLE com_product_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE com_counterparty_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE com_order_matches ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'com_product_matches' AND policyname = 'com_product_matches_all') THEN
        CREATE POLICY "com_product_matches_all" ON com_product_matches FOR ALL USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'com_counterparty_matches' AND policyname = 'com_counterparty_matches_all') THEN
        CREATE POLICY "com_counterparty_matches_all" ON com_counterparty_matches FOR ALL USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'com_order_matches' AND policyname = 'com_order_matches_all') THEN
        CREATE POLICY "com_order_matches_all" ON com_order_matches FOR ALL USING (true);
    END IF;
END $$;

COMMIT;

-- =====================================================
-- Таблицы:
--   com_product_matches      - Сопоставление товаров
--   com_counterparty_matches - Сопоставление контрагентов
--   com_order_matches        - Сопоставление заказов
--
-- Пример использования:
--   Товар "Кабель USB" есть в МойСклад (id: abc123) и в 1С (ref: xyz789)
--   INSERT INTO com_product_matches (crm_product_id, source_1, external_id_1, source_2, external_id_2, match_field)
--   VALUES ('uuid...', 'moysklad', 'abc123', 'onec', 'xyz789', 'article');
--
--   При синхронизации: если товар найден в com_product_matches,
--   обновляем существующий crm_product, а не создаём дубликат
-- =====================================================
