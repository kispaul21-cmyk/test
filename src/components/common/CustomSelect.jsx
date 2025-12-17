import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';

const CustomSelect = ({
  value,
  onChange,
  options = [], // [{ value: '', label: '', icon?: Component, color?: string }]
  placeholder = 'Выберите...',
  className = '',
  size = 'md', // 'sm' | 'md' | 'lg'
  disabled = false,
  searchable = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0, width: 0 });
  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const searchRef = useRef(null);

  // Найти выбранную опцию
  const selectedOption = options.find(opt => opt.value === value);

  // Фильтрация по поиску
  const filteredOptions = searchable && search
    ? options.filter(opt => opt.label.toLowerCase().includes(search.toLowerCase()))
    : options;

  // Вычислить позицию dropdown
  const calculatePosition = () => {
    if (!buttonRef.current) return;

    const rect = buttonRef.current.getBoundingClientRect();
    const dropdownHeight = Math.min(filteredOptions.length * 44 + (searchable ? 52 : 8), 320);

    let top = rect.bottom + 4;
    let left = rect.left;

    // Проверяем выход за нижний край
    if (top + dropdownHeight > window.innerHeight - 16) {
      top = rect.top - dropdownHeight - 4;
    }

    // Проверяем выход за верхний край
    if (top < 16) {
      top = 16;
    }

    setDropdownPosition({ top, left, width: rect.width });
  };

  // Пересчитать позицию при открытии
  useEffect(() => {
    if (isOpen) {
      calculatePosition();
      window.addEventListener('resize', calculatePosition);
      window.addEventListener('scroll', calculatePosition, true);

      // Фокус на поиск
      if (searchable && searchRef.current) {
        setTimeout(() => searchRef.current?.focus(), 50);
      }

      return () => {
        window.removeEventListener('resize', calculatePosition);
        window.removeEventListener('scroll', calculatePosition, true);
      };
    }
  }, [isOpen, filteredOptions.length]);

  // Закрытие при клике вне
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        const portal = document.getElementById('select-portal');
        if (portal && portal.contains(e.target)) return;
        setIsOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Выбор опции
  const handleSelect = (optionValue) => {
    onChange(optionValue);
    setIsOpen(false);
    setSearch('');
  };

  // Размеры (увеличены для соответствия нативным select)
  const sizeStyles = {
    sm: 'px-3 py-2 text-sm',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-4 py-3 text-base',
  };

  const iconSizes = {
    sm: 14,
    md: 16,
    lg: 18,
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Кнопка-триггер */}
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`
          flex items-center justify-between gap-2 w-full rounded-lg border transition-all font-medium
          ${sizeStyles[size]}
          ${isOpen
            ? 'border-blue-500 ring-2 ring-blue-500/20 bg-white'
            : 'border-gray-200 bg-white hover:border-gray-300'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed bg-gray-50' : 'cursor-pointer'}
          ${selectedOption ? 'text-slate-700' : 'text-gray-400'}
        `}
      >
        <span className="flex items-center gap-2 truncate">
          {selectedOption?.icon && (
            <selectedOption.icon size={iconSizes[size]} style={{ color: selectedOption.color }} />
          )}
          {selectedOption?.color && !selectedOption.icon && (
            <span
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: selectedOption.color }}
            />
          )}
          <span className="truncate">{selectedOption?.label || placeholder}</span>
        </span>
        <ChevronDown
          size={iconSizes[size]}
          className={`text-gray-400 transition-transform flex-shrink-0 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Выпадающий список через портал */}
      {isOpen && createPortal(
        <AnimatePresence>
          <motion.div
            id="select-portal"
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.12 }}
            className="fixed bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden"
            style={{
              top: dropdownPosition.top,
              left: dropdownPosition.left,
              width: Math.max(dropdownPosition.width, 200),
              minWidth: 200,
              zIndex: 9999,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Поиск */}
            {searchable && (
              <div className="p-2 border-b border-gray-100">
                <input
                  ref={searchRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Поиск..."
                  className="w-full px-2 py-1.5 text-sm border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            )}

            {/* Опции */}
            <div className="max-h-56 overflow-y-auto py-1">
              {filteredOptions.length === 0 ? (
                <div className="px-3 py-2 text-sm text-gray-400 text-center">
                  Ничего не найдено
                </div>
              ) : (
                filteredOptions.map((option) => (
                  <div
                    key={option.value}
                    onClick={() => handleSelect(option.value)}
                    className={`
                      flex items-center gap-2 px-4 py-2.5 cursor-pointer transition-colors
                      ${option.value === value
                        ? 'bg-blue-50 text-blue-700'
                        : 'hover:bg-gray-50 text-gray-700'
                      }
                    `}
                  >
                    {option.icon && (
                      <option.icon size={16} style={{ color: option.color }} />
                    )}
                    {option.color && !option.icon && (
                      <span
                        className="w-3.5 h-3.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: option.color }}
                      />
                    )}
                    <span className="flex-1 text-sm truncate">{option.label}</span>
                    {option.value === value && (
                      <Check size={16} className="text-blue-600 flex-shrink-0" />
                    )}
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
};

export default CustomSelect;
