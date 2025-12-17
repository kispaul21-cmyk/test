import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabase';

/**
 * Хук для работы с каталогом товаров
 */
export const useProducts = () => {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Загрузка товаров
    const fetchProducts = useCallback(async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('crm_products')
                .select(`
                    *,
                    category:crm_product_categories(id, name)
                `)
                .eq('is_active', true)
                .order('name');

            if (error) throw error;
            setProducts(data || []);
        } catch (err) {
            console.error('Ошибка загрузки товаров:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    // Загрузка категорий
    const fetchCategories = useCallback(async () => {
        try {
            const { data, error } = await supabase
                .from('crm_product_categories')
                .select('*')
                .order('sort_order')
                .order('name');

            if (error) throw error;
            setCategories(data || []);
        } catch (err) {
            console.error('Ошибка загрузки категорий:', err);
        }
    }, []);

    // Создание товара
    const createProduct = async (productData) => {
        try {
            const { data, error } = await supabase
                .from('crm_products')
                .insert([{
                    ...productData,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                }])
                .select()
                .single();

            if (error) throw error;

            setProducts(prev => [...prev, data]);
            return { success: true, data };
        } catch (err) {
            console.error('Ошибка создания товара:', err);
            return { success: false, error: err.message };
        }
    };

    // Обновление товара
    const updateProduct = async (id, productData) => {
        try {
            const { data, error } = await supabase
                .from('crm_products')
                .update({
                    ...productData,
                    updated_at: new Date().toISOString()
                })
                .eq('id', id)
                .select()
                .single();

            if (error) throw error;

            setProducts(prev => prev.map(p => p.id === id ? data : p));
            return { success: true, data };
        } catch (err) {
            console.error('Ошибка обновления товара:', err);
            return { success: false, error: err.message };
        }
    };

    // Удаление товара (мягкое - деактивация)
    const deleteProduct = async (id) => {
        try {
            const { error } = await supabase
                .from('crm_products')
                .update({ is_active: false })
                .eq('id', id);

            if (error) throw error;

            setProducts(prev => prev.filter(p => p.id !== id));
            return { success: true };
        } catch (err) {
            console.error('Ошибка удаления товара:', err);
            return { success: false, error: err.message };
        }
    };

    // Поиск товаров
    const searchProducts = async (query) => {
        if (!query || query.length < 2) {
            return products;
        }

        try {
            const { data, error } = await supabase
                .from('crm_products')
                .select('*')
                .eq('is_active', true)
                .or(`name.ilike.%${query}%,article.ilike.%${query}%`)
                .order('name')
                .limit(20);

            if (error) throw error;
            return data || [];
        } catch (err) {
            console.error('Ошибка поиска товаров:', err);
            return [];
        }
    };

    // Создание категории
    const createCategory = async (name, parentId = null) => {
        try {
            const { data, error } = await supabase
                .from('crm_product_categories')
                .insert([{ name, parent_id: parentId }])
                .select()
                .single();

            if (error) throw error;

            setCategories(prev => [...prev, data]);
            return { success: true, data };
        } catch (err) {
            console.error('Ошибка создания категории:', err);
            return { success: false, error: err.message };
        }
    };

    // Удаление категории
    const deleteCategory = async (id) => {
        try {
            const { error } = await supabase
                .from('crm_product_categories')
                .delete()
                .eq('id', id);

            if (error) throw error;

            setCategories(prev => prev.filter(c => c.id !== id));
            return { success: true };
        } catch (err) {
            console.error('Ошибка удаления категории:', err);
            return { success: false, error: err.message };
        }
    };

    // Загрузка при монтировании
    useEffect(() => {
        fetchProducts();
        fetchCategories();
    }, [fetchProducts, fetchCategories]);

    return {
        products,
        categories,
        loading,
        error,
        fetchProducts,
        fetchCategories,
        createProduct,
        updateProduct,
        deleteProduct,
        searchProducts,
        createCategory,
        deleteCategory
    };
};

export default useProducts;
