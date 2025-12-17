import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabase';

/**
 * Хук для работы с позициями заказа
 */
export const useOrderItems = (orderId) => {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Загрузка позиций заказа
    const fetchItems = useCallback(async () => {
        if (!orderId) {
            setItems([]);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('crm_order_items')
                .select(`
                    *,
                    product:crm_products(id, name, article, price, unit)
                `)
                .eq('order_id', orderId);

            if (error) throw error;
            setItems(data || []);
        } catch (err) {
            console.error('Ошибка загрузки позиций заказа:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [orderId]);

    // Добавление позиции из каталога
    const addItem = async (product, quantity = 1, customPrice = null) => {
        if (!orderId) return { success: false, error: 'Нет ID заказа' };

        try {
            const { data, error } = await supabase
                .from('crm_order_items')
                .insert([{
                    order_id: orderId,
                    product_id: product.id,
                    name: product.name,
                    quantity,
                    price: customPrice ?? product.price,
                    discount: 0
                }])
                .select()
                .single();

            if (error) throw error;

            setItems(prev => [...prev, data]);
            await recalculateOrderTotal();
            return { success: true, data };
        } catch (err) {
            console.error('Ошибка добавления позиции:', err);
            return { success: false, error: err.message };
        }
    };

    // Добавление произвольной позиции (не из каталога)
    const addCustomItem = async (name, quantity, price) => {
        if (!orderId) return { success: false, error: 'Нет ID заказа' };

        try {
            const { data, error } = await supabase
                .from('crm_order_items')
                .insert([{
                    order_id: orderId,
                    product_id: null,
                    name,
                    quantity,
                    price,
                    discount: 0
                }])
                .select()
                .single();

            if (error) throw error;

            setItems(prev => [...prev, data]);
            await recalculateOrderTotal();
            return { success: true, data };
        } catch (err) {
            console.error('Ошибка добавления позиции:', err);
            return { success: false, error: err.message };
        }
    };

    // Обновление позиции (количество, цена, скидка)
    const updateItem = async (id, updates) => {
        try {
            const { data, error } = await supabase
                .from('crm_order_items')
                .update(updates)
                .eq('id', id)
                .select()
                .single();

            if (error) throw error;

            setItems(prev => prev.map(item => item.id === id ? data : item));
            await recalculateOrderTotal();
            return { success: true, data };
        } catch (err) {
            console.error('Ошибка обновления позиции:', err);
            return { success: false, error: err.message };
        }
    };

    // Удаление позиции
    const removeItem = async (id) => {
        try {
            const { error } = await supabase
                .from('crm_order_items')
                .delete()
                .eq('id', id);

            if (error) throw error;

            setItems(prev => prev.filter(item => item.id !== id));
            await recalculateOrderTotal();
            return { success: true };
        } catch (err) {
            console.error('Ошибка удаления позиции:', err);
            return { success: false, error: err.message };
        }
    };

    // Очистка всех позиций
    const clearAll = async () => {
        if (!orderId) return { success: false, error: 'Нет ID заказа' };

        try {
            const { error } = await supabase
                .from('crm_order_items')
                .delete()
                .eq('order_id', orderId);

            if (error) throw error;

            setItems([]);
            await recalculateOrderTotal();
            return { success: true };
        } catch (err) {
            console.error('Ошибка очистки позиций:', err);
            return { success: false, error: err.message };
        }
    };

    // Пересчёт суммы заказа
    const recalculateOrderTotal = async () => {
        if (!orderId) return;

        try {
            // Получаем актуальные позиции
            const { data: currentItems } = await supabase
                .from('crm_order_items')
                .select('quantity, price, discount')
                .eq('order_id', orderId);

            const total = (currentItems || []).reduce((sum, item) => {
                const itemSum = item.quantity * item.price * (1 - (item.discount || 0) / 100);
                return sum + itemSum;
            }, 0);

            // Обновляем сумму в заказе
            await supabase
                .from('crm_orders')
                .update({ total_amount: total })
                .eq('id', orderId);
        } catch (err) {
            console.error('Ошибка пересчёта суммы:', err);
        }
    };

    // Расчёт итоговой суммы
    const calculateTotal = useCallback(() => {
        return items.reduce((sum, item) => {
            const itemSum = item.quantity * item.price * (1 - (item.discount || 0) / 100);
            return sum + itemSum;
        }, 0);
    }, [items]);

    // Загрузка при изменении orderId
    useEffect(() => {
        fetchItems();
    }, [fetchItems]);

    return {
        items,
        loading,
        error,
        fetchItems,
        addItem,
        addCustomItem,
        updateItem,
        removeItem,
        clearAll,
        total: calculateTotal()
    };
};

export default useOrderItems;
