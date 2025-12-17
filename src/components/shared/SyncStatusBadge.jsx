import React, { useState, useEffect, useCallback, useRef } from 'react';
import { RefreshCw, Check, AlertCircle, Clock } from 'lucide-react';
import { supabase } from '../../supabase';

/**
 * Компонент статуса синхронизации с МойСклад
 *
 * @param {string} entityType - Тип сущности: 'products' | 'counterparties' | 'orders'
 * @param {function} onSync - Callback при нажатии на кнопку синхронизации
 * @param {boolean} compact - Компактный режим (только иконка)
 */
const SyncStatusBadge = ({ entityType, onSync, compact = false }) => {
    const [settings, setSettings] = useState(null);
    const [lastSync, setLastSync] = useState(null);
    const [isSyncing, setIsSyncing] = useState(false);
    const [nextSyncIn, setNextSyncIn] = useState(null);
    const [error, setError] = useState(null);
    const [isLoaded, setIsLoaded] = useState(false);
    const pollIntervalRef = useRef(null);

    // Загрузка настроек интеграции
    const loadSettings = useCallback(async () => {
        try {
            // Проверяем существование таблицы настроек
            const { data: settingsData, error: settingsError } = await supabase
                .from('com_integration_settings')
                .select('*')
                .eq('provider', 'moysklad')
                .maybeSingle();

            if (settingsError) {
                // Таблица может не существовать - это нормально
                console.log('Sync settings not available:', settingsError.message);
                setIsLoaded(true);
                return;
            }

            setSettings(settingsData);

            if (settingsData?.last_error) {
                setError(settingsData.last_error);
            } else {
                setError(null);
            }

            // Загружаем последнюю синхронизацию по типу
            if (entityType && settingsData) {
                const { data: syncData } = await supabase
                    .from('com_integration_sync_log')
                    .select('*')
                    .eq('provider', 'moysklad')
                    .eq('sync_type', entityType)
                    .order('completed_at', { ascending: false })
                    .limit(1)
                    .maybeSingle();

                setLastSync(syncData);

                // Проверяем, есть ли активная синхронизация
                const { data: activeSync } = await supabase
                    .from('com_integration_sync_log')
                    .select('id')
                    .eq('provider', 'moysklad')
                    .eq('sync_type', entityType)
                    .eq('status', 'started')
                    .maybeSingle();

                setIsSyncing(!!activeSync);
            }
        } catch (err) {
            // Игнорируем ошибки - компонент просто не покажется
            console.log('Sync status unavailable:', err.message);
        } finally {
            setIsLoaded(true);
        }
    }, [entityType]);

    useEffect(() => {
        loadSettings();

        // Используем polling вместо realtime (более надёжно)
        pollIntervalRef.current = setInterval(loadSettings, 30000); // каждые 30 сек

        return () => {
            if (pollIntervalRef.current) {
                clearInterval(pollIntervalRef.current);
            }
        };
    }, [loadSettings]);

    // Таймер до следующей синхронизации
    useEffect(() => {
        if (!settings?.sync_options?.autoSync || !settings?.sync_options?.syncInterval || !lastSync?.completed_at) {
            setNextSyncIn(null);
            return;
        }

        const calculateNextSync = () => {
            const lastSyncTime = new Date(lastSync.completed_at).getTime();
            const intervalMs = settings.sync_options.syncInterval * 60 * 1000; // минуты в мс
            const nextSyncTime = lastSyncTime + intervalMs;
            const now = Date.now();
            const diff = nextSyncTime - now;

            if (diff <= 0) {
                setNextSyncIn(null);
                return;
            }

            // Форматируем время
            const minutes = Math.floor(diff / 60000);
            const seconds = Math.floor((diff % 60000) / 1000);

            if (minutes > 0) {
                setNextSyncIn(`${minutes}м ${seconds}с`);
            } else {
                setNextSyncIn(`${seconds}с`);
            }
        };

        calculateNextSync();
        const interval = setInterval(calculateNextSync, 1000);

        return () => clearInterval(interval);
    }, [settings, lastSync]);

    // Не показываем пока не загрузилось или если интеграция не настроена
    if (!isLoaded || !settings?.is_active) {
        return null;
    }

    const handleSync = async () => {
        if (isSyncing || !onSync) return;
        setIsSyncing(true);
        try {
            await onSync();
        } finally {
            setIsSyncing(false);
            loadSettings();
        }
    };

    // Форматирование даты последней синхронизации
    const formatLastSync = (date) => {
        if (!date) return 'никогда';
        const d = new Date(date);
        const now = new Date();
        const diffMs = now - d;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'только что';
        if (diffMins < 60) return `${diffMins} мин назад`;
        if (diffHours < 24) return `${diffHours} ч назад`;
        if (diffDays < 7) return `${diffDays} дн назад`;

        return d.toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Определяем статус на основе последней синхронизации
    // Приоритет: статус последней синхронизации > общая ошибка в настройках
    const isSuccess = lastSync?.status === 'completed';
    const isFailed = lastSync?.status === 'failed' || (!lastSync && !!error);

    // Компактный режим - только иконка со статусом
    if (compact) {
        return (
            <div className="flex items-center gap-2">
                {/* Индикатор статуса */}
                <div
                    className={`w-2.5 h-2.5 rounded-full ${
                        isSyncing ? 'bg-blue-500 animate-pulse' :
                        isFailed ? 'bg-red-500' :
                        isSuccess ? 'bg-green-500' :
                        'bg-gray-400'
                    }`}
                    title={
                        isSyncing ? 'Синхронизация...' :
                        isFailed ? `Ошибка: ${error}` :
                        isSuccess ? `Синхр: ${formatLastSync(lastSync?.completed_at)}` :
                        'Не синхронизировано'
                    }
                />
                {isSyncing && (
                    <RefreshCw size={14} className="text-blue-500 animate-spin" />
                )}
            </div>
        );
    }

    return (
        <div className="flex items-center gap-3 px-4 py-2 bg-slate-50 rounded-xl border border-slate-200">
            {/* Индикатор статуса */}
            <div className="flex items-center gap-2">
                <div
                    className={`w-2.5 h-2.5 rounded-full ${
                        isSyncing ? 'bg-blue-500 animate-pulse' :
                        isFailed ? 'bg-red-500' :
                        isSuccess ? 'bg-green-500' :
                        'bg-gray-400'
                    }`}
                />
                <span className="text-xs font-medium text-slate-600">
                    МойСклад
                </span>
            </div>

            {/* Статус синхронизации */}
            <div className="flex items-center gap-2 text-xs text-slate-500">
                {isSyncing ? (
                    <>
                        <RefreshCw size={14} className="text-blue-500 animate-spin" />
                        <span className="text-blue-600 font-medium">Синхронизация...</span>
                    </>
                ) : isFailed ? (
                    <>
                        <AlertCircle size={14} className="text-red-500" />
                        <span className="text-red-600" title={error}>Ошибка</span>
                    </>
                ) : isSuccess ? (
                    <>
                        <Check size={14} className="text-green-500" />
                        <span>{formatLastSync(lastSync?.completed_at)}</span>
                    </>
                ) : (
                    <span className="text-gray-400">Не синхронизировано</span>
                )}
            </div>

            {/* Таймер до следующей синхронизации */}
            {nextSyncIn && !isSyncing && (
                <div className="flex items-center gap-1 text-xs text-slate-400 border-l border-slate-200 pl-3">
                    <Clock size={12} />
                    <span>через {nextSyncIn}</span>
                </div>
            )}

            {/* Кнопка синхронизации */}
            {onSync && (
                <button
                    onClick={handleSync}
                    disabled={isSyncing}
                    className={`p-1.5 rounded-lg transition-all ${
                        isSyncing
                            ? 'text-blue-400 cursor-not-allowed'
                            : 'text-slate-400 hover:text-blue-600 hover:bg-blue-50'
                    }`}
                    title="Синхронизировать"
                >
                    <RefreshCw size={16} className={isSyncing ? 'animate-spin' : ''} />
                </button>
            )}
        </div>
    );
};

export default SyncStatusBadge;
