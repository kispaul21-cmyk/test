import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { STAGE_ICON_CATEGORIES, getIconByName } from '../../constants/stageIcons';

/**
 * Компонент выбора иконки для этапа воронки
 *
 * @param {string} value - текущее название иконки
 * @param {string} color - цвет этапа (для превью)
 * @param {function} onChange - callback при выборе иконки
 */
const IconPicker = ({ value = 'Target', color = '#6B7280', onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const dropdownRef = useRef(null);

  // Закрытие при клике вне компонента
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Текущая иконка
  const CurrentIcon = getIconByName(value);

  // Фильтрация иконок
  const getFilteredIcons = () => {
    let icons = [];

    if (activeCategory === 'all') {
      icons = STAGE_ICON_CATEGORIES.flatMap(cat =>
        cat.icons.map(icon => ({ name: icon, category: cat.name }))
      );
    } else {
      const category = STAGE_ICON_CATEGORIES.find(cat => cat.id === activeCategory);
      if (category) {
        icons = category.icons.map(icon => ({ name: icon, category: category.name }));
      }
    }

    // Удаляем дубликаты
    const seen = new Set();
    icons = icons.filter(icon => {
      if (seen.has(icon.name)) return false;
      seen.add(icon.name);
      return true;
    });

    // Поиск
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      icons = icons.filter(icon => icon.name.toLowerCase().includes(query));
    }

    return icons;
  };

  const filteredIcons = getFilteredIcons();

  const handleSelect = (iconName) => {
    onChange(iconName);
    setIsOpen(false);
    setSearchQuery('');
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Кнопка выбора */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-10 h-10 rounded-lg border-2 border-gray-200 flex items-center justify-center hover:border-blue-400 hover:bg-blue-50 transition-all"
        title="Выбрать иконку"
      >
        <CurrentIcon size={20} style={{ color }} />
      </button>

      {/* Выпадающее меню */}
      {isOpen && (
        <div className="absolute left-0 top-12 z-50 w-80 bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden">
          {/* Поиск */}
          <div className="p-3 border-b border-gray-100">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск иконки..."
                className="w-full pl-9 pr-8 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-blue-400"
                autoFocus
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          {/* Категории */}
          <div className="p-2 border-b border-gray-100 flex gap-1 flex-wrap">
            <button
              onClick={() => setActiveCategory('all')}
              className={`px-2 py-1 text-xs rounded-md transition-colors ${
                activeCategory === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Все
            </button>
            {STAGE_ICON_CATEGORIES.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-2 py-1 text-xs rounded-md transition-colors ${
                  activeCategory === cat.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Сетка иконок */}
          <div className="p-3 max-h-64 overflow-y-auto">
            {filteredIcons.length === 0 ? (
              <div className="text-center text-gray-400 py-4 text-sm">
                Иконки не найдены
              </div>
            ) : (
              <div className="grid grid-cols-6 gap-1">
                {filteredIcons.map(({ name }) => {
                  const Icon = getIconByName(name);
                  const isSelected = value === name;
                  return (
                    <button
                      key={name}
                      onClick={() => handleSelect(name)}
                      className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${
                        isSelected
                          ? 'bg-blue-100 ring-2 ring-blue-500'
                          : 'hover:bg-gray-100'
                      }`}
                      title={name}
                    >
                      <Icon
                        size={20}
                        style={{ color: isSelected ? color : '#6B7280' }}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Текущий выбор */}
          <div className="p-3 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CurrentIcon size={18} style={{ color }} />
              <span className="text-sm text-gray-600">{value}</span>
            </div>
            <span className="text-xs text-gray-400">{filteredIcons.length} иконок</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default IconPicker;
