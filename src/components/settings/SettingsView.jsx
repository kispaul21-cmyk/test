import IntegrationModal from '../modals/IntegrationModal';
import MoySkladModal from '../modals/MoySkladModal';
import { useState, useEffect } from 'react';
import { hasPermission } from '../../constants/permissions';
import toast from 'react-hot-toast';
import { Trash2, GripVertical, Plus, MessageSquare, Palette, Settings, Building2, CheckSquare, TrendingUp, Plug, Type, Users, ChevronDown, ChevronRight, Shield, Trophy, XCircle } from 'lucide-react';
import { supabase } from '../../supabase';
import { Reorder, AnimatePresence, motion, useDragControls } from 'framer-motion';
import { FONT_SIZES } from '../../constants/fontSizes';
import IconPicker from './IconPicker';
import { saveStageIcon, getSavedStageIcons } from '../../constants/stageIcons';
import { detectSpecialType } from '../../utils/progressUtils';
import { getCrmTools, saveCrmTools, resetCrmTools, TOOL_ICONS, TOOL_COLORS, DEFAULT_CRM_TOOLS } from '../../constants/crmTools';
import { getProductTypes, saveProductTypes, resetProductTypes, PRODUCT_TYPE_ICONS, PRODUCT_TYPE_COLORS, MAX_PRODUCT_TYPES, DEFAULT_PRODUCT_TYPES } from '../../constants/productTypes';
import { Wrench, RotateCcw, Package } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { CustomSelect } from '../common';

// Вынесенные компоненты настроек
import TasksSettings from './TasksSettings';
import CompaniesSettings from './CompaniesSettings';
import AnalyticsSettings from './AnalyticsSettings';
import IntegrationsSettings from './IntegrationsSettings';
import EmployeesSettings from './EmployeesSettings';
import PermissionsSettings from './PermissionsSettings';

// Палитра цветов для сообщений (10 цветов)
const MESSAGE_COLORS = [
    { id: 'red', bg: 'bg-red-600', text: 'text-white', name: 'Красный' },
    { id: 'orange', bg: 'bg-orange-600', text: 'text-white', name: 'Оранжевый' },
    { id: 'amber', bg: 'bg-amber-600', text: 'text-white', name: 'Янтарь' },
    { id: 'yellow', bg: 'bg-yellow-500', text: 'text-white', name: 'Жёлтый' },
    { id: 'green', bg: 'bg-green-600', text: 'text-white', name: 'Зелёный' },
    { id: 'teal', bg: 'bg-teal-600', text: 'text-white', name: 'Бирюзовый' },
    { id: 'blue', bg: 'bg-blue-600', text: 'text-white', name: 'Синий' },
    { id: 'indigo', bg: 'bg-indigo-600', text: 'text-white', name: 'Индиго' },
    { id: 'purple', bg: 'bg-purple-600', text: 'text-white', name: 'Пурпурный' },
    { id: 'pink', bg: 'bg-pink-600', text: 'text-white', name: 'Розовый' },
];

const SETTINGS_SECTIONS = [
    { id: 'crm', name: 'CRM', icon: Settings },
    { id: 'employees', name: 'Сотрудники', icon: Users },
    { id: 'permissions', name: 'Права доступа', icon: Shield },
    { id: 'tasks', name: 'Задачи', icon: CheckSquare },
    { id: 'companies', name: 'Компании', icon: Building2 },
    { id: 'analytics', name: 'Аналитика', icon: TrendingUp },
    { id: 'integrations', name: 'Интеграции', icon: Plug },
];

// Компонент для перетаскиваемого этапа с useDragControls
const DraggableStageItem = ({ stage, children }) => {
    const dragControls = useDragControls();

    return (
        <Reorder.Item
            value={stage}
            dragListener={false}
            dragControls={dragControls}
            style={{ touchAction: 'none' }}
            whileDrag={{
                scale: 1.02,
                boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
                zIndex: 50,
                cursor: 'grabbing'
            }}
        >
            {children(dragControls)}
        </Reorder.Item>
    );
};

const SettingsView = ({ stages, onStagesChange, employees: employeesContext, currentEmployee }) => {
    const role = currentEmployee?.role || 'readonly';

    // Фильтруем секции по правам доступа
    const visibleSections = SETTINGS_SECTIONS.filter(section => {
        if (section.id === 'employees') return hasPermission(role, 'system', 'manage_employees');
        if (section.id === 'permissions') return hasPermission(role, 'system', 'manage_permissions');
        return true;
    });

    const [activeSection, setActiveSection] = useState('crm');
    const [localStages, setLocalStages] = useState(stages);
    const [newName, setNewName] = useState('');
    const [selectedColor, setSelectedColor] = useState('');
    const [stageIcons, setStageIcons] = useState(getSavedStageIcons());

    // Под-этапы (раскрытые этапы)
    const [expandedStages, setExpandedStages] = useState({});
    const [newSubstageName, setNewSubstageName] = useState('');
    const [addingSubstageFor, setAddingSubstageFor] = useState(null);

    // Выбранный этап для редактирования
    const [selectedStageId, setSelectedStageId] = useState(null);
    const selectedStage = localStages.find(s => s.id === selectedStageId);

    // Инструменты панели
    const [tools, setTools] = useState(() => getCrmTools());
    const [selectedToolId, setSelectedToolId] = useState(null);
    const [newToolName, setNewToolName] = useState('');
    const selectedTool = tools.find(t => t.id === selectedToolId);

    // Глобальные метки
    const [globalTags, setGlobalTags] = useState([]);
    const [newTagName, setNewTagName] = useState('');
    const [newTagColor, setNewTagColor] = useState('#3B82F6');
    const [selectedTagId, setSelectedTagId] = useState(null);
    const selectedTag = globalTags.find(t => t.id === selectedTagId);

    // Типы товаров
    const [productTypes, setProductTypes] = useState(() => getProductTypes());
    const [newProductTypeName, setNewProductTypeName] = useState('');
    const [selectedProductTypeId, setSelectedProductTypeId] = useState(null);
    const selectedProductType = productTypes.find(t => t.id === selectedProductTypeId);

    const TAG_COLORS = [
        '#3B82F6', '#10B981', '#8B5CF6', '#F59E0B',
        '#EF4444', '#EC4899', '#06B6D4', '#84CC16'
    ];

    const getIconComponent = (iconName) => {
        return LucideIcons[iconName] || LucideIcons.Wrench;
    };

    const handleToolChange = (id, field, value) => {
        const updated = tools.map(t => t.id === id ? { ...t, [field]: value } : t);
        setTools(updated);
        saveCrmTools(updated);
    };

    const handleAddTool = () => {
        if (!newToolName.trim()) return;
        const newTool = {
            id: `tool_${Date.now()}`,
            icon: 'Wrench',
            title: newToolName.trim(),
            color: TOOL_COLORS[tools.length % TOOL_COLORS.length],
            enabled: true
        };
        const updated = [...tools, newTool];
        setTools(updated);
        saveCrmTools(updated);
        setNewToolName('');
        toast.success('Инструмент добавлен');
    };

    const handleDeleteTool = (id) => {
        if (!confirm('Удалить инструмент?')) return;
        const updated = tools.filter(t => t.id !== id);
        setTools(updated);
        saveCrmTools(updated);
        if (selectedToolId === id) setSelectedToolId(null);
        toast.success('Инструмент удалён');
    };

    const handleResetTools = () => {
        if (!confirm('Сбросить инструменты к значениям по умолчанию?')) return;
        resetCrmTools();
        setTools(DEFAULT_CRM_TOOLS);
        setSelectedToolId(null);
        toast.success('Инструменты сброшены');
    };

    const handleReorderTools = (newOrder) => {
        setTools(newOrder);
        saveCrmTools(newOrder);
    };

    // Toggle expand/collapse
    const toggleStageExpand = (stageId) => {
        setExpandedStages(prev => ({ ...prev, [stageId]: !prev[stageId] }));
    };

    // Синхронизация localStages с props при внешних изменениях
    useEffect(() => {
        setLocalStages(stages);
    }, [stages]);

    // Загрузка глобальных меток
    useEffect(() => {
        const loadGlobalTags = async () => {
            const { data, error } = await supabase
                .from('crm_tags')
                .select('*')
                .order('position', { ascending: true });
            if (!error && data) {
                setGlobalTags(data);
            }
        };
        loadGlobalTags();
    }, []);

    // Message colors
    const [myMessageColor, setMyMessageColor] = useState(
        localStorage.getItem('myMessageColor') || 'blue'
    );
    const [incomingMessageColor, setIncomingMessageColor] = useState(
        localStorage.getItem('incomingMessageColor') || 'purple'
    );

    // Font size settings - CRM Global
    const [crmGlobalFontSize, setCrmGlobalFontSize] = useState(
        localStorage.getItem('crmGlobalFontSize') || 'm'
    );
    const [crmApplySidebar, setCrmApplySidebar] = useState(
        localStorage.getItem('crmApplySidebar') !== 'false'
    );
    const [crmApplyPipeline, setCrmApplyPipeline] = useState(
        localStorage.getItem('crmApplyPipeline') !== 'false'
    );
    const [crmApplyRightPanel, setCrmApplyRightPanel] = useState(
        localStorage.getItem('crmApplyRightPanel') !== 'false'
    );
    const [crmApplyChatHeader, setCrmApplyChatHeader] = useState(
        localStorage.getItem('crmApplyChatHeader') !== 'false'
    );

    // Font size settings - Chat Messages
    const [chatIncomingFontSize, setChatIncomingFontSize] = useState(
        localStorage.getItem('chatIncomingFontSize') || 'm'
    );
    const [chatOutgoingFontSize, setChatOutgoingFontSize] = useState(
        localStorage.getItem('chatOutgoingFontSize') || 'm'
    );
    const [chatEmojiSize, setChatEmojiSize] = useState(
        localStorage.getItem('chatEmojiSize') || 'm'
    );

    // Task settings
    const [reminderTime, setReminderTime] = useState(
        localStorage.getItem('taskReminderTime') || '60'
    );
    const [soundEnabled, setSoundEnabled] = useState(
        localStorage.getItem('taskSoundEnabled') !== 'false'
    );
    const [showCompleted, setShowCompleted] = useState(
        localStorage.getItem('taskShowCompleted') !== 'false'
    );

    // Company settings
    const [companySortBy, setCompanySortBy] = useState(
        localStorage.getItem('companySortBy') || 'name'
    );
    const [showLogos, setShowLogos] = useState(
        localStorage.getItem('companyShowLogos') !== 'false'
    );

    // Analytics settings
    const [analyticsPeriod, setAnalyticsPeriod] = useState(
        localStorage.getItem('analyticsPeriod') || 'month'
    );

    // Integration modal state
    const [isIntegrationModalOpen, setIsIntegrationModalOpen] = useState(false);
    const [isMoySkladModalOpen, setIsMoySkladModalOpen] = useState(false);

    // Save message colors to localStorage
    useEffect(() => {
        localStorage.setItem('myMessageColor', myMessageColor);
        window.dispatchEvent(new CustomEvent('messageColorsChanged'));
    }, [myMessageColor]);

    useEffect(() => {
        localStorage.setItem('incomingMessageColor', incomingMessageColor);
        window.dispatchEvent(new CustomEvent('messageColorsChanged'));
    }, [incomingMessageColor]);

    // Save font size settings
    useEffect(() => {
        localStorage.setItem('crmGlobalFontSize', crmGlobalFontSize);
        window.dispatchEvent(new CustomEvent('fontSizeChanged'));
    }, [crmGlobalFontSize]);

    useEffect(() => {
        localStorage.setItem('crmApplySidebar', crmApplySidebar);
        window.dispatchEvent(new CustomEvent('fontSizeChanged'));
    }, [crmApplySidebar]);

    useEffect(() => {
        localStorage.setItem('crmApplyPipeline', crmApplyPipeline);
        window.dispatchEvent(new CustomEvent('fontSizeChanged'));
    }, [crmApplyPipeline]);

    useEffect(() => {
        localStorage.setItem('crmApplyRightPanel', crmApplyRightPanel);
        window.dispatchEvent(new CustomEvent('fontSizeChanged'));
    }, [crmApplyRightPanel]);

    useEffect(() => {
        localStorage.setItem('crmApplyChatHeader', crmApplyChatHeader);
        window.dispatchEvent(new CustomEvent('fontSizeChanged'));
    }, [crmApplyChatHeader]);

    useEffect(() => {
        localStorage.setItem('chatIncomingFontSize', chatIncomingFontSize);
        window.dispatchEvent(new CustomEvent('fontSizeChanged'));
    }, [chatIncomingFontSize]);

    useEffect(() => {
        localStorage.setItem('chatOutgoingFontSize', chatOutgoingFontSize);
        window.dispatchEvent(new CustomEvent('fontSizeChanged'));
    }, [chatOutgoingFontSize]);

    useEffect(() => {
        localStorage.setItem('chatEmojiSize', chatEmojiSize);
        window.dispatchEvent(new CustomEvent('fontSizeChanged'));
    }, [chatEmojiSize]);

    // Save task settings
    useEffect(() => {
        localStorage.setItem('taskReminderTime', reminderTime);
    }, [reminderTime]);

    useEffect(() => {
        localStorage.setItem('taskSoundEnabled', soundEnabled);
    }, [soundEnabled]);

    useEffect(() => {
        localStorage.setItem('taskShowCompleted', showCompleted);
    }, [showCompleted]);

    // Save company settings
    useEffect(() => {
        localStorage.setItem('companySortBy', companySortBy);
    }, [companySortBy]);

    useEffect(() => {
        localStorage.setItem('companyShowLogos', showLogos);
    }, [showLogos]);

    // Save analytics settings
    useEffect(() => {
        localStorage.setItem('analyticsPeriod', analyticsPeriod);
    }, [analyticsPeriod]);

    // Reorder stages — оптимистичное обновление без refetch
    const reorderStages = async (newOrder) => {
        const substages = localStages.filter(s => s.is_substage);
        const newLocalStages = [...newOrder, ...substages];
        setLocalStages(newLocalStages);

        try {
            const updates = newOrder.map((s, idx) =>
                supabase.from('crm_stages').update({ position: idx + 1 }).eq('id', s.id)
            );
            await Promise.all(updates);
            // НЕ вызываем onStagesChange() - локальное состояние уже правильное
        } catch (error) {
            toast.error('Ошибка сохранения порядка');
            onStagesChange(); // Только при ошибке - откат к серверу
        }
    };

    const addStage = async () => {
        if (!newName.trim()) return;
        const nextPosition = Math.max(...localStages.map(s => s.position || 0), 0) + 1;
        const chosenColor = selectedColor || '#3b82f6';
        await supabase.from('crm_stages').insert([{ name: newName, color: chosenColor, position: nextPosition }]);
        setNewName('');
        setSelectedColor('');
        onStagesChange();
    };

    const deleteStage = async (id) => {
        if (!confirm('Удалить этап?')) return;
        await supabase.from('crm_stages').delete().eq('id', id);
        onStagesChange();
    };

    const updateStageColor = async (id, color) => {
        await supabase.from('crm_stages').update({ color }).eq('id', id);
        onStagesChange();
    };

    // Обновление названия этапа (только если изменилось)
    const updateStageName = async (id, name, originalName) => {
        const trimmedName = name.trim();
        if (!trimmedName || trimmedName === originalName) return;
        await supabase.from('crm_stages').update({ name: trimmedName }).eq('id', id);
        onStagesChange();
    };

    // Назначение ответственного на этап
    const updateStageAssignee = async (stageId, employeeId) => {
        const value = employeeId ? parseInt(employeeId) : null;
        await supabase.from('crm_stages').update({ assigned_to: value }).eq('id', stageId);
        onStagesChange();
        toast.success(value ? 'Ответственный назначен' : 'Ответственный снят');
    };

    // Обновление иконки этапа
    const updateStageIcon = (stageId, iconName) => {
        saveStageIcon(stageId, iconName);
        setStageIcons(getSavedStageIcons());
    };

    // Группировка этапов
    const mainStages = localStages.filter(s => !s.is_substage);
    const getSubstages = (parentId) => localStages.filter(s => s.parent_id === parentId);

    // Разделяем на обычные и финальные этапы (Успешно/Проиграно)
    const regularStages = mainStages.filter(s => !detectSpecialType(s.name));
    const finalStages = mainStages.filter(s => detectSpecialType(s.name));

    // CRUD под-этапов
    const addSubstage = async (parentId) => {
        if (!newSubstageName.trim() || !parentId) return;
        const substages = getSubstages(parentId);
        if (substages.length >= 5) {
            toast.error('Максимум 5 под-этапов');
            return;
        }
        const parent = localStages.find(s => s.id === parentId);
        await supabase.from('crm_stages').insert([{
            name: newSubstageName,
            color: parent.color,
            position: substages.length + 1,
            parent_id: parentId,
            is_substage: true
        }]);
        setNewSubstageName('');
        setAddingSubstageFor(null);
        onStagesChange();
    };

    const deleteSubstage = async (id) => {
        await supabase.from('crm_stages').delete().eq('id', id);
        onStagesChange();
    };

    const updateSubstageColor = async (id, color) => {
        await supabase.from('crm_stages').update({ color }).eq('id', id);
        onStagesChange();
    };

    // CRUD для глобальных меток
    const addGlobalTag = async () => {
        if (!newTagName.trim()) return;
        const nextPosition = Math.max(...globalTags.map(t => t.position || 0), 0) + 1;
        const { data, error } = await supabase
            .from('crm_tags')
            .insert([{ name: newTagName.trim(), color: newTagColor, position: nextPosition }])
            .select();
        if (!error && data) {
            setGlobalTags([...globalTags, data[0]]);
            setNewTagName('');
            setNewTagColor('#3B82F6');
            toast.success('Метка добавлена');
        }
    };

    const updateGlobalTag = async (id, field, value) => {
        const { error } = await supabase.from('crm_tags').update({ [field]: value }).eq('id', id);
        if (!error) {
            setGlobalTags(globalTags.map(t => t.id === id ? { ...t, [field]: value } : t));
        }
    };

    const deleteGlobalTag = async (id) => {
        if (!confirm('Удалить метку? Она будет удалена со всех сделок.')) return;
        const { error } = await supabase.from('crm_tags').delete().eq('id', id);
        if (!error) {
            setGlobalTags(globalTags.filter(t => t.id !== id));
            if (selectedTagId === id) setSelectedTagId(null);
            toast.success('Метка удалена');
        }
    };

    const reorderGlobalTags = async (newOrder) => {
        setGlobalTags(newOrder);
        try {
            const updates = newOrder.map((t, idx) =>
                supabase.from('crm_tags').update({ position: idx + 1 }).eq('id', t.id)
            );
            await Promise.all(updates);
        } catch (error) {
            toast.error('Ошибка сохранения порядка');
        }
    };

    // CRUD для типов товаров
    const handleProductTypeChange = (id, field, value) => {
        const updated = productTypes.map(t => t.id === id ? { ...t, [field]: value } : t);
        setProductTypes(updated);
        saveProductTypes(updated);
    };

    const handleAddProductType = () => {
        if (!newProductTypeName.trim()) return;
        if (productTypes.length >= MAX_PRODUCT_TYPES) {
            toast.error(`Максимум ${MAX_PRODUCT_TYPES} типов товаров`);
            return;
        }
        const newType = {
            id: `type_${Date.now()}`,
            icon: 'Package',
            title: newProductTypeName.trim(),
            color: PRODUCT_TYPE_COLORS[productTypes.length % PRODUCT_TYPE_COLORS.length]
        };
        const updated = [...productTypes, newType];
        setProductTypes(updated);
        saveProductTypes(updated);
        setNewProductTypeName('');
        toast.success('Тип товара добавлен');
    };

    const handleDeleteProductType = (id) => {
        if (productTypes.length <= 1) {
            toast.error('Нельзя удалить последний тип товара');
            return;
        }
        if (!confirm('Удалить тип товара?')) return;
        const updated = productTypes.filter(t => t.id !== id);
        setProductTypes(updated);
        saveProductTypes(updated);
        if (selectedProductTypeId === id) setSelectedProductTypeId(null);
        toast.success('Тип товара удалён');
    };

    const handleReorderProductTypes = (newOrder) => {
        setProductTypes(newOrder);
        saveProductTypes(newOrder);
    };

    const handleResetProductTypes = () => {
        if (!confirm('Сбросить типы товаров к значениям по умолчанию?')) return;
        resetProductTypes();
        setProductTypes(DEFAULT_PRODUCT_TYPES);
        setSelectedProductTypeId(null);
        toast.success('Типы товаров сброшены');
    };

    return (
        <div className="flex-1 flex bg-[#eef1f5] overflow-hidden">
            {/* Sidebar */}
            <div className="w-64 bg-white border-r border-gray-200 p-6 overflow-y-auto">
                <h2 className="text-2xl font-bold text-slate-800 mb-6">Настройки</h2>
                <nav className="space-y-2">
                    {visibleSections.map(section => {
                        const Icon = section.icon;
                        return (
                            <button
                                key={section.id}
                                onClick={() => setActiveSection(section.id)}
                                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all ${activeSection === section.id
                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-200'
                                    : 'text-gray-600 hover:bg-gray-100'
                                    }`}
                            >
                                <Icon size={20} />
                                <span>{section.name}</span>
                            </button>
                        );
                    })}
                </nav>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-8">
                {activeSection === 'crm' && (
                    <div className="space-y-6">
                        <div>
                            <h2 className="text-2xl font-bold text-slate-800 mb-2">Настройки CRM</h2>
                            <p className="text-sm text-gray-500">Управление этапами воронки продаж</p>
                        </div>

                        {/* Этапы воронки - 2 КОЛОНКИ */}
                        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
                            <div className="grid grid-cols-2 gap-4">

                                {/* ЛЕВАЯ КОЛОНКА: Этапы воронки */}
                                <div>
                                    <h3 className="text-xs font-bold text-gray-400 uppercase mb-3">Этапы воронки</h3>
                                    <Reorder.Group axis="y" values={regularStages} onReorder={reorderStages} className="space-y-1">
                                        {regularStages.map(stage => {
                                            const substages = getSubstages(stage.id);
                                            const hasSubstages = substages.length > 0;
                                            const isExpanded = expandedStages[stage.id];
                                            const isAddingHere = addingSubstageFor === stage.id;

                                            return (
                                                <DraggableStageItem key={stage.id} stage={stage}>
                                                    {(dragControls) => (
                                                    <div className={`rounded-lg ${selectedStageId === stage.id ? 'bg-blue-50 ring-2 ring-blue-400' : 'bg-gray-50'}`}>
                                                        {/* Основной этап */}
                                                        <div
                                                            className="flex items-center gap-2 p-2 cursor-default hover:bg-gray-100 relative"
                                                            onClick={() => setSelectedStageId(stage.id)}
                                                        >
                                                            <GripVertical
                                                                size={14}
                                                                className="text-gray-400 cursor-grab active:cursor-grabbing touch-none"
                                                                onPointerDown={(e) => {
                                                                    e.stopPropagation();
                                                                    dragControls.start(e);
                                                                }}
                                                            />

                                                            {/* Стрелка expand/collapse */}
                                                            <button
                                                                onClick={(e) => { e.stopPropagation(); toggleStageExpand(stage.id); }}
                                                                className={`p-1 rounded hover:bg-gray-200 ${hasSubstages ? 'text-gray-600' : 'text-gray-300'}`}
                                                            >
                                                                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                                            </button>

                                                            <IconPicker
                                                                value={stageIcons[stage.id] || 'Target'}
                                                                color={stage.color}
                                                                onChange={(iconName) => updateStageIcon(stage.id, iconName)}
                                                                size="sm"
                                                            />
                                                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: stage.color }} />
                                                            <input
                                                                type="text"
                                                                key={stage.id + '-' + stage.name}
                                                                defaultValue={stage.name}
                                                                onBlur={(e) => updateStageName(stage.id, e.target.value, stage.name)}
                                                                onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
                                                                onClick={(e) => e.stopPropagation()}
                                                                className="flex-1 text-sm font-medium text-slate-700 bg-transparent border-b border-transparent hover:border-gray-300 focus:border-blue-500 outline-none"
                                                            />

                                                            {/* Счётчик под-этапов */}
                                                            {hasSubstages && (
                                                                <span className="text-[10px] text-gray-400 bg-gray-200 px-1.5 py-0.5 rounded">
                                                                    {substages.length}/5
                                                                </span>
                                                            )}

                                                            <input
                                                                type="color"
                                                                value={stage.color}
                                                                onChange={(e) => updateStageColor(stage.id, e.target.value)}
                                                                onClick={(e) => e.stopPropagation()}
                                                                className="w-6 h-6 rounded cursor-pointer"
                                                            />

                                                            {/* Выбор ответственного */}
                                                            <div onClick={(e) => e.stopPropagation()} className="max-w-[120px]">
                                                                <CustomSelect
                                                                    value={stage.assigned_to || ''}
                                                                    onChange={(value) => updateStageAssignee(stage.id, value)}
                                                                    options={[
                                                                        { value: '', label: 'Не назначен' },
                                                                        ...(employeesContext?.employees || employeesContext || []).filter(e => e.status === 'active').map(emp => ({
                                                                            value: emp.id,
                                                                            label: `${emp.first_name} ${emp.last_name?.[0] || ''}.`
                                                                        }))
                                                                    ]}
                                                                    size="sm"
                                                                    placeholder="Не назначен"
                                                                />
                                                            </div>

                                                            <button
                                                                onClick={(e) => { e.stopPropagation(); deleteStage(stage.id); }}
                                                                className="text-red-400 hover:text-red-600 p-1"
                                                            >
                                                                <Trash2 size={14} />
                                                            </button>
                                                        </div>

                                                        {/* Под-этапы (раскрываемый блок) */}
                                                        <AnimatePresence>
                                                        {isExpanded && (
                                                            <motion.div
                                                                initial={{ height: 0, opacity: 0 }}
                                                                animate={{ height: 'auto', opacity: 1 }}
                                                                exit={{ height: 0, opacity: 0 }}
                                                                transition={{ duration: 0.2, ease: 'easeOut' }}
                                                                className="overflow-hidden"
                                                            >
                                                            <div className="pl-[100px] pr-2 pb-2 space-y-1">
                                                                {substages.map(sub => (
                                                                    <div
                                                                        key={sub.id}
                                                                        className="flex items-center gap-2 p-2 bg-white rounded-lg border border-gray-200"
                                                                    >
                                                                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: sub.color }} />
                                                                        <input
                                                                            type="text"
                                                                            key={sub.id + '-' + sub.name}
                                                                            defaultValue={sub.name}
                                                                            onBlur={(e) => {
                                                                                const val = e.target.value.trim();
                                                                                if (val && val !== sub.name) {
                                                                                    supabase.from('crm_stages').update({ name: val }).eq('id', sub.id).then(() => onStagesChange());
                                                                                }
                                                                            }}
                                                                            onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
                                                                            className="flex-1 text-sm font-medium text-slate-700 bg-transparent border-b border-transparent hover:border-gray-300 focus:border-blue-500 outline-none"
                                                                        />
                                                                        <input
                                                                            type="color"
                                                                            value={sub.color}
                                                                            onChange={(e) => updateSubstageColor(sub.id, e.target.value)}
                                                                            className="w-6 h-6 rounded cursor-pointer"
                                                                        />
                                                                        {/* Ответственный за под-этап */}
                                                                        <div className="max-w-[120px]">
                                                                            <CustomSelect
                                                                                value={sub.assigned_to || ''}
                                                                                onChange={(value) => updateStageAssignee(sub.id, value)}
                                                                                options={[
                                                                                    { value: '', label: 'Не назначен' },
                                                                                    ...(employeesContext?.employees || employeesContext || []).filter(e => e.status === 'active').map(emp => ({
                                                                                        value: emp.id,
                                                                                        label: `${emp.first_name} ${emp.last_name?.[0] || ''}.`
                                                                                    }))
                                                                                ]}
                                                                                size="sm"
                                                                                placeholder="Не назначен"
                                                                            />
                                                                        </div>
                                                                        <button
                                                                            onClick={() => deleteSubstage(sub.id)}
                                                                            className="text-red-400 hover:text-red-600 p-1"
                                                                        >
                                                                            <Trash2 size={14} />
                                                                        </button>
                                                                    </div>
                                                                ))}

                                                                {/* Добавить под-этап */}
                                                                {substages.length < 5 && (
                                                                    <>
                                                                        {isAddingHere ? (
                                                                            <div className="flex items-center gap-2">
                                                                                <input
                                                                                    autoFocus
                                                                                    value={newSubstageName}
                                                                                    onChange={(e) => setNewSubstageName(e.target.value)}
                                                                                    placeholder="Название под-этапа..."
                                                                                    className="flex-1 p-2 text-sm bg-white border border-gray-300 rounded-lg outline-none focus:border-blue-500"
                                                                                    onKeyDown={(e) => {
                                                                                        if (e.key === 'Enter') addSubstage(stage.id);
                                                                                        if (e.key === 'Escape') { setAddingSubstageFor(null); setNewSubstageName(''); }
                                                                                    }}
                                                                                />
                                                                                <button
                                                                                    onClick={() => addSubstage(stage.id)}
                                                                                    className="px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                                                                                >
                                                                                    <Plus size={12} />
                                                                                </button>
                                                                            </div>
                                                                        ) : (
                                                                            <button
                                                                                onClick={() => { setAddingSubstageFor(stage.id); setNewSubstageName(''); }}
                                                                                className="flex items-center gap-1 px-2 py-1 text-xs text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition"
                                                                            >
                                                                                <Plus size={12} />
                                                                                Добавить под-этап
                                                                            </button>
                                                                        )}
                                                                    </>
                                                                )}
                                                            </div>
                                                            </motion.div>
                                                        )}
                                                        </AnimatePresence>
                                                    </div>
                                                    )}
                                                </DraggableStageItem>
                                            );
                                        })}
                                    </Reorder.Group>

                                    {/* Финальные этапы (Успешно/Проиграно) — без drag-n-drop */}
                                    {finalStages.length > 0 && (
                                        <div className="mt-4 pt-4 border-t border-dashed border-gray-300">
                                            <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Финальные этапы</h4>
                                            <div className="space-y-1">
                                                {finalStages.map(stage => {
                                                    const specialType = detectSpecialType(stage.name);
                                                    const isWon = specialType === 'won';
                                                    const isLost = specialType === 'lost';
                                                    const Icon = isWon ? Trophy : XCircle;

                                                    return (
                                                        <div
                                                            key={stage.id}
                                                            className={`flex items-center gap-2 p-2 rounded-lg ${
                                                                isWon ? 'bg-green-50 border border-green-200' :
                                                                isLost ? 'bg-gray-100 border border-dashed border-gray-300' : 'bg-gray-50'
                                                            }`}
                                                        >
                                                            <Icon
                                                                size={16}
                                                                className={isWon ? 'text-green-600' : 'text-gray-400'}
                                                            />
                                                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: stage.color }} />
                                                            <span className={`flex-1 text-sm font-medium ${
                                                                isWon ? 'text-green-700' : 'text-gray-500'
                                                            }`}>
                                                                {stage.name}
                                                            </span>
                                                            {isLost && (
                                                                <span className="text-xs text-gray-400 italic">Сделки-отказы</span>
                                                            )}
                                                            <input
                                                                type="color"
                                                                value={stage.color}
                                                                onChange={(e) => updateStageColor(stage.id, e.target.value)}
                                                                onClick={(e) => e.stopPropagation()}
                                                                className="w-6 h-6 rounded cursor-pointer"
                                                            />
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    {/* Добавить этап */}
                                    <div className="mt-3 flex gap-2">
                                        <input
                                            value={newName}
                                            onChange={e => setNewName(e.target.value)}
                                            placeholder="Новый этап..."
                                            className="flex-1 p-2 text-sm bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                                            onKeyDown={(e) => { if (e.key === 'Enter') addStage(); }}
                                        />
                                        <input
                                            type="color"
                                            value={selectedColor || '#3b82f6'}
                                            onChange={e => setSelectedColor(e.target.value)}
                                            className="w-8 h-8 rounded cursor-pointer"
                                        />
                                        <button
                                            onClick={addStage}
                                            className="px-3 py-1 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 flex items-center gap-1"
                                        >
                                            <Plus size={14} />
                                        </button>
                                    </div>
                                </div>

                                {/* ПРАВАЯ КОЛОНКА: Инструменты */}
                                <div>
                                    <h3 className="text-xs font-bold text-gray-400 uppercase mb-3">Инструменты панели</h3>

                                    <div className="space-y-3">
                                        {/* Список инструментов */}
                                        <Reorder.Group axis="y" values={tools} onReorder={handleReorderTools} className="space-y-2">
                                            {tools.map(tool => {
                                                const IconComp = getIconComponent(tool.icon);
                                                return (
                                                    <Reorder.Item key={tool.id} value={tool} layout={false}>
                                                        <div
                                                            className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition ${
                                                                selectedToolId === tool.id
                                                                    ? 'bg-blue-50 ring-2 ring-blue-400'
                                                                    : 'bg-gray-50 hover:bg-gray-100'
                                                            }`}
                                                            onClick={() => setSelectedToolId(tool.id)}
                                                        >
                                                            <GripVertical size={12} className="text-gray-400" />
                                                            <div
                                                                className="w-8 h-8 rounded-lg flex items-center justify-center text-white"
                                                                style={{ backgroundColor: tool.color }}
                                                            >
                                                                <IconComp size={16} />
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="text-sm font-medium text-slate-700 truncate">{tool.title}</div>
                                                            </div>
                                                            <label className="flex items-center" onClick={(e) => e.stopPropagation()}>
                                                                <input
                                                                    type="checkbox"
                                                                    checked={tool.enabled}
                                                                    onChange={(e) => handleToolChange(tool.id, 'enabled', e.target.checked)}
                                                                    className="w-4 h-4 text-blue-600 rounded"
                                                                />
                                                            </label>
                                                            <button
                                                                onClick={(e) => { e.stopPropagation(); handleDeleteTool(tool.id); }}
                                                                className="p-1 text-gray-400 hover:text-red-500"
                                                            >
                                                                <Trash2 size={12} />
                                                            </button>
                                                        </div>
                                                    </Reorder.Item>
                                                );
                                            })}
                                        </Reorder.Group>

                                        {/* Добавить инструмент */}
                                        <div className="flex gap-2">
                                            <input
                                                value={newToolName}
                                                onChange={(e) => setNewToolName(e.target.value)}
                                                placeholder="Новый инструмент..."
                                                className="flex-1 p-2 text-sm bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                                                onKeyDown={(e) => { if (e.key === 'Enter') handleAddTool(); }}
                                            />
                                            <button
                                                onClick={handleAddTool}
                                                className="px-3 py-1 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
                                            >
                                                <Plus size={14} />
                                            </button>
                                        </div>

                                        {/* Редактор выбранного инструмента */}
                                        {selectedTool && (
                                            <div className="bg-gray-50 rounded-lg p-3 space-y-3 mt-3">
                                                <div className="text-xs font-bold text-gray-400 uppercase">Редактирование</div>

                                                {/* Название */}
                                                <div>
                                                    <label className="block text-xs font-semibold text-gray-600 mb-1">Название</label>
                                                    <input
                                                        type="text"
                                                        value={selectedTool.title}
                                                        onChange={(e) => handleToolChange(selectedTool.id, 'title', e.target.value)}
                                                        className="w-full p-2 text-sm bg-white border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                                                    />
                                                </div>

                                                {/* Иконка */}
                                                <div>
                                                    <label className="block text-xs font-semibold text-gray-600 mb-1">Иконка</label>
                                                    <div className="grid grid-cols-8 gap-1 max-h-24 overflow-y-auto bg-white border border-gray-200 rounded-lg p-1">
                                                        {TOOL_ICONS.map(iconName => {
                                                            const IconComp = getIconComponent(iconName);
                                                            return (
                                                                <button
                                                                    key={iconName}
                                                                    onClick={() => handleToolChange(selectedTool.id, 'icon', iconName)}
                                                                    className={`p-1.5 rounded transition ${
                                                                        selectedTool.icon === iconName
                                                                            ? 'bg-blue-100 text-blue-600'
                                                                            : 'hover:bg-gray-100 text-gray-600'
                                                                    }`}
                                                                    title={iconName}
                                                                >
                                                                    <IconComp size={14} />
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>

                                                {/* Цвет */}
                                                <div>
                                                    <label className="block text-xs font-semibold text-gray-600 mb-1">Цвет</label>
                                                    <div className="flex gap-1.5 flex-wrap items-center">
                                                        {TOOL_COLORS.map(color => (
                                                            <button
                                                                key={color}
                                                                onClick={() => handleToolChange(selectedTool.id, 'color', color)}
                                                                className={`w-6 h-6 rounded-full transition ${
                                                                    selectedTool.color === color
                                                                        ? 'ring-2 ring-offset-1 ring-blue-400 scale-110'
                                                                        : 'hover:scale-110'
                                                                }`}
                                                                style={{ backgroundColor: color }}
                                                            />
                                                        ))}
                                                        <div className="relative w-6 h-6">
                                                            <input
                                                                type="color"
                                                                value={selectedTool.color}
                                                                onChange={(e) => handleToolChange(selectedTool.id, 'color', e.target.value)}
                                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                                            />
                                                            <div
                                                                className="w-6 h-6 rounded-full border-2 border-slate-800 pointer-events-none"
                                                                style={{
                                                                    background: `conic-gradient(red, yellow, lime, aqua, blue, magenta, red)`
                                                                }}
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* Кнопка сброса */}
                                        <button
                                            onClick={handleResetTools}
                                            className="w-full px-3 py-2 text-xs text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition flex items-center justify-center gap-1"
                                        >
                                            <RotateCcw size={12} />
                                            Сбросить к умолчанию
                                        </button>
                                    </div>
                                </div>

                            </div>
                        </div>

                        {/* Метки сделок */}
                        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
                            <h3 className="text-xs font-bold text-gray-400 uppercase mb-3 flex items-center gap-2">
                                <LucideIcons.Tag size={14} />
                                Метки сделок
                            </h3>

                            <div className="grid grid-cols-2 gap-4">
                                {/* Левая колонка: список меток */}
                                <div>
                                    <Reorder.Group axis="y" values={globalTags} onReorder={reorderGlobalTags} className="space-y-1">
                                        {globalTags.map(tag => (
                                            <Reorder.Item key={tag.id} value={tag} layout={false}>
                                                <div
                                                    className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition ${
                                                        selectedTagId === tag.id
                                                            ? 'bg-blue-50 ring-2 ring-blue-400'
                                                            : 'bg-gray-50 hover:bg-gray-100'
                                                    }`}
                                                    onClick={() => setSelectedTagId(tag.id)}
                                                >
                                                    <GripVertical size={12} className="text-gray-400" />
                                                    <div
                                                        className="w-4 h-4 rounded-full flex-shrink-0"
                                                        style={{ backgroundColor: tag.color }}
                                                    />
                                                    <span className="flex-1 text-sm font-medium text-slate-700 truncate">
                                                        {tag.name}
                                                    </span>
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); deleteGlobalTag(tag.id); }}
                                                        className="p-1 text-gray-400 hover:text-red-500"
                                                    >
                                                        <Trash2 size={12} />
                                                    </button>
                                                </div>
                                            </Reorder.Item>
                                        ))}
                                    </Reorder.Group>

                                    {globalTags.length === 0 && (
                                        <div className="text-center py-4 text-sm text-gray-400">
                                            Нет меток. Добавьте первую метку.
                                        </div>
                                    )}

                                    {/* Добавить метку */}
                                    <div className="mt-3 flex gap-2">
                                        <input
                                            value={newTagName}
                                            onChange={(e) => setNewTagName(e.target.value)}
                                            placeholder="Новая метка..."
                                            className="flex-1 p-2 text-sm bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                                            onKeyDown={(e) => { if (e.key === 'Enter') addGlobalTag(); }}
                                        />
                                        <div className="flex gap-1">
                                            {TAG_COLORS.slice(0, 4).map(color => (
                                                <button
                                                    key={color}
                                                    onClick={() => setNewTagColor(color)}
                                                    className={`w-6 h-6 rounded-full transition ${
                                                        newTagColor === color ? 'ring-2 ring-offset-1 ring-blue-400' : ''
                                                    }`}
                                                    style={{ backgroundColor: color }}
                                                />
                                            ))}
                                        </div>
                                        <button
                                            onClick={addGlobalTag}
                                            className="px-3 py-1 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
                                        >
                                            <Plus size={14} />
                                        </button>
                                    </div>
                                </div>

                                {/* Правая колонка: редактор выбранной метки */}
                                <div>
                                    {selectedTag ? (
                                        <div className="bg-gray-50 rounded-lg p-3 space-y-3">
                                            <div className="text-xs font-bold text-gray-400 uppercase">Редактирование</div>

                                            {/* Название */}
                                            <div>
                                                <label className="block text-xs font-semibold text-gray-600 mb-1">Название</label>
                                                <input
                                                    type="text"
                                                    value={selectedTag.name}
                                                    onChange={(e) => updateGlobalTag(selectedTag.id, 'name', e.target.value)}
                                                    className="w-full p-2 text-sm bg-white border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                                                />
                                            </div>

                                            {/* Цвет */}
                                            <div>
                                                <label className="block text-xs font-semibold text-gray-600 mb-1">Цвет</label>
                                                <div className="flex gap-1.5 flex-wrap items-center">
                                                    {TAG_COLORS.map(color => (
                                                        <button
                                                            key={color}
                                                            onClick={() => updateGlobalTag(selectedTag.id, 'color', color)}
                                                            className={`w-6 h-6 rounded-full transition ${
                                                                selectedTag.color === color
                                                                    ? 'ring-2 ring-offset-1 ring-blue-400 scale-110'
                                                                    : 'hover:scale-110'
                                                            }`}
                                                            style={{ backgroundColor: color }}
                                                        />
                                                    ))}
                                                    <div className="relative w-6 h-6">
                                                        <input
                                                            type="color"
                                                            value={selectedTag.color}
                                                            onChange={(e) => updateGlobalTag(selectedTag.id, 'color', e.target.value)}
                                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                                        />
                                                        <div
                                                            className="w-6 h-6 rounded-full border-2 border-slate-800 pointer-events-none"
                                                            style={{
                                                                background: `conic-gradient(red, yellow, lime, aqua, blue, magenta, red)`
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Превью */}
                                            <div>
                                                <label className="block text-xs font-semibold text-gray-600 mb-1">Превью</label>
                                                <span
                                                    className="inline-block px-2.5 py-1 rounded text-[12px] font-semibold text-white"
                                                    style={{ backgroundColor: selectedTag.color }}
                                                >
                                                    {selectedTag.name}
                                                </span>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="h-full flex items-center justify-center text-sm text-gray-400">
                                            Выберите метку для редактирования
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Типы товаров */}
                        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
                            <h3 className="text-xs font-bold text-gray-400 uppercase mb-3 flex items-center gap-2">
                                <Package size={14} />
                                Типы товаров
                                <span className="text-[10px] text-gray-400 font-normal ml-auto">
                                    {productTypes.length}/{MAX_PRODUCT_TYPES}
                                </span>
                            </h3>

                            <div className="grid grid-cols-2 gap-4">
                                {/* Левая колонка: список типов */}
                                <div>
                                    <Reorder.Group axis="y" values={productTypes} onReorder={handleReorderProductTypes} className="space-y-1">
                                        {productTypes.map(type => {
                                            const IconComp = getIconComponent(type.icon);
                                            return (
                                                <Reorder.Item key={type.id} value={type} layout={false}>
                                                    <div
                                                        className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition ${
                                                            selectedProductTypeId === type.id
                                                                ? 'bg-blue-50 ring-2 ring-blue-400'
                                                                : 'bg-gray-50 hover:bg-gray-100'
                                                        }`}
                                                        onClick={() => setSelectedProductTypeId(type.id)}
                                                    >
                                                        <GripVertical size={12} className="text-gray-400" />
                                                        <div
                                                            className="w-8 h-8 rounded-lg flex items-center justify-center text-white flex-shrink-0"
                                                            style={{ backgroundColor: type.color }}
                                                        >
                                                            <IconComp size={16} />
                                                        </div>
                                                        <span className="flex-1 text-sm font-medium text-slate-700 truncate">
                                                            {type.title}
                                                        </span>
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); handleDeleteProductType(type.id); }}
                                                            className="p-1 text-gray-400 hover:text-red-500"
                                                        >
                                                            <Trash2 size={12} />
                                                        </button>
                                                    </div>
                                                </Reorder.Item>
                                            );
                                        })}
                                    </Reorder.Group>

                                    {/* Добавить тип */}
                                    {productTypes.length < MAX_PRODUCT_TYPES && (
                                        <div className="mt-3 flex gap-2">
                                            <input
                                                value={newProductTypeName}
                                                onChange={(e) => setNewProductTypeName(e.target.value)}
                                                placeholder="Новый тип товара..."
                                                className="flex-1 p-2 text-sm bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                                                onKeyDown={(e) => { if (e.key === 'Enter') handleAddProductType(); }}
                                            />
                                            <button
                                                onClick={handleAddProductType}
                                                className="px-3 py-1 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
                                            >
                                                <Plus size={14} />
                                            </button>
                                        </div>
                                    )}

                                    {/* Кнопка сброса */}
                                    <button
                                        onClick={handleResetProductTypes}
                                        className="w-full mt-3 px-3 py-2 text-xs text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition flex items-center justify-center gap-1"
                                    >
                                        <RotateCcw size={12} />
                                        Сбросить к умолчанию
                                    </button>
                                </div>

                                {/* Правая колонка: редактор выбранного типа */}
                                <div>
                                    {selectedProductType ? (
                                        <div className="bg-gray-50 rounded-lg p-3 space-y-3">
                                            <div className="text-xs font-bold text-gray-400 uppercase">Редактирование</div>

                                            {/* Название */}
                                            <div>
                                                <label className="block text-xs font-semibold text-gray-600 mb-1">Название</label>
                                                <input
                                                    type="text"
                                                    value={selectedProductType.title}
                                                    onChange={(e) => handleProductTypeChange(selectedProductType.id, 'title', e.target.value)}
                                                    className="w-full p-2 text-sm bg-white border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                                                />
                                            </div>

                                            {/* Иконка */}
                                            <div>
                                                <label className="block text-xs font-semibold text-gray-600 mb-1">Иконка</label>
                                                <div className="grid grid-cols-8 gap-1 max-h-24 overflow-y-auto bg-white border border-gray-200 rounded-lg p-1">
                                                    {PRODUCT_TYPE_ICONS.map(iconName => {
                                                        const IconComp = getIconComponent(iconName);
                                                        return (
                                                            <button
                                                                key={iconName}
                                                                onClick={() => handleProductTypeChange(selectedProductType.id, 'icon', iconName)}
                                                                className={`p-1.5 rounded transition ${
                                                                    selectedProductType.icon === iconName
                                                                        ? 'bg-blue-100 text-blue-600'
                                                                        : 'hover:bg-gray-100 text-gray-600'
                                                                }`}
                                                                title={iconName}
                                                            >
                                                                <IconComp size={14} />
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            {/* Цвет */}
                                            <div>
                                                <label className="block text-xs font-semibold text-gray-600 mb-1">Цвет</label>
                                                <div className="flex gap-1.5 flex-wrap items-center">
                                                    {PRODUCT_TYPE_COLORS.map(color => (
                                                        <button
                                                            key={color}
                                                            onClick={() => handleProductTypeChange(selectedProductType.id, 'color', color)}
                                                            className={`w-6 h-6 rounded-full transition ${
                                                                selectedProductType.color === color
                                                                    ? 'ring-2 ring-offset-1 ring-blue-400 scale-110'
                                                                    : 'hover:scale-110'
                                                            }`}
                                                            style={{ backgroundColor: color }}
                                                        />
                                                    ))}
                                                    <div className="relative w-6 h-6">
                                                        <input
                                                            type="color"
                                                            value={selectedProductType.color}
                                                            onChange={(e) => handleProductTypeChange(selectedProductType.id, 'color', e.target.value)}
                                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                                        />
                                                        <div
                                                            className="w-6 h-6 rounded-full border-2 border-slate-800 pointer-events-none"
                                                            style={{
                                                                background: `conic-gradient(red, yellow, lime, aqua, blue, magenta, red)`
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Превью */}
                                            <div>
                                                <label className="block text-xs font-semibold text-gray-600 mb-1">Превью</label>
                                                <div className="flex items-center gap-2">
                                                    <div
                                                        className="w-10 h-10 rounded-lg flex items-center justify-center text-white"
                                                        style={{ backgroundColor: selectedProductType.color }}
                                                    >
                                                        {(() => {
                                                            const IconComp = getIconComponent(selectedProductType.icon);
                                                            return <IconComp size={20} />;
                                                        })()}
                                                    </div>
                                                    <span className="text-sm font-medium text-slate-700">{selectedProductType.title}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="h-full flex items-center justify-center text-sm text-gray-400">
                                            Выберите тип товара для редактирования
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* БЛОКИ В 2 КОЛОНКИ: Размеры шрифтов + Сообщения в чате */}
                        <div className="grid grid-cols-2 gap-4">
                            {/* КОЛОНКА 1: Размеры шрифтов */}
                            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                                <h3 className="text-sm font-bold text-gray-400 uppercase mb-4 flex items-center gap-2">
                                    <Type size={16} />
                                    Размеры шрифтов
                                </h3>

                                {/* Глобальный размер */}
                                <div className="mb-6">
                                    <label className="block text-xs font-bold text-gray-600 mb-3">
                                        Глобальный размер шрифта:
                                    </label>
                                    <div className="flex gap-2">
                                        {Object.entries(FONT_SIZES).map(([key, size]) => (
                                            <button
                                                key={key}
                                                onClick={() => setCrmGlobalFontSize(key)}
                                                className={`flex-1 px-3 py-2 rounded-xl font-bold transition-all text-xs ${crmGlobalFontSize === key
                                                        ? 'bg-blue-600 text-white shadow-lg'
                                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                                    }`}
                                            >
                                                {size.name}
                                            </button>
                                        ))}
                                    </div>
                                    <p className="text-xs text-gray-400 mt-2">
                                        {FONT_SIZES[crmGlobalFontSize]?.description}
                                    </p>
                                </div>

                                {/* Галочки применения */}
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-gray-600 mb-2">
                                        Применить к:
                                    </label>

                                    <label className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition">
                                        <input
                                            type="checkbox"
                                            checked={crmApplySidebar}
                                            onChange={(e) => setCrmApplySidebar(e.target.checked)}
                                            className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                                        />
                                        <span className="flex-1 text-sm text-slate-700">Боковое меню</span>
                                    </label>

                                    <label className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition">
                                        <input
                                            type="checkbox"
                                            checked={crmApplyPipeline}
                                            onChange={(e) => setCrmApplyPipeline(e.target.checked)}
                                            className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                                        />
                                        <span className="flex-1 text-sm text-slate-700">Воронка и список</span>
                                    </label>

                                    <label className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition">
                                        <input
                                            type="checkbox"
                                            checked={crmApplyRightPanel}
                                            onChange={(e) => setCrmApplyRightPanel(e.target.checked)}
                                            className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                                        />
                                        <span className="flex-1 text-sm text-slate-700">Правая панель</span>
                                    </label>

                                    <label className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition">
                                        <input
                                            type="checkbox"
                                            checked={crmApplyChatHeader}
                                            onChange={(e) => setCrmApplyChatHeader(e.target.checked)}
                                            className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                                        />
                                        <span className="flex-1 text-sm text-slate-700">Шапка чата</span>
                                    </label>
                                </div>
                            </div>

                            {/* КОЛОНКА 2: Сообщения в чате */}
                            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                                <h3 className="text-sm font-bold text-gray-400 uppercase mb-4 flex items-center gap-2">
                                    <MessageSquare size={16} />
                                    Сообщения в чате
                                </h3>

                                {/* Входящие сообщения */}
                                <div className="mb-5">
                                    <label className="block text-xs font-bold text-gray-600 mb-2">
                                        Входящие:
                                    </label>
                                    <div className="flex gap-2">
                                        {Object.entries(FONT_SIZES).map(([key, size]) => (
                                            <button
                                                key={key}
                                                onClick={() => setChatIncomingFontSize(key)}
                                                className={`flex-1 px-3 py-2 rounded-xl font-bold transition-all text-xs ${chatIncomingFontSize === key
                                                        ? 'bg-purple-600 text-white shadow-lg'
                                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                                    }`}
                                            >
                                                {size.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Исходящие сообщения */}
                                <div className="mb-5">
                                    <label className="block text-xs font-bold text-gray-600 mb-2">
                                        Исходящие:
                                    </label>
                                    <div className="flex gap-2">
                                        {Object.entries(FONT_SIZES).map(([key, size]) => (
                                            <button
                                                key={key}
                                                onClick={() => setChatOutgoingFontSize(key)}
                                                className={`flex-1 px-3 py-2 rounded-xl font-bold transition-all text-xs ${chatOutgoingFontSize === key
                                                        ? 'bg-blue-600 text-white shadow-lg'
                                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                                    }`}
                                            >
                                                {size.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Эмодзи и символы */}
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 mb-2">
                                        Эмодзи:
                                    </label>
                                    <div className="flex gap-2">
                                        {Object.entries(FONT_SIZES).map(([key, size]) => (
                                            <button
                                                key={key}
                                                onClick={() => setChatEmojiSize(key)}
                                                className={`flex-1 px-3 py-2 rounded-xl font-bold transition-all ${chatEmojiSize === key
                                                        ? 'bg-green-600 text-white shadow-lg'
                                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                                    }`}
                                                style={{ fontSize: `${size.value * 1.1}px` }}
                                            >
                                                😊
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* НОВЫЙ БЛОК 3: Цвета сообщений */}
                        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                            <h3 className="text-sm font-bold text-gray-400 uppercase mb-4 flex items-center gap-2">
                                <Palette size={16} />
                                Цвета сообщений
                            </h3>

                            {/* Исходящие сообщения */}
                            <div className="mb-6">
                                <label className="block text-xs font-bold text-gray-600 mb-3">Цвет исходящих сообщений:</label>
                                <div className="flex gap-2 mb-4 flex-wrap">
                                    {MESSAGE_COLORS.map(color => (
                                        <button
                                            key={color.id}
                                            onClick={() => setMyMessageColor(color.id)}
                                            className={`w-10 h-10 rounded-full ${color.bg} transition-all hover:scale-110 ${myMessageColor === color.id ? 'ring-4 ring-offset-2 ring-blue-400 scale-110' : ''
                                                }`}
                                            title={color.name}
                                        />
                                    ))}
                                </div>
                                {/* Preview */}
                                <div className="flex justify-end">
                                    <div className={`${MESSAGE_COLORS.find(c => c.id === myMessageColor)?.bg} ${MESSAGE_COLORS.find(c => c.id === myMessageColor)?.text} px-4 py-2 rounded-2xl rounded-tr-none text-sm shadow-sm`}>
                                        Пример сообщения
                                    </div>
                                </div>
                            </div>

                            {/* Входящие сообщения */}
                            <div>
                                <label className="block text-xs font-bold text-gray-600 mb-3">Цвет входящих сообщений:</label>
                                <div className="flex gap-2 mb-4 flex-wrap">
                                    {MESSAGE_COLORS.map(color => (
                                        <button
                                            key={color.id}
                                            onClick={() => setIncomingMessageColor(color.id)}
                                            className={`w-10 h-10 rounded-full ${color.bg} transition-all hover:scale-110 ${incomingMessageColor === color.id ? 'ring-4 ring-offset-2 ring-purple-400 scale-110' : ''
                                                }`}
                                            title={color.name}
                                        />
                                    ))}
                                </div>
                                {/* Preview */}
                                <div className="flex justify-start">
                                    <div className={`${MESSAGE_COLORS.find(c => c.id === incomingMessageColor)?.bg} ${MESSAGE_COLORS.find(c => c.id === incomingMessageColor)?.text} px-4 py-2 rounded-2xl rounded-tl-none text-sm shadow-sm`}>
                                        Пример сообщения
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {activeSection === 'employees' && (
                    <EmployeesSettings employeesContext={employeesContext} currentEmployee={currentEmployee} />
                )}

                {activeSection === 'permissions' && (
                    <PermissionsSettings employeesContext={employeesContext} />
                )}

                {activeSection === 'tasks' && (
                    <TasksSettings
                        reminderTime={reminderTime}
                        setReminderTime={setReminderTime}
                        soundEnabled={soundEnabled}
                        setSoundEnabled={setSoundEnabled}
                        showCompleted={showCompleted}
                        setShowCompleted={setShowCompleted}
                    />
                )}

                {activeSection === 'companies' && (
                    <CompaniesSettings
                        companySortBy={companySortBy}
                        setCompanySortBy={setCompanySortBy}
                        showLogos={showLogos}
                        setShowLogos={setShowLogos}
                    />
                )}

                {activeSection === 'analytics' && (
                    <AnalyticsSettings
                        analyticsPeriod={analyticsPeriod}
                        setAnalyticsPeriod={setAnalyticsPeriod}
                    />
                )}

                {activeSection === 'integrations' && (
                    <IntegrationsSettings
                        onOpenDaDataModal={() => setIsIntegrationModalOpen(true)}
                        onOpenMoySkladModal={() => setIsMoySkladModalOpen(true)}
                    />
                )}
            </div>

            {/* Integration Modal - DaData */}
            <IntegrationModal
                isOpen={isIntegrationModalOpen}
                onClose={() => setIsIntegrationModalOpen(false)}
                onSave={() => {
                    toast.success('Интеграция DaData настроена');
                }}
            />

            {/* Integration Modal - МойСклад */}
            <MoySkladModal
                isOpen={isMoySkladModalOpen}
                onClose={() => setIsMoySkladModalOpen(false)}
                onSave={() => {
                    toast.success('Интеграция МойСклад настроена');
                }}
            />
        </div>
    );
};


export default SettingsView;