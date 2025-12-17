/**
 * Сервис для работы с заказами
 * Работает с таблицами crm_orders и crm_order_items
 */

import { supabase } from '../../supabase';

// Статусы заказов
export const ORDER_STATUSES = {
  new: { label: 'Новый', color: 'bg-blue-500' },
  processing: { label: 'В обработке', color: 'bg-yellow-500' },
  completed: { label: 'Выполнен', color: 'bg-green-500' },
  cancelled: { label: 'Отменён', color: 'bg-red-500' }
};

/**
 * Генерация номера заказа
 */
const generateOrderNumber = async () => {
  const year = new Date().getFullYear();
  const { count } = await supabase
    .from('crm_orders')
    .select('*', { count: 'exact', head: true })
    .gte('created_at', `${year}-01-01`);

  const num = (count || 0) + 1;
  return `ЗК-${year}-${String(num).padStart(4, '0')}`;
};

/**
 * Получить все заказы с фильтрами
 */
export const getOrders = async (filters = {}) => {
  console.log('[OrderService] getOrders called with filters:', filters);

  let query = supabase
    .from('crm_orders')
    .select(`
      *,
      company:core_companies(id, name),
      deal:crm_deals(id, contact_name, value),
      invoice:crm_documents!fk_orders_invoice(id, number, status),
      items:crm_order_items(
        id, product_id, name, quantity, price, discount,
        product:crm_products(id, name, article)
      )
    `)
    .order('created_at', { ascending: false });

  if (filters.status) {
    query = query.eq('status', filters.status);
  }
  if (filters.company_id) {
    query = query.eq('company_id', filters.company_id);
  }
  if (filters.deal_id) {
    query = query.eq('deal_id', filters.deal_id);
  }
  if (filters.from_date) {
    query = query.gte('created_at', filters.from_date);
  }
  if (filters.to_date) {
    query = query.lte('created_at', filters.to_date);
  }
  if (filters.search) {
    query = query.ilike('order_number', `%${filters.search}%`);
  }

  console.log('[OrderService] Executing query...');
  const { data, error } = await query;

  if (error) {
    console.error('[OrderService] Error code:', error.code);
    console.error('[OrderService] Error message:', error.message);
    console.error('[OrderService] Error details:', error.details);
    console.error('[OrderService] Error hint:', error.hint);
    console.error('[OrderService] Full error:', JSON.stringify(error, null, 2));
    throw error;
  }

  console.log('[OrderService] Success, orders count:', data?.length || 0);
  return data || [];
};

/**
 * Получить заказ по ID
 */
export const getOrderById = async (id) => {
  console.log('[OrderService] getOrderById:', id);

  const { data, error } = await supabase
    .from('crm_orders')
    .select(`
      *,
      company:core_companies(id, name, inn, phone, email),
      deal:crm_deals(id, contact_name, value),
      invoice:crm_documents!fk_orders_invoice(id, number, status, type),
      items:crm_order_items(
        id, product_id, name, quantity, price, discount,
        product:crm_products(id, name, article, price)
      )
    `)
    .eq('id', id)
    .single();

  if (error) {
    console.error('[OrderService] getOrderById error:', error);
    throw error;
  }

  console.log('[OrderService] getOrderById success:', data);
  return data;
};

/**
 * Создать заказ
 */
export const createOrder = async (orderData, items = []) => {
  const orderNumber = await generateOrderNumber();

  // Расчёт суммы
  const totalAmount = items.reduce((sum, item) => {
    const itemTotal = item.quantity * item.price * (1 - (item.discount || 0) / 100);
    return sum + itemTotal;
  }, 0);

  // Создаём заказ
  const { data: order, error: orderError } = await supabase
    .from('crm_orders')
    .insert([{
      order_number: orderNumber,
      deal_id: orderData.deal_id || null,
      company_id: orderData.company_id || null,
      status: 'new',
      total_amount: totalAmount
    }])
    .select()
    .single();

  if (orderError) throw orderError;

  // Добавляем позиции
  if (items.length > 0) {
    const orderItems = items.map(item => ({
      order_id: order.id,
      product_id: item.product_id || null,
      name: item.name,
      quantity: item.quantity || 1,
      price: item.price || 0,
      discount: item.discount || 0
    }));

    const { error: itemsError } = await supabase
      .from('crm_order_items')
      .insert(orderItems);

    if (itemsError) throw itemsError;
  }

  return order;
};

/**
 * Обновить заказ
 */
export const updateOrder = async (id, updates) => {
  const { data, error } = await supabase
    .from('crm_orders')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
};

/**
 * Обновить статус заказа
 */
export const updateOrderStatus = async (id, status) => {
  return updateOrder(id, { status });
};

/**
 * Связать заказ со счётом
 */
export const linkOrderToInvoice = async (orderId, invoiceId) => {
  return updateOrder(orderId, { invoice_id: invoiceId });
};

/**
 * Удалить заказ
 */
export const deleteOrder = async (id) => {
  const { error } = await supabase
    .from('crm_orders')
    .delete()
    .eq('id', id);

  if (error) throw error;
  return true;
};

/**
 * Получить заказы по сделке
 */
export const getOrdersByDeal = async (dealId) => {
  return getOrders({ deal_id: dealId });
};

/**
 * Получить заказы по компании
 */
export const getOrdersByCompany = async (companyId) => {
  return getOrders({ company_id: companyId });
};

/**
 * Получить статистику заказов
 */
export const getOrdersStats = async () => {
  const { data, error } = await supabase
    .from('crm_orders')
    .select('status, total_amount');

  if (error) throw error;

  const stats = {
    total: data.length,
    totalAmount: data.reduce((sum, o) => sum + (o.total_amount || 0), 0),
    byStatus: {}
  };

  Object.keys(ORDER_STATUSES).forEach(status => {
    const filtered = data.filter(o => o.status === status);
    stats.byStatus[status] = {
      count: filtered.length,
      amount: filtered.reduce((sum, o) => sum + (o.total_amount || 0), 0)
    };
  });

  return stats;
};

export default {
  ORDER_STATUSES,
  getOrders,
  getOrderById,
  createOrder,
  updateOrder,
  updateOrderStatus,
  linkOrderToInvoice,
  deleteOrder,
  getOrdersByDeal,
  getOrdersByCompany,
  getOrdersStats
};
