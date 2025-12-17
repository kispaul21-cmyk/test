import React, { useState, useMemo } from 'react';
import { FileText, Search, Filter, ChevronLeft, ChevronRight, Eye, Trash2, Building2, RefreshCw, ShoppingCart, Download } from 'lucide-react';
import { useDocuments, DOCUMENT_TYPES, DOCUMENT_STATUSES } from '../../hooks/useDocuments';

const ITEMS_PER_PAGE = 20;

const DocumentsView = ({ onOpenOrder, onOpenCompany }) => {
    const { documents, loading, fetchDocuments, updateStatus, deleteDocument } = useDocuments();

    const [search, setSearch] = useState('');
    const [selectedType, setSelectedType] = useState('all');
    const [selectedStatus, setSelectedStatus] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedDocument, setSelectedDocument] = useState(null);

    // Фильтрация документов
    const filteredDocuments = useMemo(() => {
        let result = documents;

        // Поиск
        if (search) {
            const searchLower = search.toLowerCase();
            result = result.filter(d =>
                d.number?.toLowerCase().includes(searchLower) ||
                d.company?.name?.toLowerCase().includes(searchLower)
            );
        }

        // Тип
        if (selectedType !== 'all') {
            result = result.filter(d => d.type === selectedType);
        }

        // Статус
        if (selectedStatus !== 'all') {
            result = result.filter(d => d.status === selectedStatus);
        }

        return result;
    }, [documents, search, selectedType, selectedStatus]);

    // Пагинация
    const totalPages = Math.ceil(filteredDocuments.length / ITEMS_PER_PAGE);
    const paginatedDocuments = filteredDocuments.slice(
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
            year: 'numeric'
        });
    };

    // Удаление документа
    const handleDelete = async (doc) => {
        if (!window.confirm(`Удалить документ "${doc.number}"?`)) {
            return;
        }
        await deleteDocument(doc.id);
    };

    // Смена статуса
    const handleStatusChange = async (docId, newStatus) => {
        await updateStatus(docId, newStatus);
    };

    // Получить иконку типа
    const getTypeIcon = (type) => {
        switch (type) {
            case 'invoice': return <FileText size={16} className="text-blue-500" />;
            case 'act': return <FileText size={16} className="text-green-500" />;
            case 'contract': return <FileText size={16} className="text-purple-500" />;
            default: return <FileText size={16} className="text-gray-500" />;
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
                            <FileText className="text-indigo-500" size={28} />
                            Документы
                        </h1>
                        <p className="text-sm text-gray-500 mt-1">
                            {filteredDocuments.length} документов на сумму {formatPrice(filteredDocuments.reduce((s, d) => s + (d.total_amount || 0), 0))}
                        </p>
                    </div>
                    <button
                        onClick={fetchDocuments}
                        className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium text-sm flex items-center gap-2 transition-all"
                    >
                        <RefreshCw size={18} />
                        Обновить
                    </button>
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

                    {/* Тип */}
                    <div className="relative">
                        <select
                            value={selectedType}
                            onChange={(e) => {
                                setSelectedType(e.target.value);
                                setCurrentPage(1);
                            }}
                            className="px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none cursor-pointer min-w-[150px]"
                        >
                            <option value="all">Все типы</option>
                            {Object.entries(DOCUMENT_TYPES).map(([key, { label }]) => (
                                <option key={key} value={key}>{label}</option>
                            ))}
                        </select>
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
                            {Object.entries(DOCUMENT_STATUSES).map(([key, { label }]) => (
                                <option key={key} value={key}>{label}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* Таблица документов */}
            <div className="flex-1 overflow-auto p-6">
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-gray-50 border-b border-gray-200">
                                <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Тип</th>
                                <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">№ Документа</th>
                                <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Дата</th>
                                <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Компания</th>
                                <th className="text-right px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Сумма</th>
                                <th className="text-center px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Статус</th>
                                <th className="text-center px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Заказ</th>
                                <th className="text-center px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider w-28">Действия</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {paginatedDocuments.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-6 py-12 text-center">
                                        <FileText className="mx-auto mb-4 text-gray-300" size={48} />
                                        <p className="text-gray-500">
                                            {search || selectedType !== 'all' || selectedStatus !== 'all'
                                                ? 'Документы не найдены'
                                                : 'Нет документов. Документы создаются из заказов.'
                                            }
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                paginatedDocuments.map(doc => (
                                    <tr key={doc.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                {getTypeIcon(doc.type)}
                                                <span className="text-sm text-gray-600">
                                                    {DOCUMENT_TYPES[doc.type]?.label || doc.type}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="font-semibold text-slate-800">
                                                {doc.number}
                                            </span>
                                            {doc.moysklad_id && (
                                                <span className="ml-2 px-1.5 py-0.5 bg-green-100 text-green-700 text-xs rounded" title="Синхронизирован с МойСклад">
                                                    MS
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-sm text-gray-600">
                                                {formatDate(doc.created_at)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            {doc.company ? (
                                                <button
                                                    onClick={() => onOpenCompany?.(doc.company.id)}
                                                    className="flex items-center gap-2 text-blue-600 hover:text-blue-800 transition"
                                                >
                                                    <Building2 size={16} />
                                                    {doc.company.name}
                                                </button>
                                            ) : (
                                                <span className="text-gray-400">—</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <span className="font-semibold text-slate-800">
                                                {formatPrice(doc.total_amount)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <select
                                                value={doc.status}
                                                onChange={(e) => handleStatusChange(doc.id, e.target.value)}
                                                className={`px-3 py-1.5 rounded-full text-xs font-semibold text-white cursor-pointer border-0 ${DOCUMENT_STATUSES[doc.status]?.color || 'bg-gray-500'}`}
                                            >
                                                {Object.entries(DOCUMENT_STATUSES).map(([key, { label }]) => (
                                                    <option key={key} value={key} className="text-black bg-white">{label}</option>
                                                ))}
                                            </select>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            {doc.order ? (
                                                <button
                                                    onClick={() => onOpenOrder?.(doc.order.id)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-100 text-orange-700 rounded-lg text-sm font-medium hover:bg-orange-200 transition"
                                                >
                                                    <ShoppingCart size={14} />
                                                    {doc.order.order_number}
                                                </button>
                                            ) : (
                                                <span className="text-gray-400">—</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center justify-center gap-1">
                                                <button
                                                    onClick={() => setSelectedDocument(doc)}
                                                    className="p-2 hover:bg-blue-50 rounded-lg text-gray-400 hover:text-blue-600 transition"
                                                    title="Просмотреть"
                                                >
                                                    <Eye size={18} />
                                                </button>
                                                <button
                                                    className="p-2 hover:bg-green-50 rounded-lg text-gray-400 hover:text-green-600 transition"
                                                    title="Скачать PDF"
                                                    disabled
                                                >
                                                    <Download size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(doc)}
                                                    className="p-2 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-600 transition"
                                                    title="Удалить"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Пагинация */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between mt-4 px-2">
                        <span className="text-sm text-gray-500">
                            Показано {(currentPage - 1) * ITEMS_PER_PAGE + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, filteredDocuments.length)} из {filteredDocuments.length}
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

            {/* Модальное окно просмотра документа */}
            {selectedDocument && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setSelectedDocument(null)}>
                    <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden" onClick={e => e.stopPropagation()}>
                        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-bold text-slate-800">{DOCUMENT_TYPES[selectedDocument.type]?.label} {selectedDocument.number}</h2>
                                <p className="text-sm text-gray-500 mt-1">от {formatDate(selectedDocument.created_at)}</p>
                            </div>
                            <button
                                onClick={() => setSelectedDocument(null)}
                                className="p-2 hover:bg-gray-100 rounded-lg transition"
                            >
                                ×
                            </button>
                        </div>
                        <div className="p-6 overflow-y-auto">
                            <div className="grid grid-cols-2 gap-4 mb-6">
                                <div>
                                    <div className="text-sm text-gray-500">Компания</div>
                                    <div className="font-medium text-slate-800">{selectedDocument.company?.name || '—'}</div>
                                </div>
                                <div>
                                    <div className="text-sm text-gray-500">Статус</div>
                                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold text-white ${DOCUMENT_STATUSES[selectedDocument.status]?.color || 'bg-gray-500'}`}>
                                        {DOCUMENT_STATUSES[selectedDocument.status]?.label}
                                    </span>
                                </div>
                                <div>
                                    <div className="text-sm text-gray-500">Сумма</div>
                                    <div className="text-2xl font-bold text-slate-800">{formatPrice(selectedDocument.total_amount)}</div>
                                </div>
                                {selectedDocument.order && (
                                    <div>
                                        <div className="text-sm text-gray-500">Заказ</div>
                                        <div className="font-medium text-blue-600">{selectedDocument.order.order_number}</div>
                                    </div>
                                )}
                            </div>

                            {selectedDocument.moysklad_id && (
                                <div className="p-4 bg-green-50 rounded-xl mb-4">
                                    <div className="flex items-center gap-2 text-green-700">
                                        <span className="px-2 py-0.5 bg-green-200 rounded text-xs font-semibold">МойСклад</span>
                                        <span className="text-sm">Синхронизирован</span>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
                            <button
                                onClick={() => setSelectedDocument(null)}
                                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition"
                            >
                                Закрыть
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DocumentsView;
