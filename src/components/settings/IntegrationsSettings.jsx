import { useState, useEffect } from 'react';
import {
    Building2,
    Settings,
    Check,
    X,
    AlertCircle,
    ExternalLink,
    Key,
    Package,
    Database,
    Users,
    FileText,
    RefreshCw,
    Zap,
    Power,
    Shield,
    BookOpen,
    Info,
    Copy,
    Globe,
    ArrowRight,
    TrendingUp,
    Layers,
    Clock,
    CheckCircle2,
    Eye,
    EyeOff,
    Loader2,
    Download,
    History,
    Activity,
    Sparkles,
    Link2,
    ChevronRight,
    ArrowDownToLine,
    ArrowUpFromLine,
    ArrowLeftRight,
    DollarSign,
    Warehouse,
    ChevronDown
} from 'lucide-react';
import useIntegrations from '../../hooks/useIntegrations';

/**
 * Страница настроек интеграций с двухколоночным макетом:
 * - Слева: список интеграций (узкий столбик)
 * - Справа: детальная панель выбранной интеграции
 */
const IntegrationsSettings = ({ onOpenDaDataModal }) => {
    const {
        integrations,
        loading,
        syncing,
        toggleActive,
        saveSettings,
        validateConnection,
        startSync,
        importToCRM,
        getCacheStats,
        getSyncHistory,
        refresh
    } = useIntegrations();

    // Выбранная интеграция
    const [selected, setSelected] = useState('moysklad');

    // DaData state
    const [dadataKey, setDadataKey] = useState('');
    const [dadataConfigured, setDadataConfigured] = useState(false);
    const [showDadataKey, setShowDadataKey] = useState(false);

    // Форма МойСклад / 1С
    const [credentials, setCredentials] = useState({});
    const [syncOptions, setSyncOptions] = useState({});
    const [authType, setAuthType] = useState('basic'); // 'basic' | 'token'
    const [showPassword, setShowPassword] = useState({});
    const [validating, setValidating] = useState(false);
    const [validationResult, setValidationResult] = useState(null);
    const [validationStatus, setValidationStatus] = useState(''); // Этап проверки
    const [saving, setSaving] = useState(false);

    // Статистика и история
    const [cacheStats, setCacheStats] = useState(null);
    const [syncHistory, setSyncHistory] = useState([]);
    const [loadingStats, setLoadingStats] = useState(false);

    // Копирование
    const [copiedText, setCopiedText] = useState(null);

    // Расширенные настройки синхронизации сущностей
    const [entitySyncSettings, setEntitySyncSettings] = useState({
        products: {
            enabled: true,
            direction: 'import', // 'import' | 'export' | 'bidirectional'
            interval: 'manual',  // 'manual' | 'hourly' | 'daily'
            conflictResolution: 'source' // 'source' | 'target' | 'newest'
        },
        counterparties: {
            enabled: true,
            direction: 'import',
            interval: 'manual',
            conflictResolution: 'source'
        },
        orders: {
            enabled: false,
            direction: 'import',
            interval: 'manual',
            conflictResolution: 'source'
        },
        prices: {
            enabled: false,
            direction: 'import',
            interval: 'manual',
            conflictResolution: 'source'
        },
        stock: {
            enabled: false,
            direction: 'import',
            interval: 'manual',
            conflictResolution: 'source'
        }
    });
    const [showSyncSettings, setShowSyncSettings] = useState(false);

    // Загрузка DaData ключа
    useEffect(() => {
        const key = localStorage.getItem('dadataApiKey');
        if (key) {
            setDadataKey(key);
            setDadataConfigured(true);
        }
    }, []);

    // Загрузка данных выбранной интеграции
    useEffect(() => {
        if (selected && selected !== 'dadata') {
            loadIntegrationData();
        }
    }, [selected, integrations]);

    const loadIntegrationData = async () => {
        const integration = integrations.find(i => i.code === selected);
        if (!integration) return;

        // Загружаем credentials
        const existingCreds = integration.settings?.credentials || {};
        const existingSyncOpts = integration.settings?.sync_options || {};

        setCredentials(existingCreds);
        if (selected === 'moysklad' || selected === 'onec') {
            setAuthType(existingCreds.authType || (existingCreds.token ? 'token' : 'basic'));
        }

        // Sync options
        const configSchema = integration.config_schema || {};
        const syncOptionsConfig = configSchema.sync_options || [];
        const defaultSyncOpts = {};
        syncOptionsConfig.forEach(opt => {
            defaultSyncOpts[opt.key] = existingSyncOpts[opt.key] ?? opt.default ?? false;
        });
        setSyncOptions(defaultSyncOpts);
        setValidationResult(null);

        // Загружаем расширенные настройки синхронизации
        const savedEntitySettings = integration.settings?.entity_sync_settings;
        if (savedEntitySettings) {
            setEntitySyncSettings(prev => ({
                ...prev,
                ...savedEntitySettings
            }));
        }

        // Загружаем статистику
        if (integration.isConfigured) {
            setLoadingStats(true);
            try {
                const [stats, history] = await Promise.all([
                    getCacheStats?.(selected),
                    getSyncHistory?.(selected)
                ]);
                setCacheStats(stats);
                setSyncHistory(history || []);
            } catch (err) {
                console.error('Error loading stats:', err);
            } finally {
                setLoadingStats(false);
            }
        } else {
            setCacheStats(null);
            setSyncHistory([]);
        }
    };

    // Текущая интеграция
    const currentIntegration = integrations.find(i => i.code === selected);

    // Цвета
    const getColors = (code) => {
        switch (code) {
            case 'moysklad':
                return {
                    gradient: 'from-orange-500 to-amber-500',
                    bg: 'from-orange-50 to-amber-50',
                    border: 'border-orange-200',
                    text: 'text-orange-600',
                    light: 'bg-orange-100',
                    shadow: 'shadow-orange-500/20'
                };
            case 'onec':
                return {
                    gradient: 'from-yellow-500 to-amber-500',
                    bg: 'from-yellow-50 to-amber-50',
                    border: 'border-yellow-200',
                    text: 'text-yellow-600',
                    light: 'bg-yellow-100',
                    shadow: 'shadow-yellow-500/20'
                };
            case 'dadata':
                return {
                    gradient: 'from-blue-500 to-indigo-500',
                    bg: 'from-blue-50 to-indigo-50',
                    border: 'border-blue-200',
                    text: 'text-blue-600',
                    light: 'bg-blue-100',
                    shadow: 'shadow-blue-500/20'
                };
            default:
                return {
                    gradient: 'from-gray-500 to-slate-500',
                    bg: 'from-gray-50 to-slate-50',
                    border: 'border-gray-200',
                    text: 'text-gray-600',
                    light: 'bg-gray-100',
                    shadow: 'shadow-gray-500/20'
                };
        }
    };

    // Инструкции
    const guides = {
        moysklad: {
            title: 'Подключение МойСклад',
            steps: [
                {
                    title: 'Создайте API-токен',
                    description: 'Войдите в МойСклад → Настройки → Безопасность → API-токены',
                    tip: 'Используйте отдельного пользователя для интеграции'
                },
                {
                    title: 'Введите данные',
                    description: 'Укажите логин/пароль или API-токен',
                    tip: 'API-токен безопаснее — его можно отозвать'
                },
                {
                    title: 'Проверьте подключение',
                    description: 'Нажмите "Проверить" для валидации',
                    tip: 'При ошибке проверьте права пользователя'
                },
                {
                    title: 'Синхронизируйте данные',
                    description: 'Выберите что синхронизировать: товары, контрагенты',
                    tip: 'Начните с товаров — это основа'
                }
            ],
            apiInfo: {
                baseUrl: 'https://api.moysklad.ru/api/remap/1.2/',
                auth: 'Basic Auth или Bearer Token',
                docs: 'https://dev.moysklad.ru/doc/api/remap/1.2/'
            },
            features: [
                { icon: <Package size={14} />, label: 'Товары' },
                { icon: <Users size={14} />, label: 'Контрагенты' },
                { icon: <FileText size={14} />, label: 'Заказы' },
                { icon: <Layers size={14} />, label: 'Группы' }
            ]
        },
        onec: {
            title: 'Подключение 1С:Предприятие',
            steps: [
                {
                    title: 'Включите OData в 1С',
                    description: 'Администрирование → Публикация → OData',
                    tip: 'Требуется версия 1С 8.3.5+'
                },
                {
                    title: 'Настройте права',
                    description: 'Создайте пользователя с правами на чтение',
                    tip: 'Минимум: Номенклатура, Контрагенты'
                },
                {
                    title: 'Получите URL базы',
                    description: 'Формат: https://server/base/odata/standard.odata/',
                    tip: 'Сервер должен быть доступен извне'
                },
                {
                    title: 'Введите данные',
                    description: 'URL + логин/пароль или JWT-токен',
                    tip: 'JWT требует платформу 8.3.21+'
                }
            ],
            apiInfo: {
                baseUrl: 'https://your-server/base/odata/standard.odata/',
                auth: 'Basic Auth или Bearer JWT (8.3.21+)',
                docs: 'https://its.1c.ru/db/v8318doc'
            },
            features: [
                { icon: <Package size={14} />, label: 'Номенклатура' },
                { icon: <Users size={14} />, label: 'Контрагенты' },
                { icon: <FileText size={14} />, label: 'Заказы' },
                { icon: <TrendingUp size={14} />, label: 'Цены' }
            ]
        }
    };

    // Валидация с детальным логированием и анимацией
    const handleValidateClick = async () => {
        console.log('%c[IntegrationsSettings] === Начало проверки ===', 'color: #8B5CF6; font-weight: bold');
        console.log('[IntegrationsSettings] Провайдер:', selected);
        console.log('[IntegrationsSettings] Тип авторизации:', authType);
        console.log('[IntegrationsSettings] Credentials:', {
            hasLogin: !!credentials.login,
            hasPassword: !!credentials.password,
            hasToken: !!credentials.token,
            loginValue: credentials.login || 'не указан'
        });

        setValidating(true);
        setValidationResult(null);
        setValidationStatus('Подготовка данных...');

        try {
            // Этап 1: Подготовка
            await new Promise(r => setTimeout(r, 300));
            setValidationStatus('Подключение к серверу...');
            console.log('[IntegrationsSettings] Статус: Подключение к серверу...');

            const credsToValidate = (selected === 'moysklad' || selected === 'onec')
                ? { ...credentials, authType }
                : credentials;

            console.log('[IntegrationsSettings] Передаём в handleValidate:', {
                provider: selected,
                authType: credsToValidate.authType,
                hasLogin: !!credsToValidate.login,
                hasPassword: !!credsToValidate.password,
                hasToken: !!credsToValidate.token
            });

            // Этап 2: Отправка запроса
            await new Promise(r => setTimeout(r, 200));
            setValidationStatus('Проверка API...');
            console.log('[IntegrationsSettings] Статус: Проверка API...');

            const result = await validateConnection(selected, credsToValidate);

            console.log('[IntegrationsSettings] Результат:', result);

            // Этап 3: Обработка результата
            if (result.success) {
                setValidationStatus('Успешно!');
                console.log('%c[IntegrationsSettings] ✅ Подключение успешно!', 'color: #10B981; font-weight: bold');
            } else {
                setValidationStatus('Ошибка подключения');
                console.log('%c[IntegrationsSettings] ❌ Ошибка:', 'color: #EF4444; font-weight: bold', result.error);
            }

            setValidationResult(result);
        } catch (err) {
            console.error('[IntegrationsSettings] Исключение:', err);
            setValidationStatus('Ошибка');
            setValidationResult({ success: false, error: err.message });
        } finally {
            setValidating(false);
            // Сбрасываем статус через 3 секунды
            setTimeout(() => setValidationStatus(''), 3000);
        }
    };

    // Сохранение
    const handleSaveClick = async () => {
        setSaving(true);
        try {
            const credsToSave = (selected === 'moysklad' || selected === 'onec')
                ? { ...credentials, authType }
                : credentials;
            // Добавляем entity_sync_settings к sync_options
            const extendedSyncOptions = {
                ...syncOptions,
                entity_sync_settings: entitySyncSettings
            };
            await saveSettings(selected, credsToSave, extendedSyncOptions);
            await refresh();
            await loadIntegrationData();
        } catch (err) {
            console.error('Save error:', err);
        } finally {
            setSaving(false);
        }
    };

    // Обновление настроек сущности
    const updateEntitySetting = (entity, field, value) => {
        setEntitySyncSettings(prev => ({
            ...prev,
            [entity]: {
                ...prev[entity],
                [field]: value
            }
        }));
    };

    // Сохранение настроек синхронизации
    const handleSaveSyncSettings = async () => {
        setSaving(true);
        try {
            const extendedSyncOptions = {
                ...syncOptions,
                entity_sync_settings: entitySyncSettings
            };
            await saveSettings(selected, credentials, extendedSyncOptions);
            await refresh();
        } catch (err) {
            console.error('Save sync settings error:', err);
        } finally {
            setSaving(false);
        }
    };

    // Синхронизация
    const handleSyncClick = async (syncType) => {
        await startSync(selected, syncType);
        // Обновляем статистику после синхронизации
        setTimeout(async () => {
            const [stats, history] = await Promise.all([
                getCacheStats?.(selected),
                getSyncHistory?.(selected)
            ]);
            setCacheStats(stats);
            setSyncHistory(history || []);
        }, 1000);
    };

    // Импорт
    const handleImportClick = async () => {
        await importToCRM(selected);
    };

    // DaData
    const handleSaveDaData = () => {
        if (dadataKey.trim()) {
            localStorage.setItem('dadataApiKey', dadataKey.trim());
            setDadataConfigured(true);
        }
    };

    const handleRemoveDaData = () => {
        localStorage.removeItem('dadataApiKey');
        setDadataKey('');
        setDadataConfigured(false);
    };

    // Копирование
    const copyToClipboard = (text, key) => {
        navigator.clipboard.writeText(text);
        setCopiedText(key);
        setTimeout(() => setCopiedText(null), 2000);
    };

    // Форматирование даты
    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        const date = new Date(dateStr);
        const now = new Date();
        const diff = now - date;
        if (diff < 3600000) return `${Math.floor(diff / 60000)} мин. назад`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)} ч. назад`;
        return date.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    };

    if (loading && integrations.length === 0) {
        return (
            <div className="flex items-center justify-center h-96">
                <Loader2 size={32} className="animate-spin text-blue-500" />
            </div>
        );
    }

    const colors = getColors(selected);
    const guide = guides[selected];
    const isSyncing = syncing?.[selected];

    return (
        <div className="flex h-full gap-6">
            {/* Левая колонка — список интеграций */}
            <div className="w-72 flex-shrink-0 space-y-3">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider px-2 mb-4">
                    Доступные интеграции
                </h3>

                {/* DaData */}
                <button
                    onClick={() => setSelected('dadata')}
                    className={`w-full p-4 rounded-2xl border-2 transition-all text-left ${
                        selected === 'dadata'
                            ? 'border-blue-300 bg-gradient-to-r from-blue-50 to-indigo-50 shadow-lg shadow-blue-500/10'
                            : 'border-gray-100 bg-white hover:border-gray-200 hover:shadow-md'
                    }`}
                >
                    <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                            selected === 'dadata'
                                ? 'bg-gradient-to-br from-blue-500 to-indigo-500 shadow-lg shadow-blue-500/30'
                                : 'bg-gradient-to-br from-blue-400 to-indigo-400'
                        }`}>
                            <Building2 size={22} className="text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-800">DaData</span>
                                {dadataConfigured && (
                                    <div className="w-2 h-2 rounded-full bg-green-500" />
                                )}
                            </div>
                            <p className="text-xs text-gray-500 truncate">Автозаполнение по ИНН</p>
                        </div>
                        <ChevronRight size={18} className={`text-gray-400 transition-transform ${selected === 'dadata' ? 'rotate-90' : ''}`} />
                    </div>
                </button>

                {/* МойСклад и 1С */}
                {integrations.map(integration => {
                    const intColors = getColors(integration.code);
                    return (
                        <button
                            key={integration.code}
                            onClick={() => setSelected(integration.code)}
                            className={`w-full p-4 rounded-2xl border-2 transition-all text-left ${
                                selected === integration.code
                                    ? `${intColors.border} bg-gradient-to-r ${intColors.bg} shadow-lg ${intColors.shadow}`
                                    : 'border-gray-100 bg-white hover:border-gray-200 hover:shadow-md'
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-gradient-to-br ${intColors.gradient} ${
                                    selected === integration.code ? `shadow-lg ${intColors.shadow}` : ''
                                }`}>
                                    {integration.code === 'moysklad' ? (
                                        <Package size={22} className="text-white" />
                                    ) : (
                                        <Database size={22} className="text-white" />
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-slate-800">{integration.name}</span>
                                        {integration.isActive && (
                                            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                                        )}
                                    </div>
                                    <p className="text-xs text-gray-500 truncate">{integration.description}</p>
                                </div>
                                <ChevronRight size={18} className={`text-gray-400 transition-transform ${selected === integration.code ? 'rotate-90' : ''}`} />
                            </div>

                            {/* Мини-статистика */}
                            {integration.isConfigured && selected === integration.code && cacheStats && (
                                <div className="flex items-center gap-3 mt-3 pt-3 border-t border-gray-200/50">
                                    <div className="flex items-center gap-1 text-xs text-gray-500">
                                        <Package size={12} />
                                        <span>{cacheStats.products || 0}</span>
                                    </div>
                                    <div className="flex items-center gap-1 text-xs text-gray-500">
                                        <Users size={12} />
                                        <span>{cacheStats.counterparties || 0}</span>
                                    </div>
                                    <div className="flex items-center gap-1 text-xs text-gray-500">
                                        <FileText size={12} />
                                        <span>{cacheStats.orders || 0}</span>
                                    </div>
                                </div>
                            )}
                        </button>
                    );
                })}

                {/* Кнопка обновить */}
                <button
                    onClick={refresh}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-xl transition-colors"
                >
                    <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                    Обновить
                </button>
            </div>

            {/* Правая колонка — детали интеграции */}
            <div className="flex-1 overflow-y-auto">
                {/* DaData */}
                {selected === 'dadata' && (
                    <div className="space-y-6">
                        {/* Заголовок */}
                        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                            <div className="h-2 bg-gradient-to-r from-blue-500 to-indigo-500" />
                            <div className="p-6">
                                <div className="flex items-center gap-4 mb-6">
                                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
                                        <Building2 size={32} className="text-white" />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-bold text-slate-800">DaData API</h2>
                                        <p className="text-gray-500">Автозаполнение реквизитов компаний по ИНН</p>
                                    </div>
                                    {dadataConfigured && (
                                        <span className="ml-auto px-4 py-1.5 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                                            <CheckCircle2 size={14} className="inline mr-1" />
                                            Подключено
                                        </span>
                                    )}
                                </div>

                                {/* Возможности */}
                                <div className="flex flex-wrap gap-2 mb-6">
                                    {['ИНН → Реквизиты', 'Адреса', 'ФИО', 'Email', 'Телефоны'].map((f, i) => (
                                        <span key={i} className="px-3 py-1.5 bg-gradient-to-r from-blue-50 to-indigo-50 text-slate-700 rounded-lg text-sm font-medium">
                                            {f}
                                        </span>
                                    ))}
                                </div>

                                {/* Форма */}
                                <div className="p-5 bg-gradient-to-r from-slate-50 to-gray-50 rounded-xl border border-gray-100">
                                    <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-4">
                                        <Key size={16} />
                                        API-ключ
                                    </h3>
                                    <div className="flex gap-3">
                                        <div className="relative flex-1">
                                            <input
                                                type={showDadataKey ? 'text' : 'password'}
                                                value={dadataKey}
                                                onChange={(e) => setDadataKey(e.target.value)}
                                                placeholder="Введите API-ключ DaData"
                                                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-mono text-sm"
                                            />
                                            <button
                                                onClick={() => setShowDadataKey(!showDadataKey)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 rounded-lg"
                                            >
                                                {showDadataKey ? <EyeOff size={18} /> : <Eye size={18} />}
                                            </button>
                                        </div>
                                        {dadataConfigured ? (
                                            <button
                                                onClick={handleRemoveDaData}
                                                className="px-5 py-3 bg-red-100 text-red-600 rounded-xl font-semibold hover:bg-red-200 transition-colors"
                                            >
                                                <X size={18} />
                                            </button>
                                        ) : (
                                            <button
                                                onClick={handleSaveDaData}
                                                disabled={!dadataKey.trim()}
                                                className="px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-xl font-semibold shadow-lg shadow-blue-500/30 hover:shadow-xl transition-all disabled:opacity-50"
                                            >
                                                Сохранить
                                            </button>
                                        )}
                                    </div>
                                    <p className="mt-3 text-xs text-gray-500">
                                        Получите ключ на{' '}
                                        <a href="https://dadata.ru/api/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                                            dadata.ru/api <ExternalLink size={10} className="inline" />
                                        </a>
                                    </p>
                                </div>

                                {/* Тестирование */}
                                {dadataConfigured && onOpenDaDataModal && (
                                    <button
                                        onClick={onOpenDaDataModal}
                                        className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-semibold text-gray-700 hover:border-blue-300 hover:shadow-md transition-all"
                                    >
                                        <Settings size={18} />
                                        Тестировать API
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* МойСклад или 1С */}
                {selected !== 'dadata' && currentIntegration && (
                    <div className="space-y-6">
                        {/* Заголовок */}
                        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                            <div className={`h-2 bg-gradient-to-r ${colors.gradient}`} />
                            <div className="p-6">
                                <div className="flex items-center gap-4 mb-6">
                                    <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${colors.gradient} flex items-center justify-center shadow-lg ${colors.shadow}`}>
                                        {selected === 'moysklad' ? (
                                            <Package size={32} className="text-white" />
                                        ) : (
                                            <Database size={32} className="text-white" />
                                        )}
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-bold text-slate-800">{currentIntegration.name}</h2>
                                        <p className="text-gray-500">{currentIntegration.description}</p>
                                    </div>
                                    {currentIntegration.isActive ? (
                                        <span className="ml-auto px-4 py-1.5 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                                            <Zap size={14} className="inline mr-1" />
                                            Активно
                                        </span>
                                    ) : currentIntegration.isConfigured ? (
                                        <span className="ml-auto px-4 py-1.5 bg-gray-100 text-gray-600 rounded-full text-sm font-semibold">
                                            <Power size={14} className="inline mr-1" />
                                            Отключено
                                        </span>
                                    ) : null}
                                </div>

                                {/* Возможности */}
                                <div className="flex flex-wrap gap-2 mb-6">
                                    {guide?.features.map((f, i) => (
                                        <span key={i} className={`flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r ${colors.bg} text-slate-700 rounded-lg text-sm font-medium`}>
                                            {f.icon}
                                            {f.label}
                                        </span>
                                    ))}
                                </div>

                                {/* Переключатель активности */}
                                {currentIntegration.isConfigured && (
                                    <div className="flex items-center justify-between p-4 bg-gradient-to-r from-slate-50 to-gray-50 rounded-xl border border-gray-100">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-3 h-3 rounded-full ${currentIntegration.isActive ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
                                            <span className="font-medium text-slate-700">
                                                {currentIntegration.isActive ? 'Интеграция активна' : 'Интеграция отключена'}
                                            </span>
                                            {currentIntegration.lastSync && (
                                                <span className="text-xs text-gray-500 flex items-center gap-1">
                                                    <Clock size={12} />
                                                    {formatDate(currentIntegration.lastSync)}
                                                </span>
                                            )}
                                        </div>
                                        <button
                                            onClick={() => toggleActive(selected, !currentIntegration.isActive)}
                                            disabled={isSyncing}
                                            className={`relative w-14 h-7 rounded-full transition-all ${
                                                currentIntegration.isActive
                                                    ? `bg-gradient-to-r ${colors.gradient}`
                                                    : 'bg-gray-300'
                                            } ${isSyncing ? 'opacity-50' : ''}`}
                                        >
                                            <div className={`absolute top-0.5 w-6 h-6 bg-white rounded-full shadow-md transition-all flex items-center justify-center ${
                                                currentIntegration.isActive ? 'left-7' : 'left-0.5'
                                            }`}>
                                                {currentIntegration.isActive ? (
                                                    <Check size={12} className="text-green-500" />
                                                ) : (
                                                    <X size={12} className="text-gray-400" />
                                                )}
                                            </div>
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Статистика */}
                        {currentIntegration.isConfigured && cacheStats && (
                            <div className="grid grid-cols-3 gap-4">
                                <div className="bg-white rounded-xl border border-gray-200 p-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                                            <Package size={20} className="text-blue-600" />
                                        </div>
                                        <div>
                                            <div className="text-2xl font-bold text-slate-800">{cacheStats.products || 0}</div>
                                            <div className="text-xs text-gray-500">Товаров</div>
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-white rounded-xl border border-gray-200 p-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                                            <Users size={20} className="text-green-600" />
                                        </div>
                                        <div>
                                            <div className="text-2xl font-bold text-slate-800">{cacheStats.counterparties || 0}</div>
                                            <div className="text-xs text-gray-500">Контрагентов</div>
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-white rounded-xl border border-gray-200 p-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                                            <FileText size={20} className="text-purple-600" />
                                        </div>
                                        <div>
                                            <div className="text-2xl font-bold text-slate-800">{cacheStats.orders || 0}</div>
                                            <div className="text-xs text-gray-500">Заказов</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Форма подключения */}
                        <div className="bg-white rounded-2xl border border-gray-200 p-6">
                            <h3 className="flex items-center gap-2 text-lg font-bold text-slate-800 mb-5">
                                <Shield size={20} />
                                Настройки подключения
                            </h3>

                            {/* Переключатель типа авторизации для МойСклад и 1С */}
                            {(selected === 'moysklad' || selected === 'onec') && (
                                <div className="mb-5">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Способ авторизации</label>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => setAuthType('basic')}
                                            className={`flex-1 px-4 py-3 rounded-xl font-medium text-sm transition-all ${
                                                authType === 'basic'
                                                    ? `bg-gradient-to-r ${colors.gradient} text-white shadow-lg`
                                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                            }`}
                                        >
                                            Логин / Пароль
                                        </button>
                                        <button
                                            onClick={() => setAuthType('token')}
                                            className={`flex-1 px-4 py-3 rounded-xl font-medium text-sm transition-all ${
                                                authType === 'token'
                                                    ? `bg-gradient-to-r ${colors.gradient} text-white shadow-lg`
                                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                            }`}
                                        >
                                            {selected === 'onec' ? 'JWT-токен' : 'API-токен'}
                                        </button>
                                    </div>
                                    {selected === 'onec' && authType === 'token' && (
                                        <p className="mt-2 text-xs text-amber-600">
                                            JWT требует 1С 8.3.21+ с настроенным HTTP-сервисом
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Поля ввода */}
                            <div className="space-y-4 mb-5">
                                {selected === 'moysklad' ? (
                                    authType === 'basic' ? (
                                        <>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                                    Логин <span className="text-red-500">*</span>
                                                </label>
                                                <input
                                                    type="email"
                                                    value={credentials.login || ''}
                                                    onChange={(e) => setCredentials({ ...credentials, login: e.target.value })}
                                                    placeholder="email@example.com"
                                                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                                    Пароль <span className="text-red-500">*</span>
                                                </label>
                                                <div className="relative">
                                                    <input
                                                        type={showPassword.password ? 'text' : 'password'}
                                                        value={credentials.password || ''}
                                                        onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                                                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all"
                                                    />
                                                    <button
                                                        onClick={() => setShowPassword({ ...showPassword, password: !showPassword.password })}
                                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 rounded-lg"
                                                    >
                                                        {showPassword.password ? <EyeOff size={18} /> : <Eye size={18} />}
                                                    </button>
                                                </div>
                                            </div>
                                        </>
                                    ) : (
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                                API-токен <span className="text-red-500">*</span>
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type={showPassword.token ? 'text' : 'password'}
                                                    value={credentials.token || ''}
                                                    onChange={(e) => setCredentials({ ...credentials, token: e.target.value })}
                                                    placeholder="Вставьте API-токен"
                                                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all font-mono"
                                                />
                                                <button
                                                    onClick={() => setShowPassword({ ...showPassword, token: !showPassword.token })}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 rounded-lg"
                                                >
                                                    {showPassword.token ? <EyeOff size={18} /> : <Eye size={18} />}
                                                </button>
                                            </div>
                                            <p className="mt-2 text-xs text-gray-500">
                                                Получите токен:{' '}
                                                <a href="https://online.moysklad.ru/app/#setting/security/tokens" target="_blank" rel="noopener noreferrer" className="text-orange-600 hover:underline">
                                                    Настройки → Безопасность → API-токены <ExternalLink size={10} className="inline" />
                                                </a>
                                            </p>
                                        </div>
                                    )
                                ) : (
                                    /* 1С */
                                    authType === 'basic' ? (
                                        <>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                                    URL базы <span className="text-red-500">*</span>
                                                </label>
                                                <input
                                                    type="url"
                                                    value={credentials.url || ''}
                                                    onChange={(e) => setCredentials({ ...credentials, url: e.target.value })}
                                                    placeholder="https://server/base/odata/standard.odata/"
                                                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 outline-none transition-all"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                                    Логин <span className="text-red-500">*</span>
                                                </label>
                                                <input
                                                    type="text"
                                                    value={credentials.login || ''}
                                                    onChange={(e) => setCredentials({ ...credentials, login: e.target.value })}
                                                    placeholder="Пользователь 1С"
                                                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 outline-none transition-all"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                                    Пароль <span className="text-red-500">*</span>
                                                </label>
                                                <div className="relative">
                                                    <input
                                                        type={showPassword.password ? 'text' : 'password'}
                                                        value={credentials.password || ''}
                                                        onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                                                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 outline-none transition-all"
                                                    />
                                                    <button
                                                        onClick={() => setShowPassword({ ...showPassword, password: !showPassword.password })}
                                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 rounded-lg"
                                                    >
                                                        {showPassword.password ? <EyeOff size={18} /> : <Eye size={18} />}
                                                    </button>
                                                </div>
                                            </div>
                                        </>
                                    ) : (
                                        /* 1С с JWT-токеном */
                                        <>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                                    URL базы <span className="text-red-500">*</span>
                                                </label>
                                                <input
                                                    type="url"
                                                    value={credentials.url || ''}
                                                    onChange={(e) => setCredentials({ ...credentials, url: e.target.value })}
                                                    placeholder="https://server/base/odata/standard.odata/"
                                                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 outline-none transition-all"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                                    JWT-токен <span className="text-red-500">*</span>
                                                </label>
                                                <div className="relative">
                                                    <input
                                                        type={showPassword.token ? 'text' : 'password'}
                                                        value={credentials.token || ''}
                                                        onChange={(e) => setCredentials({ ...credentials, token: e.target.value })}
                                                        placeholder="Вставьте JWT-токен"
                                                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-yellow-500/20 focus:border-yellow-500 outline-none transition-all font-mono"
                                                    />
                                                    <button
                                                        onClick={() => setShowPassword({ ...showPassword, token: !showPassword.token })}
                                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 rounded-lg"
                                                    >
                                                        {showPassword.token ? <EyeOff size={18} /> : <Eye size={18} />}
                                                    </button>
                                                </div>
                                                <p className="mt-2 text-xs text-gray-500">
                                                    Токен выдаётся HTTP-сервисом 1С с настроенной JWT-авторизацией (платформа 8.3.21+)
                                                </p>
                                            </div>
                                        </>
                                    )
                                )}
                            </div>

                            {/* Статус валидации (анимация) */}
                            {validating && validationStatus && (
                                <div className="flex items-center gap-3 p-4 rounded-xl border-2 mb-5 bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200 animate-pulse">
                                    <div className="relative">
                                        <Loader2 size={20} className="text-blue-600 animate-spin" />
                                        <div className="absolute inset-0 rounded-full bg-blue-400 animate-ping opacity-30" />
                                    </div>
                                    <div className="flex-1">
                                        <span className="font-medium text-blue-700">{validationStatus}</span>
                                        <div className="flex gap-1 mt-1">
                                            <div className={`h-1 w-8 rounded-full transition-all duration-300 ${
                                                validationStatus.includes('Подготовка') ? 'bg-blue-500' : 'bg-blue-200'
                                            }`} />
                                            <div className={`h-1 w-8 rounded-full transition-all duration-300 ${
                                                validationStatus.includes('Подключение') ? 'bg-blue-500' : 'bg-blue-200'
                                            }`} />
                                            <div className={`h-1 w-8 rounded-full transition-all duration-300 ${
                                                validationStatus.includes('Проверка') ? 'bg-blue-500' : 'bg-blue-200'
                                            }`} />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Результат проверки */}
                            {validationResult && !validating && (
                                <div className={`flex items-center gap-3 p-4 rounded-xl border-2 mb-5 transition-all ${
                                    validationResult.success
                                        ? 'bg-green-50 border-green-200'
                                        : 'bg-red-50 border-red-200'
                                }`}>
                                    {validationResult.success ? (
                                        <div className="relative">
                                            <CheckCircle2 size={20} className="text-green-600" />
                                            <div className="absolute inset-0 rounded-full bg-green-400 animate-ping opacity-30" style={{ animationIterationCount: 3 }} />
                                        </div>
                                    ) : (
                                        <AlertCircle size={20} className="text-red-600" />
                                    )}
                                    <div className="flex-1">
                                        <span className={`font-medium ${validationResult.success ? 'text-green-700' : 'text-red-700'}`}>
                                            {validationResult.success ? 'Подключение успешно!' : validationResult.error}
                                        </span>
                                        {validationResult.success && validationResult.data && (
                                            <div className="text-xs text-green-600 mt-1">
                                                Аккаунт: {validationResult.data.accountName} | Сотрудников: {validationResult.data.employeesCount}
                                            </div>
                                        )}
                                        {!validationResult.success && (
                                            <div className="text-xs text-red-500 mt-1">
                                                Проверьте данные и попробуйте снова. Откройте консоль (F12) для деталей.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Кнопки */}
                            <div className="flex gap-3">
                                <button
                                    onClick={handleValidateClick}
                                    disabled={validating || (
                                        selected === 'moysklad'
                                            ? (authType === 'basic' ? (!credentials.login || !credentials.password) : !credentials.token)
                                            : (authType === 'basic'
                                                ? (!credentials.url || !credentials.login || !credentials.password)
                                                : (!credentials.url || !credentials.token))
                                    )}
                                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold transition-all disabled:opacity-50 ${
                                        validating
                                            ? 'bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-700 border-2 border-blue-300'
                                            : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                                    }`}
                                >
                                    {validating ? (
                                        <div className="relative">
                                            <Loader2 size={18} className="animate-spin" />
                                            <div className="absolute inset-0 rounded-full border-2 border-blue-400 animate-ping" />
                                        </div>
                                    ) : (
                                        <Shield size={18} />
                                    )}
                                    {validating ? (validationStatus || 'Проверка...') : 'Проверить подключение'}
                                </button>
                                <button
                                    onClick={handleSaveClick}
                                    disabled={saving || !validationResult?.success}
                                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold transition-all disabled:opacity-50 ${
                                        validationResult?.success
                                            ? `bg-gradient-to-r ${colors.gradient} text-white shadow-lg ${colors.shadow} hover:shadow-xl`
                                            : 'bg-gray-200 text-gray-400'
                                    }`}
                                >
                                    {saving ? (
                                        <Loader2 size={18} className="animate-spin" />
                                    ) : (
                                        <Check size={18} />
                                    )}
                                    {saving ? 'Сохранение...' : 'Сохранить'}
                                </button>
                            </div>
                        </div>

                        {/* Синхронизация */}
                        {currentIntegration.isConfigured && currentIntegration.isActive && (
                            <div className="bg-white rounded-2xl border border-gray-200 p-6">
                                {/* Заголовок с кнопкой настроек */}
                                <div className="flex items-center justify-between mb-5">
                                    <h3 className="flex items-center gap-2 text-lg font-bold text-slate-800">
                                        <RefreshCw size={20} />
                                        Синхронизация данных
                                    </h3>
                                    <button
                                        onClick={() => setShowSyncSettings(!showSyncSettings)}
                                        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                                            showSyncSettings
                                                ? `bg-gradient-to-r ${colors.gradient} text-white`
                                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                    >
                                        <Settings size={16} />
                                        Настройки
                                        <ChevronDown size={14} className={`transition-transform ${showSyncSettings ? 'rotate-180' : ''}`} />
                                    </button>
                                </div>

                                {/* Расширенные настройки синхронизации */}
                                {showSyncSettings && (
                                    <div className="mb-6 p-4 bg-gradient-to-r from-slate-50 to-gray-50 rounded-xl border border-gray-200">
                                        <h4 className="text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
                                            <Settings size={16} />
                                            Настройки синхронизации сущностей
                                        </h4>

                                        <div className="space-y-3">
                                            {/* Товары */}
                                            <div className={`p-4 rounded-xl border-2 transition-all ${
                                                entitySyncSettings.products.enabled
                                                    ? 'border-blue-200 bg-blue-50/50'
                                                    : 'border-gray-200 bg-white'
                                            }`}>
                                                <div className="flex items-center justify-between mb-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                                                            <Package size={16} className="text-blue-600" />
                                                        </div>
                                                        <span className="font-semibold text-slate-800">Товары</span>
                                                    </div>
                                                    <button
                                                        onClick={() => updateEntitySetting('products', 'enabled', !entitySyncSettings.products.enabled)}
                                                        className={`relative w-12 h-6 rounded-full transition-all ${
                                                            entitySyncSettings.products.enabled ? 'bg-blue-500' : 'bg-gray-300'
                                                        }`}
                                                    >
                                                        <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${
                                                            entitySyncSettings.products.enabled ? 'left-6' : 'left-0.5'
                                                        }`} />
                                                    </button>
                                                </div>
                                                {entitySyncSettings.products.enabled && (
                                                    <div className="grid grid-cols-3 gap-3">
                                                        <div>
                                                            <label className="block text-xs font-medium text-gray-500 mb-1">Направление</label>
                                                            <select
                                                                value={entitySyncSettings.products.direction}
                                                                onChange={(e) => updateEntitySetting('products', 'direction', e.target.value)}
                                                                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                                            >
                                                                <option value="import">МойСклад → CRM</option>
                                                                <option value="export">CRM → МойСклад</option>
                                                                <option value="bidirectional">Двусторонняя</option>
                                                            </select>
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-medium text-gray-500 mb-1">Интервал</label>
                                                            <select
                                                                value={entitySyncSettings.products.interval}
                                                                onChange={(e) => updateEntitySetting('products', 'interval', e.target.value)}
                                                                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                                            >
                                                                <option value="manual">Вручную</option>
                                                                <option value="hourly">Каждый час</option>
                                                                <option value="daily">Ежедневно</option>
                                                            </select>
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-medium text-gray-500 mb-1">При конфликте</label>
                                                            <select
                                                                value={entitySyncSettings.products.conflictResolution}
                                                                onChange={(e) => updateEntitySetting('products', 'conflictResolution', e.target.value)}
                                                                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                                            >
                                                                <option value="source">Приоритет источника</option>
                                                                <option value="target">Приоритет назначения</option>
                                                                <option value="newest">Самое новое</option>
                                                            </select>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Контрагенты */}
                                            <div className={`p-4 rounded-xl border-2 transition-all ${
                                                entitySyncSettings.counterparties.enabled
                                                    ? 'border-green-200 bg-green-50/50'
                                                    : 'border-gray-200 bg-white'
                                            }`}>
                                                <div className="flex items-center justify-between mb-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                                                            <Users size={16} className="text-green-600" />
                                                        </div>
                                                        <span className="font-semibold text-slate-800">Контрагенты</span>
                                                    </div>
                                                    <button
                                                        onClick={() => updateEntitySetting('counterparties', 'enabled', !entitySyncSettings.counterparties.enabled)}
                                                        className={`relative w-12 h-6 rounded-full transition-all ${
                                                            entitySyncSettings.counterparties.enabled ? 'bg-green-500' : 'bg-gray-300'
                                                        }`}
                                                    >
                                                        <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${
                                                            entitySyncSettings.counterparties.enabled ? 'left-6' : 'left-0.5'
                                                        }`} />
                                                    </button>
                                                </div>
                                                {entitySyncSettings.counterparties.enabled && (
                                                    <div className="grid grid-cols-3 gap-3">
                                                        <div>
                                                            <label className="block text-xs font-medium text-gray-500 mb-1">Направление</label>
                                                            <select
                                                                value={entitySyncSettings.counterparties.direction}
                                                                onChange={(e) => updateEntitySetting('counterparties', 'direction', e.target.value)}
                                                                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
                                                            >
                                                                <option value="import">МойСклад → CRM</option>
                                                                <option value="export">CRM → МойСклад</option>
                                                                <option value="bidirectional">Двусторонняя</option>
                                                            </select>
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-medium text-gray-500 mb-1">Интервал</label>
                                                            <select
                                                                value={entitySyncSettings.counterparties.interval}
                                                                onChange={(e) => updateEntitySetting('counterparties', 'interval', e.target.value)}
                                                                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
                                                            >
                                                                <option value="manual">Вручную</option>
                                                                <option value="hourly">Каждый час</option>
                                                                <option value="daily">Ежедневно</option>
                                                            </select>
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-medium text-gray-500 mb-1">При конфликте</label>
                                                            <select
                                                                value={entitySyncSettings.counterparties.conflictResolution}
                                                                onChange={(e) => updateEntitySetting('counterparties', 'conflictResolution', e.target.value)}
                                                                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
                                                            >
                                                                <option value="source">Приоритет источника</option>
                                                                <option value="target">Приоритет назначения</option>
                                                                <option value="newest">Самое новое</option>
                                                            </select>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Заказы */}
                                            <div className={`p-4 rounded-xl border-2 transition-all ${
                                                entitySyncSettings.orders.enabled
                                                    ? 'border-purple-200 bg-purple-50/50'
                                                    : 'border-gray-200 bg-white'
                                            }`}>
                                                <div className="flex items-center justify-between mb-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                                                            <FileText size={16} className="text-purple-600" />
                                                        </div>
                                                        <span className="font-semibold text-slate-800">Заказы</span>
                                                    </div>
                                                    <button
                                                        onClick={() => updateEntitySetting('orders', 'enabled', !entitySyncSettings.orders.enabled)}
                                                        className={`relative w-12 h-6 rounded-full transition-all ${
                                                            entitySyncSettings.orders.enabled ? 'bg-purple-500' : 'bg-gray-300'
                                                        }`}
                                                    >
                                                        <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${
                                                            entitySyncSettings.orders.enabled ? 'left-6' : 'left-0.5'
                                                        }`} />
                                                    </button>
                                                </div>
                                                {entitySyncSettings.orders.enabled && (
                                                    <div className="grid grid-cols-3 gap-3">
                                                        <div>
                                                            <label className="block text-xs font-medium text-gray-500 mb-1">Направление</label>
                                                            <select
                                                                value={entitySyncSettings.orders.direction}
                                                                onChange={(e) => updateEntitySetting('orders', 'direction', e.target.value)}
                                                                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                                                            >
                                                                <option value="import">МойСклад → CRM</option>
                                                                <option value="export">CRM → МойСклад</option>
                                                                <option value="bidirectional">Двусторонняя</option>
                                                            </select>
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-medium text-gray-500 mb-1">Интервал</label>
                                                            <select
                                                                value={entitySyncSettings.orders.interval}
                                                                onChange={(e) => updateEntitySetting('orders', 'interval', e.target.value)}
                                                                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                                                            >
                                                                <option value="manual">Вручную</option>
                                                                <option value="hourly">Каждый час</option>
                                                                <option value="daily">Ежедневно</option>
                                                            </select>
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-medium text-gray-500 mb-1">При конфликте</label>
                                                            <select
                                                                value={entitySyncSettings.orders.conflictResolution}
                                                                onChange={(e) => updateEntitySetting('orders', 'conflictResolution', e.target.value)}
                                                                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                                                            >
                                                                <option value="source">Приоритет источника</option>
                                                                <option value="target">Приоритет назначения</option>
                                                                <option value="newest">Самое новое</option>
                                                            </select>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Цены */}
                                            <div className={`p-4 rounded-xl border-2 transition-all ${
                                                entitySyncSettings.prices.enabled
                                                    ? 'border-amber-200 bg-amber-50/50'
                                                    : 'border-gray-200 bg-white'
                                            }`}>
                                                <div className="flex items-center justify-between mb-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
                                                            <DollarSign size={16} className="text-amber-600" />
                                                        </div>
                                                        <span className="font-semibold text-slate-800">Цены</span>
                                                    </div>
                                                    <button
                                                        onClick={() => updateEntitySetting('prices', 'enabled', !entitySyncSettings.prices.enabled)}
                                                        className={`relative w-12 h-6 rounded-full transition-all ${
                                                            entitySyncSettings.prices.enabled ? 'bg-amber-500' : 'bg-gray-300'
                                                        }`}
                                                    >
                                                        <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${
                                                            entitySyncSettings.prices.enabled ? 'left-6' : 'left-0.5'
                                                        }`} />
                                                    </button>
                                                </div>
                                                {entitySyncSettings.prices.enabled && (
                                                    <div className="grid grid-cols-3 gap-3">
                                                        <div>
                                                            <label className="block text-xs font-medium text-gray-500 mb-1">Направление</label>
                                                            <select
                                                                value={entitySyncSettings.prices.direction}
                                                                onChange={(e) => updateEntitySetting('prices', 'direction', e.target.value)}
                                                                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                                                            >
                                                                <option value="import">МойСклад → CRM</option>
                                                                <option value="export">CRM → МойСклад</option>
                                                                <option value="bidirectional">Двусторонняя</option>
                                                            </select>
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-medium text-gray-500 mb-1">Интервал</label>
                                                            <select
                                                                value={entitySyncSettings.prices.interval}
                                                                onChange={(e) => updateEntitySetting('prices', 'interval', e.target.value)}
                                                                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                                                            >
                                                                <option value="manual">Вручную</option>
                                                                <option value="hourly">Каждый час</option>
                                                                <option value="daily">Ежедневно</option>
                                                            </select>
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-medium text-gray-500 mb-1">При конфликте</label>
                                                            <select
                                                                value={entitySyncSettings.prices.conflictResolution}
                                                                onChange={(e) => updateEntitySetting('prices', 'conflictResolution', e.target.value)}
                                                                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                                                            >
                                                                <option value="source">Приоритет источника</option>
                                                                <option value="target">Приоритет назначения</option>
                                                                <option value="newest">Самое новое</option>
                                                            </select>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Остатки */}
                                            <div className={`p-4 rounded-xl border-2 transition-all ${
                                                entitySyncSettings.stock.enabled
                                                    ? 'border-teal-200 bg-teal-50/50'
                                                    : 'border-gray-200 bg-white'
                                            }`}>
                                                <div className="flex items-center justify-between mb-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 bg-teal-100 rounded-lg flex items-center justify-center">
                                                            <Warehouse size={16} className="text-teal-600" />
                                                        </div>
                                                        <span className="font-semibold text-slate-800">Остатки</span>
                                                    </div>
                                                    <button
                                                        onClick={() => updateEntitySetting('stock', 'enabled', !entitySyncSettings.stock.enabled)}
                                                        className={`relative w-12 h-6 rounded-full transition-all ${
                                                            entitySyncSettings.stock.enabled ? 'bg-teal-500' : 'bg-gray-300'
                                                        }`}
                                                    >
                                                        <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${
                                                            entitySyncSettings.stock.enabled ? 'left-6' : 'left-0.5'
                                                        }`} />
                                                    </button>
                                                </div>
                                                {entitySyncSettings.stock.enabled && (
                                                    <div className="grid grid-cols-3 gap-3">
                                                        <div>
                                                            <label className="block text-xs font-medium text-gray-500 mb-1">Направление</label>
                                                            <select
                                                                value={entitySyncSettings.stock.direction}
                                                                onChange={(e) => updateEntitySetting('stock', 'direction', e.target.value)}
                                                                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                                                            >
                                                                <option value="import">МойСклад → CRM</option>
                                                                <option value="export">CRM → МойСклад</option>
                                                                <option value="bidirectional">Двусторонняя</option>
                                                            </select>
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-medium text-gray-500 mb-1">Интервал</label>
                                                            <select
                                                                value={entitySyncSettings.stock.interval}
                                                                onChange={(e) => updateEntitySetting('stock', 'interval', e.target.value)}
                                                                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                                                            >
                                                                <option value="manual">Вручную</option>
                                                                <option value="hourly">Каждый час</option>
                                                                <option value="daily">Ежедневно</option>
                                                            </select>
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-medium text-gray-500 mb-1">При конфликте</label>
                                                            <select
                                                                value={entitySyncSettings.stock.conflictResolution}
                                                                onChange={(e) => updateEntitySetting('stock', 'conflictResolution', e.target.value)}
                                                                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                                                            >
                                                                <option value="source">Приоритет источника</option>
                                                                <option value="target">Приоритет назначения</option>
                                                                <option value="newest">Самое новое</option>
                                                            </select>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Кнопка сохранения настроек */}
                                        <button
                                            onClick={handleSaveSyncSettings}
                                            disabled={saving}
                                            className={`mt-4 w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold transition-all bg-gradient-to-r ${colors.gradient} text-white shadow-lg ${colors.shadow} hover:shadow-xl disabled:opacity-50`}
                                        >
                                            {saving ? (
                                                <Loader2 size={18} className="animate-spin" />
                                            ) : (
                                                <Check size={18} />
                                            )}
                                            {saving ? 'Сохранение...' : 'Сохранить настройки'}
                                        </button>
                                    </div>
                                )}

                                {/* Быстрые кнопки синхронизации */}
                                <div className="grid grid-cols-3 gap-4 mb-5">
                                    <button
                                        onClick={() => handleSyncClick('products')}
                                        disabled={isSyncing || !entitySyncSettings.products.enabled}
                                        className={`p-4 rounded-xl border-2 transition-all text-left ${
                                            !entitySyncSettings.products.enabled
                                                ? 'border-gray-100 bg-gray-50 opacity-50'
                                                : isSyncing?.type === 'products'
                                                    ? 'border-blue-300 bg-blue-50'
                                                    : 'border-gray-200 hover:border-blue-300 hover:shadow-md'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                                                {isSyncing?.type === 'products' ? (
                                                    <Loader2 size={20} className="text-blue-600 animate-spin" />
                                                ) : (
                                                    <Package size={20} className="text-blue-600" />
                                                )}
                                            </div>
                                            {entitySyncSettings.products.enabled && (
                                                <div className="flex items-center gap-1">
                                                    {entitySyncSettings.products.direction === 'import' && <ArrowDownToLine size={14} className="text-blue-500" />}
                                                    {entitySyncSettings.products.direction === 'export' && <ArrowUpFromLine size={14} className="text-blue-500" />}
                                                    {entitySyncSettings.products.direction === 'bidirectional' && <ArrowLeftRight size={14} className="text-blue-500" />}
                                                </div>
                                            )}
                                        </div>
                                        <div className="font-semibold text-slate-800">Товары</div>
                                        <div className="text-xs text-gray-500">
                                            {entitySyncSettings.products.direction === 'import' && 'Импорт из МойСклад'}
                                            {entitySyncSettings.products.direction === 'export' && 'Экспорт в МойСклад'}
                                            {entitySyncSettings.products.direction === 'bidirectional' && 'Двусторонняя'}
                                        </div>
                                    </button>
                                    <button
                                        onClick={() => handleSyncClick('counterparties')}
                                        disabled={isSyncing || !entitySyncSettings.counterparties.enabled}
                                        className={`p-4 rounded-xl border-2 transition-all text-left ${
                                            !entitySyncSettings.counterparties.enabled
                                                ? 'border-gray-100 bg-gray-50 opacity-50'
                                                : isSyncing?.type === 'counterparties'
                                                    ? 'border-green-300 bg-green-50'
                                                    : 'border-gray-200 hover:border-green-300 hover:shadow-md'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                                                {isSyncing?.type === 'counterparties' ? (
                                                    <Loader2 size={20} className="text-green-600 animate-spin" />
                                                ) : (
                                                    <Users size={20} className="text-green-600" />
                                                )}
                                            </div>
                                            {entitySyncSettings.counterparties.enabled && (
                                                <div className="flex items-center gap-1">
                                                    {entitySyncSettings.counterparties.direction === 'import' && <ArrowDownToLine size={14} className="text-green-500" />}
                                                    {entitySyncSettings.counterparties.direction === 'export' && <ArrowUpFromLine size={14} className="text-green-500" />}
                                                    {entitySyncSettings.counterparties.direction === 'bidirectional' && <ArrowLeftRight size={14} className="text-green-500" />}
                                                </div>
                                            )}
                                        </div>
                                        <div className="font-semibold text-slate-800">Контрагенты</div>
                                        <div className="text-xs text-gray-500">
                                            {entitySyncSettings.counterparties.direction === 'import' && 'Импорт из МойСклад'}
                                            {entitySyncSettings.counterparties.direction === 'export' && 'Экспорт в МойСклад'}
                                            {entitySyncSettings.counterparties.direction === 'bidirectional' && 'Двусторонняя'}
                                        </div>
                                    </button>
                                    <button
                                        onClick={() => handleSyncClick('orders')}
                                        disabled={isSyncing || !entitySyncSettings.orders.enabled}
                                        className={`p-4 rounded-xl border-2 transition-all text-left ${
                                            !entitySyncSettings.orders.enabled
                                                ? 'border-gray-100 bg-gray-50 opacity-50'
                                                : isSyncing?.type === 'orders'
                                                    ? 'border-purple-300 bg-purple-50'
                                                    : 'border-gray-200 hover:border-purple-300 hover:shadow-md'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                                                {isSyncing?.type === 'orders' ? (
                                                    <Loader2 size={20} className="text-purple-600 animate-spin" />
                                                ) : (
                                                    <FileText size={20} className="text-purple-600" />
                                                )}
                                            </div>
                                            {entitySyncSettings.orders.enabled && (
                                                <div className="flex items-center gap-1">
                                                    {entitySyncSettings.orders.direction === 'import' && <ArrowDownToLine size={14} className="text-purple-500" />}
                                                    {entitySyncSettings.orders.direction === 'export' && <ArrowUpFromLine size={14} className="text-purple-500" />}
                                                    {entitySyncSettings.orders.direction === 'bidirectional' && <ArrowLeftRight size={14} className="text-purple-500" />}
                                                </div>
                                            )}
                                        </div>
                                        <div className="font-semibold text-slate-800">Заказы</div>
                                        <div className="text-xs text-gray-500">
                                            {entitySyncSettings.orders.enabled ? (
                                                <>
                                                    {entitySyncSettings.orders.direction === 'import' && 'Импорт из МойСклад'}
                                                    {entitySyncSettings.orders.direction === 'export' && 'Экспорт в МойСклад'}
                                                    {entitySyncSettings.orders.direction === 'bidirectional' && 'Двусторонняя'}
                                                </>
                                            ) : 'Отключено'}
                                        </div>
                                    </button>
                                </div>

                                {/* Прогресс */}
                                {isSyncing && (
                                    <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                                <Activity size={16} className="text-blue-600 animate-pulse" />
                                                <span className="font-medium text-blue-700">
                                                    Синхронизация: {isSyncing.type === 'products' ? 'Товары' : isSyncing.type === 'counterparties' ? 'Контрагенты' : 'Заказы'}
                                                </span>
                                            </div>
                                            <span className="font-bold text-blue-700">{isSyncing.progress || 0}%</span>
                                        </div>
                                        <div className="w-full h-2 bg-blue-200 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all"
                                                style={{ width: `${isSyncing.progress || 0}%` }}
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Импорт */}
                                <div className="mt-5 pt-5 border-t border-gray-200">
                                    <button
                                        onClick={handleImportClick}
                                        disabled={isSyncing || !cacheStats?.products}
                                        className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-emerald-500 to-green-500 text-white rounded-xl font-semibold shadow-lg shadow-green-500/30 hover:shadow-xl transition-all disabled:opacity-50"
                                    >
                                        <Download size={18} />
                                        Импортировать в CRM каталог
                                    </button>
                                    <p className="text-xs text-gray-500 text-center mt-2">
                                        Перенос товаров из кэша в рабочий каталог CRM
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Инструкция */}
                        {guide && (
                            <div className={`bg-white rounded-2xl border-2 ${colors.border} overflow-hidden`}>
                                <div className={`px-6 py-4 bg-gradient-to-r ${colors.bg} border-b ${colors.border}`}>
                                    <h3 className="flex items-center gap-2 text-lg font-bold text-slate-800">
                                        <BookOpen size={20} />
                                        {guide.title}
                                    </h3>
                                </div>
                                <div className="p-6">
                                    <div className="grid md:grid-cols-2 gap-4 mb-6">
                                        {guide.steps.map((step, i) => (
                                            <div key={i} className={`p-4 rounded-xl bg-gradient-to-r ${colors.bg} border ${colors.border}`}>
                                                <div className="flex items-start gap-3">
                                                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${colors.gradient} flex items-center justify-center flex-shrink-0 text-white font-bold text-sm`}>
                                                        {i + 1}
                                                    </div>
                                                    <div>
                                                        <h4 className="font-semibold text-slate-800 mb-1">{step.title}</h4>
                                                        <p className="text-sm text-gray-600 mb-2">{step.description}</p>
                                                        <div className={`flex items-start gap-1.5 text-xs ${colors.text}`}>
                                                            <Info size={12} className="flex-shrink-0 mt-0.5" />
                                                            <span>{step.tip}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* API Info */}
                                    <div className="p-4 bg-slate-800 rounded-xl text-white">
                                        <div className="flex items-center gap-2 mb-3">
                                            <Globe size={16} />
                                            <span className="font-semibold">API информация</span>
                                        </div>
                                        <div className="space-y-2 text-sm">
                                            <div className="flex items-center justify-between">
                                                <span className="text-slate-400">Base URL:</span>
                                                <div className="flex items-center gap-2">
                                                    <code className="text-xs bg-slate-700 px-2 py-1 rounded font-mono">{guide.apiInfo.baseUrl}</code>
                                                    <button
                                                        onClick={() => copyToClipboard(guide.apiInfo.baseUrl, 'url')}
                                                        className="p-1 hover:bg-slate-700 rounded"
                                                    >
                                                        {copiedText === 'url' ? <Check size={14} className="text-green-400" /> : <Copy size={14} className="text-slate-400" />}
                                                    </button>
                                                </div>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-slate-400">Авторизация:</span>
                                                <span>{guide.apiInfo.auth}</span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-slate-400">Документация:</span>
                                                <a href={guide.apiInfo.docs} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-blue-400 hover:text-blue-300">
                                                    Открыть <ExternalLink size={12} />
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* История синхронизаций */}
                        {syncHistory.length > 0 && (
                            <div className="bg-white rounded-2xl border border-gray-200 p-6">
                                <h3 className="flex items-center gap-2 text-lg font-bold text-slate-800 mb-5">
                                    <History size={20} />
                                    История синхронизаций
                                </h3>
                                <div className="space-y-3">
                                    {syncHistory.slice(0, 5).map((log, i) => (
                                        <div key={i} className="flex items-center gap-4 p-3 bg-gray-50 rounded-xl">
                                            <div className={`w-2 h-2 rounded-full ${
                                                log.status === 'completed' ? 'bg-green-500' :
                                                log.status === 'failed' ? 'bg-red-500' : 'bg-blue-500 animate-pulse'
                                            }`} />
                                            <div className="flex-1">
                                                <span className="font-medium text-slate-700">
                                                    {log.sync_type === 'products' ? 'Товары' :
                                                     log.sync_type === 'counterparties' ? 'Контрагенты' : 'Заказы'}
                                                </span>
                                                <span className="text-xs text-gray-500 ml-2">
                                                    {log.items_synced || 0} из {log.items_total || 0}
                                                </span>
                                            </div>
                                            <span className="text-xs text-gray-500">{formatDate(log.started_at)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Как это работает */}
                        <div className="bg-white rounded-2xl border border-gray-200 p-6">
                            <h3 className="flex items-center gap-2 text-lg font-bold text-slate-800 mb-5">
                                <Sparkles size={20} className="text-purple-500" />
                                Как это работает
                            </h3>
                            <div className="flex items-center justify-center gap-2 flex-wrap p-4 bg-gradient-to-r from-slate-50 to-gray-100 rounded-xl">
                                <div className={`px-4 py-2 rounded-lg font-medium text-sm ${colors.light} ${colors.text}`}>
                                    {currentIntegration.name}
                                </div>
                                <ArrowRight size={20} className="text-gray-400" />
                                <div className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg font-medium text-sm">
                                    {selected}_* (кэш)
                                </div>
                                <ArrowRight size={20} className="text-gray-400" />
                                <div className="px-4 py-2 bg-purple-100 text-purple-700 rounded-lg font-medium text-sm flex items-center gap-2">
                                    <Link2 size={14} />
                                    Matching
                                </div>
                                <ArrowRight size={20} className="text-gray-400" />
                                <div className="px-4 py-2 bg-green-100 text-green-700 rounded-lg font-medium text-sm">
                                    crm_* (рабочие)
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default IntegrationsSettings;
