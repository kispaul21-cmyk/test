/**
 * Адаптер для интеграции с 1С:Предприятие
 * API: OData 3.0 (standard.odata)
 * WebSocket: 1C:Enterprise 8.3.27+ (опционально)
 *
 * OData endpoints:
 *   /Catalog_Номенклатура         - Номенклатура
 *   /Catalog_Контрагенты          - Контрагенты
 *   /Document_ЗаказПокупателя     - Заказы покупателей
 *   /InformationRegister_ЦеныНоменклатуры - Цены
 *   /Catalog_ТипыЦенНоменклатуры  - Типы цен
 *   /Catalog_ЕдиницыИзмерения     - Единицы измерения
 *   /Catalog_Организации          - Организации
 */

import { IntegrationService } from './IntegrationService';

const PAGE_SIZE = 500;

export class OneCAdapter extends IntegrationService {
    constructor(supabase) {
        super(supabase, 'onec');
        this.baseUrl = null;
        this.authHeader = null;
        this.wsUrl = null;
        this.ws = null;
        this.wsCallbacks = new Map();
    }

    /**
     * Установить авторизацию
     * @param {string} url - URL базы 1С
     * @param {string|null} login - Логин (для Basic Auth)
     * @param {string|null} password - Пароль (для Basic Auth)
     * @param {string|null} token - JWT токен (для Bearer Auth)
     * @param {string|null} wsUrl - WebSocket URL (опционально)
     */
    setAuth(url, login, password, token = null, wsUrl = null) {
        // Нормализуем URL
        this.baseUrl = url.replace(/\/$/, '');
        if (!this.baseUrl.endsWith('odata/standard.odata')) {
            if (!this.baseUrl.includes('odata')) {
                this.baseUrl = `${this.baseUrl}/odata/standard.odata`;
            }
        }

        // Bearer токен или Basic Auth
        if (token) {
            this.authHeader = `Bearer ${token}`;
        } else if (login && password) {
            const encoded = btoa(`${login}:${password}`);
            this.authHeader = `Basic ${encoded}`;
        }
        this.wsUrl = wsUrl;
    }

    /**
     * Загрузить авторизацию из настроек
     */
    async loadAuth() {
        if (!this.settings) await this.loadSettings();
        if (this.settings?.credentials) {
            const { url, login, password, token, ws_url } = this.settings.credentials;
            // Приоритет: токен > логин/пароль
            if (token && url) {
                this.setAuth(url, null, null, token, ws_url);
                return true;
            } else if (url && login && password) {
                this.setAuth(url, login, password, null, ws_url);
                return true;
            }
        }
        return false;
    }

    /**
     * Выполнить OData запрос
     */
    async odataRequest(entity, options = {}) {
        if (!this.authHeader) {
            const loaded = await this.loadAuth();
            if (!loaded) throw new Error('Авторизация не настроена');
        }

        const { filter, select, top, skip, orderby, expand } = options;
        let url = `${this.baseUrl}/${entity}?$format=json`;

        if (filter) url += `&$filter=${encodeURIComponent(filter)}`;
        if (select) url += `&$select=${encodeURIComponent(select)}`;
        if (top) url += `&$top=${top}`;
        if (skip) url += `&$skip=${skip}`;
        if (orderby) url += `&$orderby=${encodeURIComponent(orderby)}`;
        if (expand) url += `&$expand=${encodeURIComponent(expand)}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': this.authHeader,
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const text = await response.text();
            throw new Error(`1C OData Error ${response.status}: ${text.substring(0, 200)}`);
        }

        const data = await response.json();
        return data.value || data.d?.results || [];
    }

    /**
     * Получить количество записей
     */
    async odataCount(entity, filter = null) {
        if (!this.authHeader) {
            const loaded = await this.loadAuth();
            if (!loaded) throw new Error('Авторизация не настроена');
        }

        let url = `${this.baseUrl}/${entity}/$count`;
        if (filter) url += `?$filter=${encodeURIComponent(filter)}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': this.authHeader,
                'Accept': 'text/plain'
            }
        });

        if (!response.ok) {
            return 0;
        }

        const text = await response.text();
        return parseInt(text, 10) || 0;
    }

    /**
     * Проверить подключение
     * @param {string} url - URL базы 1С
     * @param {string|null} login - Логин (для Basic Auth)
     * @param {string|null} password - Пароль (для Basic Auth)
     * @param {string|null} token - JWT токен (для Bearer Auth)
     * @param {string|null} wsUrl - WebSocket URL (опционально)
     */
    async validateConnection(url, login, password, token = null, wsUrl = null) {
        try {
            if (url && (token || (login && password))) {
                this.setAuth(url, login, password, token, wsUrl);
            }

            // Пробуем получить метаданные или одну запись
            const data = await this.odataRequest('Catalog_Организации', { top: 1 });
            return { success: true, data };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Получить все записи с пагинацией
     */
    async fetchAllPaginated(entity, onProgress, options = {}) {
        const results = [];
        let skip = 0;
        const total = await this.odataCount(entity, options.filter);

        if (total === 0) return results;

        while (skip < total) {
            const items = await this.odataRequest(entity, {
                ...options,
                top: PAGE_SIZE,
                skip
            });

            results.push(...items);
            skip += PAGE_SIZE;

            if (onProgress) {
                onProgress(results.length, total);
            }
        }

        return results;
    }

    // =====================================
    // Синхронизация номенклатуры
    // =====================================

    async syncProducts(onProgress) {
        const logEntry = await this.createSyncLog('products');
        const stats = { synced: 0, failed: 0, skipped: 0, total: 0 };

        try {
            // Синхронизируем единицы измерения
            await this.syncUnits();

            // Получаем всю номенклатуру
            const products = await this.fetchAllPaginated(
                'Catalog_Номенклатура',
                onProgress,
                { filter: 'DeletionMark eq false' }
            );
            stats.total = products.length;

            for (const product of products) {
                try {
                    await this.saveProduct(product);
                    stats.synced++;
                } catch (err) {
                    console.error('Error saving 1C product:', product.Description, err);
                    stats.failed++;
                }
            }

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
     * Сохранить номенклатуру в кэш
     */
    async saveProduct(product) {
        const refKey = product.Ref_Key || product.Ref;

        const record = {
            ref_key: refKey,
            code: product.Code || null,
            name: product.Description || product.Наименование || '',
            full_name: product.DescriptionFull || product.НаименованиеПолное || null,
            description: product.Описание || null,
            article: product.Артикул || product.Article || null,
            is_group: product.IsFolder || false,
            is_folder: product.IsFolder || false,
            parent_key: product.Parent_Key || product.Parent?.Ref_Key || null,
            parent_name: product.Parent?.Description || null,
            unit_key: product.БазоваяЕдиницаИзмерения_Key || product.ЕдиницаИзмерения_Key || null,
            unit_name: product.БазоваяЕдиницаИзмерения?.Description || null,
            unit_code: product.БазоваяЕдиницаИзмерения?.Code || null,
            base_unit_key: product.БазоваяЕдиницаИзмерения_Key || null,
            vat_rate: product.СтавкаНДС?.Description || null,
            weight_gross: product.ВесБрутто || null,
            weight_net: product.ВесНетто || null,
            deletion_mark: product.DeletionMark || false,
            raw_data: product,
            synced_at: new Date().toISOString()
        };

        const { error } = await this.supabase
            .from('onec_products')
            .upsert(record, { onConflict: 'ref_key' });

        if (error) throw error;
    }

    /**
     * Синхронизация единиц измерения
     */
    async syncUnits() {
        try {
            const units = await this.odataRequest('Catalog_ЕдиницыИзмерения', {
                filter: 'DeletionMark eq false',
                top: 1000
            });

            for (const unit of units) {
                const record = {
                    ref_key: unit.Ref_Key || unit.Ref,
                    code: unit.Code || null,
                    name: unit.Description || '',
                    full_name: unit.НаименованиеПолное || null,
                    international_abbr: unit.МеждународноеСокращение || null,
                    deletion_mark: unit.DeletionMark || false,
                    raw_data: unit,
                    synced_at: new Date().toISOString()
                };

                await this.supabase
                    .from('onec_units')
                    .upsert(record, { onConflict: 'ref_key' });
            }
        } catch (err) {
            console.warn('Could not sync units:', err.message);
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
                'Catalog_Контрагенты',
                onProgress,
                { filter: 'DeletionMark eq false' }
            );
            stats.total = counterparties.length;

            for (const cp of counterparties) {
                try {
                    await this.saveCounterparty(cp);
                    stats.synced++;
                } catch (err) {
                    console.error('Error saving 1C counterparty:', cp.Description, err);
                    stats.failed++;
                }
            }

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
        const refKey = cp.Ref_Key || cp.Ref;

        const record = {
            ref_key: refKey,
            code: cp.Code || null,
            name: cp.Description || cp.Наименование || '',
            full_name: cp.НаименованиеПолное || cp.ПолноеНаименование || null,
            description: cp.Комментарий || null,
            inn: cp.ИНН || null,
            kpp: cp.КПП || null,
            ogrn: cp.ОГРН || null,
            okpo: cp.КодПоОКПО || null,
            legal_form: cp.ЮридическоеФизическоеЛицо || null,
            legal_address: cp.ЮридическийАдрес || cp.ЮрАдрес || null,
            actual_address: cp.ФактическийАдрес || cp.ФактАдрес || null,
            phone: cp.Телефоны || cp.НомерТелефона || null,
            email: cp.АдресЭП || cp.Email || null,
            is_group: cp.IsFolder || false,
            is_folder: cp.IsFolder || false,
            parent_key: cp.Parent_Key || cp.Parent?.Ref_Key || null,
            deletion_mark: cp.DeletionMark || false,
            raw_data: cp,
            synced_at: new Date().toISOString()
        };

        const { error } = await this.supabase
            .from('onec_counterparties')
            .upsert(record, { onConflict: 'ref_key' });

        if (error) throw error;
    }

    // =====================================
    // Синхронизация заказов
    // =====================================

    async syncOrders(onProgress) {
        const logEntry = await this.createSyncLog('orders');
        const stats = { synced: 0, failed: 0, skipped: 0, total: 0 };

        try {
            // Синхронизируем организации
            await this.syncOrganizations();

            const orders = await this.fetchAllPaginated(
                'Document_ЗаказПокупателя',
                onProgress,
                { filter: 'DeletionMark eq false' }
            );
            stats.total = orders.length;

            for (const order of orders) {
                try {
                    await this.saveOrder(order);
                    stats.synced++;
                } catch (err) {
                    console.error('Error saving 1C order:', order.Number, err);
                    stats.failed++;
                }
            }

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
        const refKey = order.Ref_Key || order.Ref;

        const record = {
            ref_key: refKey,
            number: order.Number || order.Номер || null,
            date: order.Date || null,
            posted: order.Posted || false,
            deletion_mark: order.DeletionMark || false,
            counterparty_key: order.Контрагент_Key || order.Контрагент?.Ref_Key || null,
            counterparty_name: order.Контрагент?.Description || null,
            organization_key: order.Организация_Key || order.Организация?.Ref_Key || null,
            organization_name: order.Организация?.Description || null,
            contract_key: order.ДоговорКонтрагента_Key || null,
            contract_name: order.ДоговорКонтрагента?.Description || null,
            currency_key: order.Валюта_Key || null,
            currency_code: order.Валюта?.Code || 'RUB',
            sum_total: order.СуммаДокумента || order.ДокументСумма || 0,
            sum_vat: order.СуммаНДС || 0,
            comment: order.Комментарий || null,
            status: order.СостояниеЗаказа?.Description || null,
            raw_data: order,
            synced_at: new Date().toISOString()
        };

        const { error } = await this.supabase
            .from('onec_orders')
            .upsert(record, { onConflict: 'ref_key' });

        if (error) throw error;
    }

    /**
     * Синхронизация организаций
     */
    async syncOrganizations() {
        try {
            const orgs = await this.odataRequest('Catalog_Организации', {
                filter: 'DeletionMark eq false',
                top: 100
            });

            for (const org of orgs) {
                const record = {
                    ref_key: org.Ref_Key || org.Ref,
                    code: org.Code || null,
                    name: org.Description || '',
                    full_name: org.НаименованиеПолное || null,
                    inn: org.ИНН || null,
                    kpp: org.КПП || null,
                    ogrn: org.ОГРН || null,
                    legal_address: org.ЮридическийАдрес || null,
                    actual_address: org.ФактическийАдрес || null,
                    phone: org.Телефоны || null,
                    email: org.АдресЭП || null,
                    deletion_mark: org.DeletionMark || false,
                    raw_data: org,
                    synced_at: new Date().toISOString()
                };

                await this.supabase
                    .from('onec_organizations')
                    .upsert(record, { onConflict: 'ref_key' });
            }
        } catch (err) {
            console.warn('Could not sync organizations:', err.message);
        }
    }

    // =====================================
    // Синхронизация цен
    // =====================================

    async syncPrices(onProgress) {
        const logEntry = await this.createSyncLog('prices');
        const stats = { synced: 0, failed: 0, skipped: 0, total: 0 };

        try {
            // Сначала синхронизируем типы цен
            await this.syncPriceTypes();

            const prices = await this.fetchAllPaginated(
                'InformationRegister_ЦеныНоменклатуры',
                onProgress
            );
            stats.total = prices.length;

            for (const price of prices) {
                try {
                    await this.savePrice(price);
                    stats.synced++;
                } catch (err) {
                    stats.failed++;
                }
            }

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
     * Синхронизация типов цен
     */
    async syncPriceTypes() {
        try {
            const types = await this.odataRequest('Catalog_ТипыЦенНоменклатуры', {
                filter: 'DeletionMark eq false',
                top: 100
            });

            for (const pt of types) {
                const record = {
                    ref_key: pt.Ref_Key || pt.Ref,
                    code: pt.Code || null,
                    name: pt.Description || '',
                    description: pt.Описание || null,
                    currency_key: pt.Валюта_Key || null,
                    currency_code: pt.Валюта?.Code || 'RUB',
                    is_default: pt.Основной || false,
                    deletion_mark: pt.DeletionMark || false,
                    raw_data: pt,
                    synced_at: new Date().toISOString()
                };

                await this.supabase
                    .from('onec_price_types')
                    .upsert(record, { onConflict: 'ref_key' });
            }
        } catch (err) {
            console.warn('Could not sync price types:', err.message);
        }
    }

    /**
     * Сохранить цену в кэш
     */
    async savePrice(price) {
        const record = {
            product_key: price.Номенклатура_Key || price.Номенклатура?.Ref_Key,
            price_type_key: price.ТипЦен_Key || price.ТипЦены_Key,
            price_type_name: price.ТипЦен?.Description || null,
            price: price.Цена || 0,
            currency_key: price.Валюта_Key || null,
            currency_code: price.Валюта?.Code || 'RUB',
            unit_key: price.ЕдиницаИзмерения_Key || null,
            unit_name: price.ЕдиницаИзмерения?.Description || null,
            period: price.Period || null,
            raw_data: price,
            synced_at: new Date().toISOString()
        };

        if (!record.product_key || !record.price_type_key) return;

        const { error } = await this.supabase
            .from('onec_prices')
            .upsert(record, { onConflict: 'product_key,price_type_key' });

        if (error) throw error;
    }

    // =====================================
    // WebSocket (1C 8.3.27+)
    // =====================================

    /**
     * Подключиться к WebSocket 1С
     */
    connectWebSocket(onMessage) {
        if (!this.wsUrl) {
            console.warn('WebSocket URL not configured');
            return false;
        }

        try {
            this.ws = new WebSocket(this.wsUrl);

            this.ws.onopen = () => {
                console.log('1C WebSocket connected');
                // Подписываемся на события
                this.ws.send(JSON.stringify({
                    type: 'subscribe',
                    entities: ['Catalog_Номенклатура', 'Catalog_Контрагенты']
                }));
            };

            this.ws.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    if (onMessage) onMessage(data);

                    // Обрабатываем событие
                    this.handleWSEvent(data);
                } catch (err) {
                    console.error('WS message parse error:', err);
                }
            };

            this.ws.onerror = (error) => {
                console.error('1C WebSocket error:', error);
            };

            this.ws.onclose = () => {
                console.log('1C WebSocket closed');
                // Автопереподключение через 5 сек
                setTimeout(() => this.connectWebSocket(onMessage), 5000);
            };

            return true;
        } catch (err) {
            console.error('WebSocket connection failed:', err);
            return false;
        }
    }

    /**
     * Обработка WebSocket события
     */
    async handleWSEvent(event) {
        const { type, entity, data } = event;

        if (type === 'change' || type === 'create') {
            switch (entity) {
                case 'Catalog_Номенклатура':
                    await this.saveProduct(data);
                    break;
                case 'Catalog_Контрагенты':
                    await this.saveCounterparty(data);
                    break;
            }
        }
    }

    /**
     * Отключить WebSocket
     */
    disconnectWebSocket() {
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
    }

    // =====================================
    // Импорт в CRM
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
     * Импорт номенклатуры в crm_products
     */
    async importProductsToCRM() {
        const stats = { imported: 0, updated: 0, skipped: 0 };

        const { data: onecProducts, error } = await this.supabase
            .from('onec_products')
            .select('*')
            .eq('deletion_mark', false)
            .eq('is_folder', false);

        if (error) throw error;

        // Получаем цены для товаров (основной тип цен)
        const { data: priceTypes } = await this.supabase
            .from('onec_price_types')
            .select('ref_key')
            .eq('is_default', true)
            .single();

        const defaultPriceTypeKey = priceTypes?.ref_key;

        for (const onecProd of onecProducts) {
            // Получаем цену товара
            let price = 0;
            if (defaultPriceTypeKey) {
                const { data: priceData } = await this.supabase
                    .from('onec_prices')
                    .select('price')
                    .eq('product_key', onecProd.ref_key)
                    .eq('price_type_key', defaultPriceTypeKey)
                    .single();
                price = priceData?.price || 0;
            }

            // Проверяем существующий товар
            const { data: existing } = await this.supabase
                .from('crm_products')
                .select('id')
                .eq('external_id', onecProd.ref_key)
                .eq('external_source', 'onec')
                .single();

            const crmRecord = {
                name: onecProd.name,
                article: onecProd.article,
                description: onecProd.description || onecProd.full_name,
                price: price,
                unit: onecProd.unit_name || 'шт',
                external_id: onecProd.ref_key,
                external_source: 'onec',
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
     * Импорт контрагентов в core_companies
     */
    async importCounterpartiesToCRM() {
        const stats = { imported: 0, updated: 0, skipped: 0 };

        const { data: onecCounterparties, error } = await this.supabase
            .from('onec_counterparties')
            .select('*')
            .eq('deletion_mark', false)
            .eq('is_folder', false);

        if (error) throw error;

        for (const onecCp of onecCounterparties) {
            let companyId = onecCp.company_id;

            // Ищем по ИНН
            if (!companyId && onecCp.inn) {
                const { data: existingByInn } = await this.supabase
                    .from('core_companies')
                    .select('id')
                    .eq('inn', onecCp.inn)
                    .single();

                if (existingByInn) {
                    companyId = existingByInn.id;
                }
            }

            if (companyId) {
                await this.supabase
                    .from('core_companies')
                    .update({
                        name: onecCp.name,
                        inn: onecCp.inn,
                        kpp: onecCp.kpp,
                        phone: onecCp.phone,
                        email: onecCp.email,
                        is_customer: true,
                        updated_at: new Date().toISOString()
                    })
                    .eq('id', companyId);

                await this.supabase
                    .from('onec_counterparties')
                    .update({ company_id: companyId })
                    .eq('id', onecCp.id);

                stats.updated++;
            } else {
                const { data: newCompany } = await this.supabase
                    .from('core_companies')
                    .insert([{
                        name: onecCp.name,
                        inn: onecCp.inn,
                        kpp: onecCp.kpp,
                        phone: onecCp.phone,
                        email: onecCp.email,
                        is_customer: true,
                        created_at: new Date().toISOString()
                    }])
                    .select('id')
                    .single();

                if (newCompany) {
                    await this.supabase
                        .from('onec_counterparties')
                        .update({ company_id: newCompany.id })
                        .eq('id', onecCp.id);
                }

                stats.imported++;
            }
        }

        return stats;
    }

    // =====================================
    // Вспомогательные методы
    // =====================================

    async getCachedProducts(search = '', limit = 50) {
        let query = this.supabase
            .from('onec_products')
            .select('*')
            .eq('deletion_mark', false)
            .eq('is_folder', false)
            .order('name')
            .limit(limit);

        if (search) {
            query = query.or(`name.ilike.%${search}%,article.ilike.%${search}%,code.ilike.%${search}%`);
        }

        const { data, error } = await query;
        if (error) throw error;
        return data;
    }

    async getCachedCounterparties(search = '', limit = 50) {
        let query = this.supabase
            .from('onec_counterparties')
            .select('*')
            .eq('deletion_mark', false)
            .eq('is_folder', false)
            .order('name')
            .limit(limit);

        if (search) {
            query = query.or(`name.ilike.%${search}%,inn.ilike.%${search}%,code.ilike.%${search}%`);
        }

        const { data, error } = await query;
        if (error) throw error;
        return data;
    }

    async getCacheStats() {
        const [products, counterparties, orders, prices] = await Promise.all([
            this.supabase.from('onec_products').select('id', { count: 'exact', head: true }),
            this.supabase.from('onec_counterparties').select('id', { count: 'exact', head: true }),
            this.supabase.from('onec_orders').select('id', { count: 'exact', head: true }),
            this.supabase.from('onec_prices').select('id', { count: 'exact', head: true })
        ]);

        return {
            products: products.count || 0,
            counterparties: counterparties.count || 0,
            orders: orders.count || 0,
            prices: prices.count || 0
        };
    }
}

export default OneCAdapter;
