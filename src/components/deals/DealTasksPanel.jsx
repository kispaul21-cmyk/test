import React, { useState } from 'react';
import { Plus, CheckSquare, Clock, Trash2, ChevronDown, ChevronRight } from 'lucide-react';

const DealTasksPanel = ({ dealId, dealTasks, addTask, toggleTask, toggleSubtask, deleteTask }) => {
  const [quickTaskText, setQuickTaskText] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' или 'my'
  const [expandedTasks, setExpandedTasks] = useState(new Set());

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
      addTask(quickTaskText, dealId); // ← ПЕРЕДАЕМ dealId
      setQuickTaskText('');
    }
  };

  const filteredTasks = dealTasks.filter(task => {
    if (filter === 'my') {
      return task.assignee === 'Я';
    }
    return true;
  });

  const activeTasks = filteredTasks.filter(t => !t.is_done);
  const completedTasks = filteredTasks.filter(t => t.is_done);

  return (
    <>
      {/* Шапка */}
      <div className="px-6 py-4 border-b border-gray-200">
        {/* Фильтры */}
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filter === 'all'
                ? 'bg-blue-100 text-blue-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Все {dealTasks.length > 0 && `(${dealTasks.length})`}
          </button>
          <button
            onClick={() => setFilter('my')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filter === 'my'
                ? 'bg-blue-100 text-blue-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Мои {dealTasks.filter(t => t.assignee === 'Я').length > 0 && `(${dealTasks.filter(t => t.assignee === 'Я').length})`}
          </button>
        </div>
      </div>

      {/* Быстрое добавление задачи */}
      <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
        <div className="flex gap-2">
          <input
            type="text"
            value={quickTaskText}
            onChange={(e) => setQuickTaskText(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleAddTask()}
            placeholder="Быстро добавить задачу..."
            className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button
            onClick={handleAddTask}
            disabled={!quickTaskText.trim()}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2 shadow-sm"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {/* Список задач */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        {filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <CheckSquare size={48} className="text-gray-300 mb-4" />
            <div className="text-gray-400">
              <p className="text-base mb-2">Нет задач</p>
              <p className="text-sm">Добавьте первую задачу выше</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Активные задачи */}
            {activeTasks.length > 0 && (
              <div>
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                  ⚡ Активные ({activeTasks.length})
                </div>
                <div className="space-y-2">
                  {activeTasks.map(task => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      toggleTask={toggleTask}
                      toggleSubtask={toggleSubtask}
                      deleteTask={deleteTask}
                      isExpanded={expandedTasks.has(task.id)}
                      toggleExpanded={toggleExpanded}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Выполненные задачи */}
            {completedTasks.length > 0 && (
              <div>
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                  ✅ Выполнено ({completedTasks.length})
                </div>
                <div className="space-y-2 opacity-60">
                  {completedTasks.map(task => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      toggleTask={toggleTask}
                      toggleSubtask={toggleSubtask}
                      deleteTask={deleteTask}
                      isExpanded={expandedTasks.has(task.id)}
                      toggleExpanded={toggleExpanded}
                    />
                  ))}
                </div>
              </div>
            )}
            
            {/* Информация о задачах */}
            <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg text-xs text-green-800">
              <div className="font-bold">💡 Это задачи только ЭТОЙ заявки</div>
              <div className="text-green-700 mt-1">Задачи от HR и из других заявок здесь не видны</div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

// Карточка задачи
const TaskCard = ({ task, toggleTask, toggleSubtask, deleteTask, isExpanded, toggleExpanded }) => {
  const hasSubtasks = task.subtasks && task.subtasks.length > 0;
  
  // Определяем тип задачи по assignee
  const isFromLeader = task.assignee && task.assignee.includes('Руководитель');
  const isOutgoing = task.assignee && task.assignee !== 'Я' && !isFromLeader;
  const isMyTask = task.assignee === 'Я';
  
  // Определяем классы фона и бордера
  let bgClass = 'bg-gray-50'; // обычные задачи
  let borderColor = 'border-blue-500'; // синий бордер
  
  if (isFromLeader) {
    bgClass = 'bg-purple-50'; // #faf5ff
    borderColor = 'border-purple-500'; // #8b5cf6
  } else if (isOutgoing) {
    bgClass = 'bg-blue-50'; // #eff6ff
    borderColor = 'border-blue-500';
  }

  return (
    <div className={`rounded-lg p-3 border-l-4 cursor-pointer transition-all group ${
      task.is_done
        ? 'bg-gray-50 border-gray-300 opacity-60'
        : `${bgClass} ${borderColor} hover:bg-gray-100 hover:translate-x-1`
    }`}>
      
      {/* Шапка задачи */}
      <div className="flex items-start justify-between mb-2">
        <div className={`text-sm font-semibold flex-1 ${
          task.is_done ? 'text-gray-400 line-through' : 'text-slate-800'
        }`}>
          {task.text}
        </div>
        
        {/* Правая сторона: бейдж + красная точка */}
        {!task.is_done && (
          <div className="flex items-center gap-2 ml-2">
            {/* Бейдж типа задачи */}
            {isFromLeader && (
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-purple-600 text-white">
                ОТ МАРИНЫ
              </span>
            )}
            {isOutgoing && (
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-600 text-white">
                ИСХОДЯЩАЯ
              </span>
            )}
            {isMyTask && (
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-green-600 text-white">
                МОЯ TODO
              </span>
            )}
            
            {/* Красная точка (непрочитанное) */}
            {task.unread && (
              <div className="w-2.5 h-2.5 bg-red-500 rounded-full"></div>
            )}
          </div>
        )}
      </div>

      {/* Метаданные */}
      <div className="text-xs text-gray-600 mb-2 space-y-0.5">
        {/* Исполнитель */}
        {task.assignee && (
          <div>
            {isFromLeader ? '👨‍💼' : '👷'} {isFromLeader ? 'От:' : 'Исполнитель:'} {task.assignee}
          </div>
        )}
        
        {/* Дата и статус */}
        {task.due_date && (
          <div className="flex items-center gap-2">
            <span>⏰ {new Date(task.due_date).toLocaleDateString('ru-RU')}</span>
            {task.status && <span>• ⚙️ {task.status}</span>}
          </div>
        )}
      </div>

      {/* Комментарий/Превью */}
      {task.comment && (
        <div className="text-xs text-gray-400 italic">
          {task.comment.startsWith('💬') ? task.comment : `"${task.comment}"`}
        </div>
      )}

      {/* Подзадачи */}
      {hasSubtasks && (
        <button
          onClick={() => toggleExpanded(task.id)}
          className="mt-2 text-xs text-gray-600 hover:text-gray-800 flex items-center gap-1 font-medium"
        >
          {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          {task.subtasks.length} подзадач
        </button>
      )}

      {/* Подзадачи развернутые */}
      {hasSubtasks && isExpanded && (
        <div className="mt-3 ml-4 space-y-2 border-l-2 border-gray-200 pl-3">
          {task.subtasks.map((sub, idx) => (
            <div
              key={idx}
              className="flex items-center gap-2 cursor-pointer group/sub"
              onClick={() => toggleSubtask(task, idx)}
            >
              <div
                className={`w-3 h-3 rounded border flex items-center justify-center ${
                  sub.is_done || task.is_done
                    ? 'bg-green-500 border-green-500'
                    : 'border-gray-300 group-hover/sub:border-blue-500 bg-white'
                }`}
              >
                {(sub.is_done || task.is_done) && (
                  <CheckSquare size={8} className="text-white" />
                )}
              </div>
              <span
                className={`text-xs ${
                  sub.is_done || task.is_done
                    ? 'line-through text-gray-400'
                    : 'text-gray-700 group-hover/sub:text-blue-600'
                }`}
              >
                {sub.text}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DealTasksPanel;
