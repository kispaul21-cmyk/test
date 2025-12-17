import { useRef, useEffect, useState } from 'react';
import { Send, Smile, Paperclip, CheckSquare, ChevronDown, ChevronRight, ListChecks, Phone, Mail, MoreHorizontal, MessageSquare, Trophy, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../../supabase';
import { getIconByName, getSavedStageIcons } from '../../constants/stageIcons';
import { detectSpecialType, getRegularStages, calculateSubstageProgress, calculateDealProgress } from '../../utils/progressUtils';
import ParticipantsRow from '../shared/ParticipantsRow';

// Конвертация HEX в RGB строку для rgba()
const hexToRgb = (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
        ? `${parseInt(result[1], 16)},${parseInt(result[2], 16)},${parseInt(result[3], 16)}`
        : '107,114,128';
};

// Получить тёмный оттенок цвета для текста
const getDarkerShade = (hex) => {
    if (!hex) return '#6B7280';
    // Простое затемнение - уменьшаем яркость
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!result) return '#6B7280';
    const r = Math.max(0, parseInt(result[1], 16) - 40);
    const g = Math.max(0, parseInt(result[2], 16) - 40);
    const b = Math.max(0, parseInt(result[3], 16) - 40);
    return `rgb(${r},${g},${b})`;
};

const CrmChat = ({
    selectedDeal,
    chatStream,
    dealTasks,
    addTask,
    toggleTask,
    toggleSubtask,
    deleteTask,
    newMessage,
    setNewMessage,
    sendMessage,
    currentUserId,
    // Новые пропсы для header
    stages = [],
    updateStage,
    participants = [],
    addParticipant,
    employees = [],
    // Скрыть селектор этапа (для Tasks view)
    hideStageSelector = false,
    // Для исполнителя - подэтапы
    updateSubstage,
    currentEmployee
}) => {
    const [messages, setMessages] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isStageDropdownOpen, setIsStageDropdownOpen] = useState(false);
    const [isSubstageDropdownOpen, setIsSubstageDropdownOpen] = useState(false);
    const [savedIcons, setSavedIcons] = useState(getSavedStageIcons());
    const messagesEndRef = useRef(null);

    // DEBUG: Проверка пропсов
    console.log('[CrmChat] render:', {
        dealId: selectedDeal?.id,
        hasNewMessage: newMessage !== undefined,
        hasSendMessage: typeof sendMessage === 'function',
        hasSetNewMessage: typeof setNewMessage === 'function'
    });

    // Проверка прав на перемещение сделки между этапами
    // Логика:
    // - Если у этапа НЕТ исполнителя → ответственный за сделку или админ
    // - Если у этапа ЕСТЬ исполнитель → только исполнитель или админ
    const dealCurrentStage = stages.find(s => s.id === selectedDeal?.stage && !s.is_substage);
    const dealCurrentSubstage = selectedDeal?.substage ? stages.find(s => s.id === selectedDeal.substage) : null;
    const stageOwner = dealCurrentSubstage?.assigned_to || dealCurrentStage?.assigned_to;
    const isStageOwner = currentEmployee?.id && String(stageOwner) === String(currentEmployee.id);
    const isDealResponsible = currentEmployee?.id && String(selectedDeal?.responsible_id) === String(currentEmployee.id);
    const isAdmin = currentEmployee?.role === 'admin' || currentEmployee?.role === 'head_of_sales';
    const stageHasExecutor = !!stageOwner;
    // Нет исполнителя → ответственный/админ, есть исполнитель → исполнитель/админ
    const canMoveStage = isAdmin || (stageHasExecutor ? isStageOwner : isDealResponsible);

    // Обновление иконок при изменении в настройках
    useEffect(() => {
        const handleIconsChange = () => setSavedIcons(getSavedStageIcons());
        window.addEventListener('stageIconsChanged', handleIconsChange);
        return () => window.removeEventListener('stageIconsChanged', handleIconsChange);
    }, []);

    useEffect(() => {
        if (selectedDeal?.id) {
            fetchMessages(true); // Показываем loading только при смене сделки
        }
    }, [selectedDeal?.id]);

    const fetchMessages = async (showLoading = false) => {
        console.log('[CrmChat] fetchMessages вызван, dealId:', selectedDeal?.id);
        if (showLoading) setIsLoading(true);

        const { data, error } = await supabase
            .from('crm_messages')
            .select('*')
            .eq('deal_id', selectedDeal.id)
            .eq('chat_type', 'general')
            .order('created_at', { ascending: true });

        console.log('[CrmChat] fetchMessages результат:', { error, count: data?.length });
        if (error) {
            console.error('[CrmChat] fetchMessages ОШИБКА:', error.code, error.message);
        } else if (data) {
            setMessages(data);
            scrollToBottom();
        }

        if (showLoading) setIsLoading(false);
    };

    const handleSendMessage = async () => {
        console.log('[CrmChat] handleSendMessage:', { dealId: selectedDeal?.id, message: newMessage });
        if (!newMessage.trim()) {
            console.warn('[CrmChat] handleSendMessage: пустое сообщение');
            return;
        }

        // Проверяем, это задача или обычное сообщение
        if (newMessage.startsWith('#')) {
            console.log('[CrmChat] handleSendMessage: это задача, вызываю sendMessage');
            sendMessage();
            return;
        }

        const messageData = {
            deal_id: selectedDeal.id,
            text: newMessage,
            chat_type: 'general',
            is_me: true
        };
        console.log('[CrmChat] handleSendMessage INSERT:', messageData);

        const { data, error } = await supabase.from('crm_messages').insert(messageData).select();

        console.log('[CrmChat] handleSendMessage результат:', { data, error });
        if (error) {
            console.error('[CrmChat] handleSendMessage ОШИБКА:', error.code, error.message, error.details);
        } else {
            setNewMessage('');
            fetchMessages();
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    const scrollToBottom = () => {
        setTimeout(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
    };

    const formatTime = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    };

    if (!selectedDeal) {
        return (
            <div className="flex items-center justify-center h-full bg-gray-50">
                <div className="text-gray-400">Выберите сделку</div>
            </div>
        );
    }

    // Текущий этап
    const currentStage = stages.find(s => s.id === selectedDeal.stage);

    // Объединяем сообщения и задачи в один поток
    const combinedStream = [
        ...messages.map(m => ({ ...m, type: 'message' })),
        ...dealTasks.map(t => ({ ...t, type: 'task', created_at: t.created_at || new Date().toISOString() }))
    ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

    // Форматирование суммы (короткий формат: 8.2M, 150K)
    const formatSum = (value) => {
        if (!value) return null;
        if (value >= 1000000) {
            const m = value / 1000000;
            return (m % 1 === 0 ? m : m.toFixed(1)) + 'M ₽';
        }
        if (value >= 1000) {
            const k = value / 1000;
            return (k % 1 === 0 ? k : k.toFixed(1)) + 'K ₽';
        }
        return value + ' ₽';
    };

    return (
        <div className="flex-1 flex flex-col overflow-hidden relative">
            {/* Шапка сделки — как в v5 HTML */}
            <div className="bg-white border-b border-gray-100 flex-shrink-0">
                {/* Строка 1: Шапка — 50px */}
                <div className="h-[50px] px-4 flex items-center justify-between border-b border-gray-100">
                    {/* Левая часть: Логотип + Название + Компания */}
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-gradient-to-br from-amber-400 to-orange-500 rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-md">
                            {(selectedDeal.company_name || selectedDeal.title || '??').substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                            <h1 className="font-bold text-slate-800 text-sm">{selectedDeal.title || 'Без названия'}</h1>
                            <div className="text-xs text-gray-500">{selectedDeal.company_name || 'Без компании'}</div>
                        </div>
                    </div>

                    {/* Правая часть: Кнопки + Сумма + Меню */}
                    <div className="flex items-center gap-2">
                        <a
                            href={selectedDeal.contact_phone ? `tel:${selectedDeal.contact_phone}` : '#'}
                            className={`h-9 px-3 bg-green-500 hover:bg-green-600 text-white rounded-lg font-semibold text-sm transition-all flex items-center gap-1.5 shadow-md active:scale-95 ${!selectedDeal.contact_phone ? 'opacity-50 cursor-not-allowed' : ''}`}
                            onClick={(e) => !selectedDeal.contact_phone && e.preventDefault()}
                        >
                            <Phone size={16} />
                            Позвонить
                        </a>
                        <a
                            href={selectedDeal.contact_email ? `mailto:${selectedDeal.contact_email}` : '#'}
                            className={`h-9 px-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold text-sm transition-all flex items-center gap-1.5 shadow-md active:scale-95 ${!selectedDeal.contact_email ? 'opacity-50 cursor-not-allowed' : ''}`}
                            onClick={(e) => !selectedDeal.contact_email && e.preventDefault()}
                        >
                            <Mail size={16} />
                            Написать
                        </a>
                        {(selectedDeal.value || selectedDeal.amount) && (
                            <div className="h-9 px-3 bg-gray-100 rounded-lg flex items-center">
                                <span className="text-base font-bold text-slate-800">
                                    {formatSum(selectedDeal.value || selectedDeal.amount)}
                                </span>
                            </div>
                        )}
                        <button className="w-9 h-9 hover:bg-gray-100 rounded-lg flex items-center justify-center transition-colors">
                            <MoreHorizontal size={20} className="text-gray-400" />
                        </button>
                    </div>
                </div>

                {/* Строка 2: Прогресс — 50px */}
                <div className="h-[50px] flex items-center px-4 border-b border-gray-100">
                    {stages && stages.filter(s => !s.is_substage).length > 0 && (() => {
                        // Используем утилиты для единообразного расчёта
                        const regularStagesDisplay = getRegularStages(stages);
                        const totalRegular = regularStagesDisplay.length;
                        const currentStageIndex = regularStagesDisplay.findIndex(s => s.id === selectedDeal.stage);
                        const invertedProgress = totalRegular - 1 - currentStageIndex;

                        // Прогресс по подэтапам
                        const currentStageSubstages = stages.filter(s => s.is_substage && s.parent_id === selectedDeal.stage);
                        const substageIndex = currentStageSubstages.findIndex(s => s.id === selectedDeal.substage);
                        const substageProgress = currentStageSubstages.length > 0 && substageIndex >= 0
                            ? (currentStageSubstages.length - substageIndex) / currentStageSubstages.length
                            : 0;

                        // Используем единую функцию расчёта процента
                        const displayPercent = calculateDealProgress({
                            stages,
                            stageId: selectedDeal.stage,
                            substageId: selectedDeal.substage
                        });

                        return (
                            <div className="relative flex-1 h-1.5 flex gap-1">
                                {regularStagesDisplay.map((stage, idx) => (
                                    <div
                                        key={stage.id}
                                        className="flex-1 rounded-full overflow-hidden relative"
                                        style={{ backgroundColor: '#e2e8f0' }}
                                        title={stage.name}
                                    >
                                        <div
                                            className="absolute inset-0 rounded-full transition-all duration-500"
                                            style={{
                                                backgroundColor: idx < invertedProgress ? '#10b981' : idx === invertedProgress ? '#fbbf24' : 'transparent',
                                                width: idx <= invertedProgress ? '100%' : '0%'
                                            }}
                                        />
                                    </div>
                                ))}
                                {currentStageIndex >= 0 && (
                                    <div
                                        className="absolute top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-amber-400 text-white text-[10px] font-bold shadow transition-all duration-500 z-10"
                                        style={{
                                            left: `calc(${(invertedProgress + substageProgress) * (100 / totalRegular)}% - 14px)`
                                        }}
                                    >
                                        {displayPercent}%
                                    </div>
                                )}
                            </div>
                        );
                    })()}
                </div>

                {/* Строка 3: Участники + Селектор этапа — 50px */}
                <div className="h-[50px] px-4 flex items-center justify-between">
                    {/* Участники */}
                    <ParticipantsRow
                        participants={participants}
                        employees={employees}
                        size="lg"
                        maxDisplay={4}
                        showLabel
                        onAdd={addParticipant ? (empId) => {
                            // addParticipant expects (dealId, employeeId, role)
                            addParticipant(selectedDeal.id, empId, 'Участник');
                        } : null}
                    />

                    {/* Селектор этапа — стиль v6 HTML */}
                    {!hideStageSelector && currentStage && (() => {
                        // Используем утилиты для единообразного расчёта
                        const mainStagesOriginal = stages.filter(s => !s.is_substage);
                        const regularStages = getRegularStages(stages);

                        // Финальные этапы: сначала "Успешно" (won), потом "Проиграно" (lost)
                        const finalStages = mainStagesOriginal
                            .filter(s => detectSpecialType(s.name))
                            .sort((a, b) => {
                                const typeA = detectSpecialType(a.name);
                                const typeB = detectSpecialType(b.name);
                                if (typeA === 'won') return -1;
                                if (typeB === 'won') return 1;
                                return 0;
                            });

                        // Иконка текущего этапа
                        const specialType = detectSpecialType(currentStage.name);
                        const savedIconName = savedIcons[currentStage.id];
                        const StageIcon = specialType === 'won' ? Trophy
                            : specialType === 'lost' ? XCircle
                            : savedIconName ? getIconByName(savedIconName) : MessageSquare;
                        const stageColor = specialType === 'won' ? '#22C55E'
                            : specialType === 'lost' ? '#EF4444'
                            : currentStage.color || '#f59e0b';

                        return (
                            <div className="relative">
                                <button
                                    id="stage-selector"
                                    onClick={() => setIsStageDropdownOpen(!isStageDropdownOpen)}
                                    className="h-10 px-3 rounded-lg text-sm font-medium transition-all flex items-center gap-2.5 hover:opacity-80"
                                    style={{ background: `rgba(${hexToRgb(stageColor)}, 0.15)` }}
                                >
                                    {/* Иконка в box'е */}
                                    <div
                                        className="w-7 h-7 rounded-lg flex items-center justify-center"
                                        style={{ background: `rgba(${hexToRgb(stageColor)}, 0.25)` }}
                                    >
                                        <StageIcon size={16} style={{ color: stageColor }} />
                                    </div>
                                    {/* Название этапа */}
                                    <span style={{ color: getDarkerShade(stageColor) }}>
                                        {currentStage.name}
                                    </span>
                                    {/* Прогресс бейдж */}
                                    <span
                                        className="text-xs px-1.5 py-0.5 rounded font-medium"
                                        style={{
                                            background: `rgba(${hexToRgb(stageColor)}, 0.2)`,
                                            color: getDarkerShade(stageColor)
                                        }}
                                    >
                                        {specialType ? 100 : calculateDealProgress({
                                            stages,
                                            stageId: selectedDeal.stage,
                                            substageId: selectedDeal.substage
                                        })}%
                                    </span>
                                    <ChevronDown
                                        size={16}
                                        style={{ color: stageColor }}
                                        className={`transition-transform ${isStageDropdownOpen ? 'rotate-180' : ''}`}
                                    />
                                </button>

                                {/* Dropdown этапов */}
                                <AnimatePresence>
                                {isStageDropdownOpen && (
                                    <>
                                        <div
                                            className="fixed inset-0 z-40"
                                            onClick={() => setIsStageDropdownOpen(false)}
                                        />
                                        <motion.div
                                            initial={{ opacity: 0, y: -8, scale: 0.96 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: -8, scale: 0.96 }}
                                            transition={{ duration: 0.15 }}
                                            className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-50 min-w-[220px] py-2 overflow-hidden">
                                            <div className="px-3 py-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                                                Сменить этап
                                            </div>
                                            {/* Обычные этапы */}
                                            {regularStages.map((stage, idx) => {
                                                const iconName = savedIcons[stage.id];
                                                const Icon = iconName ? getIconByName(iconName) : MessageSquare;
                                                const isActive = stage.id === selectedDeal.stage;
                                                const sColor = stage.color || '#9ca3af';

                                                return (
                                                    <button
                                                        key={stage.id}
                                                        disabled={!canMoveStage}
                                                        onClick={() => {
                                                            if (!canMoveStage) return;
                                                            updateStage && updateStage(selectedDeal.id, stage.id, currentEmployee?.id);
                                                            setIsStageDropdownOpen(false);
                                                        }}
                                                        className={`w-full px-3 py-2 text-left flex items-center gap-2.5 transition-all ${!canMoveStage ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'}`}
                                                        style={isActive ? { background: `rgba(${hexToRgb(sColor)}, 0.1)` } : {}}
                                                        title={!canMoveStage ? 'Нет прав для изменения этапа' : ''}
                                                    >
                                                        <div
                                                            className="w-7 h-7 rounded-lg flex items-center justify-center"
                                                            style={{ background: `rgba(${hexToRgb(sColor)}, 0.15)` }}
                                                        >
                                                            <Icon size={14} style={{ color: sColor }} />
                                                        </div>
                                                        <span className={`flex-1 text-sm ${isActive ? 'font-medium' : ''}`} style={isActive ? { color: getDarkerShade(sColor) } : {}}>
                                                            {stage.name}
                                                        </span>
                                                        {isActive && (
                                                            <CheckSquare size={16} style={{ color: sColor }} />
                                                        )}
                                                    </button>
                                                );
                                            })}

                                            {/* Разделитель и финальные этапы */}
                                            {finalStages.length > 0 && (
                                                <>
                                                    <div className="h-px bg-gray-100 my-2" />
                                                    {finalStages.map(stage => {
                                                        const sType = detectSpecialType(stage.name);
                                                        const isActive = stage.id === selectedDeal.stage;
                                                        const sColor = sType === 'won' ? '#22C55E' : '#EF4444';
                                                        const Icon = sType === 'won' ? Trophy : XCircle;

                                                        return (
                                                            <button
                                                                key={stage.id}
                                                                disabled={!canMoveStage}
                                                                onClick={() => {
                                                                    if (!canMoveStage) return;
                                                                    updateStage && updateStage(selectedDeal.id, stage.id, currentEmployee?.id);
                                                                    setIsStageDropdownOpen(false);
                                                                }}
                                                                className={`w-full px-3 py-2 text-left flex items-center gap-2.5 transition-all ${
                                                                    !canMoveStage ? 'opacity-50 cursor-not-allowed' : (sType === 'won' ? 'hover:bg-green-50' : 'hover:bg-red-50')
                                                                }`}
                                                                style={isActive ? { background: `rgba(${hexToRgb(sColor)}, 0.1)` } : {}}
                                                                title={!canMoveStage ? 'Нет прав для изменения этапа' : ''}
                                                            >
                                                                <div
                                                                    className="w-7 h-7 rounded-lg flex items-center justify-center"
                                                                    style={{ background: `rgba(${hexToRgb(sColor)}, 0.15)` }}
                                                                >
                                                                    <Icon size={14} style={{ color: sColor }} />
                                                                </div>
                                                                <span className={`flex-1 text-sm font-medium ${
                                                                    sType === 'won' ? 'text-green-700' : 'text-red-700'
                                                                }`}>
                                                                    {stage.name}
                                                                </span>
                                                                {isActive && (
                                                                    <CheckSquare size={16} style={{ color: sColor }} />
                                                                )}
                                                            </button>
                                                        );
                                                    })}
                                                </>
                                            )}
                                        </motion.div>
                                    </>
                                )}
                                </AnimatePresence>
                            </div>
                        );
                    })()}

                    {/* Селектор подэтапов — для исполнителя (когда hideStageSelector=true) */}
                    {hideStageSelector && updateSubstage && currentStage && (() => {
                        // Получаем подэтапы текущего основного этапа
                        const substages = stages.filter(s => s.is_substage && s.parent_id === currentStage.id);
                        if (substages.length === 0) return null;

                        // Текущий подэтап сделки
                        const currentSubstage = substages.find(s => s.id === selectedDeal?.substage);
                        const substageColor = currentSubstage?.color || '#6366f1';
                        const substageIcon = currentSubstage
                            ? (savedIcons[currentSubstage.id] ? getIconByName(savedIcons[currentSubstage.id]) : ChevronRight)
                            : ChevronRight;
                        const SubstageIcon = substageIcon;

                        return (
                            <div className="relative ml-2">
                                <button
                                    id="substage-selector"
                                    onClick={() => setIsSubstageDropdownOpen(!isSubstageDropdownOpen)}
                                    className="h-10 px-3 rounded-lg text-sm font-medium transition-all flex items-center gap-2.5 hover:opacity-80"
                                    style={{ background: `rgba(${hexToRgb(substageColor)}, 0.15)` }}
                                >
                                    {/* Иконка в box'е */}
                                    <div
                                        className="w-7 h-7 rounded-lg flex items-center justify-center"
                                        style={{ background: `rgba(${hexToRgb(substageColor)}, 0.25)` }}
                                    >
                                        <SubstageIcon size={16} style={{ color: substageColor }} />
                                    </div>
                                    {/* Название подэтапа */}
                                    <span style={{ color: getDarkerShade(substageColor) }}>
                                        {currentSubstage?.name || 'Выбрать подэтап'}
                                    </span>
                                    <ChevronDown
                                        size={16}
                                        style={{ color: substageColor }}
                                        className={`transition-transform ${isSubstageDropdownOpen ? 'rotate-180' : ''}`}
                                    />
                                </button>

                                {/* Dropdown подэтапов */}
                                <AnimatePresence>
                                {isSubstageDropdownOpen && (
                                    <>
                                        <div
                                            className="fixed inset-0 z-40"
                                            onClick={() => setIsSubstageDropdownOpen(false)}
                                        />
                                        <motion.div
                                            initial={{ opacity: 0, y: -8, scale: 0.96 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: -8, scale: 0.96 }}
                                            transition={{ duration: 0.15 }}
                                            className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-50 min-w-[220px] py-2 overflow-hidden">
                                            <div className="px-3 py-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                                                Сменить подэтап
                                            </div>
                                            {substages.map((sub, idx) => {
                                                const iconName = savedIcons[sub.id];
                                                const Icon = iconName ? getIconByName(iconName) : ChevronRight;
                                                const isActive = sub.id === selectedDeal?.substage;
                                                const sColor = sub.color || '#6366f1';

                                                // Используем утилиту для единообразного расчёта прогресса
                                                const progressPct = calculateSubstageProgress({
                                                    stages,
                                                    stageId: selectedDeal?.stage,
                                                    substageIndex: idx,
                                                    totalSubstages: substages.length
                                                });

                                                return (
                                                    <button
                                                        key={sub.id}
                                                        disabled={!canMoveStage}
                                                        onClick={() => {
                                                            if (!canMoveStage) return;
                                                            updateSubstage && updateSubstage(selectedDeal.id, sub.id);
                                                            setIsSubstageDropdownOpen(false);
                                                        }}
                                                        className={`w-full px-3 py-2 text-left flex items-center gap-2.5 transition-all ${!canMoveStage ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'}`}
                                                        style={isActive ? { background: `rgba(${hexToRgb(sColor)}, 0.1)` } : {}}
                                                        title={!canMoveStage ? 'Нет прав для изменения этапа' : ''}
                                                    >
                                                        <div
                                                            className="w-7 h-7 rounded-lg flex items-center justify-center"
                                                            style={{ background: `rgba(${hexToRgb(sColor)}, 0.15)` }}
                                                        >
                                                            <Icon size={14} style={{ color: sColor }} />
                                                        </div>
                                                        <span className={`flex-1 text-sm ${isActive ? 'font-medium' : ''}`} style={isActive ? { color: getDarkerShade(sColor) } : {}}>
                                                            {sub.name}
                                                        </span>
                                                        <span className="text-xs text-gray-400">{progressPct}%</span>
                                                        {isActive && (
                                                            <CheckSquare size={16} style={{ color: sColor }} />
                                                        )}
                                                    </button>
                                                );
                                            })}
                                        </motion.div>
                                    </>
                                )}
                                </AnimatePresence>
                            </div>
                        );
                    })()}
                </div>
            </div>

            {/* Сообщения */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 bg-gray-50">
                {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                        <div className="text-gray-400">Загрузка...</div>
                    </div>
                ) : combinedStream.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                        <div className="text-gray-400">
                            <p className="text-lg mb-2">Пока нет сообщений</p>
                            <p className="text-sm">Начните обсуждение по этой заявке</p>
                        </div>
                    </div>
                ) : (
                    combinedStream.map((item) => {
                        if (item.type === 'task') {
                            return (
                                <TaskBubble
                                    key={`task-${item.id}`}
                                    task={item}
                                    toggleTask={toggleTask}
                                    toggleSubtask={toggleSubtask}
                                    deleteTask={deleteTask}
                                />
                            );
                        }

                        const isMyMessage = item.is_me || item.sender_user_id === currentUserId;

                        return (
                            <div
                                key={item.id}
                                className={`flex ${isMyMessage ? 'justify-end' : 'justify-start'}`}
                            >
                                <div className={`max-w-[70%] ${isMyMessage ? 'items-end' : 'items-start'} flex flex-col`}>
                                    {!isMyMessage && (
                                        <div className="text-xs font-medium text-gray-600 mb-1 px-1">
                                            {item.sender?.email || 'Неизвестный'}
                                        </div>
                                    )}

                                    <div
                                        className={`rounded-2xl px-4 py-3 shadow-sm ${
                                            isMyMessage
                                                ? 'bg-blue-600 text-white rounded-tr-none'
                                                : 'bg-white text-slate-800 border border-gray-200 rounded-tl-none'
                                        }`}
                                    >
                                        <div className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                                            {item.text}
                                        </div>
                                    </div>

                                    <div className="text-xs text-gray-400 mt-1 px-1">
                                        {formatTime(item.created_at)}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Превью задачи при вводе с # */}
            {newMessage.startsWith('#') && newMessage.trim().length > 1 && (
                <div className="mx-6 mb-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="text-xs font-semibold text-blue-700 mb-2 flex items-center gap-1">
                        <ListChecks size={12} />
                        Превью задачи:
                    </div>
                    <div className="space-y-1">
                        {newMessage.split('\n').filter(line => line.trim() !== '').map((line, idx) => {
                            const isMainTask = idx === 0;
                            const text = isMainTask ? line.replace('#', '').trim() : line.trim();
                            return (
                                <div key={idx} className={`flex items-center gap-2 ${isMainTask ? 'font-semibold text-slate-800' : 'text-slate-600 text-sm ml-4'}`}>
                                    <div className={`${isMainTask ? 'w-4 h-4' : 'w-3 h-3'} rounded border border-gray-300 bg-white flex-shrink-0`} />
                                    <span>{text}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Поле ввода */}
            <div className="bg-white border-t border-gray-200 px-6 py-4">
                <div className="flex gap-3 items-end">
                    <button className="flex-shrink-0 w-10 h-10 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 transition-colors">
                        <Paperclip size={20} />
                    </button>

                    <div className="flex-1 bg-gray-100 rounded-2xl px-4 py-2 flex items-center gap-2">
                        <textarea
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            onKeyPress={handleKeyPress}
                            placeholder="Сообщение или #Задача..."
                            className="flex-1 bg-transparent outline-none resize-none text-sm"
                            rows={1}
                            style={{ maxHeight: '120px' }}
                        />
                        <button className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors">
                            <Smile size={20} />
                        </button>
                    </div>

                    <button
                        onClick={handleSendMessage}
                        disabled={!newMessage.trim()}
                        className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center text-white transition-colors shadow-sm"
                    >
                        <Send size={20} />
                    </button>
                </div>
            </div>
        </div>
    );
};

// Компактный пузырь задачи
const TaskBubble = ({ task, toggleTask, toggleSubtask, deleteTask }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const hasSubtasks = task.subtasks && task.subtasks.length > 0;

    return (
        <div className="flex justify-start">
            <div className="max-w-[70%] flex flex-col items-start">
                <div className={`bg-white border border-gray-200 rounded-2xl rounded-tl-none shadow-sm overflow-hidden ${task.is_done ? 'opacity-60' : ''}`}>
                    <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 flex items-center gap-2">
                        <ListChecks size={14} className="text-blue-600" />
                        <span className="text-xs font-semibold text-gray-500 uppercase">Задача</span>
                    </div>

                    <div className="px-4 py-3 flex items-center gap-3">
                        <button
                            onClick={() => toggleTask(task)}
                            className={`w-5 h-5 rounded border flex-shrink-0 flex items-center justify-center transition ${
                                task.is_done
                                    ? 'bg-blue-600 border-blue-600 text-white'
                                    : 'border-gray-300 hover:border-blue-500'
                            }`}
                        >
                            {task.is_done && <CheckSquare size={12} />}
                        </button>
                        <span className={`text-sm ${task.is_done ? 'text-gray-400 line-through' : 'text-slate-800'}`}>
                            {task.text}
                        </span>
                        {hasSubtasks && (
                            <button
                                onClick={() => setIsExpanded(!isExpanded)}
                                className="text-gray-400 hover:text-blue-600 ml-auto"
                            >
                                {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                            </button>
                        )}
                    </div>

                    {hasSubtasks && isExpanded && (
                        <div className="px-4 pb-3 space-y-2">
                            {task.subtasks.map((sub, idx) => (
                                <div
                                    key={idx}
                                    className="flex items-center gap-2 pl-8 cursor-pointer"
                                    onClick={() => toggleSubtask(task, idx)}
                                >
                                    <div className={`w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center ${
                                        sub.is_done || task.is_done
                                            ? 'bg-blue-600 border-blue-600'
                                            : 'border-gray-300'
                                    }`}>
                                        {(sub.is_done || task.is_done) && <CheckSquare size={10} className="text-white" />}
                                    </div>
                                    <span className={`text-xs ${
                                        sub.is_done || task.is_done
                                            ? 'text-gray-400 line-through'
                                            : 'text-slate-600'
                                    }`}>
                                        {sub.text}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="text-xs text-gray-400 mt-1 px-1">
                    {task.created_at && new Date(task.created_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                </div>
            </div>
        </div>
    );
};

export default CrmChat;
