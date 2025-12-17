import React, { useState, useEffect } from 'react';
import { CheckSquare, Trash2, ChevronDown, ChevronRight, MessageSquare, Calendar, Clock, X, Plus, User, Edit2, Wrench } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import TasksLeftPanel from './TasksLeftPanel';
import TaskReminderToast from './TaskReminderToast';
import TaskModal from './TaskModal';
import DateTimePicker from '../common/DateTimePicker';
import { useMessages } from '../../hooks/useMessages';
import { useEmployeesContext } from '../../contexts/EmployeesContext';

// CRM components for deal view
import DealRightPanel from '../deals/DealRightPanel';
import ResizablePanel from '../shared/ResizablePanel';
import CrmChat from '../chat/CrmChat';
import BigPage from '../shared/BigPage';
import TasksTab from './TasksTab';
import Timeline from '../shared/Timeline';
import ProductsTab from '../shared/ProductsTab';
import DocumentsTab from '../shared/DocumentsTab';
import InfoPanel from '../shared/InfoPanel';
import { getCrmTools } from '../../constants/crmTools';

const TasksView = ({
    tasks,
    deals,
    stages = [],
    updateStage,
    updateSubstage,
    filter,
    setFilter,
    newTaskText,
    setNewTaskText,
    addTask,
    toggleTask,
    toggleSubtask,
    deleteTask,
    updateTaskDueDate,
    updateTaskAssignee,
    updateTaskPriority,
    getTaskParticipants,
    addTaskParticipant,
    removeTaskParticipant,
    isSavingTask,
    openCompanyCard,
    currentEmployee
}) => {
    // Получаем сотрудников из контекста
    const employeesContext = useEmployeesContext();
    const employees = employeesContext?.employees || [];

    const [selectedTask, setSelectedTask] = useState(null);
    const [reminders, setReminders] = useState([]);
    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [filters, setFilters] = useState({
        status: 'all',
        deadline: 'all',
        priority: 'all'
    });

    // BigPage state
    const [bigPageOpen, setBigPageOpen] = useState(false);
    const [bigPageContent, setBigPageContent] = useState(null);
    const [tools, setTools] = useState(() => getCrmTools());

    // Слушаем изменения инструментов из настроек
    useEffect(() => {
        const handleToolsChange = () => setTools(getCrmTools());
        window.addEventListener('crmToolsChanged', handleToolsChange);
        return () => window.removeEventListener('crmToolsChanged', handleToolsChange);
    }, []);

    // Получить иконку по имени
    const getIconComponent = (iconName) => LucideIcons[iconName] || Wrench;

    // Найти инструмент по ID
    const getToolById = (toolId) => tools.find(t => t.id === toolId);

    // Открыть BigPage
    const handleOpenBigPage = (toolId) => {
        if (bigPageContent === toolId && bigPageOpen) {
            handleCloseBigPage();
            return;
        }
        if (bigPageOpen) {
            setBigPageOpen(false);
            setTimeout(() => {
                setBigPageContent(toolId);
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        setBigPageOpen(true);
                    });
                });
            }, 300);
        } else {
            setBigPageContent(toolId);
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    setBigPageOpen(true);
                });
            });
        }
    };

    // Закрыть BigPage
    const handleCloseBigPage = () => {
        setBigPageOpen(false);
        setTimeout(() => setBigPageContent(null), 300);
    };

    // Find deal if task is linked
    const selectedDeal = selectedTask?.deal_id
        ? deals.find(d => d.id === selectedTask.deal_id)
        : null;

    // Get messages and participants for selected deal
    const messages = useMessages(selectedDeal?.id);

    // Deal tasks
    const dealTasks = selectedDeal
        ? tasks.filter(t => t.deal_id === selectedDeal.id)
        : [];

    // Check for upcoming task reminders
    useEffect(() => {
        const checkReminders = () => {
            const now = new Date();
            const upcomingTasks = tasks.filter(task => {
                if (task.is_done || !task.due_date) return false;

                const dueDate = new Date(task.due_date);
                const hoursUntilDue = (dueDate - now) / (1000 * 60 * 60);

                return hoursUntilDue <= 1;
            });

            setReminders(upcomingTasks);
        };

        checkReminders();
        const interval = setInterval(checkReminders, 60000);

        return () => clearInterval(interval);
    }, [tasks]);

    const dismissReminder = (taskId) => {
        setReminders(prev => prev.filter(r => r.id !== taskId));
    };

    return (
        <div className="flex-1 flex h-full overflow-hidden">
            <TaskReminderToast reminders={reminders} onDismiss={dismissReminder} />

            {/* Left Panel - Tasks list (resizable) */}
            <ResizablePanel
                defaultWidth={320}
                minWidth={280}
                maxWidth={570}
                side="left"
            >
                <TasksLeftPanel
                    tasks={tasks}
                    deals={deals}
                    stages={stages}
                    currentEmployee={currentEmployee}
                    updateStage={updateStage}
                    updateSubstage={updateSubstage}
                    selectedTask={selectedTask}
                    setSelectedTask={setSelectedTask}
                    filters={filters}
                    setFilters={setFilters}
                    onCreateTask={() => setIsTaskModalOpen(true)}
                    deleteTask={deleteTask}
                />
            </ResizablePanel>

            {/* Center Panel */}
            <div className="flex-1 bg-gray-50 flex flex-col overflow-hidden border-l border-gray-200 relative">
                {selectedTask ? (
                    selectedDeal ? (
                        <>
                            {/* Deal view - CrmChat включает header, progress, participants и чат */}
                            <CrmChat
                                selectedDeal={selectedDeal}
                                dealTasks={dealTasks}
                                addTask={addTask}
                                toggleTask={toggleTask}
                                toggleSubtask={toggleSubtask}
                                deleteTask={deleteTask}
                                newMessage=""
                                setNewMessage={() => {}}
                                sendMessage={() => {}}
                                currentUserId="test-user-123"
                                stages={stages}
                                updateStage={updateStage}
                                participants={messages.participants}
                                addParticipant={messages.addParticipant}
                                employees={employees}
                                hideStageSelector={true}
                                updateSubstage={updateSubstage}
                                currentEmployee={currentEmployee}
                            />

                            {/* BigPage - выезжающая панель инструментов */}
                            {bigPageContent && (() => {
                                const tool = getToolById(bigPageContent);
                                if (!tool) return null;
                                const IconComp = getIconComponent(tool.icon);
                                return (
                                    <BigPage
                                        isOpen={bigPageOpen}
                                        onClose={handleCloseBigPage}
                                        title={tool.title}
                                        icon={IconComp}
                                        iconColor={tool.color}
                                    >
                                        {bigPageContent === 'tasks' && (
                                            <TasksTab
                                                dealId={selectedDeal.id}
                                                dealTitle={selectedDeal?.title}
                                                dealTasks={dealTasks}
                                                addTask={addTask}
                                                toggleTask={toggleTask}
                                                toggleSubtask={toggleSubtask}
                                                deleteTask={deleteTask}
                                                employees={employees}
                                                currentEmployee={currentEmployee}
                                                stages={stages}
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
                                        {bigPageContent === 'history' && (
                                            <Timeline dealId={selectedDeal.id} />
                                        )}
                                        {bigPageContent === 'products' && (
                                            <ProductsTab dealId={selectedDeal.id} />
                                        )}
                                        {(bigPageContent === 'docs' || bigPageContent === 'documents') && (
                                            <DocumentsTab dealId={selectedDeal.id} />
                                        )}
                                        {bigPageContent === 'info' && (
                                            <InfoPanel
                                                selectedDeal={selectedDeal}
                                                stages={stages}
                                                updateStage={updateStage}
                                                openCompanyCard={openCompanyCard}
                                                participants={messages.participants}
                                                addParticipant={messages.addParticipant}
                                                deleteParticipant={messages.deleteParticipant}
                                                employees={employees}
                                                currentEmployee={currentEmployee}
                                            />
                                        )}
                                        {/* Кастомные инструменты - заглушка */}
                                        {!['tasks', 'history', 'products', 'docs', 'documents', 'info'].includes(bigPageContent) && (
                                            <div className="flex flex-col items-center justify-center h-full text-gray-400">
                                                <IconComp size={64} style={{ color: tool.color }} className="mb-4 opacity-50" />
                                                <p className="text-xl font-semibold mb-2">{tool.title}</p>
                                                <p className="text-sm">Контент для этого инструмента пока не реализован</p>
                                            </div>
                                        )}
                                    </BigPage>
                                );
                            })()}
                        </>
                    ) : (
                        // Task view - show task details (no deal)
                        <TaskDetailPanel
                            task={selectedTask}
                            deals={deals}
                            toggleTask={toggleTask}
                            toggleSubtask={toggleSubtask}
                            deleteTask={deleteTask}
                            updateTaskDueDate={updateTaskDueDate}
                            onClose={() => setSelectedTask(null)}
                        />
                    )
                ) : (
                    <EmptyState
                        newTaskText={newTaskText}
                        setNewTaskText={setNewTaskText}
                        addTask={addTask}
                    />
                )}
            </div>

            {/* Right Panel - only for deals */}
            {selectedDeal && (
                <ResizablePanel
                    defaultWidth={400}
                    minWidth={350}
                    maxWidth={600}
                    side="right"
                >
                    <DealRightPanel
                        selectedDeal={selectedDeal}
                        stages={stages}
                        updateStage={updateStage}
                        updateSubstage={updateSubstage}
                        openCompanyCard={openCompanyCard}
                        participants={messages.participants}
                        addParticipant={messages.addParticipant}
                        deleteParticipant={messages.deleteParticipant}
                        dealTasks={dealTasks}
                        addTask={addTask}
                        toggleTask={toggleTask}
                        toggleSubtask={toggleSubtask}
                        deleteTask={deleteTask}
                        onOpenBigPage={handleOpenBigPage}
                        currentEmployee={currentEmployee}
                        updateTaskAssignee={updateTaskAssignee}
                        updateTaskPriority={updateTaskPriority}
                        updateTaskDueDate={updateTaskDueDate}
                        getTaskParticipants={getTaskParticipants}
                        addTaskParticipant={addTaskParticipant}
                        removeTaskParticipant={removeTaskParticipant}
                    />
                </ResizablePanel>
            )}

            {/* Task Modal */}
            <TaskModal
                isOpen={isTaskModalOpen}
                onClose={() => setIsTaskModalOpen(false)}
                onSave={(taskData) => {
                    addTask(taskData);
                    setIsTaskModalOpen(false);
                }}
                deals={deals}
                employees={employees}
                currentEmployee={currentEmployee}
                isSaving={isSavingTask}
            />
        </div>
    );
};

// Task Detail Panel
const TaskDetailPanel = ({ task, deals, toggleTask, toggleSubtask, deleteTask, updateTaskDueDate, onClose }) => {
    const [isExpanded, setIsExpanded] = useState(true);

    const hasSubtasks = task.subtasks && task.subtasks.length > 0;
    const deal = deals.find(d => d.id === task.deal_id);

    const formatDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const getDueDateColor = () => {
        if (!task.due_date) return 'bg-gray-100 text-gray-600';
        const now = new Date();
        const dueDate = new Date(task.due_date);
        const hoursUntilDue = (dueDate - now) / (1000 * 60 * 60);

        if (hoursUntilDue < 0) return 'bg-red-100 text-red-700 border-red-200';
        if (hoursUntilDue < 24) return 'bg-yellow-100 text-yellow-700 border-yellow-200';
        return 'bg-green-100 text-green-700 border-green-200';
    };

    const handleSetDueDate = (dateTimeString) => {
        if (dateTimeString) {
            updateTaskDueDate(task.id, dateTimeString);
        }
        setShowDatePicker(false);
    };

    // Calculate subtasks progress
    const completedSubtasks = hasSubtasks ? task.subtasks.filter(s => s.is_done).length : 0;
    const progressPercent = hasSubtasks ? Math.round((completedSubtasks / task.subtasks.length) * 100) : 0;

    return (
        <div className="flex flex-col h-full">
            {/* Header */}
            <div className="bg-white border-b border-gray-200 px-6 py-4">
                <div className="flex items-start justify-between">
                    <div className="flex-1">
                        {/* Task Status + Title */}
                        <div className="flex items-center gap-3 mb-2">
                            <button
                                onClick={() => toggleTask(task)}
                                className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition flex-shrink-0 ${
                                    task.is_done
                                        ? 'bg-green-500 border-green-500 text-white'
                                        : 'border-gray-300 hover:border-blue-500'
                                }`}
                            >
                                {task.is_done && <CheckSquare size={14} />}
                            </button>

                            <h1 className={`text-xl font-bold ${task.is_done ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                                {task.text}
                            </h1>
                        </div>

                        {/* Meta info */}
                        <div className="flex items-center gap-4 text-sm text-gray-500">
                            {deal && (
                                <span className="flex items-center gap-1.5 bg-blue-50 text-blue-600 px-2 py-1 rounded">
                                    <MessageSquare size={14} />
                                    {deal.title}
                                </span>
                            )}
                            {task.assignee && (
                                <span className="flex items-center gap-1.5">
                                    <User size={14} />
                                    {task.assignee}
                                </span>
                            )}
                            {task.created_at && (
                                <span className="flex items-center gap-1.5">
                                    <Calendar size={14} />
                                    Создана: {formatDate(task.created_at)}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => deleteTask(task.id)}
                            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                            title="Удалить задачу"
                        >
                            <Trash2 size={18} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
                {/* Due Date Section */}
                <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Clock size={20} className="text-gray-400" />
                            <div>
                                <div className="text-sm font-medium text-gray-700">Срок выполнения</div>
                                {task.due_date ? (
                                    <div className={`text-sm mt-1 px-2 py-1 rounded inline-block ${getDueDateColor()}`}>
                                        {formatDate(task.due_date)}
                                    </div>
                                ) : (
                                    <div className="text-sm text-gray-400 mt-1">Не установлен</div>
                                )}
                            </div>
                        </div>
                        <DateTimePicker
                            value={task.due_date}
                            onChange={(date) => handleSetDueDate(date)}
                            placeholder="Установить срок"
                            showTime={true}
                        />
                    </div>
                </div>

                {/* Subtasks Section */}
                {hasSubtasks && (
                    <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
                        <div
                            className="flex items-center justify-between cursor-pointer"
                            onClick={() => setIsExpanded(!isExpanded)}
                        >
                            <div className="flex items-center gap-3">
                                <CheckSquare size={20} className="text-gray-400" />
                                <div>
                                    <div className="text-sm font-medium text-gray-700">
                                        Подзадачи ({completedSubtasks}/{task.subtasks.length})
                                    </div>
                                    <div className="text-xs text-gray-400 mt-0.5">
                                        Прогресс: {progressPercent}%
                                    </div>
                                </div>
                            </div>
                            {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                        </div>

                        {/* Progress bar */}
                        <div className="mt-3 h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-blue-500 transition-all duration-300"
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>

                        {/* Subtasks list */}
                        {isExpanded && (
                            <div className="mt-4 space-y-2">
                                {task.subtasks.map((sub, idx) => (
                                    <div
                                        key={idx}
                                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer"
                                        onClick={() => toggleSubtask(task, idx)}
                                    >
                                        <div className={`w-4 h-4 rounded border flex items-center justify-center transition ${
                                            sub.is_done || task.is_done
                                                ? 'bg-green-500 border-green-500'
                                                : 'border-gray-300 hover:border-blue-500'
                                        }`}>
                                            {(sub.is_done || task.is_done) && <CheckSquare size={10} className="text-white" />}
                                        </div>
                                        <span className={`text-sm ${
                                            sub.is_done || task.is_done
                                                ? 'text-gray-400 line-through'
                                                : 'text-gray-700'
                                        }`}>
                                            {sub.text}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Description Section */}
                <div className="bg-white rounded-xl border border-gray-200 p-4">
                    <div className="flex items-center gap-3 mb-3">
                        <Edit2 size={20} className="text-gray-400" />
                        <div className="text-sm font-medium text-gray-700">Описание</div>
                    </div>
                    <div className="text-sm text-gray-500">
                        {task.description || 'Нет описания'}
                    </div>
                </div>
            </div>
        </div>
    );
};

// Empty State - when no task is selected
const EmptyState = ({ newTaskText, setNewTaskText, addTask }) => {
    const handleAddTask = () => {
        if (newTaskText.trim()) {
            addTask(newTaskText);
        }
    };

    return (
        <div className="flex-1 flex flex-col items-center justify-center p-8">
            <CheckSquare size={64} className="text-gray-300 mb-4" />
            <h2 className="text-xl font-semibold text-gray-400 mb-2">Выберите задачу</h2>
            <p className="text-gray-400 mb-6">или создайте новую</p>

            {/* Quick add task */}
            <div className="w-full max-w-md bg-white rounded-xl border border-gray-200 shadow-sm p-4">
                <div className="flex gap-3">
                    <input
                        type="text"
                        value={newTaskText}
                        onChange={(e) => setNewTaskText(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddTask()}
                        placeholder="Новая задача..."
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                        onClick={handleAddTask}
                        disabled={!newTaskText.trim()}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white rounded-lg text-sm font-medium transition flex items-center gap-2"
                    >
                        <Plus size={16} />
                        Добавить
                    </button>
                </div>
            </div>
        </div>
    );
};

export default TasksView;
