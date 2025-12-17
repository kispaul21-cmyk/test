import { useState, useEffect } from 'react';
import { CheckSquare, Wrench, ArrowRight, ArrowLeft } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import TasksTab from '../tasks/TasksTab';
import { getCrmTools } from '../../constants/crmTools';
import { useEmployeesContext } from '../../contexts/EmployeesContext';

const DealRightPanel = ({
  selectedDeal,
  participants = [],
  dealTasks,
  addTask,
  toggleTask,
  toggleSubtask,
  deleteTask,
  stages = [],
  updateStage,
  updateSubstage,
  // BigPage callback
  onOpenBigPage,
  currentEmployee,
  // Новые пропсы для редактирования задач
  updateTaskAssignee,
  updateTaskPriority,
  updateTaskDueDate,
  getTaskParticipants,
  addTaskParticipant,
  removeTaskParticipant
}) => {
  // Получаем сотрудников из контекста
  const employeesContext = useEmployeesContext();
  const employees = employeesContext?.employees || [];

  const [mainTab, setMainTab] = useState('tools');
  const [tools, setTools] = useState(() => getCrmTools());

  // Слушаем изменения инструментов из настроек
  useEffect(() => {
    const handleToolsChange = () => setTools(getCrmTools());
    window.addEventListener('crmToolsChanged', handleToolsChange);
    return () => window.removeEventListener('crmToolsChanged', handleToolsChange);
  }, []);

  // Получить иконку по имени
  const getIconComponent = (iconName) => {
    return LucideIcons[iconName] || Wrench;
  };

  if (!selectedDeal) return null;

  // Проверка прав: может менять этапы только ответственный за текущий этап
  const dealCurrentStage = stages.find(s => s.id === selectedDeal?.stage && !s.is_substage);
  const dealCurrentSubstage = selectedDeal?.substage ? stages.find(s => s.id === selectedDeal.substage) : null;
  const stageOwner = dealCurrentSubstage?.assigned_to || dealCurrentStage?.assigned_to;
  const isStageOwner = currentEmployee?.id && String(stageOwner) === String(currentEmployee.id);

  // Фильтруем только включённые инструменты
  const enabledTools = tools.filter(t => t.enabled);

  return (
    <div className="w-full bg-white flex flex-col h-full">
      {/* Табы: Инструменты | Задачи */}
      <div className="border-b border-gray-100 bg-white flex-shrink-0">
        {/* Табы — 50px */}
        <div className="h-[50px] flex items-center px-2 gap-1">
          <button
            onClick={() => setMainTab('tools')}
            className={`flex-1 h-9 px-3 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
              mainTab === 'tools'
                ? 'bg-slate-800 text-white'
                : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            <Wrench size={14} className="inline mr-1.5" />
            Инструменты
          </button>
          <button
            onClick={() => setMainTab('tasks')}
            className={`flex-1 h-9 px-3 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
              mainTab === 'tasks'
                ? 'bg-slate-800 text-white'
                : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            <CheckSquare size={14} className="inline mr-1.5" />
            Задачи
          </button>
        </div>
        {/* Подзаголовок — 50px */}
        <div className="h-[50px] flex items-center px-4 border-t border-gray-100">
          <span className="text-sm text-gray-500">
            {mainTab === 'tools' ? 'Выберите инструмент' : 'Управление задачами'}
          </span>
        </div>
      </div>

      {/* Быстрые действия — 50px */}
      {(() => {
        // Этапы в прямом порядке как в настройках
        const mainStages = stages.filter(s => !s.is_substage);
        const currentIdx = mainStages.findIndex(s => s.id === selectedDeal.stage);
        const isFirstStage = currentIdx <= 0;
        const isLastStage = currentIdx >= mainStages.length - 1;

        const isNextDisabled = isLastStage || !isStageOwner;
        const isPrevDisabled = isFirstStage || !isStageOwner;

        return (
          <div className="h-[50px] flex items-center px-3 gap-2 border-b border-gray-100 bg-gray-50 flex-shrink-0">
            {/* Кнопка Назад - возврат на предыдущий этап */}
            <button
              onClick={() => {
                if (!isStageOwner) return;
                if (currentIdx > 0) {
                  updateStage && updateStage(selectedDeal.id, mainStages[currentIdx - 1].id, currentEmployee?.id);
                }
              }}
              disabled={isPrevDisabled}
              className={`h-10 px-3 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-1.5 active:scale-95 ${
                isPrevDisabled ? 'opacity-50 cursor-not-allowed' : ''
              }`}
              style={{
                background: 'rgba(245,158,11,0.15)',
                color: '#d97706'
              }}
              title={!isStageOwner ? 'Только ответственный за этап может передвигать сделку' : 'Вернуть на предыдущий этап'}
            >
              <ArrowLeft size={16} />
              Назад
            </button>
            {/* Кнопка Далее - переход на следующий этап */}
            <button
              onClick={() => {
                if (!isStageOwner) return;
                if (currentIdx >= 0 && currentIdx < mainStages.length - 1) {
                  updateStage && updateStage(selectedDeal.id, mainStages[currentIdx + 1].id, currentEmployee?.id);
                }
              }}
              disabled={isNextDisabled}
              className={`flex-1 h-10 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 active:scale-95 ${
                isNextDisabled ? 'opacity-50 cursor-not-allowed' : ''
              }`}
              style={{
                background: 'rgba(16,185,129,0.15)',
                color: '#059669'
              }}
              title={!isStageOwner ? 'Только ответственный за этап может передвигать сделку' : ''}
            >
              Далее
              <ArrowRight size={16} />
            </button>
            <button
              className="h-10 px-3 bg-white hover:bg-gray-100 border border-gray-200 text-slate-600 rounded-lg text-sm font-medium transition-all active:scale-95"
            >
              Отложить
            </button>
          </div>
        );
      })()}

      {/* Контент */}
      <div className="flex-1 overflow-y-auto">
        {mainTab === 'tools' && (
          <div className="bg-white min-h-full">
            {enabledTools.length === 0 ? (
              <div className="text-center text-gray-400 py-12">
                <Wrench size={32} className="mx-auto mb-3 opacity-30" />
                <p className="text-sm">Нет инструментов</p>
                <p className="text-xs mt-1">Добавьте в Настройках → CRM</p>
              </div>
            ) : (
              enabledTools.map(tool => {
                const Icon = getIconComponent(tool.icon);
                const unfinishedTasksCount = tool.id === 'tasks'
                  ? dealTasks?.filter(t => !t.is_done).length || 0
                  : 0;

                // Конвертируем HEX в rgba для фона иконки
                const hexToRgba = (hex, alpha) => {
                  const r = parseInt(hex.slice(1, 3), 16);
                  const g = parseInt(hex.slice(3, 5), 16);
                  const b = parseInt(hex.slice(5, 7), 16);
                  return `rgba(${r},${g},${b},${alpha})`;
                };

                return (
                  <button
                    key={tool.id}
                    onClick={() => onOpenBigPage && onOpenBigPage(tool.id)}
                    className="h-[50px] w-full px-3 flex items-center gap-2.5 border-b border-gray-100 text-left hover:bg-gray-100 transition-colors"
                  >
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ background: hexToRgba(tool.color || '#6B7280', 0.15) }}
                    >
                      <Icon size={16} style={{ color: tool.color || '#6B7280' }} />
                    </div>
                    <span className="font-medium text-sm text-slate-700 flex-1">{tool.title}</span>

                    {/* Бейдж с количеством незавершённых задач */}
                    {unfinishedTasksCount > 0 && (
                      <span className="bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded">
                        {unfinishedTasksCount}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}

        {mainTab === 'tasks' && (
          <TasksTab
            dealId={selectedDeal.id}
            dealTitle={selectedDeal.title}
            dealTasks={dealTasks}
            addTask={addTask}
            toggleTask={toggleTask}
            toggleSubtask={toggleSubtask}
            deleteTask={deleteTask}
            employees={employees}
            stages={stages}
            cardStyle={true}
            currentEmployee={currentEmployee}
            updateSubstage={updateSubstage}
            updateStage={updateStage}
            deal={selectedDeal}
            updateTaskAssignee={updateTaskAssignee}
            updateTaskPriority={updateTaskPriority}
            updateTaskDueDate={updateTaskDueDate}
            getTaskParticipants={getTaskParticipants}
            addTaskParticipant={addTaskParticipant}
            removeTaskParticipant={removeTaskParticipant}
          />
        )}
      </div>
    </div>
  );
};

export default DealRightPanel;
