// Дефолтные инструменты панели CRM
export const DEFAULT_CRM_TOOLS = [
  { id: 'info', icon: 'Info', title: 'Информация', color: '#6366F1', enabled: true },
  { id: 'history', icon: 'History', title: 'История', color: '#3B82F6', enabled: true },
  { id: 'tasks', icon: 'CheckSquare', title: 'Задачи', color: '#8B5CF6', enabled: true },
  { id: 'products', icon: 'Package', title: 'Товары', color: '#10B981', enabled: true },
  { id: 'docs', icon: 'FileText', title: 'Документы', color: '#F59E0B', enabled: true },
];

// Доступные иконки для инструментов
export const TOOL_ICONS = [
  'History', 'Package', 'FileText', 'Info', 'Wrench', 'Settings', 'CheckSquare',
  'Briefcase', 'Calculator', 'Calendar', 'Clipboard', 'Clock',
  'CreditCard', 'Database', 'DollarSign', 'Edit', 'Eye',
  'File', 'Folder', 'Globe', 'Heart', 'Image', 'Inbox',
  'Layers', 'List', 'Mail', 'Map', 'MessageSquare', 'Monitor',
  'Phone', 'PieChart', 'Printer', 'Search', 'Send', 'Share',
  'ShoppingCart', 'Star', 'Tag', 'Truck', 'Upload', 'Users',
  'Zap', 'Box', 'Archive', 'Award', 'BarChart', 'BookOpen'
];

// Цвета для инструментов
export const TOOL_COLORS = [
  '#3B82F6', // blue
  '#10B981', // green
  '#F59E0B', // amber
  '#8B5CF6', // purple
  '#EF4444', // red
  '#EC4899', // pink
  '#06B6D4', // cyan
  '#6366F1', // indigo
  '#84CC16', // lime
  '#F97316', // orange
];

// Получить инструменты из localStorage или дефолтные
export function getCrmTools() {
  const saved = localStorage.getItem('crmTools');
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      console.error('Error parsing crmTools:', e);
    }
  }
  return DEFAULT_CRM_TOOLS;
}

// Сохранить инструменты
export function saveCrmTools(tools) {
  localStorage.setItem('crmTools', JSON.stringify(tools));
  window.dispatchEvent(new CustomEvent('crmToolsChanged'));
}

// Сбросить к дефолтным
export function resetCrmTools() {
  localStorage.removeItem('crmTools');
  window.dispatchEvent(new CustomEvent('crmToolsChanged'));
}

// Добавить новый инструмент
export function addCrmTool(tool) {
  const tools = getCrmTools();
  const newTool = {
    id: `tool_${Date.now()}`,
    icon: tool.icon || 'Wrench',
    title: tool.title || 'Новый инструмент',
    color: tool.color || '#3B82F6',
    enabled: true,
  };
  tools.push(newTool);
  saveCrmTools(tools);
  return newTool;
}

// Обновить инструмент
export function updateCrmTool(id, updates) {
  const tools = getCrmTools();
  const index = tools.findIndex(t => t.id === id);
  if (index !== -1) {
    tools[index] = { ...tools[index], ...updates };
    saveCrmTools(tools);
  }
}

// Удалить инструмент
export function deleteCrmTool(id) {
  const tools = getCrmTools().filter(t => t.id !== id);
  saveCrmTools(tools);
}
