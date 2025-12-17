import React, { useState } from 'react';
import { Plus } from 'lucide-react';

const avatarColors = [
  'bg-blue-500', 'bg-emerald-500', 'bg-purple-500',
  'bg-amber-500', 'bg-rose-500', 'bg-cyan-500'
];

/**
 * Универсальный компонент для отображения участников с кнопкой добавления
 * Используется в: CrmChat header, TasksTab (свёрнутая и развёрнутая карточка)
 */
const ParticipantsRow = ({
  participants = [],           // Массив участников [{id, employee: {id, first_name, last_name, avatar_url}, role, name}]
  employees = [],              // Список сотрудников для добавления
  onAdd,                       // (employeeId) => Promise - callback добавления
  onRemove,                    // (employeeId) => Promise - callback удаления (опционально)
  size = 'sm',                 // 'sm' | 'md' | 'lg' - размер аватарок
  maxDisplay = 3,              // Сколько показывать до "+N"
  showLabel = false,           // Показывать "Участники:" слева
  showCount = false,           // Показывать число справа
  showAddButton = true,        // Показывать кнопку "+"
  showEmptyText = false,       // Показывать "Нет участников" если пусто
  className = '',              // Дополнительные классы
}) => {
  const [showPicker, setShowPicker] = useState(false);

  const sizeClasses = {
    sm: { avatar: 'w-5 h-5', text: 'text-[9px]', button: 'w-5 h-5', icon: 10, border: 'border' },
    md: { avatar: 'w-8 h-8', text: 'text-xs', button: 'w-8 h-8', icon: 14, border: 'border-2' },
    lg: { avatar: 'w-9 h-9', text: 'text-xs', button: 'w-9 h-9', icon: 16, border: 'border-2' },
  };
  const s = sizeClasses[size] || sizeClasses.sm;

  // Фильтруем сотрудников, которых ещё нет в участниках
  const availableEmployees = employees.filter(
    emp => !participants.some(p => p.employee?.id === emp.id)
  );

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {showLabel && <span className="text-xs text-gray-400">Участники:</span>}

      <div className="flex items-center -space-x-1.5">
        {participants.slice(0, maxDisplay).map((p, idx) => {
          const emp = p.employee;
          // Поддержка разных форматов данных (deal_participants vs task_participants)
          const name = emp
            ? `${emp.first_name || ''} ${emp.last_name || ''}`.trim()
            : p.name || '?';
          const initial = emp?.first_name?.[0]?.toUpperCase() || name?.[0]?.toUpperCase() || '?';
          const avatarUrl = emp?.avatar_url;

          return avatarUrl ? (
            <img
              key={p.id}
              src={avatarUrl}
              alt={name}
              className={`${s.avatar} rounded-full ${s.border} border-white object-cover shadow-sm`}
              title={name}
            />
          ) : (
            <div
              key={p.id}
              className={`${s.avatar} rounded-full ${avatarColors[idx % avatarColors.length]} text-white ${s.text} font-bold flex items-center justify-center ${s.border} border-white shadow-sm`}
              title={name}
            >
              {initial}
            </div>
          );
        })}

        {participants.length > maxDisplay && (
          <div className={`${s.avatar} rounded-full bg-gray-200 text-gray-600 ${s.text} font-medium flex items-center justify-center ${s.border} border-white`}>
            +{participants.length - maxDisplay}
          </div>
        )}

        {/* Кнопка добавить */}
        {showAddButton && onAdd && (
          <div className="relative ml-1">
            <button
              onClick={(e) => { e.stopPropagation(); setShowPicker(!showPicker); }}
              className={`${s.button} rounded-full bg-gray-100 ${s.border} border-white flex items-center justify-center text-gray-400 hover:bg-blue-100 hover:text-blue-600 transition-colors`}
              title="Добавить участника"
            >
              <Plus size={s.icon} />
            </button>

            {showPicker && (
              <>
                <div className="fixed inset-0 z-40" onClick={(e) => { e.stopPropagation(); setShowPicker(false); }} />
                <div className="absolute left-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-50 min-w-[180px] py-1 max-h-48 overflow-y-auto">
                  {availableEmployees.length > 0 ? (
                    availableEmployees.map((emp, idx) => (
                      <button
                        key={emp.id}
                        onClick={async (e) => {
                          e.stopPropagation();
                          await onAdd(emp.id);
                          setShowPicker(false);
                        }}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-gray-50"
                      >
                        {emp.avatar_url ? (
                          <img src={emp.avatar_url} alt="" className="w-6 h-6 rounded-full object-cover" />
                        ) : (
                          <div className={`w-6 h-6 rounded-full ${avatarColors[idx % avatarColors.length]} text-white text-xs flex items-center justify-center`}>
                            {emp.first_name?.[0]?.toUpperCase() || '?'}
                          </div>
                        )}
                        <span className="text-sm text-gray-700">{emp.first_name} {emp.last_name || ''}</span>
                      </button>
                    ))
                  ) : (
                    <div className="px-3 py-2 text-xs text-gray-400 text-center">Все добавлены</div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {showCount && participants.length > 0 && (
        <span className="text-xs text-gray-500">{participants.length}</span>
      )}

      {showEmptyText && participants.length === 0 && (
        <span className="text-xs text-gray-400">Нет участников</span>
      )}
    </div>
  );
};

export default ParticipantsRow;
