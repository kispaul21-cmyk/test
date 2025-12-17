import React, { useState, useEffect } from 'react';
import { X, Key, Check, AlertCircle, Loader, RefreshCw, Package, Users, ShoppingCart, ExternalLink } from 'lucide-react';
import {
    validateCredentials,
    saveSettings,
    getSettings,
    syncProducts,
    syncCounterparties,
    importProductsToCRM,
    getSyncStats
} from '../../services/MoySkladService';
import { supabase } from '../../supabase';

/**
 * Модальное окно настройки интеграции МойСклад
 */
export const MoySkladModal = ({ isOpen, onClose, onSave }) => {
    // Учётные данные
    const [login, setLogin] = useState('');
    const [password, setPassword] = useState('');

    // Переключатели синхронизации
    const [syncProductsEnabled, setSyncProductsEnabled] = useState(true);
    const [syncCounterpartiesEnabled, setSyncCounterpartiesEnabled] = useState(true);
    const [syncOrdersEnabled, setSyncOrdersEnabled] = useState(false);

    // Состояния
    const [isValidating, setIsValidating] = useState(false);
    const [isValid, setIsValid] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isSyncing, setIsSyncing] = useState(false);
    const [syncProgress, setSyncProgress] = useState(null);
    const [error, setError] = useState(null);
    const [successMessage, setSuccessMessage] = useState(null);
    const [lastSyncAt, setLastSyncAt] = useState(null);
    const [syncStats, setSyncStats] = useState({ products: 0, counterparties: 0, orders: 0 });

    // Загрузка существующих настроек
    useEffect(() => {
        if (isOpen) {
            loadSettings();
            loadSyncStats();
        }
    }, [isOpen]);

    const loadSettings = async () => {
        try {
            const settings = await getSettings(supabase);
            if (settings) {
                setLogin(settings.login || '');
                setPassword(settings.password || '');
                setSyncProductsEnabled(settings.sync_products ?? true);
                setSyncCounterpartiesEnabled(settings.sync_counterparties ?? true);
                setSyncOrdersEnabled(settings.sync_orders ?? false);
                setLastSyncAt(settings.last_sync_at);
                if (settings.login && settings.password) {
                    setIsValid(true);
                }
            }
        } catch (err) {
            console.error('Load settings error:', err);
        }
    };

    const loadSyncStats = async () => {
        try {
            const stats = await getSyncStats(supabase);
            setSyncStats(stats);
        } catch (err) {
            console.error('Load stats error:', err);
        }
    };

    // Проверка подключения
    const handleValidate = async () => {
        if (!login.trim() || !password.trim()) {
            setError('Введите логин и пароль');
            return;
        }

        setIsValidating(true);
        setError(null);
        setIsValid(null);

        const result = await validateCredentials(login.trim(), password.trim());

        setIsValidating(false);
        setIsValid(result.success);

        if (!result.success) {
            setError(result.error);
        } else {
            setSuccessMessage('Подключение установлено!');
            setTimeout(() => setSuccessMessage(null), 3000);
        }
    };

    // Сохранение настроек
    const handleSave = async () => {
        if (!isValid) {
            setError('Сначала проверьте подключение');
            return;
        }

        setIsSaving(true);
        setError(null);

        try {
            await saveSettings(supabase, {
                login: login.trim(),
                password: password.trim(),
                sync_products: syncProductsEnabled,
                sync_counterparties: syncCounterpartiesEnabled,
                sync_orders: syncOrdersEnabled,
                is_active: true
            });

            setSuccessMessage('Настройки сохранены!');
            onSave?.();

            setTimeout(() => {
                setSuccessMessage(null);
            }, 2000);

        } catch (err) {
            setError(err.message || 'Ошибка сохранения');
        } finally {
            setIsSaving(false);
        }
    };

    // Запуск синхронизации
    const handleSync = async () => {
        if (!isValid) {
            setError('Сначала настройте подключение');
            return;
        }

        setIsSyncing(true);
        setError(null);
        setSyncProgress({ status: 'running', step: 'starting' });

        try {
            // Синхронизация товаров
            if (syncProductsEnabled) {
                setSyncProgress({ status: 'running', step: 'products', total: 0, synced: 0 });
                await syncProducts(supabase, login, password, (progress) => {
                    setSyncProgress({ ...progress, step: 'products' });
                });
            }

            // Синхронизация контрагентов
            if (syncCounterpartiesEnabled) {
                setSyncProgress({ status: 'running', step: 'counterparties', total: 0, synced: 0 });
                await syncCounterparties(supabase, login, password, (progress) => {
                    setSyncProgress({ ...progress, step: 'counterparties' });
                });
            }

            // Импорт товаров в CRM каталог
            if (syncProductsEnabled) {
                setSyncProgress({ status: 'running', step: 'import' });
                await importProductsToCRM(supabase);
            }

            setSyncProgress({ status: 'completed' });
            setSuccessMessage('Синхронизация завершена!');
            await loadSyncStats();
            setLastSyncAt(new Date().toISOString());

            setTimeout(() => setSuccessMessage(null), 3000);

        } catch (err) {
            setError(err.message || 'Ошибка синхронизации');
            setSyncProgress({ status: 'failed' });
        } finally {
            setIsSyncing(false);
        }
    };

    // Форматирование даты
    const formatDate = (dateString) => {
        if (!dateString) return 'Никогда';
        return new Date(dateString).toLocaleString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Компонент переключателя
    const Toggle = ({ enabled, onChange, disabled }) => (
        <button
            type="button"
            onClick={() => !disabled && onChange(!enabled)}
            disabled={disabled}
            className={`relative w-12 h-6 rounded-full transition-colors ${
                enabled ? 'bg-blue-600' : 'bg-gray-300'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        >
            <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                enabled ? 'translate-x-6' : 'translate-x-0'
            }`} />
        </button>
    );

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl my-8 overflow-hidden">

                {/* Заголовок */}
                <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-gradient-to-r from-orange-50 to-amber-50">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                            <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center">
                                <Package className="text-white" size={20} />
                            </div>
                            Интеграция МойСклад
                        </h2>
                        <p className="text-xs text-gray-600 mt-1">
                            Синхронизация товаров и контрагентов
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-white hover:shadow-md rounded-full text-gray-400 hover:text-red-500 transition"
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Инструкция */}
                <div className="p-4 bg-orange-50 border-b border-orange-100">
                    <h3 className="text-sm font-bold text-orange-900 mb-2 flex items-center gap-2">
                        <AlertCircle size={16} />
                        Как подключиться:
                    </h3>
                    <ol className="text-xs text-orange-800 space-y-1 ml-6 list-decimal">
                        <li>Войдите в <a href="https://online.moysklad.ru" target="_blank" rel="noopener noreferrer" className="underline hover:text-orange-600 inline-flex items-center gap-1">МойСклад <ExternalLink size={10} /></a></li>
                        <li>Используйте логин и пароль от вашего аккаунта</li>
                        <li>Или создайте отдельного пользователя с доступом к API</li>
                    </ol>
                </div>

                {/* Форма */}
                <div className="p-6 space-y-6">

                    {/* Учётные данные */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
                                Логин
                            </label>
                            <input
                                type="text"
                                value={login}
                                onChange={(e) => {
                                    setLogin(e.target.value);
                                    setIsValid(null);
                                }}
                                placeholder="admin@company.ru"
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 transition"
                                disabled={isSyncing}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
                                Пароль
                            </label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    setIsValid(null);
                                }}
                                placeholder="••••••••"
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 transition"
                                disabled={isSyncing}
                            />
                        </div>
                    </div>

                    {/* Кнопка проверки */}
                    <button
                        onClick={handleValidate}
                        disabled={!login.trim() || !password.trim() || isValidating || isSyncing}
                        className={`w-full py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                            isValidating
                                ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                                : isValid === true
                                ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                : 'bg-orange-100 text-orange-700 hover:bg-orange-200 active:scale-[0.98]'
                        }`}
                    >
                        {isValidating ? (
                            <>
                                <Loader size={18} className="animate-spin" />
                                Проверка подключения...
                            </>
                        ) : isValid === true ? (
                            <>
                                <Check size={18} />
                                Подключено
                            </>
                        ) : (
                            'Проверить подключение'
                        )}
                    </button>

                    {/* Переключатели синхронизации */}
                    {isValid && (
                        <div className="space-y-4 pt-4 border-t border-gray-100">
                            <h3 className="text-sm font-bold text-gray-700">Что синхронизировать:</h3>

                            {/* Товары */}
                            <div className="flex items-center justify-between p-4 bg-blue-50 rounded-xl">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                                        <Package size={20} className="text-white" />
                                    </div>
                                    <div>
                                        <div className="font-semibold text-slate-800">Товары и услуги</div>
                                        <div className="text-xs text-gray-500">
                                            Импорт каталога из МойСклад в CRM
                                            {syncStats.products > 0 && (
                                                <span className="ml-2 text-blue-600">({syncStats.products} в кэше)</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <Toggle
                                    enabled={syncProductsEnabled}
                                    onChange={setSyncProductsEnabled}
                                    disabled={isSyncing}
                                />
                            </div>

                            {/* Контрагенты */}
                            <div className="flex items-center justify-between p-4 bg-green-50 rounded-xl">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                                        <Users size={20} className="text-white" />
                                    </div>
                                    <div>
                                        <div className="font-semibold text-slate-800">Контрагенты</div>
                                        <div className="text-xs text-gray-500">
                                            Синхронизация с компаниями CRM
                                            {syncStats.counterparties > 0 && (
                                                <span className="ml-2 text-green-600">({syncStats.counterparties} в кэше)</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <Toggle
                                    enabled={syncCounterpartiesEnabled}
                                    onChange={setSyncCounterpartiesEnabled}
                                    disabled={isSyncing}
                                />
                            </div>

                            {/* Заказы */}
                            <div className="flex items-center justify-between p-4 bg-purple-50 rounded-xl opacity-60">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-purple-400 rounded-lg flex items-center justify-center">
                                        <ShoppingCart size={20} className="text-white" />
                                    </div>
                                    <div>
                                        <div className="font-semibold text-slate-800">Заказы покупателей</div>
                                        <div className="text-xs text-gray-500">Создание сделок из заказов (скоро)</div>
                                    </div>
                                </div>
                                <Toggle
                                    enabled={syncOrdersEnabled}
                                    onChange={setSyncOrdersEnabled}
                                    disabled={true}
                                />
                            </div>
                        </div>
                    )}

                    {/* Прогресс синхронизации */}
                    {isSyncing && syncProgress && (
                        <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
                            <div className="flex items-center gap-3 mb-2">
                                <Loader size={20} className="animate-spin text-blue-600" />
                                <span className="font-semibold text-blue-900">
                                    {syncProgress.step === 'products' && 'Синхронизация товаров...'}
                                    {syncProgress.step === 'counterparties' && 'Синхронизация контрагентов...'}
                                    {syncProgress.step === 'import' && 'Импорт в каталог CRM...'}
                                    {syncProgress.step === 'starting' && 'Запуск синхронизации...'}
                                </span>
                            </div>
                            {syncProgress.total > 0 && (
                                <>
                                    <div className="w-full bg-blue-200 rounded-full h-2">
                                        <div
                                            className="bg-blue-600 h-2 rounded-full transition-all"
                                            style={{ width: `${(syncProgress.synced / syncProgress.total) * 100}%` }}
                                        />
                                    </div>
                                    <div className="text-xs text-blue-700 mt-1">
                                        {syncProgress.synced} из {syncProgress.total}
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    {/* Ошибки */}
                    {error && (
                        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
                            <AlertCircle size={20} className="text-red-600 flex-shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-semibold text-red-900">Ошибка</p>
                                <p className="text-xs text-red-700 mt-1">{error}</p>
                            </div>
                        </div>
                    )}

                    {/* Успех */}
                    {successMessage && (
                        <div className="p-4 bg-green-50 border border-green-200 rounded-xl flex items-start gap-3">
                            <Check size={20} className="text-green-600 flex-shrink-0 mt-0.5" />
                            <p className="text-sm font-semibold text-green-900">{successMessage}</p>
                        </div>
                    )}

                    {/* Статистика */}
                    {isValid && lastSyncAt && (
                        <div className="text-xs text-gray-500 text-center">
                            Последняя синхронизация: {formatDate(lastSyncAt)}
                        </div>
                    )}
                </div>

                {/* Футер */}
                <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-between items-center">
                    <button
                        onClick={handleSync}
                        disabled={!isValid || isSyncing || isSaving}
                        className={`px-6 py-3 font-bold rounded-xl transition-all flex items-center gap-2 ${
                            !isValid || isSyncing
                                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                : 'bg-orange-500 text-white hover:bg-orange-600 shadow-lg shadow-orange-200 active:scale-95'
                        }`}
                    >
                        <RefreshCw size={18} className={isSyncing ? 'animate-spin' : ''} />
                        {isSyncing ? 'Синхронизация...' : 'Синхронизировать'}
                    </button>

                    <div className="flex gap-3">
                        <button
                            onClick={onClose}
                            disabled={isSaving || isSyncing}
                            className="px-6 py-3 text-gray-500 font-bold hover:bg-gray-200 rounded-xl transition"
                        >
                            Закрыть
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={!isValid || isSaving || isSyncing}
                            className={`px-8 py-3 font-bold rounded-xl transition-all flex items-center gap-2 ${
                                !isValid || isSaving
                                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                    : 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-200 active:scale-95'
                            }`}
                        >
                            {isSaving ? (
                                <>
                                    <Loader size={18} className="animate-spin" />
                                    Сохранение...
                                </>
                            ) : (
                                <>
                                    <Check size={18} />
                                    Сохранить
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MoySkladModal;
