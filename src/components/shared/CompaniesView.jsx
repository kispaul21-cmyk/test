import { useState, useMemo } from 'react';
import { Plus, Building2, Users, Truck, Search, X, User, UserX, Sparkles, AlertCircle, CheckCircle, ShoppingCart, Banknote, ChevronDown, ChevronRight, LayoutGrid, List, MapPin } from 'lucide-react';
import SyncStatusBadge from './SyncStatusBadge';
import { supabase } from '../../supabase';
import { MoySkladAdapter } from '../../services/integrations/MoySkladAdapter';
import toast from 'react-hot-toast';
import { CLIENT_SOURCES, CLIENT_STAGES, TAX_TYPES, getSourceLabel, getStageInfo } from '../../constants/companies';

// Группы фильтров
const FILTER_GROUPS = {
    status: {
        title: 'Статус',
        filters: [
            { id: 'my_clients', label: 'Мои клиенты', icon: User },
            { id: 'no_responsible', label: 'Без ответственного', icon: UserX },
            { id: 'new', label: 'Новые', icon: Sparkles },
            { id: 'overdue', label: 'Просрочен контакт', icon: AlertCircle },
            { id: 'no_tasks', label: 'Нет задач', icon: CheckCircle },
            { id: 'active_orders', label: 'Есть заказы', icon: ShoppingCart },
            { id: 'has_debt', label: 'Есть долг', icon: Banknote },
        ]
    },
    source: {
        title: 'Источник',
        filters: CLIENT_SOURCES.map(s => ({ id: `source_${s.id}`, label: s.label, sourceId: s.id }))
    },
    stage: {
        title: 'Стадия клиента',
        filters: CLIENT_STAGES.map(s => ({ id: `stage_${s.id}`, label: s.label, stageId: s.id, color: s.color }))
    },
    tax: {
        title: 'Налогообложение',
        filters: TAX_TYPES.map(t => ({ id: `tax_${t.id}`, label: t.label, taxId: t.id }))
    }
};

const CompaniesView = ({ companies, onOpenCard }) => {
    const [activeTab, setActiveTab] = useState('customers');
    const [searchQuery, setSearchQuery] = useState('');
    const [activeFilters, setActiveFilters] = useState([]);
    const [viewMode, setViewMode] = useState('table'); // 'cards' | 'table'
    const [expandedGroups, setExpandedGroups] = useState(['status']); // Какие группы раскрыты
    const [cityFilter, setCityFilter] = useState('');
    const [regionFilter, setRegionFilter] = useState('');

    // Переключение группы фильтров
    const toggleGroup = (groupKey) => {
        setExpandedGroups(prev =>
            prev.includes(groupKey)
                ? prev.filter(g => g !== groupKey)
                : [...prev, groupKey]
        );
    };

    // Переключение фильтра
    const toggleFilter = (filterId) => {
        setActiveFilters(prev =>
            prev.includes(filterId)
                ? prev.filter(f => f !== filterId)
                : [...prev, filterId]
        );
    };

    // Фильтрация компаний
    const filteredCompanies = useMemo(() => {
        let result = companies;

        // По типу (вкладки)
        if (activeTab === 'customers') result = result.filter(c => c.is_customer);
        else if (activeTab === 'suppliers') result = result.filter(c => c.is_supplier);

        // По поиску
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            result = result.filter(c =>
                c.name?.toLowerCase().includes(q) ||
                c.inn?.includes(q) ||
                c.phone?.includes(q) ||
                c.city?.toLowerCase().includes(q)
            );
        }

        // Фильтр по географии
        if (cityFilter.trim()) {
            const q = cityFilter.toLowerCase();
            result = result.filter(c => c.city?.toLowerCase().includes(q));
        }
        if (regionFilter.trim()) {
            const q = regionFilter.toLowerCase();
            result = result.filter(c => c.region?.toLowerCase().includes(q));
        }

        // Расширенные фильтры (только для клиентов)
        if (activeTab === 'customers' && activeFilters.length > 0) {
            // Статусные фильтры
            if (activeFilters.includes('my_clients')) result = result.filter(c => c.has_my_deals);
            if (activeFilters.includes('no_responsible')) result = result.filter(c => c.has_unassigned);
            if (activeFilters.includes('new')) result = result.filter(c => c.deals_count === 0);
            if (activeFilters.includes('overdue')) result = result.filter(c => c.has_overdue_tasks);
            if (activeFilters.includes('no_tasks')) result = result.filter(c => c.has_no_tasks);
            if (activeFilters.includes('active_orders')) result = result.filter(c => c.has_active_orders);
            if (activeFilters.includes('has_debt')) result = result.filter(c => c.total_debt > 0);

            // Фильтры по источнику
            const sourceFilters = activeFilters.filter(f => f.startsWith('source_'));
            if (sourceFilters.length > 0) {
                const sourceIds = sourceFilters.map(f => f.replace('source_', ''));
                result = result.filter(c => sourceIds.includes(c.source));
            }

            // Фильтры по стадии
            const stageFilters = activeFilters.filter(f => f.startsWith('stage_'));
            if (stageFilters.length > 0) {
                const stageIds = stageFilters.map(f => f.replace('stage_', ''));
                result = result.filter(c => stageIds.includes(c.client_stage || 'potential'));
            }

            // Фильтры по налогообложению
            const taxFilters = activeFilters.filter(f => f.startsWith('tax_'));
            if (taxFilters.length > 0) {
                const taxIds = taxFilters.map(f => f.replace('tax_', ''));
                result = result.filter(c => taxIds.includes(c.tax_type || 'vat_22'));
            }
        }

        return result;
    }, [companies, activeTab, searchQuery, activeFilters, cityFilter, regionFilter]);

    // Подсчёт для бейджей
    const counts = useMemo(() => ({
        customers: companies.filter(c => c.is_customer).length,
        suppliers: companies.filter(c => c.is_supplier).length,
        all: companies.length
    }), [companies]);

    // Синхронизация с МойСклад
    const handleSync = async () => {
        const adapter = new MoySkladAdapter(supabase);
        try {
            toast.loading('Синхронизация контрагентов...', { id: 'sync-counterparties' });
            const stats = await adapter.syncCounterparties();
            toast.success(
                <div>
                    <div className="font-semibold">Синхронизация завершена</div>
                    <div className="text-sm opacity-80">
                        Синхронизировано: {stats.synced}, Ошибок: {stats.failed}
                    </div>
                </div>,
                { id: 'sync-counterparties', duration: 4000 }
            );
        } catch (error) {
            toast.error(`Ошибка синхронизации: ${error.message}`, { id: 'sync-counterparties' });
        }
    };

    // Сброс всех фильтров
    const resetAllFilters = () => {
        setActiveFilters([]);
        setCityFilter('');
        setRegionFilter('');
    };

    const hasAnyFilter = activeFilters.length > 0 || cityFilter || regionFilter;

    // Рендер секции фильтров
    const renderFilterGroup = (groupKey, group) => {
        const isExpanded = expandedGroups.includes(groupKey);
        const activeCount = group.filters.filter(f => activeFilters.includes(f.id)).length;

        return (
            <div key={groupKey} className="border-b border-gray-100 last:border-0">
                <button
                    onClick={() => toggleGroup(groupKey)}
                    className="w-full flex items-center justify-between p-3 hover:bg-gray-50 transition"
                >
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-gray-700">{group.title}</span>
                        {activeCount > 0 && (
                            <span className="bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded-full font-bold">
                                {activeCount}
                            </span>
                        )}
                    </div>
                    {isExpanded ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
                </button>

                {isExpanded && (
                    <div className="px-3 pb-3 space-y-1">
                        {group.filters.map(f => {
                            const Icon = f.icon;
                            const isActive = activeFilters.includes(f.id);
                            return (
                                <label
                                    key={f.id}
                                    className={`flex items-center gap-2.5 p-2 rounded-lg cursor-pointer transition ${
                                        isActive ? 'bg-blue-50' : 'hover:bg-gray-50'
                                    }`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={isActive}
                                        onChange={() => toggleFilter(f.id)}
                                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                    />
                                    {Icon && <Icon size={14} className={isActive ? 'text-blue-600' : 'text-gray-400'} />}
                                    {f.color && (
                                        <span className={`w-2.5 h-2.5 rounded-full`} style={{ backgroundColor: f.color === 'gray' ? '#9ca3af' : f.color === 'green' ? '#22c55e' : f.color === 'purple' ? '#a855f7' : f.color === 'red' ? '#ef4444' : f.color }}></span>
                                    )}
                                    <span className={`text-sm ${isActive ? 'text-blue-700 font-medium' : 'text-gray-600'}`}>
                                        {f.label}
                                    </span>
                                </label>
                            );
                        })}
                    </div>
                )}
            </div>
        );
    };

    // Рендер карточки компании
    const renderCompanyCard = (c) => {
        const stageInfo = getStageInfo(c.client_stage);
        return (
            <div
                key={c.id}
                onClick={() => onOpenCard(c.id)}
                className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition cursor-pointer group"
            >
                <div className="flex justify-between items-start mb-2">
                    <div className="font-bold text-lg text-slate-800 line-clamp-1">{c.name}</div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                        {c.moysklad_id && (
                            <span className="px-1.5 py-0.5 bg-green-100 text-green-700 text-xs rounded font-medium" title="Синхронизирован с МойСклад">
                                MS
                            </span>
                        )}
                        <div className="w-8 h-8 bg-gray-50 rounded-full flex items-center justify-center text-gray-400 group-hover:text-blue-600 group-hover:bg-blue-50 transition">
                            <Building2 size={16} />
                        </div>
                    </div>
                </div>

                <div className="text-sm text-gray-500">ИНН: {c.inn || '-'}</div>
                <div className="text-sm text-gray-500 mt-1">{c.phone || 'Нет телефона'}</div>

                {/* Город */}
                {c.city && (
                    <div className="text-sm text-gray-500 mt-1 flex items-center gap-1">
                        <MapPin size={12} />
                        {c.city}
                    </div>
                )}

                {/* Бейджи */}
                <div className="flex flex-wrap gap-1.5 mt-3">
                    {c.is_supplier && (
                        <span className="px-2 py-0.5 bg-orange-50 text-orange-600 text-xs rounded-full font-medium">
                            Поставщик
                        </span>
                    )}
                    {c.is_customer && stageInfo && (
                        <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${stageInfo.bgClass} ${stageInfo.textClass}`}>
                            {stageInfo.label}
                        </span>
                    )}
                    {c.deals_count > 0 && (
                        <span className="px-2 py-0.5 bg-green-50 text-green-600 text-xs rounded-full font-medium">
                            {c.deals_count} {c.deals_count === 1 ? 'сделка' : c.deals_count < 5 ? 'сделки' : 'сделок'}
                        </span>
                    )}
                    {c.total_debt > 0 && (
                        <span className="px-2 py-0.5 bg-red-50 text-red-600 text-xs rounded-full font-medium">
                            Долг: {Number(c.total_debt).toLocaleString('ru-RU')} ₽
                        </span>
                    )}
                </div>
            </div>
        );
    };

    // Рендер таблицы компаний
    const renderCompaniesTable = () => (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full">
                    <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                            <th className="text-left px-4 py-3 text-xs font-bold text-gray-500 uppercase">Название</th>
                            <th className="text-left px-4 py-3 text-xs font-bold text-gray-500 uppercase">ИНН</th>
                            <th className="text-left px-4 py-3 text-xs font-bold text-gray-500 uppercase">Телефон</th>
                            <th className="text-left px-4 py-3 text-xs font-bold text-gray-500 uppercase">Город</th>
                            <th className="text-left px-4 py-3 text-xs font-bold text-gray-500 uppercase">Источник</th>
                            <th className="text-left px-4 py-3 text-xs font-bold text-gray-500 uppercase">Стадия</th>
                            <th className="text-center px-4 py-3 text-xs font-bold text-gray-500 uppercase">Сделок</th>
                            <th className="text-right px-4 py-3 text-xs font-bold text-gray-500 uppercase">Долг</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {filteredCompanies.map(c => {
                            const stageInfo = getStageInfo(c.client_stage);
                            return (
                                <tr
                                    key={c.id}
                                    onClick={() => onOpenCard(c.id)}
                                    className="hover:bg-blue-50/50 cursor-pointer transition"
                                >
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <div className="font-semibold text-slate-800">{c.name}</div>
                                            {c.moysklad_id && (
                                                <span className="px-1 py-0.5 bg-green-100 text-green-700 text-[10px] rounded font-medium">MS</span>
                                            )}
                                        </div>
                                        {c.is_supplier && (
                                        <div className="flex gap-1 mt-1">
                                            <span className="px-1.5 py-0.5 bg-orange-100 text-orange-600 text-[10px] rounded font-medium">Поставщик</span>
                                        </div>
                                    )}
                                    </td>
                                    <td className="px-4 py-3 text-sm text-gray-600 font-mono">{c.inn || '-'}</td>
                                    <td className="px-4 py-3 text-sm text-gray-600">{c.phone || '-'}</td>
                                    <td className="px-4 py-3 text-sm text-gray-600">{c.city || '-'}</td>
                                    <td className="px-4 py-3 text-sm text-gray-600">{getSourceLabel(c.source)}</td>
                                    <td className="px-4 py-3">
                                        {c.is_customer && (
                                            <span className={`inline-block px-2 py-0.5 text-xs rounded-full font-medium ${stageInfo.bgClass} ${stageInfo.textClass}`}>
                                                {stageInfo.label}
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        {c.deals_count > 0 ? (
                                            <span className="inline-block px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full font-semibold">
                                                {c.deals_count}
                                            </span>
                                        ) : (
                                            <span className="text-gray-400 text-sm">-</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        {c.total_debt > 0 ? (
                                            <span className="text-red-600 font-semibold text-sm">
                                                {Number(c.total_debt).toLocaleString('ru-RU')} ₽
                                            </span>
                                        ) : (
                                            <span className="text-gray-400 text-sm">-</span>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            {filteredCompanies.length === 0 && (
                <div className="text-center py-12 text-gray-400">
                    Нет компаний по заданным фильтрам
                </div>
            )}
        </div>
    );

    return (
        <div className="flex-1 bg-gray-50 p-8 overflow-y-auto">
            {/* Шапка */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-6">
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                        <Building2 className="text-purple-600" size={28} />
                        Компании
                    </h1>

                    {/* Вкладки */}
                    <div className="flex gap-2">
                        <button
                            onClick={() => setActiveTab('customers')}
                            className={`flex items-center gap-3 px-6 py-3 rounded-2xl font-semibold transition-all ${
                                activeTab === 'customers'
                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-200'
                                    : 'bg-white text-slate-600 border border-slate-200 hover:border-blue-300 hover:text-blue-600'
                            }`}
                        >
                            <Users size={20} />
                            Клиенты
                            <span className={`px-2.5 py-1 rounded-full text-sm font-bold ${
                                activeTab === 'customers' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                            }`}>
                                {counts.customers}
                            </span>
                        </button>
                        <button
                            onClick={() => setActiveTab('suppliers')}
                            className={`flex items-center gap-3 px-6 py-3 rounded-2xl font-semibold transition-all ${
                                activeTab === 'suppliers'
                                    ? 'bg-orange-500 text-white shadow-lg shadow-orange-200'
                                    : 'bg-white text-slate-600 border border-slate-200 hover:border-orange-300 hover:text-orange-600'
                            }`}
                        >
                            <Truck size={20} />
                            Поставщики
                            <span className={`px-2.5 py-1 rounded-full text-sm font-bold ${
                                activeTab === 'suppliers' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                            }`}>
                                {counts.suppliers}
                            </span>
                        </button>
                        <button
                            onClick={() => setActiveTab('all')}
                            className={`flex items-center gap-3 px-6 py-3 rounded-2xl font-semibold transition-all ${
                                activeTab === 'all'
                                    ? 'bg-slate-700 text-white shadow-lg shadow-slate-300'
                                    : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-400 hover:text-slate-800'
                            }`}
                        >
                            <Building2 size={20} />
                            Все
                            <span className={`px-2.5 py-1 rounded-full text-sm font-bold ${
                                activeTab === 'all' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                            }`}>
                                {counts.all}
                            </span>
                        </button>
                    </div>
                </div>

                {/* Правая часть */}
                <div className="flex items-center gap-4">
                    <SyncStatusBadge entityType="counterparties" onSync={handleSync} />
                    <button
                        onClick={() => onOpenCard(null)}
                        className="bg-blue-600 text-white px-5 py-3 rounded-xl font-semibold flex items-center gap-2 hover:bg-blue-700 transition shadow-lg shadow-blue-200"
                    >
                        <Plus size={18} /> Добавить
                    </button>
                </div>
            </div>

            {/* Поиск + переключатель вида */}
            <div className="flex items-center gap-4 mb-6">
                <div className="relative flex-1">
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                        type="text"
                        placeholder="Поиск по названию, ИНН, телефону, городу..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="w-full pl-14 pr-12 py-4 bg-white border border-gray-200 rounded-2xl text-base focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-sm"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery('')}
                            className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-gray-700 transition"
                        >
                            <X size={18} />
                        </button>
                    )}
                </div>

                {/* Переключатель вида */}
                <div className="flex bg-gray-100 rounded-xl p-1">
                    <button
                        onClick={() => setViewMode('cards')}
                        className={`p-2.5 rounded-lg transition ${
                            viewMode === 'cards'
                                ? 'bg-white text-blue-600 shadow-sm'
                                : 'text-gray-500 hover:text-gray-700'
                        }`}
                        title="Карточки"
                    >
                        <LayoutGrid size={20} />
                    </button>
                    <button
                        onClick={() => setViewMode('table')}
                        className={`p-2.5 rounded-lg transition ${
                            viewMode === 'table'
                                ? 'bg-white text-blue-600 shadow-sm'
                                : 'text-gray-500 hover:text-gray-700'
                        }`}
                        title="Таблица"
                    >
                        <List size={20} />
                    </button>
                </div>
            </div>

            {/* Основной контент */}
            <div className="flex gap-6">
                {/* Панель фильтров (только для Клиентов) */}
                {activeTab === 'customers' && (
                    <div className="w-64 flex-shrink-0">
                        <div className="bg-white rounded-2xl border border-gray-200 sticky top-8 overflow-hidden">
                            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                                <h3 className="text-sm font-bold text-gray-800">Фильтры</h3>
                                {hasAnyFilter && (
                                    <button
                                        onClick={resetAllFilters}
                                        className="text-xs text-red-600 hover:text-red-700 font-medium"
                                    >
                                        Сбросить
                                    </button>
                                )}
                            </div>

                            {/* Группы фильтров */}
                            {Object.entries(FILTER_GROUPS).map(([key, group]) => renderFilterGroup(key, group))}

                            {/* Фильтр по географии */}
                            <div className="border-t border-gray-100">
                                <button
                                    onClick={() => toggleGroup('geography')}
                                    className="w-full flex items-center justify-between p-3 hover:bg-gray-50 transition"
                                >
                                    <span className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                                        <MapPin size={14} className="text-gray-400" />
                                        География
                                    </span>
                                    {expandedGroups.includes('geography') ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
                                </button>

                                {expandedGroups.includes('geography') && (
                                    <div className="px-3 pb-3 space-y-2">
                                        <input
                                            type="text"
                                            placeholder="Город"
                                            value={cityFilter}
                                            onChange={e => setCityFilter(e.target.value)}
                                            className="w-full px-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500"
                                        />
                                        <input
                                            type="text"
                                            placeholder="Регион"
                                            value={regionFilter}
                                            onChange={e => setRegionFilter(e.target.value)}
                                            className="w-full px-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500"
                                        />
                                    </div>
                                )}
                            </div>

                            {/* Счётчик результатов */}
                            <div className="p-4 bg-gray-50 border-t border-gray-100">
                                <div className="text-sm text-gray-500">
                                    Найдено: <span className="font-bold text-gray-800">{filteredCompanies.length}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Контент: карточки или таблица */}
                <div className="flex-1">
                    {viewMode === 'cards' ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                            {filteredCompanies.map(c => renderCompanyCard(c))}
                            {filteredCompanies.length === 0 && (
                                <div className="col-span-full text-center py-12 text-gray-400">
                                    Нет компаний по заданным фильтрам
                                </div>
                            )}
                        </div>
                    ) : (
                        renderCompaniesTable()
                    )}
                </div>
            </div>
        </div>
    );
};

export default CompaniesView;
