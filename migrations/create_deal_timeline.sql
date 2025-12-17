-- Пересоздание таблицы с employee_id вместо user_id
DROP TABLE IF EXISTS crm_deal_timeline;

CREATE TABLE crm_deal_timeline (
  id SERIAL PRIMARY KEY,
  deal_id INTEGER NOT NULL REFERENCES crm_deals(id) ON DELETE CASCADE,
  event_type VARCHAR(50) NOT NULL,
  message TEXT NOT NULL,
  employee_id INTEGER REFERENCES core_employees(id),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Индексы для быстрого поиска
CREATE INDEX idx_timeline_deal_id ON crm_deal_timeline(deal_id);
CREATE INDEX idx_timeline_employee_id ON crm_deal_timeline(employee_id);
CREATE INDEX idx_timeline_created_at ON crm_deal_timeline(created_at DESC);
CREATE INDEX idx_timeline_event_type ON crm_deal_timeline(event_type);

-- Политики RLS (Row Level Security)
ALTER TABLE crm_deal_timeline ENABLE ROW LEVEL SECURITY;

-- Политика: все авторизованные пользователи могут читать
CREATE POLICY "Allow read for authenticated" ON crm_deal_timeline
  FOR SELECT TO authenticated USING (true);

-- Политика: все авторизованные пользователи могут вставлять
CREATE POLICY "Allow insert for authenticated" ON crm_deal_timeline
  FOR INSERT TO authenticated WITH CHECK (true);
