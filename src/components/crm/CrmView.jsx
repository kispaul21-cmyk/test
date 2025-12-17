import React, { useState, useEffect } from 'react';
import { MessageSquare, Search, X, SlidersHorizontal, Wrench } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import CrmStages from './CrmStages';
import CrmList from './CrmList';
import FilterPanel from '../shared/FilterPanel';
import ResizablePanel from '../shared/ResizablePanel';
import CrmChat from '../chat/CrmChat';
import PersonalChat from '../chat/PersonalChat';
import DealRightPanel from '../deals/DealRightPanel';
import LostDealsView from '../deals/LostDealsView';
import BigPage from '../shared/BigPage';
import { detectSpecialType } from '../../utils/progressUtils';
import TasksTab from '../tasks/TasksTab';
import TasksLeftPanel from '../tasks/TasksLeftPanel';
import Timeline from '../shared/Timeline';
import ProductsTab from '../shared/ProductsTab';
import DocumentsTab from '../shared/DocumentsTab';
import InfoPanel from '../shared/InfoPanel';
import { getCrmTools } from '../../constants/crmTools';
import { useEmployeesContext } from '../../contexts/EmployeesContext';

const CrmView = ({
    stages, deals, activeStageId, setActiveStageId, activeSubstageId, setActiveSubstageId,
    isStagesCollapsed, setIsStagesCollapsed,
    selectedDeal, setSelectedDeal,
    chatStream,
    tasks,
    dealTasks,
    currentDeals,
    addTask, toggleTask, editTask, toggleSubtask, deleteTask,
    quickTaskText, setQuickTaskText,
    newMessage, setNewMessage, sendMessage, replyTo, setReplyTo,
    openCompanyCard, updateStage, updateSubstage, handleFileUpload,
    editMessage, deleteMessage, forwardMessage,
    currentUserId,
    deleteDeal,
    participants,
    addParticipant,
    deleteParticipant,
    currentEmployee,
    // Функции для участников задач
    getTaskParticipants,
    addTaskParticipant,
    removeTaskParticipant,
    updateTaskAssignee,
    updateTaskPriority,
    updateTaskDueDate
}) => {
    // Получаем сотрудников из контекста
    const employeesContext = useEmployeesContext();
    const employees = employeesContext?.employees || [];

    // Режим левой панели: 'deals' (воронка/сделки) или 'tasks' (задачи)
    const [viewMode, setViewMode] = useState('deals');

    // Левая панель: таб 'funnel' или 'deals'
    const [leftPanelTab, setLeftPanelTab] = useState('funnel');

    // Один общий поиск для левой панели
    const [searchQuery, setSearchQuery] = useState('');

    // State для режима задач
    const [selectedTask, setSelectedTask] = useState(null);
    const [taskFilters, setTaskFilters] = useState({ status: 'all', deadline: 'all' });

    // Filter panel state
    const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    // Chat tab state (центральная область - только чаты)
    const [activeChat, setActiveChat] = useState('personal');

    // BigPage state
    const [bigPageOpen, setBigPageOpen] = useState(false);
    const [bigPageContent, setBigPageContent] = useState(null);

    // LostDealsView — открыт/закрыт (не зависит от активного этапа)
    const [isLostViewOpen, setIsLostViewOpen] = useState(false);

    // Динамические инструменты из настроек
    const [tools, setTools] = useState(() => getCrmTools());


    // Слушаем изменения инструментов
    useEffect(() => {
        const handleToolsChange = () => setTools(getCrmTools());
        window.addEventListener('crmToolsChanged', handleToolsChange);
        return () => window.removeEventListener('crmToolsChanged', handleToolsChange);
    }, []);

    // Получить иконку по имени
    const getIconComponent = (iconName) => {
        return LucideIcons[iconName] || Wrench;
    };

    // Найти инструмент по ID
    const getToolById = (toolId) => {
        return tools.find(t => t.id === toolId);
    };

    const handleOpenBigPage = (toolId) => {
        // Если тот же инструмент - закрываем
        if (bigPageContent === toolId && bigPageOpen) {
            handleCloseBigPage();
            return;
        }

        // Если другой инструмент открыт - сначала закрываем, потом открываем новый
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

    const handleCloseBigPage = () => {
        setBigPageOpen(false);
        // Контент очистим после анимации
        setTimeout(() => setBigPageContent(null), 300);
    };

    // Фильтрация сделок по дате
    const filteredDeals = deals.filter(deal => {
        if (!dateFrom && !dateTo) return true;
        const dealDate = new Date(deal.created_at);
        const matchesDateFrom = !dateFrom || dealDate >= new Date(dateFrom);
        const matchesDateTo = !dateTo || dealDate <= new Date(dateTo);
        return matchesDateFrom && matchesDateTo;
    });

    const handleClearFilters = () => {
        setDateFrom('');
        setDateTo('');
        setSearchQuery('');
    };

    // При выборе задачи - также выбрать связанную сделку
    const handleSelectTask = (task) => {
        setSelectedTask(task);
        if (task?.deal_id) {
            const deal = deals.find(d => d.id === task.deal_id);
            if (deal) setSelectedDeal(deal);
        }
    };

    return (
        <div className="flex flex-1 overflow-hidden">
            {/* 1. ЛЕВАЯ КОЛОНКА: ВОРОНКА + СДЕЛКИ (с табами) */}
            <ResizablePanel
                defaultWidth={300}
                minWidth={250}
                maxWidth={450}
                side="left"
            >
                <div className="h-full bg-white flex flex-col">
                    {viewMode === 'deals' ? (
                        <>
                            {/* Шапка с табами - ТОЛЬКО для режима воронки */}
                            <div className="border-b border-gray-100">
                                {/* Табы — 50px */}
                                <div className="h-[50px] flex items-center px-2 gap-1">
                                    <button
                                        onClick={() => setLeftPanelTab('funnel')}
                                        className={`flex-1 h-9 px-3 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                                            leftPanelTab === 'funnel'
                                                ? 'bg-slate-800 text-white'
                                                : 'text-gray-500 hover:bg-gray-100'
                                        }`}
                                    >
                                        Воронка
                                    </button>
                                    <button
                                        onClick={() => setLeftPanelTab('deals')}
                                        className={`flex-1 h-9 px-3 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                                            leftPanelTab === 'deals'
                                                ? 'bg-slate-800 text-white'
                                                : 'text-gray-500 hover:bg-gray-100'
                                        }`}
                                    >
                                        Сделки
                                        <span className="ml-1 text-[10px] opacity-70">
                                            ({activeStageId
                                                ? filteredDeals.filter(d => d.stage === activeStageId).length
                                                : filteredDeals.length})
                                        </span>
                                    </button>
                                </div>

                                {/* Поиск + Фильтр — 50px */}
                                <div className="h-[50px] flex items-center px-4 gap-2 border-t border-gray-100">
                                    <Search size={16} className="text-gray-400" />
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder={leftPanelTab === 'funnel' ? 'Поиск этапа...' : 'Поиск сделки...'}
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
                                        onClick={() => setIsFilterPanelOpen(true)}
                                        className="text-gray-400 hover:text-gray-600"
                                        title="Фильтры"
                                    >
                                        <SlidersHorizontal size={16} />
                                    </button>
                                </div>
                            </div>

                            {/* Контент воронки/сделок */}
                            <div className="flex-1 overflow-hidden relative">
                                {/* Воронка - уходит влево */}
                                <div
                                    className={`absolute inset-0 overflow-y-auto transition-all duration-300 ease-in-out ${
                                        leftPanelTab === 'funnel'
                                            ? 'translate-x-0 opacity-100'
                                            : '-translate-x-full opacity-0'
                                    }`}
                                >
                                    <CrmStages
                                        stages={stages}
                                        deals={filteredDeals}
                                        activeStageId={activeStageId}
                                        setActiveStageId={(stageId) => {
                                            setActiveStageId(stageId);
                                            setActiveSubstageId(null); // Сбрасываем под-этап
                                            // Проверяем тип этапа
                                            const newStage = stages.find(s => s.id === stageId);
                                            const isLost = detectSpecialType(newStage?.name) === 'lost';
                                            // Для "Проиграно" — открываем LostDealsView
                                            if (isLost) {
                                                setSelectedDeal(null);
                                                setIsLostViewOpen(true); // Открыть панель проигранных
                                                setLeftPanelTab('funnel'); // Оставляем на вкладке "Воронка"
                                            } else {
                                                setIsLostViewOpen(false); // Закрыть панель проигранных
                                                setLeftPanelTab('deals'); // Автопереключение только для обычных этапов
                                            }
                                        }}
                                        activeSubstageId={activeSubstageId}
                                        setActiveSubstageId={(substageId) => {
                                            setActiveSubstageId(substageId);
                                            // Автопереключение на сделки только если это не сброс (null)
                                            // и не этап "Проиграно"
                                            if (substageId !== null) {
                                                setLeftPanelTab('deals');
                                            }
                                        }}
                                        setSelectedDeal={setSelectedDeal}
                                        stagesSearchQuery={searchQuery}
                                        setStagesSearchQuery={setSearchQuery}
                                        onFilterClick={() => setIsFilterPanelOpen(true)}
                                        isCollapsed={false}
                                        setIsCollapsed={() => {}}
                                        hideHeader={true}
                                        searchInDeals={true}
                                    />
                                </div>

                                {/* Сделки - приходят справа */}
                                <div
                                    className={`absolute inset-0 overflow-y-auto transition-all duration-300 ease-in-out ${
                                        leftPanelTab === 'deals'
                                            ? 'translate-x-0 opacity-100'
                                            : 'translate-x-full opacity-0'
                                    }`}
                                >
                                    <CrmList
                                        currentDeals={filteredDeals
                                            .filter(d => !activeStageId || d.stage === activeStageId)
                                            .filter(d => activeSubstageId === null || d.substage === activeSubstageId)
                                            .filter(d => !searchQuery ||
                                                d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                                (d.company_name && d.company_name.toLowerCase().includes(searchQuery.toLowerCase()))
                                            )
                                        }
                                        setSelectedDeal={setSelectedDeal}
                                        dealsSearchQuery=""
                                        stages={stages}
                                        tasks={tasks}
                                        activeStageId={activeStageId}
                                        activeStage={stages.find(s => s.id === activeStageId)}
                                    />
                                </div>
                            </div>
                        </>
                    ) : (
                        /* Режим задач - TasksLeftPanel занимает ВСЮ высоту */
                        <TasksLeftPanel
                            tasks={tasks}
                            deals={deals}
                            selectedTask={selectedTask}
                            setSelectedTask={handleSelectTask}
                            filters={taskFilters}
                            setFilters={setTaskFilters}
                            onCreateTask={() => {}}
                            deleteTask={deleteTask}
                            onSwitchToDeals={() => setViewMode('deals')}
                        />
                    )}
                </div>
            </ResizablePanel>

            {/* 2. ЦЕНТР: ЧАТЫ (растягивается) */}
            <div className="flex-1 flex flex-col overflow-hidden relative">
                {(() => {
                    // Находим этап "Проиграно" для получения сделок
                    const lostStage = stages.find(s => detectSpecialType(s.name) === 'lost');
                    const lostDeals = lostStage ? (deals || []).filter(d => d.stage === lostStage.id) : [];
                    // LostDealsView показывается когда открыт И не выбрана сделка
                    const showLostView = isLostViewOpen && !selectedDeal;
                    const showChat = !!selectedDeal;

                    return (
                        <>
                            {/* LostDealsView — выезжает слева, исчезает мгновенно */}
                            <div
                                className={`absolute inset-0 flex flex-col ${
                                    showLostView
                                        ? 'translate-x-0 opacity-100 z-5 transition-all duration-300 ease-out'
                                        : '-translate-x-full opacity-0 z-0 pointer-events-none'
                                }`}
                            >
                                <LostDealsView
                                    deals={lostDeals}
                                    stages={stages}
                                    employees={employees}
                                    currentEmployee={currentEmployee}
                                    onSelectDeal={(deal) => {
                                        setSelectedDeal(deal);
                                        setIsLostViewOpen(false); // Закрыть LostDealsView
                                    }}
                                    onRestoreDeal={(deal) => {
                                        const prevStageId = deal.previous_stage || stages.find(s => !s.is_substage && !detectSpecialType(s.name))?.id;
                                        if (prevStageId && updateStage) {
                                            updateStage(deal.id, prevStageId, currentEmployee?.id);
                                        }
                                    }}
                                />
                            </div>

                            {/* CrmChat + BigPage — плавное появление */}
                            <div
                                className={`absolute inset-0 flex flex-col z-10 transition-opacity duration-300 ease-in-out ${
                                    showChat ? 'opacity-100' : 'opacity-0 pointer-events-none'
                                }`}
                            >
                                {selectedDeal && (
                                    <>
                                        <CrmChat
                                            selectedDeal={selectedDeal}
                                            dealTasks={dealTasks}
                                            addTask={addTask}
                                            toggleTask={toggleTask}
                                            toggleSubtask={toggleSubtask}
                                            deleteTask={deleteTask}
                                            newMessage={newMessage}
                                            setNewMessage={setNewMessage}
                                            sendMessage={sendMessage}
                                            currentUserId={currentUserId}
                                            stages={stages}
                                            updateStage={updateStage}
                                            updateSubstage={updateSubstage}
                                            participants={participants}
                                            addParticipant={addParticipant}
                                            employees={employees}
                                            currentEmployee={currentEmployee}
                                        />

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
                                                            dealTitle={selectedDeal.title}
                                                            dealTasks={dealTasks}
                                                            addTask={addTask}
                                                            toggleTask={toggleTask}
                                                            toggleSubtask={toggleSubtask}
                                                            deleteTask={deleteTask}
                                                            employees={employees}
                                                            currentEmployee={currentEmployee}
                                                            stages={stages}
                                                            updateStage={updateStage}
                                                            updateSubstage={updateSubstage}
                                                            deal={selectedDeal}
                                                            getTaskParticipants={getTaskParticipants}
                                                            addTaskParticipant={addTaskParticipant}
                                                            removeTaskParticipant={removeTaskParticipant}
                                                            updateTaskAssignee={updateTaskAssignee}
                                                            updateTaskPriority={updateTaskPriority}
                                                            updateTaskDueDate={updateTaskDueDate}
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
                                                            participants={participants}
                                                            addParticipant={addParticipant}
                                                            deleteParticipant={deleteParticipant}
                                                            employees={employees}
                                                            currentEmployee={currentEmployee}
                                                        />
                                                    )}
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
                                )}
                            </div>

                            {/* Placeholder — показывается когда нет ни LostView ни Chat */}
                            {!showLostView && !showChat && (
                                <div className="flex items-center justify-center h-full bg-gray-50">
                                    <div className="text-center max-w-md">
                                        <div className="text-gray-400 mb-4">
                                            <MessageSquare size={64} className="mx-auto mb-4 opacity-50" />
                                            <p className="text-xl font-semibold mb-2">Выберите заявку</p>
                                            <p className="text-sm">Выберите заявку из списка слева для начала работы</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    );
                })()}
            </div>

            {/* 3. ПРАВАЯ ПАНЕЛЬ — плавное появление */}
            <div
                className={`flex-shrink-0 h-full transition-opacity duration-300 ease-in-out ${
                    selectedDeal ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
                style={{ width: selectedDeal ? undefined : 0 }}
            >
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
                            participants={participants}
                            addParticipant={addParticipant}
                            deleteParticipant={deleteParticipant}
                            dealTasks={dealTasks}
                            addTask={addTask}
                            toggleTask={toggleTask}
                            toggleSubtask={toggleSubtask}
                            deleteTask={deleteTask}
                            onOpenBigPage={handleOpenBigPage}
                            currentEmployee={currentEmployee}
                            getTaskParticipants={getTaskParticipants}
                            addTaskParticipant={addTaskParticipant}
                            removeTaskParticipant={removeTaskParticipant}
                            updateTaskAssignee={updateTaskAssignee}
                            updateTaskPriority={updateTaskPriority}
                            updateTaskDueDate={updateTaskDueDate}
                        />
                    </ResizablePanel>
                )}
            </div>

            {/* 5. ПАНЕЛЬ ФИЛЬТРОВ */}
            <FilterPanel
                isOpen={isFilterPanelOpen}
                onClose={() => setIsFilterPanelOpen(false)}
                dateFrom={dateFrom}
                setDateFrom={setDateFrom}
                dateTo={dateTo}
                setDateTo={setDateTo}
                onClear={handleClearFilters}
            />
        </div>
    );
};

export default CrmView;