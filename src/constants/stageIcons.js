/**
 * Каталог иконок для этапов воронки
 * Использует lucide-react
 */

import * as LucideIcons from 'lucide-react';

// Категоризированный каталог иконок для воронки продаж
export const STAGE_ICON_CATEGORIES = [
  {
    id: 'sales',
    name: 'Продажи',
    icons: ['UserPlus', 'Users', 'Target', 'TrendingUp', 'DollarSign', 'CreditCard', 'ShoppingCart', 'Package', 'Gift', 'Percent', 'Wallet', 'PiggyBank', 'Receipt', 'BadgeDollarSign', 'HandCoins']
  },
  {
    id: 'communication',
    name: 'Коммуникация',
    icons: ['MessageSquare', 'Mail', 'Phone', 'PhoneCall', 'PhoneIncoming', 'PhoneOutgoing', 'Video', 'Headphones', 'Send', 'AtSign', 'MessageCircle', 'MessagesSquare', 'Mic', 'Volume2', 'CircleHelp', 'HelpCircle', 'MessageCircleQuestion', 'MessageSquareQuestion', 'BadgeHelp', 'FileQuestion']
  },
  {
    id: 'documents',
    name: 'Документы',
    icons: ['FileText', 'File', 'FileCheck', 'FilePlus', 'FileSignature', 'Clipboard', 'ClipboardCheck', 'ClipboardList', 'BookOpen', 'Briefcase', 'FolderOpen', 'Folder', 'Files', 'FilePen']
  },
  {
    id: 'billing',
    name: 'Счета',
    icons: ['Receipt', 'ReceiptText', 'FileSpreadsheet', 'Calculator', 'Banknote', 'Landmark', 'CircleDollarSign', 'Coins', 'ScrollText', 'NotebookText', 'FileOutput', 'FileBadge', 'FileStack', 'ClipboardPen', 'SquarePen', 'FileDigit']
  },
  {
    id: 'process',
    name: 'Процесс',
    icons: ['Clock', 'Timer', 'Hourglass', 'Calendar', 'CalendarCheck', 'CalendarClock', 'ListChecks', 'ListTodo', 'Flag', 'Milestone', 'GitBranch', 'Workflow', 'Route', 'Navigation']
  },
  {
    id: 'status',
    name: 'Статусы',
    icons: ['CheckCircle', 'CheckSquare', 'Check', 'CircleCheck', 'BadgeCheck', 'ShieldCheck', 'Trophy', 'Award', 'Star', 'Heart', 'ThumbsUp', 'Zap', 'Rocket', 'Crown', 'Medal', 'Sparkles']
  },
  {
    id: 'negative',
    name: 'Отрицательные',
    icons: ['XCircle', 'X', 'Ban', 'AlertCircle', 'AlertTriangle', 'AlertOctagon', 'Trash2', 'Archive', 'Pause', 'StopCircle', 'CircleX', 'ThumbsDown', 'Frown', 'ShieldX']
  },
  {
    id: 'actions',
    name: 'Действия',
    icons: ['Handshake', 'Pen', 'Edit', 'Eye', 'Search', 'Filter', 'Settings', 'Tool', 'Wrench', 'Key', 'Lock', 'Unlock', 'Link', 'ExternalLink', 'Share2', 'Download', 'Upload']
  },
  {
    id: 'people',
    name: 'Люди',
    icons: ['User', 'UserCheck', 'UserPlus', 'UserMinus', 'Users', 'UserCog', 'Contact', 'Building', 'Building2', 'Factory', 'Home', 'MapPin', 'Globe', 'Network']
  },
  {
    id: 'transport',
    name: 'Транспорт',
    icons: ['Van', 'Truck', 'Car', 'CarFront', 'Bus', 'Bike', 'Ship', 'Plane', 'Train', 'Container', 'Forklift', 'Warehouse']
  }
];

// Все иконки плоским списком (без дубликатов)
export const ALL_STAGE_ICONS = [...new Set(STAGE_ICON_CATEGORIES.flatMap(cat => cat.icons))];

/**
 * Получить компонент иконки по имени
 * @param {string} iconName - название иконки (например, 'UserPlus')
 * @returns {React.Component} - компонент иконки из lucide-react
 */
export const getIconByName = (iconName) => {
  return LucideIcons[iconName] || LucideIcons.Circle;
};

/**
 * Получить сохранённые иконки этапов из localStorage
 * @returns {Object} - маппинг { stageId: iconName }
 */
export const getSavedStageIcons = () => {
  try {
    const saved = localStorage.getItem('stageIcons');
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
};

/**
 * Сохранить иконку для этапа
 * @param {string|number} stageId - ID этапа
 * @param {string} iconName - название иконки
 */
export const saveStageIcon = (stageId, iconName) => {
  const current = getSavedStageIcons();
  current[stageId] = iconName;
  localStorage.setItem('stageIcons', JSON.stringify(current));
  window.dispatchEvent(new CustomEvent('stageIconsChanged'));
};

/**
 * Получить иконку для конкретного этапа
 * @param {string|number} stageId - ID этапа
 * @returns {string|null} - название иконки или null
 */
export const getStageIconName = (stageId) => {
  const saved = getSavedStageIcons();
  return saved[stageId] || null;
};
