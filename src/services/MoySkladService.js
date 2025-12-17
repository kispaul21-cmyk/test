/**
 * MoySkladService.js
 *
 * Сервис для интеграции с МойСклад API
 * API документация: https://dev.moysklad.ru/doc/api/remap/1.2/
 *
 * Поддерживает два типа авторизации:
 * - Basic Auth (login:password в Base64)
 * - Bearer Token (API-токен)
 */

// В dev-режиме используем proxy через Vite, в production - прямой URL
const MOYSKLAD_API_URL = import.meta.env.DEV
    ? '/api/moysklad/api/remap/1.2'
    : 'https://api.moysklad.ru/api/remap/1.2';

// Логгер для отладки
const log = (type, message, data = null) => {
    const timestamp = new Date().toLocaleTimeString('ru-RU');
    const prefix = `[МойСклад ${timestamp}]`;

    switch (type) {
        case 'info':
            console.log(`%c${prefix} ℹ️ ${message}`, 'color: #3B82F6', data || '');
            break;
        case 'success':
            console.log(`%c${prefix} ✅ ${message}`, 'color: #10B981', data || '');
            break;
        case 'error':
            console.error(`%c${prefix} ❌ ${message}`, 'color: #EF4444', data || '');
            break;
        case 'warn':
            console.warn(`%c${prefix} ⚠️ ${message}`, 'color: #F59E0B', data || '');
            break;
        case 'request':
            console.log(`%c${prefix} 🚀 ${message}`, 'color: #8B5CF6', data || '');
            break;
        case 'response':
            console.log(`%c${prefix} 📥 ${message}`, 'color: #06B6D4', data || '');
            break;
        default:
            console.log(`${prefix} ${message}`, data || '');
    }
};

/**
 * Создание заголовка авторизации
 * @param {string} login - Логин (для Basic Auth)
 * @param {string} password - Пароль (для Basic Auth)
 * @param {string} token - API-токен (для Bearer Auth)
 * @returns {string} Заголовок авторизации
 */
const createAuthHeader = (login, password, token = null) => {
    if (token) {
        return `Bearer ${token}`;
    }
    const credentials = btoa(`${login}:${password}`);
    return `Basic ${credentials}`;
};

/**
 * Проверка подключения к МойСклад
 * @param {object} credentials - { login, password, token, authType }
 * @returns {Promise<{success: boolean, error?: string, data?: object}>}
 */
export async function validateCredentials(credentials) {
    log('info', '=== Начало проверки подключения ===');
    log('info', 'Полученные credentials:', {
        authType: credentials?.authType,
        hasLogin: !!credentials?.login,
        hasPassword: !!credentials?.password,
        hasToken: !!credentials?.token,
        loginValue: credentials?.login ? `${credentials.login.substring(0, 3)}***` : 'нет',
        tokenLength: credentials?.token ? credentials.token.length : 0
    });

    const { login, password, token, authType } = credentials || {};

    // Проверяем наличие необходимых данных
    if (authType === 'token') {
        if (!token) {
            log('error', 'Токен не предоставлен');
            return { success: false, error: 'Введите API-токен' };
        }
        log('info', `Тип авторизации: Bearer Token (длина: ${token.length} символов)`);
    } else {
        if (!login || !password) {
            log('error', 'Логин или пароль не предоставлены', { hasLogin: !!login, hasPassword: !!password });
            return { success: false, error: 'Введите логин и пароль' };
        }
        log('info', `Тип авторизации: Basic Auth (логин: ${login})`);
    }

    try {
        const authHeader = authType === 'token'
            ? createAuthHeader(null, null, token)
            : createAuthHeader(login, password);

        const requestUrl = `${MOYSKLAD_API_URL}/entity/employee`;
        log('request', `Отправка запроса: GET ${requestUrl}`);
        log('info', 'Заголовок Authorization:', authHeader.substring(0, 20) + '...');

        const startTime = Date.now();

        const response = await fetch(requestUrl, {
            method: 'GET',
            headers: {
                'Authorization': authHeader,
                'Content-Type': 'application/json'
            }
        });

        const elapsed = Date.now() - startTime;
        log('response', `Ответ получен за ${elapsed}ms`, {
            status: response.status,
            statusText: response.statusText,
            ok: response.ok
        });

        // Логируем заголовки ответа
        const responseHeaders = {};
        response.headers.forEach((value, key) => {
            responseHeaders[key] = value;
        });
        log('info', 'Заголовки ответа:', responseHeaders);

        if (response.ok) {
            const data = await response.json();
            log('success', 'Подключение успешно!', {
                employeesCount: data.meta?.size || 0,
                accountName: data.rows?.[0]?.name || 'МойСклад'
            });
            return {
                success: true,
                data: {
                    employeesCount: data.meta?.size || 0,
                    accountName: data.rows?.[0]?.name || 'МойСклад'
                }
            };
        }

        // Пробуем получить тело ошибки
        let errorBody = null;
        try {
            errorBody = await response.text();
            log('error', 'Тело ответа с ошибкой:', errorBody);
        } catch (e) {
            log('warn', 'Не удалось прочитать тело ошибки');
        }

        if (response.status === 401) {
            const errorMsg = authType === 'token' ? 'Неверный API-токен' : 'Неверный логин или пароль';
            log('error', `Ошибка 401: ${errorMsg}`);
            return { success: false, error: errorMsg };
        }

        if (response.status === 403) {
            log('error', 'Ошибка 403: Доступ запрещён');
            return { success: false, error: 'Доступ запрещён. Проверьте права доступа к API' };
        }

        log('error', `Неожиданный статус: ${response.status}`);
        return { success: false, error: `Ошибка сервера: ${response.status}` };

    } catch (error) {
        log('error', 'Исключение при подключении:', {
            name: error.name,
            message: error.message,
            stack: error.stack
        });

        // Определяем тип ошибки
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            log('error', 'Ошибка сети - возможно CORS или сервер недоступен');
            return { success: false, error: 'Ошибка сети. Проверьте подключение к интернету или настройки CORS' };
        }

        return { success: false, error: `Ошибка подключения: ${error.message}` };
    }
}

/**
 * Сохранение настроек интеграции
 * @param {Object} supabase - Клиент Supabase
 * @param {Object} config - Настройки
 */
export async function saveSettings(supabase, config) {
    const { login, password, sync_products, sync_counterparties, sync_orders, is_active } = config;

    // Шифруем пароль (base64 - упрощённо, в продакшене использовать нормальное шифрование)
    const passwordHash = btoa(password);

    const { data: existing } = await supabase
        .from('moysklad_settings')
        .select('id')
        .limit(1)
        .single();

    const settingsData = {
        login,
        password_hash: passwordHash,
        is_active: is_active ?? true,
        sync_products: sync_products ?? true,
        sync_counterparties: sync_counterparties ?? true,
        sync_orders: sync_orders ?? false,
        updated_at: new Date().toISOString()
    };

    if (existing) {
        const { error } = await supabase
            .from('moysklad_settings')
            .update(settingsData)
            .eq('id', existing.id);

        if (error) throw error;
    } else {
        const { error } = await supabase
            .from('moysklad_settings')
            .insert([settingsData]);

        if (error) throw error;
    }

    return { success: true };
}

/**
 * Загрузка настроек интеграции
 * @param {Object} supabase - Клиент Supabase
 */
export async function getSettings(supabase) {
    const { data, error } = await supabase
        .from('moysklad_settings')
        .select('*')
        .limit(1)
        .single();

    if (error && error.code !== 'PGRST116') {
        throw error;
    }

    if (!data) {
        return null;
    }

    return {
        login: data.login,
        password: data.password_hash ? atob(data.password_hash) : '',
        is_active: data.is_active,
        sync_products: data.sync_products,
        sync_counterparties: data.sync_counterparties,
        sync_orders: data.sync_orders,
        last_sync_at: data.last_sync_at
    };
}

/**
 * Обновление статуса активности
 */
export async function setActive(supabase, isActive) {
    const { data: existing } = await supabase
        .from('moysklad_settings')
        .select('id')
        .limit(1)
        .single();

    if (existing) {
        await supabase
            .from('moysklad_settings')
            .update({ is_active: isActive })
            .eq('id', existing.id);
    }
}

/**
 * Логирование синхронизации
 */
async function logSync(supabase, syncType, status, itemsTotal = 0, itemsSynced = 0, errorMessage = null) {
    await supabase
        .from('moysklad_sync_log')
        .insert([{
            sync_type: syncType,
            status,
            items_total: itemsTotal,
            items_synced: itemsSynced,
            error_message: errorMessage,
            started_at: new Date().toISOString(),
            completed_at: status !== 'running' ? new Date().toISOString() : null
        }]);
}

/**
 * Получение последних логов синхронизации
 */
export async function getSyncLogs(supabase, limit = 10) {
    const { data, error } = await supabase
        .from('moysklad_sync_log')
        .select('*')
        .order('started_at', { ascending: false })
        .limit(limit);

    if (error) throw error;
    return data || [];
}

/**
 * Синхронизация товаров из МойСклад
 * @param {Object} supabase - Клиент Supabase
 * @param {string} login - Логин
 * @param {string} password - Пароль
 * @param {Function} onProgress - Callback для прогресса
 */
export async function syncProducts(supabase, login, password, onProgress) {
    const authHeader = createAuthHeader(login, password);
    let offset = 0;
    const limit = 100;
    let totalSynced = 0;
    let totalItems = 0;

    try {
        await logSync(supabase, 'products', 'running');

        // Получаем общее количество
        const countResponse = await fetch(`${MOYSKLAD_API_URL}/entity/product?limit=1`, {
            headers: { 'Authorization': authHeader }
        });
        const countData = await countResponse.json();
        totalItems = countData.meta?.size || 0;

        onProgress?.({ status: 'running', total: totalItems, synced: 0 });

        // Загружаем все товары постранично
        while (true) {
            const response = await fetch(
                `${MOYSKLAD_API_URL}/entity/product?limit=${limit}&offset=${offset}`,
                { headers: { 'Authorization': authHeader } }
            );

            if (!response.ok) {
                throw new Error(`API Error: ${response.status}`);
            }

            const data = await response.json();
            const products = data.rows || [];

            if (products.length === 0) break;

            // Сохраняем в кэш-таблицу moysklad_products
            for (const product of products) {
                const productData = {
                    moysklad_id: product.id,
                    name: product.name,
                    article: product.article || null,
                    description: product.description || null,
                    price: product.salePrices?.[0]?.value ? product.salePrices[0].value / 100 : 0,
                    unit: product.uom?.name || 'шт',
                    raw_data: product,
                    synced_at: new Date().toISOString()
                };

                await supabase
                    .from('moysklad_products')
                    .upsert(productData, { onConflict: 'moysklad_id' });

                totalSynced++;
            }

            onProgress?.({ status: 'running', total: totalItems, synced: totalSynced });

            offset += limit;
            if (products.length < limit) break;
        }

        // Обновляем время последней синхронизации
        await supabase
            .from('moysklad_settings')
            .update({ last_sync_at: new Date().toISOString() })
            .neq('id', '00000000-0000-0000-0000-000000000000'); // Update all rows

        await logSync(supabase, 'products', 'completed', totalItems, totalSynced);
        onProgress?.({ status: 'completed', total: totalItems, synced: totalSynced });

        return { success: true, total: totalItems, synced: totalSynced };

    } catch (error) {
        console.error('Sync products error:', error);
        await logSync(supabase, 'products', 'failed', totalItems, totalSynced, error.message);
        onProgress?.({ status: 'failed', error: error.message });
        return { success: false, error: error.message };
    }
}

/**
 * Синхронизация контрагентов из МойСклад
 */
export async function syncCounterparties(supabase, login, password, onProgress) {
    const authHeader = createAuthHeader(login, password);
    let offset = 0;
    const limit = 100;
    let totalSynced = 0;
    let totalItems = 0;

    try {
        await logSync(supabase, 'counterparties', 'running');

        // Получаем общее количество
        const countResponse = await fetch(`${MOYSKLAD_API_URL}/entity/counterparty?limit=1`, {
            headers: { 'Authorization': authHeader }
        });
        const countData = await countResponse.json();
        totalItems = countData.meta?.size || 0;

        onProgress?.({ status: 'running', total: totalItems, synced: 0 });

        // Загружаем всех контрагентов постранично
        while (true) {
            const response = await fetch(
                `${MOYSKLAD_API_URL}/entity/counterparty?limit=${limit}&offset=${offset}`,
                { headers: { 'Authorization': authHeader } }
            );

            if (!response.ok) {
                throw new Error(`API Error: ${response.status}`);
            }

            const data = await response.json();
            const counterparties = data.rows || [];

            if (counterparties.length === 0) break;

            // Сохраняем в кэш-таблицу
            for (const cp of counterparties) {
                const cpData = {
                    moysklad_id: cp.id,
                    name: cp.name,
                    inn: cp.inn || null,
                    kpp: cp.kpp || null,
                    phone: cp.phone || null,
                    email: cp.email || null,
                    raw_data: cp,
                    synced_at: new Date().toISOString()
                };

                await supabase
                    .from('moysklad_counterparties')
                    .upsert(cpData, { onConflict: 'moysklad_id' });

                totalSynced++;
            }

            onProgress?.({ status: 'running', total: totalItems, synced: totalSynced });

            offset += limit;
            if (counterparties.length < limit) break;
        }

        await supabase
            .from('moysklad_settings')
            .update({ last_sync_at: new Date().toISOString() })
            .neq('id', '00000000-0000-0000-0000-000000000000');

        await logSync(supabase, 'counterparties', 'completed', totalItems, totalSynced);
        onProgress?.({ status: 'completed', total: totalItems, synced: totalSynced });

        return { success: true, total: totalItems, synced: totalSynced };

    } catch (error) {
        console.error('Sync counterparties error:', error);
        await logSync(supabase, 'counterparties', 'failed', totalItems, totalSynced, error.message);
        onProgress?.({ status: 'failed', error: error.message });
        return { success: false, error: error.message };
    }
}

/**
 * Импорт товаров из кэша МойСклад в CRM каталог
 */
export async function importProductsToCRM(supabase) {
    try {
        // Получаем товары из кэша МойСклад
        const { data: msProducts, error } = await supabase
            .from('moysklad_products')
            .select('*');

        if (error) throw error;

        let imported = 0;

        for (const msProduct of msProducts) {
            // Проверяем, есть ли уже такой товар в CRM
            const { data: existing } = await supabase
                .from('crm_products')
                .select('id')
                .eq('moysklad_id', msProduct.moysklad_id)
                .single();

            const productData = {
                name: msProduct.name,
                article: msProduct.article,
                description: msProduct.description,
                price: msProduct.price,
                unit: msProduct.unit || 'шт',
                moysklad_id: msProduct.moysklad_id,
                is_active: true,
                updated_at: new Date().toISOString()
            };

            if (existing) {
                // Обновляем существующий
                await supabase
                    .from('crm_products')
                    .update(productData)
                    .eq('id', existing.id);
            } else {
                // Создаём новый
                await supabase
                    .from('crm_products')
                    .insert([productData]);
            }

            imported++;
        }

        return { success: true, imported };

    } catch (error) {
        console.error('Import products error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Получение статистики синхронизации
 */
export async function getSyncStats(supabase) {
    const [products, counterparties, orders] = await Promise.all([
        supabase.from('moysklad_products').select('id', { count: 'exact', head: true }),
        supabase.from('moysklad_counterparties').select('id', { count: 'exact', head: true }),
        supabase.from('moysklad_orders').select('id', { count: 'exact', head: true })
    ]);

    return {
        products: products.count || 0,
        counterparties: counterparties.count || 0,
        orders: orders.count || 0
    };
}
