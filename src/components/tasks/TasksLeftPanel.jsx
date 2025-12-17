import React, { useState } from 'react';
import { Search, X, ArrowDownLeft, ArrowUpRight, SlidersHorizontal, CheckSquare, Clock, User, Plus, Trash2, Filter, ChevronDown, ChevronUp, ArrowRight, MessageSquare, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import TaskFilterPopup from './TaskFilterPopup';
import { calculateSubstageProgress } from '../../utils/progressUtils';

const TasksLeftPanel = ({
    tasks,
    deals,
    stages = [],
    currentEmployee,
    updateStage,
    updateSubstage,
    selectedTask,
    setSelectedTask,
    filters,
    setFilters,
    onCreateTask,
    deleteTask,
    onSwitchToDeals
}) => {
    // Tabs: only 'my' (deal tasks) - общие задачи убраны
    const [activeTab, setActiveTab] = useState('my');
    // Direction: 'all', 'incoming', 'outgoing'
    const [direction, setDirection] = useState('all');
    // Search
    const [searchQuery, setSearchQuery] = useState('');
    // Filter popup
    const [showFilterPopup, setShowFilterPopup] = useState(false);
    // Expanded task card
    const [expandedTaskId, setExpandedTaskId] = useState(null);
    // Comment for expanded task
    const [taskComment, setTaskComment] = useState('');

    // Get main stages and substages
    const mainStages = stages.filter(s => !s.is_substage);
    const getSubstages = (stageId) => stages.filter(s => s.is_substage && s.parent_id === stageId);

    // Проверка роли — админ видит всё
    const isAdmin = currentEmployee?.role === 'admin';

    // Проверяем загружен ли сотрудник (для корректной фильтрации)
    const isEmployeeLoaded = !!currentEmployee?.id;

    // Get stages assigned to current employee (direct assignment)
    // Используем String() для безопасного сравнения типов (assigned_to может быть string или number)
    const myDirectStageIds = stages
        .filter(s => s.assigned_to && currentEmployee?.id && String(s.assigned_to) === String(currentEmployee.id))
        .map(s => s.id);

    // Also include parent stages if employee is assigned to any substage
    const myParentStageIds = stages
        .filter(s => s.is_substage && s.assigned_to && currentEmployee?.id && String(s.assigned_to) === String(currentEmployee.id) && s.parent_id)
        .map(s => s.parent_id);

    // Combine: direct assignments + parent stages of assigned substages
    const myStageIds = [...new Set([...myDirectStageIds, ...myParentStageIds])];

    // Имя сотрудника для фильтрации общих задач
    const employeeName = `${currentEmployee?.first_name || ''} ${currentEmployee?.last_name || ''}`.trim();

    // Filter tasks
    // Пока сотрудник не загружен - не показываем задачи
    const filteredTasks = !isEmployeeLoaded ? [] : tasks.filter(task => {
        // Админ видит всё
        if (isAdmin) {
            // Но соблюдаем фильтр табов
            if (activeTab === 'my' && !task.deal_id) return false;
            return true;
        }

        // Для обычного сотрудника:
        // Задачи по сделкам — только на своих этапах
        if (task.deal_id) {
            const deal = deals.find(d => d.id === task.deal_id);
            if (!deal || !myStageIds.includes(deal.stage)) return false;
        } else {
            // Общие задачи — только свои
            const isMyTask =
                task.assignee === 'Я' ||
                task.assignee === employeeName ||
                (task.assignee_id && currentEmployee?.id && String(task.assignee_id) === String(currentEmployee.id));
            if (!isMyTask) return false;
        }

        // Direction filter
        if (direction === 'incoming' && task.assignee !== 'Я') return false;
        if (direction === 'outgoing' && task.assignee === 'Я') return false;

        // Search filter
        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            const taskText = task.text?.toLowerCase() || '';
            const dealTitle = deals.find(d => d.id === task.deal_id)?.title?.toLowerCase() || '';
            if (!taskText.includes(query) && !dealTitle.includes(query)) return false;
        }

        // Status filter
        if (filters.status !== 'all') {
            if (filters.status === 'done' && !task.is_done) return false;
            if (filters.status === 'new' && task.is_done) return false;
            if (filters.status === 'in_progress' && task.is_done) return false;
        }

        // Deadline filter
        if (filters.deadline !== 'all' && task.due_date) {
            const now = new Date();
            const dueDate = new Date(task.due_date);
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            const weekEnd = new Date(today);
            weekEnd.setDate(weekEnd.getDate() + 7);

            if (filters.deadline === 'overdue' && dueDate >= now) return false;
            if (filters.deadline === 'today' && (dueDate < today || dueDate >= tomorrow)) return false;
            if (filters.deadline === 'tomorrow') {
                const dayAfterTomorrow = new Date(tomorrow);
                dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 1);
                if (dueDate < tomorrow || dueDate >= dayAfterTomorrow) return false;
            }
            if (filters.deadline === 'week' && dueDate >= weekEnd) return false;
        }

        return true;
    });

    // Format due date
    const formatDueDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = date - now;
        const diffHours = Math.floor(diffMs / 3600000);

        if (diffHours < 0) return 'Просрочено';
        if (diffHours < 24) return 'Сегодня';
        if (diffHours < 48) return 'Завтра';

        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        return `${day}.${month}`;
    };

    // Get due date color
    const getDueDateColor = (dateString) => {
        if (!dateString) return 'text-gray-400';
        const now = new Date();
        const dueDate = new Date(dateString);
        const hoursUntilDue = (dueDate - now) / (1000 * 60 * 60);

        if (hoursUntilDue < 0) return 'text-red-500';
        if (hoursUntilDue < 24) return 'text-yellow-600';
        return 'text-green-500';
    };

    // Get stage info for a deal
    const getStageInfo = (deal) => {
        if (!deal) return { stage: null, substage: null };
        const stage = mainStages.find(s => s.id === deal.stage);
        const substage = stages.find(s => s.id === deal.substage);
        return { stage, substage };
    };

    // Toggle task expansion
    const toggleExpand = (taskId) => {
        if (expandedTaskId === taskId) {
            setExpandedTaskId(null);
            setTaskComment('');
        } else {
            setExpandedTaskId(taskId);
            setTaskComment('');
        }
    };

    // Transfer deal to next stage
    const transferToNextStage = (deal) => {
        if (!deal || !updateStage) return;
        const currentIdx = mainStages.findIndex(s => s.id === deal.stage);
        if (currentIdx >= 0 && currentIdx < mainStages.length - 1) {
            const nextStage = mainStages[currentIdx + 1];
            updateStage(deal.id, nextStage.id, currentEmployee?.id);
        }
    };

    // Handle substage change
    const handleSubstageChange = (dealId, substageId) => {
        if (updateSubstage) {
            updateSubstage(dealId, substageId);
        }
    };

    return (
        <div className="flex flex-col h-full bg-white border-r border-gray-200">
            {/* Шапка - такая же как у воронки */}
            <div className="border-b border-gray-100">
                {/* Табы + Иконки направления + Кнопка возврата */}
                <div className="h-12 flex items-center px-2 gap-1">
                    {/* Заголовок вместо табов */}
                    <div className="flex-1 h-9 px-3 rounded-lg text-xs font-bold uppercase tracking-wider bg-slate-800 text-white flex items-center justify-center">
                        Задачи по сделкам
                    </div>

                    {/* Direction Icons */}
                    <button
                        className={`h-9 w-9 flex items-center justify-center rounded-lg transition-all ${direction === 'incoming'
                            ? 'bg-blue-100 text-blue-600'
                            : 'text-gray-400 hover:bg-gray-100'
                            }`}
                        onClick={() => setDirection(direction === 'incoming' ? 'all' : 'incoming')}
                        title="Входящие"
                    >
                        <ArrowDownLeft size={16} />
                    </button>
                    <button
                        className={`h-9 w-9 flex items-center justify-center rounded-lg transition-all ${direction === 'outgoing'
                            ? 'bg-blue-100 text-blue-600'
                            : 'text-gray-400 hover:bg-gray-100'
                            }`}
                        onClick={() => setDirection(direction === 'outgoing' ? 'all' : 'outgoing')}
                        title="Исходящие"
                    >
                        <ArrowUpRight size={16} />
                    </button>

                    {/* Кнопка возврата в воронку */}
                    {onSwitchToDeals && (
                        <button
                            onClick={onSwitchToDeals}
                            className="h-9 w-9 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 transition-all"
                            title="Вернуться в воронку"
                        >
                            <Filter size={16} />
                        </button>
                    )}
                </div>

                {/* Поиск + Фильтр */}
                <div className="h-10 flex items-center px-4 gap-2 border-t border-gray-100">
                    <Search size={16} className="text-gray-400" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Поиск задач..."
                        className="w-full outline-none text-sm"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery('')}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <X size={16} />
                        </button>
                    )}
                    <button
                        onClick={() => setShowFilterPopup(!showFilterPopup)}
                        className="text-gray-400 hover:text-gray-600"
                        title="Фильтры"
                    >
                        <SlidersHorizontal size={16} />
                    </button>
                </div>
            </div>

            {/* Task List */}
            <div className="flex-1 overflow-y-auto">
                {!isEmployeeLoaded ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center px-4">
                        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-3"></div>
                        <div className="text-gray-400 text-sm">Загрузка...</div>
                    </div>
                ) : filteredTasks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center px-4">
                        <CheckSquare size={40} className="text-gray-300 mb-3" />
                        <div className="text-gray-400 text-sm">
                            {searchQuery ? 'Задачи не найдены' : 'Нет задач'}
                        </div>
                    </div>
                ) : (
                    <div className="p-2 space-y-2">
                        {filteredTasks.map(task => {
                            const deal = deals.find(d => d.id === task.deal_id);
                            const isSelected = selectedTask?.id === task.id;
                            const isExpanded = expandedTaskId === task.id;
                            const { stage: currentStage, substage: currentSubstage } = getStageInfo(deal);
                            // Фильтруем под-этапы: админ видит все, сотрудник только свои
                            const allSubstages = deal ? getSubstages(deal.stage) : [];
                            // Проверяем назначен ли сотрудник на основной этап (тогда видит все подэтапы)
                            const isAssignedToMainStage = myDirectStageIds.includes(deal?.stage);
                            const substages = isAdmin || isAssignedToMainStage
                                ? allSubstages
                                : allSubstages.filter(s => s.assigned_to && currentEmployee?.id && String(s.assigned_to) === String(currentEmployee.id));

                            return (
                                <div
                                    key={task.id}
                                    className={`rounded-xl border transition-all overflow-hidden ${isExpanded
                                        ? 'bg-white border-blue-300 shadow-lg'
                                        : isSelected
                                            ? 'bg-blue-50 border-blue-200'
                                            : 'bg-white border-gray-200 hover:border-gray-300'
                                        }`}
                                >
                                    {/* Header - clickable to expand */}
                                    <div
                                        onClick={() => toggleExpand(task.id)}
                                        className="p-3 cursor-pointer"
                                    >
                                        {/* Top row: ID + badges */}
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                                {deal && (
                                                    <span className="text-xs text-gray-400 font-mono">
                                                        #{deal.id}
                                                    </span>
                                                )}
                                                <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">
                                                    💼 Сделка
                                                </span>
                                                {currentStage && (
                                                    <span
                                                        className="px-2 py-0.5 text-xs rounded-full"
                                                        style={{
                                                            backgroundColor: currentStage.color + '20',
                                                            color: currentStage.color
                                                        }}
                                                    >
                                                        {currentStage.name}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        deleteTask(task.id);
                                                    }}
                                                    className="p-1 text-gray-300 hover:text-red-500 rounded transition"
                                                    title="Удалить"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                                {isExpanded ? (
                                                    <ChevronUp size={16} className="text-gray-400" />
                                                ) : (
                                                    <ChevronDown size={16} className="text-gray-400" />
                                                )}
                                            </div>
                                        </div>

                                        {/* Task title */}
                                        <div className={`text-sm font-medium mb-2 ${task.is_done ? 'text-gray-400 line-through' : 'text-gray-800'
                                            }`}>
                                            {task.text}
                                        </div>

                                        {/* Meta row */}
                                        <div className="flex items-center gap-3 text-xs text-gray-500">
                                            {task.assignee && (
                                                <span className="flex items-center gap-1">
                                                    <User size={12} />
                                                    {task.assignee}
                                                </span>
                                            )}
                                            {task.due_date && (
                                                <span className={`flex items-center gap-1 ${getDueDateColor(task.due_date)}`}>
                                                    <Clock size={12} />
                                                    {formatDueDate(task.due_date)}
                                                </span>
                                            )}
                                            {currentSubstage && (
                                                <span className="text-gray-400">
                                                    • {currentSubstage.name}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Expanded content */}
                                    <AnimatePresence>
                                        {isExpanded && deal && (
                                            <motion.div
                                                initial={{ height: 0 }}
                                                animate={{ height: 'auto' }}
                                                exit={{ height: 0 }}
                                                transition={{ duration: 0.25, ease: 'easeInOut' }}
                                                className="border-t border-gray-100 overflow-hidden"
                                            >
                                                <div className="px-3 pb-3 pt-3 space-y-3">
                                                    {/* Substage selector - первый подэтап сверху, последний снизу */}
                                                    {substages.length > 0 && (
                                                        <div className="space-y-2">
                                                            <div className="text-xs text-gray-500 font-medium">Передать на этап:</div>
                                                            <div className="grid grid-cols-1 gap-1">
                                                                {substages.map((sub, idx) => {
                                                                    const isActive = deal.substage === sub.id;

                                                                    // Используем утилиту для единообразного расчёта прогресса
                                                                    const progressPct = calculateSubstageProgress({
                                                                        stages,
                                                                        stageId: deal.stage,
                                                                        substageIndex: idx,
                                                                        totalSubstages: substages.length
                                                                    });

                                                                    return (
                                                                        <button
                                                                            key={sub.id}
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                handleSubstageChange(deal.id, sub.id);
                                                                            }}
                                                                            className={`w-full py-2 px-3 rounded-lg text-sm text-left flex items-center gap-2 transition ${isActive
                                                                                ? 'bg-blue-100 text-blue-700 font-medium'
                                                                                : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                                                                                }`}
                                                                        >
                                                                            <span
                                                                                className="w-2 h-2 rounded-full flex-shrink-0"
                                                                                style={{ backgroundColor: currentStage?.color || '#9ca3af' }}
                                                                            />
                                                                            <span className="flex-1">{sub.name}</span>
                                                                            <span className={`text-xs ${isActive ? 'text-blue-500' : 'text-gray-400'}`}>
                                                                                {progressPct}%
                                                                            </span>
                                                                            {isActive && <Check size={14} className="text-blue-600" />}
                                                                        </button>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* Transfer to next stage button */}
                                                    {updateStage && (
                                                        <button
                                                            onClick={() => transferToNextStage(deal)}
                                                            className="w-full py-2 px-3 bg-green-500 hover:bg-green-600 text-white text-sm rounded-lg flex items-center justify-center gap-2 transition"
                                                        >
                                                            Передать дальше
                                                            <ArrowRight size={16} />
                                                        </button>
                                                    )}

                                                    {/* Info row */}
                                                    <div className="flex justify-between text-xs text-gray-500 bg-gray-50 rounded-lg p-2">
                                                        <div>
                                                            <span className="text-gray-400">Исполнитель:</span>{' '}
                                                            <span className="text-gray-700">{task.assignee || 'Не назначен'}</span>
                                                        </div>
                                                        <div>
                                                            <span className="text-gray-400">Дедлайн:</span>{' '}
                                                            <span className={getDueDateColor(task.due_date)}>
                                                                {task.due_date ? formatDueDate(task.due_date) : 'Не указан'}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {/* Deal info + Open Chat button */}
                                                    <div className="text-xs bg-blue-50 rounded-lg p-2">
                                                        <div className="flex items-center justify-between mb-1">
                                                            <div className="font-medium text-blue-700">{deal.title}</div>
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setSelectedTask(task);
                                                                }}
                                                                className="flex items-center gap-2 px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-lg transition z-0 relative top-2 bottom-0 right-0"
                                                                title="Открыть чат сделки"
                                                            >
                                                                <MessageSquare size={12} />
                                                                Чат
                                                            </button>
                                                        </div>
                                                        <div className="text-blue-600/70">
                                                            Сумма: {deal.sum ? `${deal.sum.toLocaleString()} ₽` : 'Не указана'}
                                                        </div>
                                                    </div>

                                                    {/* Comment field */}
                                                    <div className="relative">
                                                        <textarea
                                                            value={taskComment}
                                                            onChange={(e) => setTaskComment(e.target.value)}
                                                            placeholder="Комментарий..."
                                                            className="w-full p-2 text-sm border border-gray-200 rounded-lg resize-none focus:outline-none focus:border-blue-300"
                                                            rows={2}
                                                        />
                                                        <MessageSquare size={14} className="absolute right-2 bottom-2 text-gray-300" />
                                                    </div>
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Create Task Button */}
            <div className="p-3 border-t border-gray-200">
                <button
                    onClick={onCreateTask}
                    className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-lg shadow-blue-600/30 transition flex items-center justify-center gap-2"
                >
                    <Plus size={18} />
                    Создать задачу
                </button>
            </div>

            {/* Filter Popup */}
            <TaskFilterPopup
                isOpen={showFilterPopup}
                onClose={() => setShowFilterPopup(false)}
                filters={filters}
                setFilters={setFilters}
            />
        </div>
    );
};

export default TasksLeftPanel;
