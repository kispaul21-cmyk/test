import { useState, useEffect } from 'react';
import { X, User, Mail, Phone, Calendar, MessageCircle, Briefcase, Shield, Bell, Clock, Target, Percent, DollarSign, FileText, Check } from 'lucide-react';
import { ROLES, STATUSES, EMPTY_EMPLOYEE } from '../../hooks/useEmployees';
import { getRolePermissions, PERMISSION_GROUPS } from '../../constants/permissions';
import { CustomSelect } from '../common';

const EmployeeModal = ({ isOpen, onClose, employee, onSave, isSaving }) => {
  const [formData, setFormData] = useState(EMPTY_EMPLOYEE);
  const [activeTab, setActiveTab] = useState('basic');

  useEffect(() => {
    if (employee) {
      setFormData({ ...EMPTY_EMPLOYEE, ...employee });
    } else {
      setFormData(EMPTY_EMPLOYEE);
    }
    setActiveTab('basic');
  }, [employee, isOpen]);

  if (!isOpen) return null;

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = () => {
    onSave(formData);
  };

  const getRoleColor = (role) => ROLES[role]?.color || '#6B7280';
  const getStatusColor = (status) => STATUSES[status]?.color || '#6B7280';

  const permissions = getRolePermissions(formData.role);

  const tabs = [
    { id: 'basic', name: 'Основное', icon: User },
    { id: 'telegram', name: 'Telegram', icon: MessageCircle },
    { id: 'work', name: 'Работа', icon: Briefcase },
    { id: 'kpi', name: 'KPI', icon: Target },
    { id: 'permissions', name: 'Права', icon: Shield },
    { id: 'notifications', name: 'Уведомления', icon: Bell },
  ];

  // Получить полное имя
  const fullName = [formData.last_name, formData.first_name, formData.middle_name].filter(Boolean).join(' ') || 'Новый сотрудник';

  // Инициалы
  const initials = ((formData.last_name?.[0] || '') + (formData.first_name?.[0] || '')).toUpperCase() || '?';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center text-white text-xl font-bold"
            style={{ backgroundColor: getRoleColor(formData.role) }}
          >
            {initials}
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-slate-800">{fullName}</h2>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-sm text-gray-500">{formData.position || ROLES[formData.role]?.name}</span>
              <span
                className="text-xs px-2 py-0.5 rounded-full text-white"
                style={{ backgroundColor: getStatusColor(formData.status) }}
              >
                {STATUSES[formData.status]?.name}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition">
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 px-6 flex gap-1 overflow-x-auto">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <Icon size={16} />
                {tab.name}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Basic Tab */}
          {activeTab === 'basic' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Фамилия</label>
                  <input
                    type="text"
                    value={formData.last_name || ''}
                    onChange={(e) => handleChange('last_name', e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                    placeholder="Петров"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Имя *</label>
                  <input
                    type="text"
                    value={formData.first_name || ''}
                    onChange={(e) => handleChange('first_name', e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                    placeholder="Иван"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Отчество</label>
                  <input
                    type="text"
                    value={formData.middle_name || ''}
                    onChange={(e) => handleChange('middle_name', e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                    placeholder="Сергеевич"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    <Mail size={12} className="inline mr-1" />Email
                  </label>
                  <input
                    type="email"
                    value={formData.email || ''}
                    onChange={(e) => handleChange('email', e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                    placeholder="ivan@company.ru"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    <Phone size={12} className="inline mr-1" />Телефон
                  </label>
                  <input
                    type="tel"
                    value={formData.phone || ''}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                    placeholder="+7 999 123-45-67"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  <Calendar size={12} className="inline mr-1" />Дата рождения
                </label>
                <input
                  type="date"
                  value={formData.birth_date || ''}
                  onChange={(e) => handleChange('birth_date', e.target.value)}
                  className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}

          {/* Telegram Tab */}
          {activeTab === 'telegram' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Telegram Username</label>
                  <input
                    type="text"
                    value={formData.telegram_username || ''}
                    onChange={(e) => handleChange('telegram_username', e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                    placeholder="@ivan_petrov"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Telegram Chat ID</label>
                  <input
                    type="text"
                    value={formData.telegram_chat_id || ''}
                    onChange={(e) => handleChange('telegram_chat_id', e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                    placeholder="123456789"
                  />
                </div>
              </div>

              <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100">
                <input
                  type="checkbox"
                  checked={formData.telegram_notifications}
                  onChange={(e) => handleChange('telegram_notifications', e.target.checked)}
                  className="w-5 h-5 text-blue-600 rounded"
                />
                <span className="text-sm text-slate-700">Уведомления в Telegram включены</span>
              </label>

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-700">
                <strong>Подсказка:</strong> Chat ID можно получить через бота @userinfobot в Telegram
              </div>
            </div>
          )}

          {/* Work Tab */}
          {activeTab === 'work' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Должность</label>
                  <input
                    type="text"
                    value={formData.position || ''}
                    onChange={(e) => handleChange('position', e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                    placeholder="Менеджер по продажам"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Отдел</label>
                  <input
                    type="text"
                    value={formData.department || ''}
                    onChange={(e) => handleChange('department', e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                    placeholder="Продажи"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Роль в системе</label>
                  <CustomSelect
                    value={formData.role}
                    onChange={(value) => handleChange('role', value)}
                    options={Object.entries(ROLES).map(([key, { name, color }]) => ({
                      value: key,
                      label: name,
                      color: color
                    }))}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Статус</label>
                  <CustomSelect
                    value={formData.status}
                    onChange={(value) => handleChange('status', value)}
                    options={Object.entries(STATUSES).map(([key, { name, color }]) => ({
                      value: key,
                      label: name,
                      color: color
                    }))}
                    className="w-full"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Дата приёма</label>
                  <input
                    type="date"
                    value={formData.hired_at || ''}
                    onChange={(e) => handleChange('hired_at', e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Часовой пояс</label>
                  <CustomSelect
                    value={formData.timezone}
                    onChange={(value) => handleChange('timezone', value)}
                    options={[
                      { value: 'Europe/Moscow', label: 'Москва (UTC+3)' },
                      { value: 'Europe/Kaliningrad', label: 'Калининград (UTC+2)' },
                      { value: 'Asia/Yekaterinburg', label: 'Екатеринбург (UTC+5)' },
                      { value: 'Asia/Novosibirsk', label: 'Новосибирск (UTC+7)' },
                      { value: 'Asia/Vladivostok', label: 'Владивосток (UTC+10)' }
                    ]}
                    className="w-full"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    <Clock size={12} className="inline mr-1" />Начало рабочего дня
                  </label>
                  <input
                    type="time"
                    value={formData.work_hours_start || '09:00'}
                    onChange={(e) => handleChange('work_hours_start', e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    <Clock size={12} className="inline mr-1" />Конец рабочего дня
                  </label>
                  <input
                    type="time"
                    value={formData.work_hours_end || '18:00'}
                    onChange={(e) => handleChange('work_hours_end', e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* KPI Tab */}
          {activeTab === 'kpi' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    <Target size={12} className="inline mr-1" />Макс. активных сделок
                  </label>
                  <input
                    type="number"
                    value={formData.max_active_deals || 10}
                    onChange={(e) => handleChange('max_active_deals', parseInt(e.target.value) || 10)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                    min="1"
                    max="100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    <DollarSign size={12} className="inline mr-1" />План продаж (мес.)
                  </label>
                  <input
                    type="number"
                    value={formData.sales_plan_monthly || ''}
                    onChange={(e) => handleChange('sales_plan_monthly', e.target.value ? parseFloat(e.target.value) : null)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                    placeholder="1000000"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    <Percent size={12} className="inline mr-1" />Комиссия (%)
                  </label>
                  <input
                    type="number"
                    value={formData.commission_percent || ''}
                    onChange={(e) => handleChange('commission_percent', e.target.value ? parseFloat(e.target.value) : null)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                    placeholder="5"
                    step="0.1"
                    min="0"
                    max="100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    <DollarSign size={12} className="inline mr-1" />Оклад
                  </label>
                  <input
                    type="number"
                    value={formData.salary || ''}
                    onChange={(e) => handleChange('salary', e.target.value ? parseFloat(e.target.value) : null)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                    placeholder="50000"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  <FileText size={12} className="inline mr-1" />Заметки
                </label>
                <textarea
                  value={formData.notes || ''}
                  onChange={(e) => handleChange('notes', e.target.value)}
                  className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-blue-500 resize-none"
                  rows={4}
                  placeholder="Дополнительная информация о сотруднике..."
                />
              </div>
            </div>
          )}

          {/* Permissions Tab */}
          {activeTab === 'permissions' && (
            <div className="space-y-4">
              <div
                className="p-4 rounded-xl text-white font-medium"
                style={{ backgroundColor: getRoleColor(formData.role) }}
              >
                <Shield size={20} className="inline mr-2" />
                Права наследуются от роли: {ROLES[formData.role]?.name}
              </div>

              <div className="space-y-3">
                {Object.entries(PERMISSION_GROUPS).map(([groupKey, group]) => (
                  <div key={groupKey} className="border border-gray-200 rounded-xl overflow-hidden">
                    <div className="bg-gray-50 px-4 py-2 font-medium text-slate-700 text-sm">
                      {group.label}
                    </div>
                    <div className="p-3 flex flex-wrap gap-2">
                      {Object.entries(group.permissions).map(([permKey, perm]) => {
                        const hasPermission = permissions?.[groupKey]?.[permKey];
                        return (
                          <span
                            key={permKey}
                            title={perm.description}
                            className={`text-xs px-2 py-1 rounded-full flex items-center gap-1 ${
                              hasPermission
                                ? 'bg-green-100 text-green-700'
                                : 'bg-gray-100 text-gray-400'
                            }`}
                          >
                            {hasPermission ? <Check size={12} /> : null}
                            {perm.label}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="text-sm text-gray-500">
                Чтобы изменить права роли, перейдите в <strong>Настройки &rarr; Права доступа</strong>
              </div>
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <div className="space-y-4">
              <label className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100">
                <input
                  type="checkbox"
                  checked={formData.email_notifications}
                  onChange={(e) => handleChange('email_notifications', e.target.checked)}
                  className="w-5 h-5 text-blue-600 rounded"
                />
                <div>
                  <span className="font-medium text-slate-700">Email уведомления</span>
                  <p className="text-xs text-gray-500">Получать уведомления на email</p>
                </div>
              </label>

              <label className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100">
                <input
                  type="checkbox"
                  checked={formData.telegram_notifications}
                  onChange={(e) => handleChange('telegram_notifications', e.target.checked)}
                  className="w-5 h-5 text-blue-600 rounded"
                />
                <div>
                  <span className="font-medium text-slate-700">Telegram уведомления</span>
                  <p className="text-xs text-gray-500">Получать уведомления в Telegram</p>
                </div>
              </label>

              <div className="border-t border-gray-200 pt-4">
                <label className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100">
                  <input
                    type="checkbox"
                    checked={formData.daily_report}
                    onChange={(e) => handleChange('daily_report', e.target.checked)}
                    className="w-5 h-5 text-blue-600 rounded"
                  />
                  <div className="flex-1">
                    <span className="font-medium text-slate-700">Ежедневный отчёт</span>
                    <p className="text-xs text-gray-500">Получать сводку по задачам и сделкам</p>
                  </div>
                  <input
                    type="time"
                    value={formData.daily_report_time || '09:00'}
                    onChange={(e) => handleChange('daily_report_time', e.target.value)}
                    className="p-2 bg-white border border-gray-200 rounded-lg text-sm"
                    disabled={!formData.daily_report}
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-2.5 text-gray-600 hover:bg-gray-100 rounded-lg transition font-medium"
          >
            Отмена
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSaving || !formData.first_name?.trim()}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white rounded-lg transition font-medium"
          >
            {isSaving ? 'Сохранение...' : (employee?.id ? 'Сохранить' : 'Создать')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EmployeeModal;
