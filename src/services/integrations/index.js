/**
 * Фабрика интеграционных адаптеров
 *
 * Использование:
 *   import { getAdapter, MoySkladAdapter, OneCAdapter } from '@/services/integrations';
 *
 *   // Получить адаптер по коду провайдера
 *   const adapter = getAdapter(supabase, 'moysklad');
 *
 *   // Или напрямую
 *   const msAdapter = new MoySkladAdapter(supabase);
 */

import { IntegrationService } from './IntegrationService';
import { MoySkladAdapter } from './MoySkladAdapter';
import { OneCAdapter } from './OneCAdapter';

// Реестр адаптеров
const adapters = {
    moysklad: MoySkladAdapter,
    onec: OneCAdapter
};

/**
 * Получить адаптер по коду провайдера
 * @param {Object} supabase - Supabase клиент
 * @param {string} providerCode - Код провайдера ('moysklad', 'onec')
 * @returns {IntegrationService} - Инстанс адаптера
 */
export function getAdapter(supabase, providerCode) {
    const AdapterClass = adapters[providerCode];
    if (!AdapterClass) {
        throw new Error(`Unknown integration provider: ${providerCode}`);
    }
    return new AdapterClass(supabase);
}

/**
 * Получить список доступных провайдеров
 * @returns {string[]}
 */
export function getAvailableProviders() {
    return Object.keys(adapters);
}

/**
 * Проверить, поддерживается ли провайдер
 * @param {string} providerCode
 * @returns {boolean}
 */
export function isProviderSupported(providerCode) {
    return providerCode in adapters;
}

/**
 * Загрузить все настроенные интеграции
 * @param {Object} supabase
 * @returns {Promise<Array>}
 */
export async function loadAllIntegrations(supabase) {
    const { data: providers, error: providersError } = await supabase
        .from('com_integration_providers')
        .select('*')
        .eq('is_available', true)
        .order('sort_order');

    if (providersError) throw providersError;

    const { data: settings, error: settingsError } = await supabase
        .from('com_integration_settings')
        .select('*');

    if (settingsError) throw settingsError;

    // Объединяем провайдеры с их настройками
    return providers.map(provider => {
        const providerSettings = settings?.find(s => s.provider === provider.code);
        return {
            ...provider,
            settings: providerSettings || null,
            isConfigured: !!providerSettings?.credentials,
            isActive: providerSettings?.is_active || false,
            lastSync: providerSettings?.last_sync_at || null,
            lastError: providerSettings?.last_error || null
        };
    });
}

/**
 * Получить статус всех интеграций
 * @param {Object} supabase
 * @returns {Promise<Object>}
 */
export async function getIntegrationsStatus(supabase) {
    const integrations = await loadAllIntegrations(supabase);

    const status = {
        total: integrations.length,
        configured: 0,
        active: 0,
        withErrors: 0,
        providers: {}
    };

    for (const integration of integrations) {
        if (integration.isConfigured) status.configured++;
        if (integration.isActive) status.active++;
        if (integration.lastError) status.withErrors++;

        status.providers[integration.code] = {
            name: integration.name,
            isConfigured: integration.isConfigured,
            isActive: integration.isActive,
            lastSync: integration.lastSync,
            lastError: integration.lastError
        };
    }

    return status;
}

/**
 * Выполнить синхронизацию для всех активных интеграций
 * @param {Object} supabase
 * @param {string} syncType - 'products' | 'counterparties' | 'all'
 * @param {Function} onProgress - callback(provider, current, total, status)
 * @returns {Promise<Object>}
 */
export async function syncAllActive(supabase, syncType = 'all', onProgress) {
    const integrations = await loadAllIntegrations(supabase);
    const activeIntegrations = integrations.filter(i => i.isActive);
    const results = {};

    for (const integration of activeIntegrations) {
        const adapter = getAdapter(supabase, integration.code);
        await adapter.loadAuth();

        try {
            if (syncType === 'products' || syncType === 'all') {
                if (onProgress) onProgress(integration.code, 0, 0, 'syncing_products');
                results[`${integration.code}_products`] = await adapter.syncProducts(
                    (current, total) => {
                        if (onProgress) onProgress(integration.code, current, total, 'syncing_products');
                    }
                );
            }

            if (syncType === 'counterparties' || syncType === 'all') {
                if (onProgress) onProgress(integration.code, 0, 0, 'syncing_counterparties');
                results[`${integration.code}_counterparties`] = await adapter.syncCounterparties(
                    (current, total) => {
                        if (onProgress) onProgress(integration.code, current, total, 'syncing_counterparties');
                    }
                );
            }

            if (onProgress) onProgress(integration.code, 0, 0, 'completed');
        } catch (error) {
            results[`${integration.code}_error`] = error.message;
            if (onProgress) onProgress(integration.code, 0, 0, 'error');
        }
    }

    return results;
}

// Экспорт классов
export { IntegrationService } from './IntegrationService';
export { MoySkladAdapter } from './MoySkladAdapter';
export { OneCAdapter } from './OneCAdapter';

// Экспорт по умолчанию
export default {
    getAdapter,
    getAvailableProviders,
    isProviderSupported,
    loadAllIntegrations,
    getIntegrationsStatus,
    syncAllActive,
    IntegrationService,
    MoySkladAdapter,
    OneCAdapter
};
