-- =====================================================
-- МИГРАЦИЯ 002: Группы контрагентов
-- Префикс: crm_
-- =====================================================

BEGIN;

-- 1. Группы контрагентов (теги)
CREATE TABLE IF NOT EXISTS crm_company_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    color VARCHAR(7) DEFAULT '#6B7280',
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_company_groups_sort
ON crm_company_groups(sort_order);

-- 2. Связь компаний с группами (many-to-many)
CREATE TABLE IF NOT EXISTS crm_company_group_links (
    company_id BIGINT NOT NULL REFERENCES core_companies(id) ON DELETE CASCADE,
    group_id UUID NOT NULL REFERENCES crm_company_groups(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (company_id, group_id)
);

CREATE INDEX IF NOT EXISTS idx_crm_company_group_links_company
ON crm_company_group_links(company_id);

CREATE INDEX IF NOT EXISTS idx_crm_company_group_links_group
ON crm_company_group_links(group_id);

-- 3. Добавить поля в core_companies (клиент/поставщик)
ALTER TABLE core_companies ADD COLUMN IF NOT EXISTS is_customer BOOLEAN DEFAULT true;
ALTER TABLE core_companies ADD COLUMN IF NOT EXISTS is_supplier BOOLEAN DEFAULT false;

-- Индексы для фильтрации
CREATE INDEX IF NOT EXISTS idx_core_companies_customer
ON core_companies(is_customer) WHERE is_customer = true;

CREATE INDEX IF NOT EXISTS idx_core_companies_supplier
ON core_companies(is_supplier) WHERE is_supplier = true;

-- RLS политики
ALTER TABLE crm_company_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_company_group_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "crm_company_groups_all" ON crm_company_groups FOR ALL USING (true);
CREATE POLICY "crm_company_group_links_all" ON crm_company_group_links FOR ALL USING (true);

COMMIT;

-- =====================================================
-- Таблицы:
--   crm_company_groups      - Группы контрагентов (теги)
--   crm_company_group_links - Связь компаний с группами
--
-- Изменения в core_companies:
--   + is_customer BOOLEAN   - Флаг "Клиент"
--   + is_supplier BOOLEAN   - Флаг "Поставщик"
-- =====================================================
