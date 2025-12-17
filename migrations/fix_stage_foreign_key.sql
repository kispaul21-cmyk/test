-- =====================================================
-- МИГРАЦИЯ: Исправление foreign key для stage
-- Дата: 2025-12-15
-- Проблема: crm_deals.stage ссылается на старую таблицу "stages"
-- =====================================================

BEGIN;

-- 1. Удаляем старый foreign key constraint (если есть)
-- Название может быть разным, пробуем несколько вариантов
ALTER TABLE crm_deals DROP CONSTRAINT IF EXISTS deals_stage_fkey;
ALTER TABLE crm_deals DROP CONSTRAINT IF EXISTS crm_deals_stage_fkey;
ALTER TABLE crm_deals DROP CONSTRAINT IF EXISTS fk_deals_stage;
ALTER TABLE crm_deals DROP CONSTRAINT IF EXISTS fk_crm_deals_stage;

-- 2. Создаём новый foreign key на crm_stages
ALTER TABLE crm_deals
ADD CONSTRAINT crm_deals_stage_fkey
FOREIGN KEY (stage) REFERENCES crm_stages(id)
ON DELETE SET NULL;

-- 3. То же для substage (если есть constraint)
ALTER TABLE crm_deals DROP CONSTRAINT IF EXISTS deals_substage_fkey;
ALTER TABLE crm_deals DROP CONSTRAINT IF EXISTS crm_deals_substage_fkey;
ALTER TABLE crm_deals DROP CONSTRAINT IF EXISTS fk_deals_substage;
ALTER TABLE crm_deals DROP CONSTRAINT IF EXISTS fk_crm_deals_substage;

ALTER TABLE crm_deals
ADD CONSTRAINT crm_deals_substage_fkey
FOREIGN KEY (substage) REFERENCES crm_stages(id)
ON DELETE SET NULL;

COMMIT;

-- =====================================================
-- После выполнения проверьте:
-- SELECT conname, conrelid::regclass, confrelid::regclass
-- FROM pg_constraint
-- WHERE conrelid = 'crm_deals'::regclass AND contype = 'f';
-- =====================================================
