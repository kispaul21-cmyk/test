import React, { useState, useEffect } from 'react';
import {
    Plug,
    Loader2,
    AlertCircle,
    RefreshCw,
    Package,
    Database,
    Users,
    FileText,
    ArrowRight,
    CheckCircle2,
    XCircle,
    Clock,
    TrendingUp,
    Settings,
    HelpCircle,
    ChevronDown,
    ChevronUp,
    Link2,
    Unlink,
    Download,
    Upload,
    Zap,
    Shield,
    BookOpen,
    ExternalLink,
    Copy,
    Check,
    Info,
    Sparkles,
    Activity,
    BarChart3,
    AlertTriangle,
    PlayCircle,
    PauseCircle,
    RotateCcw,
    Layers,
    Globe
} from 'lucide-react';
import useIntegrations from '../../hooks/useIntegrations';
import IntegrationCard from './IntegrationCard';
import IntegrationModal from './IntegrationModal';

/**
 * Страница управления интеграциями с полным функционалом
 */
const IntegrationsHub = () => {
    const {
        integrations,
        loading,
        error,
        syncing,
        fetchIntegrations,
        saveSettings,
        validateConnection,
        toggleActive,
        startSync,
        importToCRM,
        getSyncHistory,
        getCacheStats,
        removeSettings
    } = useIntegrations();

    const [selectedIntegration, setSelectedIntegration] = useState(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [activeGuide, setActiveGuide] = useState(null);
    const [copiedText, setCopiedText] = useState(null);
    const [showQuickSync, setShowQuickSync] = useState(null);
    const [globalStats, setGlobalStats] = useState(null);
    const [loadingStats, setLoadingStats] = useState(false);

    // Загрузка глобальной статистики
    useEffect(() => {
        loadGlobalStats();
    }, [integrations]);

    const loadGlobalStats = async () => {
        if (!getCacheStats) return;
        setLoadingStats(true);
        try {
            let totalProducts = 0;
            let totalCounterparties = 0;
            let totalOrders = 0;

            for (const integration of integrations.filter(i => i.isConfigured)) {
                const stats = await getCacheStats(integration.code);
                if (stats) {
                    totalProducts += stats.products || 0;
                    totalCounterparties += stats.counterparties || 0;
                    totalOrders += stats.orders || 0;
                }
            }

            setGlobalStats({ products: totalProducts, counterparties: totalCounterparties, orders: totalOrders });
        } catch (err) {
            console.error('Error loading global stats:', err);
        } finally {
            setLoadingStats(false);
        }
    };

    // Копирование в буфер
    const copyToClipboard = (text, key) => {
        navigator.clipboard.writeText(text);
        setCopiedText(key);
        setTimeout(() => setCopiedText(null), 2000);
    };

    // Открыть модалку настройки
    const handleConfigure = (integration) => {
        setSelectedIntegration(integration);
        setModalOpen(true);
    };

    // Закрыть модалку
    const handleCloseModal = () => {
        setModalOpen(false);
        setSelectedIntegration(null);
        fetchIntegrations();
        loadGlobalStats();
    };

    // Быстрая синхронизация
    const handleQuickSync = async (providerCode, syncType) => {
        setShowQuickSync(null);
        await startSync(providerCode, syncType);
        loadGlobalStats();
    };

    // Подсчёт статистики
    const activeCount = integrations.filter(i => i.isActive).length;
    const configuredCount = integrations.filter(i => i.isConfigured).length;

    // Инструкции для интеграций
    const guides = {
        moysklad: {
            title: 'Как подключить МойСклад',
            color: 'orange',
            icon: <Package size={20} />,
            steps: [
                {
                    title: 'Создайте API-токен',
                    description: 'Войдите в МойСклад → Настройки → Пользователи → Ваш профиль → API токен',
                    tip: 'Используйте отдельного пользователя для интеграции с ограниченными правами'
                },
                {
                    title: 'Введите данные',
                    description: 'Укажите логин (email) и пароль от МойСклад или API-токен',
                    tip: 'API-токен безопаснее пароля — его можно отозвать в любой момент'
                },
                {
                    title: 'Проверьте подключение',
                    description: 'Нажмите "Проверить подключение" — система проверит доступ к API',
                    tip: 'При ошибке проверьте правильность данных и права пользователя'
                },
                {
                    title: 'Настройте синхронизацию',
                    description: 'Выберите какие данные синхронизировать: товары, контрагенты, заказы',
                    tip: 'Начните с товаров — это основа для работы со сделками'
                }
            ],
            apiInfo: {
                baseUrl: 'https://api.moysklad.ru/api/remap/1.2/',
                auth: 'Basic Auth (login:password) или Bearer Token',
                docs: 'https://dev.moysklad.ru/doc/api/remap/1.2/'
            },
            features: [
                { icon: <Package size={16} />, text: 'Товары и остатки' },
                { icon: <Users size={16} />, text: 'Контрагенты' },
                { icon: <FileText size={16} />, text: 'Заказы покупателей' },
                { icon: <Layers size={16} />, text: 'Группы товаров' }
            ]
        },
        onec: {
            title: 'Как подключить 1С:Предприятие',
            color: 'yellow',
            icon: <Database size={20} />,
            steps: [
                {
                    title: 'Включите OData в 1С',
                    description: 'Администрирование → Публикация на веб-сервере → OData → Стандартный интерфейс OData',
                    tip: 'Требуется версия 1С 8.3.5 и выше с веб-сервером (IIS или Apache)'
                },
                {
                    title: 'Настройте права доступа',
                    description: 'Создайте пользователя с правами на чтение нужных справочников и документов',
                    tip: 'Минимальные права: чтение Номенклатуры, Контрагентов, Заказов покупателей'
                },
                {
                    title: 'Получите URL базы',
                    description: 'Формат: https://server/base/odata/standard.odata/',
                    tip: 'Убедитесь что сервер доступен извне или настройте VPN'
                },
                {
                    title: 'Проверьте подключение',
                    description: 'Введите URL, логин и пароль пользователя 1С',
                    tip: 'При ошибке 401 проверьте логин/пароль, при 404 — правильность URL'
                }
            ],
            apiInfo: {
                baseUrl: 'https://your-server/your-base/odata/standard.odata/',
                auth: 'Basic Auth (1С login:password)',
                docs: 'https://its.1c.ru/db/v8318doc#bookmark:dev:TI000001358'
            },
            features: [
                { icon: <Package size={16} />, text: 'Номенклатура' },
                { icon: <Users size={16} />, text: 'Контрагенты' },
                { icon: <FileText size={16} />, text: 'Заказы покупателей' },
                { icon: <TrendingUp size={16} />, text: 'Типы цен' },
                { icon: <Zap size={16} />, text: 'WebSocket (8.3.27+)' }
            ]
        }
    };

    return (
        <div className="h-full flex flex-col bg-gray-50">
            {/* Заголовок */}
            <div className="flex-shrink-0 bg-white border-b border-gray-200">
                <div className="px-6 py-5">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-500/30">
                                <Plug size={28} className="text-white" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold text-slate-800">Интеграции</h1>
                                <p className="text-sm text-gray-500 mt-0.5">
                                    Подключение внешних систем для синхронизации данных
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-4">
                            {/* Глобальная статистика */}
                            {globalStats && (
                                <div className="flex items-center gap-3 px-4 py-2 bg-gradient-to-r from-slate-50 to-gray-100 rounded-xl border border-gray-200">
                                    <div className="flex items-center gap-2">
                                        <Package size={16} className="text-blue-500" />
                                        <span className="text-sm font-semibold text-slate-700">{globalStats.products}</span>
                                    </div>
                                    <div className="w-px h-4 bg-gray-300" />
                                    <div className="flex items-center gap-2">
                                        <Users size={16} className="text-green-500" />
                                        <span className="text-sm font-semibold text-slate-700">{globalStats.counterparties}</span>
                                    </div>
                                    <div className="w-px h-4 bg-gray-300" />
                                    <div className="flex items-center gap-2">
                                        <FileText size={16} className="text-purple-500" />
                                        <span className="text-sm font-semibold text-slate-700">{globalStats.orders}</span>
                                    </div>
                                </div>
                            )}

                            {/* Статистика подключений */}
                            <div className="flex items-center gap-2">
                                <div className="px-3 py-1.5 bg-green-50 text-green-700 rounded-lg text-sm font-medium">
                                    <CheckCircle2 size={14} className="inline mr-1.5" />
                                    {activeCount} активных
                                </div>
                                <div className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium">
                                    <Settings size={14} className="inline mr-1.5" />
                                    {configuredCount} настроено
                                </div>
                            </div>

                            {/* Кнопка обновления */}
                            <button
                                onClick={() => { fetchIntegrations(); loadGlobalStats(); }}
                                disabled={loading}
                                className="p-2.5 hover:bg-gray-100 rounded-xl transition-colors border border-gray-200"
                                title="Обновить"
                            >
                                <RefreshCw size={20} className={`text-gray-500 ${loading ? 'animate-spin' : ''}`} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Контент */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Состояния загрузки/ошибки */}
                {loading && integrations.length === 0 ? (
                    <div className="flex items-center justify-center h-64">
                        <div className="text-center">
                            <Loader2 size={40} className="animate-spin text-blue-500 mx-auto mb-4" />
                            <p className="text-gray-500">Загрузка интеграций...</p>
                        </div>
                    </div>
                ) : error ? (
                    <div className="flex items-center justify-center h-64">
                        <div className="text-center max-w-md">
                            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <AlertCircle size={32} className="text-red-500" />
                            </div>
                            <h3 className="text-lg font-semibold text-slate-800 mb-2">Ошибка загрузки</h3>
                            <p className="text-gray-500 mb-4">{error}</p>
                            <button
                                onClick={fetchIntegrations}
                                className="px-6 py-2.5 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 font-medium transition-colors"
                            >
                                Попробовать снова
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Карточки интеграций */}
                        <div className="grid gap-6 lg:grid-cols-2">
                            {integrations.map(integration => (
                                <div key={integration.code} className="relative">
                                    <IntegrationCard
                                        integration={integration}
                                        syncing={syncing}
                                        onConfigure={handleConfigure}
                                        onToggle={toggleActive}
                                        onSync={() => setShowQuickSync(showQuickSync === integration.code ? null : integration.code)}
                                    />

                                    {/* Быстрое меню синхронизации */}
                                    {showQuickSync === integration.code && integration.isActive && (
                                        <div className="absolute right-4 top-full mt-2 bg-white rounded-xl shadow-2xl border border-gray-200 z-20 overflow-hidden min-w-56">
                                            <div className="px-4 py-2 bg-gray-50 border-b border-gray-100">
                                                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Быстрая синхронизация</span>
                                            </div>
                                            <div className="p-2">
                                                <button
                                                    onClick={() => handleQuickSync(integration.code, 'products')}
                                                    disabled={syncing?.[integration.code]}
                                                    className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-blue-50 rounded-lg transition-colors text-left"
                                                >
                                                    <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                                                        <Package size={16} className="text-blue-600" />
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-medium text-slate-700">Товары</div>
                                                        <div className="text-xs text-gray-400">Синхронизировать каталог</div>
                                                    </div>
                                                </button>
                                                <button
                                                    onClick={() => handleQuickSync(integration.code, 'counterparties')}
                                                    disabled={syncing?.[integration.code]}
                                                    className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-green-50 rounded-lg transition-colors text-left"
                                                >
                                                    <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                                                        <Users size={16} className="text-green-600" />
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-medium text-slate-700">Контрагенты</div>
                                                        <div className="text-xs text-gray-400">Клиенты и поставщики</div>
                                                    </div>
                                                </button>
                                                <button
                                                    onClick={() => handleQuickSync(integration.code, 'orders')}
                                                    disabled={syncing?.[integration.code]}
                                                    className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-purple-50 rounded-lg transition-colors text-left"
                                                >
                                                    <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                                                        <FileText size={16} className="text-purple-600" />
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-medium text-slate-700">Заказы</div>
                                                        <div className="text-xs text-gray-400">Заказы покупателей</div>
                                                    </div>
                                                </button>
                                                {integration.code === 'onec' && (
                                                    <button
                                                        onClick={() => handleQuickSync(integration.code, 'prices')}
                                                        disabled={syncing?.[integration.code]}
                                                        className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-amber-50 rounded-lg transition-colors text-left"
                                                    >
                                                        <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
                                                            <TrendingUp size={16} className="text-amber-600" />
                                                        </div>
                                                        <div>
                                                            <div className="text-sm font-medium text-slate-700">Цены</div>
                                                            <div className="text-xs text-gray-400">Типы цен номенклатуры</div>
                                                        </div>
                                                    </button>
                                                )}
                                            </div>
                                            <div className="px-4 py-2 bg-gray-50 border-t border-gray-100">
                                                <button
                                                    onClick={() => handleConfigure(integration)}
                                                    className="w-full text-center text-xs text-blue-600 hover:text-blue-700 font-medium"
                                                >
                                                    Открыть полные настройки →
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* Инструкции по подключению */}
                        <div className="space-y-4">
                            <div className="flex items-center gap-2">
                                <BookOpen size={20} className="text-slate-600" />
                                <h2 className="text-lg font-bold text-slate-800">Инструкции по подключению</h2>
                            </div>

                            {Object.entries(guides).map(([code, guide]) => (
                                <div
                                    key={code}
                                    className={`bg-white rounded-2xl border-2 overflow-hidden transition-all ${
                                        activeGuide === code
                                            ? `border-${guide.color}-300 shadow-lg shadow-${guide.color}-100`
                                            : 'border-gray-100 hover:border-gray-200'
                                    }`}
                                >
                                    {/* Заголовок */}
                                    <button
                                        onClick={() => setActiveGuide(activeGuide === code ? null : code)}
                                        className="w-full flex items-center justify-between p-5 text-left"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                                                code === 'moysklad'
                                                    ? 'bg-gradient-to-br from-orange-400 to-amber-500'
                                                    : 'bg-gradient-to-br from-yellow-400 to-amber-500'
                                            } shadow-lg`}>
                                                {guide.icon}
                                                <span className="text-white"></span>
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-bold text-slate-800">{guide.title}</h3>
                                                <div className="flex items-center gap-3 mt-1">
                                                    {guide.features.slice(0, 4).map((feature, i) => (
                                                        <span key={i} className="flex items-center gap-1 text-xs text-gray-500">
                                                            {feature.icon}
                                                            {feature.text}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                        <div className={`p-2 rounded-lg transition-colors ${activeGuide === code ? 'bg-gray-100' : ''}`}>
                                            {activeGuide === code ? (
                                                <ChevronUp size={20} className="text-gray-500" />
                                            ) : (
                                                <ChevronDown size={20} className="text-gray-500" />
                                            )}
                                        </div>
                                    </button>

                                    {/* Контент */}
                                    {activeGuide === code && (
                                        <div className="px-5 pb-5 space-y-6">
                                            {/* Шаги */}
                                            <div className="grid md:grid-cols-2 gap-4">
                                                {guide.steps.map((step, index) => (
                                                    <div
                                                        key={index}
                                                        className={`p-4 rounded-xl border-2 ${
                                                            code === 'moysklad'
                                                                ? 'bg-orange-50/50 border-orange-100'
                                                                : 'bg-yellow-50/50 border-yellow-100'
                                                        }`}
                                                    >
                                                        <div className="flex items-start gap-3">
                                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 font-bold text-white ${
                                                                code === 'moysklad'
                                                                    ? 'bg-orange-500'
                                                                    : 'bg-yellow-500'
                                                            }`}>
                                                                {index + 1}
                                                            </div>
                                                            <div className="flex-1">
                                                                <h4 className="font-semibold text-slate-800 mb-1">{step.title}</h4>
                                                                <p className="text-sm text-gray-600 mb-2">{step.description}</p>
                                                                <div className={`flex items-start gap-2 text-xs ${
                                                                    code === 'moysklad' ? 'text-orange-700' : 'text-yellow-700'
                                                                }`}>
                                                                    <Info size={14} className="flex-shrink-0 mt-0.5" />
                                                                    <span>{step.tip}</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* API информация */}
                                            <div className="p-4 bg-slate-800 rounded-xl text-white">
                                                <div className="flex items-center gap-2 mb-3">
                                                    <Globe size={16} />
                                                    <span className="text-sm font-semibold">API информация</span>
                                                </div>
                                                <div className="space-y-2">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-slate-400 text-sm">Base URL:</span>
                                                        <div className="flex items-center gap-2">
                                                            <code className="text-xs bg-slate-700 px-2 py-1 rounded font-mono">
                                                                {guide.apiInfo.baseUrl}
                                                            </code>
                                                            <button
                                                                onClick={() => copyToClipboard(guide.apiInfo.baseUrl, `${code}-url`)}
                                                                className="p-1 hover:bg-slate-700 rounded transition-colors"
                                                            >
                                                                {copiedText === `${code}-url` ? (
                                                                    <Check size={14} className="text-green-400" />
                                                                ) : (
                                                                    <Copy size={14} className="text-slate-400" />
                                                                )}
                                                            </button>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-slate-400 text-sm">Авторизация:</span>
                                                        <span className="text-sm">{guide.apiInfo.auth}</span>
                                                    </div>
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-slate-400 text-sm">Документация:</span>
                                                        <a
                                                            href={guide.apiInfo.docs}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="flex items-center gap-1 text-sm text-blue-400 hover:text-blue-300"
                                                        >
                                                            Открыть
                                                            <ExternalLink size={12} />
                                                        </a>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Кнопка настройки */}
                                            <div className="flex justify-center">
                                                <button
                                                    onClick={() => {
                                                        const integration = integrations.find(i => i.code === code);
                                                        if (integration) handleConfigure(integration);
                                                    }}
                                                    className={`px-6 py-3 rounded-xl font-semibold text-white shadow-lg transition-all hover:scale-105 ${
                                                        code === 'moysklad'
                                                            ? 'bg-gradient-to-r from-orange-500 to-amber-500 shadow-orange-500/30'
                                                            : 'bg-gradient-to-r from-yellow-500 to-amber-500 shadow-yellow-500/30'
                                                    }`}
                                                >
                                                    <Settings size={18} className="inline mr-2" />
                                                    Настроить {code === 'moysklad' ? 'МойСклад' : '1С'}
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* Как это работает */}
                        <div className="bg-white rounded-2xl border border-gray-200 p-6">
                            <div className="flex items-center gap-2 mb-6">
                                <Sparkles size={20} className="text-purple-500" />
                                <h2 className="text-lg font-bold text-slate-800">Как это работает</h2>
                            </div>

                            <div className="grid md:grid-cols-4 gap-4">
                                <div className="text-center p-4">
                                    <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg shadow-blue-500/30">
                                        <Settings size={24} className="text-white" />
                                    </div>
                                    <h3 className="font-semibold text-slate-800 mb-1">1. Настройка</h3>
                                    <p className="text-sm text-gray-500">
                                        Введите данные подключения и проверьте соединение
                                    </p>
                                </div>

                                <div className="text-center p-4">
                                    <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg shadow-green-500/30">
                                        <RefreshCw size={24} className="text-white" />
                                    </div>
                                    <h3 className="font-semibold text-slate-800 mb-1">2. Синхронизация</h3>
                                    <p className="text-sm text-gray-500">
                                        Загрузите данные из внешней системы в кэш
                                    </p>
                                </div>

                                <div className="text-center p-4">
                                    <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg shadow-purple-500/30">
                                        <Download size={24} className="text-white" />
                                    </div>
                                    <h3 className="font-semibold text-slate-800 mb-1">3. Импорт</h3>
                                    <p className="text-sm text-gray-500">
                                        Перенесите данные из кэша в рабочие таблицы CRM
                                    </p>
                                </div>

                                <div className="text-center p-4">
                                    <div className="w-14 h-14 bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg shadow-amber-500/30">
                                        <Link2 size={24} className="text-white" />
                                    </div>
                                    <h3 className="font-semibold text-slate-800 mb-1">4. Matching</h3>
                                    <p className="text-sm text-gray-500">
                                        Автоматическое сопоставление данных из разных систем
                                    </p>
                                </div>
                            </div>

                            {/* Схема потока данных */}
                            <div className="mt-6 p-4 bg-gradient-to-r from-slate-50 to-gray-100 rounded-xl">
                                <div className="flex items-center justify-center gap-2 flex-wrap">
                                    <div className="px-4 py-2 bg-orange-100 text-orange-700 rounded-lg font-medium text-sm">
                                        МойСклад
                                    </div>
                                    <ArrowRight size={20} className="text-gray-400" />
                                    <div className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg font-medium text-sm">
                                        moysklad_*
                                    </div>
                                    <ArrowRight size={20} className="text-gray-400" />
                                    <div className="px-4 py-2 bg-purple-100 text-purple-700 rounded-lg font-medium text-sm flex items-center gap-2">
                                        <Link2 size={14} />
                                        Matching
                                    </div>
                                    <ArrowRight size={20} className="text-gray-400" />
                                    <div className="px-4 py-2 bg-green-100 text-green-700 rounded-lg font-medium text-sm">
                                        crm_*
                                    </div>
                                </div>
                                <div className="flex items-center justify-center gap-2 mt-3 flex-wrap">
                                    <div className="px-4 py-2 bg-yellow-100 text-yellow-700 rounded-lg font-medium text-sm">
                                        1С:Предприятие
                                    </div>
                                    <ArrowRight size={20} className="text-gray-400" />
                                    <div className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg font-medium text-sm">
                                        onec_*
                                    </div>
                                    <ArrowRight size={20} className="text-gray-400" />
                                    <div className="px-4 py-2 bg-purple-100 text-purple-700 rounded-lg font-medium text-sm flex items-center gap-2">
                                        <Link2 size={14} />
                                        Matching
                                    </div>
                                    <ArrowRight size={20} className="text-gray-400" />
                                    <div className="px-4 py-2 bg-green-100 text-green-700 rounded-lg font-medium text-sm">
                                        crm_*
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Важная информация */}
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="p-5 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
                                <div className="flex items-start gap-3">
                                    <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
                                        <Shield size={20} className="text-white" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-slate-800 mb-1">Безопасность данных</h3>
                                        <p className="text-sm text-gray-600">
                                            Все данные авторизации хранятся в зашифрованном виде.
                                            Каждая интеграция изолирована в отдельных таблицах.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="p-5 bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl border border-amber-100">
                                <div className="flex items-start gap-3">
                                    <div className="w-10 h-10 bg-amber-500 rounded-lg flex items-center justify-center flex-shrink-0">
                                        <AlertTriangle size={20} className="text-white" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-slate-800 mb-1">Избежание дубликатов</h3>
                                        <p className="text-sm text-gray-600">
                                            Система Matching автоматически сопоставляет товары по артикулу
                                            и контрагентов по ИНН, предотвращая дублирование.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </div>

            {/* Модальное окно настройки */}
            <IntegrationModal
                isOpen={modalOpen}
                onClose={handleCloseModal}
                integration={selectedIntegration}
                onSave={saveSettings}
                onValidate={validateConnection}
                onSync={startSync}
                onImport={importToCRM}
                onRemove={removeSettings}
                syncing={syncing}
                getCacheStats={getCacheStats}
                getSyncHistory={getSyncHistory}
            />

            {/* Клик вне меню закрывает его */}
            {showQuickSync && (
                <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowQuickSync(null)}
                />
            )}
        </div>
    );
};

export default IntegrationsHub;
