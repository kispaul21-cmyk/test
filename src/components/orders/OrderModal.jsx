import React, { useState, useEffect, useRef } from 'react';
import { X, ShoppingCart, Search, Plus, Minus, Trash2, Package, Save, Loader2 } from 'lucide-react';
import { useOrderItems } from '../../hooks/useOrderItems';
import { useProducts } from '../../hooks/useProducts';
import { ORDER_STATUSES } from '../../services/api/OrderService';
import toast from 'react-hot-toast';

const OrderModal = ({ isOpen, onClose, order, onStatusChange, onRefresh }) => {
    // DEBUG
    console.log('[OrderModal] RENDER - isOpen:', isOpen, 'order:', order);

    const { items, loading, addItem, addCustomItem, updateItem, removeItem, clearAll, total } = useOrderItems(order?.id);
    const { searchProducts } = useProducts();

    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [showSearch, setShowSearch] = useState(false);
    const [searching, setSearching] = useState(false);
    const searchRef = useRef(null);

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
        const result = await addItem(product);
        if (result.success) {
            toast.success(`${product.name} добавлен`);
            setSearchQuery('');
            setShowSearch(false);
            onRefresh?.();
        } else {
            toast.error('Ошибка добавления');
        }
    };

    // Добавление произвольного товара
    const handleAddCustom = async () => {
        const name = prompt('Название позиции:');
        if (!name) return;

        const priceStr = prompt('Цена:', '0');
        const price = parseFloat(priceStr) || 0;

        const result = await addCustomItem(name, 1, price);
        if (result.success) {
            toast.success('Позиция добавлена');
            onRefresh?.();
        } else {
            toast.error('Ошибка добавления');
        }
    };

    // Обновление количества
    const handleQuantityChange = async (item, delta) => {
        const newQuantity = Math.max(0.001, (item.quantity || 1) + delta);
        await updateItem(item.id, { quantity: newQuantity });
        onRefresh?.();
    };

    // Обновление цены
    const handlePriceChange = async (item, newPrice) => {
        await updateItem(item.id, { price: parseFloat(newPrice) || 0 });
        onRefresh?.();
    };

    // Обновление скидки
    const handleDiscountChange = async (item, newDiscount) => {
        const discount = Math.min(100, Math.max(0, parseFloat(newDiscount) || 0));
        await updateItem(item.id, { discount });
        onRefresh?.();
    };

    // Удаление позиции
    const handleRemove = async (item) => {
        const result = await removeItem(item.id);
        if (result.success) {
            toast.success('Позиция удалена');
            onRefresh?.();
        }
    };

    // Очистка всех позиций
    const handleClearAll = async () => {
        if (!window.confirm('Удалить все позиции из заказа?')) return;

        const result = await clearAll();
        if (result.success) {
            toast.success('Все позиции удалены');
            onRefresh?.();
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

    if (!isOpen || !order) {
        console.log('[OrderModal] НЕ отображается - isOpen:', isOpen, 'order:', order);
        return null;
    }
    console.log('[OrderModal] ОТОБРАЖАЕТСЯ - order.id:', order.id);

    return (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
                {/* Заголовок */}
                <div className="flex items-center justify-between p-6 border-b border-gray-100 bg-gradient-to-r from-orange-50 to-amber-50">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center">
                            <ShoppingCart className="text-white" size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-slate-800">
                                {order.order_number}
                            </h2>
                            <p className="text-sm text-gray-500">
                                {order.company?.name || 'Без компании'} • {new Date(order.created_at).toLocaleDateString('ru-RU')}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        {/* Статус */}
                        <select
                            value={order.status}
                            onChange={(e) => onStatusChange?.(order.id, e.target.value)}
                            className={`px-4 py-2 rounded-xl text-sm font-semibold text-white cursor-pointer border-0 ${ORDER_STATUSES[order.status]?.color || 'bg-gray-500'}`}
                        >
                            {Object.entries(ORDER_STATUSES).map(([key, { label }]) => (
                                <option key={key} value={key} className="text-black bg-white">{label}</option>
                            ))}
                        </select>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-white hover:shadow-md rounded-full text-gray-400 hover:text-red-500 transition"
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>

                {/* Поиск товаров */}
                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
                    <div className="relative" ref={searchRef}>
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
                                    placeholder="Добавить товар из каталога..."
                                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition"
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
                                className="px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-medium text-sm flex items-center gap-2 shadow-sm transition-colors whitespace-nowrap"
                            >
                                <Plus size={18} />
                                Своя позиция
                            </button>
                        </div>

                        {/* Результаты поиска */}
                        {showSearch && searchQuery.length >= 2 && (
                            <div className="absolute z-20 mt-2 w-full bg-white rounded-xl shadow-xl border border-gray-200 max-h-64 overflow-auto">
                                {searching ? (
                                    <div className="p-4 text-center text-gray-500">
                                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500 mx-auto"></div>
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
                                            className="w-full px-4 py-3 hover:bg-orange-50 flex items-center justify-between text-left border-b border-gray-100 last:border-0 transition"
                                        >
                                            <div>
                                                <div className="font-medium text-slate-800">{product.name}</div>
                                                {product.article && (
                                                    <div className="text-xs text-gray-500 font-mono">{product.article}</div>
                                                )}
                                            </div>
                                            <div className="text-right">
                                                <div className="font-semibold text-orange-600">{formatPrice(product.price)} ₽</div>
                                                <div className="text-xs text-gray-400">{product.unit || 'шт'}</div>
                                            </div>
                                        </button>
                                    ))
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Таблица позиций */}
                <div className="flex-1 overflow-auto p-6">
                    {loading ? (
                        <div className="flex items-center justify-center h-full">
                            <Loader2 className="animate-spin text-orange-500" size={32} />
                        </div>
                    ) : items.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-center py-12">
                            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-orange-100 to-amber-100 flex items-center justify-center mb-4">
                                <Package size={40} className="text-orange-500" />
                            </div>
                            <h3 className="text-lg font-semibold text-slate-800 mb-2">Нет позиций</h3>
                            <p className="text-gray-500 text-sm max-w-xs">
                                Найдите товар в поиске выше или добавьте свою позицию вручную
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
                                    {items.map(item => (
                                        <tr key={item.id} className="hover:bg-gray-50">
                                            <td className="px-4 py-3">
                                                <div className="font-medium text-slate-800">{item.name}</div>
                                                {item.product?.article && (
                                                    <div className="text-xs text-gray-400 font-mono">{item.product.article}</div>
                                                )}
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
                                                        onChange={(e) => updateItem(item.id, { quantity: parseFloat(e.target.value) || 1 })}
                                                        className="w-14 text-center py-1 border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-orange-500"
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
                                                    className="w-24 text-right py-1 px-2 border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-orange-500"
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
                                                        className="w-14 text-center py-1 border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-orange-500"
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
                                    <tr className="bg-orange-50 border-t-2 border-orange-200">
                                        <td colSpan={4} className="px-4 py-4 text-right font-bold text-slate-800 text-lg">
                                            ИТОГО:
                                        </td>
                                        <td className="px-4 py-4 text-right font-bold text-orange-600 text-xl">
                                            {formatPrice(total)} ₽
                                        </td>
                                        <td></td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    )}
                </div>

                {/* Футер */}
                {items.length > 0 && (
                    <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
                        <button
                            onClick={handleClearAll}
                            className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg font-medium text-sm flex items-center gap-2 transition"
                        >
                            <Trash2 size={16} />
                            Очистить всё
                        </button>
                        <button
                            onClick={onClose}
                            className="px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-semibold text-sm flex items-center gap-2 shadow-lg shadow-orange-200 transition-all active:scale-95"
                        >
                            <Save size={18} />
                            Готово
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default OrderModal;
