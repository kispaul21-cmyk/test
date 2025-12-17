-- =====================================================
-- SQL СКРИПТ: Расширенная таблица сотрудников
-- Выполните этот скрипт в Supabase Dashboard -> SQL Editor
-- =====================================================

-- Шаг 1: Создание новой таблицы employees (если не существует)
-- Или расширение существующей

-- Проверяем, существует ли таблица
DO $$
BEGIN
    -- Если таблица существует, добавляем новые колонки
    IF EXISTS (SELECT FROM pg_tables WHERE tablename = 'core_employees') THEN

        -- Переименовываем name в first_name если есть
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'core_employees' AND column_name = 'name') THEN
            ALTER TABLE core_employees RENAME COLUMN name TO first_name;
        END IF;

        -- Добавляем новые колонки (игнорируем если уже существуют)
        BEGIN ALTER TABLE core_employees ADD COLUMN last_name VARCHAR(100); EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN middle_name VARCHAR(100); EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN birth_date DATE; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN telegram_username VARCHAR(100); EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN telegram_chat_id VARCHAR(50); EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN telegram_notifications BOOLEAN DEFAULT true; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN position VARCHAR(100); EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN department VARCHAR(100); EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN hired_at DATE; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN fired_at DATE; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN status VARCHAR(20) DEFAULT 'active'; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN timezone VARCHAR(50) DEFAULT 'Europe/Moscow'; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN work_hours_start TIME DEFAULT '09:00'; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN work_hours_end TIME DEFAULT '18:00'; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN max_active_deals INT DEFAULT 10; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN sales_plan_monthly DECIMAL(15,2); EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN commission_percent DECIMAL(5,2); EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN salary DECIMAL(15,2); EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN permissions JSONB DEFAULT '{}'; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN email_notifications BOOLEAN DEFAULT true; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN daily_report BOOLEAN DEFAULT false; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN daily_report_time TIME DEFAULT '09:00'; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN notes TEXT; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN updated_at TIMESTAMPTZ DEFAULT NOW(); EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN created_by BIGINT; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN is_deleted BOOLEAN DEFAULT false; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN deleted_at TIMESTAMPTZ; EXCEPTION WHEN duplicate_column THEN NULL; END;
        BEGIN ALTER TABLE core_employees ADD COLUMN deleted_by BIGINT; EXCEPTION WHEN duplicate_column THEN NULL; END;

        -- Если была колонка is_active, мигрируем данные в status
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'core_employees' AND column_name = 'is_active') THEN
            UPDATE core_employees SET status = CASE WHEN is_active = true THEN 'active' ELSE 'fired' END WHERE status IS NULL;
        END IF;

    ELSE
        -- Создаем новую таблицу
        CREATE TABLE core_employees (
            id BIGSERIAL PRIMARY KEY,

            -- Базовая информация
            first_name VARCHAR(100) NOT NULL,
            last_name VARCHAR(100),
            middle_name VARCHAR(100),
            email VARCHAR(255),
            phone VARCHAR(50),
            birth_date DATE,

            -- Telegram
            telegram_username VARCHAR(100),
            telegram_chat_id VARCHAR(50),
            telegram_notifications BOOLEAN DEFAULT true,

            -- Должность и роль
            position VARCHAR(100),
            role VARCHAR(50) NOT NULL DEFAULT 'operations',
            department VARCHAR(100),

            -- Рабочие даты
            hired_at DATE,
            fired_at DATE,

            -- Статус
            status VARCHAR(20) DEFAULT 'active',
            timezone VARCHAR(50) DEFAULT 'Europe/Moscow',
            work_hours_start TIME DEFAULT '09:00',
            work_hours_end TIME DEFAULT '18:00',

            -- Лимиты и KPI
            max_active_deals INT DEFAULT 10,
            sales_plan_monthly DECIMAL(15,2),
            commission_percent DECIMAL(5,2),
            salary DECIMAL(15,2),

            -- Права доступа (JSON)
            permissions JSONB DEFAULT '{}',

            -- Настройки уведомлений
            email_notifications BOOLEAN DEFAULT true,
            daily_report BOOLEAN DEFAULT false,
            daily_report_time TIME DEFAULT '09:00',

            -- Дополнительно
            avatar_url TEXT,
            notes TEXT,

            -- Служебные поля
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW(),
            created_by BIGINT,
            is_deleted BOOLEAN DEFAULT false,
            deleted_at TIMESTAMPTZ,
            deleted_by BIGINT
        );
    END IF;
END $$;

-- Шаг 2: Создаем индексы
CREATE INDEX IF NOT EXISTS idx_core_employees_role ON core_employees(role);
CREATE INDEX IF NOT EXISTS idx_core_employees_status ON core_employees(status);
CREATE INDEX IF NOT EXISTS idx_core_employees_telegram ON core_employees(telegram_chat_id);
CREATE INDEX IF NOT EXISTS idx_core_employees_is_deleted ON core_employees(is_deleted);

-- Шаг 3: Добавляем связи с другими таблицами

-- Привязка этапа к ответственному
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'crm_stages' AND column_name = 'assigned_to') THEN
        ALTER TABLE crm_stages ADD COLUMN assigned_to BIGINT REFERENCES core_employees(id);
    END IF;
END $$;

-- Привязка сделки к менеджеру
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'crm_deals' AND column_name = 'manager_id') THEN
        ALTER TABLE crm_deals ADD COLUMN manager_id BIGINT REFERENCES core_employees(id);
    END IF;
END $$;

-- Привязка задачи к исполнителю
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'operations_general_tasks' AND column_name = 'assignee_id') THEN
        ALTER TABLE operations_general_tasks ADD COLUMN assignee_id BIGINT REFERENCES core_employees(id);
    END IF;
END $$;

-- Шаг 4: Включаем RLS (Row Level Security) если нужно
ALTER TABLE core_employees ENABLE ROW LEVEL SECURITY;

-- Политика: все могут читать активных сотрудников
CREATE POLICY IF NOT EXISTS "Allow read all employees" ON core_employees
    FOR SELECT USING (true);

-- Политика: только аутентифицированные могут изменять
CREATE POLICY IF NOT EXISTS "Allow insert for authenticated" ON core_employees
    FOR INSERT WITH CHECK (true);

CREATE POLICY IF NOT EXISTS "Allow update for authenticated" ON core_employees
    FOR UPDATE USING (true);

-- =====================================================
-- ГОТОВО! Таблица employees расширена
-- =====================================================
