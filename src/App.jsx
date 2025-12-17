import { useState, useEffect } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { supabase } from './supabase';
import { loadAllPermissions } from './constants/permissions';

// Contexts
import { DealsProvider, useDealsContext } from './contexts/DealsContext';
import { TasksProvider, useTasksContext } from './contexts/TasksContext';
import { EmployeesProvider, useEmployeesContext } from './contexts/EmployeesContext';

// Pages
import DealsPage from './pages/DealsPage';
import TasksPage from './pages/TasksPage';
import LoginPage from './pages/LoginPage';
import InvitePage from './pages/InvitePage';

// Components
import Sidebar from './components/shared/Sidebar';
import SettingsView from './components/settings/SettingsView';
import CompaniesView from './components/shared/CompaniesView';
import AnalyticsView from './components/shared/AnalyticsView';
import TeamView from './components/shared/TeamView';
import ProductsView from './components/products/ProductsView';
import OrdersView from './components/orders/OrdersView';
import DocumentsView from './components/documents/DocumentsView';
import { CompanyModal } from './components/modals/Modals';
import ErrorBoundary from './components/shared/ErrorBoundary';
import ThemeCustomizer, { initTheme } from './components/shared/ThemeCustomizer';

// Функция определения дефолтного меню по роли
const getDefaultMenuByRole = (role) => {
  const defaults = {
    admin: 'crm',
    head_of_sales: 'crm',
    sales_manager: 'crm',
    operations: 'tasks',    // Исполнитель → Tasks CRM
    finance: 'companies',
    readonly: 'crm'
  };
  return defaults[role] || 'crm';
};

// Inner component that uses contexts
const AppContent = ({ user, currentEmployee, onLogout }) => {
  // Читаем сохранённую страницу из localStorage
  const [activeMenu, setActiveMenu] = useState(() => {
    const saved = localStorage.getItem('crm_active_menu');
    return saved || 'crm';
  });
  const [initialMenuSet, setInitialMenuSet] = useState(() => {
    // Если есть сохранённая страница - не сбрасываем на дефолт по роли
    return !!localStorage.getItem('crm_active_menu');
  });

  // Режим симуляции для админа
  const [simulatedEmployee, setSimulatedEmployee] = useState(null);
  const isSimulating = !!simulatedEmployee;
  const effectiveEmployee = simulatedEmployee || currentEmployee;

  // Companies state
  const [companies, setCompanies] = useState([]);
  const [isCompanyModalOpen, setIsCompanyModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [isSavingCompany, setIsSavingCompany] = useState(false);

  // Theme customizer state
  const [isThemeCustomizerOpen, setIsThemeCustomizerOpen] = useState(false);

  // Get contexts for sidebar
  const deals = useDealsContext();
  const tasks = useTasksContext();
  const employees = useEmployeesContext();

  // Устанавливаем дефолтное меню по роли при загрузке сотрудника
  useEffect(() => {
    if (effectiveEmployee?.role && !initialMenuSet) {
      const defaultMenu = getDefaultMenuByRole(effectiveEmployee.role);
      setActiveMenu(defaultMenu);
      setInitialMenuSet(true);
    }
  }, [effectiveEmployee, initialMenuSet]);

  // Сохраняем активную страницу в localStorage
  useEffect(() => {
    localStorage.setItem('crm_active_menu', activeMenu);
  }, [activeMenu]);

  // Сброс меню при смене симулируемого сотрудника
  useEffect(() => {
    if (simulatedEmployee) {
      const defaultMenu = getDefaultMenuByRole(simulatedEmployee.role);
      setActiveMenu(defaultMenu);
    }
  }, [simulatedEmployee]);

  useEffect(() => {
    fetchCompanies();
  }, [effectiveEmployee?.id]);

  const fetchCompanies = async () => {
    try {
      const { data, error } = await supabase
        .from('core_companies')
        .select(`
          *,
          deals:crm_deals(
            id, responsible_id, value, paid_amount, stage, contact_name,
            tasks:operations_general_tasks(id, status, deadline)
          ),
          orders:crm_orders(id, status)
        `)
        .order('name');
      if (error) throw error;

      const currentEmployeeId = effectiveEmployee?.id;
      const now = new Date();

      // Вычисляем агрегаты для каждой компании
      const companiesWithData = (data || []).map(c => ({
        ...c,
        deals_count: c.deals?.length || 0,
        has_my_deals: c.deals?.some(d => d.responsible_id === currentEmployeeId),
        has_unassigned: c.deals?.some(d => !d.responsible_id),
        has_overdue_tasks: c.deals?.some(d =>
          d.tasks?.some(t => t.status !== 'completed' && t.deadline && new Date(t.deadline) < now)
        ),
        has_no_tasks: !c.deals?.some(d => d.tasks?.length > 0),
        has_active_orders: c.orders?.some(o => !['completed', 'cancelled'].includes(o.status)),
        total_debt: c.deals?.reduce((sum, d) => sum + ((d.value || 0) - (d.paid_amount || 0)), 0) || 0
      }));
      setCompanies(companiesWithData);
    } catch (error) {
      toast.error('Ошибка загрузки компаний');
    }
  };

  const openCompanyCard = (id, name = '') => {
    if (id) {
      setEditingCompany(companies.find(c => c.id === id));
    } else {
      setEditingCompany({ id: null, name, inn: '', director: '', phone: '', email: '', description: '', is_customer: true, is_supplier: false, source: '', client_stage: 'potential', tax_type: 'vat_22', city: '', region: '', country: 'Россия' });
    }
    setIsCompanyModalOpen(true);
  };

  const saveCompany = async () => {
    console.log('[saveCompany] START, editingCompany:', editingCompany);

    if (!editingCompany.name) {
      toast.error('Введите название компании');
      return;
    }
    setIsSavingCompany(true);
    try {
      // Только реальные поля таблицы core_companies (без вычисляемых полей)
      const data = {
        name: editingCompany.name,
        inn: editingCompany.inn || null,
        director: editingCompany.director || null,
        phone: editingCompany.phone || null,
        email: editingCompany.email || null,
        description: editingCompany.description || null,
        is_customer: editingCompany.is_customer ?? true,
        is_supplier: editingCompany.is_supplier ?? false,
        source: editingCompany.source || null,
        city: editingCompany.city || null,
        region: editingCompany.region || null,
        country: editingCompany.country || null,
        client_stage: editingCompany.client_stage || 'potential',
        tax_type: editingCompany.tax_type || 'vat_22',
        visible_fields: editingCompany.visible_fields || null,
      };

      console.log('[saveCompany] Data to save:', data);
      console.log('[saveCompany] Company ID:', editingCompany.id);

      if (editingCompany.id) {
        console.log('[saveCompany] Updating company...');
        const { data: result, error } = await supabase.from('core_companies').update(data).eq('id', editingCompany.id).select();
        console.log('[saveCompany] Update result:', result);
        if (error) {
          console.error('[saveCompany] Update error:', error);
          console.error('[saveCompany] Error code:', error.code);
          console.error('[saveCompany] Error message:', error.message);
          console.error('[saveCompany] Error details:', error.details);
          throw error;
        }
        toast.success('Компания обновлена');
      } else {
        console.log('[saveCompany] Inserting new company...');
        const { data: result, error } = await supabase.from('core_companies').insert([data]).select();
        console.log('[saveCompany] Insert result:', result);
        if (error) {
          console.error('[saveCompany] Insert error:', error);
          console.error('[saveCompany] Error code:', error.code);
          console.error('[saveCompany] Error message:', error.message);
          console.error('[saveCompany] Error details:', error.details);
          throw error;
        }
        toast.success('Компания создана');
      }
      fetchCompanies();
      setIsCompanyModalOpen(false);
    } catch (error) {
      toast.error('Ошибка сохранения компании');
    } finally {
      setIsSavingCompany(false);
    }
  };

  // Показываем loading пока сотрудник не загружен
  if (!currentEmployee?.id) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-gray-50">
        <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-gray-50 text-slate-800 font-sans overflow-hidden">
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: { background: '#363636', color: '#fff' },
          success: { style: { background: '#22c55e' } },
          error: { style: { background: '#ef4444' } },
        }}
      />

      {/* Плашка режима симуляции */}
      {isSimulating && (
        <div className="fixed top-0 left-64 right-0 z-50 bg-amber-500 text-white px-4 py-2 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2">
            <span className="font-medium">Режим симуляции:</span>
            <span>{simulatedEmployee.first_name} {simulatedEmployee.last_name || ''}</span>
            <span className="text-amber-200">({employees.ROLES?.[simulatedEmployee.role]?.name || simulatedEmployee.role})</span>
          </div>
          <button
            onClick={() => setSimulatedEmployee(null)}
            className="bg-amber-600 hover:bg-amber-700 px-3 py-1 rounded text-sm font-medium transition"
          >
            Выйти из симуляции
          </button>
        </div>
      )}

      <Sidebar
        activeMenu={activeMenu}
        setActiveMenu={setActiveMenu}
        tasksCount={tasks.globalTasksCount}
        onOpenDealModal={() => deals.setIsDealModalOpen(true)}
        currentEmployee={effectiveEmployee}
        realEmployee={currentEmployee}
        onLogout={onLogout}
        isSimulating={isSimulating}
        onStartSimulation={setSimulatedEmployee}
        onStopSimulation={() => setSimulatedEmployee(null)}
        allEmployees={employees.employees}
        onOpenThemeCustomizer={() => setIsThemeCustomizerOpen(true)}
      />

      {activeMenu === 'crm' && (
        <DealsPage
          companies={companies}
          fetchCompanies={fetchCompanies}
          openCompanyCard={openCompanyCard}
          currentUserId={user?.id}
          currentEmployee={effectiveEmployee}
        />
      )}

      {activeMenu === 'tasks' && (
        <TasksPage
          openCompanyCard={openCompanyCard}
          currentEmployee={effectiveEmployee}
          stages={deals.stages}
        />
      )}

      {activeMenu === 'companies' && (
        <CompaniesView companies={companies} onOpenCard={openCompanyCard} />
      )}

      {activeMenu === 'settings' && (
        <SettingsView
          stages={deals.stages}
          onStagesChange={deals.fetchStages}
          employees={employees}
          currentEmployee={effectiveEmployee}
        />
      )}

      {activeMenu === 'analytics' && <AnalyticsView />}
      {activeMenu === 'team' && <TeamView />}
      {activeMenu === 'products' && <ProductsView />}
      {activeMenu === 'orders' && <OrdersView onOpenCompany={(id) => openCompanyCard(id)} />}
      {activeMenu === 'documents' && <DocumentsView onOpenCompany={(id) => openCompanyCard(id)} />}

      <CompanyModal
        isOpen={isCompanyModalOpen}
        onClose={() => setIsCompanyModalOpen(false)}
        company={editingCompany}
        onChange={setEditingCompany}
        onSave={saveCompany}
        isSaving={isSavingCompany}
      />

      <ThemeCustomizer
        isOpen={isThemeCustomizerOpen}
        onClose={() => setIsThemeCustomizerOpen(false)}
      />
    </div>
  );
};

// Проверка URL для invite страницы
const getInviteToken = () => {
  const path = window.location.pathname;
  const match = path.match(/^\/invite\/([a-zA-Z0-9]+)$/);
  return match ? match[1] : null;
};

// Main App with auth
const App = () => {
  const [user, setUser] = useState(null);
  const [currentEmployee, setCurrentEmployee] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetchingEmployee, setIsFetchingEmployee] = useState(false);

  // Проверка invite токена в URL
  const inviteToken = getInviteToken();

  // Инициализация темы
  useEffect(() => {
    initTheme();
  }, []);

  // Проверка сессии при загрузке
  useEffect(() => {
    checkSession();

    // Подписка на изменения авторизации
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(session.user);
        // НЕ вызываем fetchEmployee здесь - он уже вызван из checkSession
        // fetchEmployee вызывается только один раз из checkSession
      } else {
        setUser(null);
        setCurrentEmployee(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const checkSession = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUser(session.user);
        await fetchEmployee(session.user.id);
      }
    } catch (error) {
      console.error('Session check error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchEmployee = async (userId) => {
    // Защита от параллельных вызовов
    if (isFetchingEmployee) {
      console.log('fetchEmployee already in progress, skipping...');
      return;
    }
    setIsFetchingEmployee(true);

    try {
      // Загружаем права из базы при входе
      await loadAllPermissions();

      // Попытка найти существующего сотрудника по user_id
      const { data: existingByUserId } = await supabase
        .from('core_employees')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle(); // maybeSingle не выбрасывает ошибку если нет записи

      if (existingByUserId) {
        setCurrentEmployee(existingByUserId);
        return;
      }

      // Получаем email пользователя
      const { data: { user } } = await supabase.auth.getUser();
      const userEmail = user?.email;

      // Проверяем есть ли сотрудник с таким email без user_id
      if (userEmail) {
        const { data: matchByEmail } = await supabase
          .from('core_employees')
          .select('*')
          .eq('email', userEmail)
          .is('user_id', null)
          .maybeSingle();

        if (matchByEmail) {
          // Связываем существующего сотрудника с auth user
          const { data: updated } = await supabase
            .from('core_employees')
            .update({ user_id: userId })
            .eq('id', matchByEmail.id)
            .select()
            .single();

          if (updated) {
            setCurrentEmployee(updated);
            return;
          }
        }
      }

      // Перед созданием ещё раз проверяем что сотрудник не был создан параллельно
      const { data: doubleCheck } = await supabase
        .from('core_employees')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (doubleCheck) {
        setCurrentEmployee(doubleCheck);
        return;
      }

      // Создаём нового сотрудника
      const newEmployee = {
        user_id: userId,
        first_name: userEmail?.split('@')[0] || 'Пользователь',
        email: userEmail || '',
        role: 'admin',  // Первый пользователь — админ
        status: 'active'
      };

      const { data: created, error } = await supabase
        .from('core_employees')
        .insert([newEmployee])
        .select()
        .single();

      if (error) {
        // Если ошибка дубликата - пробуем найти существующего
        if (error.code === '23505') {
          const { data: existing } = await supabase
            .from('core_employees')
            .select('*')
            .eq('user_id', userId)
            .maybeSingle();
          if (existing) {
            setCurrentEmployee(existing);
            return;
          }
        }
        console.error('Ошибка создания сотрудника:', error);
        // Fallback mock
        setCurrentEmployee({ role: 'admin', first_name: 'Администратор' });
      } else {
        setCurrentEmployee(created);
      }
    } finally {
      setIsFetchingEmployee(false);
    }
  };

  const handleLogin = (authUser) => {
    setUser(authUser);
    fetchEmployee(authUser.id);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setCurrentEmployee(null);
    toast.success('Вы вышли из системы');
  };

  // Загрузка
  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-white text-lg">Загрузка...</div>
      </div>
    );
  }

  // Страница принятия приглашения (доступна без авторизации)
  if (inviteToken) {
    return <InvitePage token={inviteToken} />;
  }

  // Не авторизован — показываем страницу входа
  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  // Авторизован — показываем приложение
  return (
    <ErrorBoundary>
      <EmployeesProvider>
        <DealsProvider>
          <TasksProvider>
            <AppContent
              user={user}
              currentEmployee={currentEmployee}
              onLogout={handleLogout}
            />
          </TasksProvider>
        </DealsProvider>
      </EmployeesProvider>
    </ErrorBoundary>
  );
};

export default App;
