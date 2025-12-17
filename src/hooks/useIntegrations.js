import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabase';
import { loadAllIntegrations, getAdapter } from '../services/integrations';

// Логгер для useIntegrations
const log = (type, message, data = null) => {
    const timestamp = new Date().toLocaleTimeString('ru-RU');
    const prefix = `[useIntegrations ${timestamp}]`;
    const styles = {
        info: 'color: #3B82F6',
        success: 'color: #10B981',
        error: 'color: #EF4444',
        warn: 'color: #F59E0B'
    };
    console[type === 'error' ? 'error' : type === 'warn' ? 'warn' : 'log'](
        `%c${prefix} ${message}`,
        styles[type] || styles.info,
        data || ''
    );
};

/**
 * Хук для работы с интеграциями
 */
export const useIntegrations = () => {
    const [integrations, setIntegrations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [syncing, setSyncing] = useState({});

    // Загрузка интеграций
    const fetchIntegrations = useCallback(async () => {
        try {
            setLoading(true);
            const data = await loadAllIntegrations(supabase);
            setIntegrations(data);
            setError(null);
        } catch (err) {
            console.error('Error loading integrations:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    // Загрузка при монтировании
    useEffect(() => {
        fetchIntegrations();
    }, [fetchIntegrations]);

    /**
     * Сохранить настройки интеграции
     */
    const saveSettings = async (providerCode, credentials, syncOptions = {}) => {
        try {
            const adapter = getAdapter(supabase, providerCode);
            await adapter.saveSettings(credentials, syncOptions);
            await fetchIntegrations();
            return { success: true };
        } catch (err) {
            console.error('Error saving settings:', err);
            return { success: false, error: err.message };
        }
    };

    /**
     * Проверить подключение
     */
    const validateConnection = async (providerCode, credentials) => {
        log('info', `=== validateConnection вызван для ${providerCode} ===`);
        log('info', 'Переданные credentials:', {
            provider: providerCode,
            authType: credentials?.authType,
            hasLogin: !!credentials?.login,
            hasPassword: !!credentials?.password,
            hasToken: !!credentials?.token,
            hasUrl: !!credentials?.url
        });

        try {
            log('info', `Получаем adapter для ${providerCode}...`);
            const adapter = getAdapter(supabase, providerCode);
            log('success', 'Adapter получен:', adapter?.constructor?.name || typeof adapter);

            if (providerCode === 'moysklad') {
                log('info', 'Обработка МойСклад...');
                log('info', 'Передаём credentials как объект:', {
                    authType: credentials.authType,
                    hasLogin: !!credentials.login,
                    hasPassword: !!credentials.password,
                    hasToken: !!credentials.token
                });
                // МойСклад: передаём весь объект credentials
                const result = await adapter.validateConnection(credentials);
                log(result.success ? 'success' : 'error', 'Результат валидации:', result);
                return result;
            } else if (providerCode === 'onec') {
                log('info', 'Обработка 1С...');
                // 1С: Basic Auth или Bearer JWT token
                if (credentials.authType === 'token' && credentials.token) {
                    log('info', 'Используем JWT Token');
                    const result = await adapter.validateConnection(
                        credentials.url,
                        null,
                        null,
                        credentials.token,
                        credentials.ws_url
                    );
                    log(result.success ? 'success' : 'error', 'Результат валидации:', result);
                    return result;
                }
                log('info', 'Используем Basic Auth');
                const result = await adapter.validateConnection(
                    credentials.url,
                    credentials.login,
                    credentials.password,
                    null,
                    credentials.ws_url
                );
                log(result.success ? 'success' : 'error', 'Результат валидации:', result);
                return result;
            }

            log('error', `Неизвестный провайдер: ${providerCode}`);
            return { success: false, error: 'Unknown provider' };
        } catch (err) {
            log('error', 'Исключение в validateConnection:', {
                message: err.message,
                stack: err.stack
            });
            return { success: false, error: err.message };
        }
    };

    /**
     * Переключить активность интеграции
     */
    const toggleActive = async (providerCode, isActive) => {
        try {
            const adapter = getAdapter(supabase, providerCode);
            await adapter.loadSettings();
            await adapter.setActive(isActive);
            await fetchIntegrations();
            return { success: true };
        } catch (err) {
            console.error('Error toggling integration:', err);
            return { success: false, error: err.message };
        }
    };

    /**
     * Запустить синхронизацию
     */
    const startSync = async (providerCode, syncType, onProgress) => {
        setSyncing(prev => ({ ...prev, [providerCode]: { type: syncType, progress: 0 } }));

        try {
            const adapter = getAdapter(supabase, providerCode);
            await adapter.loadAuth();

            let result;
            const progressCallback = (current, total) => {
                const progress = total > 0 ? Math.round((current / total) * 100) : 0;
                setSyncing(prev => ({
                    ...prev,
                    [providerCode]: { type: syncType, progress, current, total }
                }));
                if (onProgress) onProgress(current, total);
            };

            switch (syncType) {
                case 'products':
                    result = await adapter.syncProducts(progressCallback);
                    break;
                case 'counterparties':
                    result = await adapter.syncCounterparties(progressCallback);
                    break;
                case 'orders':
                    result = await adapter.syncOrders(progressCallback);
                    break;
                case 'prices':
                    if (providerCode === 'onec') {
                        result = await adapter.syncPrices(progressCallback);
                    }
                    break;
                default:
                    throw new Error(`Unknown sync type: ${syncType}`);
            }

            await fetchIntegrations();
            return { success: true, result };
        } catch (err) {
            console.error('Sync error:', err);
            return { success: false, error: err.message };
        } finally {
            setSyncing(prev => {
                const next = { ...prev };
                delete next[providerCode];
                return next;
            });
        }
    };

    /**
     * Импорт в CRM
     */
    const importToCRM = async (providerCode, entityType) => {
        try {
            const adapter = getAdapter(supabase, providerCode);
            await adapter.loadAuth();
            const result = await adapter.importToCRM(entityType);
            return { success: true, result };
        } catch (err) {
            console.error('Import error:', err);
            return { success: false, error: err.message };
        }
    };

    /**
     * Получить историю синхронизаций
     */
    const getSyncHistory = async (providerCode, limit = 20) => {
        try {
            const adapter = getAdapter(supabase, providerCode);
            return await adapter.getSyncHistory(limit);
        } catch (err) {
            console.error('Error getting sync history:', err);
            return [];
        }
    };

    /**
     * Получить статистику кэша
     */
    const getCacheStats = async (providerCode) => {
        try {
            const adapter = getAdapter(supabase, providerCode);
            return await adapter.getCacheStats();
        } catch (err) {
            console.error('Error getting cache stats:', err);
            return {};
        }
    };

    /**
     * Удалить настройки интеграции
     */
    const removeSettings = async (providerCode) => {
        try {
            const { error } = await supabase
                .from('com_integration_settings')
                .delete()
                .eq('provider', providerCode);

            if (error) throw error;
            await fetchIntegrations();
            return { success: true };
        } catch (err) {
            console.error('Error removing settings:', err);
            return { success: false, error: err.message };
        }
    };

    return {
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
    };
};

export default useIntegrations;
