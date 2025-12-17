/**
 * Адаптер для интеграции с МойСклад
 * API: https://api.moysklad.ru/api/remap/1.2/
 * Auth: Basic Auth (login:password в Base64) или Bearer Token
 *
 * CORS:
 * - Dev: Vite proxy (/api/moysklad)
 * - Production: Supabase Edge Function
 */

import { IntegrationService } from './IntegrationService';

// В dev используем Vite proxy, в production - Supabase Edge Function
const getApiUrl = () => {
    if (import.meta.env.DEV) {
        return '/api/moysklad/api/remap/1.2';
    }
    // Production: Supabase Edge Function
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    return `${supabaseUrl}/functions/v1/moysklad-proxy`;
};

const API_URL = getApiUrl();
const PAGE_SIZE = 1000; // Максимум МойСклад

export class MoySkladAdapter extends IntegrationService {
    constructor(supabase) {
        super(supabase, 'moysklad');
        this.authHeader = null;
    }

    /**
     * Установить авторизацию
     * @param {string} login - Логин (для Basic Auth)
     * @param {string} password - Пароль (для Basic Auth)
     * @param {string} token - API-токен (для Bearer Auth)
     */
    setAuth(login, password, token = null) {
        if (token) {
            // Bearer Token авторизация
            this.authHeader = `Bearer ${token}`;
        } else if (login && password) {
            // Basic Auth авторизация
            const encoded = btoa(`${login}:${password}`);
            this.authHeader = `Basic ${encoded}`;
        }
    }

    /**
     * Загрузить авторизацию из настроек
     */
    async loadAuth() {
        if (!this.settings) await this.loadSettings();
        if (this.settings?.credentials) {
            const { login, password, token, authType } = this.settings.credentials;

            // Проверяем тип авторизации
            if (authType === 'token' && token) {
                this.setAuth(null, null, token);
                return true;
            } else if (login && password) {
                this.setAuth(login, password);
                return true;
            }
        }
        return false;
    }

    /**
     * Выполнить запрос к API МойСклад
     * В dev - напрямую через Vite proxy
     * В production - через Supabase Edge Function
     */
    async apiRequest(endpoint, options = {}) {
        if (!this.authHeader) {
            const loaded = await this.loadAuth();
            if (!loaded) throw new Error('Авторизация не настроена');
        }

        let url;
        let headers;

        if (import.meta.env.DEV) {
            // Dev: Vite proxy - добавляем endpoint к URL
            url = endpoint.startsWith('http') ? endpoint : `${API_URL}${endpoint}`;
            headers = {
                'Authorization': this.authHeader,
                'Content-Type': 'application/json',
                'Accept-Encoding': 'gzip',
                ...options.headers
            };
        } else {
            // Production: Supabase Edge Function - endpoint в параметре
            url = `${API_URL}?endpoint=${encodeURIComponent(endpoint)}`;
            headers = {
                'x-ms-auth': this.authHeader, // Авторизация через кастомный заголовок
                'Content-Type': 'application/json',
                ...options.headers
            };
        }

        console.log(`[MoySkladAdapter] ${options.method || 'GET'} ${url}`);

        const response = await fetch(url, {
            ...options,
            headers
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.errors?.[0]?.error || error.error || `HTTP ${response.status}`);
        }

        return response.json();
    }

    /**
     * Проверить подключение
     * @param {object} credentials - { login, password, token, authType }
     */
    async validateConnection(credentials) {
        console.log('%c[MoySkladAdapter] validateConnection вызван', 'color: #F59E0B; font-weight: bold');
        console.log('[MoySkladAdapter] Полученные credentials:', {
            authType: credentials?.authType,
            hasLogin: !!credentials?.login,
            hasPassword: !!credentials?.password,
            hasToken: !!credentials?.token
        });

        try {
            const { login, password, token, authType } = credentials || {};

            if (authType === 'token' && token) {
                console.log('[MoySkladAdapter] Устанавливаем Token авторизацию');
                this.setAuth(null, null, token);
            } else if (login && password) {
                console.log('[MoySkladAdapter] Устанавливаем Basic Auth');
                this.setAuth(login, password);
            } else {
                console.error('[MoySkladAdapter] Нет данных для авторизации!');
                return { success: false, error: 'Не указаны данные для авторизации' };
            }

            console.log('[MoySkladAdapter] Отправка запроса к API...');
            // Пробуем получить информацию о пользователе
            const data = await this.apiRequest('/entity/employee?limit=1');
            console.log('%c[MoySkladAdapter] ✅ Успешно!', 'color: #10B981; font-weight: bold', data);
            return { success: true, data };
        } catch (error) {
            console.error('[MoySkladAdapter] ❌ Ошибка:', error.message);
            return { success: false, error: error.message };
        }
    }

    /**
     * Получить все записи с пагинацией
     * Корректно обрабатывает случай когда записей 0
     */
    async fetchAllPaginated(endpoint, onProgress) {
        const results = [];
        let offset = 0;
        let total = 0;
        let firstRequest = true;

        do {
            const data = await this.apiRequest(
                `${endpoint}${endpoint.includes('?') ? '&' : '?'}limit=${PAGE_SIZE}&offset=${offset}`
            );

            // Если rows есть и это массив - добавляем
            if (Array.isArray(data?.rows)) {
                results.push(...data.rows);
            }

            // Получаем общее количество из meta
            total = data?.meta?.size ?? 0;

            // Если это первый запрос и total = 0, выходим сразу
            if (firstRequest && total === 0) {
                if (onProgress) onProgress(0, 0);
                break;
            }

            firstRequest = false;
            offset += PAGE_SIZE;

            if (onProgress) {
                onProgress(results.length, total);
            }
        } while (offset < total);

        return results;
    }

    // =====================================
    // Синхронизация товаров
    // =====================================

    async syncProducts(onProgress) {
        const logEntry = await this.createSyncLog('products');
        const stats = { synced: 0, failed: 0, skipped: 0, total: 0 };

        try {
            // Получаем все товары
            const products = await this.fetchAllPaginated(
                '/entity/product?expand=group,uom',
                onProgress
            );
            stats.total = products?.length || 0;

            // Также получаем группы товаров (может быть 0)
            const groups = await this.fetchAllPaginated('/entity/productfolder');
            if (groups?.length > 0) {
                await this.saveProductGroups(groups);
            }

            // Сохраняем товары в кэш (если есть)
            if (products?.length > 0) {
                for (const product of products) {
                    try {
                        await this.saveProduct(product);
                        stats.synced++;
                    } catch (err) {
                        console.error('Error saving product:', product.name, err);
                        stats.failed++;
                    }
                }
            }

            // Успешно завершаем даже если 0 записей
            await this.completeSyncLog(logEntry.id, stats);
            await this.updateLastSyncTime();

            return stats;
        } catch (error) {
            await this.failSyncLog(logEntry.id, error.message);
            await this.setLastError(error.message);
            throw error;
        }
    }

    /**
     * Сохранить товар в кэш
     */
    async saveProduct(product) {
        const externalId = product.id;

        // Извлекаем штрихкоды из массива объектов
        const barcodes = product.barcodes?.map(b =>
            b.ean13 || b.ean8 || b.code128 || b.gtin || Object.values(b)[0]
        ).filter(Boolean) || [];

        const record = {
            moysklad_id: externalId,
            external_id: externalId,
            name: product.name,
            article: product.article || null,
            description: product.description || null,
            code: product.code || null,
            price: this.extractPrice(product.salePrices),
            buy_price: product.buyPrice?.value ? product.buyPrice.value / 100 : 0,
            stock: product.stock || 0,
            reserve: product.reserve || 0,
            unit: product.uom?.name || 'шт',
            uom_id: product.uom?.meta?.href?.split('/').pop() || null,
            group_id: product.group?.meta?.href?.split('/').pop() || null,
            group_name: product.pathName || null,
            // Новые поля
            barcodes: barcodes.length > 0 ? barcodes : null,
            weight: product.weight || null,
            volume: product.volume || null,
            min_price: product.minPrice?.value ? product.minPrice.value / 100 : null,
            is_archived: product.archived || false,
            raw_data: product,
            synced_at: new Date().toISOString()
        };

        // Проверяем существует ли запись
        const { data: existing } = await this.supabase
            .from('moysklad_products')
            .select('id')
            .eq('moysklad_id', externalId)
            .maybeSingle();

        if (existing) {
            const { error } = await this.supabase
                .from('moysklad_products')
                .update(record)
                .eq('id', existing.id);
            if (error) throw error;
        } else {
            const { error } = await this.supabase
                .from('moysklad_products')
                .insert([record]);
            if (error) throw error;
        }
    }

    /**
     * Извлечь цену продажи
     */
    extractPrice(salePrices) {
        if (!salePrices || !salePrices.length) return 0;
        // Берём первую цену (обычно "Цена продажи")
        const price = salePrices[0]?.value;
        return price ? price / 100 : 0; // МойСклад хранит в копейках
    }

    /**
     * Сохранить группы товаров
     */
    async saveProductGroups(groups) {
        for (const group of groups) {
            const externalId = group.id;
            const record = {
                external_id: externalId,
                name: group.name,
                path_name: group.pathName || null,
                parent_id: group.productFolder?.meta?.href?.split('/').pop() || null,
                is_archived: group.archived || false,
                synced_at: new Date().toISOString()
            };

            // Проверяем существует ли запись
            const { data: existing } = await this.supabase
                .from('moysklad_product_groups')
                .select('id')
                .eq('external_id', externalId)
                .maybeSingle();

            if (existing) {
                await this.supabase
                    .from('moysklad_product_groups')
                    .update(record)
                    .eq('id', existing.id);
            } else {
                await this.supabase
                    .from('moysklad_product_groups')
                    .insert([record]);
            }
        }
    }

    // =====================================
    // Синхронизация контрагентов
    // =====================================

    async syncCounterparties(onProgress) {
        const logEntry = await this.createSyncLog('counterparties');
        const stats = { synced: 0, failed: 0, skipped: 0, total: 0 };

        try {
            const counterparties = await this.fetchAllPaginated(
                '/entity/counterparty',
                onProgress
            );
            stats.total = counterparties?.length || 0;

            // Сохраняем контрагентов (если есть)
            if (counterparties?.length > 0) {
                for (const cp of counterparties) {
                    try {
                        await this.saveCounterparty(cp);
                        stats.synced++;
                    } catch (err) {
                        console.error('Error saving counterparty:', cp.name, err);
                        stats.failed++;
                    }
                }
            }

            // Успешно завершаем даже если 0 записей
            await this.completeSyncLog(logEntry.id, stats);
            await this.updateLastSyncTime();

            return stats;
        } catch (error) {
            await this.failSyncLog(logEntry.id, error.message);
            await this.setLastError(error.message);
            throw error;
        }
    }

    /**
     * Сохранить контрагента в кэш
     */
    async saveCounterparty(cp) {
        const externalId = cp.id;

        const record = {
            moysklad_id: externalId,
            external_id: externalId,
            name: cp.name,
            full_name: cp.legalTitle || cp.name,
            inn: cp.inn || null,
            kpp: cp.kpp || null,
            ogrn: cp.ogrn || null,
            legal_address: cp.legalAddress || null,
            actual_address: cp.actualAddress || null,
            phone: cp.phone || null,
            email: cp.email || null,
            company_type: cp.companyType || null,
            is_archived: cp.archived || false,
            raw_data: cp,
            synced_at: new Date().toISOString()
        };

        // Проверяем существует ли запись
        const { data: existing } = await this.supabase
            .from('moysklad_counterparties')
            .select('id')
            .eq('moysklad_id', externalId)
            .maybeSingle();

        if (existing) {
            // Обновляем
            const { error } = await this.supabase
                .from('moysklad_counterparties')
                .update(record)
                .eq('id', existing.id);
            if (error) throw error;
        } else {
            // Вставляем
            const { error } = await this.supabase
                .from('moysklad_counterparties')
                .insert([record]);
            if (error) throw error;
        }
    }

    // =====================================
    // Синхронизация заказов
    // =====================================

    async syncOrders(onProgress) {
        const logEntry = await this.createSyncLog('orders');
        const stats = { synced: 0, failed: 0, skipped: 0, total: 0 };

        try {
            const orders = await this.fetchAllPaginated(
                '/entity/customerorder?expand=agent,state',
                onProgress
            );
            stats.total = orders?.length || 0;

            // Сохраняем заказы (если есть)
            if (orders?.length > 0) {
                for (const order of orders) {
                    try {
                        await this.saveOrder(order);
                        stats.synced++;
                    } catch (err) {
                        console.error('Error saving order:', order.name, err);
                        stats.failed++;
                    }
                }
            }

            // Успешно завершаем даже если 0 заказов
            await this.completeSyncLog(logEntry.id, stats);
            await this.updateLastSyncTime();

            return stats;
        } catch (error) {
            await this.failSyncLog(logEntry.id, error.message);
            await this.setLastError(error.message);
            throw error;
        }
    }

    /**
     * Сохранить заказ в кэш
     */
    async saveOrder(order) {
        const externalId = order.id;

        const record = {
            moysklad_id: externalId,
            external_id: externalId,
            name: order.name,
            order_number: order.name?.replace(/[^\d]/g, '') || null,
            moment: order.moment || null,
            counterparty_id: order.agent?.meta?.href?.split('/').pop() || null,
            counterparty_name: order.agent?.name || null,
            organization_id: order.organization?.meta?.href?.split('/').pop() || null,
            sum: order.sum ? order.sum / 100 : 0,
            vat_sum: order.vatSum ? order.vatSum / 100 : 0,
            paid_sum: order.payedSum ? order.payedSum / 100 : 0,
            shipped_sum: order.shippedSum ? order.shippedSum / 100 : 0,
            status_name: order.state?.name || null,
            state_id: order.state?.meta?.href?.split('/').pop() || null,
            is_applicable: order.applicable !== false,
            raw_data: order,
            synced_at: new Date().toISOString()
        };

        // Проверяем существует ли запись
        const { data: existing } = await this.supabase
            .from('moysklad_orders')
            .select('id')
            .eq('moysklad_id', externalId)
            .maybeSingle();

        if (existing) {
            const { error } = await this.supabase
                .from('moysklad_orders')
                .update(record)
                .eq('id', existing.id);
            if (error) throw error;
        } else {
            const { error } = await this.supabase
                .from('moysklad_orders')
                .insert([record]);
            if (error) throw error;
        }
    }

    // =====================================
    // Импорт в CRM таблицы
    // =====================================

    async importToCRM(entityType) {
        switch (entityType) {
            case 'products':
                return this.importProductsToCRM();
            case 'counterparties':
                return this.importCounterpartiesToCRM();
            default:
                throw new Error(`Unknown entity type: ${entityType}`);
        }
    }

    /**
     * Импорт товаров из кэша в crm_products
     */
    async importProductsToCRM() {
        const stats = { imported: 0, updated: 0, skipped: 0 };

        // Получаем все товары из кэша МойСклад
        const { data: msProducts, error } = await this.supabase
            .from('moysklad_products')
            .select('*')
            .eq('is_archived', false);

        if (error) throw error;

        for (const msProd of msProducts) {
            // Проверяем, есть ли уже такой товар в CRM
            const { data: existing } = await this.supabase
                .from('crm_products')
                .select('id')
                .eq('external_id', msProd.external_id)
                .eq('external_source', 'moysklad')
                .single();

            const crmRecord = {
                name: msProd.name,
                code: msProd.code,
                article: msProd.article,
                description: msProd.description,
                price: msProd.price,
                buy_price: msProd.buy_price,
                unit: msProd.unit || 'шт',
                barcodes: msProd.barcodes,
                weight: msProd.weight,
                volume: msProd.volume,
                external_id: msProd.external_id,
                external_source: 'moysklad',
                is_active: true,
                updated_at: new Date().toISOString()
            };

            if (existing) {
                await this.supabase
                    .from('crm_products')
                    .update(crmRecord)
                    .eq('id', existing.id);
                stats.updated++;
            } else {
                await this.supabase
                    .from('crm_products')
                    .insert([crmRecord]);
                stats.imported++;
            }
        }

        return stats;
    }

    /**
     * Импорт контрагентов из кэша в core_companies
     */
    async importCounterpartiesToCRM() {
        const stats = { imported: 0, updated: 0, skipped: 0 };

        // Получаем контрагентов из кэша
        const { data: msCounterparties, error } = await this.supabase
            .from('moysklad_counterparties')
            .select('*')
            .eq('is_archived', false);

        if (error) throw error;

        for (const msCp of msCounterparties) {
            // Ищем компанию по ИНН или создаём новую
            let companyId = msCp.company_id;

            if (!companyId && msCp.inn) {
                const { data: existingByInn } = await this.supabase
                    .from('core_companies')
                    .select('id')
                    .eq('inn', msCp.inn)
                    .single();

                if (existingByInn) {
                    companyId = existingByInn.id;
                }
            }

            if (companyId) {
                // Обновляем существующую компанию
                await this.supabase
                    .from('core_companies')
                    .update({
                        name: msCp.name,
                        inn: msCp.inn,
                        kpp: msCp.kpp,
                        phone: msCp.phone,
                        email: msCp.email,
                        is_customer: true,
                        updated_at: new Date().toISOString()
                    })
                    .eq('id', companyId);

                // Обновляем связь в кэше
                await this.supabase
                    .from('moysklad_counterparties')
                    .update({ company_id: companyId })
                    .eq('id', msCp.id);

                stats.updated++;
            } else {
                // Создаём новую компанию
                const { data: newCompany } = await this.supabase
                    .from('core_companies')
                    .insert([{
                        name: msCp.name,
                        inn: msCp.inn,
                        kpp: msCp.kpp,
                        phone: msCp.phone,
                        email: msCp.email,
                        is_customer: true,
                        created_at: new Date().toISOString()
                    }])
                    .select('id')
                    .single();

                if (newCompany) {
                    await this.supabase
                        .from('moysklad_counterparties')
                        .update({ company_id: newCompany.id })
                        .eq('id', msCp.id);
                }

                stats.imported++;
            }
        }

        return stats;
    }

    // =====================================
    // Вспомогательные методы
    // =====================================

    /**
     * Получить товары из кэша
     */
    async getCachedProducts(search = '', limit = 50) {
        let query = this.supabase
            .from('moysklad_products')
            .select('*')
            .eq('is_archived', false)
            .order('name')
            .limit(limit);

        if (search) {
            query = query.or(`name.ilike.%${search}%,article.ilike.%${search}%`);
        }

        const { data, error } = await query;
        if (error) throw error;
        return data;
    }

    /**
     * Получить контрагентов из кэша
     */
    async getCachedCounterparties(search = '', limit = 50) {
        let query = this.supabase
            .from('moysklad_counterparties')
            .select('*')
            .eq('is_archived', false)
            .order('name')
            .limit(limit);

        if (search) {
            query = query.or(`name.ilike.%${search}%,inn.ilike.%${search}%`);
        }

        const { data, error } = await query;
        if (error) throw error;
        return data;
    }

    /**
     * Получить статистику кэша
     */
    async getCacheStats() {
        const [products, counterparties, orders] = await Promise.all([
            this.supabase.from('moysklad_products').select('id', { count: 'exact', head: true }),
            this.supabase.from('moysklad_counterparties').select('id', { count: 'exact', head: true }),
            this.supabase.from('moysklad_orders').select('id', { count: 'exact', head: true })
        ]);

        return {
            products: products.count || 0,
            counterparties: counterparties.count || 0,
            orders: orders.count || 0
        };
    }
}

export default MoySkladAdapter;
