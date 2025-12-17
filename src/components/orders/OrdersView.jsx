import React, { useState, useMemo, useEffect } from 'react';
import { ShoppingCart, Search, Filter, ChevronLeft, ChevronRight, FileText, Edit2, Eye, Trash2, Building2, RefreshCw } from 'lucide-react';
import { useOrders, ORDER_STATUSES } from '../../hooks/useOrders';
import SyncStatusBadge from '../shared/SyncStatusBadge';
import OrderModal from './OrderModal';
import { supabase } from '../../supabase';
import { MoySkladAdapter } from '../../services/integrations/MoySkladAdapter';
import toast from 'react-hot-toast';

const ITEMS_PER_PAGE = 20;

const OrdersView = ({ onOpenDocument, onOpenCompany }) => {
    const { orders, loading, fetchOrders, updateStatus, deleteOrder } = useOrders();

    const [search, setSearch] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [expandedOrder, setExpandedOrder] = useState(null);
    const [editingOrder, setEditingOrder] = useState(null);

    // DEBUG: отслеживание изменения editingOrder
    useEffect(() => {
        console.log('[OrdersView] editingOrder изменился:', editingOrder);
    }, [editingOrder]);

    // Фильтрация заказов
    const filteredOrders = useMemo(() => {
        let result = orders;

        // Поиск
        if (search) {
            const searchLower = search.toLowerCase();
            result = result.filter(o =>
                o.order_number?.toLowerCase().includes(searchLower) ||
                o.company?.name?.toLowerCase().includes(searchLower)
            );
        }

        // Статус
        if (selectedStatus !== 'all') {
            result = result.filter(o => o.status === selectedStatus);
        }

        return result;
    }, [orders, search, selectedStatus]);

    // Пагинация
    const totalPages = Math.ceil(filteredOrders.length / ITEMS_PER_PAGE);
    const paginatedOrders = filteredOrders.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    // Форматирование цены
    const formatPrice = (price) => {
        return new Intl.NumberFormat('ru-RU', {
            style: 'currency',
            currency: 'RUB',
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        }).format(price || 0);
    };

    // Форматирование даты
    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Удаление заказа
    const handleDelete = async (order) => {
        if (!window.confirm(`Удалить заказ "${order.order_number}"?`)) {
            return;
        }
        await deleteOrder(order.id);
    };

    // Смена статуса
    const handleStatusChange = async (orderId, newStatus) => {
        await updateStatus(orderId, newStatus);
    };

    // Синхронизация с МойСклад
    const handleSync = async () => {
        const adapter = new MoySkladAdapter(supabase);
        try {
            toast.loading('Синхронизация заказов...', { id: 'sync-orders' });
            const stats = await adapter.syncOrders();
            toast.success(
                <div>
                    <div className="font-semibold">Синхронизация завершена</div>
                    <div className="text-sm opacity-80">
                        Синхронизировано: {stats.synced}, Ошибок: {stats.failed}
                    </div>
                </div>,
                { id: 'sync-orders', duration: 4000 }
            );
            fetchOrders(); // Обновляем список
        } catch (error) {
            toast.error(`Ошибка синхронизации: ${error.message}`, { id: 'sync-orders' });
        }
    };

    if (loading) {
        return (
            <div className="flex-1 flex items-center justify-center bg-gray-50">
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
                            <ShoppingCart className="text-orange-500" size={28} />
                            Заказы
                        </h1>
                        <p className="text-sm text-gray-500 mt-1">
                            {filteredOrders.length} заказов на сумму {formatPrice(filteredOrders.reduce((s, o) => s + (o.total_amount || 0), 0))}
                        </p>
                    </div>
                    <div className="flex items-center gap-4">
                        <SyncStatusBadge entityType="orders" onSync={handleSync} />
                        <button
                            onClick={fetchOrders}
                            className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium text-sm flex items-center gap-2 transition-all"
                        >
                            <RefreshCw size={18} />
                            Обновить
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
                            placeholder="Поиск по номеру или компании..."
                            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                        />
                    </div>

                    {/* Статус */}
                    <div className="relative">
                        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <select
                            value={selectedStatus}
                            onChange={(e) => {
                                setSelectedStatus(e.target.value);
                                setCurrentPage(1);
                            }}
                            className="pl-10 pr-8 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none cursor-pointer min-w-[180px]"
                        >
                            <option value="all">Все статусы</option>
                            {Object.entries(ORDER_STATUSES).map(([key, { label }]) => (
                                <option key={key} value={key}>{label}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* Таблица заказов */}
            <div className="flex-1 overflow-auto p-6">
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-gray-50 border-b border-gray-200">
                                <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">№ Заказа</th>
                                <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Дата</th>
                                <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Компания</th>
                                <th className="text-right px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Сумма</th>
                                <th className="text-center px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Статус</th>
                                <th className="text-center px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Счёт</th>
                                <th className="text-center px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider w-24">Действия</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {paginatedOrders.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center">
                                        <ShoppingCart className="mx-auto mb-4 text-gray-300" size={48} />
                                        <p className="text-gray-500">
                                            {search || selectedStatus !== 'all'
                                                ? 'Заказы не найдены'
                                                : 'Нет заказов. Заказы создаются из сделок.'
                                            }
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                paginatedOrders.map(order => (
                                    <React.Fragment key={order.id}>
                                        <tr
                                            className={`hover:bg-gray-50 transition-colors cursor-pointer ${expandedOrder === order.id ? 'bg-blue-50' : ''}`}
                                            onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
                                        >
                                            <td className="px-6 py-4">
                                                <span className="font-semibold text-slate-800">
                                                    {order.order_number}
                                                </span>
                                                {order.moysklad_id && (
                                                    <span className="ml-2 px-1.5 py-0.5 bg-green-100 text-green-700 text-xs rounded" title="Синхронизирован с МойСклад">
                                                        MS
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="text-sm text-gray-600">
                                                    {formatDate(order.created_at)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                {order.company ? (
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onOpenCompany?.(order.company.id);
                                                        }}
                                                        className="flex items-center gap-2 text-blue-600 hover:text-blue-800 transition"
                                                    >
                                                        <Building2 size={16} />
                                                        {order.company.name}
                                                    </button>
                                                ) : (
                                                    <span className="text-gray-400">—</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <span className="font-semibold text-slate-800">
                                                    {formatPrice(order.total_amount)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <select
                                                    value={order.status}
                                                    onChange={(e) => {
                                                        e.stopPropagation();
                                                        handleStatusChange(order.id, e.target.value);
                                                    }}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className={`px-3 py-1.5 rounded-full text-xs font-semibold text-white cursor-pointer border-0 ${ORDER_STATUSES[order.status]?.color || 'bg-gray-500'}`}
                                                >
                                                    {Object.entries(ORDER_STATUSES).map(([key, { label }]) => (
                                                        <option key={key} value={key} className="text-black bg-white">{label}</option>
                                                    ))}
                                                </select>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                {order.invoice ? (
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onOpenDocument?.(order.invoice.id);
                                                        }}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-lg text-sm font-medium hover:bg-emerald-200 transition"
                                                    >
                                                        <FileText size={14} />
                                                        {order.invoice.number}
                                                    </button>
                                                ) : (
                                                    <span className="text-gray-400">—</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center justify-center gap-1">
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            console.log('[OrdersView] Клик по карандашу, order:', order);
                                                            setEditingOrder(order);
                                                        }}
                                                        className="p-2 hover:bg-orange-50 rounded-lg text-gray-400 hover:text-orange-600 transition"
                                                        title="Редактировать позиции"
                                                    >
                                                        <Edit2 size={18} />
                                                    </button>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setExpandedOrder(expandedOrder === order.id ? null : order.id);
                                                        }}
                                                        className="p-2 hover:bg-blue-50 rounded-lg text-gray-400 hover:text-blue-600 transition"
                                                        title="Развернуть"
                                                    >
                                                        <Eye size={18} />
                                                    </button>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleDelete(order);
                                                        }}
                                                        className="p-2 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-600 transition"
                                                        title="Удалить"
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>

                                        {/* Развёрнутые детали заказа */}
                                        {expandedOrder === order.id && order.items?.length > 0 && (
                                            <tr>
                                                <td colSpan={7} className="bg-gray-50 px-6 py-4">
                                                    <div className="text-sm font-semibold text-gray-700 mb-2">Позиции заказа:</div>
                                                    <table className="w-full text-sm">
                                                        <thead>
                                                            <tr className="text-gray-500 text-xs">
                                                                <th className="text-left py-2">Товар</th>
                                                                <th className="text-center py-2">Кол-во</th>
                                                                <th className="text-right py-2">Цена</th>
                                                                <th className="text-right py-2">Скидка</th>
                                                                <th className="text-right py-2">Сумма</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {order.items.map(item => (
                                                                <tr key={item.id} className="border-t border-gray-200">
                                                                    <td className="py-2 text-slate-800">{item.name || item.product?.name || '—'}</td>
                                                                    <td className="py-2 text-center text-gray-600">{item.quantity}</td>
                                                                    <td className="py-2 text-right text-gray-600">{formatPrice(item.price)}</td>
                                                                    <td className="py-2 text-right text-gray-600">{item.discount || 0}%</td>
                                                                    <td className="py-2 text-right font-semibold text-slate-800">{formatPrice(item.total)}</td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Пагинация */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between mt-4 px-2">
                        <span className="text-sm text-gray-500">
                            Показано {(currentPage - 1) * ITEMS_PER_PAGE + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, filteredOrders.length)} из {filteredOrders.length}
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

            {/* Модальное окно редактирования заказа */}
            {editingOrder && (
                <OrderModal
                    isOpen={true}
                    onClose={() => setEditingOrder(null)}
                    order={editingOrder}
                    onStatusChange={handleStatusChange}
                    onRefresh={fetchOrders}
                />
            )}
        </div>
    );
};

export default OrdersView;
