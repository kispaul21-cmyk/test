import React, { useState, useEffect, useCallback } from 'react';
import { Plus, CheckSquare, ChevronDown, ChevronRight, User, Calendar, AlertCircle, FileText, Check, ArrowRight, ArrowLeft, Users, Flame } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import TaskModal from './TaskModal';
import ParticipantsRow from '../shared/ParticipantsRow';
import { DateTimePicker, CustomSelect } from '../common';
import { calculateSubstageProgress } from '../../utils/progressUtils';

const TasksTab = ({
  dealId,
  dealTitle,
  dealTasks = [],
  addTask,
  toggleTask,
  toggleSubtask,
  deleteTask,
  employees = [],
  stages = [],
  cardStyle = false,
  currentEmployee = null,
  // Пропсы для управления этапами
  updateSubstage,
  updateStage,
  deal,
  // Пропсы для расширенного редактирования задач
  updateTaskAssignee,
  updateTaskPriority,
  updateTaskDueDate,
  getTaskParticipants,
  addTaskParticipant,
  removeTaskParticipant
}) => {
  const [quickTaskText, setQuickTaskText] = useState('');
  const [filter, setFilter] = useState('all');
  const [expandedTasks, setExpandedTasks] = useState(new Set());
  const [selectedTask, setSelectedTask] = useState(null);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [taskParticipants, setTaskParticipants] = useState({});

  // Стабильная функция загрузки участников (useCallback предотвращает stale closure)
  const loadParticipants = useCallback(async () => {
    if (!getTaskParticipants || dealTasks.length === 0) {
      setTaskParticipants({});
      return;
    }

    const newParticipants = {};
    for (const task of dealTasks) {
      try {
        const participants = await getTaskParticipants(task.id);
        newParticipants[task.id] = participants || [];
      } catch (err) {
        console.error('Ошибка загрузки участников:', err);
        newParticipants[task.id] = [];
      }
    }
    setTaskParticipants(newParticipants);
  }, [dealTasks, getTaskParticipants]);

  // Загружаем участников при изменении задач
  useEffect(() => {
    loadParticipants();
  }, [loadParticipants]);

  // Слушаем событие синхронизации участников (при удалении из InfoPanel)
  useEffect(() => {
    const handleParticipantsChanged = (e) => {
      // Обновляем только если это наша сделка
      if (!e.detail?.dealId || e.detail.dealId === dealId) {
        loadParticipants();
      }
    };

    window.addEventListener('taskParticipantsChanged', handleParticipantsChanged);
    return () => window.removeEventListener('taskParticipantsChanged', handleParticipantsChanged);
  }, [dealId, loadParticipants]);

  const toggleExpanded = (taskId) => {
    const newExpanded = new Set(expandedTasks);
    if (newExpanded.has(taskId)) {
      newExpanded.delete(taskId);
    } else {
      newExpanded.add(taskId);
    }
    setExpandedTasks(newExpanded);
  };

  const handleAddTask = () => {
    if (quickTaskText.trim()) {
      addTask(quickTaskText, dealId);
      setQuickTaskText('');
    }
  };

  const filteredTasks = (dealTasks || []).filter(task => {
    if (filter === 'my') return task.assignee === 'Я';
    if (filter === 'active') return !task.is_done;
    if (filter === 'done') return task.is_done;
    return true;
  });

  const activeTasks = filteredTasks.filter(t => !t.is_done);
  const completedTasks = filteredTasks.filter(t => t.is_done);

  // Статусы задач
  const getStatusBadge = (task) => {
    if (task.is_done) {
      return <span className="px-2.5 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-lg">Выполнена</span>;
    }
    if (task.status === 'in_progress') {
      return <span className="px-2.5 py-1 bg-yellow-100 text-yellow-700 text-xs font-semibold rounded-lg">В работе</span>;
    }
    if (task.status === 'blocked') {
      return <span className="px-2.5 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded-lg">Заблокирована</span>;
    }
    return <span className="px-2.5 py-1 bg-blue-100 text-blue-700 text-xs font-semibold rounded-lg">Новая</span>;
  };

  // Прогресс по подзадачам
  const getProgress = (task) => {
    if (!task.subtasks || task.subtasks.length === 0) return null;
    const done = task.subtasks.filter(s => s.is_done).length;
    const total = task.subtasks.length;
    const percent = Math.round((done / total) * 100);
    return { done, total, percent };
  };

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Шапка с фильтрами и кнопкой создания - h-10 как "Выберите инструмент" */}
      {!cardStyle && (
        <div className="h-10 flex items-center justify-between px-2 border-b border-gray-100">
          {/* Фильтры слева */}
          <div className="flex items-center gap-1">
            {[
              { id: 'all', label: 'Все' },
              { id: 'active', label: 'Активные' },
              { id: 'my', label: 'Мои' },
              { id: 'done', label: 'Готово' }
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`px-2.5 py-1 rounded-md text-base font-medium whitespace-nowrap transition-colors leading-tight ${filter === f.id
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-500 hover:bg-gray-100'
                  }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          {/* Кнопка создания справа */}
          <button
            onClick={() => setIsTaskModalOpen(true)}
            className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-base font-medium transition-colors flex items-center gap-1 leading-tight"
          >
            <Plus size={16} />
            Создать
          </button>
        </div>
      )}

      {/* Список задач */}
      <div className="flex-1 overflow-y-auto">
        {filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <CheckSquare size={64} className="text-gray-200 mb-4" />
            <div className="text-gray-400">
              <p className="text-lg mb-2">Нет задач</p>
              <p className="text-sm">Создайте первую задачу для этой сделки</p>
            </div>
          </div>
        ) : (
          <div className={cardStyle ? '' : 'divide-y divide-gray-100'}>
            {filteredTasks.map(task => {
              const progress = getProgress(task);
              const isFromLeader = task.assignee && task.assignee.includes('Руководитель');
              const isOutgoing = task.assignee && task.assignee !== 'Я' && !isFromLeader;

              // Компактный стиль для правой панели - красивая миниатюрная карточка
              if (cardStyle) {
                const taskStatuses = [
                  { id: 'new', label: 'Новая', color: '#3B82F6', bg: 'bg-blue-50' },
                  { id: 'in_progress', label: 'В работе', color: '#F59E0B', bg: 'bg-amber-50' },
                  { id: 'blocked', label: 'Заблокирована', color: '#EF4444', bg: 'bg-red-50' },
                  { id: 'done', label: 'Выполнена', color: '#10B981', bg: 'bg-green-50' }
                ];
                const currentStatus = taskStatuses.find(s => s.id === (task.is_done ? 'done' : (task.status || 'new'))) || taskStatuses[0];
                const participants = taskParticipants[task.id] || [];

                return (
                  <div
                    key={task.id}
                    onClick={() => setSelectedTask(selectedTask === task.id ? null : task.id)}
                    className={`mx-2 my-1.5 rounded-lg border transition-all duration-200 overflow-hidden cursor-pointer ${
                      task.is_done
                        ? 'bg-green-50/70 border-green-200'
                        : selectedTask === task.id
                          ? 'bg-white border-blue-300 shadow-md ring-1 ring-blue-100'
                          : 'bg-white border-gray-200 hover:border-blue-200 hover:shadow-sm'
                    }`}
                  >
                    {/* Цветная полоска приоритета */}
                    {task.priority === 'high' && !task.is_done && (
                      <div className="h-1 bg-gradient-to-r from-red-400 to-red-500" />
                    )}

                    <div className="p-3">
                      {/* Верх: чекбокс + название + приоритет */}
                      <div className="flex items-start gap-2">
                        <button
                          onClick={(e) => { e.stopPropagation(); toggleTask(task); }}
                          className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                            task.is_done
                              ? 'bg-green-500 border-green-500 text-white'
                              : 'border-gray-300 hover:border-blue-500 hover:bg-blue-50'
                          }`}
                        >
                          {task.is_done && <Check size={12} strokeWidth={3} />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className={`font-medium text-sm leading-tight line-clamp-2 ${
                            task.is_done ? 'line-through text-gray-400' : 'text-slate-700'
                          }`}>
                            {task.text || 'Без названия'}
                          </div>
                        </div>
                        {task.priority === 'high' && !task.is_done && (
                          <Flame size={16} className="text-red-500 flex-shrink-0" />
                        )}
                      </div>

                      {/* Середина: мета + участники */}
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          {task.assignee && (
                            <div className="flex items-center gap-1">
                              <div className="w-4 h-4 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 text-white text-[9px] flex items-center justify-center font-medium">
                                {task.assignee[0]?.toUpperCase()}
                              </div>
                              <span className="truncate max-w-[60px]">{task.assignee}</span>
                            </div>
                          )}
                          {task.due_date && (
                            <span className={`flex items-center gap-0.5 ${
                              new Date(task.due_date) < new Date() && !task.is_done ? 'text-red-500' : ''
                            }`}>
                              <Calendar size={10} />
                              {new Date(task.due_date).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })}
                            </span>
                          )}
                        </div>

                        {/* Участники с аватарками и кнопка добавления */}
                        <ParticipantsRow
                          participants={participants}
                          employees={employees}
                          size="sm"
                          maxDisplay={3}
                          onAdd={addTaskParticipant ? async (empId) => {
                            await addTaskParticipant(task.id, empId, 'participant');
                            if (getTaskParticipants) {
                              const updated = await getTaskParticipants(task.id);
                              setTaskParticipants(prev => ({ ...prev, [task.id]: updated }));
                            }
                          } : null}
                        />
                      </div>

                      {/* Низ: статус бейдж + прогресс */}
                      <div className="flex items-center justify-between mt-2">
                        <span
                          className="text-xs font-medium px-2 py-0.5 rounded"
                          style={{ backgroundColor: `${currentStatus.color}15`, color: currentStatus.color }}
                        >
                          {currentStatus.label}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {progress && (
                            <div className="flex items-center gap-1.5">
                              <div className="w-14 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-blue-500 rounded-full"
                                  style={{ width: `${progress.percent}%` }}
                                />
                              </div>
                              <span className="text-xs text-gray-500">{progress.done}/{progress.total}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }

              // Полный стиль для BigPage - красивая карточка
              const priorityColors = {
                high: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-600', icon: 'text-red-500' },
                normal: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-600', icon: 'text-blue-500' },
                low: { bg: 'bg-gray-50', border: 'border-gray-200', text: 'text-gray-500', icon: 'text-gray-400' }
              };
              const priorityStyle = priorityColors[task.priority] || priorityColors.normal;
              const participants = taskParticipants[task.id] || [];

              return (
                <div
                  key={task.id}
                  className={`mx-3 my-2 rounded-xl border shadow-sm transition-all duration-200 overflow-hidden ${
                    task.is_done
                      ? 'bg-green-50/50 border-green-200'
                      : selectedTask === task.id
                        ? 'bg-white border-blue-300 shadow-md ring-2 ring-blue-100'
                        : `bg-white ${priorityStyle.border} hover:shadow-md hover:border-blue-200`
                  }`}
                >
                  {/* Верхняя цветная полоска приоритета */}
                  {task.priority === 'high' && !task.is_done && (
                    <div className="h-1 bg-gradient-to-r from-red-400 to-red-500" />
                  )}

                  <div
                    className="p-4 cursor-pointer"
                    onClick={() => setSelectedTask(selectedTask === task.id ? null : task.id)}
                  >
                    {/* Шапка карточки */}
                    <div className="flex items-start gap-2">
                      {/* Контент */}
                      <div className="flex-1 min-w-0">
                        {/* Название + приоритет */}
                        <div className="flex items-start justify-between gap-2">
                          <h3 className={`text-base font-semibold leading-tight ${
                            task.is_done ? 'text-gray-400 line-through' : 'text-slate-800'
                          }`}>
                            {task.text}
                          </h3>
                          {task.priority === 'high' && !task.is_done && (
                            <Flame size={18} className="text-red-500 flex-shrink-0 animate-pulse" />
                          )}
                        </div>

                        {/* Мета-информация */}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2">
                          {/* Исполнитель */}
                          {task.assignee && (
                            <div className="flex items-center gap-1.5 text-sm text-gray-600">
                              <div className="w-5 h-5 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 text-white text-xs flex items-center justify-center font-medium">
                                {task.assignee[0]?.toUpperCase()}
                              </div>
                              <span className="truncate max-w-[120px]">{task.assignee}</span>
                            </div>
                          )}

                          {/* Срок */}
                          {task.due_date && (() => {
                            const dueDate = new Date(task.due_date);
                            const now = new Date();
                            const isOverdue = dueDate < now && !task.is_done;
                            const isToday = dueDate.toDateString() === now.toDateString();
                            return (
                              <div className={`flex items-center gap-1 text-sm ${
                                isOverdue ? 'text-red-600 font-medium' : isToday ? 'text-orange-600' : 'text-gray-500'
                              }`}>
                                <Calendar size={14} />
                                <span>{dueDate.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' })}</span>
                                {isOverdue && <span className="text-xs">(просрочено)</span>}
                              </div>
                            );
                          })()}

                          {/* Подзадачи */}
                          {progress && (
                            <div className="flex items-center gap-1.5 text-sm text-gray-500">
                              <CheckSquare size={14} />
                              <span>{progress.done}/{progress.total}</span>
                            </div>
                          )}
                        </div>

                        {/* Участники - всегда видны с аватарками + кнопка добавить */}
                        <div className="flex items-center gap-2 mt-3 bg-gray-50 rounded-lg px-2 py-1.5">
                          <Users size={14} className="text-gray-400 flex-shrink-0" />
                          <ParticipantsRow
                            participants={participants}
                            employees={employees}
                            size="md"
                            maxDisplay={5}
                            showCount
                            showEmptyText
                            onAdd={addTaskParticipant ? async (empId) => {
                              await addTaskParticipant(task.id, empId, 'participant');
                              if (getTaskParticipants) {
                                const updated = await getTaskParticipants(task.id);
                                setTaskParticipants(prev => ({ ...prev, [task.id]: updated }));
                              }
                            } : null}
                          />
                        </div>

                        {/* Прогресс-бар подзадач */}
                        {progress && !task.is_done && (
                          <div className="mt-3">
                            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  progress.percent === 100 ? 'bg-green-500' : 'bg-blue-500'
                                }`}
                                style={{ width: `${progress.percent}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Статус справа */}
                      <div className="flex flex-col items-end gap-2">
                        {getStatusBadge(task)}
                        {selectedTask === task.id && (
                          <ChevronDown size={16} className="text-blue-500 animate-bounce" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Развёрнутая карточка задачи */}
                  <AnimatePresence>
                  {selectedTask === task.id && (
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: 'auto' }}
                      exit={{ height: 0 }}
                      transition={{ duration: 0.25, ease: 'easeInOut' }}
                      className="border-t border-gray-100 bg-gradient-to-b from-gray-50/50 to-white overflow-hidden"
                    >
                      <div className="p-4">
                      {/* Горизонтальное переключение подэтапов - СВЕРХУ */}
                      {deal && stages.length > 0 && (() => {
                        // Проверка прав: может двигать только ответственный за ЭТАП (не за задачу)
                        const mainStages = stages.filter(s => !s.is_substage);
                        const currentStage = mainStages.find(s => s.id === deal.stage);
                        const substages = stages.filter(s => s.is_substage && s.parent_id === deal.stage);

                        // Определяем ответственного за этап: приоритет подэтапа > основного этапа
                        const dealSubstage = deal.substage ? stages.find(s => s.id === deal.substage) : null;
                        const stageOwner = dealSubstage?.assigned_to || currentStage?.assigned_to;
                        const isStageOwner = currentEmployee?.id && String(stageOwner) === String(currentEmployee.id);

                        if (substages.length === 0) return null;

                        const currentSubstageIdx = substages.findIndex(s => s.id === deal.substage);

                        // Индекс текущего этапа
                        const currentStageIdx = mainStages.findIndex(s => s.id === deal.stage);
                        const isFirstStage = currentStageIdx <= 0;
                        const isLastStage = currentStageIdx >= mainStages.length - 1;

                        // Функция перехода на следующий этап (вперёд в воронке = меньший position)
                        const transferToNextStage = () => {
                          if (currentStageIdx > 0) {
                            updateStage && updateStage(deal.id, mainStages[currentStageIdx - 1].id, currentEmployee?.id);
                          }
                        };

                        // Функция возврата на предыдущий этап (в воронке этапы идут от большего position к меньшему)
                        const transferToPrevStage = () => {
                          if (currentStageIdx < mainStages.length - 1) {
                            updateStage && updateStage(deal.id, mainStages[currentStageIdx + 1].id, currentEmployee?.id);
                          }
                        };

                        return (
                          <div className="mb-4 pb-3 border-b border-gray-100">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                                <ArrowRight size={12} className="text-blue-500" />
                                Этап сделки
                              </div>
                              {/* Кнопки управления этапом */}
                              {isStageOwner && updateStage && (
                                <div className="flex items-center gap-2">
                                  {/* Кнопка вернуть назад (к большему position = началу воронки) */}
                                  {!isLastStage && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        transferToPrevStage();
                                      }}
                                      className="px-3 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white text-sm font-semibold rounded-lg flex items-center gap-1.5 transition-all shadow-sm hover:shadow"
                                      title={`Вернуть на предыдущий этап: ${mainStages[currentStageIdx + 1]?.name}`}
                                    >
                                      <ArrowLeft size={14} />
                                      {mainStages[currentStageIdx + 1]?.name}
                                    </button>
                                  )}
                                  {/* Кнопка передать дальше (к меньшему position = концу воронки) */}
                                  {!isFirstStage && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        transferToNextStage();
                                      }}
                                      className="px-3 py-2 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white text-sm font-semibold rounded-lg flex items-center gap-1.5 transition-all shadow-sm hover:shadow"
                                    >
                                      Далее
                                      <ArrowRight size={14} />
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Горизонтальные этапы - отсортированы по % (меньший слева, больший справа) */}
                            <div className="flex gap-2 overflow-x-auto pb-1">
                              {(() => {
                                // Вычисляем прогресс для каждого подэтапа и сортируем по возрастанию
                                const substagesWithProgress = substages.map((sub, idx) => ({
                                  ...sub,
                                  originalIdx: idx,
                                  progressPct: calculateSubstageProgress({
                                    stages,
                                    stageId: deal.stage,
                                    substageIndex: idx,
                                    totalSubstages: substages.length
                                  })
                                }));

                                // Сортируем по прогрессу: меньший % слева, больший справа
                                const sortedSubstages = [...substagesWithProgress].sort((a, b) => a.progressPct - b.progressPct);

                                return sortedSubstages.map((sub, index) => {
                                  const isActive = deal.substage === sub.id;
                                  const isPast = sub.originalIdx > currentSubstageIdx && currentSubstageIdx >= 0;
                                  const isLast = index === sortedSubstages.length - 1;

                                  return (
                                    <React.Fragment key={sub.id}>
                                      <button
                                        disabled={!isStageOwner}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (isStageOwner && updateSubstage) {
                                            updateSubstage(deal.id, sub.id);
                                          }
                                        }}
                                        className={`flex-shrink-0 py-2.5 px-4 rounded-lg text-base font-medium transition-all whitespace-nowrap ${
                                          !isStageOwner ? 'cursor-not-allowed' : 'cursor-pointer'
                                        } ${isActive
                                          ? 'bg-blue-600 text-white shadow-sm'
                                          : isPast
                                            ? 'bg-green-100 text-green-700'
                                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                      >
                                        {sub.name}
                                        <span className={`ml-1.5 text-sm ${isActive ? 'text-blue-100' : 'text-gray-500'}`}>
                                          {sub.progressPct}%
                                        </span>
                                        {isPast && <Check size={14} className="inline ml-1" />}
                                      </button>
                                      {!isLast && (
                                        <ChevronRight size={20} className="flex-shrink-0 text-gray-400" />
                                      )}
                                    </React.Fragment>
                                  );
                                });
                              })()}
                            </div>

                            {/* Сообщение если не ответственный за этап */}
                            {!isStageOwner && (
                              <div className="text-xs text-gray-400 mt-2 text-center italic">
                                Только ответственный за этап может передвигать сделку
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* Блок информации о задаче */}
                      <div className="space-y-1.5 mb-3 pb-3 border-b border-gray-100">
                        {/* Исполнитель */}
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-500 flex items-center gap-1.5">
                            <User size={14} className="text-gray-400" />
                            Исполнитель
                          </span>
                          {updateTaskAssignee ? (
                            <div onClick={(e) => e.stopPropagation()}>
                              <CustomSelect
                                value={task.assignee_id || ''}
                                onChange={(value) => updateTaskAssignee(task.id, value || null, task.deal_id)}
                                options={[
                                  { value: '', label: 'Не назначен' },
                                  ...employees.map(emp => ({
                                    value: emp.id,
                                    label: `${emp.first_name} ${emp.last_name || ''}`
                                  }))
                                ]}
                                size="sm"
                                className="min-w-[140px]"
                              />
                            </div>
                          ) : (
                            <span className="text-sm text-slate-700">{task.assignee || 'Не назначен'}</span>
                          )}
                        </div>

                        {/* Срок */}
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-500 flex items-center gap-1.5">
                            <Calendar size={14} className="text-gray-400" />
                            Срок
                          </span>
                          {updateTaskDueDate ? (
                            <DateTimePicker
                              value={task.due_date}
                              onChange={(date) => updateTaskDueDate(task.id, date)}
                              placeholder="Не указан"
                              showTime={true}
                            />
                          ) : (
                            <span className="text-sm text-slate-700">
                              {task.due_date ? new Date(task.due_date).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Не указан'}
                            </span>
                          )}
                        </div>

                        {/* Приоритет */}
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-500 flex items-center gap-1.5">
                            <Flame size={14} className="text-gray-400" />
                            Приоритет
                          </span>
                          {updateTaskPriority ? (
                            <div onClick={(e) => e.stopPropagation()}>
                              <CustomSelect
                                value={task.priority || 'normal'}
                                onChange={(value) => updateTaskPriority(task.id, value)}
                                options={[
                                  { value: 'low', label: 'Низкий', color: '#9ca3af' },
                                  { value: 'normal', label: 'Средний', color: '#f59e0b' },
                                  { value: 'high', label: 'Высокий', color: '#ef4444' }
                                ]}
                                size="sm"
                                className="min-w-[110px]"
                              />
                            </div>
                          ) : (
                            <span className={`text-sm ${task.priority === 'high' ? 'text-red-600 font-medium' : task.priority === 'low' ? 'text-gray-400' : 'text-slate-700'}`}>
                              {task.priority === 'high' ? 'Высокий' : task.priority === 'low' ? 'Низкий' : 'Средний'}
                            </span>
                          )}
                        </div>

                        {/* Сделка */}
                        {deal && (
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-500 flex items-center gap-1.5">
                              <FileText size={14} className="text-gray-400" />
                              Сделка
                            </span>
                            <span className="text-sm text-blue-600 cursor-pointer hover:underline">
                              {deal.title || 'Без названия'}
                            </span>
                          </div>
                        )}

                        {/* Создано / Автор */}
                        <div className="flex items-center justify-between text-xs text-gray-400 pt-1">
                          <span>
                            Создано: {task.created_at ? new Date(task.created_at).toLocaleDateString('ru-RU') : '—'}
                          </span>
                          {task.creator_id && employees.find(e => e.id === task.creator_id) && (
                            <span>
                              Автор: {(() => {
                                const creator = employees.find(e => e.id === task.creator_id);
                                return creator ? `${creator.first_name} ${creator.last_name || ''}`.trim() : '';
                              })()}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Описание */}
                      {task.description && (
                        <div className="mb-2">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">
                            <FileText size={12} className="text-slate-400" />
                            Описание
                          </div>
                          <div className="text-sm text-slate-700 bg-gray-50 p-2 rounded border border-gray-100 leading-relaxed">
                            {task.description}
                          </div>
                        </div>
                      )}

                      {/* Чеклист */}
                      {task.subtasks && task.subtasks.length > 0 && (
                        <div className="mb-2">
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                              <CheckSquare size={12} className="text-slate-400" />
                              Чеклист
                            </div>
                            <span className="text-xs font-semibold text-slate-600 bg-gray-100 px-1.5 py-0.5 rounded">
                              {task.subtasks.filter(s => s.is_done).length}/{task.subtasks.length}
                            </span>
                          </div>

                          {/* Прогресс-бар чеклиста */}
                          {progress && (
                            <div className="mb-2">
                              <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                <div
                                  className={`h-full transition-all duration-150 ${progress.percent === 100 ? 'bg-green-500' : 'bg-blue-500'
                                    }`}
                                  style={{ width: `${progress.percent}%` }}
                                />
                              </div>
                            </div>
                          )}

                          {/* Пункты чеклиста */}
                          <div className="bg-gray-50 rounded border border-gray-100 divide-y divide-gray-100">
                            {task.subtasks.map((sub, idx) => (
                              <div
                                key={idx}
                                className="flex items-center gap-2 px-2 py-1.5 cursor-pointer hover:bg-gray-100 transition-colors duration-100 group"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleSubtask(task, idx);
                                }}
                              >
                                <div
                                  className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-all duration-100 ${sub.is_done
                                      ? 'bg-green-500 border-green-500 text-white'
                                      : 'border-gray-300 group-hover:border-blue-500'
                                    }`}
                                >
                                  {sub.is_done && <CheckSquare size={10} />}
                                </div>
                                <span
                                  className={`text-sm flex-1 ${sub.is_done
                                      ? 'line-through text-gray-400'
                                      : 'text-slate-700'
                                    }`}
                                >
                                  {sub.text}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* ЗАГЛУШКА: Комментарий исполнителя */}
                      <div className="mb-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">
                          <AlertCircle size={12} className="text-amber-500" />
                          Комментарий
                        </div>
                        <textarea
                          placeholder="Добавить комментарий..."
                          className="w-full px-2 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm text-slate-700 resize-none focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white"
                          rows={1}
                          onClick={(e) => e.stopPropagation()}
                        // ЗАГЛУШКА: комментарий пока не сохраняется в базу
                        />
                      </div>

                      {/* Действия */}
                      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm('Удалить задачу?')) {
                              deleteTask(task.id);
                            }
                          }}
                          className="px-3 py-2 text-sm text-red-500 hover:bg-red-50 rounded-lg font-medium transition-colors"
                        >
                          Удалить
                        </button>
                        <button
                          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                            task.is_done
                              ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                              : 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white shadow-sm hover:shadow'
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleTask(task);
                          }}
                        >
                          {task.is_done ? 'Вернуть в работу' : 'Завершить'}
                        </button>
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

      {/* Модалка создания задачи - только для этой сделки */}
      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        employees={employees}
        currentEmployee={currentEmployee}
        lockedDealId={dealId}
        lockedDealTitle={dealTitle}
        onSave={(taskData) => {
          addTask(taskData);
          setIsTaskModalOpen(false);
        }}
      />
    </div>
  );
};

export default TasksTab;
