/**
 * Хук для работы с заказами
 */

import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import OrderService, { ORDER_STATUSES } from '../services/api/OrderService';

export { ORDER_STATUSES };

export const useOrders = (initialFilters = {}) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState(initialFilters);
  const [stats, setStats] = useState(null);

  // Загрузка заказов
  const fetchOrders = useCallback(async () => {
    console.log('[useOrders] fetchOrders started, filters:', filters);
    setLoading(true);
    setError(null);
    try {
      const data = await OrderService.getOrders(filters);
      console.log('[useOrders] fetchOrders success, count:', data?.length);
      setOrders(data);
    } catch (err) {
      console.error('[useOrders] fetchOrders error:', err?.message || err);
      console.error('[useOrders] Error details:', JSON.stringify(err, null, 2));
      setError(err?.message || 'Unknown error');
      toast.error(`Ошибка загрузки заказов: ${err?.message || 'Unknown'}`);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Загрузка статистики
  const fetchStats = useCallback(async () => {
    try {
      const data = await OrderService.getOrdersStats();
      setStats(data);
    } catch (err) {
      console.error('Ошибка загрузки статистики:', err);
    }
  }, []);

  // Загрузка при монтировании и изменении фильтров
  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Создать заказ
  const createOrder = useCallback(async (orderData, items) => {
    try {
      const order = await OrderService.createOrder(orderData, items);
      toast.success(`Заказ ${order.order_number} создан`);
      fetchOrders();
      return order;
    } catch (err) {
      toast.error('Ошибка создания заказа');
      throw err;
    }
  }, [fetchOrders]);

  // Обновить статус
  const updateStatus = useCallback(async (id, status) => {
    try {
      await OrderService.updateOrderStatus(id, status);
      toast.success('Статус обновлён');
      fetchOrders();
    } catch (err) {
      toast.error('Ошибка обновления статуса');
      throw err;
    }
  }, [fetchOrders]);

  // Удалить заказ
  const deleteOrder = useCallback(async (id) => {
    try {
      await OrderService.deleteOrder(id);
      toast.success('Заказ удалён');
      fetchOrders();
    } catch (err) {
      toast.error('Ошибка удаления заказа');
      throw err;
    }
  }, [fetchOrders]);

  // Обновить фильтры
  const updateFilters = useCallback((newFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  }, []);

  // Сбросить фильтры
  const resetFilters = useCallback(() => {
    setFilters(initialFilters);
  }, [initialFilters]);

  return {
    orders,
    loading,
    error,
    filters,
    stats,
    fetchOrders,
    fetchStats,
    createOrder,
    updateStatus,
    deleteOrder,
    updateFilters,
    resetFilters,
    ORDER_STATUSES
  };
};

export default useOrders;
