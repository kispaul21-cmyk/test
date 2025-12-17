import { useState } from 'react';
import {
    Package,
    Database,
    Settings,
    RefreshCw,
    Check,
    X,
    AlertCircle,
    Clock,
    Zap,
    Power,
    ChevronRight,
    TrendingUp,
    Users,
    FileText,
    Layers,
    ExternalLink,
    Activity
} from 'lucide-react';

/**
 * Красивая карточка интеграции с полным функционалом
 */
const IntegrationCard = ({
    integration,
    syncing,
    onConfigure,
    onToggle,
    onSync
}) => {
    const {
        code,
        name,
        description,
        color,
        isConfigured,
        isActive,
        lastSync,
        lastError,
        settings
    } = integration;

    const [hovered, setHovered] = useState(false);

    // Иконка провайдера
    const getIcon = () => {
        switch (code) {
            case 'moysklad':
                return <Package size={28} className="text-white" />;
            case 'onec':
                return <Database size={28} className="text-white" />;
            default:
                return <Settings size={28} className="text-white" />;
        }
    };

    // Цвета для провайдера
    const getColors = () => {
        switch (code) {
            case 'moysklad':
                return {
                    gradient: 'from-orange-500 to-amber-500',
                    bg: 'from-orange-50 to-amber-50',
                    border: 'border-orange-200',
                    accent: 'orange',
                    shadow: 'shadow-orange-500/20'
                };
            case 'onec':
                return {
                    gradient: 'from-yellow-500 to-amber-500',
                    bg: 'from-yellow-50 to-amber-50',
                    border: 'border-yellow-200',
                    accent: 'yellow',
                    shadow: 'shadow-yellow-500/20'
                };
            default:
                return {
                    gradient: 'from-gray-500 to-slate-500',
                    bg: 'from-gray-50 to-slate-50',
                    border: 'border-gray-200',
                    accent: 'gray',
                    shadow: 'shadow-gray-500/20'
                };
        }
    };

    // Список возможностей
    const getFeatures = () => {
        switch (code) {
            case 'moysklad':
                return [
                    { icon: <Package size={14} />, label: 'Товары' },
                    { icon: <Users size={14} />, label: 'Контрагенты' },
                    { icon: <FileText size={14} />, label: 'Заказы' },
                    { icon: <Layers size={14} />, label: 'Группы' }
                ];
            case 'onec':
                return [
                    { icon: <Package size={14} />, label: 'Номенклатура' },
                    { icon: <Users size={14} />, label: 'Контрагенты' },
                    { icon: <FileText size={14} />, label: 'Заказы' },
                    { icon: <TrendingUp size={14} />, label: 'Цены' }
                ];
            default:
                return [];
        }
    };

    const colors = getColors();
    const features = getFeatures();

    // Форматирование даты
    const formatDate = (dateStr) => {
        if (!dateStr) return null;
        const date = new Date(dateStr);
        const now = new Date();
        const diff = now - date;

        // Меньше часа
        if (diff < 3600000) {
            const mins = Math.floor(diff / 60000);
            return `${mins} мин. назад`;
        }
        // Меньше суток
        if (diff < 86400000) {
            const hours = Math.floor(diff / 3600000);
            return `${hours} ч. назад`;
        }
        // Больше суток
        return date.toLocaleString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Статус синхронизации
    const isSyncing = syncing && syncing[code];
    const syncProgress = isSyncing ? syncing[code].progress : 0;
    const syncType = isSyncing ? syncing[code].type : null;

    const getSyncTypeLabel = (type) => {
        switch (type) {
            case 'products': return 'Товары';
            case 'counterparties': return 'Контрагенты';
            case 'orders': return 'Заказы';
            case 'prices': return 'Цены';
            default: return type;
        }
    };

    return (
        <div
            className={`relative bg-white rounded-2xl border-2 ${
                isActive ? colors.border : 'border-gray-100'
            } overflow-hidden transition-all duration-300 ${
                hovered ? `shadow-xl ${colors.shadow}` : 'shadow-sm'
            }`}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
        >
            {/* Градиентная полоса сверху */}
            <div className={`h-1.5 bg-gradient-to-r ${colors.gradient} ${!isActive && isConfigured ? 'opacity-30' : ''}`} />

            <div className="p-5">
                {/* Заголовок */}
                <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-4">
                        {/* Иконка */}
                        <div className={`relative w-14 h-14 rounded-2xl bg-gradient-to-br ${colors.gradient} flex items-center justify-center shadow-lg ${colors.shadow} transition-transform duration-300 ${hovered ? 'scale-110' : ''}`}>
                            {getIcon()}
                            {/* Индикатор статуса */}
                            {isConfigured && (
                                <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center ${
                                    isActive ? 'bg-green-500' : 'bg-gray-400'
                                }`}>
                                    {isActive ? (
                                        <Zap size={10} className="text-white" />
                                    ) : (
                                        <Power size={10} className="text-white" />
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Название и описание */}
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-xl font-bold text-slate-800">{name}</h3>
                                {isConfigured && (
                                    <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${
                                        isActive
                                            ? 'bg-green-100 text-green-700'
                                            : 'bg-gray-100 text-gray-500'
                                    }`}>
                                        {isActive ? 'Активно' : 'Отключено'}
                                    </span>
                                )}
                            </div>
                            <p className="text-sm text-gray-500 mt-0.5">{description}</p>
                        </div>
                    </div>

                    {/* Переключатель */}
                    {isConfigured && (
                        <button
                            onClick={() => onToggle(code, !isActive)}
                            disabled={isSyncing}
                            className={`relative w-14 h-7 rounded-full transition-all duration-300 ${
                                isActive
                                    ? `bg-gradient-to-r ${colors.gradient}`
                                    : 'bg-gray-300'
                            } ${isSyncing ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:shadow-md'}`}
                        >
                            <div className={`absolute top-0.5 w-6 h-6 bg-white rounded-full shadow-md transition-all duration-300 flex items-center justify-center ${
                                isActive ? 'left-7' : 'left-0.5'
                            }`}>
                                {isActive ? (
                                    <Check size={12} className="text-green-500" />
                                ) : (
                                    <X size={12} className="text-gray-400" />
                                )}
                            </div>
                        </button>
                    )}
                </div>

                {/* Возможности */}
                <div className="flex flex-wrap gap-2 mb-4">
                    {features.map((feature, i) => (
                        <div
                            key={i}
                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium ${
                                isActive
                                    ? `bg-gradient-to-r ${colors.bg} text-slate-700`
                                    : 'bg-gray-50 text-gray-500'
                            }`}
                        >
                            {feature.icon}
                            {feature.label}
                        </div>
                    ))}
                </div>

                {/* Статус подключения */}
                <div className={`flex items-center gap-4 p-3 rounded-xl mb-4 ${
                    isConfigured
                        ? isActive
                            ? `bg-gradient-to-r ${colors.bg}`
                            : 'bg-gray-50'
                        : 'bg-slate-50'
                }`}>
                    {isConfigured ? (
                        <>
                            <div className="flex items-center gap-2">
                                <div className={`w-2.5 h-2.5 rounded-full ${isActive ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
                                <span className={`text-sm font-medium ${isActive ? 'text-green-700' : 'text-gray-500'}`}>
                                    {isActive ? 'Подключено' : 'Отключено'}
                                </span>
                            </div>
                            {lastSync && (
                                <div className="flex items-center gap-1.5 text-gray-500">
                                    <Clock size={14} />
                                    <span className="text-xs">{formatDate(lastSync)}</span>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="flex items-center gap-2">
                            <AlertCircle size={16} className="text-gray-400" />
                            <span className="text-sm text-gray-500">Требуется настройка</span>
                        </div>
                    )}
                </div>

                {/* Ошибка */}
                {lastError && (
                    <div className="flex items-start gap-2 p-3 mb-4 bg-red-50 border border-red-100 rounded-xl">
                        <AlertCircle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-red-600">{lastError}</p>
                    </div>
                )}

                {/* Прогресс синхронизации */}
                {isSyncing && (
                    <div className="mb-4 p-3 bg-blue-50 rounded-xl border border-blue-100">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                <Activity size={16} className="text-blue-600 animate-pulse" />
                                <span className="text-sm font-medium text-blue-700">
                                    Синхронизация: {getSyncTypeLabel(syncType)}
                                </span>
                            </div>
                            <span className="text-sm font-bold text-blue-700">{syncProgress}%</span>
                        </div>
                        <div className="w-full h-2 bg-blue-200 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all duration-300"
                                style={{ width: `${syncProgress}%` }}
                            />
                        </div>
                    </div>
                )}

                {/* Кнопки действий */}
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => onConfigure(integration)}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold text-sm transition-all ${
                            isConfigured
                                ? 'bg-white border-2 border-gray-200 text-gray-700 hover:border-gray-300 hover:shadow-md'
                                : `bg-gradient-to-r ${colors.gradient} text-white shadow-lg ${colors.shadow} hover:shadow-xl hover:scale-[1.02]`
                        }`}
                    >
                        <Settings size={18} />
                        {isConfigured ? 'Настроить' : 'Подключить'}
                        <ChevronRight size={16} className={!isConfigured ? 'animate-pulse' : ''} />
                    </button>

                    {isConfigured && isActive && (
                        <button
                            onClick={onSync}
                            disabled={isSyncing}
                            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold text-sm transition-all ${
                                isSyncing
                                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                    : `bg-gradient-to-r ${colors.gradient} text-white shadow-lg ${colors.shadow} hover:shadow-xl hover:scale-[1.02]`
                            }`}
                        >
                            <RefreshCw size={18} className={isSyncing ? 'animate-spin' : ''} />
                            {isSyncing ? 'Синхронизация...' : 'Синхронизировать'}
                        </button>
                    )}
                </div>

                {/* Ссылка на документацию */}
                <div className="mt-4 pt-4 border-t border-gray-100">
                    <a
                        href={code === 'moysklad' ? 'https://dev.moysklad.ru/doc/api/remap/1.2/' : 'https://its.1c.ru/db/v8318doc'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 transition-colors"
                    >
                        <ExternalLink size={12} />
                        Документация API
                    </a>
                </div>
            </div>
        </div>
    );
};

export default IntegrationCard;
