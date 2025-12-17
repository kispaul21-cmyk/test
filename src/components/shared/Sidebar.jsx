import { useState, useEffect, useRef } from 'react';
import { Settings, Building2, Plus, LayoutDashboard, BarChart3, CheckSquare, LogOut, Eye, X, Paintbrush, Package, ShoppingCart, FileText } from 'lucide-react';
import { getFontSizeClass } from '../../constants/fontSizes';
import { hasPermission } from '../../constants/permissions';
import { ROLES } from '../../hooks/useEmployees';

const Sidebar = ({
  activeMenu,
  setActiveMenu,
  tasksCount,
  onOpenDealModal,
  currentEmployee,
  realEmployee,
  onLogout,
  isSimulating,
  onStartSimulation,
  onStopSimulation,
  allEmployees = [],
  onOpenThemeCustomizer
}) => {
  const role = currentEmployee?.role || 'readonly';
  const isAdmin = realEmployee?.role === 'admin';

  // Font size settings
  const [fontSize, setFontSize] = useState(
    localStorage.getItem('crmGlobalFontSize') || 'm'
  );
  const [applySidebar, setApplySidebar] = useState(
    localStorage.getItem('crmApplySidebar') !== 'false'
  );

  // Simulation dropdown
  const [showSimDropdown, setShowSimDropdown] = useState(false);
  const simDropdownRef = useRef(null);

  useEffect(() => {
    const handleFontChange = () => {
      setFontSize(localStorage.getItem('crmGlobalFontSize') || 'm');
      setApplySidebar(localStorage.getItem('crmApplySidebar') !== 'false');
    };

    window.addEventListener('fontSizeChanged', handleFontChange);
    return () => window.removeEventListener('fontSizeChanged', handleFontChange);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (simDropdownRef.current && !simDropdownRef.current.contains(e.target)) {
        setShowSimDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fontClass = applySidebar ? getFontSizeClass(fontSize) : 'text-sm';

  // Filter employees for simulation (exclude current admin)
  const simulatableEmployees = allEmployees.filter(
    emp => emp.id !== realEmployee?.id && emp.status === 'active'
  );

  return (
    <div className="w-64 bg-slate-900 flex flex-col h-screen">
      {/* ЛОГОТИП */}
      <div className="h-24 flex items-center px-6 font-bold text-white text-xl border-b border-slate-800 tracking-wide">
        CRM
      </div>

      {/* МЕНЮ НАВИГАЦИИ */}
      <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
        {hasPermission(role, 'deals', 'create') && (
          <div className="py-2">
            <button onClick={onOpenDealModal} className="w-full bg-blue-600 text-white py-2 rounded-lg font-bold text-sm hover:bg-blue-700 transition flex items-center justify-center gap-2">
              <Plus size={18} />
              Новая сделка
            </button>
          </div>
        )}
        {hasPermission(role, 'menu', 'crm') && (
          <MenuItem icon={<LayoutDashboard size={18} />} label="CRM SELLS" active={activeMenu === 'crm'} onClick={() => setActiveMenu('crm')} fontClass={fontClass} />
        )}
        {hasPermission(role, 'menu', 'tasks') && (
          <MenuItem icon={<CheckSquare size={18} />} label="CRM TASK" badge={tasksCount} active={activeMenu === 'tasks'} onClick={() => setActiveMenu('tasks')} fontClass={fontClass} />
        )}

        {hasPermission(role, 'menu', 'companies') && (
          <>
            <MenuHeader title="База" />
            <MenuItem icon={<Building2 size={18} />} label="Компании" active={activeMenu === 'companies'} onClick={() => setActiveMenu('companies')} fontClass={fontClass} />
            <MenuItem icon={<Package size={18} />} label="Товары" active={activeMenu === 'products'} onClick={() => setActiveMenu('products')} fontClass={fontClass} />
            <MenuItem icon={<ShoppingCart size={18} />} label="Заказы" active={activeMenu === 'orders'} onClick={() => setActiveMenu('orders')} fontClass={fontClass} />
            <MenuItem icon={<FileText size={18} />} label="Документы" active={activeMenu === 'documents'} onClick={() => setActiveMenu('documents')} fontClass={fontClass} />
          </>
        )}

        {(hasPermission(role, 'menu', 'analytics') || hasPermission(role, 'menu', 'settings')) && (
          <MenuHeader title="Система" />
        )}
        {hasPermission(role, 'menu', 'analytics') && (
          <MenuItem icon={<BarChart3 size={18} />} label="Аналитика" active={activeMenu === 'analytics'} onClick={() => setActiveMenu('analytics')} fontClass={fontClass} />
        )}
        {hasPermission(role, 'menu', 'settings') && (
          <MenuItem icon={<Settings size={18} />} label="Настройки" active={activeMenu === 'settings'} onClick={() => setActiveMenu('settings')} fontClass={fontClass} />
        )}
        {isAdmin && onOpenThemeCustomizer && (
          <MenuItem icon={<Paintbrush size={18} />} label="Оформление" onClick={onOpenThemeCustomizer} fontClass={fontClass} />
        )}

        {/* Кнопка симуляции для админа */}
        {isAdmin && (
          <div className="relative mt-4" ref={simDropdownRef}>
            <MenuHeader title="Администрирование" />
            {isSimulating ? (
              <div
                onClick={onStopSimulation}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all bg-amber-600 text-white hover:bg-amber-700"
              >
                <X size={18} />
                <span className={`${fontClass} font-medium flex-1`}>Выйти из симуляции</span>
              </div>
            ) : (
              <div
                onClick={() => setShowSimDropdown(!showSimDropdown)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <Eye size={18} />
                <span className={`${fontClass} font-medium flex-1`}>Симуляция</span>
              </div>
            )}

            {/* Dropdown со списком ролей и сотрудников */}
            {showSimDropdown && !isSimulating && (
              <div className="absolute left-0 right-0 mt-1 bg-slate-800 rounded-lg shadow-xl border border-slate-700 max-h-80 overflow-y-auto z-50">
                {/* Симуляция по роли */}
                <div className="px-3 py-1.5 text-slate-500 text-xs font-medium border-b border-slate-700">
                  Симулировать роль
                </div>
                {Object.entries(ROLES).filter(([key]) => key !== 'admin').map(([roleKey, roleData]) => (
                  <div
                    key={roleKey}
                    onClick={() => {
                      onStartSimulation({
                        id: `role-${roleKey}`,
                        first_name: roleData.name,
                        role: roleKey,
                        isRoleSimulation: true
                      });
                      setShowSimDropdown(false);
                    }}
                    className="px-3 py-2 hover:bg-slate-700 cursor-pointer flex items-center gap-2"
                  >
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
                      style={{ backgroundColor: roleData.color }}
                    >
                      {roleData.name[0]}
                    </div>
                    <div className="text-white text-sm">{roleData.name}</div>
                  </div>
                ))}

                {/* Симуляция конкретного сотрудника */}
                {simulatableEmployees.length > 0 && (
                  <>
                    <div className="px-3 py-1.5 text-slate-500 text-xs font-medium border-t border-b border-slate-700 mt-1">
                      Симулировать сотрудника
                    </div>
                    {simulatableEmployees.map(emp => (
                      <div
                        key={emp.id}
                        onClick={() => {
                          onStartSimulation(emp);
                          setShowSimDropdown(false);
                        }}
                        className="px-3 py-2 hover:bg-slate-700 cursor-pointer flex items-center gap-2"
                      >
                        <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold">
                          {(emp.first_name?.[0] || '?').toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-white text-sm truncate">
                            {emp.first_name} {emp.last_name || ''}
                          </div>
                          <div className="text-slate-500 text-xs truncate">
                            {ROLES[emp.role]?.name || emp.role}
                          </div>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </nav>

      {/* ПРОФИЛЬ ПОЛЬЗОВАТЕЛЯ */}
      <div className="p-4 border-t border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm shadow-md">
            {(currentEmployee?.first_name?.[0] || currentEmployee?.name?.[0] || '?').toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className={`${fontClass} font-medium text-white truncate`}>
              {currentEmployee?.first_name || currentEmployee?.name || 'Пользователь'}
            </div>
            <div className="text-xs text-slate-500 truncate">
              {currentEmployee?.role || currentEmployee?.email || ''}
            </div>
          </div>
          <button
            onClick={onLogout}
            className="p-2 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
            title="Выйти"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

const MenuHeader = ({ title }) => (
  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-3 pt-4 pb-2">{title}</div>
);

const MenuItem = ({ icon, label, badge, active, onClick, fontClass = 'text-sm' }) => (
  <div onClick={onClick} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all ${active ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
    {icon}
    <span className={`${fontClass} font-medium flex-1`}>{label}</span>
    {badge > 0 && <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">{badge}</span>}
  </div>
);

export default Sidebar;
