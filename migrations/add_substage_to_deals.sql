-- =====================================================
-- SQL СКРИПТ: Добавление поля substage в crm_deals
-- Выполните этот скрипт в Supabase Dashboard -> SQL Editor
-- =====================================================

-- Добавляем колонку substage для хранения текущего под-этапа сделки
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'crm_deals' AND column_name = 'substage') THEN
        ALTER TABLE crm_deals ADD COLUMN substage BIGINT REFERENCES crm_stages(id);
    END IF;
END $$;

-- Создаем индекс для быстрого поиска по substage
CREATE INDEX IF NOT EXISTS idx_crm_deals_substage ON crm_deals(substage);

-- Создаем составной индекс для фильтрации по stage + substage
CREATE INDEX IF NOT EXISTS idx_crm_deals_stage_substage ON crm_deals(stage, substage);

-- =====================================================
-- ГОТОВО! Поле substage добавлено в таблицу crm_deals
-- =====================================================
