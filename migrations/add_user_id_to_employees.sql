-- Добавляем поле user_id в таблицу core_employees для связи с Supabase Auth
-- Выполните этот SQL в Supabase SQL Editor

-- 1. Добавляем колонку user_id
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'core_employees' AND column_name = 'user_id'
    ) THEN
        ALTER TABLE core_employees ADD COLUMN user_id UUID REFERENCES auth.users(id);
    END IF;
END $$;

-- 2. Создаём индекс для быстрого поиска
CREATE INDEX IF NOT EXISTS idx_core_employees_user_id ON core_employees(user_id);

-- 3. Добавляем уникальность (один пользователь = один сотрудник)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'core_employees_user_id_unique'
    ) THEN
        ALTER TABLE core_employees ADD CONSTRAINT core_employees_user_id_unique UNIQUE (user_id);
    END IF;
END $$;

-- 4. Добавляем email если его нет
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'core_employees' AND column_name = 'email'
    ) THEN
        ALTER TABLE core_employees ADD COLUMN email TEXT;
    END IF;
END $$;

-- 5. RLS политики (опционально, для безопасности)
-- ALTER TABLE core_employees ENABLE ROW LEVEL SECURITY;

-- Политика: пользователь видит только свою запись
-- CREATE POLICY "Users can view own employee record" ON core_employees
--   FOR SELECT USING (auth.uid() = user_id);

-- Политика: админ видит всех
-- CREATE POLICY "Admins can view all employees" ON core_employees
--   FOR ALL USING (
--     EXISTS (
--       SELECT 1 FROM core_employees WHERE user_id = auth.uid() AND role = 'admin'
--     )
--   );
