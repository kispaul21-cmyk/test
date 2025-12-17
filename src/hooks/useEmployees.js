import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { supabase } from '../supabase';
import { getRolePermissions } from '../constants/permissions';

// Роли системы
export const ROLES = {
  admin: { name: 'Администратор', color: '#EF4444', icon: 'Shield' },
  head_of_sales: { name: 'Руководитель продаж', color: '#8B5CF6', icon: 'Crown' },
  sales_manager: { name: 'Менеджер продаж', color: '#3B82F6', icon: 'Briefcase' },
  operations: { name: 'Исполнитель', color: '#10B981', icon: 'Wrench' },
  finance: { name: 'Финансы', color: '#F59E0B', icon: 'Wallet' },
  readonly: { name: 'Наблюдатель', color: '#6B7280', icon: 'Eye' }
};

// Статусы сотрудника
export const STATUSES = {
  active: { name: 'Активен', color: '#10B981', icon: 'CheckCircle' },
  vacation: { name: 'В отпуске', color: '#F59E0B', icon: 'Umbrella' },
  sick: { name: 'На больничном', color: '#EF4444', icon: 'Thermometer' },
  fired: { name: 'Уволен', color: '#6B7280', icon: 'UserX' }
};

// Пустой шаблон сотрудника
export const EMPTY_EMPLOYEE = {
  first_name: '',
  last_name: '',
  middle_name: '',
  email: '',
  phone: '',
  birth_date: null,
  telegram_username: '',
  telegram_chat_id: '',
  telegram_notifications: true,
  position: '',
  role: 'operations',
  department: '',
  hired_at: null,
  fired_at: null,
  status: 'active',
  timezone: 'Europe/Moscow',
  work_hours_start: '09:00',
  work_hours_end: '18:00',
  max_active_deals: 10,
  sales_plan_monthly: null,
  commission_percent: null,
  salary: null,
  email_notifications: true,
  daily_report: false,
  daily_report_time: '09:00',
  avatar_url: null,
  notes: ''
};

export function useEmployees() {
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('core_employees')
        .select('*')
        .eq('is_deleted', false)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
      console.error('Error fetching employees:', error);
      if (!error.message?.includes('does not exist')) {
        toast.error('Ошибка загрузки сотрудников');
      }
      setEmployees([]);
    } finally {
      setIsLoading(false);
    }
  };

  const addEmployee = async (employeeData) => {
    // Проверка обязательных полей
    const firstName = employeeData.first_name?.trim() || employeeData.name?.trim();
    if (!firstName) {
      toast.error('Введите имя сотрудника');
      return false;
    }

    setIsSaving(true);
    try {
      const insertData = {
        first_name: firstName,
        last_name: employeeData.last_name?.trim() || null,
        middle_name: employeeData.middle_name?.trim() || null,
        email: employeeData.email?.trim() || null,
        phone: employeeData.phone?.trim() || null,
        birth_date: employeeData.birth_date || null,
        telegram_username: employeeData.telegram_username?.trim() || null,
        telegram_chat_id: employeeData.telegram_chat_id?.trim() || null,
        telegram_notifications: employeeData.telegram_notifications ?? true,
        position: employeeData.position?.trim() || null,
        role: employeeData.role || 'operations',
        department: employeeData.department?.trim() || null,
        hired_at: employeeData.hired_at || null,
        status: employeeData.status || 'active',
        timezone: employeeData.timezone || 'Europe/Moscow',
        work_hours_start: employeeData.work_hours_start || '09:00',
        work_hours_end: employeeData.work_hours_end || '18:00',
        max_active_deals: employeeData.max_active_deals ?? 10,
        sales_plan_monthly: employeeData.sales_plan_monthly || null,
        commission_percent: employeeData.commission_percent || null,
        salary: employeeData.salary || null,
        email_notifications: employeeData.email_notifications ?? true,
        daily_report: employeeData.daily_report ?? false,
        daily_report_time: employeeData.daily_report_time || '09:00',
        avatar_url: employeeData.avatar_url || null,
        notes: employeeData.notes?.trim() || null,
        is_deleted: false,
        invite_status: employeeData.invite_status || null
      };

      const { data, error } = await supabase
        .from('core_employees')
        .insert([insertData])
        .select()
        .single();

      if (error) throw error;

      await fetchEmployees();
      toast.success('Сотрудник добавлен');
      return data; // Возвращаем созданного сотрудника с id
    } catch (error) {
      console.error('Error adding employee:', error);
      toast.error('Ошибка добавления сотрудника');
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const updateEmployee = async (id, updates) => {
    setIsSaving(true);
    try {
      const updateData = { ...updates, updated_at: new Date().toISOString() };

      const { error } = await supabase
        .from('core_employees')
        .update(updateData)
        .eq('id', id);

      if (error) throw error;

      await fetchEmployees();
      toast.success('Данные обновлены');
      return true;
    } catch (error) {
      console.error('Error updating employee:', error);
      toast.error('Ошибка обновления');
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const deleteEmployee = async (id, hardDelete = true, currentEmployeeId = null) => {
    // Защита от удаления себя
    if (currentEmployeeId && id === currentEmployeeId) {
      toast.error('Нельзя удалить самого себя');
      return false;
    }

    if (!confirm('Удалить сотрудника? Это действие нельзя отменить.')) return false;

    try {
      if (hardDelete) {
        // Сначала очищаем ссылки на сотрудника в других таблицах
        // 1. Очистить stages.assigned_to
        await supabase
          .from('crm_stages')
          .update({ assigned_to: null })
          .eq('assigned_to', id);

        // 2. Очистить tasks.assignee_id
        await supabase
          .from('operations_general_tasks')
          .update({ assignee_id: null })
          .eq('assignee_id', id);

        // 3. Удалить записи из deal_participants
        await supabase
          .from('crm_deal_participants')
          .delete()
          .eq('employee_id', id);

        // 4. Теперь можно удалить сотрудника
        const { error } = await supabase
          .from('core_employees')
          .delete()
          .eq('id', id);
        if (error) throw error;
      } else {
        // Soft delete
        const { error } = await supabase
          .from('core_employees')
          .update({
            is_deleted: true,
            deleted_at: new Date().toISOString(),
            status: 'fired'
          })
          .eq('id', id);
        if (error) throw error;
      }

      await fetchEmployees();
      toast.success('Сотрудник удалён');
      return true;
    } catch (error) {
      console.error('Error deleting employee:', error);
      toast.error('Ошибка удаления: ' + (error.message || 'неизвестная ошибка'));
      return false;
    }
  };

  // Получить полное имя сотрудника
  const getFullName = (employee) => {
    if (!employee) return '';
    const parts = [employee.last_name, employee.first_name, employee.middle_name].filter(Boolean);
    return parts.length > 0 ? parts.join(' ') : employee.name || 'Без имени';
  };

  // Получить инициалы
  const getInitials = (employee) => {
    if (!employee) return '?';
    const first = employee.first_name?.[0] || employee.name?.[0] || '';
    const last = employee.last_name?.[0] || '';
    return (last + first).toUpperCase() || '?';
  };

  // Получить права сотрудника (по роли)
  const getEmployeePermissions = (employee) => {
    if (!employee) return null;
    return getRolePermissions(employee.role);
  };

  // Получить сотрудников по роли
  const getByRole = (role) => employees.filter(e => e.role === role && e.status === 'active');

  // Получить активных сотрудников
  const activeEmployees = employees.filter(e => e.status === 'active');

  // Получить сотрудника по ID
  const getById = (id) => employees.find(e => e.id === id);

  // Получить сотрудников по статусу
  const getByStatus = (status) => employees.filter(e => e.status === status);

  return {
    // State
    employees,
    activeEmployees,
    isLoading,
    isSaving,
    // Actions
    fetchEmployees,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    // Helpers
    getByRole,
    getById,
    getByStatus,
    getFullName,
    getInitials,
    getEmployeePermissions,
    // Constants
    ROLES,
    STATUSES,
    EMPTY_EMPLOYEE
  };
}
