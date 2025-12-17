import React, { useState, useEffect, useRef } from 'react';
import { Package, Plus, Search, Trash2, FileText, X, Minus, Loader2 } from 'lucide-react';
import { useDealProducts } from '../../hooks/useDealProducts';
import { useProducts } from '../../hooks/useProducts';
import { supabase } from '../../supabase';
import OrderService from '../../services/api/OrderService';
import DocumentService from '../../services/api/DocumentService';
import toast from 'react-hot-toast';

const ProductsTab = ({ dealId }) => {
    const { dealProducts, loading, addProduct, addCustomProduct, updateProduct, removeProduct, clearAll, total } = useDealProducts(dealId);
    const { searchProducts } = useProducts();

    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [showSearch, setShowSearch] = useState(false);
    const [searching, setSearching] = useState(false);
    const [creatingInvoice, setCreatingInvoice] = useState(false);
    const [deal, setDeal] = useState(null);
    const searchRef = useRef(null);

    // Загрузка информации о сделке
    useEffect(() => {
        const loadDeal = async () => {
            if (!dealId) return;
            const { data } = await supabase
                .from('crm_deals')
                .select('id, name, company_id')
                .eq('id', dealId)
                .single();
            if (data) setDeal(data);
        };
        loadDeal();
    }, [dealId]);

    // Поиск товаров
    useEffect(() => {
        const search = async () => {
            if (searchQuery.length < 2) {
                setSearchResults([]);
                return;
            }

            setSearching(true);
            const results = await searchProducts(searchQuery);
            setSearchResults(results);
            setSearching(false);
        };

        const debounce = setTimeout(search, 300);
        return () => clearTimeout(debounce);
    }, [searchQuery, searchProducts]);

    // Закрытие поиска при клике вне
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (searchRef.current && !searchRef.current.contains(e.target)) {
                setShowSearch(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Добавление товара из каталога
    const handleAddProduct = async (product) => {
        const result = await addProduct(product);
        if (result.success) {
            toast.success(`${product.name} добавлен`);
            setSearchQuery('');
            setShowSearch(false);
        } else {
            toast.error('Ошибка добавления товара');
        }
    };

    // Добавление произвольного товара
    const handleAddCustom = async () => {
        const name = prompt('Название товара:');
        if (!name) return;

        const priceStr = prompt('Цена:', '0');
        const price = parseFloat(priceStr) || 0;

        const result = await addCustomProduct(name, 1, price);
        if (result.success) {
            toast.success('Товар добавлен');
        } else {
            toast.error('Ошибка добавления');
        }
    };

    // Обновление количества
    const handleQuantityChange = async (item, delta) => {
        const newQuantity = Math.max(0.001, (item.quantity || 1) + delta);
        await updateProduct(item.id, { quantity: newQuantity });
    };

    // Обновление цены
    const handlePriceChange = async (item, newPrice) => {
        await updateProduct(item.id, { price: parseFloat(newPrice) || 0 });
    };

    // Обновление скидки
    const handleDiscountChange = async (item, newDiscount) => {
        const discount = Math.min(100, Math.max(0, parseFloat(newDiscount) || 0));
        await updateProduct(item.id, { discount });
    };

    // Удаление позиции
    const handleRemove = async (item) => {
        const result = await removeProduct(item.id);
        if (result.success) {
            toast.success('Позиция удалена');
        }
    };

    // Очистка всех товаров
    const handleClearAll = async () => {
        if (!window.confirm('Удалить все товары из сделки?')) return;

        const result = await clearAll();
        if (result.success) {
            toast.success('Все товары удалены');
        }
    };

    // Выставление счёта - создаёт заказ и счёт
    const handleCreateInvoice = async () => {
        if (dealProducts.length === 0) {
            toast.error('Добавьте товары для создания счёта');
            return;
        }

        setCreatingInvoice(true);
        try {
            // 1. Создаём заказ
            const orderItems = dealProducts.map(item => ({
                product_id: item.product_id,
                name: item.name,
                quantity: item.quantity,
                price: item.price,
                discount: item.discount || 0
            }));

            const order = await OrderService.createOrder({
                deal_id: dealId,
                company_id: deal?.company_id || null
            }, orderItems);

            // 2. Создаём счёт на основе заказа
            const invoice = await DocumentService.createInvoiceFromOrder(order);

            toast.success(
                <div>
                    <div className="font-semibold">Счёт создан!</div>
                    <div className="text-sm opacity-80">
                        Заказ: {order.order_number}<br/>
                        Счёт: {invoice.number}
                    </div>
                </div>,
                { duration: 5000 }
            );

        } catch (error) {
            console.error('Ошибка создания счёта:', error);
            toast.error('Ошибка создания счёта: ' + error.message);
        } finally {
            setCreatingInvoice(false);
        }
    };

    // Форматирование цены
    const formatPrice = (price) => {
        return new Intl.NumberFormat('ru-RU', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        }).format(price || 0);
    };

    // Расчёт суммы позиции
    const calcItemSum = (item) => {
        return item.quantity * item.price * (1 - (item.discount || 0) / 100);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-gray-50">
            {/* Шапка */}
            <div className="bg-white border-b border-gray-200 px-6 py-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                            <Package size={20} className="text-blue-600" />
                            Товары
                        </h2>
                        <p className="text-sm text-gray-500 mt-0.5">
                            {dealProducts.length} позиций на сумму {formatPrice(total)} ₽
                        </p>
                    </div>
                </div>

                {/* Поиск товаров */}
                <div className="mt-4 relative" ref={searchRef}>
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setShowSearch(true);
                                }}
                                onFocus={() => setShowSearch(true)}
                                placeholder="Поиск товара для добавления..."
                                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                            />
                            {searchQuery && (
                                <button
                                    onClick={() => {
                                        setSearchQuery('');
                                        setSearchResults([]);
                                    }}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                >
                                    <X size={16} />
                                </button>
                            )}
                        </div>
                        <button
                            onClick={handleAddCustom}
                            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-sm flex items-center gap-2 shadow-sm transition-colors whitespace-nowrap"
                        >
                            <Plus size={18} />
                            Свой товар
                        </button>
                    </div>

                    {/* Результаты поиска */}
                    {showSearch && searchQuery.length >= 2 && (
                        <div className="absolute z-20 mt-2 w-full bg-white rounded-xl shadow-xl border border-gray-200 max-h-64 overflow-auto">
                            {searching ? (
                                <div className="p-4 text-center text-gray-500">
                                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
                                </div>
                            ) : searchResults.length === 0 ? (
                                <div className="p-4 text-center text-gray-500">
                                    Товары не найдены
                                </div>
                            ) : (
                                searchResults.map(product => (
                                    <button
                                        key={product.id}
                                        onClick={() => handleAddProduct(product)}
                                        className="w-full px-4 py-3 hover:bg-blue-50 flex items-center justify-between text-left border-b border-gray-100 last:border-0 transition"
                                    >
                                        <div>
                                            <div className="font-medium text-slate-800">{product.name}</div>
                                            {product.article && (
                                                <div className="text-xs text-gray-500 font-mono">{product.article}</div>
                                            )}
                                        </div>
                                        <div className="text-right">
                                            <div className="font-semibold text-blue-600">{formatPrice(product.price)} ₽</div>
                                            <div className="text-xs text-gray-400">{product.unit || 'шт'}</div>
                                        </div>
                                    </button>
                                ))
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Таблица товаров */}
            <div className="flex-1 overflow-auto p-4">
                {dealProducts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center mb-4">
                            <Package size={40} className="text-blue-600" />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-800 mb-2">Нет товаров</h3>
                        <p className="text-gray-500 text-sm max-w-xs">
                            Найдите товар в поиске выше или добавьте свой товар вручную
                        </p>
                    </div>
                ) : (
                    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                        <table className="w-full">
                            <thead>
                                <tr className="bg-gray-50 border-b border-gray-200">
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Товар</th>
                                    <th className="text-center px-3 py-3 text-xs font-semibold text-gray-500 uppercase w-28">Кол-во</th>
                                    <th className="text-right px-3 py-3 text-xs font-semibold text-gray-500 uppercase w-28">Цена</th>
                                    <th className="text-center px-3 py-3 text-xs font-semibold text-gray-500 uppercase w-20">Скидка</th>
                                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase w-28">Сумма</th>
                                    <th className="w-12"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {dealProducts.map(item => (
                                    <tr key={item.id} className="hover:bg-gray-50">
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-slate-800">{item.name}</div>
                                        </td>
                                        <td className="px-3 py-3">
                                            <div className="flex items-center justify-center gap-1">
                                                <button
                                                    onClick={() => handleQuantityChange(item, -1)}
                                                    className="p-1 hover:bg-gray-200 rounded transition"
                                                >
                                                    <Minus size={14} />
                                                </button>
                                                <input
                                                    type="number"
                                                    value={item.quantity}
                                                    onChange={(e) => updateProduct(item.id, { quantity: parseFloat(e.target.value) || 1 })}
                                                    className="w-14 text-center py-1 border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                    min="0.001"
                                                    step="1"
                                                />
                                                <button
                                                    onClick={() => handleQuantityChange(item, 1)}
                                                    className="p-1 hover:bg-gray-200 rounded transition"
                                                >
                                                    <Plus size={14} />
                                                </button>
                                            </div>
                                        </td>
                                        <td className="px-3 py-3 text-right">
                                            <input
                                                type="number"
                                                value={item.price}
                                                onChange={(e) => handlePriceChange(item, e.target.value)}
                                                className="w-24 text-right py-1 px-2 border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                min="0"
                                                step="0.01"
                                            />
                                        </td>
                                        <td className="px-3 py-3 text-center">
                                            <div className="flex items-center justify-center">
                                                <input
                                                    type="number"
                                                    value={item.discount || 0}
                                                    onChange={(e) => handleDiscountChange(item, e.target.value)}
                                                    className="w-14 text-center py-1 border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                    min="0"
                                                    max="100"
                                                />
                                                <span className="ml-1 text-gray-400">%</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-right font-semibold text-slate-800">
                                            {formatPrice(calcItemSum(item))} ₽
                                        </td>
                                        <td className="px-2 py-3">
                                            <button
                                                onClick={() => handleRemove(item)}
                                                className="p-2 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-600 transition"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr className="bg-blue-50 border-t-2 border-blue-200">
                                    <td colSpan={4} className="px-4 py-4 text-right font-bold text-slate-800 text-lg">
                                        ИТОГО:
                                    </td>
                                    <td className="px-4 py-4 text-right font-bold text-blue-600 text-xl">
                                        {formatPrice(total)} ₽
                                    </td>
                                    <td></td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                )}
            </div>

            {/* Футер с действиями */}
            {dealProducts.length > 0 && (
                <div className="bg-white border-t border-gray-200 px-6 py-4 flex items-center justify-between">
                    <button
                        onClick={handleClearAll}
                        className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg font-medium text-sm flex items-center gap-2 transition"
                    >
                        <Trash2 size={16} />
                        Очистить всё
                    </button>
                    <button
                        onClick={handleCreateInvoice}
                        disabled={creatingInvoice}
                        className="px-5 py-2.5 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white rounded-xl font-semibold text-sm flex items-center gap-2 shadow-lg shadow-green-200 transition-all active:scale-95 disabled:cursor-not-allowed"
                    >
                        {creatingInvoice ? (
                            <>
                                <Loader2 size={18} className="animate-spin" />
                                Создание...
                            </>
                        ) : (
                            <>
                                <FileText size={18} />
                                Сформировать счёт
                            </>
                        )}
                    </button>
                </div>
            )}
        </div>
    );
};

export default ProductsTab;
