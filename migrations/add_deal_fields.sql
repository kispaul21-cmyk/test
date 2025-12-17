-- Добавление новых полей в таблицу crm_deals
-- Поля для контактной информации и суммы сделки

-- Сумма сделки
ALTER TABLE crm_deals
ADD COLUMN IF NOT EXISTS value NUMERIC(15, 2);

-- Контактная информация
ALTER TABLE crm_deals
ADD COLUMN IF NOT EXISTS contact_name TEXT;

ALTER TABLE crm_deals
ADD COLUMN IF NOT EXISTS contact_email TEXT;

ALTER TABLE crm_deals
ADD COLUMN IF NOT EXISTS contact_phone TEXT;

-- Комментарий сотрудника
ALTER TABLE crm_deals
ADD COLUMN IF NOT EXISTS comment TEXT;

-- Добавляем индексы для улучшения производительности поиска
CREATE INDEX IF NOT EXISTS idx_crm_deals_contact_name ON crm_deals(contact_name);
CREATE INDEX IF NOT EXISTS idx_crm_deals_contact_email ON crm_deals(contact_email);
CREATE INDEX IF NOT EXISTS idx_crm_deals_value ON crm_deals(value);

COMMENT ON COLUMN crm_deals.value IS 'Сумма сделки в рублях';
COMMENT ON COLUMN crm_deals.contact_name IS 'Имя контактного лица';
COMMENT ON COLUMN crm_deals.contact_email IS 'Email контактного лица';
COMMENT ON COLUMN crm_deals.contact_phone IS 'Телефон контактного лица';
COMMENT ON COLUMN crm_deals.comment IS 'Комментарий сотрудника по сделке';
