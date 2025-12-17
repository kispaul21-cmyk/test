-- Миграция: Создание глобальных меток
-- Дата: 2025-12-15

-- 1. Создать таблицу глобальных меток
CREATE TABLE IF NOT EXISTS crm_tags (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  color VARCHAR(7) NOT NULL DEFAULT '#3B82F6',
  position INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 2. Перенести существующие метки из crm_deal_tags (если есть)
INSERT INTO crm_tags (name, color)
SELECT DISTINCT name, COALESCE(color, '#3B82F6')
FROM crm_deal_tags
WHERE name IS NOT NULL
ON CONFLICT DO NOTHING;

-- 3. Добавить tag_id в crm_deal_tags
ALTER TABLE crm_deal_tags ADD COLUMN IF NOT EXISTS tag_id BIGINT;

-- 4. Заполнить tag_id по имени (для существующих записей)
UPDATE crm_deal_tags dt
SET tag_id = t.id
FROM crm_tags t
WHERE dt.name = t.name AND dt.tag_id IS NULL;

-- 5. Удалить записи без tag_id (если остались)
DELETE FROM crm_deal_tags WHERE tag_id IS NULL;

-- 6. Добавить внешний ключ
ALTER TABLE crm_deal_tags
DROP CONSTRAINT IF EXISTS fk_crm_deal_tags_tag;

ALTER TABLE crm_deal_tags
ADD CONSTRAINT fk_crm_deal_tags_tag
FOREIGN KEY (tag_id) REFERENCES crm_tags(id) ON DELETE CASCADE;

-- 7. Удалить старые колонки name и color из crm_deal_tags
ALTER TABLE crm_deal_tags DROP COLUMN IF EXISTS name;
ALTER TABLE crm_deal_tags DROP COLUMN IF EXISTS color;

-- 8. Создать уникальный индекс (одна метка на сделку один раз)
CREATE UNIQUE INDEX IF NOT EXISTS idx_crm_deal_tags_unique
ON crm_deal_tags(deal_id, tag_id);

-- 9. Индекс для быстрого поиска
CREATE INDEX IF NOT EXISTS idx_crm_tags_position ON crm_tags(position);
