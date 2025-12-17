import { supabase } from '../supabase';

export const TimelineService = {
  async logEvent(dealId, eventType, message, employeeId = null, metadata = {}) {
    if (!dealId) {
      console.warn('[Timeline] Пропуск: dealId не указан');
      return;
    }

    console.log('[Timeline] Запись:', { dealId, eventType, message, employeeId });

    try {
      const insertData = {
        deal_id: dealId,
        event_type: eventType,
        message: message,
        employee_id: employeeId,
        metadata: metadata
      };

      const { data, error } = await supabase
        .from('crm_deal_timeline')
        .insert(insertData)
        .select();

      if (error) {
        console.error('[Timeline] ОШИБКА:', error.code, error.message);
      } else {
        console.log('[Timeline] OK:', data);
      }
    } catch (error) {
      console.error('[Timeline] Исключение:', error);
    }
  },

  stageChange: async (dealId, oldStageName, newStageName, employeeId) => {
    await TimelineService.logEvent(
      dealId,
      'stage_change',
      `Этап изменён: ${oldStageName} → ${newStageName}`,
      employeeId,
      { old_stage: oldStageName, new_stage: newStageName }
    );
  },

  substageChange: async (dealId, substageName, employeeId) => {
    await TimelineService.logEvent(
      dealId,
      'substage_change',
      `Под-этап изменён: ${substageName}`,
      employeeId,
      { substage: substageName }
    );
  },

  dealCreated: async (dealId, dealTitle, employeeId) => {
    await TimelineService.logEvent(
      dealId,
      'deal_created',
      `Сделка создана: ${dealTitle}`,
      employeeId,
      { title: dealTitle }
    );
  },

  taskCreated: async (dealId, taskTitle, employeeId) => {
    await TimelineService.logEvent(
      dealId,
      'task_created',
      `Создана задача: ${taskTitle}`,
      employeeId,
      { task_title: taskTitle }
    );
  },

  taskCompleted: async (dealId, taskTitle, employeeId) => {
    await TimelineService.logEvent(
      dealId,
      'task_completed',
      `Завершена задача: ${taskTitle}`,
      employeeId,
      { task_title: taskTitle }
    );
  },

  taskReopened: async (dealId, taskTitle, employeeId) => {
    await TimelineService.logEvent(
      dealId,
      'task_reopened',
      `Задача возобновлена: ${taskTitle}`,
      employeeId,
      { task_title: taskTitle }
    );
  },

  participantAdded: async (dealId, participantName, role, employeeId) => {
    await TimelineService.logEvent(
      dealId,
      'participant_added',
      `Добавлен участник: ${participantName}${role ? ` (${role})` : ''}`,
      employeeId,
      { participant: participantName, role }
    );
  },

  generalChat: async (dealId, message, employeeId) => {
    await TimelineService.logEvent(
      dealId,
      'general_chat',
      message,
      employeeId,
      { type: 'general' }
    );
  },

  personalChat: async (dealId, message, recipientId, employeeId) => {
    await TimelineService.logEvent(
      dealId,
      'personal_chat',
      message,
      employeeId,
      { type: 'personal', recipient_employee_id: recipientId }
    );
  }
};
