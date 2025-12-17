import React, { useState, useRef, useEffect } from 'react';
import { DayPicker } from 'react-day-picker';
import { format, parse, isValid } from 'date-fns';
import { ru } from 'date-fns/locale';
import { Calendar, Clock, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';

const DateTimePicker = ({
  value,
  onChange,
  placeholder = 'Выберите дату',
  showTime = true,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState('12:00');
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0 });
  const containerRef = useRef(null);
  const buttonRef = useRef(null);

  // Парсим входное значение
  useEffect(() => {
    if (value) {
      const date = new Date(value);
      if (isValid(date)) {
        setSelectedDate(date);
        setSelectedTime(format(date, 'HH:mm'));
      }
    } else {
      setSelectedDate(null);
      setSelectedTime('12:00');
    }
  }, [value]);

  // Вычислить позицию dropdown
  const calculatePosition = () => {
    if (!buttonRef.current) return;

    const rect = buttonRef.current.getBoundingClientRect();
    const dropdownWidth = 260;
    const dropdownHeight = showTime ? 340 : 280;

    let left = rect.left;
    let top = rect.bottom + 8;

    // Проверяем выход за правый край
    if (left + dropdownWidth > window.innerWidth - 16) {
      left = window.innerWidth - dropdownWidth - 16;
    }

    // Проверяем выход за левый край
    if (left < 16) {
      left = 16;
    }

    // Проверяем выход за нижний край - открываем вверх
    if (top + dropdownHeight > window.innerHeight - 16) {
      top = rect.top - dropdownHeight - 8;
    }

    // Если и вверху не помещается, ставим максимально возможную позицию
    if (top < 16) {
      top = 16;
    }

    setDropdownPosition({ top, left });
  };

  // Пересчитать позицию при открытии
  useEffect(() => {
    if (isOpen) {
      calculatePosition();
      window.addEventListener('resize', calculatePosition);
      window.addEventListener('scroll', calculatePosition, true);
      return () => {
        window.removeEventListener('resize', calculatePosition);
        window.removeEventListener('scroll', calculatePosition, true);
      };
    }
  }, [isOpen]);

  // Закрытие при клике вне
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        // Проверяем также клик на портале
        const portal = document.getElementById('datepicker-portal');
        if (portal && portal.contains(e.target)) return;
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Применить выбор
  const applySelection = (date, time) => {
    if (!date) {
      onChange(null);
      return;
    }
    const [hours, minutes] = time.split(':').map(Number);
    const newDate = new Date(date);
    newDate.setHours(hours, minutes, 0, 0);
    onChange(newDate.toISOString());
  };

  // Быстрые кнопки
  const quickButtons = [
    { label: 'Сегодня', days: 0 },
    { label: 'Завтра', days: 1 },
    { label: 'Через неделю', days: 7 },
  ];

  const handleQuickSelect = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    setSelectedDate(date);
    applySelection(date, selectedTime);
  };

  const handleDaySelect = (date) => {
    setSelectedDate(date);
    if (!showTime) {
      applySelection(date, '00:00');
      setIsOpen(false);
    }
  };

  const handleTimeChange = (e) => {
    setSelectedTime(e.target.value);
  };

  const handleApply = () => {
    applySelection(selectedDate, selectedTime);
    setIsOpen(false);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    setSelectedDate(null);
    setSelectedTime('12:00');
    onChange(null);
  };

  // Форматирование для отображения
  const displayValue = selectedDate
    ? showTime
      ? format(selectedDate, 'd MMM yyyy, HH:mm', { locale: ru })
      : format(selectedDate, 'd MMMM yyyy', { locale: ru })
    : null;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Кнопка-триггер */}
      <button
        ref={buttonRef}
        type="button"
        onClick={(e) => { e.stopPropagation(); setIsOpen(!isOpen); }}
        className={`
          flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all text-sm font-medium
          ${isOpen
            ? 'border-blue-500 ring-2 ring-blue-500/20 bg-white'
            : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
          }
          ${selectedDate ? 'text-slate-700' : 'text-gray-400'}
          shadow-sm cursor-pointer
        `}
      >
        <Calendar size={14} className={selectedDate ? 'text-blue-500' : 'text-gray-400'} />
        <span className="truncate max-w-[150px]">{displayValue || placeholder}</span>
        {selectedDate && (
          <X
            size={14}
            className="text-gray-400 hover:text-red-500 ml-1 flex-shrink-0"
            onClick={handleClear}
          />
        )}
      </button>

      {/* Выпадающий календарь через портал */}
      {isOpen && createPortal(
        <AnimatePresence>
          <motion.div
            id="datepicker-portal"
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="fixed bg-white rounded-xl shadow-2xl border border-gray-200"
            style={{
              top: dropdownPosition.top,
              left: dropdownPosition.left,
              zIndex: 9999,
              width: 260,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Быстрые кнопки */}
            <div className="flex gap-1 px-2 py-1.5 border-b border-gray-100 bg-gray-50">
              {quickButtons.map((btn) => (
                <button
                  key={btn.label}
                  onClick={() => handleQuickSelect(btn.days)}
                  className="flex-1 px-1.5 py-1 text-[11px] font-medium text-gray-600 hover:bg-white hover:text-blue-600 rounded transition-colors"
                >
                  {btn.label}
                </button>
              ))}
            </div>

            {/* Календарь */}
            <div className="px-1.5 py-1">
              <DayPicker
                mode="single"
                selected={selectedDate}
                onSelect={handleDaySelect}
                locale={ru}
                showOutsideDays
                components={{
                  IconLeft: () => <ChevronLeft size={14} />,
                  IconRight: () => <ChevronRight size={14} />,
                }}
              />
            </div>

            {/* Выбор времени + кнопка применить */}
            {showTime && (
              <div className="px-2 py-1.5 border-t border-gray-100 bg-gray-50 flex items-center gap-2">
                <Clock size={12} className="text-gray-400 flex-shrink-0" />
                <input
                  type="time"
                  value={selectedTime}
                  onChange={handleTimeChange}
                  className="w-20 px-1.5 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <button
                  onClick={handleApply}
                  disabled={!selectedDate}
                  className="flex-1 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white text-xs font-semibold rounded transition-colors"
                >
                  Применить
                </button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
};

export default DateTimePicker;
