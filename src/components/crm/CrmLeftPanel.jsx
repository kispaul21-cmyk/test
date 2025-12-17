import React, { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import CrmStages from './CrmStages';
import CrmList from './CrmList';

const CrmLeftPanel = ({
    stages,
    deals,
    activeStageId,
    setActiveStageId,
    selectedDeal,
    setSelectedDeal,
    onFilterClick,
    deleteDeal,
    tasks = []
}) => {
    // Состояние активной вкладки (сохраняется в localStorage)
    const [activeTab, setActiveTab] = useState(() => {
        return localStorage.getItem('crmLeftTab') || 'funnel';
    });

    // Состояние поиска
    const [searchQuery, setSearchQuery] = useState('');

    // Сохранение выбранной вкладки
    useEffect(() => {
        localStorage.setItem('crmLeftTab', activeTab);
    }, [activeTab]);

    // Слушатель события переключения на воронку (из контекстного меню)
    useEffect(() => {
        const handleSwitchToFunnel = () => {
            const savedTab = localStorage.getItem('crmLeftTab');
            if (savedTab === 'funnel') {
                setActiveTab('funnel');
            }
        };

        // Слушатель для автоматического переключения на "СДЕЛКИ" после создания сделки
        const handleStorageChange = () => {
            const savedTab = localStorage.getItem('crmLeftTab');
            if (savedTab && savedTab !== activeTab) {
                setActiveTab(savedTab);
            }
        };

        window.addEventListener('switchToFunnelTab', handleSwitchToFunnel);
        window.addEventListener('storage', handleStorageChange);

        return () => {
            window.removeEventListener('switchToFunnelTab', handleSwitchToFunnel);
            window.removeEventListener('storage', handleStorageChange);
        };
    }, [activeTab]);

    // Переключение вкладки
    const handleTabChange = (tab) => {
        setActiveTab(tab);
        setSearchQuery(''); // Сбрасываем поиск при переключении
    };

    // Обработчик клика на этап - обновляем activeStageId
    const handleStageClick = (stageId) => {
        setActiveStageId(stageId);
        setSelectedDeal(null);
    };

    // Состояние для анимации
    const [isTransitioning, setIsTransitioning] = useState(false);

    // Плавное переключение табов с анимацией
    const handleTabChangeWithAnimation = (tab) => {
        if (tab === activeTab) return; // Если уже на этой вкладке, ничего не делаем

        setIsTransitioning(true);
        setTimeout(() => {
            handleTabChange(tab);
            setIsTransitioning(false);
        }, 150); // Длительность fade-out
    };

    return (
        <div className="flex flex-col h-full bg-white border-r border-gray-200">
            {/* Табы ВОРОНКА / СДЕЛКИ - h-12 как у правой панели */}
            <div className="h-12 flex border-b border-gray-200 bg-gray-50">
                <button
                    className={`flex-1 px-4 text-xs font-semibold uppercase tracking-wider transition-all duration-200 ease-in-out border-b-2 ${
                        activeTab === 'funnel'
                            ? 'text-blue-600 border-blue-600 bg-white'
                            : 'text-gray-600 border-transparent hover:text-gray-800 hover:bg-gray-100'
                    }`}
                    onClick={() => handleTabChangeWithAnimation('funnel')}
                >
                    Воронка
                </button>
                <button
                    className={`flex-1 px-4 text-xs font-semibold uppercase tracking-wider transition-all duration-200 ease-in-out border-b-2 ${
                        activeTab === 'deals'
                            ? 'text-blue-600 border-blue-600 bg-white'
                            : 'text-gray-600 border-transparent hover:text-gray-800 hover:bg-gray-100'
                    }`}
                    onClick={() => handleTabChangeWithAnimation('deals')}
                >
                    Сделки
                </button>
            </div>

            {/* Поиск (контекстный) - стиль как у старой версии */}
            <div className="h-10 flex items-center px-4 gap-2 border-b border-gray-100">
                <Search size={16} className="text-gray-400" />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={activeTab === 'funnel' ? 'Поиск по этапам...' : 'Поиск по сделкам...'}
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
            </div>

            {/* Контент (Воронка или Сделки) с анимацией */}
            <div className={`flex-1 overflow-y-auto transition-all duration-150 ease-in-out ${
                isTransitioning
                    ? 'opacity-0 translate-y-1'
                    : 'opacity-100 translate-y-0'
            }`}>
                {activeTab === 'funnel' ? (
                    <CrmStages
                        stages={stages}
                        deals={deals}
                        activeStageId={activeStageId}
                        setActiveStageId={setActiveStageId}
                        setSelectedDeal={setSelectedDeal}
                        stagesSearchQuery={searchQuery}
                        setStagesSearchQuery={setSearchQuery}
                        onFilterClick={onFilterClick}
                        isCollapsed={false}
                        setIsCollapsed={() => {}}
                        hideHeader={true}
                        onStageClick={handleStageClick}
                    />
                ) : (
                    <CrmList
                        currentDeals={searchQuery
                            ? deals.filter(d =>
                                d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                (d.company_name && d.company_name.toLowerCase().includes(searchQuery.toLowerCase()))
                              )
                            : deals
                        }
                        setSelectedDeal={setSelectedDeal}
                        dealsSearchQuery={searchQuery}
                        stages={stages}
                        tasks={tasks}
                        activeStageId={activeStageId}
                    />
                )}
            </div>
        </div>
    );
};

export default CrmLeftPanel;
