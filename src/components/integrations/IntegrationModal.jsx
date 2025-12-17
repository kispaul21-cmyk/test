import { useState, useEffect } from 'react';
import {
    X,
    Eye,
    EyeOff,
    Check,
    AlertCircle,
    Loader2,
    RefreshCw,
    Download,
    Trash2,
    Package,
    Database,
    Users,
    FileText,
    Clock,
    TrendingUp,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    Zap,
    Link2,
    ArrowRight,
    Shield,
    Settings,
    History,
    BarChart3,
    Info,
    Copy,
    ExternalLink,
    Layers
} from 'lucide-react';

/**
 * Расширенная модалка настройки интеграции
 */
const IntegrationModal = ({
    isOpen,
    onClose,
    integration,
    onSave,
    onValidate,
    onSync,
    onImport,
    onRemove,
    syncing,
    getCacheStats,
    getSyncHistory
}) => {
    const [credentials, setCredentials] = useState({});
    const [syncOptions, setSyncOptions] = useState({});
    const [showPasswords, setShowPasswords] = useState({});
    const [validating, setValidating] = useState(false);
    const [validationResult, setValidationResult] = useState(null);
    const [saving, setSaving] = useState(false);
    const [activeTab, setActiveTab] = useState('settings');
    const [cacheStats, setCacheStats] = useState(null);
    const [syncHistory, setSyncHistory] = useState([]);
    const [loadingStats, setLoadingStats] = useState(false);
    const [importing, setImporting] = useState({});
    const [copiedText, setCopiedText] = useState(null);
    const [authType, setAuthType] = useState('basic'); // 'basic' | 'token' - для МойСклад

    // Парсим config_schema
    const configSchema = integration?.config_schema || {};
    const authFields = configSchema.auth_fields || [];
    const syncOptionsConfig = configSchema.sync_options || [];

    // Цвета провайдера
    const getColors = () => {
        switch (integration?.code) {
            case 'moysklad':
                return {
                    gradient: 'from-orange-500 to-amber-500',
                    bg: 'bg-orange-50',
                    border: 'border-orange-200',
                    text: 'text-orange-600',
                    light: 'bg-orange-100'
                };
            case 'onec':
                return {
                    gradient: 'from-yellow-500 to-amber-500',
                    bg: 'bg-yellow-50',
                    border: 'border-yellow-200',
                    text: 'text-yellow-600',
                    light: 'bg-yellow-100'
                };
            default:
                return {
                    gradient: 'from-gray-500 to-slate-500',
                    bg: 'bg-gray-50',
                    border: 'border-gray-200',
                    text: 'text-gray-600',
                    light: 'bg-gray-100'
                };
        }
    };

    const colors = getColors();

    // Инициализация при открытии
    useEffect(() => {
        if (isOpen && integration) {
            const existingCreds = integration.settings?.credentials || {};
            const existingSyncOpts = integration.settings?.sync_options || {};

            setCredentials(existingCreds);

            // Определяем тип авторизации для МойСклад
            if (integration.code === 'moysklad') {
                setAuthType(existingCreds.authType || (existingCreds.token ? 'token' : 'basic'));
            }

            const defaultSyncOpts = {};
            syncOptionsConfig.forEach(opt => {
                defaultSyncOpts[opt.key] = existingSyncOpts[opt.key] ?? opt.default ?? false;
            });
            setSyncOptions(defaultSyncOpts);

            setValidationResult(null);
            setActiveTab('settings');

            if (integration.isConfigured) {
                loadStats();
            }
        }
    }, [isOpen, integration]);

    // Загрузка статистики
    const loadStats = async () => {
        if (!getCacheStats || !getSyncHistory) return;

        setLoadingStats(true);
        try {
            const [stats, history] = await Promise.all([
                getCacheStats(integration.code),
                getSyncHistory(integration.code)
            ]);
            setCacheStats(stats);
            setSyncHistory(history || []);
        } catch (err) {
            console.error('Error loading stats:', err);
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

    // Обработка изменения полей
    const handleFieldChange = (fieldName, value) => {
        setCredentials(prev => ({ ...prev, [fieldName]: value }));
        setValidationResult(null);
    };

    // Обработка изменения sync options
    const handleSyncOptionChange = (key, checked) => {
        setSyncOptions(prev => ({ ...prev, [key]: checked }));
    };

    // Проверка подключения
    const handleValidate = async () => {
        setValidating(true);
        setValidationResult(null);

        try {
            const result = await onValidate(integration.code, credentials);
            setValidationResult(result);
        } catch (err) {
            setValidationResult({ success: false, error: err.message });
        } finally {
            setValidating(false);
        }
    };

    // Сохранение настроек
    const handleSave = async () => {
        setSaving(true);
        try {
            // Для МойСклад добавляем authType в credentials
            const credsToSave = integration.code === 'moysklad'
                ? { ...credentials, authType }
                : credentials;
            await onSave(integration.code, credsToSave, syncOptions);
            onClose();
        } catch (err) {
            console.error('Save error:', err);
        } finally {
            setSaving(false);
        }
    };

    // Синхронизация
    const handleSync = async (syncType) => {
        await onSync(integration.code, syncType);
        loadStats();
    };

    // Импорт в CRM
    const handleImport = async (entityType) => {
        setImporting(prev => ({ ...prev, [entityType]: true }));
        try {
            const result = await onImport(integration.code, entityType);
            if (result.success) {
                alert(`Успешно!\n\nИмпортировано: ${result.result.imported}\nОбновлено: ${result.result.updated}`);
            } else {
                alert(`Ошибка: ${result.error}`);
            }
            loadStats();
        } finally {
            setImporting(prev => ({ ...prev, [entityType]: false }));
        }
    };

    // Удаление настроек
    const handleRemove = async () => {
        if (window.confirm('Удалить настройки интеграции?\n\nДанные кэша сохранятся, но подключение будет разорвано.')) {
            await onRemove(integration.code);
            onClose();
        }
    };

    // Форматирование даты
    const formatDate = (dateStr) => {
        if (!dateStr) return '—';
        return new Date(dateStr).toLocaleString('ru-RU');
    };

    // Относительное время
    const formatRelativeDate = (dateStr) => {
        if (!dateStr) return '—';
        const date = new Date(dateStr);
        const now = new Date();
        const diff = now - date;

        if (diff < 60000) return 'только что';
        if (diff < 3600000) return `${Math.floor(diff / 60000)} мин. назад`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)} ч. назад`;
        return formatDate(dateStr);
    };

    if (!isOpen || !integration) return null;

    const isSyncing = syncing && syncing[integration.code];

    // Табы
    const tabs = [
        { id: 'settings', label: 'Настройки', icon: <Settings size={16} /> },
        ...(integration.isConfigured ? [
            { id: 'sync', label: 'Синхронизация', icon: <RefreshCw size={16} /> },
            { id: 'import', label: 'Импорт', icon: <Download size={16} /> },
            { id: 'history', label: 'История', icon: <History size={16} /> }
        ] : [])
    ];

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
                {/* Заголовок */}
                <div className={`bg-gradient-to-r ${colors.gradient} p-6`}>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center">
                                {integration.code === 'moysklad' ?
                                    <Package size={28} className="text-white" /> :
                                    <Database size={28} className="text-white" />
                                }
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-white">{integration.name}</h2>
                                <p className="text-white/80 text-sm">{integration.description}</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-white/20 rounded-xl transition-colors"
                        >
                            <X size={24} className="text-white" />
                        </button>
                    </div>

                    {/* Статус */}
                    {integration.isConfigured && (
                        <div className="mt-4 flex items-center gap-4">
                            <div className={`px-3 py-1.5 rounded-lg flex items-center gap-2 ${
                                integration.isActive ? 'bg-green-500/30 text-white' : 'bg-white/20 text-white/80'
                            }`}>
                                {integration.isActive ? (
                                    <>
                                        <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                                        <span className="text-sm font-medium">Подключено</span>
                                    </>
                                ) : (
                                    <>
                                        <div className="w-2 h-2 bg-white/50 rounded-full" />
                                        <span className="text-sm font-medium">Отключено</span>
                                    </>
                                )}
                            </div>
                            {integration.lastSync && (
                                <div className="text-white/70 text-sm flex items-center gap-1.5">
                                    <Clock size={14} />
                                    Синхр.: {formatRelativeDate(integration.lastSync)}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Табы */}
                <div className="flex border-b border-gray-200 px-6 bg-gray-50">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => { setActiveTab(tab.id); if (tab.id !== 'settings') loadStats(); }}
                            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                                activeTab === tab.id
                                    ? `border-current ${colors.text}`
                                    : 'border-transparent text-gray-500 hover:text-gray-700'
                            }`}
                        >
                            {tab.icon}
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Контент */}
                <div className="flex-1 overflow-y-auto p-6">
                    {/* Вкладка настроек */}
                    {activeTab === 'settings' && (
                        <div className="space-y-6">
                            {/* Подсказка */}
                            <div className={`flex items-start gap-3 p-4 ${colors.bg} rounded-xl border ${colors.border}`}>
                                <Info size={20} className={colors.text} />
                                <div className="text-sm text-gray-700">
                                    {integration.code === 'moysklad' ? (
                                        <>
                                            Для подключения используйте логин и пароль от МойСклад, или{' '}
                                            <a href="https://dev.moysklad.ru/doc/api/remap/1.2/#mojsklad-json-api-obschie-swedeniq-autentifikaciq" target="_blank" rel="noopener noreferrer" className={`${colors.text} font-medium hover:underline`}>
                                                API-токен
                                            </a>.
                                        </>
                                    ) : (
                                        <>
                                            Убедитесь, что в 1С включён{' '}
                                            <a href="https://its.1c.ru/db/v8318doc#bookmark:dev:TI000001358" target="_blank" rel="noopener noreferrer" className={`${colors.text} font-medium hover:underline`}>
                                                OData интерфейс
                                            </a>{' '}
                                            и создан пользователь с правами на чтение данных.
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* Переключатель типа авторизации для МойСклад */}
                            {integration.code === 'moysklad' && (
                                <div>
                                    <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
                                        <Shield size={16} />
                                        Способ авторизации
                                    </h3>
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
                                            API-токен
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Поля авторизации */}
                            <div>
                                <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                                    <Shield size={16} />
                                    Данные подключения
                                </h3>
                                <div className="space-y-4">
                                    {/* Для МойСклад: показываем либо логин/пароль, либо токен */}
                                    {integration.code === 'moysklad' ? (
                                        authType === 'basic' ? (
                                            <>
                                                {/* Логин */}
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                                        Логин <span className="text-red-500 ml-1">*</span>
                                                    </label>
                                                    <input
                                                        type="email"
                                                        value={credentials.login || ''}
                                                        onChange={(e) => handleFieldChange('login', e.target.value)}
                                                        placeholder="email@example.com"
                                                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm"
                                                    />
                                                </div>
                                                {/* Пароль */}
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                                        Пароль <span className="text-red-500 ml-1">*</span>
                                                    </label>
                                                    <div className="relative">
                                                        <input
                                                            type={showPasswords.password ? 'text' : 'password'}
                                                            value={credentials.password || ''}
                                                            onChange={(e) => handleFieldChange('password', e.target.value)}
                                                            className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowPasswords(prev => ({ ...prev, password: !prev.password }))}
                                                            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                                        >
                                                            {showPasswords.password ? <EyeOff size={18} /> : <Eye size={18} />}
                                                        </button>
                                                    </div>
                                                </div>
                                            </>
                                        ) : (
                                            /* API-токен */
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                                    API-токен <span className="text-red-500 ml-1">*</span>
                                                </label>
                                                <div className="relative">
                                                    <input
                                                        type={showPasswords.token ? 'text' : 'password'}
                                                        value={credentials.token || ''}
                                                        onChange={(e) => handleFieldChange('token', e.target.value)}
                                                        placeholder="Вставьте API-токен"
                                                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm font-mono"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowPasswords(prev => ({ ...prev, token: !prev.token }))}
                                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                                    >
                                                        {showPasswords.token ? <EyeOff size={18} /> : <Eye size={18} />}
                                                    </button>
                                                </div>
                                                <p className="mt-2 text-xs text-gray-500">
                                                    Получите токен в{' '}
                                                    <a
                                                        href="https://online.moysklad.ru/app/#setting/security/tokens"
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-orange-600 hover:underline"
                                                    >
                                                        Настройки → Безопасность → API-токены
                                                    </a>
                                                </p>
                                            </div>
                                        )
                                    ) : (
                                        /* Для других интеграций (1С) — стандартные поля */
                                        authFields.map(field => (
                                            <div key={field.name}>
                                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                                    {field.label}
                                                    {field.required !== false && <span className="text-red-500 ml-1">*</span>}
                                                </label>
                                                <div className="relative">
                                                    <input
                                                        type={
                                                            field.type === 'password' && !showPasswords[field.name]
                                                                ? 'password'
                                                                : field.type === 'password' ? 'text' : field.type
                                                        }
                                                        value={credentials[field.name] || ''}
                                                        onChange={(e) => handleFieldChange(field.name, e.target.value)}
                                                        placeholder={field.placeholder || ''}
                                                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm"
                                                    />
                                                    {field.type === 'password' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowPasswords(prev => ({
                                                                ...prev,
                                                                [field.name]: !prev[field.name]
                                                            }))}
                                                            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                                        >
                                                            {showPasswords[field.name] ? <EyeOff size={18} /> : <Eye size={18} />}
                                                        </button>
                                                    )}
                                                </div>
                                                {field.name === 'url' && (
                                                    <p className="mt-1.5 text-xs text-gray-500">
                                                        Пример: https://server/base/odata/standard.odata/
                                                    </p>
                                                )}
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                            {/* Результат проверки */}
                            {validationResult && (
                                <div className={`flex items-center gap-3 p-4 rounded-xl border-2 ${
                                    validationResult.success
                                        ? 'bg-green-50 border-green-200'
                                        : 'bg-red-50 border-red-200'
                                }`}>
                                    {validationResult.success ? (
                                        <CheckCircle2 size={24} className="text-green-500" />
                                    ) : (
                                        <XCircle size={24} className="text-red-500" />
                                    )}
                                    <div>
                                        <div className={`font-semibold ${validationResult.success ? 'text-green-700' : 'text-red-700'}`}>
                                            {validationResult.success ? 'Подключение успешно!' : 'Ошибка подключения'}
                                        </div>
                                        {!validationResult.success && (
                                            <p className="text-sm text-red-600 mt-0.5">{validationResult.error}</p>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Кнопка проверки */}
                            <button
                                onClick={handleValidate}
                                disabled={validating || (
                                    integration.code === 'moysklad'
                                        ? (authType === 'basic' ? (!credentials.login || !credentials.password) : !credentials.token)
                                        : !authFields.every(f => f.required === false || credentials[f.name])
                                )}
                                className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold transition-all ${
                                    validating
                                        ? 'bg-gray-100 text-gray-400'
                                        : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                                } disabled:opacity-50 disabled:cursor-not-allowed`}
                            >
                                {validating ? (
                                    <>
                                        <Loader2 size={18} className="animate-spin" />
                                        Проверка подключения...
                                    </>
                                ) : (
                                    <>
                                        <Zap size={18} />
                                        Проверить подключение
                                    </>
                                )}
                            </button>

                            {/* Опции синхронизации */}
                            {syncOptionsConfig.length > 0 && (
                                <div>
                                    <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                                        <RefreshCw size={16} />
                                        Синхронизация данных
                                    </h3>
                                    <div className="grid grid-cols-2 gap-3">
                                        {syncOptionsConfig.map(opt => (
                                            <label
                                                key={opt.key}
                                                className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                                                    syncOptions[opt.key]
                                                        ? `${colors.bg} ${colors.border}`
                                                        : 'border-gray-200 hover:border-gray-300'
                                                }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={syncOptions[opt.key] || false}
                                                    onChange={(e) => handleSyncOptionChange(opt.key, e.target.checked)}
                                                    className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                                />
                                                <span className="text-sm font-medium text-gray-700">{opt.label}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Удаление настроек */}
                            {integration.isConfigured && (
                                <div className="pt-4 border-t border-gray-200">
                                    <button
                                        onClick={handleRemove}
                                        className="flex items-center gap-2 px-4 py-2.5 text-red-600 hover:bg-red-50 rounded-xl transition-colors text-sm font-medium"
                                    >
                                        <Trash2 size={16} />
                                        Удалить настройки интеграции
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Вкладка синхронизации */}
                    {activeTab === 'sync' && (
                        <div className="space-y-6">
                            {/* Статистика кэша */}
                            {loadingStats ? (
                                <div className="flex items-center justify-center py-8">
                                    <Loader2 size={32} className="animate-spin text-gray-400" />
                                </div>
                            ) : cacheStats && (
                                <div>
                                    <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                                        <BarChart3 size={16} />
                                        Данные в кэше
                                    </h3>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                        <StatCard
                                            icon={<Package size={24} />}
                                            value={cacheStats.products || 0}
                                            label="Товаров"
                                            color="blue"
                                        />
                                        <StatCard
                                            icon={<Users size={24} />}
                                            value={cacheStats.counterparties || 0}
                                            label="Контрагентов"
                                            color="green"
                                        />
                                        <StatCard
                                            icon={<FileText size={24} />}
                                            value={cacheStats.orders || 0}
                                            label="Заказов"
                                            color="purple"
                                        />
                                        {cacheStats.prices !== undefined && (
                                            <StatCard
                                                icon={<TrendingUp size={24} />}
                                                value={cacheStats.prices || 0}
                                                label="Цен"
                                                color="amber"
                                            />
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Кнопки синхронизации */}
                            <div>
                                <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                                    <RefreshCw size={16} />
                                    Запустить синхронизацию
                                </h3>
                                <div className="grid grid-cols-2 gap-3">
                                    <SyncButton
                                        icon={<Package size={20} />}
                                        label="Товары"
                                        description={integration.code === 'onec' ? 'Номенклатура из 1С' : 'Товары из МойСклад'}
                                        color="blue"
                                        onClick={() => handleSync('products')}
                                        loading={isSyncing?.type === 'products'}
                                        disabled={isSyncing}
                                    />
                                    <SyncButton
                                        icon={<Users size={20} />}
                                        label="Контрагенты"
                                        description="Клиенты и поставщики"
                                        color="green"
                                        onClick={() => handleSync('counterparties')}
                                        loading={isSyncing?.type === 'counterparties'}
                                        disabled={isSyncing}
                                    />
                                    <SyncButton
                                        icon={<FileText size={20} />}
                                        label="Заказы"
                                        description="Заказы покупателей"
                                        color="purple"
                                        onClick={() => handleSync('orders')}
                                        loading={isSyncing?.type === 'orders'}
                                        disabled={isSyncing}
                                    />
                                    {integration.code === 'onec' && (
                                        <SyncButton
                                            icon={<TrendingUp size={20} />}
                                            label="Цены"
                                            description="Типы цен номенклатуры"
                                            color="amber"
                                            onClick={() => handleSync('prices')}
                                            loading={isSyncing?.type === 'prices'}
                                            disabled={isSyncing}
                                        />
                                    )}
                                </div>
                            </div>

                            {/* Прогресс */}
                            {isSyncing && (
                                <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-sm font-medium text-blue-700">
                                            Синхронизация: {
                                                isSyncing.type === 'products' ? 'Товары' :
                                                isSyncing.type === 'counterparties' ? 'Контрагенты' :
                                                isSyncing.type === 'orders' ? 'Заказы' :
                                                isSyncing.type === 'prices' ? 'Цены' : isSyncing.type
                                            }
                                        </span>
                                        <span className="text-sm font-bold text-blue-700">{isSyncing.progress}%</span>
                                    </div>
                                    <div className="w-full h-3 bg-blue-200 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all duration-300"
                                            style={{ width: `${isSyncing.progress}%` }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Вкладка импорта */}
                    {activeTab === 'import' && (
                        <div className="space-y-6">
                            {/* Схема */}
                            <div className="p-4 bg-gradient-to-r from-slate-50 to-gray-100 rounded-xl">
                                <div className="flex items-center justify-center gap-3 flex-wrap">
                                    <div className={`px-4 py-2 ${colors.light} ${colors.text} rounded-lg font-medium text-sm`}>
                                        {integration.code === 'moysklad' ? 'moysklad_*' : 'onec_*'}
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

                            {/* Информация */}
                            <div className="flex items-start gap-3 p-4 bg-blue-50 rounded-xl border border-blue-100">
                                <Info size={20} className="text-blue-600 flex-shrink-0" />
                                <div className="text-sm text-blue-800">
                                    <strong>Как работает импорт:</strong>
                                    <ul className="mt-2 space-y-1 list-disc list-inside text-blue-700">
                                        <li>Данные копируются из кэша в рабочие таблицы CRM</li>
                                        <li>Система автоматически сопоставляет записи по артикулу и ИНН</li>
                                        <li>Существующие записи обновляются, новые создаются</li>
                                        <li>Данные кэша не удаляются</li>
                                    </ul>
                                </div>
                            </div>

                            {/* Кнопки импорта */}
                            <div>
                                <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                                    <Download size={16} />
                                    Импортировать в CRM
                                </h3>
                                <div className="grid grid-cols-2 gap-3">
                                    <ImportButton
                                        icon={<Package size={20} />}
                                        label="Товары → CRM"
                                        description={`${cacheStats?.products || 0} товаров в кэше`}
                                        onClick={() => handleImport('products')}
                                        loading={importing.products}
                                        disabled={!cacheStats?.products}
                                    />
                                    <ImportButton
                                        icon={<Users size={20} />}
                                        label="Контрагенты → CRM"
                                        description={`${cacheStats?.counterparties || 0} контрагентов в кэше`}
                                        onClick={() => handleImport('counterparties')}
                                        loading={importing.counterparties}
                                        disabled={!cacheStats?.counterparties}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Вкладка истории */}
                    {activeTab === 'history' && (
                        <div>
                            <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                                <History size={16} />
                                История синхронизаций
                            </h3>
                            {loadingStats ? (
                                <div className="flex items-center justify-center py-8">
                                    <Loader2 size={32} className="animate-spin text-gray-400" />
                                </div>
                            ) : syncHistory.length === 0 ? (
                                <div className="text-center py-12 text-gray-400">
                                    <Clock size={48} className="mx-auto mb-3 opacity-50" />
                                    <p>Нет данных о синхронизациях</p>
                                </div>
                            ) : (
                                <div className="space-y-3 max-h-96 overflow-y-auto">
                                    {syncHistory.map(log => (
                                        <HistoryItem key={log.id} log={log} formatDate={formatDate} />
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Футер */}
                {activeTab === 'settings' && (
                    <div className="flex justify-between items-center gap-3 p-6 border-t border-gray-200 bg-gray-50">
                        <button
                            onClick={onClose}
                            className="px-6 py-2.5 text-gray-700 hover:bg-gray-200 rounded-xl transition-colors font-medium"
                        >
                            Отмена
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={saving || !validationResult?.success}
                            className={`px-8 py-2.5 bg-gradient-to-r ${colors.gradient} text-white rounded-xl font-semibold shadow-lg transition-all hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-lg`}
                        >
                            {saving ? (
                                <>
                                    <Loader2 size={18} className="inline mr-2 animate-spin" />
                                    Сохранение...
                                </>
                            ) : (
                                <>
                                    <Check size={18} className="inline mr-2" />
                                    Сохранить
                                </>
                            )}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

// Компонент статистики
const StatCard = ({ icon, value, label, color }) => {
    const colors = {
        blue: 'bg-blue-50 text-blue-600',
        green: 'bg-green-50 text-green-600',
        purple: 'bg-purple-50 text-purple-600',
        amber: 'bg-amber-50 text-amber-600'
    };

    return (
        <div className={`p-4 rounded-xl ${colors[color]}`}>
            <div className="opacity-80 mb-2">{icon}</div>
            <div className="text-3xl font-bold">{value.toLocaleString()}</div>
            <div className="text-sm opacity-70">{label}</div>
        </div>
    );
};

// Кнопка синхронизации
const SyncButton = ({ icon, label, description, color, onClick, loading, disabled }) => {
    const colors = {
        blue: 'from-blue-500 to-indigo-600 shadow-blue-500/30',
        green: 'from-green-500 to-emerald-600 shadow-green-500/30',
        purple: 'from-purple-500 to-pink-600 shadow-purple-500/30',
        amber: 'from-amber-500 to-orange-600 shadow-amber-500/30'
    };

    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className={`p-4 rounded-xl text-white text-left transition-all bg-gradient-to-br ${colors[color]} shadow-lg hover:shadow-xl hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100`}
        >
            <div className="flex items-center gap-3 mb-2">
                {loading ? <Loader2 size={20} className="animate-spin" /> : icon}
                <span className="font-semibold">{label}</span>
            </div>
            <p className="text-sm text-white/80">{description}</p>
        </button>
    );
};

// Кнопка импорта
const ImportButton = ({ icon, label, description, onClick, loading, disabled }) => (
    <button
        onClick={onClick}
        disabled={disabled || loading}
        className="p-4 rounded-xl border-2 border-gray-200 hover:border-gray-300 hover:shadow-md text-left transition-all disabled:opacity-50 disabled:cursor-not-allowed"
    >
        <div className="flex items-center gap-3 mb-2">
            {loading ? <Loader2 size={20} className="animate-spin text-gray-400" /> : <span className="text-gray-600">{icon}</span>}
            <span className="font-semibold text-gray-800">{label}</span>
        </div>
        <p className="text-sm text-gray-500">{description}</p>
    </button>
);

// Элемент истории
const HistoryItem = ({ log, formatDate }) => {
    const getStatusColors = (status) => {
        switch (status) {
            case 'completed': return 'bg-green-50 border-green-200 text-green-700';
            case 'failed': return 'bg-red-50 border-red-200 text-red-700';
            default: return 'bg-yellow-50 border-yellow-200 text-yellow-700';
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'completed': return <CheckCircle2 size={16} className="text-green-500" />;
            case 'failed': return <XCircle size={16} className="text-red-500" />;
            default: return <Loader2 size={16} className="text-yellow-500 animate-spin" />;
        }
    };

    const getTypeLabel = (type) => {
        switch (type) {
            case 'products': return 'Товары';
            case 'counterparties': return 'Контрагенты';
            case 'orders': return 'Заказы';
            case 'prices': return 'Цены';
            default: return type;
        }
    };

    return (
        <div className={`p-4 rounded-xl border-2 ${getStatusColors(log.status)}`}>
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                    {getStatusIcon(log.status)}
                    <span className="font-semibold">{getTypeLabel(log.sync_type)}</span>
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                    log.status === 'completed' ? 'bg-green-100 text-green-700' :
                    log.status === 'failed' ? 'bg-red-100 text-red-700' :
                    'bg-yellow-100 text-yellow-700'
                }`}>
                    {log.status === 'completed' ? 'Завершено' :
                     log.status === 'failed' ? 'Ошибка' : 'В процессе'}
                </span>
            </div>
            <div className="flex items-center gap-4 text-sm opacity-80">
                <span className="flex items-center gap-1">
                    <Clock size={14} />
                    {formatDate(log.started_at)}
                </span>
                {log.items_synced !== undefined && (
                    <span>
                        Синхронизировано: {log.items_synced} / {log.items_total}
                    </span>
                )}
            </div>
            {log.error_message && (
                <div className="mt-2 p-2 bg-red-100 rounded-lg text-sm text-red-600">
                    {log.error_message}
                </div>
            )}
        </div>
    );
};

export default IntegrationModal;
