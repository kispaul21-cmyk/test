-- =====================================================
-- МИГРАЦИЯ: Удаление неиспользуемых таблиц
-- Дата: 2025-12-15
-- =====================================================
-- Эти таблицы были созданы как заготовки, но не используются в коде
-- =====================================================

BEGIN;

-- CRM (6 таблиц) - расширенное управление сделками (не реализовано)
DROP TABLE IF EXISTS crm_deal_calls CASCADE;
DROP TABLE IF EXISTS crm_deal_contacts CASCADE;
DROP TABLE IF EXISTS crm_deal_emails CASCADE;
DROP TABLE IF EXISTS crm_deal_files CASCADE;
DROP TABLE IF EXISTS crm_deal_meetings CASCADE;
DROP TABLE IF EXISTS crm_deal_team CASCADE;

-- OPERATIONS (7 таблиц) - альтернативная система задач (не используется)
DROP TABLE IF EXISTS operations_tasks CASCADE;
DROP TABLE IF EXISTS operations_messages CASCADE;
DROP TABLE IF EXISTS operations_statuses CASCADE;
DROP TABLE IF EXISTS operations_task_types CASCADE;
DROP TABLE IF EXISTS operations_task_participants CASCADE;
DROP TABLE IF EXISTS operations_task_status_history CASCADE;
DROP TABLE IF EXISTS operations_notification_settings CASCADE;

-- CORE (1 таблица) - RBAC система (права в core_role_permissions)
DROP TABLE IF EXISTS core_user_roles CASCADE;

-- INTEGRATIONS (1 таблица) - маппинг полей (не реализовано)
DROP TABLE IF EXISTS integrations_field_mappings CASCADE;

COMMIT;

-- =====================================================
-- ИТОГО УДАЛЕНО: 16 таблиц
-- ОСТАЛОСЬ: 14 рабочих таблиц
-- =====================================================
