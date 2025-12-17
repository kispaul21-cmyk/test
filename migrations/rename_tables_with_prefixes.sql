-- ============================================
-- МИГРАЦИЯ: Переименование таблиц с префиксами
-- Дата: 2025-12-15
-- ============================================
-- ПОРЯДОК ВЫПОЛНЕНИЯ:
-- 1. Сделать бэкап базы данных
-- 2. Выполнить этот скрипт в Supabase SQL Editor
-- 3. Обновить код приложения
-- 4. Проверить работу приложения
-- ============================================

BEGIN;

-- ============================================
-- БЛОК 1: CORE таблицы (6 таблиц)
-- ============================================

ALTER TABLE IF EXISTS employees RENAME TO core_employees;
ALTER TABLE IF EXISTS users RENAME TO core_users;
ALTER TABLE IF EXISTS user_roles RENAME TO core_user_roles;
ALTER TABLE IF EXISTS role_permissions RENAME TO core_role_permissions;
ALTER TABLE IF EXISTS invitations RENAME TO core_invitations;
ALTER TABLE IF EXISTS companies RENAME TO core_companies;

-- ============================================
-- БЛОК 2: CRM таблицы (13 таблиц)
-- ============================================

ALTER TABLE IF EXISTS deals RENAME TO crm_deals;
ALTER TABLE IF EXISTS deal_calls RENAME TO crm_deal_calls;
ALTER TABLE IF EXISTS deal_contacts RENAME TO crm_deal_contacts;
ALTER TABLE IF EXISTS deal_emails RENAME TO crm_deal_emails;
ALTER TABLE IF EXISTS deal_files RENAME TO crm_deal_files;
ALTER TABLE IF EXISTS deal_meetings RENAME TO crm_deal_meetings;
ALTER TABLE IF EXISTS deal_participants RENAME TO crm_deal_participants;
ALTER TABLE IF EXISTS deal_tags RENAME TO crm_deal_tags;
ALTER TABLE IF EXISTS deal_team RENAME TO crm_deal_team;
ALTER TABLE IF EXISTS deal_timeline RENAME TO crm_deal_timeline;
ALTER TABLE IF EXISTS messages RENAME TO crm_messages;
ALTER TABLE IF EXISTS stages RENAME TO crm_stages;
ALTER TABLE IF EXISTS tags RENAME TO crm_tags;

-- ============================================
-- БЛОК 3: OPERATIONS таблицы (9 таблиц)
-- ============================================

ALTER TABLE IF EXISTS ops_tasks RENAME TO operations_tasks;
ALTER TABLE IF EXISTS ops_messages RENAME TO operations_messages;
ALTER TABLE IF EXISTS ops_statuses RENAME TO operations_statuses;
ALTER TABLE IF EXISTS ops_task_types RENAME TO operations_task_types;
ALTER TABLE IF EXISTS ops_task_participants RENAME TO operations_task_participants;
ALTER TABLE IF EXISTS ops_task_status_history RENAME TO operations_task_status_history;
ALTER TABLE IF EXISTS ops_notification_settings RENAME TO operations_notification_settings;
ALTER TABLE IF EXISTS tasks RENAME TO operations_general_tasks;
ALTER TABLE IF EXISTS task_participants RENAME TO operations_general_task_participants;

-- ============================================
-- БЛОК 4: INTEGRATIONS таблицы (2 таблицы)
-- ============================================

ALTER TABLE IF EXISTS integrations RENAME TO integrations_services;
ALTER TABLE IF EXISTS integration_field_mappings RENAME TO integrations_field_mappings;

COMMIT;

-- ============================================
-- ПРОВЕРКА МИГРАЦИИ
-- ============================================
-- Раскомментируйте для проверки:

-- SELECT table_name
-- FROM information_schema.tables
-- WHERE table_schema = 'public'
--   AND table_type = 'BASE TABLE'
-- ORDER BY table_name;
