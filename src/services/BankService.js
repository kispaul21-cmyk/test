/**
 * BankService.js
 *
 * Сервис для получения информации о банках по БИК
 * Использует открытый API справочника БИК Центробанка РФ
 */

/**
 * Получить информацию о банке по БИК
 * @param {string} bik - БИК банка (9 цифр)
 * @returns {Promise<Object|null>} - Данные банка или null
 */
export async function fetchBankByBIK(bik) {
    if (!bik) {
        return null;
    }

    const cleanBIK = bik.replace(/\D/g, '');

    if (cleanBIK.length !== 9) {
        return null;
    }

    try {
        const response = await fetch(`https://api.nbrb.by/bic/${cleanBIK}`);

        if (!response.ok) {
            return await fetchBankByBIKAlternative(cleanBIK);
        }

        const data = await response.json();

        if (!data || !data.name) {
            return null;
        }

        return {
            bik: cleanBIK,
            name: data.name || '',
            correspondent_account: data.correspondentAccount || data.corrAccount || '',
            address: data.address || '',
            city: data.city || ''
        };

    } catch (error) {
        return await fetchBankByBIKAlternative(cleanBIK);
    }
}

/**
 * Альтернативный метод получения данных о банке
 * Использует статический справочник БИК (fallback)
 * @param {string} bik - БИК банка
 * @returns {Promise<Object|null>}
 */
async function fetchBankByBIKAlternative(bik) {
    const banks = {
        '044525225': {
            bik: '044525225',
            name: 'ПАО СБЕРБАНК',
            correspondent_account: '30101810400000000225',
            city: 'Москва'
        },
        '044525999': {
            bik: '044525999',
            name: 'ВТБ ПАО',
            correspondent_account: '30101810700000000999',
            city: 'Москва'
        },
        '044525700': {
            bik: '044525700',
            name: 'АО "АЛЬФА-БАНК"',
            correspondent_account: '30101810200000000593',
            city: 'Москва'
        },
        '044525823': {
            bik: '044525823',
            name: 'ПАО "МОСКОВСКИЙ КРЕДИТНЫЙ БАНК"',
            correspondent_account: '30101810745250000823',
            city: 'Москва'
        },
        '044525187': {
            bik: '044525187',
            name: 'АО "РАЙФФАЙЗЕНБАНК"',
            correspondent_account: '30101810200000000700',
            city: 'Москва'
        },
        '044525252': {
            bik: '044525252',
            name: 'АО ЮНИКРЕДИТ БАНК',
            correspondent_account: '30101810300000000252',
            city: 'Москва'
        },
        '044030861': {
            bik: '044030861',
            name: 'АО "РАЙФФАЙЗЕНБАНК" (Санкт-Петербург)',
            correspondent_account: '30101810400000000700',
            city: 'Санкт-Петербург'
        }
    };

    return banks[bik] || null;
}

/**
 * Валидация БИК
 * @param {string} bik - БИК для проверки
 * @returns {boolean}
 */
export function validateBIK(bik) {
    if (!bik) return false;
    const cleanBIK = bik.replace(/\D/g, '');
    return cleanBIK.length === 9;
}

/**
 * Форматирование БИК (добавление пробелов для читаемости)
 * @param {string} bik - БИК банка
 * @returns {string}
 */
export function formatBIK(bik) {
    const cleanBIK = bik.replace(/\D/g, '');
    if (cleanBIK.length !== 9) return bik;

    return `${cleanBIK.slice(0, 3)} ${cleanBIK.slice(3, 6)} ${cleanBIK.slice(6, 9)}`;
}

/**
 * Валидация расчётного счёта
 * @param {string} account - Расчётный счёт
 * @returns {boolean}
 */
export function validateBankAccount(account) {
    if (!account) return false;
    const cleanAccount = account.replace(/\D/g, '');
    return cleanAccount.length === 20;
}

/**
 * Форматирование расчётного счёта
 * @param {string} account - Расчётный счёт
 * @returns {string}
 */
export function formatBankAccount(account) {
    const cleanAccount = account.replace(/\D/g, '');
    if (cleanAccount.length !== 20) return account;

    return `${cleanAccount.slice(0, 3)} ${cleanAccount.slice(3, 6)} ${cleanAccount.slice(6, 8)} ${cleanAccount.slice(8, 9)} ${cleanAccount.slice(9, 13)} ${cleanAccount.slice(13, 20)}`;
}
