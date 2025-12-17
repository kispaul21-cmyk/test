import { supabase } from '../supabase';

// Кеш прав в памяти
let permissionsCache = {};
let cacheTimestamp = 0;
const CACHE_TTL = 30000; // 30 секунд

// Дефолтные права для каждой роли
export const DEFAULT_PERMISSIONS = {
  admin: {
    menu: { crm: true, tasks: true, companies: true, analytics: true, settings: true },
    deals: { view_all: true, create: true, edit: true, delete: true, reassign: true },
    tasks: { view_all: true, create: true, assign: true, delete: true },
    system: { manage_stages: true, manage_employees: true, manage_permissions: true }
  },
  head_of_sales: {
    menu: { crm: true, tasks: true, companies: true, analytics: true, settings: false },
    deals: { view_all: true, create: true, edit: true, delete: false, reassign: true },
    tasks: { view_all: true, create: true, assign: true, delete: false },
    system: { manage_stages: false, manage_employees: false, manage_permissions: false }
  },
  sales_manager: {
    menu: { crm: true, tasks: true, companies: true, analytics: false, settings: false },
    deals: { view_all: false, create: true, edit: true, delete: false, reassign: false },
    tasks: { view_all: false, create: true, assign: true, delete: false },
    system: { manage_stages: false, manage_employees: false, manage_permissions: false }
  },
  operations: {
    menu: { crm: true, tasks: true, companies: true, analytics: false, settings: false },
    deals: { view_all: true, create: false, edit: false, delete: false, reassign: false },
    tasks: { view_all: true, create: true, assign: false, delete: false },
    system: { manage_stages: false, manage_employees: false, manage_permissions: false }
  },
  finance: {
    menu: { crm: false, tasks: false, companies: true, analytics: true, settings: false },
    deals: { view_all: true, create: false, edit: false, delete: false, reassign: false },
    tasks: { view_all: false, create: false, assign: false, delete: false },
    system: { manage_stages: false, manage_employees: false, manage_permissions: false }
  },
  readonly: {
    menu: { crm: true, tasks: true, companies: true, analytics: true, settings: false },
    deals: { view_all: true, create: false, edit: false, delete: false, reassign: false },
    tasks: { view_all: true, create: false, assign: false, delete: false },
    system: { manage_stages: false, manage_employees: false, manage_permissions: false }
  }
};

// Группы прав с названиями и описаниями
export const PERMISSION_GROUPS = {
  menu: {
    label: 'Меню',
    icon: 'Menu',
    permissions: {
      crm: { label: 'CRM (сделки)', description: 'Доступ к воронке продаж и списку сделок' },
      tasks: { label: 'Задачи', description: 'Доступ к разделу задач' },
      companies: { label: 'Компании', description: 'Доступ к базе компаний' },
      analytics: { label: 'Аналитика', description: 'Доступ к отчётам и статистике' },
      settings: { label: 'Настройки', description: 'Доступ к настройкам системы' }
    }
  },
  deals: {
    label: 'Сделки',
    icon: 'Briefcase',
    permissions: {
      view_all: { label: 'Просмотр всех сделок', description: 'Видеть все сделки, а не только свои' },
      create: { label: 'Создание сделок', description: 'Возможность создавать новые сделки' },
      edit: { label: 'Редактирование сделок', description: 'Возможность изменять данные сделок' },
      delete: { label: 'Удаление сделок', description: 'Возможность удалять сделки из системы' },
      reassign: { label: 'Переназначение сделок', description: 'Передавать сделки другим менеджерам' }
    }
  },
  tasks: {
    label: 'Задачи',
    icon: 'CheckSquare',
    permissions: {
      view_all: { label: 'Просмотр всех задач', description: 'Видеть задачи всех сотрудников' },
      create: { label: 'Создание задач', description: 'Возможность создавать задачи' },
      assign: { label: 'Назначение исполнителей', description: 'Назначать задачи другим сотрудникам' },
      delete: { label: 'Удаление задач', description: 'Возможность удалять задачи из системы' }
    }
  },
  system: {
    label: 'Система',
    icon: 'Settings',
    permissions: {
      manage_stages: { label: 'Управление этапами воронки', description: 'Добавлять, удалять и настраивать этапы' },
      manage_employees: { label: 'Управление сотрудниками', description: 'Добавлять и редактировать сотрудников' },
      manage_permissions: { label: 'Изменение прав доступа', description: 'Настраивать права для ролей' }
    }
  }
};

// Загрузить все права из базы данных
export async function loadAllPermissions() {
  try {
    const { data, error } = await supabase
      .from('core_role_permissions')
      .select('role, permissions');

    if (error) {
      // Таблица может не существовать - используем дефолтные права
      console.warn('Permissions table not found, using defaults');
      permissionsCache = {};
      cacheTimestamp = Date.now();
      return;
    }

    // Обновляем кеш
    permissionsCache = {};
    if (data) {
      data.forEach(row => {
        permissionsCache[row.role] = row.permissions;
      });
    }
    cacheTimestamp = Date.now();

    // Оповещаем об изменении
    window.dispatchEvent(new CustomEvent('permissionsChanged'));
  } catch (e) {
    console.error('Error loading permissions:', e);
  }
}

// Получить права роли (из кеша или дефолтные)
export function getRolePermissions(role) {
  // Проверяем кеш
  if (permissionsCache[role]) {
    return permissionsCache[role];
  }
  return DEFAULT_PERMISSIONS[role] || DEFAULT_PERMISSIONS.readonly;
}

// Получить права роли асинхронно (с обновлением кеша если устарел)
export async function getRolePermissionsAsync(role) {
  // Если кеш устарел - обновляем
  if (Date.now() - cacheTimestamp > CACHE_TTL) {
    await loadAllPermissions();
  }
  return getRolePermissions(role);
}

// Сохранить права роли в базу данных
export async function saveRolePermissions(role, permissions) {
  try {
    const { error } = await supabase
      .from('core_role_permissions')
      .upsert({
        role,
        permissions,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'role'
      });

    if (error) throw error;

    // Обновляем локальный кеш
    permissionsCache[role] = permissions;
    window.dispatchEvent(new CustomEvent('permissionsChanged'));

    return true;
  } catch (e) {
    console.error('Error saving permissions:', e);
    return false;
  }
}

// Сбросить права роли к дефолтным
export async function resetRolePermissions(role) {
  try {
    const { error } = await supabase
      .from('core_role_permissions')
      .delete()
      .eq('role', role);

    if (error) throw error;

    // Удаляем из кеша
    delete permissionsCache[role];
    window.dispatchEvent(new CustomEvent('permissionsChanged'));

    return true;
  } catch (e) {
    console.error('Error resetting permissions:', e);
    return false;
  }
}

// Проверить конкретное право (синхронно из кеша)
export function hasPermission(role, group, permission) {
  const perms = getRolePermissions(role);
  return perms?.[group]?.[permission] ?? false;
}

// Инициализация - загрузить права при старте
loadAllPermissions();
