import React, { useState, useEffect, useRef } from 'react';
import { X, Plus, Trash2, Calendar, User, FileText, CheckSquare, Loader, Briefcase, Flag, Search } from 'lucide-react';
import { CustomSelect } from '../common';

const TaskModal = ({
  isOpen,
  onClose,
  onSave,
  employees = [],  // Реальные сотрудники из базы
  deals = [],
  isSaving = false,
  lockedDealId = null, // Если передан - задача только для этой сделки, выбор типа скрыт
  lockedDealTitle = null // Название сделки для отображения
}) => {
  const [formData, setFormData] = useState({
    text: '',
    assignee: '',
    assignee_id: null, // ID сотрудника из employees
    due_date: '',
    description: '',
    subtasks: [],
    deal_id: null,
    priority: 'normal'
  });
  const [newSubtask, setNewSubtask] = useState('');

  // Task type: 'general' or 'deal'
  // Если lockedDealId - сразу 'deal'
  const [taskType, setTaskType] = useState(lockedDealId ? 'deal' : 'general');

  // Deal search
  const [dealSearch, setDealSearch] = useState('');
  const [showDealDropdown, setShowDealDropdown] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState(null);
  const dealInputRef = useRef(null);

  // Filter deals by search
  const filteredDeals = deals.filter(deal =>
    deal.title?.toLowerCase().includes(dealSearch.toLowerCase())
  );

  // Reset form when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen]);

  const resetForm = () => {
    setFormData({
      text: '',
      assignee: '',
      assignee_id: null,
      due_date: '',
      description: '',
      subtasks: [],
      deal_id: null,
      priority: 'normal'
    });
    setNewSubtask('');
    setTaskType(lockedDealId ? 'deal' : 'general');
    setDealSearch('');
    setSelectedDeal(null);
    setShowDealDropdown(false);
  };

  if (!isOpen) return null;

  const handleSave = () => {
    if (!formData.text.trim()) return;

    // For deal tasks, require deal selection (unless lockedDealId)
    if (taskType === 'deal' && !lockedDealId && !selectedDeal) return;

    const taskData = {
      ...formData,
      deal_id: lockedDealId || (taskType === 'deal' ? selectedDeal?.id : null)
    };

    onSave(taskData);
    resetForm();
  };

  const addSubtask = () => {
    if (newSubtask.trim()) {
      setFormData({
        ...formData,
        subtasks: [...formData.subtasks, { text: newSubtask.trim(), is_done: false }]
      });
      setNewSubtask('');
    }
  };

  const removeSubtask = (index) => {
    setFormData({
      ...formData,
      subtasks: formData.subtasks.filter((_, i) => i !== index)
    });
  };

  const handleSelectDeal = (deal) => {
    setSelectedDeal(deal);
    setDealSearch(deal.title);
    setShowDealDropdown(false);
  };

  const clearDeal = () => {
    setSelectedDeal(null);
    setDealSearch('');
  };

  const isValid = formData.text.trim() && (taskType === 'general' || lockedDealId || selectedDeal);

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 flex justify-between items-center flex-shrink-0">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <CheckSquare size={20} className="text-blue-600" />
            Новая задача
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white hover:shadow-sm rounded-full text-gray-400 hover:text-gray-600 transition"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* Индикатор привязки к сделке - показывается если lockedDealId */}
          {lockedDealId && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
              <div className="flex items-center gap-2 text-blue-700">
                <Briefcase size={18} />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-blue-500 mb-0.5">
                    Задача для сделки
                  </div>
                  <div className="font-semibold">
                    {lockedDealTitle || `Сделка #${lockedDealId}`}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Task Type Selector - скрыт если lockedDealId */}
          {!lockedDealId && (
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
                Тип задачи
              </label>
              <div className="grid grid-cols-2 gap-3">
                {/* General Task */}
                <button
                  type="button"
                  onClick={() => {
                    setTaskType('general');
                    setSelectedDeal(null);
                    setDealSearch('');
                  }}
                  className={`p-4 rounded-xl border-2 transition-all text-left ${
                    taskType === 'general'
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300 bg-white'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-2 ${
                    taskType === 'general' ? 'bg-blue-500' : 'bg-gray-100'
                  }`}>
                    <CheckSquare size={20} className={taskType === 'general' ? 'text-white' : 'text-gray-500'} />
                  </div>
                  <div className={`font-semibold ${taskType === 'general' ? 'text-blue-700' : 'text-gray-700'}`}>
                    Общая задача
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    Без привязки к сделке
                  </div>
                </button>

                {/* Deal Task */}
                <button
                  type="button"
                  onClick={() => setTaskType('deal')}
                  className={`p-4 rounded-xl border-2 transition-all text-left ${
                    taskType === 'deal'
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300 bg-white'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-2 ${
                    taskType === 'deal' ? 'bg-blue-500' : 'bg-gray-100'
                  }`}>
                    <Briefcase size={20} className={taskType === 'deal' ? 'text-white' : 'text-gray-500'} />
                  </div>
                  <div className={`font-semibold ${taskType === 'deal' ? 'text-blue-700' : 'text-gray-700'}`}>
                    Задача по сделке
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    Привязана к сделке
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Deal Selection (only for deal tasks, and not when lockedDealId) */}
          {taskType === 'deal' && !lockedDealId && (
            <div className="relative">
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
                <Briefcase size={12} className="inline mr-1" />
                Выберите сделку *
              </label>
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  ref={dealInputRef}
                  type="text"
                  value={dealSearch}
                  onChange={(e) => {
                    setDealSearch(e.target.value);
                    setShowDealDropdown(true);
                    if (!e.target.value) setSelectedDeal(null);
                  }}
                  onFocus={() => setShowDealDropdown(true)}
                  placeholder="Начните вводить название сделки..."
                  className={`w-full pl-10 pr-10 py-3 border rounded-xl outline-none transition text-sm ${
                    selectedDeal
                      ? 'bg-green-50 border-green-300 text-green-800'
                      : 'bg-blue-50 border-blue-100 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20'
                  }`}
                />
                {selectedDeal && (
                  <button
                    onClick={clearDeal}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              {/* Deal Dropdown */}
              {showDealDropdown && !selectedDeal && dealSearch && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                  {filteredDeals.length === 0 ? (
                    <div className="p-3 text-sm text-gray-500 text-center">
                      Сделки не найдены
                    </div>
                  ) : (
                    filteredDeals.slice(0, 10).map(deal => (
                      <button
                        key={deal.id}
                        onClick={() => handleSelectDeal(deal)}
                        className="w-full px-4 py-2.5 text-left hover:bg-blue-50 transition flex items-center gap-2 border-b border-gray-100 last:border-0"
                      >
                        <Briefcase size={14} className="text-blue-500 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-800 truncate">
                            {deal.title}
                          </div>
                          {deal.amount && (
                            <div className="text-xs text-gray-500">
                              {new Intl.NumberFormat('ru-RU').format(deal.amount)} ₽
                            </div>
                          )}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}

              {/* Selected deal badge */}
              {selectedDeal && (
                <div className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 bg-green-100 text-green-700 rounded-lg text-sm">
                  <Briefcase size={14} />
                  <span className="font-medium">{selectedDeal.title}</span>
                </div>
              )}
            </div>
          )}

          {/* Task Name */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
              Название задачи *
            </label>
            <input
              type="text"
              value={formData.text}
              onChange={(e) => setFormData({ ...formData, text: e.target.value })}
              placeholder="Что нужно сделать?"
              className="w-full px-4 py-3 bg-blue-50 border border-blue-100 rounded-xl outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 transition text-sm font-medium text-slate-800"
              autoFocus={taskType === 'general'}
            />
          </div>

          {/* Priority */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
              <Flag size={12} className="inline mr-1" />
              Приоритет
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, priority: 'normal' })}
                className={`flex-1 py-2.5 px-4 rounded-xl border-2 transition-all font-medium text-sm ${
                  formData.priority === 'normal'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-200 hover:border-gray-300 text-gray-600'
                }`}
              >
                Обычный
              </button>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, priority: 'high' })}
                className={`flex-1 py-2.5 px-4 rounded-xl border-2 transition-all font-medium text-sm flex items-center justify-center gap-2 ${
                  formData.priority === 'high'
                    ? 'border-red-500 bg-red-50 text-red-700'
                    : 'border-gray-200 hover:border-gray-300 text-gray-600'
                }`}
              >
                <Flag size={14} className={formData.priority === 'high' ? 'text-red-500' : ''} />
                Высокий
              </button>
            </div>
          </div>

          {/* Assignee and Due Date */}
          <div className="grid grid-cols-2 gap-4">
            {/* Assignee */}
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
                <User size={12} className="inline mr-1" />
                Исполнитель
              </label>
              <CustomSelect
                value={formData.assignee_id || ''}
                onChange={(value) => {
                  if (!value) {
                    setFormData({ ...formData, assignee: '', assignee_id: null });
                  } else {
                    const emp = employees.find(e => String(e.id) === String(value));
                    if (emp) {
                      const name = `${emp.first_name} ${emp.last_name || ''}`.trim();
                      setFormData({ ...formData, assignee: name, assignee_id: emp.id });
                    }
                  }
                }}
                options={[
                  { value: '', label: 'Не назначен' },
                  ...employees.filter(e => e.status === 'active').map(emp => ({
                    value: emp.id,
                    label: `${emp.first_name} ${emp.last_name || ''}${emp.position ? ` (${emp.position})` : ''}`
                  }))
                ]}
                placeholder="Выберите исполнителя"
                searchable={employees.length > 5}
                className="w-full"
              />
            </div>

            {/* Due Date */}
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
                <Calendar size={12} className="inline mr-1" />
                Срок выполнения
              </label>
              <input
                type="date"
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                className="w-full px-4 py-3 bg-blue-50 border border-blue-100 rounded-xl outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 transition text-sm text-slate-700"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
              <FileText size={12} className="inline mr-1" />
              Описание
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Подробное описание задачи..."
              rows={3}
              className="w-full px-4 py-3 bg-blue-50 border border-blue-100 rounded-xl outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 transition text-sm text-slate-700 resize-none"
            />
          </div>

          {/* Checklist */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
              <CheckSquare size={12} className="inline mr-1" />
              Чеклист (подзадачи)
            </label>

            {/* Subtasks list */}
            {formData.subtasks.length > 0 && (
              <div className="mb-3 space-y-2">
                {formData.subtasks.map((subtask, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg group"
                  >
                    <CheckSquare size={14} className="text-gray-400" />
                    <span className="flex-1 text-sm text-slate-700">{subtask.text}</span>
                    <button
                      onClick={() => removeSubtask(index)}
                      className="p-1 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Add subtask */}
            <div className="flex gap-2">
              <input
                type="text"
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && addSubtask()}
                placeholder="Добавить пункт чеклиста..."
                className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-lg outline-none focus:border-blue-500 transition text-sm"
              />
              <button
                onClick={addSubtask}
                disabled={!newSubtask.trim()}
                className="px-3 py-2 bg-gray-100 hover:bg-gray-200 disabled:bg-gray-50 disabled:text-gray-300 text-gray-600 rounded-lg transition"
              >
                <Plus size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-t border-gray-200 flex justify-end gap-3 flex-shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2.5 text-gray-600 font-semibold hover:bg-white rounded-xl transition"
          >
            Отмена
          </button>
          <button
            onClick={handleSave}
            disabled={!isValid || isSaving}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-xl font-semibold shadow-lg shadow-blue-600/30 transition flex items-center gap-2"
          >
            {isSaving && <Loader size={16} className="animate-spin" />}
            {isSaving ? 'Создание...' : 'Создать задачу'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TaskModal;
