import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Package, Plus, Search, Edit2, Trash2, Filter, ChevronLeft, ChevronRight, RefreshCw, Download, ChevronDown, Cloud } from 'lucide-react';
import { useProducts } from '../../hooks/useProducts';
import ProductModal from './ProductModal';
import { supabase } from '../../supabase';
import { MoySkladAdapter } from '../../services/integrations/MoySkladAdapter';
import toast from 'react-hot-toast';

const ITEMS_PER_PAGE = 20;

const ProductsView = () => {
    const { products, categories, loading, createProduct, updateProduct, deleteProduct, createCategory, fetchProducts } = useProducts();

    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);

    // Sync menu state
    const [showSyncMenu, setShowSyncMenu] = useState(false);
    const [syncing, setSyncing] = useState(false);
    const [cacheStats, setCacheStats] = useState({ ms: 0, crm: products.length });
    const syncMenuRef = useRef(null);

    // Закрытие меню по клику вне
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (syncMenuRef.current && !syncMenuRef.current.contains(e.target)) {
                setShowSyncMenu(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Загрузка статистики кэша
    useEffect(() => {
        const loadCacheStats = async () => {
            try {
                const { count } = await supabase
                    .from('moysklad_products')
                    .select('*', { count: 'exact', head: true });
                setCacheStats(prev => ({ ...prev, ms: count || 0 }));
            } catch (e) {
                console.error('Error loading cache stats:', e);
            }
        };
        loadCacheStats();
    }, [syncing]);

    // Обновляем счётчик CRM при изменении products
    useEffect(() => {
        setCacheStats(prev => ({ ...prev, crm: products.length }));
    }, [products]);

    // Фильтрация товаров
    const filteredProducts = useMemo(() => {
        let result = products;

        // Поиск
        if (search) {
            const searchLower = search.toLowerCase();
            result = result.filter(p =>
                p.name?.toLowerCase().includes(searchLower) ||
                p.article?.toLowerCase().includes(searchLower)
            );
        }

        // Категория
        if (selectedCategory !== 'all') {
            result = result.filter(p => p.category_id === selectedCategory);
        }

        return result;
    }, [products, search, selectedCategory]);

    // Пагинация
    const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
    const paginatedProducts = filteredProducts.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    // Открыть модалку для создания
    const handleCreate = () => {
        setEditingProduct(null);
        setIsModalOpen(true);
    };

    // Открыть модалку для редактирования
    const handleEdit = (product) => {
        setEditingProduct(product);
        setIsModalOpen(true);
    };

    // Сохранение товара
    const handleSave = async (productData) => {
        let result;

        if (editingProduct) {
            result = await updateProduct(editingProduct.id, productData);
            if (result.success) {
                toast.success('Товар обновлён');
            }
        } else {
            result = await createProduct(productData);
            if (result.success) {
                toast.success('Товар создан');
            }
        }

        if (!result.success) {
            toast.error(result.error || 'Ошибка сохранения');
            return false;
        }

        setIsModalOpen(false);
        return true;
    };

    // Удаление товара
    const handleDelete = async (product) => {
        if (!window.confirm(`Удалить товар "${product.name}"?`)) {
            return;
        }

        const result = await deleteProduct(product.id);
        if (result.success) {
            toast.success('Товар удалён');
        } else {
            toast.error(result.error || 'Ошибка удаления');
        }
    };

    // Синхронизация с МойСклад (загрузка в кэш)
    const handleSync = async () => {
        const adapter = new MoySkladAdapter(supabase);
        setSyncing(true);
        setShowSyncMenu(false);
        try {
            toast.loading('Загрузка товаров из МойСклад...', { id: 'sync-products' });
            const stats = await adapter.syncProducts();
            toast.success(
                <div>
                    <div className="font-semibold">Синхронизация завершена</div>
                    <div className="text-sm opacity-80">
                        Загружено: {stats.synced}, Ошибок: {stats.failed}
                    </div>
                </div>,
                { id: 'sync-products', duration: 4000 }
            );
        } catch (error) {
            toast.error(`Ошибка синхронизации: ${error.message}`, { id: 'sync-products' });
        } finally {
            setSyncing(false);
        }
    };

    // Импорт из кэша в CRM
    const handleImport = async () => {
        const adapter = new MoySkladAdapter(supabase);
        setSyncing(true);
        setShowSyncMenu(false);
        try {
            toast.loading('Импорт товаров в CRM...', { id: 'import-products' });
            const stats = await adapter.importProductsToCRM();
            toast.success(
                <div>
                    <div className="font-semibold">Импорт завершён</div>
                    <div className="text-sm opacity-80">
                        Новых: {stats.imported}, Обновлено: {stats.updated}
                    </div>
                </div>,
                { id: 'import-products', duration: 4000 }
            );
            // Обновляем список товаров
            fetchProducts();
        } catch (error) {
            toast.error(`Ошибка импорта: ${error.message}`, { id: 'import-products' });
        } finally {
            setSyncing(false);
        }
    };

    // Форматирование цены
    const formatPrice = (price) => {
        return new Intl.NumberFormat('ru-RU', {
            style: 'currency',
            currency: 'RUB',
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        }).format(price || 0);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col h-full bg-gray-50">
            {/* Шапка */}
            <div className="bg-white border-b border-gray-200 px-6 py-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                            <Package className="text-blue-600" size={28} />
                            Товары
                        </h1>
                        <p className="text-sm text-gray-500 mt-1">
                            Каталог товаров и услуг
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        {/* Статистика */}
                        <div className="flex items-center gap-2 px-3 py-2 bg-gray-100 rounded-xl text-sm">
                            <Cloud size={16} className="text-orange-500" />
                            <span className="text-gray-600">МС: <strong className="text-orange-600">{cacheStats.ms}</strong></span>
                            <span className="text-gray-300">|</span>
                            <span className="text-gray-600">CRM: <strong className="text-blue-600">{cacheStats.crm}</strong></span>
                        </div>

                        {/* Dropdown меню синхронизации */}
                        <div className="relative" ref={syncMenuRef}>
                            <button
                                onClick={() => setShowSyncMenu(!showSyncMenu)}
                                disabled={syncing}
                                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all ${
                                    syncing
                                        ? 'bg-gray-100 text-gray-400 cursor-wait'
                                        : 'bg-orange-50 text-orange-700 hover:bg-orange-100 border border-orange-200'
                                }`}
                            >
                                <RefreshCw size={18} className={syncing ? 'animate-spin' : ''} />
                                МойСклад
                                <ChevronDown size={16} className={`transition-transform ${showSyncMenu ? 'rotate-180' : ''}`} />
                            </button>

                            {showSyncMenu && (
                                <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-200 z-50 overflow-hidden">
                                    <button
                                        onClick={handleSync}
                                        className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center gap-3 transition"
                                    >
                                        <RefreshCw size={18} className="text-orange-500" />
                                        <div>
                                            <div className="font-medium text-sm">Синхронизировать</div>
                                            <div className="text-xs text-gray-500">Загрузить товары из МС в кэш</div>
                                        </div>
                                    </button>
                                    <button
                                        onClick={handleImport}
                                        disabled={cacheStats.ms === 0}
                                        className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center gap-3 transition border-t border-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <Download size={18} className="text-blue-500" />
                                        <div>
                                            <div className="font-medium text-sm">Импорт в CRM</div>
                                            <div className="text-xs text-gray-500">Перенести из кэша в каталог</div>
                                        </div>
                                    </button>
                                </div>
                            )}
                        </div>

                        <button
                            onClick={handleCreate}
                            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold text-sm flex items-center gap-2 shadow-lg shadow-blue-200 transition-all active:scale-95"
                        >
                            <Plus size={20} />
                            Добавить товар
                        </button>
                    </div>
                </div>

                {/* Фильтры */}
                <div className="flex items-center gap-4 mt-4">
                    {/* Поиск */}
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setCurrentPage(1);
                            }}
                            placeholder="Поиск по названию или артикулу..."
                            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                        />
                    </div>

                    {/* Категория */}
                    <div className="relative">
                        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <select
                            value={selectedCategory}
                            onChange={(e) => {
                                setSelectedCategory(e.target.value);
                                setCurrentPage(1);
                            }}
                            className="pl-10 pr-8 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none cursor-pointer min-w-[180px]"
                        >
                            <option value="all">Все категории</option>
                            {categories.map(cat => (
                                <option key={cat.id} value={cat.id}>{cat.name}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* Таблица товаров */}
            <div className="flex-1 overflow-auto p-6">
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-gray-50 border-b border-gray-200">
                                <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Артикул</th>
                                <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Название</th>
                                <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Категория</th>
                                <th className="text-right px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Закуп.</th>
                                <th className="text-right px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Цена</th>
                                <th className="text-center px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Ед.</th>
                                <th className="text-center px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider w-24">Действия</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {paginatedProducts.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center">
                                        <Package className="mx-auto mb-4 text-gray-300" size={48} />
                                        <p className="text-gray-500">
                                            {search || selectedCategory !== 'all'
                                                ? 'Товары не найдены'
                                                : 'Нет товаров. Добавьте первый товар!'
                                            }
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                paginatedProducts.map(product => {
                                    // Формируем tooltip с дополнительной информацией
                                    const extraInfo = [];
                                    if (product.weight) extraInfo.push(`Вес: ${product.weight} кг`);
                                    if (product.volume) extraInfo.push(`Объём: ${product.volume} м³`);
                                    if (product.barcodes?.length) extraInfo.push(`Штрихкод: ${product.barcodes[0]}`);
                                    const tooltip = extraInfo.length > 0 ? extraInfo.join(' | ') : null;

                                    return (
                                        <tr
                                            key={product.id}
                                            className="hover:bg-gray-50 transition-colors"
                                            title={tooltip}
                                        >
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-mono text-gray-600">
                                                        {product.article || product.code || '—'}
                                                    </span>
                                                    {product.external_source === 'moysklad' && (
                                                        <span
                                                            className="px-1.5 py-0.5 bg-orange-100 text-orange-700 text-[10px] font-bold rounded"
                                                            title="Синхронизирован с МойСклад"
                                                        >
                                                            MS
                                                        </span>
                                                    )}
                                                    {product.barcodes?.length > 0 && (
                                                        <span
                                                            className="px-1.5 py-0.5 bg-gray-100 text-gray-600 text-[10px] font-medium rounded"
                                                            title={`Штрихкоды: ${product.barcodes.join(', ')}`}
                                                        >
                                                            ШК
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="font-medium text-slate-800">
                                                    {product.name}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="text-sm text-gray-500">
                                                    {product.category?.name || '—'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <span className="text-sm text-gray-500">
                                                    {product.buy_price ? formatPrice(product.buy_price) : '—'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <span className="font-semibold text-slate-800">
                                                    {formatPrice(product.price)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <span className="text-sm text-gray-500">
                                                    {product.unit || 'шт'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center justify-center gap-1">
                                                    <button
                                                        onClick={() => handleEdit(product)}
                                                        className="p-2 hover:bg-blue-50 rounded-lg text-gray-400 hover:text-blue-600 transition"
                                                        title="Редактировать"
                                                    >
                                                        <Edit2 size={18} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(product)}
                                                        className="p-2 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-600 transition"
                                                        title="Удалить"
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Пагинация */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between mt-4 px-2">
                        <span className="text-sm text-gray-500">
                            Показано {(currentPage - 1) * ITEMS_PER_PAGE + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, filteredProducts.length)} из {filteredProducts.length}
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="p-2 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition"
                            >
                                <ChevronLeft size={20} />
                            </button>
                            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                let page;
                                if (totalPages <= 5) {
                                    page = i + 1;
                                } else if (currentPage <= 3) {
                                    page = i + 1;
                                } else if (currentPage >= totalPages - 2) {
                                    page = totalPages - 4 + i;
                                } else {
                                    page = currentPage - 2 + i;
                                }
                                return (
                                    <button
                                        key={page}
                                        onClick={() => setCurrentPage(page)}
                                        className={`w-10 h-10 rounded-lg font-medium transition ${
                                            currentPage === page
                                                ? 'bg-blue-600 text-white'
                                                : 'hover:bg-gray-200 text-gray-600'
                                        }`}
                                    >
                                        {page}
                                    </button>
                                );
                            })}
                            <button
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                                className="p-2 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition"
                            >
                                <ChevronRight size={20} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Модальное окно */}
            <ProductModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={handleSave}
                product={editingProduct}
                categories={categories}
                onCreateCategory={createCategory}
            />
        </div>
    );
};

export default ProductsView;
