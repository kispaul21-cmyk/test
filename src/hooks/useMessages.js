import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { supabase } from '../supabase';

export function useMessages(selectedDealId) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [participants, setParticipants] = useState([]);

  useEffect(() => {
    if (selectedDealId) {
      fetchMessages(selectedDealId);
      fetchParticipants(selectedDealId);
    } else {
      setMessages([]);
      setParticipants([]);
    }
  }, [selectedDealId]);

  const fetchMessages = async (dealId) => {
    console.log('[Chat] fetchMessages вызван, dealId:', dealId);
    if (!dealId) {
      console.warn('[Chat] fetchMessages: dealId не указан!');
      return;
    }
    try {
      const { data, error } = await supabase
        .from('crm_messages')
        .select('*')
        .eq('deal_id', dealId)
        .order('created_at', { ascending: true });

      console.log('[Chat] fetchMessages результат:', { error, count: data?.length });
      if (error) {
        console.error('[Chat] fetchMessages ОШИБКА:', error.code, error.message);
        throw error;
      }
      setMessages(data || []);
    } catch (error) {
      console.error('[Chat] fetchMessages исключение:', error);
      toast.error('Ошибка загрузки сообщений');
    }
  };

  const fetchParticipants = async (dealId) => {
    try {
      // Загружаем участников с данными о сотруднике
      const { data, error } = await supabase
        .from('crm_deal_participants')
        .select(`
          *,
          employee:employee_id (
            id,
            first_name,
            last_name,
            email,
            phone,
            position,
            avatar_url,
            status
          )
        `)
        .eq('deal_id', dealId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      // Форматируем данные - добавляем name из employee если есть
      const formatted = (data || []).map(p => ({
        ...p,
        name: p.employee
          ? `${p.employee.first_name} ${p.employee.last_name || ''}`.trim()
          : p.name || 'Неизвестный'
      }));

      setParticipants(formatted);
    } catch (error) {
      console.error('Ошибка загрузки участников:', error);
      toast.error('Ошибка загрузки участников');
    }
  };

  const sendMessage = async (dealId, fetchTasks) => {
    console.log('[Chat] sendMessage вызван:', { dealId, text: newMessage, hasText: !!newMessage.trim() });
    if (!newMessage.trim() || !dealId) {
      console.warn('[Chat] sendMessage: пустое сообщение или нет dealId');
      return;
    }

    try {
      if (newMessage.startsWith('#')) {
        const lines = newMessage.split('\n').filter(line => line.trim() !== '');
        const title = lines[0].replace('#', '').trim();
        const subtasks = lines.slice(1).map(line => ({ text: line, is_done: false }));

        const { error: taskError } = await supabase.from('operations_general_tasks').insert([
          {
            text: title,
            deal_id: dealId,
            assignee: 'Я',
            subtasks: subtasks
          }
        ]);

        if (taskError) throw taskError;

        const fullTaskText = subtasks.length > 0
          ? `${title}\n${subtasks.map(st => st.text).join('\n')}`
          : title;

        await supabase.from('crm_messages').insert([
          {
            deal_id: dealId,
            text: `⚡ Задача: ${fullTaskText}`,
            is_me: true,
            reply_to_id: null
          }
        ]);

        setNewMessage('');
        fetchTasks?.();
        fetchMessages(dealId);
        toast.success('Задача создана');
      } else {
        const insertData = {
          deal_id: dealId,
          text: newMessage,
          is_me: true,
          reply_to_id: replyTo?.id || null
        };
        console.log('[Chat] sendMessage INSERT:', insertData);

        const { data, error } = await supabase.from('crm_messages').insert([insertData]).select();

        console.log('[Chat] sendMessage результат:', { data, error });
        if (error) {
          console.error('[Chat] sendMessage ОШИБКА:', error.code, error.message, error.details);
          throw error;
        }

        setNewMessage('');
        setReplyTo(null);
        fetchMessages(dealId);
      }
    } catch (error) {
      console.error('[Chat] sendMessage исключение:', error);
      toast.error('Ошибка отправки сообщения');
    }
  };

  const editMessage = async (messageId, newText, dealId) => {
    if (!newText.trim() || !dealId) return;

    try {
      const { error } = await supabase
        .from('crm_messages')
        .update({
          text: newText,
          edited_at: new Date().toISOString()
        })
        .eq('id', messageId);

      if (error) throw error;
      fetchMessages(dealId);
    } catch (error) {
      toast.error('Ошибка редактирования сообщения');
    }
  };

  const deleteMessage = async (messageId, dealId) => {
    if (!confirm('Удалить сообщение?')) return;

    try {
      const { error } = await supabase
        .from('crm_messages')
        .delete()
        .eq('id', messageId);

      if (error) throw error;
      fetchMessages(dealId);
    } catch (error) {
      toast.error('Ошибка удаления сообщения');
    }
  };

  const forwardMessage = async (messageText, toDealId) => {
    try {
      const { error } = await supabase.from('crm_messages').insert([
        {
          deal_id: toDealId,
          text: `📤 Переслано: ${messageText}`,
          is_me: true
        }
      ]);

      if (error) throw error;
      toast.success('Сообщение переслано');
    } catch (error) {
      toast.error('Ошибка пересылки сообщения');
    }
  };

  // Добавить участника по employee_id (основной метод)
  const addParticipantByEmployee = async (dealId, employeeId, role = '') => {
    if (!employeeId) return;

    try {
      // Проверяем, не добавлен ли уже этот сотрудник
      const { data: existing } = await supabase
        .from('crm_deal_participants')
        .select('id')
        .eq('deal_id', dealId)
        .eq('employee_id', employeeId)
        .maybeSingle();

      if (existing) {
        // Уже участник - не добавляем дубликат
        return;
      }

      // Получаем данные сотрудника для поля name
      const { data: employee } = await supabase
        .from('core_employees')
        .select('first_name, last_name')
        .eq('id', employeeId)
        .single();

      const employeeName = employee
        ? `${employee.first_name} ${employee.last_name || ''}`.trim()
        : `Сотрудник #${employeeId}`;

      const { error } = await supabase
        .from('crm_deal_participants')
        .insert([{
          deal_id: dealId,
          employee_id: employeeId,
          name: employeeName,
          role: role.trim() || null
        }]);

      if (error) throw error;
      fetchParticipants(dealId);

      // Уведомляем TasksTab об изменении участников
      window.dispatchEvent(new CustomEvent('taskParticipantsChanged', { detail: { dealId } }));

      toast.success('Участник добавлен');
    } catch (error) {
      // Ignore "no rows returned" error from single()
      if (error.code !== 'PGRST116') {
        console.error('Ошибка добавления участника:', error);
        toast.error('Ошибка добавления участника');
      }
    }
  };

  // Старый метод для обратной совместимости (по имени)
  const addParticipant = async (dealId, nameOrEmployeeId, role = '') => {
    // Если передано число - это employee_id (bigint)
    const isNumeric = typeof nameOrEmployeeId === 'number' || /^\d+$/.test(nameOrEmployeeId);

    if (isNumeric) {
      return addParticipantByEmployee(dealId, Number(nameOrEmployeeId), role);
    }

    // Иначе старая логика с name
    if (!nameOrEmployeeId?.trim()) return;

    try {
      const { error } = await supabase
        .from('crm_deal_participants')
        .insert([{ deal_id: dealId, name: nameOrEmployeeId.trim(), role: role.trim() || null }]);

      if (error) throw error;
      fetchParticipants(dealId);

      // Уведомляем TasksTab об изменении участников
      window.dispatchEvent(new CustomEvent('taskParticipantsChanged', { detail: { dealId } }));

      toast.success('Участник добавлен');
    } catch (error) {
      toast.error('Ошибка добавления участника');
    }
  };

  const deleteParticipant = async (participantId, dealId) => {
    try {
      // Сначала получаем employee_id удаляемого участника
      const { data: participant } = await supabase
        .from('crm_deal_participants')
        .select('employee_id')
        .eq('id', participantId)
        .maybeSingle();

      const employeeId = participant?.employee_id;

      // Удаляем из deal_participants
      const { error } = await supabase
        .from('crm_deal_participants')
        .delete()
        .eq('id', participantId);

      if (error) throw error;

      // Синхронизация: удаляем этого сотрудника из всех задач этой сделки
      if (employeeId && dealId) {
        try {
          const { data: dealTasks } = await supabase
            .from('operations_general_tasks')
            .select('id')
            .eq('deal_id', dealId);

          if (dealTasks && dealTasks.length > 0) {
            const taskIds = dealTasks.map(t => t.id);
            await supabase
              .from('operations_general_task_participants')
              .delete()
              .eq('employee_id', employeeId)
              .in('task_id', taskIds);
          }
        } catch (syncError) {
          console.error('Ошибка синхронизации участников задач:', syncError);
        }
      }

      if (dealId) {
        await fetchParticipants(dealId);
      }

      // Уведомляем TasksTab о необходимости обновить участников
      window.dispatchEvent(new CustomEvent('taskParticipantsChanged', { detail: { dealId } }));
    } catch (error) {
      console.error('Ошибка удаления участника:', error);
      toast.error('Ошибка удаления участника');
    }
  };

  return {
    // State
    messages,
    newMessage,
    setNewMessage,
    replyTo,
    setReplyTo,
    participants,
    // Actions
    fetchMessages,
    fetchParticipants,
    sendMessage,
    editMessage,
    deleteMessage,
    forwardMessage,
    addParticipant,
    addParticipantByEmployee,
    deleteParticipant
  };
}
