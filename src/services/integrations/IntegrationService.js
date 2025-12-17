/**
 * Базовый класс для интеграций
 * Общая логика для всех провайдеров (МойСклад, 1С и др.)
 */

export class IntegrationService {
    constructor(supabase, providerCode) {
        this.supabase = supabase;
        this.providerCode = providerCode;
        this.settings = null;
        this.providerConfig = null;
    }

    /**
     * Загрузить конфигурацию провайдера
     */
    async loadProviderConfig() {
        const { data, error } = await this.supabase
            .from('com_integration_providers')
            .select('*')
            .eq('code', this.providerCode)
            .single();

        if (error) throw new Error(`Провайдер ${this.providerCode} не найден`);
        this.providerConfig = data;
        return data;
    }

    /**
     * Загрузить настройки интеграции
     */
    async loadSettings() {
        const { data } = await this.supabase
            .from('com_integration_settings')
            .select('*')
            .eq('provider', this.providerCode)
            .single();

        this.settings = data;
        return data;
    }

    /**
     * Сохранить настройки интеграции
     */
    async saveSettings(credentials, syncOptions = {}) {
        const { data: existing } = await this.supabase
            .from('com_integration_settings')
            .select('id')
            .eq('provider', this.providerCode)
            .single();

        const payload = {
            provider: this.providerCode,
            credentials,
            sync_options: syncOptions,
            updated_at: new Date().toISOString()
        };

        if (existing) {
            const { data, error } = await this.supabase
                .from('com_integration_settings')
                .update(payload)
                .eq('id', existing.id)
                .select()
                .single();

            if (error) throw error;
            this.settings = data;
            return data;
        } else {
            const { data, error } = await this.supabase
                .from('com_integration_settings')
                .insert([payload])
                .select()
                .single();

            if (error) throw error;
            this.settings = data;
            return data;
        }
    }

    /**
     * Установить статус активности
     */
    async setActive(isActive) {
        if (!this.settings) await this.loadSettings();
        if (!this.settings) throw new Error('Настройки не найдены');

        const { data, error } = await this.supabase
            .from('com_integration_settings')
            .update({
                is_active: isActive,
                updated_at: new Date().toISOString()
            })
            .eq('id', this.settings.id)
            .select()
            .single();

        if (error) throw error;
        this.settings = data;
        return data;
    }

    /**
     * Создать запись в логе синхронизации
     */
    async createSyncLog(syncType) {
        const { data, error } = await this.supabase
            .from('com_integration_sync_log')
            .insert([{
                provider: this.providerCode,
                sync_type: syncType,
                status: 'started',
                started_at: new Date().toISOString()
            }])
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    /**
     * Обновить запись в логе синхронизации
     */
    async updateSyncLog(logId, updates) {
        const { data, error } = await this.supabase
            .from('com_integration_sync_log')
            .update(updates)
            .eq('id', logId)
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    /**
     * Завершить синхронизацию с успехом
     */
    async completeSyncLog(logId, stats = {}) {
        return this.updateSyncLog(logId, {
            status: 'completed',
            items_total: stats.total || 0,
            items_synced: stats.synced || 0,
            items_failed: stats.failed || 0,
            items_skipped: stats.skipped || 0,
            completed_at: new Date().toISOString()
        });
    }

    /**
     * Завершить синхронизацию с ошибкой
     */
    async failSyncLog(logId, errorMessage) {
        return this.updateSyncLog(logId, {
            status: 'failed',
            error_message: errorMessage,
            completed_at: new Date().toISOString()
        });
    }

    /**
     * Получить историю синхронизаций
     */
    async getSyncHistory(limit = 20) {
        const { data, error } = await this.supabase
            .from('com_integration_sync_log')
            .select('*')
            .eq('provider', this.providerCode)
            .order('started_at', { ascending: false })
            .limit(limit);

        if (error) throw error;
        return data;
    }

    /**
     * Получить последнюю синхронизацию по типу
     */
    async getLastSync(syncType) {
        const { data } = await this.supabase
            .from('com_integration_sync_log')
            .select('*')
            .eq('provider', this.providerCode)
            .eq('sync_type', syncType)
            .eq('status', 'completed')
            .order('completed_at', { ascending: false })
            .limit(1)
            .single();

        return data;
    }

    /**
     * Обновить время последней синхронизации в настройках
     */
    async updateLastSyncTime() {
        if (!this.settings) await this.loadSettings();
        if (!this.settings) return;

        await this.supabase
            .from('com_integration_settings')
            .update({
                last_sync_at: new Date().toISOString(),
                last_error: null,
                updated_at: new Date().toISOString()
            })
            .eq('id', this.settings.id);
    }

    /**
     * Записать ошибку в настройки
     */
    async setLastError(errorMessage) {
        if (!this.settings) await this.loadSettings();
        if (!this.settings) return;

        await this.supabase
            .from('com_integration_settings')
            .update({
                last_error: errorMessage,
                updated_at: new Date().toISOString()
            })
            .eq('id', this.settings.id);
    }

    // =====================================
    // Методы для переопределения в адаптерах
    // =====================================

    /**
     * Проверить подключение
     * @returns {Promise<{success: boolean, error?: string}>}
     */
    async validateConnection() {
        throw new Error('Method validateConnection must be implemented');
    }

    /**
     * Синхронизировать товары
     * @param {Function} onProgress - callback(current, total)
     * @returns {Promise<{synced: number, failed: number, skipped: number}>}
     */
    async syncProducts(onProgress) {
        throw new Error('Method syncProducts must be implemented');
    }

    /**
     * Синхронизировать контрагентов
     * @param {Function} onProgress - callback(current, total)
     * @returns {Promise<{synced: number, failed: number, skipped: number}>}
     */
    async syncCounterparties(onProgress) {
        throw new Error('Method syncCounterparties must be implemented');
    }

    /**
     * Синхронизировать заказы
     * @param {Function} onProgress - callback(current, total)
     * @returns {Promise<{synced: number, failed: number, skipped: number}>}
     */
    async syncOrders(onProgress) {
        throw new Error('Method syncOrders must be implemented');
    }

    /**
     * Импортировать данные из кэша в CRM таблицы
     * @param {string} entityType - 'products' | 'counterparties'
     * @returns {Promise<{imported: number, updated: number, skipped: number}>}
     */
    async importToCRM(entityType) {
        throw new Error('Method importToCRM must be implemented');
    }
}

export default IntegrationService;
