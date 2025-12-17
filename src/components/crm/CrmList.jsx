import { useState, useEffect } from 'react';
import { Filter, ChevronDown, CheckSquare, Clock, AlertCircle, Minus, Eye } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { getProductTypes } from '../../constants/productTypes';

const CrmList = ({
  currentDeals, setSelectedDeal,
  dealsSearchQuery, stages = [], tasks = [],
  activeStageId, activeStage
}) => {
  const [filterOpen, setFilterOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  const [productTypes, setProductTypes] = useState(() => getProductTypes());

  // Размер карточки: 1 = компакт (50px), 2 = средний (100px), 3 = полный (150px)
  const [cardSize, setCardSize] = useState(() =>
    localStorage.getItem('crmDealCardSize') || '2'
  );

  // Слушаем изменения типов продуктов
  useEffect(() => {
    const handleChange = () => setProductTypes(getProductTypes());
    window.addEventListener('productTypesChanged', handleChange);
    return () => window.removeEventListener('productTypesChanged', handleChange);
  }, []);

  // Получить иконку по имени
  const getIconComponent = (iconName) => {
    return LucideIcons[iconName] || LucideIcons.Package;
  };

  // Получить тип продукта по ID
  const getProductType = (dealType) => {
    return productTypes.find(t => t.id === dealType) || productTypes[0] || { icon: 'Package', color: '#6B7280' };
  };

  // Переключение размера карточки
  const cycleCardSize = () => {
    const next = cardSize === '1' ? '2' : cardSize === '2' ? '3' : '1';
    setCardSize(next);
    localStorage.setItem('crmDealCardSize', next);
  };

  // Получить этап по ID
  const getStageInfo = (stageId) => stages.find(s => s.id === stageId) || null;

  // Текущий этап для отображения в фильтре
  const currentStageInfo = activeStage || (activeStageId ? getStageInfo(activeStageId) : null);

  // Получить ближайшую задачу для сделки
  const getNextTask = (dealId) => {
    // Сравниваем как числа для надёжности
    const dealTasks = tasks.filter(t => Number(t.deal_id) === Number(dealId) && !t.is_done);
    if (dealTasks.length === 0) return null;

    // Сортируем по дате
    const sorted = [...dealTasks].sort((a, b) => {
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      return new Date(a.due_date) - new Date(b.due_date);
    });

    return sorted[0];
  };

  // Проверить, просрочена ли задача
  const isOverdue = (task) => {
    if (!task || !task.due_date) return false;
    return new Date(task.due_date) < new Date();
  };

  // Форматировать дату задачи
  const formatTaskDate = (task) => {
    if (!task || !task.due_date) return '';
    const date = new Date(task.due_date);
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (isOverdue(task)) return 'Просрочено';
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    }
    if (date.toDateString() === tomorrow.toDateString()) return 'Завтра';
    return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  };

  // Форматировать время назад
  const formatTimeAgo = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}м`;
    if (diffHours < 24) return `${diffHours}ч`;
    if (diffDays < 7) return `${diffDays}д`;
    return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  };

  // Расчёт дней в текущем этапе
  const getDaysInStage = (deal) => {
    const date = deal.stage_changed_at || deal.updated_at || deal.created_at;
    if (!date) return 0;
    const diffMs = Date.now() - new Date(date).getTime();
    return Math.floor(diffMs / 86400000);
  };

  // Статус активности по updated_at
  const getActivityStatus = (deal) => {
    const date = deal.updated_at || deal.created_at;
    if (!date) return { color: 'bg-gray-300', text: 'Неизвестно' };
    const diffHours = (Date.now() - new Date(date).getTime()) / 3600000;
    if (diffHours < 24) return { color: 'bg-emerald-500', text: 'Активна' };
    if (diffHours < 72) return { color: 'bg-amber-500', text: `${Math.floor(diffHours / 24)}д назад` };
    return { color: 'bg-red-400', text: 'Без активности' };
  };

  // Получить инициалы из названия компании
  const getInitials = (companyName) => {
    if (!companyName) return '??';
    const words = companyName.replace(/ООО|АО|ЗАО|ОАО|ИП/gi, '').trim().split(' ').filter(w => w);
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return companyName.substring(0, 2).toUpperCase();
  };

  // Генерировать цвет градиента по названию
  const getGradientColor = (name) => {
    const gradients = [
      'from-amber-400 to-orange-500',
      'from-blue-400 to-indigo-500',
      'from-purple-400 to-pink-500',
      'from-emerald-400 to-teal-500',
      'from-sky-400 to-blue-500',
      'from-rose-400 to-red-500',
      'from-violet-400 to-purple-500',
      'from-cyan-400 to-teal-500',
    ];
    const hash = (name || '').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return gradients[hash % gradients.length];
  };

  // Форматировать сумму
  const formatSum = (value) => {
    if (!value) return '';
    if (value >= 1000000) {
      const m = value / 1000000;
      return m % 1 === 0 ? `${m}M` : `${m.toFixed(1)}M`;
    }
    if (value >= 1000) {
      const k = value / 1000;
      return k % 1 === 0 ? `${k}K` : `${k.toFixed(1)}K`;
    }
    return value.toString();
  };

  // Проверка задач для сделки
  const hasDealTasks = (dealId) => tasks.some(t => Number(t.deal_id) === Number(dealId) && !t.is_done);
  const getDealTasksList = (dealId) => tasks.filter(t => Number(t.deal_id) === Number(dealId) && !t.is_done);

  // Фильтрация сделок
  const getFilteredDeals = () => {
    let deals = currentDeals || [];

    // Поиск
    if (dealsSearchQuery) {
      const q = dealsSearchQuery.toLowerCase();
      deals = deals.filter(d =>
        d.title.toLowerCase().includes(q) ||
        (d.company_name && d.company_name.toLowerCase().includes(q))
      );
    }

    // Фильтры
    switch (activeFilter) {
      case 'tasks':
        deals = deals.filter(d => hasDealTasks(d.id));
        break;
      case 'overdue':
        deals = deals.filter(d => {
          const dTasks = getDealTasksList(d.id);
          return dTasks.some(t => t.due_date && new Date(t.due_date) < new Date());
        });
        break;
      case 'today':
        deals = deals.filter(d => {
          const dTasks = getDealTasksList(d.id);
          const today = new Date().toDateString();
          return dTasks.some(t => t.due_date && new Date(t.due_date).toDateString() === today);
        });
        break;
      case 'notasks':
        deals = deals.filter(d => !hasDealTasks(d.id));
        break;
      default:
        break;
    }

    return deals;
  };

  const filteredDeals = getFilteredDeals();

  // Статистика для фильтров
  const filterStats = {
    all: (currentDeals || []).length,
    tasks: (currentDeals || []).filter(d => hasDealTasks(d.id)).length,
    overdue: (currentDeals || []).filter(d => {
      const dTasks = getDealTasksList(d.id);
      return dTasks.some(t => t.due_date && new Date(t.due_date) < new Date());
    }).length,
    today: (currentDeals || []).filter(d => {
      const dTasks = getDealTasksList(d.id);
      const today = new Date().toDateString();
      return dTasks.some(t => t.due_date && new Date(t.due_date).toDateString() === today);
    }).length,
    notasks: (currentDeals || []).filter(d => !hasDealTasks(d.id)).length,
  };

  const filterLabels = {
    all: 'Все',
    tasks: 'С задачами',
    overdue: 'Просрочено',
    today: 'Сегодня',
    notasks: 'Без задач'
  };

  return (
    <div className="w-full h-full flex flex-col bg-white">
      {/* Фильтр по этапу + кнопка фильтра — 50px */}
      <div className="px-3 h-[50px] border-b border-gray-100 flex items-center gap-2 relative flex-shrink-0">
        {currentStageInfo && (
          <>
            <div
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: currentStageInfo.color || '#9CA3AF' }}
            />
            <span className="text-sm font-medium text-slate-700 flex-1 truncate">
              {currentStageInfo.name}
            </span>
          </>
        )}
        {!currentStageInfo && (
          <span className="text-sm font-medium text-slate-700 flex-1">Все сделки</span>
        )}

        {/* Кнопка размера карточки */}
        <button
          onClick={cycleCardSize}
          className={`w-7 h-7 flex items-center justify-center rounded-lg transition-all hover:bg-gray-100 relative ${
            cardSize === '1' ? 'text-blue-500' : cardSize === '2' ? 'text-purple-500' : 'text-emerald-500'
          }`}
          title={`Размер: ${cardSize === '1' ? 'Компактный' : cardSize === '2' ? 'Средний' : 'Полный'}`}
        >
          <Eye size={16} />
          <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-slate-800 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
            {cardSize}
          </span>
        </button>

        {/* Кнопка фильтра */}
        <button
          onClick={() => setFilterOpen(!filterOpen)}
          className="h-7 px-2 flex items-center gap-1.5 text-xs text-gray-500 hover:text-slate-700 hover:bg-gray-100 rounded-lg transition-all"
        >
          <Filter size={14} />
          <span>{filterLabels[activeFilter]}</span>
          <ChevronDown size={12} />
        </button>

        {activeFilter !== 'all' && (
          <button
            onClick={() => setActiveFilter('all')}
            className="text-xs text-gray-400 hover:text-gray-600"
          >
            Сброс
          </button>
        )}

        {/* Dropdown меню */}
        {filterOpen && (
          <div className="absolute top-full right-3 mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
            <FilterOption
              icon={<div className="w-3 h-3 bg-gray-400 rounded" />}
              label="Все сделки"
              count={filterStats.all}
              active={activeFilter === 'all'}
              onClick={() => { setActiveFilter('all'); setFilterOpen(false); }}
            />
            <FilterOption
              icon={<CheckSquare size={12} className="text-purple-500" />}
              label="С задачами"
              count={filterStats.tasks}
              active={activeFilter === 'tasks'}
              onClick={() => { setActiveFilter('tasks'); setFilterOpen(false); }}
              iconBg="bg-purple-100"
            />
            <FilterOption
              icon={<AlertCircle size={12} className="text-red-500" />}
              label="Просрочено"
              count={filterStats.overdue}
              active={activeFilter === 'overdue'}
              onClick={() => { setActiveFilter('overdue'); setFilterOpen(false); }}
              iconBg="bg-red-100"
              badge={filterStats.overdue > 0}
            />
            <FilterOption
              icon={<Clock size={12} className="text-amber-500" />}
              label="Сегодня"
              count={filterStats.today}
              active={activeFilter === 'today'}
              onClick={() => { setActiveFilter('today'); setFilterOpen(false); }}
              iconBg="bg-amber-100"
            />
            <div className="h-px bg-gray-100 my-1" />
            <FilterOption
              icon={<Minus size={12} className="text-gray-400" />}
              label="Без задач"
              count={filterStats.notasks}
              active={activeFilter === 'notasks'}
              onClick={() => { setActiveFilter('notasks'); setFilterOpen(false); }}
              iconBg="bg-gray-100"
            />
          </div>
        )}
      </div>

      {/* Карточки сделок */}
      <div className="flex-1 overflow-y-auto">
        {filteredDeals.length === 0 ? (
          <div className="p-4 text-center text-gray-400 text-sm">
            Сделок не найдено
          </div>
        ) : (
          filteredDeals.map(deal => {
            const stageInfo = getStageInfo(deal.stage);
            const nextTask = getNextTask(deal.id);
            const taskOverdue = isOverdue(nextTask);
            const hasTask = !!nextTask;

            // Высота карточки в зависимости от режима
            const cardHeights = { '1': 'h-[50px]', '2': 'h-[100px]', '3': 'h-[150px]' };

            return (
              <button
                key={deal.id}
                onClick={() => setSelectedDeal(deal)}
                className={`item-row w-full text-left transition-all duration-200 ${cardHeights[cardSize]} overflow-hidden border-b border-gray-100 ${taskOverdue ? 'opacity-60' : ''}`}
                style={{ borderRight: `3px solid ${stageInfo?.color || '#E5E7EB'}` }}
              >
                {/* Режим 1: Компактный — название + компания + сумма */}
                {cardSize === '1' && (
                  <div className="h-full flex flex-col justify-center px-3">
                    {/* Строка 1: Иконка типа + Название + Сумма */}
                    <div className="flex items-center gap-2">
                      {(() => {
                        const pt = getProductType(deal.deal_type);
                        const Icon = getIconComponent(pt.icon);
                        return <Icon size={16} style={{ color: pt.color }} className="flex-shrink-0" />;
                      })()}
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-slate-700 truncate">{deal.title}</div>
                      </div>
                      {(deal.value || deal.amount) && (
                        <span className="text-sm text-slate-700">{formatSum(deal.value || deal.amount)}</span>
                      )}
                    </div>
                    {/* Строка 2: Компания */}
                    <div className="text-sm text-slate-600 truncate pl-6">{deal.company_name || 'Без компании'}</div>
                  </div>
                )}

                {/* Режим 2: Средний — без аватара, компактный */}
                {cardSize === '2' && (
                  <div className="h-full flex flex-col justify-center py-2">
                    {/* Строка 1: Иконка типа + Название + Сумма */}
                    <div className="h-5 flex items-center gap-2 px-3">
                      {(() => {
                        const pt = getProductType(deal.deal_type);
                        const Icon = getIconComponent(pt.icon);
                        return <Icon size={16} style={{ color: pt.color }} className="flex-shrink-0" />;
                      })()}
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-slate-700 truncate">{deal.title}</div>
                      </div>
                      {(deal.value || deal.amount) && (
                        <span className="text-sm text-slate-700">{formatSum(deal.value || deal.amount)}</span>
                      )}
                    </div>

                    {/* Строка 2: Компания + Время */}
                    <div className="h-5 flex items-center gap-2 px-3 pl-9">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-slate-600 truncate">{deal.company_name || 'Без компании'}</div>
                      </div>
                      <span className="text-[10px] text-gray-400">{formatTimeAgo(deal.updated_at || deal.created_at)}</span>
                    </div>

                    {/* Строка 3: Активность + Дней в этапе */}
                    {(() => {
                      const activity = getActivityStatus(deal);
                      const days = getDaysInStage(deal);
                      const isLong = days > 7;
                      return (
                        <div className="h-5 flex items-center gap-2 px-3 pl-9">
                          <div className={`w-2 h-2 rounded-full ${activity.color}`} />
                          <span className="text-sm text-slate-600">{activity.text}</span>
                          <span className="text-slate-300">•</span>
                          <span className={`text-sm ${isLong ? 'text-amber-600' : 'text-slate-600'}`}>
                            {days === 0 ? 'Сегодня' : `${days} дн.`}
                          </span>
                        </div>
                      );
                    })()}

                    {/* Строка 4: Задача */}
                    {hasTask && (
                      <div className={`h-5 flex items-center gap-2 px-3 pl-9 ${taskOverdue ? 'bg-red-50' : 'bg-purple-50'}`}>
                        <div className={`w-3 h-3 rounded border-2 flex-shrink-0 ${taskOverdue ? 'border-red-400' : 'border-purple-400'}`} />
                        <div className={`text-sm truncate flex-1 ${taskOverdue ? 'text-red-700' : 'text-purple-700'}`}>{nextTask.text}</div>
                        <span className={`text-xs ${taskOverdue ? 'text-red-600' : 'text-purple-600'}`}>{formatTaskDate(nextTask)}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Режим 3: Полный — без аватара, компактный */}
                {cardSize === '3' && (
                  <div className="h-full flex flex-col justify-center py-2">
                    {/* Строка 1: Иконка типа + Название + Сумма */}
                    <div className="h-5 flex items-center gap-2 px-3">
                      {(() => {
                        const pt = getProductType(deal.deal_type);
                        const Icon = getIconComponent(pt.icon);
                        return <Icon size={16} style={{ color: pt.color }} className="flex-shrink-0" />;
                      })()}
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-slate-700 truncate">{deal.title}</div>
                      </div>
                      {(deal.value || deal.amount) && (
                        <span className="text-sm text-slate-700">{formatSum(deal.value || deal.amount)}</span>
                      )}
                    </div>

                    {/* Строка 2: Компания + Время */}
                    <div className="h-5 flex items-center gap-2 px-3 pl-9">
                      <div className="flex-1 min-w-0">
                        <div className="text-xs text-slate-600 truncate">{deal.company_name || 'Без компании'}</div>
                      </div>
                      <span className="text-[10px] text-gray-400">{formatTimeAgo(deal.updated_at || deal.created_at)}</span>
                    </div>

                    {/* Строка 3: Активность + Дней в этапе */}
                    {(() => {
                      const activity = getActivityStatus(deal);
                      const days = getDaysInStage(deal);
                      const isLong = days > 7;
                      return (
                        <div className="h-5 flex items-center gap-2 px-3 pl-9">
                          <div className={`w-2 h-2 rounded-full ${activity.color}`} />
                          <span className="text-xs text-slate-500">{activity.text}</span>
                          <span className="text-slate-300">•</span>
                          <span className={`text-xs ${isLong ? 'text-amber-600' : 'text-slate-500'}`}>
                            {days === 0 ? 'Сегодня' : `${days} дн.`}
                          </span>
                        </div>
                      );
                    })()}

                    {/* Строка 4: Задача */}
                    {hasTask && (
                      <div className={`h-5 flex items-center gap-2 px-3 pl-9 ${taskOverdue ? 'bg-red-50' : 'bg-purple-50'}`}>
                        <div className={`w-3 h-3 rounded border-2 flex-shrink-0 ${taskOverdue ? 'border-red-400' : 'border-purple-400'}`} />
                        <div className={`text-xs truncate flex-1 ${taskOverdue ? 'text-red-700' : 'text-purple-700'}`}>{nextTask.text}</div>
                        <span className={`text-[10px] ${taskOverdue ? 'text-red-500' : 'text-purple-500'}`}>{formatTaskDate(nextTask)}</span>
                      </div>
                    )}
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

// Компонент опции фильтра
const FilterOption = ({ icon, label, count, active, onClick, iconBg = 'bg-gray-100', badge = false }) => (
  <button
    onClick={onClick}
    className={`w-full px-3 py-2 text-left text-sm hover:bg-gray-100 flex items-center gap-2 transition-colors ${active ? 'bg-gray-100 text-slate-800' : 'text-slate-700'}`}
  >
    <div className={`w-5 h-5 rounded ${iconBg} flex items-center justify-center`}>
      {icon}
    </div>
    <span className="flex-1">{label}</span>
    {badge ? (
      <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
        {count}
      </span>
    ) : (
      <span className="text-xs text-gray-400">{count}</span>
    )}
  </button>
);

export default CrmList;
