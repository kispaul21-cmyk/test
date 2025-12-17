/**
 * Константы для раздела Компании
 */

// Источники клиентов
export const CLIENT_SOURCES = [
    { id: 'website', label: 'Сайт' },
    { id: 'referral', label: 'Рекомендация' },
    { id: 'ads', label: 'Реклама' },
    { id: 'cold', label: 'Холодный' },
    { id: 'inbound_call', label: 'Входящий звонок' },
    { id: 'exhibition', label: 'Выставка' },
];

// Стадии клиента
export const CLIENT_STAGES = [
    { id: 'potential', label: 'Потенциальный', color: 'gray', bgClass: 'bg-gray-100', textClass: 'text-gray-700' },
    { id: 'active', label: 'Активный', color: 'green', bgClass: 'bg-green-100', textClass: 'text-green-700' },
    { id: 'vip', label: 'VIP', color: 'purple', bgClass: 'bg-purple-100', textClass: 'text-purple-700' },
    { id: 'lost', label: 'Потерянный', color: 'red', bgClass: 'bg-red-100', textClass: 'text-red-700' },
];

// Типы налогообложения
export const TAX_TYPES = [
    { id: 'vat_22', label: 'НДС 22%' },
    { id: 'vat_6', label: 'НДС 6%' },
    { id: 'no_vat', label: 'Без НДС' },
    { id: 'cash', label: 'Наличный расчёт' },
];

// Диапазоны количества заказов для фильтра
export const ORDER_COUNT_RANGES = [
    { id: '0', label: '0', min: 0, max: 0 },
    { id: '1-3', label: '1-3', min: 1, max: 3 },
    { id: '4-10', label: '4-10', min: 4, max: 10 },
    { id: '10+', label: '10+', min: 10, max: Infinity },
];

// Хелперы
export const getSourceLabel = (sourceId) => {
    const source = CLIENT_SOURCES.find(s => s.id === sourceId);
    return source?.label || sourceId || '-';
};

export const getStageInfo = (stageId) => {
    return CLIENT_STAGES.find(s => s.id === stageId) || CLIENT_STAGES[0];
};

export const getTaxLabel = (taxId) => {
    const tax = TAX_TYPES.find(t => t.id === taxId);
    return tax?.label || taxId || '-';
};
