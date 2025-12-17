/**
 * Утилиты для расчёта прогресса сделки в воронке
 */

/**
 * Определяет специальный тип этапа по названию
 * @param {string} name - название этапа
 * @returns {'won' | 'lost' | null}
 */
export const detectSpecialType = (name) => {
    const n = (name || '').toLowerCase();
    if (n.includes('выигр') || n.includes('успеш') || n.includes('won') || n.includes('успех')) return 'won';
    if (n.includes('проигр') || n.includes('отказ') || n.includes('lost') || n.includes('отмен')) return 'lost';
    return null;
};

/**
 * Получает обычные этапы (без финальных Выигран/Проигран)
 * @param {Array} stages - все этапы
 * @returns {Array} - только обычные основные этапы
 */
export const getRegularStages = (stages) => {
    const mainStages = stages.filter(s => !s.is_substage);
    return mainStages.filter(s => !detectSpecialType(s.name));
};

/**
 * Рассчитывает процент прогресса для конкретного подэтапа
 * @param {Object} params
 * @param {Array} params.stages - все этапы
 * @param {number|string} params.stageId - ID текущего основного этапа
 * @param {number} params.substageIndex - индекс подэтапа в списке (0 = верхний)
 * @param {number} params.totalSubstages - общее количество подэтапов
 * @returns {number} - процент от 0 до 100
 */
export const calculateSubstageProgress = ({ stages, stageId, substageIndex, totalSubstages }) => {
    const regularStages = getRegularStages(stages);
    const totalRegular = regularStages.length;
    const currentStageIndex = regularStages.findIndex(s => s.id === stageId);

    // Защита от edge case: этап не найден (например, Выигран/Проигран)
    if (currentStageIndex < 0 || totalRegular <= 1) {
        return 0;
    }

    const invertedProgress = totalRegular - 1 - currentStageIndex;
    const substageProgress = totalSubstages > 0
        ? (totalSubstages - substageIndex) / totalSubstages
        : 0;

    const stageWeight = 1 / (totalRegular - 1);
    const baseProgress = invertedProgress / (totalRegular - 1);

    return Math.round((baseProgress + substageProgress * stageWeight * 0.8) * 100);
};

/**
 * Рассчитывает текущий прогресс сделки
 * @param {Object} params
 * @param {Array} params.stages - все этапы
 * @param {number|string} params.stageId - ID текущего основного этапа
 * @param {number|string|null} params.substageId - ID текущего подэтапа
 * @returns {number} - процент от 0 до 100
 */
export const calculateDealProgress = ({ stages, stageId, substageId }) => {
    const regularStages = getRegularStages(stages);
    const totalRegular = regularStages.length;
    const currentStageIndex = regularStages.findIndex(s => s.id === stageId);

    // Защита от edge case
    if (currentStageIndex < 0 || totalRegular <= 1) {
        return 0;
    }

    const invertedProgress = totalRegular - 1 - currentStageIndex;

    // Подэтапы текущего этапа
    const currentStageSubstages = stages.filter(s => s.is_substage && s.parent_id === stageId);
    const substageIndex = currentStageSubstages.findIndex(s => s.id === substageId);
    const substageProgress = currentStageSubstages.length > 0 && substageIndex >= 0
        ? (currentStageSubstages.length - substageIndex) / currentStageSubstages.length
        : 0;

    const stageWeight = 1 / (totalRegular - 1);
    const baseProgress = invertedProgress / (totalRegular - 1);

    return Math.min(Math.round((baseProgress + substageProgress * stageWeight * 0.8) * 100), 100);
};
