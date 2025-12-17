import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabase';

/**
 * Хук для работы с товарами в сделке
 */
export const useDealProducts = (dealId) => {
    const [dealProducts, setDealProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Загрузка товаров сделки
    const fetchDealProducts = useCallback(async () => {
        if (!dealId) {
            setDealProducts([]);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('crm_deal_products')
                .select(`
                    *,
                    product:crm_products(id, name, article, price, unit)
                `)
                .eq('deal_id', dealId)
                .order('sort_order')
                .order('created_at');

            if (error) throw error;
            setDealProducts(data || []);
        } catch (err) {
            console.error('Ошибка загрузки товаров сделки:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [dealId]);

    // Добавление товара в сделку
    const addProduct = async (product, quantity = 1, customPrice = null) => {
        if (!dealId) return { success: false, error: 'Нет ID сделки' };

        try {
            const { data, error } = await supabase
                .from('crm_deal_products')
                .insert([{
                    deal_id: dealId,
                    product_id: product.id,
                    name: product.name,
                    quantity,
                    price: customPrice ?? product.price,
                    discount: 0,
                    sort_order: dealProducts.length
                }])
                .select()
                .single();

            if (error) throw error;

            setDealProducts(prev => [...prev, data]);
            return { success: true, data };
        } catch (err) {
            console.error('Ошибка добавления товара:', err);
            return { success: false, error: err.message };
        }
    };

    // Добавление произвольного товара (не из каталога)
    const addCustomProduct = async (name, quantity, price) => {
        if (!dealId) return { success: false, error: 'Нет ID сделки' };

        try {
            const { data, error } = await supabase
                .from('crm_deal_products')
                .insert([{
                    deal_id: dealId,
                    product_id: null,
                    name,
                    quantity,
                    price,
                    discount: 0,
                    sort_order: dealProducts.length
                }])
                .select()
                .single();

            if (error) throw error;

            setDealProducts(prev => [...prev, data]);
            return { success: true, data };
        } catch (err) {
            console.error('Ошибка добавления товара:', err);
            return { success: false, error: err.message };
        }
    };

    // Обновление позиции (количество, цена, скидка)
    const updateProduct = async (id, updates) => {
        try {
            const { data, error } = await supabase
                .from('crm_deal_products')
                .update(updates)
                .eq('id', id)
                .select()
                .single();

            if (error) throw error;

            setDealProducts(prev => prev.map(p => p.id === id ? data : p));
            return { success: true, data };
        } catch (err) {
            console.error('Ошибка обновления позиции:', err);
            return { success: false, error: err.message };
        }
    };

    // Удаление позиции
    const removeProduct = async (id) => {
        try {
            const { error } = await supabase
                .from('crm_deal_products')
                .delete()
                .eq('id', id);

            if (error) throw error;

            setDealProducts(prev => prev.filter(p => p.id !== id));
            return { success: true };
        } catch (err) {
            console.error('Ошибка удаления позиции:', err);
            return { success: false, error: err.message };
        }
    };

    // Очистка всех товаров сделки
    const clearAll = async () => {
        if (!dealId) return { success: false, error: 'Нет ID сделки' };

        try {
            const { error } = await supabase
                .from('crm_deal_products')
                .delete()
                .eq('deal_id', dealId);

            if (error) throw error;

            setDealProducts([]);
            return { success: true };
        } catch (err) {
            console.error('Ошибка очистки товаров:', err);
            return { success: false, error: err.message };
        }
    };

    // Расчёт итоговой суммы
    const calculateTotal = useCallback(() => {
        return dealProducts.reduce((sum, item) => {
            const itemSum = item.quantity * item.price * (1 - (item.discount || 0) / 100);
            return sum + itemSum;
        }, 0);
    }, [dealProducts]);

    // Загрузка при изменении dealId
    useEffect(() => {
        fetchDealProducts();
    }, [fetchDealProducts]);

    return {
        dealProducts,
        loading,
        error,
        fetchDealProducts,
        addProduct,
        addCustomProduct,
        updateProduct,
        removeProduct,
        clearAll,
        total: calculateTotal()
    };
};

export default useDealProducts;
