-- =====================================================
-- МИГРАЦИЯ 003: Универсальная система интеграций
-- Префикс: com_ (common)
-- =====================================================

BEGIN;

-- 1. Справочник провайдеров интеграций
CREATE TABLE IF NOT EXISTS com_integration_providers (
    code VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    icon VARCHAR(50),
    color VARCHAR(7) DEFAULT '#6B7280',
    auth_type VARCHAR(20) DEFAULT 'basic',
    config_schema JSONB,
    is_available BOOLEAN DEFAULT true,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Предзаполнение провайдеров
INSERT INTO com_integration_providers (code, name, description, icon, color, auth_type, config_schema, sort_order)
VALUES
(
    'moysklad',
    'МойСклад',
    'Синхронизация товаров, контрагентов и заказов',
    'Package',
    '#ff9500',
    'basic',
    '{
        "auth_fields": [
            {"name": "login", "label": "Логин (email)", "type": "email", "required": true},
            {"name": "password", "label": "Пароль", "type": "password", "required": true}
        ],
        "sync_options": [
            {"key": "products", "label": "Товары", "default": true},
            {"key": "counterparties", "label": "Контрагенты", "default": true},
            {"key": "orders", "label": "Заказы", "default": false}
        ],
        "api_url": "https://api.moysklad.ru/api/remap/1.2"
    }'::jsonb,
    1
),
(
    'onec',
    '1С:Предприятие',
    'Интеграция с 1С через OData и WebSocket',
    'Database',
    '#ffcc00',
    'basic',
    '{
        "auth_fields": [
            {"name": "url", "label": "URL базы OData", "type": "url", "required": true, "placeholder": "https://server/base/odata/standard.odata/"},
            {"name": "login", "label": "Логин", "type": "text", "required": true},
            {"name": "password", "label": "Пароль", "type": "password", "required": true},
            {"name": "ws_url", "label": "WebSocket URL (опционально)", "type": "url", "required": false, "placeholder": "wss://server/base/ws"}
        ],
        "sync_options": [
            {"key": "products", "label": "Номенклатура", "default": true},
            {"key": "counterparties", "label": "Контрагенты", "default": true},
            {"key": "orders", "label": "Заказы покупателей", "default": false},
            {"key": "prices", "label": "Типы цен", "default": false}
        ],
        "features": ["odata", "websocket"],
        "odata_entities": {
            "products": "Catalog_Номенклатура",
            "counterparties": "Catalog_Контрагенты",
            "orders": "Document_ЗаказПокупателя",
            "prices": "InformationRegister_ЦеныНоменклатуры"
        }
    }'::jsonb,
    2
)
ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    config_schema = EXCLUDED.config_schema,
    sort_order = EXCLUDED.sort_order;

-- 2. Настройки интеграций (по одной записи на провайдера)
CREATE TABLE IF NOT EXISTS com_integration_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider VARCHAR(50) NOT NULL REFERENCES com_integration_providers(code) ON DELETE CASCADE,
    credentials JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT false,
    sync_options JSONB DEFAULT '{}',
    last_sync_at TIMESTAMPTZ,
    last_error TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(provider)
);

CREATE INDEX IF NOT EXISTS idx_com_integration_settings_provider
ON com_integration_settings(provider);

CREATE INDEX IF NOT EXISTS idx_com_integration_settings_active
ON com_integration_settings(is_active) WHERE is_active = true;

-- 3. Лог синхронизации
CREATE TABLE IF NOT EXISTS com_integration_sync_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider VARCHAR(50) NOT NULL REFERENCES com_integration_providers(code) ON DELETE CASCADE,
    sync_type VARCHAR(50) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'started',
    items_total INT DEFAULT 0,
    items_synced INT DEFAULT 0,
    items_failed INT DEFAULT 0,
    items_skipped INT DEFAULT 0,
    error_message TEXT,
    details JSONB DEFAULT '{}',
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_com_sync_log_provider
ON com_integration_sync_log(provider);

CREATE INDEX IF NOT EXISTS idx_com_sync_log_provider_type
ON com_integration_sync_log(provider, sync_type, started_at DESC);

CREATE INDEX IF NOT EXISTS idx_com_sync_log_status
ON com_integration_sync_log(status) WHERE status IN ('started', 'running');

-- RLS политики
ALTER TABLE com_integration_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE com_integration_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE com_integration_sync_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "com_integration_providers_all" ON com_integration_providers FOR ALL USING (true);
CREATE POLICY "com_integration_settings_all" ON com_integration_settings FOR ALL USING (true);
CREATE POLICY "com_integration_sync_log_all" ON com_integration_sync_log FOR ALL USING (true);

COMMIT;

-- =====================================================
-- Таблицы:
--   com_integration_providers - Справочник провайдеров
--   com_integration_settings  - Настройки интеграций
--   com_integration_sync_log  - Лог синхронизации
--
-- Провайдеры:
--   moysklad - МойСклад (REST API)
--   onec     - 1С:Предприятие (OData + WebSocket)
-- =====================================================
