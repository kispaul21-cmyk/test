/**
 * Сервис для работы с документами (счета, акты и т.д.)
 * Работает с таблицей crm_documents
 */

import { supabase } from '../../supabase';

// Типы документов
export const DOCUMENT_TYPES = {
  invoice: { label: 'Счёт', icon: 'FileText', prefix: 'СЧ' },
  act: { label: 'Акт', icon: 'FileCheck', prefix: 'АКТ' },
  contract: { label: 'Договор', icon: 'FileSignature', prefix: 'ДОГ' }
};

// Статусы документов
export const DOCUMENT_STATUSES = {
  draft: { label: 'Черновик', color: 'bg-gray-500' },
  sent: { label: 'Отправлен', color: 'bg-blue-500' },
  paid: { label: 'Оплачен', color: 'bg-green-500' },
  cancelled: { label: 'Отменён', color: 'bg-red-500' }
};

/**
 * Генерация номера документа
 */
const generateDocumentNumber = async (type = 'invoice') => {
  const year = new Date().getFullYear();
  const prefix = DOCUMENT_TYPES[type]?.prefix || 'ДОК';

  const { count } = await supabase
    .from('crm_documents')
    .select('*', { count: 'exact', head: true })
    .eq('type', type)
    .gte('created_at', `${year}-01-01`);

  const num = (count || 0) + 1;
  return `${prefix}-${year}-${String(num).padStart(4, '0')}`;
};

/**
 * Получить все документы с фильтрами
 */
export const getDocuments = async (filters = {}) => {
  let query = supabase
    .from('crm_documents')
    .select(`
      *,
      company:core_companies(id, name),
      deal:crm_deals(id, contact_name, value),
      order:crm_orders(id, order_number)
    `)
    .order('created_at', { ascending: false });

  if (filters.type) {
    query = query.eq('type', filters.type);
  }
  if (filters.status) {
    query = query.eq('status', filters.status);
  }
  if (filters.company_id) {
    query = query.eq('company_id', filters.company_id);
  }
  if (filters.deal_id) {
    query = query.eq('deal_id', filters.deal_id);
  }
  if (filters.order_id) {
    query = query.eq('order_id', filters.order_id);
  }
  if (filters.from_date) {
    query = query.gte('created_at', filters.from_date);
  }
  if (filters.to_date) {
    query = query.lte('created_at', filters.to_date);
  }
  if (filters.search) {
    query = query.ilike('number', `%${filters.search}%`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
};

/**
 * Получить документ по ID
 */
export const getDocumentById = async (id) => {
  const { data, error } = await supabase
    .from('crm_documents')
    .select(`
      *,
      company:core_companies(id, name, inn, phone, email, director),
      deal:crm_deals(id, contact_name, value),
      order:crm_orders(
        id, order_number, total_amount,
        items:crm_order_items(id, name, quantity, price, discount)
      )
    `)
    .eq('id', id)
    .single();

  if (error) throw error;
  return data;
};

/**
 * Создать документ
 */
export const createDocument = async (docData) => {
  const type = docData.type || 'invoice';
  const number = await generateDocumentNumber(type);

  const { data, error } = await supabase
    .from('crm_documents')
    .insert([{
      type,
      number,
      order_id: docData.order_id || null,
      deal_id: docData.deal_id || null,
      company_id: docData.company_id || null,
      total_amount: docData.total_amount || 0,
      status: 'draft'
    }])
    .select()
    .single();

  if (error) throw error;
  return data;
};

/**
 * Создать счёт на основе заказа
 */
export const createInvoiceFromOrder = async (order) => {
  const invoice = await createDocument({
    type: 'invoice',
    order_id: order.id,
    deal_id: order.deal_id,
    company_id: order.company_id,
    total_amount: order.total_amount
  });

  // Связываем заказ со счётом
  await supabase
    .from('crm_orders')
    .update({ invoice_id: invoice.id })
    .eq('id', order.id);

  return invoice;
};

/**
 * Обновить документ
 */
export const updateDocument = async (id, updates) => {
  const { data, error } = await supabase
    .from('crm_documents')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
};

/**
 * Обновить статус документа
 */
export const updateDocumentStatus = async (id, status) => {
  return updateDocument(id, { status });
};

/**
 * Удалить документ
 */
export const deleteDocument = async (id) => {
  // Сначала отвязываем от заказов
  await supabase
    .from('crm_orders')
    .update({ invoice_id: null })
    .eq('invoice_id', id);

  const { error } = await supabase
    .from('crm_documents')
    .delete()
    .eq('id', id);

  if (error) throw error;
  return true;
};

/**
 * Получить документы по заказу
 */
export const getDocumentsByOrder = async (orderId) => {
  return getDocuments({ order_id: orderId });
};

/**
 * Получить документы по сделке
 */
export const getDocumentsByDeal = async (dealId) => {
  return getDocuments({ deal_id: dealId });
};

/**
 * Получить счета (invoices)
 */
export const getInvoices = async (filters = {}) => {
  return getDocuments({ ...filters, type: 'invoice' });
};

/**
 * Получить статистику документов
 */
export const getDocumentsStats = async () => {
  const { data, error } = await supabase
    .from('crm_documents')
    .select('type, status, total_amount');

  if (error) throw error;

  const stats = {
    total: data.length,
    totalAmount: data.reduce((sum, d) => sum + (d.total_amount || 0), 0),
    byType: {},
    byStatus: {}
  };

  // По типам
  Object.keys(DOCUMENT_TYPES).forEach(type => {
    const filtered = data.filter(d => d.type === type);
    stats.byType[type] = {
      count: filtered.length,
      amount: filtered.reduce((sum, d) => sum + (d.total_amount || 0), 0)
    };
  });

  // По статусам
  Object.keys(DOCUMENT_STATUSES).forEach(status => {
    const filtered = data.filter(d => d.status === status);
    stats.byStatus[status] = {
      count: filtered.length,
      amount: filtered.reduce((sum, d) => sum + (d.total_amount || 0), 0)
    };
  });

  return stats;
};

export default {
  DOCUMENT_TYPES,
  DOCUMENT_STATUSES,
  getDocuments,
  getDocumentById,
  createDocument,
  createInvoiceFromOrder,
  updateDocument,
  updateDocumentStatus,
  deleteDocument,
  getDocumentsByOrder,
  getDocumentsByDeal,
  getInvoices,
  getDocumentsStats
};
