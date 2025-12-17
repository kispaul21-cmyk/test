import { useState, useMemo } from 'react';
import { XCircle, Search, RotateCcw, MessageSquare } from 'lucide-react';

const LostDealsView = ({
    deals = [],
    stages = [],
    employees = [],
    onRestoreDeal,
    onSelectDeal,
    currentEmployee = null
}) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [filterStage, setFilterStage] = useState('');

    // Проверка роли — админ или руководитель видит всех, остальные только себя
    const isAdmin = currentEmployee?.role === 'admin' || currentEmployee?.role === 'head_of_sales';

    // Для не-админов автоматически фильтруем по текущему сотруднику
    const [filterEmployee, setFilterEmployee] = useState(() => {
        if (!isAdmin && currentEmployee?.id) {
            return String(currentEmployee.id);
        }
        return '';
    });
    const [sortBy, setSortBy] = useState('date'); // date, sum, name

    // Форматирование суммы
    const formatSum = (value) => {
        if (!value) return '—';
        return new Intl.NumberFormat('ru-RU', {
            style: 'currency',
            currency: 'RUB',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(value);
    };

    // Форматирование даты
    const formatDate = (dateStr) => {
        if (!dateStr) return '—';
        const date = new Date(dateStr);
        return date.toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: '2-digit'
        });
    };

    // Получить имя сотрудника
    const getEmployeeName = (employeeId) => {
        if (!employeeId) return '—';
        const emp = employees.find(e => e.id === employeeId);
        return emp ? `${emp.first_name} ${emp.last_name?.[0] || ''}.` : '—';
    };

    // Получить название этапа
    const getStageName = (stageId) => {
        if (!stageId) return '—';
        const stage = stages.find(s => s.id === stageId);
        return stage?.name || '—';
    };

    // Фильтрация и сортировка
    const filteredDeals = useMemo(() => {
        let result = [...deals];

        // Поиск по названию
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            result = result.filter(d =>
                d.title?.toLowerCase().includes(query) ||
                d.company_name?.toLowerCase().includes(query)
            );
        }

        // Фильтр по сотруднику
        if (filterEmployee) {
            result = result.filter(d =>
                String(d.lost_by) === filterEmployee ||
                String(d.responsible_id) === filterEmployee
            );
        }

        // Фильтр по предыдущему этапу
        if (filterStage) {
            result = result.filter(d => String(d.previous_stage) === filterStage);
        }

        // Сортировка
        result.sort((a, b) => {
            if (sortBy === 'date') {
                return new Date(b.lost_at || b.updated_at || 0) - new Date(a.lost_at || a.updated_at || 0);
            }
            if (sortBy === 'sum') {
                return (b.value || 0) - (a.value || 0);
            }
            if (sortBy === 'name') {
                return (a.title || '').localeCompare(b.title || '');
            }
            return 0;
        });

        return result;
    }, [deals, searchQuery, filterEmployee, filterStage, sortBy]);

    // Общая сумма
    const totalSum = filteredDeals.reduce((sum, d) => sum + (d.value || 0), 0);

    // Сотрудники для фильтра — показываем всех активных
    const uniqueEmployees = useMemo(() => {
        return employees.filter(e => e.status === 'active' || !e.status);
    }, [employees]);

    // Уникальные этапы для фильтра (предыдущие)
    const uniqueStages = useMemo(() => {
        const ids = new Set();
        deals.forEach(d => {
            if (d.previous_stage) ids.add(d.previous_stage);
        });
        return stages.filter(s => ids.has(s.id) && !s.is_substage);
    }, [deals, stages]);

    return (
        <div className="flex-1 flex flex-col bg-white overflow-hidden">
            {/* Header — выровнено с левой панелью */}
            <div className="border-b border-gray-100">
                {/* Заголовок — h-12 как табы слева */}
                <div className="h-12 flex items-center px-4 gap-3">
                    <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center">
                        <XCircle size={16} className="text-red-400" />
                    </div>
                    <div className="flex-1">
                        <span className="font-bold text-slate-800">Проигранные сделки</span>
                        <span className="ml-2 text-sm text-gray-500">
                            {filteredDeals.length} на {formatSum(totalSum)}
                        </span>
                    </div>
                </div>

                {/* Поиск и фильтры — h-10 как поиск слева */}
                <div className="h-10 flex items-center px-4 gap-2 border-t border-gray-100">
                    {/* Поиск */}
                    <div className="flex-1 flex items-center gap-2">
                        <Search size={16} className="text-gray-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Поиск..."
                            className="flex-1 outline-none text-sm"
                        />
                    </div>

                    {/* Фильтр по сотруднику — только для админа */}
                    {isAdmin ? (
                        <select
                            value={filterEmployee}
                            onChange={(e) => setFilterEmployee(e.target.value)}
                            className="px-2 py-1 bg-gray-50 border border-gray-200 rounded text-xs outline-none"
                        >
                            <option value="">Все</option>
                            {uniqueEmployees.map(emp => (
                                <option key={emp.id} value={emp.id}>
                                    {emp.first_name} {emp.last_name?.[0] || ''}.
                                </option>
                            ))}
                        </select>
                    ) : (
                        <div className="px-2 py-1 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                            Мои
                        </div>
                    )}

                    {/* Фильтр по этапу */}
                    {uniqueStages.length > 0 && (
                        <select
                            value={filterStage}
                            onChange={(e) => setFilterStage(e.target.value)}
                            className="px-2 py-1 bg-gray-50 border border-gray-200 rounded text-xs outline-none"
                        >
                            <option value="">Все этапы</option>
                            {uniqueStages.map(stage => (
                                <option key={stage.id} value={stage.id}>
                                    {stage.name}
                                </option>
                            ))}
                        </select>
                    )}

                    {/* Сортировка */}
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="px-2 py-1 bg-gray-50 border border-gray-200 rounded text-xs outline-none"
                    >
                        <option value="date">По дате</option>
                        <option value="sum">По сумме</option>
                        <option value="name">По названию</option>
                    </select>
                </div>
            </div>

            {/* Таблица */}
            <div className="flex-1 overflow-auto bg-gray-50">
                {filteredDeals.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-gray-400">
                        <XCircle size={48} className="mb-3 opacity-30" />
                        <p className="text-lg font-medium">Нет проигранных сделок</p>
                        <p className="text-sm">Сделки попадают сюда при переносе в этап "Проиграно"</p>
                    </div>
                ) : (
                    <div className="p-4">
                        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                            <table className="w-full">
                                <thead>
                                    <tr className="bg-gray-50 border-b border-gray-200">
                                        <th className="text-left px-4 py-3 text-xs font-bold text-gray-500 uppercase">Сделка</th>
                                        <th className="text-right px-4 py-3 text-xs font-bold text-gray-500 uppercase">Сумма</th>
                                        <th className="text-left px-4 py-3 text-xs font-bold text-gray-500 uppercase">Ответственный</th>
                                        <th className="text-left px-4 py-3 text-xs font-bold text-gray-500 uppercase">Был на этапе</th>
                                        <th className="text-left px-4 py-3 text-xs font-bold text-gray-500 uppercase">Дата</th>
                                        <th className="text-center px-4 py-3 text-xs font-bold text-gray-500 uppercase">Действия</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredDeals.map(deal => (
                                        <tr
                                            key={deal.id}
                                            className="border-b border-gray-100 hover:bg-gray-50 transition"
                                        >
                                            <td className="px-4 py-3">
                                                <div className="font-medium text-slate-800">{deal.title || 'Без названия'}</div>
                                                {deal.company_name && (
                                                    <div className="text-xs text-gray-500">{deal.company_name}</div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <span className="font-medium text-slate-700">{formatSum(deal.value)}</span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="text-sm text-gray-600">
                                                    {getEmployeeName(deal.lost_by || deal.responsible_id)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="text-sm text-gray-600">
                                                    {getStageName(deal.previous_stage)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="text-sm text-gray-500">
                                                    {formatDate(deal.lost_at || deal.updated_at)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-center gap-1">
                                                    {/* Кнопка "Открыть в чате" */}
                                                    <button
                                                        onClick={() => onSelectDeal && onSelectDeal(deal)}
                                                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                                        title="Открыть в чате"
                                                    >
                                                        <MessageSquare size={16} />
                                                    </button>
                                                    {/* Кнопка "Восстановить" */}
                                                    <button
                                                        onClick={() => onRestoreDeal && onRestoreDeal(deal)}
                                                        className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition"
                                                        title="Восстановить сделку"
                                                    >
                                                        <RotateCcw size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default LostDealsView;
