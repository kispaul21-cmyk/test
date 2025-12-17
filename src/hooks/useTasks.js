import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { supabase } from '../supabase';
import { TimelineService } from '../services/TimelineService';

export function useTasks() {
  const [tasks, setTasks] = useState([]);
  const [quickTaskText, setQuickTaskText] = useState('');
  const [globalTaskText, setGlobalTaskText] = useState('');
  const [taskFilter, setTaskFilter] = useState('all');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const { data, error } = await supabase
        .from('operations_general_tasks')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTasks(data || []);
    } catch (error) {
      toast.error('Ошибка загрузки задач');
    }
  };

  // Вспомогательная функция для добавления участника сделки
  const addDealParticipant = async (dealId, employeeId, role) => {
    if (!dealId || !employeeId) return;

    try {
      // Проверяем, не добавлен ли уже
      const { data: existing } = await supabase
        .from('crm_deal_participants')
        .select('id')
        .eq('deal_id', dealId)
        .eq('employee_id', employeeId)
        .maybeSingle();

      if (existing) return; // Уже участник

      // Получаем данные сотрудника для поля name
      const { data: employee } = await supabase
        .from('core_employees')
        .select('first_name, last_name')
        .eq('id', employeeId)
        .single();

      const employeeName = employee
        ? `${employee.first_name} ${employee.last_name || ''}`.trim()
        : `Сотрудник #${employeeId}`;

      await supabase
        .from('crm_deal_participants')
        .insert([{ deal_id: dealId, employee_id: employeeId, name: employeeName, role }]);
    } catch (error) {
      console.error('Ошибка добавления участника:', error);
    }
  };

  const addTask = async (taskData, fetchMessages, creatorId = null) => {
    let text, dealId, assignee, assignee_id, description, due_date, subtasks, priority;

    if (typeof taskData === 'string') {
      text = taskData;
      dealId = arguments[1] || null;
      assignee = arguments[2] || 'Я';
      assignee_id = null;
      description = null;
      due_date = null;
      subtasks = null;
      priority = 'normal';
    } else {
      text = taskData.text;
      dealId = taskData.dealId || taskData.deal_id || null;
      assignee = taskData.assignee || 'Я';
      assignee_id = taskData.assignee_id || null;
      description = taskData.description || null;
      due_date = taskData.due_date || null;
      subtasks = taskData.subtasks || null;
      priority = taskData.priority || 'normal';
      // Создатель может быть передан в taskData
      if (taskData.creator_id) creatorId = taskData.creator_id;
    }

    if (!text) return null;

    setIsSaving(true);
    try {
      const { data: insertedTask, error } = await supabase.from('operations_general_tasks').insert([
        {
          text,
          deal_id: dealId,
          assignee,
          assignee_id,
          description,
          due_date,
          subtasks,
          priority
        }
      ]).select().single();

      if (error) throw error;

      // Автоматически добавляем участников ЗАДАЧИ (task_participants)
      if (insertedTask?.id) {
        // 1. Создатель задачи
        if (creatorId) {
          await supabase
            .from('operations_general_task_participants')
            .upsert([{ task_id: insertedTask.id, employee_id: creatorId, role: 'creator' }], {
              onConflict: 'task_id,employee_id'
            });
        }
        // 2. Исполнитель (если отличается от создателя)
        if (assignee_id && assignee_id !== creatorId) {
          await supabase
            .from('operations_general_task_participants')
            .upsert([{ task_id: insertedTask.id, employee_id: assignee_id, role: 'assignee' }], {
              onConflict: 'task_id,employee_id'
            });
        }
      }

      if (dealId) {
        // Добавляем сообщение о задаче
        await supabase.from('crm_messages').insert([
          {
            deal_id: dealId,
            text: `⚡ Задача: ${text}`,
            is_me: true
          }
        ]);
        fetchMessages?.(dealId);

        // Логируем создание задачи в timeline
        await TimelineService.taskCreated(dealId, text, creatorId);

        // Автоматически добавляем участников сделки
        // 1. Создатель задачи (постановщик)
        if (creatorId) {
          await addDealParticipant(dealId, creatorId, 'Постановщик');
        }
        // 2. Исполнитель (если отличается от создателя)
        if (assignee_id && assignee_id !== creatorId) {
          await addDealParticipant(dealId, assignee_id, 'Исполнитель');
        }
      }

      fetchTasks();
      if (dealId) setQuickTaskText('');
      else setGlobalTaskText('');
      toast.success('Задача добавлена');

      // Возвращаем данные о созданной задаче
      return { dealId, assignee_id, task: insertedTask };
    } catch (error) {
      toast.error('Ошибка добавления задачи');
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const toggleTask = async (task, employeeId = null) => {
    try {
      const newStatus = !task.is_done;

      const { error } = await supabase
        .from('operations_general_tasks')
        .update({ is_done: newStatus })
        .eq('id', task.id);

      if (error) throw error;

      // Логируем в timeline если задача связана со сделкой
      if (task.deal_id) {
        if (newStatus) {
          await TimelineService.taskCompleted(task.deal_id, task.text, employeeId);
        } else {
          await TimelineService.taskReopened(task.deal_id, task.text, employeeId);
        }
      }

      fetchTasks();
    } catch (error) {
      toast.error('Ошибка обновления задачи');
    }
  };

  const editTask = async (taskId, newText) => {
    if (!newText.trim()) return;

    try {
      const { error } = await supabase
        .from('operations_general_tasks')
        .update({ text: newText })
        .eq('id', taskId);

      if (error) throw error;
      fetchTasks();
    } catch (error) {
      toast.error('Ошибка редактирования задачи');
    }
  };

  const toggleSubtask = async (task, subtaskIndex) => {
    try {
      const newSubtasks = [...(task.subtasks || [])];
      newSubtasks[subtaskIndex].is_done = !newSubtasks[subtaskIndex].is_done;

      const { error } = await supabase
        .from('operations_general_tasks')
        .update({ subtasks: newSubtasks })
        .eq('id', task.id);

      if (error) throw error;
      fetchTasks();
    } catch (error) {
      toast.error('Ошибка обновления подзадачи');
    }
  };

  const deleteTask = async (id) => {
    if (!confirm('Удалить задачу?')) return;

    try {
      const { error } = await supabase.from('operations_general_tasks').delete().eq('id', id);
      if (error) throw error;
      fetchTasks();
      toast.success('Задача удалена');
    } catch (error) {
      toast.error('Ошибка удаления задачи');
    }
  };

  const updateTaskDueDate = async (taskId, dueDate) => {
    try {
      const { error } = await supabase
        .from('operations_general_tasks')
        .update({ due_date: dueDate })
        .eq('id', taskId);

      if (error) throw error;
      fetchTasks();
    } catch (error) {
      toast.error('Ошибка обновления срока');
    }
  };

  const updateTaskAssignee = async (taskId, employeeId, dealId = null) => {
    try {
      // Получаем данные сотрудника для поля assignee
      let assigneeName = 'Я';
      if (employeeId) {
        const { data: employee } = await supabase
          .from('core_employees')
          .select('first_name, last_name')
          .eq('id', employeeId)
          .single();

        if (employee) {
          assigneeName = `${employee.first_name} ${employee.last_name || ''}`.trim();
        }
      }

      const { error } = await supabase
        .from('operations_general_tasks')
        .update({
          assignee_id: employeeId || null,
          assignee: assigneeName
        })
        .eq('id', taskId);

      if (error) throw error;

      // Добавляем исполнителя в участники ЗАДАЧИ (task_participants)
      if (employeeId) {
        await supabase
          .from('operations_general_task_participants')
          .upsert([{ task_id: taskId, employee_id: employeeId, role: 'assignee' }], {
            onConflict: 'task_id,employee_id'
          });
      }

      // Если есть сделка — добавляем исполнителя в участники сделки
      if (dealId && employeeId) {
        await addDealParticipant(dealId, employeeId, 'Исполнитель');
      }

      fetchTasks();
    } catch (error) {
      toast.error('Ошибка смены исполнителя');
    }
  };

  const updateTaskPriority = async (taskId, priority) => {
    try {
      const { error } = await supabase
        .from('operations_general_tasks')
        .update({ priority })
        .eq('id', taskId);

      if (error) throw error;
      fetchTasks();
    } catch (error) {
      toast.error('Ошибка изменения приоритета');
    }
  };

  // Получить участников задачи
  const getTaskParticipants = async (taskId) => {
    try {
      const { data, error } = await supabase
        .from('operations_general_task_participants')
        .select(`
          id,
          role,
          employee:core_employees(id, first_name, last_name, avatar_url)
        `)
        .eq('task_id', taskId);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Ошибка загрузки участников задачи:', error);
      return [];
    }
  };

  // Добавить участника задачи
  const addTaskParticipant = async (taskId, employeeId, role = 'participant') => {
    try {
      const { error } = await supabase
        .from('operations_general_task_participants')
        .upsert([{ task_id: taskId, employee_id: employeeId, role }], {
          onConflict: 'task_id,employee_id'
        });

      if (error) throw error;
      return true;
    } catch (error) {
      toast.error('Ошибка добавления участника');
      return false;
    }
  };

  // Удалить участника задачи
  const removeTaskParticipant = async (taskId, employeeId) => {
    try {
      const { error } = await supabase
        .from('operations_general_task_participants')
        .delete()
        .eq('task_id', taskId)
        .eq('employee_id', employeeId);

      if (error) throw error;
      return true;
    } catch (error) {
      toast.error('Ошибка удаления участника');
      return false;
    }
  };

  const globalTasksCount = tasks.filter(t => !t.is_done && !t.deal_id).length;

  const getDealTasks = (dealId) => tasks.filter(t => t.deal_id === dealId);

  return {
    // State
    tasks,
    quickTaskText,
    setQuickTaskText,
    globalTaskText,
    setGlobalTaskText,
    taskFilter,
    setTaskFilter,
    globalTasksCount,
    isSaving,
    // Actions
    fetchTasks,
    addTask,
    toggleTask,
    editTask,
    toggleSubtask,
    deleteTask,
    updateTaskDueDate,
    updateTaskAssignee,
    updateTaskPriority,
    getTaskParticipants,
    addTaskParticipant,
    removeTaskParticipant,
    getDealTasks
  };
}
