// Типы продуктов для сделок - значения по умолчанию
export const DEFAULT_PRODUCT_TYPES = [
  { id: 'server', icon: 'Server', title: 'Серверы', color: '#3B82F6' },
  { id: 'parts', icon: 'MemoryStick', title: 'Запчасти', color: '#10B981' },
  { id: 'other', icon: 'Component', title: 'Другое', color: '#6B7280' },
];

// Максимум типов товаров
export const MAX_PRODUCT_TYPES = 6;

// Доступные иконки для типов товаров
export const PRODUCT_TYPE_ICONS = [
  'Server', 'MemoryStick', 'Component', 'Cpu', 'HardDrive',
  'Monitor', 'Laptop', 'Smartphone', 'Tablet', 'Printer',
  'Router', 'Wifi', 'Cable', 'Battery', 'Power',
  'Package', 'Box', 'Boxes', 'Archive', 'Folder',
  'Wrench', 'Settings', 'Cog', 'Tool', 'Hammer'
];

// Цвета для типов товаров
export const PRODUCT_TYPE_COLORS = [
  '#3B82F6', '#10B981', '#6B7280', '#8B5CF6', '#F59E0B',
  '#EF4444', '#EC4899', '#06B6D4', '#84CC16', '#F97316'
];

// Получить все типы товаров из localStorage или вернуть дефолтные
export function getProductTypes() {
  const saved = localStorage.getItem('productTypes');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch (e) {}
  }
  return DEFAULT_PRODUCT_TYPES;
}

// Сохранить типы товаров
export function saveProductTypes(types) {
  localStorage.setItem('productTypes', JSON.stringify(types));
  window.dispatchEvent(new CustomEvent('productTypesChanged'));
}

// Сбросить к значениям по умолчанию
export function resetProductTypes() {
  localStorage.removeItem('productTypes');
  window.dispatchEvent(new CustomEvent('productTypesChanged'));
}

// Добавить новый тип товара
export function addProductType(type) {
  const types = getProductTypes();
  if (types.length >= MAX_PRODUCT_TYPES) {
    return false;
  }
  const newType = {
    id: type.id || `type_${Date.now()}`,
    icon: type.icon || 'Package',
    title: type.title || 'Новый тип',
    color: type.color || PRODUCT_TYPE_COLORS[types.length % PRODUCT_TYPE_COLORS.length]
  };
  saveProductTypes([...types, newType]);
  return true;
}

// Обновить тип товара
export function updateProductType(id, updates) {
  const types = getProductTypes();
  const updated = types.map(t => t.id === id ? { ...t, ...updates } : t);
  saveProductTypes(updated);
}

// Удалить тип товара
export function deleteProductType(id) {
  const types = getProductTypes();
  // Нельзя удалить последний тип
  if (types.length <= 1) return false;
  saveProductTypes(types.filter(t => t.id !== id));
  return true;
}

// Получить тип по ID
export function getProductType(id) {
  const types = getProductTypes();
  return types.find(t => t.id === id) || types[0] || DEFAULT_PRODUCT_TYPES[0];
}

// Для обратной совместимости
export const PRODUCT_TYPES = DEFAULT_PRODUCT_TYPES;
