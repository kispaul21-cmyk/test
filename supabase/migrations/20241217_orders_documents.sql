-- Migration: Orders and Documents tables
-- Created: 2024-12-17
-- Fixed: Using BIGINT for foreign keys to match existing tables

-- ============================================
-- CRM TABLES (работают всегда, даже без МойСклад)
-- ============================================

-- Заказы
CREATE TABLE IF NOT EXISTS crm_orders (
  id BIGSERIAL PRIMARY KEY,
  order_number TEXT NOT NULL,
  deal_id BIGINT REFERENCES crm_deals(id) ON DELETE SET NULL,
  company_id BIGINT REFERENCES core_companies(id) ON DELETE SET NULL,
  invoice_id BIGINT,  -- ссылка на счёт (crm_documents)
  status TEXT DEFAULT 'new', -- new, processing, completed, cancelled
  total_amount DECIMAL(15,2) DEFAULT 0,
  moysklad_id TEXT,  -- ID в МойСклад (если синхронизирован)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Позиции заказа
CREATE TABLE IF NOT EXISTS crm_order_items (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES crm_orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES crm_products(id) ON DELETE SET NULL,
  name TEXT, -- название товара (на момент заказа)
  quantity DECIMAL(15,3) DEFAULT 1,
  price DECIMAL(15,2) DEFAULT 0,
  discount DECIMAL(5,2) DEFAULT 0
);

-- Документы (счета, акты и т.д.)
CREATE TABLE IF NOT EXISTS crm_documents (
  id BIGSERIAL PRIMARY KEY,
  type TEXT NOT NULL DEFAULT 'invoice', -- invoice, act, contract
  number TEXT NOT NULL,
  order_id BIGINT REFERENCES crm_orders(id) ON DELETE SET NULL,
  deal_id BIGINT REFERENCES crm_deals(id) ON DELETE SET NULL,
  company_id BIGINT REFERENCES core_companies(id) ON DELETE SET NULL,
  total_amount DECIMAL(15,2) DEFAULT 0,
  status TEXT DEFAULT 'draft', -- draft, sent, paid, cancelled
  moysklad_id TEXT, -- ID в МойСклад (если синхронизирован)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Связь crm_orders.invoice_id → crm_documents.id
ALTER TABLE crm_orders
  ADD CONSTRAINT fk_orders_invoice
  FOREIGN KEY (invoice_id) REFERENCES crm_documents(id) ON DELETE SET NULL;

-- ============================================
-- MOYSKLAD TABLES (кэш при синхронизации)
-- ============================================

-- Кэш счетов из МойСклад
CREATE TABLE IF NOT EXISTS moysklad_invoices (
  id BIGSERIAL PRIMARY KEY,
  external_id TEXT UNIQUE NOT NULL, -- ID в МойСклад
  name TEXT, -- номер документа
  moment TIMESTAMPTZ, -- дата документа
  sum DECIMAL(15,2), -- сумма
  agent_id TEXT, -- ID контрагента в МойСклад
  order_id TEXT, -- ID заказа в МойСклад (customerorder)
  status TEXT,
  raw_data JSONB, -- полные данные из API
  synced_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_crm_orders_deal ON crm_orders(deal_id);
CREATE INDEX IF NOT EXISTS idx_crm_orders_company ON crm_orders(company_id);
CREATE INDEX IF NOT EXISTS idx_crm_orders_status ON crm_orders(status);
CREATE INDEX IF NOT EXISTS idx_crm_orders_moysklad ON crm_orders(moysklad_id);

CREATE INDEX IF NOT EXISTS idx_crm_order_items_order ON crm_order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_crm_order_items_product ON crm_order_items(product_id);

CREATE INDEX IF NOT EXISTS idx_crm_documents_type ON crm_documents(type);
CREATE INDEX IF NOT EXISTS idx_crm_documents_order ON crm_documents(order_id);
CREATE INDEX IF NOT EXISTS idx_crm_documents_deal ON crm_documents(deal_id);
CREATE INDEX IF NOT EXISTS idx_crm_documents_status ON crm_documents(status);
CREATE INDEX IF NOT EXISTS idx_crm_documents_moysklad ON crm_documents(moysklad_id);

CREATE INDEX IF NOT EXISTS idx_moysklad_invoices_external ON moysklad_invoices(external_id);
CREATE INDEX IF NOT EXISTS idx_moysklad_invoices_agent ON moysklad_invoices(agent_id);

-- ============================================
-- RLS POLICIES
-- ============================================

ALTER TABLE crm_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE moysklad_invoices ENABLE ROW LEVEL SECURITY;

-- Политики для crm_orders
CREATE POLICY "Allow all for authenticated users on crm_orders"
  ON crm_orders FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Политики для crm_order_items
CREATE POLICY "Allow all for authenticated users on crm_order_items"
  ON crm_order_items FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Политики для crm_documents
CREATE POLICY "Allow all for authenticated users on crm_documents"
  ON crm_documents FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Политики для moysklad_invoices
CREATE POLICY "Allow all for authenticated users on moysklad_invoices"
  ON moysklad_invoices FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ============================================
-- TRIGGERS для updated_at
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_crm_orders_updated_at ON crm_orders;
CREATE TRIGGER update_crm_orders_updated_at
  BEFORE UPDATE ON crm_orders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_crm_documents_updated_at ON crm_documents;
CREATE TRIGGER update_crm_documents_updated_at
  BEFORE UPDATE ON crm_documents
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
