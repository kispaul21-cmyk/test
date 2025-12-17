-- Таблица приглашений сотрудников
-- Выполните этот SQL в Supabase SQL Editor

-- 1. Создаём таблицу core_invitations
CREATE TABLE IF NOT EXISTS core_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token TEXT UNIQUE NOT NULL,
  employee_id BIGINT REFERENCES core_employees(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Индекс для быстрого поиска по токену
CREATE INDEX IF NOT EXISTS idx_core_invitations_token ON core_invitations(token);

-- 3. Индекс для поиска по employee_id
CREATE INDEX IF NOT EXISTS idx_core_invitations_employee ON core_invitations(employee_id);

-- 4. RLS политики (Row Level Security)
ALTER TABLE core_invitations ENABLE ROW LEVEL SECURITY;

-- Политика: любой может читать приглашение по токену (для проверки)
CREATE POLICY "Anyone can verify invitation by token" ON core_invitations
  FOR SELECT USING (true);

-- Политика: только авторизованные могут создавать приглашения
CREATE POLICY "Authenticated users can create invitations" ON core_invitations
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Политика: только авторизованные могут обновлять (отмечать использованным)
CREATE POLICY "Authenticated users can update invitations" ON core_invitations
  FOR UPDATE USING (auth.role() = 'authenticated');

-- 5. Добавляем статус 'pending' в core_employees если его нет
-- (используем DO блок для безопасного добавления)
DO $$
BEGIN
  -- Проверяем, есть ли колонка invite_status
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'core_employees' AND column_name = 'invite_status'
  ) THEN
    ALTER TABLE core_employees ADD COLUMN invite_status TEXT DEFAULT 'pending';
  END IF;
END $$;

-- Комментарии для понимания структуры
COMMENT ON TABLE core_invitations IS 'Приглашения сотрудников в систему';
COMMENT ON COLUMN core_invitations.token IS 'Уникальный токен для invite-ссылки';
COMMENT ON COLUMN core_invitations.expires_at IS 'Срок действия приглашения (обычно 48 часов)';
COMMENT ON COLUMN core_invitations.used_at IS 'Когда приглашение было использовано';
