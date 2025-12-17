import { useState, useEffect } from 'react';
import { X, Palette, Type, Layout, RotateCcw, Save, Eye, EyeOff } from 'lucide-react';

// Дефолтная тема
const DEFAULT_THEME = {
  // Основные цвета
  primaryColor: '#3b82f6',      // blue-500
  primaryHover: '#2563eb',      // blue-600
  accentColor: '#8b5cf6',       // violet-500
  successColor: '#22c55e',      // green-500
  warningColor: '#f59e0b',      // amber-500
  dangerColor: '#ef4444',       // red-500

  // Фон
  bgPrimary: '#f8fafc',         // slate-50
  bgSecondary: '#ffffff',       // white
  bgSidebar: '#0f172a',         // slate-900

  // Текст
  textPrimary: '#1e293b',       // slate-800
  textSecondary: '#64748b',     // slate-500
  textMuted: '#94a3b8',         // slate-400

  // Границы
  borderColor: '#e2e8f0',       // slate-200

  // Размеры
  borderRadius: '8',            // px
  fontSize: '14',               // px
  sidebarWidth: '256',          // px
};

// Применить тему к CSS переменным
const applyTheme = (theme) => {
  const root = document.documentElement;
  Object.entries(theme).forEach(([key, value]) => {
    // Конвертируем camelCase в kebab-case
    const cssVar = `--theme-${key.replace(/([A-Z])/g, '-$1').toLowerCase()}`;
    // Добавляем px для размеров
    const needsPx = ['borderRadius', 'fontSize', 'sidebarWidth'].includes(key);
    root.style.setProperty(cssVar, needsPx ? `${value}px` : value);
  });
};

// Загрузить тему из localStorage
const loadTheme = () => {
  try {
    const saved = localStorage.getItem('crmTheme');
    return saved ? { ...DEFAULT_THEME, ...JSON.parse(saved) } : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
};

// Сохранить тему в localStorage
const saveTheme = (theme) => {
  localStorage.setItem('crmTheme', JSON.stringify(theme));
};

const ThemeCustomizer = ({ isOpen, onClose }) => {
  const [theme, setTheme] = useState(loadTheme);
  const [previewMode, setPreviewMode] = useState(true);
  const [activeTab, setActiveTab] = useState('colors');

  // Применить тему при изменении
  useEffect(() => {
    if (previewMode) {
      applyTheme(theme);
    }
  }, [theme, previewMode]);

  // Загрузить тему при монтировании
  useEffect(() => {
    const savedTheme = loadTheme();
    setTheme(savedTheme);
    applyTheme(savedTheme);
  }, []);

  const handleChange = (key, value) => {
    setTheme(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    saveTheme(theme);
    applyTheme(theme);
  };

  const handleReset = () => {
    setTheme(DEFAULT_THEME);
    applyTheme(DEFAULT_THEME);
    localStorage.removeItem('crmTheme');
  };

  if (!isOpen) return null;

  const tabs = [
    { id: 'colors', label: 'Цвета', icon: Palette },
    { id: 'typography', label: 'Текст', icon: Type },
    { id: 'layout', label: 'Разметка', icon: Layout },
  ];

  return (
    <div className="fixed inset-y-0 right-0 w-80 bg-white shadow-2xl z-50 flex flex-col border-l border-gray-200">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Palette size={20} className="text-violet-500" />
          <h2 className="font-semibold text-slate-800">Кастомизация</h2>
        </div>
        <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg transition">
          <X size={18} className="text-gray-500" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-3 text-sm font-medium transition flex items-center justify-center gap-1.5 ${
              activeTab === tab.id
                ? 'text-violet-600 border-b-2 border-violet-600 bg-violet-50/50'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            <tab.icon size={14} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === 'colors' && (
          <>
            <ColorSection title="Основные">
              <ColorPicker label="Основной" value={theme.primaryColor} onChange={v => handleChange('primaryColor', v)} />
              <ColorPicker label="Акцент" value={theme.accentColor} onChange={v => handleChange('accentColor', v)} />
              <ColorPicker label="Успех" value={theme.successColor} onChange={v => handleChange('successColor', v)} />
              <ColorPicker label="Внимание" value={theme.warningColor} onChange={v => handleChange('warningColor', v)} />
              <ColorPicker label="Ошибка" value={theme.dangerColor} onChange={v => handleChange('dangerColor', v)} />
            </ColorSection>

            <ColorSection title="Фон">
              <ColorPicker label="Основной фон" value={theme.bgPrimary} onChange={v => handleChange('bgPrimary', v)} />
              <ColorPicker label="Карточки" value={theme.bgSecondary} onChange={v => handleChange('bgSecondary', v)} />
              <ColorPicker label="Сайдбар" value={theme.bgSidebar} onChange={v => handleChange('bgSidebar', v)} />
            </ColorSection>

            <ColorSection title="Текст">
              <ColorPicker label="Основной" value={theme.textPrimary} onChange={v => handleChange('textPrimary', v)} />
              <ColorPicker label="Вторичный" value={theme.textSecondary} onChange={v => handleChange('textSecondary', v)} />
              <ColorPicker label="Приглушённый" value={theme.textMuted} onChange={v => handleChange('textMuted', v)} />
            </ColorSection>

            <ColorSection title="Границы">
              <ColorPicker label="Цвет границ" value={theme.borderColor} onChange={v => handleChange('borderColor', v)} />
            </ColorSection>
          </>
        )}

        {activeTab === 'typography' && (
          <>
            <div className="space-y-3">
              <label className="block">
                <span className="text-sm font-medium text-gray-700">Размер шрифта</span>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="range"
                    min="12"
                    max="18"
                    value={theme.fontSize}
                    onChange={e => handleChange('fontSize', e.target.value)}
                    className="flex-1"
                  />
                  <span className="text-sm text-gray-500 w-10">{theme.fontSize}px</span>
                </div>
              </label>

              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-gray-600" style={{ fontSize: `${theme.fontSize}px` }}>
                  Пример текста с выбранным размером шрифта. Так будет выглядеть основной текст в приложении.
                </p>
              </div>
            </div>
          </>
        )}

        {activeTab === 'layout' && (
          <>
            <div className="space-y-3">
              <label className="block">
                <span className="text-sm font-medium text-gray-700">Скругление углов</span>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="range"
                    min="0"
                    max="16"
                    value={theme.borderRadius}
                    onChange={e => handleChange('borderRadius', e.target.value)}
                    className="flex-1"
                  />
                  <span className="text-sm text-gray-500 w-10">{theme.borderRadius}px</span>
                </div>
              </label>

              <div className="flex gap-2">
                {[0, 4, 8, 12, 16].map(r => (
                  <button
                    key={r}
                    onClick={() => handleChange('borderRadius', String(r))}
                    className={`w-12 h-12 border-2 transition ${
                      theme.borderRadius === String(r) ? 'border-violet-500' : 'border-gray-200'
                    }`}
                    style={{
                      borderRadius: `${r}px`,
                      backgroundColor: theme.primaryColor
                    }}
                  />
                ))}
              </div>

              <label className="block mt-4">
                <span className="text-sm font-medium text-gray-700">Ширина сайдбара</span>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="range"
                    min="200"
                    max="320"
                    step="8"
                    value={theme.sidebarWidth}
                    onChange={e => handleChange('sidebarWidth', e.target.value)}
                    className="flex-1"
                  />
                  <span className="text-sm text-gray-500 w-12">{theme.sidebarWidth}px</span>
                </div>
              </label>
            </div>
          </>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 space-y-2">
        <div className="flex items-center justify-between mb-2">
          <button
            onClick={() => setPreviewMode(!previewMode)}
            className={`flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg transition ${
              previewMode ? 'bg-violet-100 text-violet-700' : 'bg-gray-100 text-gray-600'
            }`}
          >
            {previewMode ? <Eye size={14} /> : <EyeOff size={14} />}
            {previewMode ? 'Превью вкл' : 'Превью выкл'}
          </button>
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition"
          >
            <RotateCcw size={14} />
            Сбросить
          </button>
        </div>
        <button
          onClick={handleSave}
          className="w-full bg-violet-600 hover:bg-violet-700 text-white font-medium py-2.5 rounded-lg transition flex items-center justify-center gap-2"
        >
          <Save size={16} />
          Сохранить тему
        </button>
      </div>
    </div>
  );
};

// Секция цветов
const ColorSection = ({ title, children }) => (
  <div>
    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">{title}</h3>
    <div className="space-y-2">
      {children}
    </div>
  </div>
);

// Пикер цвета
const ColorPicker = ({ label, value, onChange }) => (
  <div className="flex items-center justify-between">
    <span className="text-sm text-gray-700">{label}</span>
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-8 h-8 rounded cursor-pointer border border-gray-200"
      />
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-20 text-xs font-mono bg-gray-50 border border-gray-200 rounded px-2 py-1"
      />
    </div>
  </div>
);

// Хук для использования темы
export const useTheme = () => {
  const [isOpen, setIsOpen] = useState(false);
  return {
    isOpen,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
    toggle: () => setIsOpen(p => !p),
  };
};

// Инициализация темы при загрузке приложения
export const initTheme = () => {
  const theme = loadTheme();
  applyTheme(theme);
};

export default ThemeCustomizer;
